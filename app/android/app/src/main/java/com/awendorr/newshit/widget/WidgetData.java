package com.awendorr.newshit.widget;

import android.content.Context;
import android.content.SharedPreferences;
import android.graphics.Bitmap;
import android.graphics.BitmapFactory;
import android.graphics.Color;
import java.io.ByteArrayOutputStream;
import java.io.File;
import java.io.FileOutputStream;
import java.io.InputStream;
import java.net.HttpURLConnection;
import java.net.URL;
import java.nio.charset.StandardCharsets;
import java.text.SimpleDateFormat;
import java.util.ArrayList;
import java.util.Calendar;
import java.util.Collections;
import java.util.HashMap;
import java.util.HashSet;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Locale;
import java.util.Map;
import java.util.Set;
import java.util.TimeZone;
import org.json.JSONArray;
import org.json.JSONObject;

/**
 * Widget'larin veri katmani: haber feed'i (pipeline'in data dali), piyasa gecmisi,
 * Super Lig (TheSportsDB) ve haber gorselleri. Her sey uygulamanin dosyalarinda onbelleklenir;
 * widget'lar her zaman onbellekten cizilir, ag islemleri yalnizca RefreshJob'da yapilir.
 */
public final class WidgetData {

    static final String[] FEED_URLS = {
        "https://raw.githubusercontent.com/awendorr/newshit/data/feed.json",
        "https://raw.githubusercontent.com/awendorr/newshit/data-preview/feed.json",
    };
    /** ESPN'in herkese acik (anahtarsiz) Super Lig uclari; canli dakika da veriyor. */
    static final String ESPN = "https://site.api.espn.com/apis/site/v2/sports/soccer/tur.1/";
    static final String ESPN_STANDINGS = "https://site.api.espn.com/apis/v2/sports/soccer/tur.1/standings";

    static final String PREFS = "newshit.widget";
    static final int DEFAULT_ACCENT = 0xFFA0682D;

    private WidgetData() {}

    // ---------------------------------------------------------------- modeller

    public static final class Article {
        String id, title, source, category, image, url, lang;
        long time;
        boolean breaking, translated;
        int priority;
    }

    public static final class Event {
        String conflict, place, title;
        double lat, lng;
        long time;
        int severity;
    }

    public static final class Quote {
        String symbol;
        double value;
        Double change; // yuzde
        List<Double> history = new ArrayList<>();
    }

    public static final class TeamRow {
        String id, name;
        int rank, points, played;
    }

    public static final class Match {
        String home, away, state, clock;
        Integer hs, as;
        long time;
        boolean finished() { return "post".equals(state) && hs != null && as != null; }
        boolean live() { return "in".equals(state); }
    }

    public static final class Football {
        List<TeamRow> table = new ArrayList<>();
        List<Match> past = new ArrayList<>();
        List<Match> next = new ArrayList<>();
        Map<String, List<Match>> teamLast = new HashMap<>();
        Map<String, List<Match>> teamNext = new HashMap<>();
        long fetched;
    }

    public static final class Snapshot {
        List<Article> articles = new ArrayList<>();
        List<Event> events = new ArrayList<>();
        List<Quote> quotes = new ArrayList<>();
        Football football = new Football();
        long generated, fetched;
        boolean empty() { return articles.isEmpty(); }
    }

    // ---------------------------------------------------------------- onbellek okuma

    private static Snapshot cached;
    private static long cachedStamp = -1;

    static synchronized Snapshot load(Context ctx) {
        File f = new File(ctx.getFilesDir(), "widget_feed.json");
        File fb = new File(ctx.getFilesDir(), "widget_football.json");
        long stamp = f.lastModified() * 31 + fb.lastModified() + prefs(ctx).getLong("hist_stamp", 0);
        if (cached != null && stamp == cachedStamp) return cached;
        Snapshot s = new Snapshot();
        try {
            if (f.exists()) parseFeed(s, new JSONObject(readFile(f)));
            s.fetched = f.lastModified();
        } catch (Exception ignored) {}
        try {
            if (fb.exists()) parseFootball(s.football, new JSONObject(readFile(fb)));
        } catch (Exception ignored) {}
        attachHistory(ctx, s);
        cached = s;
        cachedStamp = stamp;
        return s;
    }

