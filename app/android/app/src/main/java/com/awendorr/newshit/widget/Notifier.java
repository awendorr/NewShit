package com.awendorr.newshit.widget;

import android.Manifest;
import android.app.Notification;
import android.app.NotificationChannel;
import android.app.NotificationManager;
import android.app.PendingIntent;
import android.content.Context;
import android.content.Intent;
import android.content.SharedPreferences;
import android.content.pm.PackageManager;
import android.os.Build;
import java.io.File;
import java.util.ArrayList;
import java.util.Arrays;
import java.util.Collections;
import java.util.HashSet;
import java.util.LinkedHashSet;
import java.util.List;
import java.util.Set;
import org.json.JSONArray;
import org.json.JSONObject;

/**
 * Telefon bildirimleri. RefreshJob her 15 dakikada bir feed'i (ve gerekirse Super Lig skorlarini)
 * indirdikten sonra check() cagrilir; kullanicinin sectigi turde yeni haber ya da gol varsa bildirim atilir.
 *
 * Turler: son_dakika (son dakika isaretli haberler), sehitler, savas, superlig, yapay_zeka, ekonomi_tr
 * (bu kategorilerde birden fazla kaynagin verdigi onemli haberler) ve gol (Super Lig canli skor).
 */
public final class Notifier {

    public static final String EXTRA_ARTICLE = "newshit.article";
    static final String P = "newshit.notify";
    static final String CH_NEWS = "haberler";
    static final String CH_GOAL = "goller";
    static final String DEFAULT_CATS = "son_dakika,sehitler,gol";
    private static final int MAX_PER_RUN = 4;

    private Notifier() {}

    static SharedPreferences prefs(Context ctx) {
        return ctx.getSharedPreferences(P, Context.MODE_PRIVATE);
    }

    public static boolean enabled(Context ctx) {
        return prefs(ctx).getBoolean("enabled", false);
    }

    public static String cats(Context ctx) {
        return prefs(ctx).getString("cats", DEFAULT_CATS);
    }

    public static boolean permitted(Context ctx) {
        if (Build.VERSION.SDK_INT >= 33
            && ctx.checkSelfPermission(Manifest.permission.POST_NOTIFICATIONS) != PackageManager.PERMISSION_GRANTED) return false;
        NotificationManager nm = ctx.getSystemService(NotificationManager.class);
        return nm == null || nm.areNotificationsEnabled();
    }

    /** Uygulamadaki ayarlardan cagrilir. Ilk acilista eski haberler icin bildirim yagmasin diye baslangic ani kaydedilir. */
    public static void configure(Context ctx, boolean on, String cats) {
        SharedPreferences p = prefs(ctx);
        SharedPreferences.Editor e = p.edit();
        if (on && !p.getBoolean("enabled", false)) e.putLong("since", System.currentTimeMillis());
        e.putBoolean("enabled", on).putString("cats", cats == null ? DEFAULT_CATS : cats).apply();
        if (on) {
            channels(ctx);
            RefreshJob.schedule(ctx);
            RefreshJob.runNow(ctx, false);
        }
    }

    static void channels(Context ctx) {
        NotificationManager nm = ctx.getSystemService(NotificationManager.class);
        if (nm == null) return;
        NotificationChannel news = new NotificationChannel(CH_NEWS, "Haberler", NotificationManager.IMPORTANCE_HIGH);
        news.setDescription("Son dakika ve seçtiğin kategorilerdeki önemli haberler");
        nm.createNotificationChannel(news);
        NotificationChannel goal = new NotificationChannel(CH_GOAL, "Süper Lig golleri", NotificationManager.IMPORTANCE_DEFAULT);
        goal.setDescription("Canlı maçlarda goller ve maç sonuçları");
        nm.createNotificationChannel(goal);
    }

    // ---------------------------------------------------------------- haberler