    private static void parseFeed(Snapshot s, JSONObject o) {
        s.generated = parseTime(o.optString("generated_at"));
        JSONArray arr = o.optJSONArray("articles");
        if (arr != null) {
            for (int i = 0; i < arr.length(); i++) {
                JSONObject a = arr.optJSONObject(i);
                if (a == null) continue;
                Article x = new Article();
                x.id = a.optString("id");
                x.title = a.optString("title");
                JSONObject src = a.optJSONObject("source");
                x.source = src != null ? src.optString("name") : "";
                x.category = a.optString("category");
                x.image = a.optString("image_url", null);
                if (x.image != null && (x.image.isEmpty() || !x.image.startsWith("http"))) x.image = null;
                x.url = a.optString("url");
                x.lang = a.optString("lang_original", "tr");
                x.translated = a.optBoolean("translated");
                x.time = parseTime(a.optString("published_at"));
                x.breaking = a.optBoolean("breaking");
                x.priority = a.optInt("priority", 50);
                if (!x.title.isEmpty()) s.articles.add(x);
            }
        }
        Collections.sort(s.articles, (p, q) -> Long.compare(q.time, p.time));
        JSONArray ev = o.optJSONArray("conflict_events");
        if (ev != null) {
            for (int i = 0; i < ev.length(); i++) {
                JSONObject e = ev.optJSONObject(i);
                if (e == null) continue;
                Event x = new Event();
                x.conflict = e.optString("conflict_id");
                x.place = e.optString("place");
                x.title = e.optString("title");
                x.lat = e.optDouble("lat", 0);
                x.lng = e.optDouble("lng", 0);
                x.time = parseTime(e.optString("occurred_at"));
                x.severity = e.optInt("severity", 1);
                s.events.add(x);
            }
        }
        Collections.sort(s.events, (p, q) -> Long.compare(q.time, p.time));
        JSONArray m = o.optJSONArray("markets");
        if (m != null) {
            for (int i = 0; i < m.length(); i++) {
                JSONObject q = m.optJSONObject(i);
                if (q == null) continue;
                Quote x = new Quote();
                x.symbol = q.optString("symbol");
                x.value = q.optDouble("value", Double.NaN);
                if (!q.isNull("change_pct") && q.has("change_pct")) x.change = q.optDouble("change_pct");
                if (!Double.isNaN(x.value)) s.quotes.add(x);
            }
        }
    }

    /** widget_football.json: ESPN'den donusturulmus sade bicim (bkz. refreshFootball) */
    private static void parseFootball(Football fb, JSONObject o) {
        fb.fetched = o.optLong("_fetched");
        JSONArray t = o.optJSONArray("table");
        if (t != null) {
            for (int i = 0; i < t.length(); i++) {
                JSONObject r = t.optJSONObject(i);
                if (r == null) continue;
                TeamRow x = new TeamRow();
                x.id = r.optString("id");
                x.name = r.optString("name");
                x.rank = r.optInt("rank", i + 1);
                x.points = r.optInt("points");
                x.played = r.optInt("played");
                fb.table.add(x);
            }
            Collections.sort(fb.table, (a, b) -> Integer.compare(a.rank, b.rank));
        }
        for (Match m : matches(o.optJSONArray("events"))) {
            if (m.finished()) fb.past.add(m);
            else if (!"post".equals(m.state)) fb.next.add(m);
        }
        Collections.sort(fb.past, (a, b) -> Long.compare(b.time, a.time));
        Collections.sort(fb.next, (a, b) -> Long.compare(a.time, b.time));
        JSONObject te = o.optJSONObject("teamEvents");
        if (te != null) {
            for (java.util.Iterator<String> it = te.keys(); it.hasNext(); ) {
                String k = it.next();
                List<Match> last = new ArrayList<>(), next = new ArrayList<>();
                for (Match m : matches(te.optJSONArray(k))) {
                    if (m.finished()) last.add(m);
                    else if (!"post".equals(m.state)) next.add(m);
                }
                Collections.sort(last, (a, b) -> Long.compare(b.time, a.time));
                Collections.sort(next, (a, b) -> Long.compare(a.time, b.time));
                fb.teamLast.put(k, last);
                fb.teamNext.put(k, next);
            }
        }
    }