    static void check(Context ctx) {
        if (!enabled(ctx) || !permitted(ctx)) return;
        channels(ctx);
        Set<String> cats = new HashSet<>(Arrays.asList(cats(ctx).split(",")));
        try {
            news(ctx, cats);
        } catch (Exception ignored) {}
        if (cats.contains("gol")) {
            try {
                goals(ctx);
            } catch (Exception ignored) {}
        }
    }

    private static final class Item {
        String id, title, source, category;
        long time;
        int priority;
        boolean breaking;
    }

    private static void news(Context ctx, Set<String> cats) throws Exception {
        File f = new File(ctx.getFilesDir(), "widget_feed.json");
        if (!f.exists()) return;
        JSONArray arr = new JSONObject(read(f)).optJSONArray("articles");
        if (arr == null) return;
        SharedPreferences p = prefs(ctx);
        long since = p.getLong("since", System.currentTimeMillis());
        Set<String> seen = new LinkedHashSet<>(Arrays.asList(p.getString("seen", "").split(",")));
        List<Item> out = new ArrayList<>();
        for (int i = 0; i < arr.length(); i++) {
            JSONObject a = arr.optJSONObject(i);
            if (a == null) continue;
            Item x = new Item();
            x.id = a.optString("id");
            x.title = a.optString("title").replaceFirst("(?i)^\\s*(son\\s*dak[iıİI]ka|breaking)\\s*[:|!\\-–—]*\\s*", "");
            JSONObject src = a.optJSONObject("source");
            x.source = src != null ? src.optString("name") : "";
            x.category = a.optString("category");
            x.time = WidgetData.parseTime(a.optString("published_at"));
            x.priority = a.optInt("priority");
            x.breaking = a.optBoolean("breaking");
            JSONArray also = a.optJSONArray("also_reported_by");
            boolean important = also != null && also.length() > 0;
            if (x.id.isEmpty() || x.time <= since || seen.contains(x.id)) continue;
            boolean want = (x.breaking && cats.contains("son_dakika"))
                || (cats.contains(x.category) && ("sehitler".equals(x.category) || important || x.breaking));
            if (want) out.add(x);
        }
        if (out.isEmpty()) return;
        Collections.sort(out, (a, b) -> Integer.compare(b.priority, a.priority));
        NotificationManager nm = ctx.getSystemService(NotificationManager.class);
        int n = 0;
        for (Item x : out) {
            seen.add(x.id);
            if (n++ >= MAX_PER_RUN) continue; // geri kalanlar sessizce "goruldu" sayilir
            String label = x.breaking ? "Son dakika" : label(x.category);
            Notification.Builder b = new Notification.Builder(ctx, CH_NEWS)
                .setSmallIcon(com.awendorr.newshit.R.drawable.ic_stat_newshit)
                .setColor(WidgetData.accent(ctx))
                .setContentTitle(label + " · " + x.source)
                .setContentText(x.title)
                .setStyle(new Notification.BigTextStyle().bigText(x.title))
                .setWhen(x.time)
                .setShowWhen(true)
                .setAutoCancel(true)
                .setGroup("newshit.news")
                .setContentIntent(open(ctx, x.id, x.id.hashCode()));
            nm.notify(x.id.hashCode(), b.build());
        }
        if (n > 1) {
            nm.notify(1, new Notification.Builder(ctx, CH_NEWS)
                .setSmallIcon(com.awendorr.newshit.R.drawable.ic_stat_newshit)
                .setColor(WidgetData.accent(ctx))
                .setContentTitle("NewShit")
                .setContentText(n + " yeni haber")
                .setGroup("newshit.news")
                .setGroupSummary(true)
                .setAutoCancel(true)
                .setContentIntent(open(ctx, null, 1))
                .build());
        }
        // en son 400 kimligi sakla
        List<String> keep = new ArrayList<>(seen);
        if (keep.size() > 400) keep = keep.subList(keep.size() - 400, keep.size());
        p.edit().putString("seen", String.join(",", keep)).apply();
    }