    private static List<Match> matches(JSONArray a) {
        List<Match> out = new ArrayList<>();
        if (a == null) return out;
        for (int i = 0; i < a.length(); i++) {
            JSONObject e = a.optJSONObject(i);
            if (e == null) continue;
            Match m = new Match();
            m.home = e.optString("home");
            m.away = e.optString("away");
            m.state = e.optString("state");
            m.clock = e.optString("clock");
            m.time = e.optLong("time");
            if (e.has("hs") && !e.isNull("hs")) m.hs = e.optInt("hs");
            if (e.has("as") && !e.isNull("as")) m.as = e.optInt("as");
            if (!m.home.isEmpty()) out.add(m);
        }
        return out;
    }

    /** ESPN olayini sade bicime cevirir (scoreboard ve takim fiksturu ayni yapida) */
    private static JSONObject espnEvent(JSONObject e) throws Exception {
        JSONArray comps = e.optJSONArray("competitions");
        JSONObject c = comps != null ? comps.optJSONObject(0) : null;
        if (c == null) return null;
        JSONObject st = c.optJSONObject("status");
        if (st == null) st = e.optJSONObject("status");
        JSONObject type = st != null ? st.optJSONObject("type") : null;
        String state = type != null ? type.optString("state") : "";
        JSONObject out = new JSONObject();
        out.put("id", e.optString("id"));
        out.put("time", parseTime(e.optString("date")));
        out.put("state", state);
        String clock = st != null ? st.optString("displayClock") : "";
        if ("in".equals(state) && type != null && "STATUS_HALFTIME".equals(type.optString("name"))) clock = "İY";
        out.put("clock", clock);
        JSONArray cs = c.optJSONArray("competitors");
        if (cs == null) return null;
        for (int i = 0; i < cs.length(); i++) {
            JSONObject t = cs.optJSONObject(i);
            if (t == null) continue;
            boolean home = "home".equals(t.optString("homeAway"));
            JSONObject team = t.optJSONObject("team");
            out.put(home ? "home" : "away", team != null ? team.optString("displayName") : "");
            if (!"pre".equals(state)) {
                Object sc = t.opt("score");
                String v = sc instanceof JSONObject ? ((JSONObject) sc).optString("displayValue") : sc != null ? String.valueOf(sc) : "";
                try {
                    out.put(home ? "hs" : "as", Integer.parseInt(v.trim()));
                } catch (Exception ignored) {}
            }
        }
        return out;
    }

    // ---------------------------------------------------------------- ag

    /** Feed'i indirir (gerekirse). true: yeni veri geldi. */
    static boolean refreshFeed(Context ctx, boolean force) {
        File f = new File(ctx.getFilesDir(), "widget_feed.json");
        if (!force && f.exists() && System.currentTimeMillis() - f.lastModified() < 20 * 60_000L) return false;
        for (String u : FEED_URLS) {
            try {
                byte[] body = get(u, 8_000_000);
                JSONObject o = new JSONObject(new String(body, StandardCharsets.UTF_8));
                if (o.optJSONArray("articles") == null || o.optJSONArray("articles").length() == 0) continue;
                writeFile(f, body);
                recordHistory(ctx, o.optJSONArray("markets"));
                return true;
            } catch (Exception ignored) {}
        }
        return false;
    }

    static void refreshFootball(Context ctx, Set<String> teams, boolean force) {
        File f = new File(ctx.getFilesDir(), "widget_football.json");
        if (!force && f.exists()) {
            try {
                JSONObject old = new JSONObject(readFile(f));
                JSONObject te = old.optJSONObject("teamEvents");
                boolean all = true;
                for (String t : teams) if (te == null || !te.has(t)) all = false;
                // mac saatlerinde 5 dk, diger zamanlarda 25 dk bekle
                long ttl = matchTime(old.optJSONArray("events")) ? 5 * 60_000L : 25 * 60_000L;
                if (all && System.currentTimeMillis() - f.lastModified() < ttl) return;
            } catch (Exception ignored) {}
        }
        try {
            JSONObject out = new JSONObject();
            out.put("_fetched", System.currentTimeMillis());
            JSONArray table = new JSONArray();
            JSONObject st = getJson(ESPN_STANDINGS);
            JSONArray children = st != null ? st.optJSONArray("children") : null;
            JSONObject group = children != null ? children.optJSONObject(0) : null;
            JSONObject stand = group != null ? group.optJSONObject("standings") : null;
            JSONArray entries = stand != null ? stand.optJSONArray("entries") : null;
            if (entries != null) {
                for (int i = 0; i < entries.length(); i++) {
                    JSONObject en = entries.optJSONObject(i);
                    JSONObject team = en != null ? en.optJSONObject("team") : null;
                    if (team == null) continue;
                    JSONObject r = new JSONObject();
                    r.put("id", team.optString("id"));
                    r.put("name", team.optString("displayName"));
                    JSONArray stats = en.optJSONArray("stats");
                    for (int k = 0; stats != null && k < stats.length(); k++) {
                        JSONObject x = stats.optJSONObject(k);
                        if (x == null) continue;
                        String n = x.optString("name");
                        if ("rank".equals(n)) r.put("rank", (int) x.optDouble("value", i + 1));
                        if ("points".equals(n)) r.put("points", (int) x.optDouble("value", 0));
                        if ("gamesPlayed".equals(n)) r.put("played", (int) x.optDouble("value", 0));
                    }
                    if (!r.has("rank")) r.put("rank", i + 1);
                    table.put(r);
                }
            }
            out.put("table", table);
            // hafta: bugun ve +-3 gun (ESPN tarih araligini kabul etmiyor, gun gun)
            JSONArray events = new JSONArray();
            Set<String> seen = new HashSet<>();
            SimpleDateFormat day = new SimpleDateFormat("yyyyMMdd", Locale.US);
            day.setTimeZone(TimeZone.getTimeZone("Europe/Istanbul"));
            for (int d = -3; d <= 3; d++) {
                String q = d == 0 ? ESPN + "scoreboard" : ESPN + "scoreboard?dates=" + day.format(System.currentTimeMillis() + d * 86_400_000L);
                JSONObject sb = getJson(q);
                JSONArray evs = sb != null ? sb.optJSONArray("events") : null;
                for (int i = 0; evs != null && i < evs.length(); i++) {
                    JSONObject e = espnEvent(evs.optJSONObject(i));
                    if (e != null && seen.add(e.optString("id"))) events.put(e);
                }
            }
            out.put("events", events);
            JSONObject teamEvents = new JSONObject();
            for (String want : teams) {
                String id = null;
                for (int i = 0; i < table.length(); i++) {
                    JSONObject r = table.optJSONObject(i);
                    if (r != null && Teams.same(r.optString("name"), want)) id = r.optString("id");
                }
                if (id == null || id.isEmpty()) continue;
                JSONArray tev = new JSONArray();
                Set<String> tseen = new HashSet<>();
                for (String suffix : new String[] {"/schedule", "/schedule?fixture=true"}) {
                    JSONObject sc = getJson(ESPN + "teams/" + id + suffix);
                    JSONArray evs = sc != null ? sc.optJSONArray("events") : null;
                    for (int i = 0; evs != null && i < evs.length(); i++) {
                        JSONObject e = espnEvent(evs.optJSONObject(i));
                        if (e != null && tseen.add(e.optString("id"))) tev.put(e);
                    }
                }
                teamEvents.put(want, tev);
            }
            out.put("teamEvents", teamEvents);
            if (table.length() > 0 || events.length() > 0) writeFile(f, out.toString().getBytes(StandardCharsets.UTF_8));
        } catch (Exception ignored) {}
    }

    /**
     * Uygulamanin (WebView) zaten indirdigi veriyi widget'lara aktarir. Arka plan isi internete
     * cikamasa bile uygulama acildiginda widget'lar dolar. feedJson: feed.json'un aynisi;
     * footballJson: widget_football.json bicimi (table + events). Yeni bir sey yazildiysa true.
     */
    public static synchronized boolean acceptFromApp(Context ctx, String feedJson, String footballJson) {
        boolean changed = false;
        try {
            if (feedJson != null && !feedJson.isEmpty()) {
                JSONObject o = new JSONObject(feedJson);
                JSONArray arts = o.optJSONArray("articles");
                File f = new File(ctx.getFilesDir(), "widget_feed.json");
                long cur = 0;
                if (f.exists()) {
                    try {
                        cur = parseTime(new JSONObject(readFile(f)).optString("generated_at"));
                    } catch (Exception ignored) {}
                }
                if (arts != null && arts.length() > 0 && parseTime(o.optString("generated_at")) > cur) {
                    writeFile(f, feedJson.getBytes(StandardCharsets.UTF_8));
                    recordHistory(ctx, o.optJSONArray("markets"));
                    changed = true;
                }
            }
        } catch (Exception ignored) {}
        try {
            if (footballJson != null && !footballJson.isEmpty()) {
                JSONObject o = new JSONObject(footballJson);
                File f = new File(ctx.getFilesDir(), "widget_football.json");
                JSONObject old = null;
                if (f.exists()) {
                    try {
                        old = new JSONObject(readFile(f));
                    } catch (Exception ignored) {}
                }
                long fetched = o.optLong("_fetched");
                if (o.optJSONArray("table") != null && o.optJSONArray("table").length() > 0
                    && (old == null || old.optLong("_fetched") < fetched)) {
                    // takim fiksturleri yalnizca arka plan isinde indirilir: eskisini koru
                    if (old != null && old.has("teamEvents")) o.put("teamEvents", old.optJSONObject("teamEvents"));
                    writeFile(f, o.toString().getBytes(StandardCharsets.UTF_8));
                    changed = true;
                }
            }
        } catch (Exception ignored) {}
        return changed;
    }