    static String label(String cat) {
        switch (cat) {
            case "sehitler": return "Şehitlerimiz";
            case "savas": return "Savaş";
            case "superlig": return "Süper Lig";
            case "yapay_zeka": return "Yapay zekâ";
            case "ekonomi_tr": return "Ekonomi";
            case "siyaset": return "Siyaset";
            case "turkiye": return "Türkiye";
            default: return "Haber";
        }
    }

    // ---------------------------------------------------------------- goller

    private static void goals(Context ctx) throws Exception {
        WidgetData.refreshFootball(ctx, new HashSet<>(), false);
        File f = new File(ctx.getFilesDir(), "widget_football.json");
        if (!f.exists()) return;
        JSONArray ev = new JSONObject(read(f)).optJSONArray("events");
        if (ev == null) return;
        SharedPreferences p = prefs(ctx);
        SharedPreferences.Editor ed = p.edit();
        NotificationManager nm = ctx.getSystemService(NotificationManager.class);
        long now = System.currentTimeMillis();
        for (int i = 0; i < ev.length(); i++) {
            JSONObject m = ev.optJSONObject(i);
            if (m == null) continue;
            String state = m.optString("state");
            if ("pre".equals(state) || m.isNull("hs") || m.isNull("as")) continue;
            long time = m.optLong("time");
            if (now - time > 4 * 3_600_000L) continue; // yalnizca bugunku maclar
            String home = Teams.display(m.optString("home"));
            String away = Teams.display(m.optString("away"));
            String key = "m_" + home + "_" + away + "_" + time;
            String score = m.optInt("hs") + "–" + m.optInt("as");
            String prev = p.getString(key, null);
            String now_ = state + "|" + score;
            if (now_.equals(prev)) continue;
            ed.putString(key, now_);
            if (prev == null && "post".equals(state)) continue; // izlemeye basladigimizda zaten bitmis
            String title;
            if ("post".equals(state)) title = "Maç sonucu";
            else if (prev != null && !prev.endsWith("|" + score)) title = "GOL! " + m.optString("clock");
            else if (prev == null && !"0–0".equals(score)) title = "Canlı · " + m.optString("clock");
            else continue;
            nm.notify(key.hashCode(), new Notification.Builder(ctx, CH_GOAL)
                .setSmallIcon(com.awendorr.newshit.R.drawable.ic_stat_newshit)
                .setColor(WidgetData.accent(ctx))
                .setContentTitle(title.trim())
                .setContentText(home + " " + score + " " + away)
                .setAutoCancel(true)
                .setContentIntent(open(ctx, "spor", key.hashCode()))
                .build());
        }
        ed.apply();
    }

    // ---------------------------------------------------------------- yardimcilar

    static PendingIntent open(Context ctx, String article, int req) {
        Intent i = new Intent();
        i.setClassName(ctx, "com.awendorr.newshit.MainActivity");
        i.setFlags(Intent.FLAG_ACTIVITY_NEW_TASK | Intent.FLAG_ACTIVITY_SINGLE_TOP);
        if (article != null) i.putExtra(EXTRA_ARTICLE, article);
        return PendingIntent.getActivity(ctx, req, i, PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE);
    }

    /** "Deneme bildirimi" dugmesi icin */
    public static boolean test(Context ctx) {
        if (!permitted(ctx)) return false;
        channels(ctx);
        ctx.getSystemService(NotificationManager.class).notify(2, new Notification.Builder(ctx, CH_NEWS)
            .setSmallIcon(com.awendorr.newshit.R.drawable.ic_stat_newshit)
            .setColor(WidgetData.accent(ctx))
            .setContentTitle("NewShit bildirimleri açık")
            .setContentText("Seçtiğin türde yeni bir haber olunca burada göreceksin.")
            .setAutoCancel(true)
            .setContentIntent(open(ctx, null, 2))
            .build());
        return true;
    }

    private static String read(File f) throws Exception {
        return new String(java.nio.file.Files.readAllBytes(f.toPath()), java.nio.charset.StandardCharsets.UTF_8);
    }
}