    /** Canli mac var mi ya da 2 saat icinde baslayacak/bitmis mac var mi */
    private static boolean matchTime(JSONArray events) {
        if (events == null) return false;
        long now = System.currentTimeMillis();
        for (int i = 0; i < events.length(); i++) {
            JSONObject e = events.optJSONObject(i);
            if (e == null) continue;
            if ("in".equals(e.optString("state"))) return true;
            long t = e.optLong("time");
            if ("pre".equals(e.optString("state")) && t > now - 3_600_000L && t < now + 2 * 3_600_000L) return true;
        }
        return false;
    }

    /** Haber gorselini indirip kucultulmus halde onbellege alir. */
    static void prefetchImage(Context ctx, Article a) {
        if (a == null || a.image == null) return;
        File f = imageFile(ctx, a);
        if (f.exists()) return;
        try {
            byte[] b = get(a.image, 4_000_000);
            BitmapFactory.Options o = new BitmapFactory.Options();
            o.inJustDecodeBounds = true;
            BitmapFactory.decodeByteArray(b, 0, b.length, o);
            int sample = 1;
            while (o.outWidth / (sample * 2) >= 640 && o.outHeight / (sample * 2) >= 360) sample *= 2;
            o = new BitmapFactory.Options();
            o.inSampleSize = sample;
            Bitmap bm = BitmapFactory.decodeByteArray(b, 0, b.length, o);
            if (bm == null) return;
            ByteArrayOutputStream bo = new ByteArrayOutputStream();
            bm.compress(Bitmap.CompressFormat.JPEG, 82, bo);
            bm.recycle();
            writeFile(f, bo.toByteArray());
        } catch (Exception ignored) {}
    }

    static Bitmap image(Context ctx, Article a) {
        if (a == null || a.image == null) return null;
        File f = imageFile(ctx, a);
        if (!f.exists()) return null;
        try {
            return BitmapFactory.decodeFile(f.getAbsolutePath());
        } catch (Throwable t) {
            return null;
        }
    }

    private static File imageFile(Context ctx, Article a) {
        File dir = new File(ctx.getCacheDir(), "widget_img");
        //noinspection ResultOfMethodCallIgnored
        dir.mkdirs();
        return new File(dir, Integer.toHexString(a.image.hashCode()) + ".jpg");
    }

    static void pruneImages(Context ctx) {
        File dir = new File(ctx.getCacheDir(), "widget_img");
        File[] fs = dir.listFiles();
        if (fs == null) return;
        long old = System.currentTimeMillis() - 3 * 86_400_000L;
        for (File f : fs) if (f.lastModified() < old) //noinspection ResultOfMethodCallIgnored
            f.delete();
    }

    private static JSONObject getJson(String u) {
        try {
            return new JSONObject(new String(get(u, 3_000_000), StandardCharsets.UTF_8));
        } catch (Exception e) {
            return null;
        }
    }

    private static byte[] get(String u, int max) throws Exception {
        HttpURLConnection c = (HttpURLConnection) new URL(u).openConnection();
        c.setConnectTimeout(12_000);
        c.setReadTimeout(20_000);
        c.setInstanceFollowRedirects(true);
        c.setRequestProperty("User-Agent", "Mozilla/5.0 (Linux; Android 14) NewShit/1.0");
        try {
            if (c.getResponseCode() / 100 != 2) throw new Exception("HTTP " + c.getResponseCode());
            try (InputStream in = c.getInputStream()) {
                ByteArrayOutputStream bo = new ByteArrayOutputStream();
                byte[] buf = new byte[16384];
                int n, total = 0;
                while ((n = in.read(buf)) > 0) {
                    total += n;
                    if (total > max) throw new Exception("cok buyuk");
                    bo.write(buf, 0, n);
                }
                return bo.toByteArray();
            }
        } finally {
            c.disconnect();
        }
    }

    // ---------------------------------------------------------------- piyasa gecmisi

    /** Her feed indirildiginde fiyatlari saklar; mini grafikler bundan cizilir (son 48 kayit). */
    private static void recordHistory(Context ctx, JSONArray markets) {
        if (markets == null) return;
        SharedPreferences p = prefs(ctx);
        try {
            JSONObject h = new JSONObject(p.getString("hist", "{}"));
            long now = System.currentTimeMillis();
            for (int i = 0; i < markets.length(); i++) {
                JSONObject q = markets.optJSONObject(i);
                if (q == null) continue;
                String sym = q.optString("symbol");
                double v = q.optDouble("value", Double.NaN);
                if (Double.isNaN(v)) continue;
                JSONArray arr = h.optJSONArray(sym);
                if (arr == null) arr = new JSONArray();
                JSONArray last = arr.length() > 0 ? arr.optJSONArray(arr.length() - 1) : null;
                if (last != null && Math.abs(last.optDouble(1) - v) < 1e-9 && now - last.optLong(0) < 3 * 3_600_000L) continue;
                arr.put(new JSONArray().put(now).put(v));
                while (arr.length() > 48) arr.remove(0);
                h.put(sym, arr);
            }
            p.edit().putString("hist", h.toString()).putLong("hist_stamp", now).apply();
        } catch (Exception ignored) {}
    }

    private static void attachHistory(Context ctx, Snapshot s) {
        try {
            JSONObject h = new JSONObject(prefs(ctx).getString("hist", "{}"));
            long dayAgo = System.currentTimeMillis() - 26 * 3_600_000L;
            for (Quote q : s.quotes) {
                JSONArray arr = h.optJSONArray(q.symbol);
                if (arr == null) continue;
                Double base = null;
                for (int i = 0; i < arr.length(); i++) {
                    JSONArray e = arr.optJSONArray(i);
                    if (e == null) continue;
                    q.history.add(e.optDouble(1));
                    if (base == null && e.optLong(0) >= dayAgo) base = e.optDouble(1);
                }
                if (q.change == null && base != null && base > 0 && q.history.size() > 1) {
                    q.change = (q.value - base) / base * 100;
                }
            }
        } catch (Exception ignored) {}
    }

    // ---------------------------------------------------------------- secimler

    /** Son dakika listesi: once son dakika isaretliler, sonra en yuksek oncelikli yeniler. */
    static List<Article> breaking(Snapshot s, int n) {
        List<Article> out = new ArrayList<>();
        long since = System.currentTimeMillis() - 36 * 3_600_000L;
        for (Article a : s.articles) if (a.breaking && out.size() < n) out.add(a);
        if (out.size() < n) {
            List<Article> rest = new ArrayList<>();
            for (Article a : s.articles) if (!out.contains(a) && a.time >= since) rest.add(a);
            if (rest.isEmpty()) for (Article a : s.articles) if (!out.contains(a)) rest.add(a);
            Collections.sort(rest, (p, q) -> Integer.compare(score(q), score(p)));
            for (Article a : rest) if (out.size() < n) out.add(a);
        }
        return out;
    }

    /** Mansetler: en onemliler, ayni kategoriden en fazla iki haber; gorselli olan basa. */
    static List<Article> headlines(Snapshot s, int n) {
        List<Article> pool = new ArrayList<>(s.articles);
        long since = System.currentTimeMillis() - 30 * 3_600_000L;
        List<Article> recent = new ArrayList<>();
        for (Article a : pool) if (a.time >= since) recent.add(a);
        if (recent.size() >= n) pool = recent;
        Collections.sort(pool, (p, q) -> Integer.compare(score(q), score(p)));
        Map<String, Integer> per = new HashMap<>();
        List<Article> out = new ArrayList<>();
        for (Article a : pool) {
            int c = per.containsKey(a.category) ? per.get(a.category) : 0;
            if (c >= 2) continue;
            per.put(a.category, c + 1);
            out.add(a);
            if (out.size() >= n) break;
        }
        // ilk sirada gorselli bir haber olsun
        for (int i = 0; i < Math.min(out.size(), 4); i++) {
            if (out.get(i).image != null) {
                if (i > 0) out.add(0, out.remove(i));
                break;
            }
        }
        return out;
    }

    static Article latest(Snapshot s, String category) {
        for (Article a : s.articles) if (category.equals(a.category)) return a;
        return null;
    }

    private static int score(Article a) {
        long ageH = Math.max(0, (System.currentTimeMillis() - a.time) / 3_600_000L);
        return a.priority + (a.breaking ? 40 : 0) + (a.image != null ? 6 : 0) - (int) Math.min(60, ageH * 3);
    }

    /** Cephe ozetleri: cephe -> son pencere icindeki olaylar (yeniden eskiye) */
    static final class FrontStat {
        String id, name;
        int count;
        Event latest;
    }

    static int frontWindowHours(Snapshot s) {
        long now = System.currentTimeMillis();
        for (Event e : s.events) if (e.time >= now - 24 * 3_600_000L) return 24;
        return 72;
    }

    static List<FrontStat> fronts(Snapshot s) {
        int hours = frontWindowHours(s);
        long since = System.currentTimeMillis() - hours * 3_600_000L;
        LinkedHashMap<String, FrontStat> m = new LinkedHashMap<>();
        for (Event e : s.events) {
            if (e.time < since) continue;
            FrontStat f = m.get(e.conflict);
            if (f == null) {
                f = new FrontStat();
                f.id = e.conflict;
                f.name = frontName(e.conflict);
                f.latest = e;
                m.put(e.conflict, f);
            }
            f.count++;
        }
        List<FrontStat> out = new ArrayList<>(m.values());
        Collections.sort(out, (a, b) -> Integer.compare(b.count, a.count));
        return out;
    }

    static String frontName(String id) {
        switch (id == null ? "" : id) {
            case "ukrayna-rusya": return "Ukrayna";
            case "israil-gazze": return "Gazze";
            case "israil-lubnan": return "Lübnan";
            case "iran": return "İran";
            case "yemen": return "Yemen";
            case "suriye": return "Suriye";
            case "sudan": return "Sudan";
            case "turkiye-teror": return "Terörle mücadele";
            default: return id == null ? "" : id;
        }
    }

    /** Haritada cephe noktasi icin varsayilan konum (olay konumu yoksa) */
    static double[] frontCenter(String id) {
        switch (id == null ? "" : id) {
            case "ukrayna-rusya": return new double[] {36.5, 48.3};
            case "israil-gazze": return new double[] {34.4, 31.45};
            case "israil-lubnan": return new double[] {35.5, 33.3};
            case "iran": return new double[] {51.4, 35.7};
            case "yemen": return new double[] {44.2, 15.4};
            case "suriye": return new double[] {37.2, 36.2};
            case "sudan": return new double[] {32.5, 15.6};
            case "turkiye-teror": return new double[] {43.6, 37.3};
            default: return null;
        }
    }

    // ---------------------------------------------------------------- ayarlar

    static SharedPreferences prefs(Context ctx) {
        return ctx.getSharedPreferences(PREFS, Context.MODE_PRIVATE);
    }

    static int accent(Context ctx) {
        String hex = prefs(ctx).getString("accent", null);
        if (hex != null) {
            try {
                return Color.parseColor(hex.startsWith("#") ? hex : "#" + hex);
            } catch (Exception ignored) {}
        }
        return DEFAULT_ACCENT;
    }

    static void setAccent(Context ctx, String hex) {
        prefs(ctx).edit().putString("accent", hex.startsWith("#") ? hex : "#" + hex).apply();
    }

    static String cfg(Context ctx, int widgetId, String key, String def) {
        return prefs(ctx).getString("cfg_" + widgetId + "_" + key, def);
    }

    static void setCfg(Context ctx, int widgetId, String key, String value) {
        prefs(ctx).edit().putString("cfg_" + widgetId + "_" + key, value).apply();
    }

    static void dropCfg(Context ctx, int widgetId) {
        SharedPreferences p = prefs(ctx);
        SharedPreferences.Editor e = p.edit();
        for (String k : new HashSet<>(p.getAll().keySet())) if (k.startsWith("cfg_" + widgetId + "_")) e.remove(k);
        e.apply();
    }

    // ---------------------------------------------------------------- yardimcilar

    static String season() {
        Calendar c = Calendar.getInstance();
        int y = c.get(Calendar.YEAR);
        return c.get(Calendar.MONTH) >= Calendar.JULY ? y + "-" + (y + 1) : (y - 1) + "-" + y;
    }

    static String ago(long t) {
        if (t <= 0) return "";
        long m = (System.currentTimeMillis() - t) / 60_000L;
        if (m < 1) return "şimdi";
        if (m < 60) return m + " dk";
        if (m < 24 * 60) return (m / 60) + " sa";
        return (m / 1440) + " gün";
    }

    static String clock(long t) {
        SimpleDateFormat f = new SimpleDateFormat("HH:mm", Locale.forLanguageTag("tr"));
        return f.format(t);
    }

    static String dayClock(long t) {
        Calendar now = Calendar.getInstance(), c = Calendar.getInstance();
        c.setTimeInMillis(t);
        String hm = clock(t);
        if (now.get(Calendar.YEAR) == c.get(Calendar.YEAR) && now.get(Calendar.DAY_OF_YEAR) == c.get(Calendar.DAY_OF_YEAR)) return "Bugün " + hm;
        now.add(Calendar.DAY_OF_YEAR, 1);
        if (now.get(Calendar.YEAR) == c.get(Calendar.YEAR) && now.get(Calendar.DAY_OF_YEAR) == c.get(Calendar.DAY_OF_YEAR)) return "Yarın " + hm;
        return new SimpleDateFormat("EEE HH:mm", Locale.forLanguageTag("tr")).format(t);
    }

    static String langName(String code) {
        switch (code == null ? "" : code) {
            case "en": return "İngilizceden";
            case "ar": return "Arapçadan";
            case "ru": return "Rusçadan";
            case "uk": return "Ukraynacadan";
            case "de": return "Almancadan";
            case "fr": return "Fransızcadan";
            case "he": return "İbraniceden";
            case "fa": return "Farsçadan";
            default: return "Yabancı dilden";
        }
    }

    static long parseTime(String s) {
        if (s == null || s.isEmpty() || "null".equals(s)) return 0;
        String[] fmts = {"yyyy-MM-dd'T'HH:mm:ssX", "yyyy-MM-dd'T'HH:mm:ss.SSSX", "yyyy-MM-dd'T'HH:mmX", "yyyy-MM-dd HH:mm:ss"};
        for (String f : fmts) {
            try {
                SimpleDateFormat p = new SimpleDateFormat(f, Locale.US);
                p.setTimeZone(TimeZone.getTimeZone("UTC"));
                return p.parse(s).getTime();
            } catch (Exception ignored) {}
        }
        return 0;
    }

    private static Integer optInteger(JSONObject o, String k) {
        if (!o.has(k) || o.isNull(k)) return null;
        String v = o.optString(k);
        if (v.isEmpty() || "null".equals(v)) return null;
        try {
            return Integer.parseInt(v.trim());
        } catch (Exception e) {
            return null;
        }
    }

    private static int parseInt(String s, int def) {
        try {
            return Integer.parseInt(s.trim());
        } catch (Exception e) {
            return def;
        }
    }

    private static String readFile(File f) throws Exception {
        try (InputStream in = new java.io.FileInputStream(f)) {
            ByteArrayOutputStream bo = new ByteArrayOutputStream();
            byte[] buf = new byte[16384];
            int n;
            while ((n = in.read(buf)) > 0) bo.write(buf, 0, n);
            return new String(bo.toByteArray(), StandardCharsets.UTF_8);
        }
    }

    private static void writeFile(File f, byte[] b) throws Exception {
        File tmp = new File(f.getParentFile(), f.getName() + ".tmp");
        try (FileOutputStream o = new FileOutputStream(tmp)) {
            o.write(b);
        }
        if (!tmp.renameTo(f)) {
            try (FileOutputStream o = new FileOutputStream(f)) {
                o.write(b);
            }
            //noinspection ResultOfMethodCallIgnored
            tmp.delete();
        }
    }
}
