package com.awendorr.newshit.widget;

import android.content.Context;
import android.graphics.Bitmap;
import android.graphics.BitmapFactory;
import android.graphics.Path;
import android.graphics.RectF;
import com.awendorr.newshit.R;
import com.awendorr.newshit.widget.WidgetData.Article;
import com.awendorr.newshit.widget.WidgetData.Event;
import com.awendorr.newshit.widget.WidgetData.FrontStat;
import com.awendorr.newshit.widget.WidgetData.Match;
import com.awendorr.newshit.widget.WidgetData.Quote;
import com.awendorr.newshit.widget.WidgetData.Snapshot;
import com.awendorr.newshit.widget.WidgetData.TeamRow;
import java.text.DecimalFormat;
import java.text.DecimalFormatSymbols;
import java.text.SimpleDateFormat;
import java.util.ArrayList;
import java.util.Arrays;
import java.util.List;
import java.util.Locale;

/**
 * Widget cizimleri. Olculer dp; widget/adim*.png tasarimlariyla birebir.
 * Boyut kademeleri: genislik <180 (2 hucre), <260 (3 hucre), daha genis (4-5 hucre);
 * yukseklik <110 (1 sira), <230 (2 sira), daha uzun (4 sira).
 */
final class Render {

    static final long SLOT = 15 * 60_000L;
    static final Locale TR = Locale.forLanguageTag("tr");

    private Render() {}

    static Bitmap draw(Context ctx, String kind, int widgetId, float w, float h) {
        Snapshot s = WidgetData.load(ctx);
        Gfx g = new Gfx(w, h, ctx.getResources().getDisplayMetrics().density, WidgetData.accent(ctx));
        try {
            switch (kind) {
                case Widgets.SON_DAKIKA: sonDakika(ctx, g, s); break;
                case Widgets.MANSET: manset(ctx, g, s); break;
                case Widgets.SERIT: serit(ctx, g, s); break;
                case Widgets.PIYASA: piyasa(ctx, g, s, widgetId); break;
                case Widgets.TAKIMIM: takimim(ctx, g, s, widgetId); break;
                case Widgets.LIG: lig(g, s); break;
                case Widgets.CEPHE: cephe(g, s); break;
                case Widgets.HARITA: harita(ctx, g, s); break;
                case Widgets.PANO: pano(ctx, g, s, widgetId); break;
                default: g.card(Gfx.BG);
            }
        } catch (Exception e) {
            g.card(Gfx.BG);
            message(g, "NewShit", "Widget çizilemedi");
        }
        return g.bitmap;
    }

    static int slot() {
        return (int) (System.currentTimeMillis() / SLOT);
    }

    private static void message(Gfx g, String title, String msg) {
        g.header(title, 13, 12, g.w - 13, null, 0);
        g.text(msg, 13, 40, g.w - 26, 12, Gfx.MUTED2, Gfx.SANS, 4);
    }

    private static boolean noNews(Gfx g, Snapshot s, String title) {
        if (!s.empty()) return false;
        g.card(Gfx.BG);
        message(g, title, "Haberler yükleniyor… İnternet bağlantısı olunca birkaç dakika içinde gelir.");
        return true;
    }

    private static int pillFg(int accent) {
        return Gfx.light(accent) ? Gfx.BG_DEEP : 0xFFFFFFFF;
    }

    static String catLabel(String c) {
        switch (c == null ? "" : c) {
            case "superlig": return "Süper Lig";
            case "yapay_zeka": return "Yapay Zekâ";
            case "teknoloji": return "Teknoloji";
            case "turkiye": return "Türkiye";
            case "siyaset": return "Siyaset";
            case "sehitler": return "Şehitlerimiz";
            case "ekonomi_tr": return "Ekonomi";
            case "ekonomi_global": return "Piyasa";
            case "savas": return "Savaş Takibi";
            case "dunya": return "Dünya";
            default: return "Gündem";
        }
    }

    private static String meta(Article a, boolean withLang) {
        String m = a.source + " · " + WidgetData.ago(a.time);
        if (withLang && a.translated) m += " · " + WidgetData.langName(a.lang) + " çevrildi";
        return m;
    }

    private static String tag(Article a) {
        return a.breaking ? "SON DAKİKA" : catLabel(a.category).toUpperCase(TR);
    }

    // ================================================================ A · Son dakika (fotografli)

    static void sonDakika(Context ctx, Gfx g, Snapshot s) {
        if (noNews(g, s, "Son dakika")) return;
        List<Article> list = WidgetData.breaking(s, 6);
        int idx = slot() % list.size();
        Article a = list.get(idx);
        float w = g.w, h = g.h;
        boolean wide = w >= 200;
        RectF r = new RectF(0.5f, 0.5f, w - 0.5f, h - 0.5f);
        g.card(Gfx.BG);
        g.photo(WidgetData.image(ctx, a), r, 22, true);
        g.topShade(r, 22, 0.3f);
        g.poop(13, 13, 17, g.accent, Gfx.BG_DEEP);
        g.pill("SON DAKİKA", 36, 11, g.accent, pillFg(g.accent), 10);
        if (wide) g.line1((idx + 1) + "/" + list.size(), w - 13, 24, 60, 10, Gfx.MUTED2, Gfx.MEDIUM, 2);
        g.dots(list.size(), idx, 13, h - 17, g.accent, 0x40FFFFFF);
        g.line1(meta(a, wide), 13, h - 25, w - 26, 10.5f, 0xFFC4C4CC, Gfx.SANS, 0);
        int lines = h < 140 ? 2 : h < 200 ? 4 : 5;
        g.textAbove(a.title, 13, h - 37, w - 26, wide ? 16 : 15, Gfx.INK, Gfx.BOLD, lines);
    }

    // ================================================================ D · Mansetler (buyuk manset + liste)

    static void manset(Context ctx, Gfx g, Snapshot s) {
        if (noNews(g, s, "Manşetler")) return;
        float w = g.w, h = g.h;
        List<Article> list = WidgetData.headlines(s, 8);
        if (w < 250 && h < 230) { // dar: tek buyuk manset
            Article a = list.get(0);
            RectF r = new RectF(0.5f, 0.5f, w - 0.5f, h - 0.5f);
            g.card(Gfx.BG);
            g.photo(WidgetData.image(ctx, a), r, 22, true);
            g.topShade(r, 22, 0.3f);
            g.header("Manşetler", 13, 11, w - 13, null, 0);
            g.line1(meta(a, false), 13, h - 14, w - 26, 10.5f, 0xFFC4C4CC, Gfx.SANS, 0);
            g.textAbove(a.title, 13, h - 26, w - 26, 15, Gfx.INK, Gfx.BOLD, 4);
            return;
        }
        g.card(Gfx.BG);
        Article top = list.get(0);
        if (h < 230) {
            float split = Math.round(w * 0.52f);
            RectF pr = new RectF(10, 10, split, h - 10);
            g.photo(WidgetData.image(ctx, top), pr, 14, true);
            g.pill(tag(top), pr.left + 10, pr.top + 10, top.breaking ? g.accent : 0xCC27272A, top.breaking ? pillFg(g.accent) : Gfx.INK, 9.5f);
            g.line1(meta(top, false), pr.left + 10, pr.bottom - 10, pr.width() - 20, 10, 0xFFC4C4CC, Gfx.SANS, 0);
            g.textAbove(top.title, pr.left + 10, pr.bottom - 21, pr.width() - 20, 13.5f, Gfx.INK, Gfx.BOLD, 4);
            float x = split + 10, cw = w - x - 12;
            int n = 3;
            float ih = (h - 20) / n;
            for (int i = 0; i < n && i + 1 < list.size(); i++) {
                Article a = list.get(i + 1);
                float y = 10 + i * ih;
                g.line(x, y, x + cw, y, Gfx.LINE, 1);
                float th = g.text(a.title, x, y + 6, cw, 11.5f, Gfx.INK, Gfx.MEDIUM, 2);
                g.line1(a.source + " · " + WidgetData.ago(a.time), x, y + 6 + th + 12, cw, 9.5f, Gfx.MUTED, Gfx.SANS, 0);
            }
            return;
        }
        float ph = Math.max(130, Math.min(190, h * 0.46f));
        RectF pr = new RectF(10, 10, w - 10, 10 + ph);
        g.photo(WidgetData.image(ctx, top), pr, 14, true);
        g.pill(tag(top), pr.left + 12, pr.top + 12, top.breaking ? g.accent : 0xCC27272A, top.breaking ? pillFg(g.accent) : Gfx.INK, 10);
        g.line1(meta(top, true), pr.left + 12, pr.bottom - 11, pr.width() - 24, 10.5f, 0xFFC4C4CC, Gfx.SANS, 0);
        g.textAbove(top.title, pr.left + 12, pr.bottom - 23, pr.width() - 24, 15.5f, Gfx.INK, Gfx.BOLD, 3);
        float y = pr.bottom + 10;
        int i = 1;
        while (y + 44 <= h - 8 && i < list.size()) {
            thumbRow(ctx, g, list.get(i), 14, y, w - 28, 40, 12.5f);
            y += 50;
            i++;
        }
    }

    /** Kucuk gorselli haber satiri */
    private static void thumbRow(Context ctx, Gfx g, Article a, float x, float y, float width, float th, float size) {
        g.photo(WidgetData.image(ctx, a), new RectF(x, y, x + th, y + th), th * 0.25f, false);
        float tx = x + th + 10, tw = width - th - 10;
        if (th >= 38) {
            float hh = g.text(a.title, tx, y, tw, size, Gfx.INK, Gfx.MEDIUM, 2);
            g.line1(a.source + " · " + WidgetData.ago(a.time), tx, Math.min(y + th + 2, y + hh + 12), tw, 10, Gfx.MUTED, Gfx.SANS, 0);
        } else {
            g.line1(a.title, tx, y + th * 0.45f, tw, size, Gfx.INK, Gfx.MEDIUM, 0);
            g.line1(a.source + " · " + WidgetData.ago(a.time), tx, y + th * 0.45f + 13, tw, 9.5f, Gfx.MUTED, Gfx.SANS, 0);
        }
    }

    // ================================================================ G · Kayan serit

    static void serit(Context ctx, Gfx g, Snapshot s) {
        float w = g.w, h = g.h;
        float rad = Math.min(h / 2f, 42);
        g.card(Gfx.BG, rad);
        if (s.empty()) {
            g.poop(16, h / 2f - 10, 22, g.accent, Gfx.BG);
            g.line1("Haberler yükleniyor…", 48, h / 2f + 5, w - 60, 13, Gfx.MUTED2, Gfx.MEDIUM, 0);
            return;
        }
        List<Article> list = WidgetData.breaking(s, 6);
        int idx = slot() % list.size();
        Article a = list.get(idx);
        float d = h - 16;
        float x0 = 10;
        if (d >= 34) {
            g.photo(WidgetData.image(ctx, a), new RectF(8, 8, 8 + d, 8 + d), d / 2f, false);
            x0 = 8 + d + 10;
        } else {
            x0 = 14;
        }
        float tw = w - x0 - 24;
        boolean two = h >= 70;
        float titleSize = 13;
        float th = two ? g.textHeight(a.title, tw, titleSize, Gfx.BOLD, 2) : 16;
        float block = 14 + 3 + th;
        float top = (h - block) / 2f;
        g.poop(x0, top + 1, 13, g.accent, Gfx.BG);
        float lw = g.line1("SON DAKİKA", x0 + 17, top + 10, 90, 9.5f, g.accent, Gfx.BOLD, 0);
        g.line1(" · " + a.source + " · " + WidgetData.ago(a.time), x0 + 17 + lw, top + 10, tw - lw - 17, 9.5f, Gfx.MUTED, Gfx.SANS, 0);
        if (two) g.text(a.title, x0, top + 17, tw, titleSize, Gfx.INK, Gfx.BOLD, 2);
        else g.line1(a.title, x0, top + 28, tw, titleSize, Gfx.INK, Gfx.BOLD, 0);
        int n = Math.min(list.size(), 6);
        float dh = 12 + (n - 1) * 7;
        g.vdots(n, idx, w - 18, (h - dh) / 2f, g.accent, 0x40FFFFFF);
    }

    // ================================================================ B · Piyasa (grafik kartlari)

    static final String DEFAULT_ASSETS = "USD/TRY,EUR/TRY,Gram Altın";

    static String assetLabel(String sym) {
        switch (sym) {
            case "USD/TRY": return "USD";
            case "EUR/TRY": return "EUR";
            case "GBP/TRY": return "GBP";
            case "Gram Altın": return "Gr. Altın";
            default: return sym;
        }
    }

    static String money(double v) {
        DecimalFormat f = new DecimalFormat(v >= 1000 ? "#,##0" : "#,##0.00", DecimalFormatSymbols.getInstance(TR));
        return f.format(v);
    }

    static String pct(Double c) {
        if (c == null) return null;
        DecimalFormat f = new DecimalFormat("0.00", DecimalFormatSymbols.getInstance(TR));
        return (c >= 0 ? "+" : "") + f.format(c) + "%";
    }

    private static boolean up(Quote q) {
        if (q.change != null) return q.change >= 0;
        if (q.history.size() >= 2) return q.history.get(q.history.size() - 1) >= q.history.get(0);
        return true;
    }

    static List<Quote> quotes(Context ctx, Snapshot s, int widgetId) {
        String cfg = WidgetData.cfg(ctx, widgetId, "assets", DEFAULT_ASSETS);
        List<Quote> out = new ArrayList<>();
        for (String sym : cfg.split(",")) for (Quote q : s.quotes) if (q.symbol.equals(sym.trim())) out.add(q);
        if (out.isEmpty()) out.addAll(s.quotes);
        return out;
    }

    static void piyasa(Context ctx, Gfx g, Snapshot s, int widgetId) {
        float w = g.w, h = g.h;
        g.card(Gfx.BG);
        List<Quote> qs = quotes(ctx, s, widgetId);
        if (qs.isEmpty()) {
            message(g, "Piyasa", s.empty() ? "Veriler yükleniyor…" : "Piyasa verisi yok");
            return;
        }
        int k = w < 180 ? 1 : w < 260 ? 2 : w < 400 ? 3 : 4;
        if (k == 1 || h < 110) {
            int idx = slot() % qs.size();
            Quote q = qs.get(idx);
            if (h < 110) { // 1 sira: tek satir
                g.poop(12, h / 2f - 8, 16, g.accent, Gfx.BG);
                g.line1(assetLabel(q.symbol), 34, h / 2f + 5, 60, 12, Gfx.MUTED2, Gfx.MEDIUM, 0);
                float vx = 34 + g.measure(assetLabel(q.symbol), 12, Gfx.MEDIUM) + 8;
                float vw = g.line1(money(q.value), vx, h / 2f + 6, 120, 17, Gfx.INK, Gfx.MONO_BOLD, 0);
                String c = pct(q.change);
                if (c != null) g.chip(c, vx + vw + 6, h / 2f - 8, up(q), 10);
                return;
            }
            g.header("Piyasa", 13, 12, w - 13, s.fetched > 0 ? WidgetData.clock(s.fetched) : null, Gfx.MUTED);
            g.line1(assetLabel(q.symbol), 13, 52, w - 26, 11.5f, Gfx.MUTED2, Gfx.MEDIUM, 0);
            g.line1(money(q.value), 13, 80, w - 26, 26, Gfx.INK, Gfx.MONO_BOLD, 0);
            String c = pct(q.change);
            if (c != null) g.chip(c, 13, 88, up(q), 10.5f);
            g.spark(q.history, new RectF(13, h - 52, w - 13, h - 20), up(q), true);
            if (qs.size() > 1) g.dots(qs.size(), idx, 13, h - 13, g.accent, 0x40FFFFFF);
            return;
        }
        k = Math.min(k, qs.size());
        float pad = 10, gap = 8;
        float tw = (w - pad * 2 - gap * (k - 1)) / k;
        for (int i = 0; i < k; i++) {
            Quote q = qs.get(i);
            float x = pad + i * (tw + gap);
            RectF t = new RectF(x, pad, x + tw, h - pad);
            g.round(t, 14, Gfx.TILE);
            g.line1(assetLabel(q.symbol), x + 10, t.top + 20, tw - 20, 11, Gfx.MUTED2, Gfx.MEDIUM, 0);
            float vs = tw < 95 ? 15 : 17;
            g.line1(money(q.value), x + 10, t.top + 42, tw - 20, vs, Gfx.INK, Gfx.MONO_BOLD, 0);
            String c = pct(q.change);
            if (c != null) g.chip(c, x + 10, t.top + 50, up(q), 10);
            g.spark(q.history, new RectF(x + 10, Math.max(t.top + 74, t.bottom - 44), t.right - 10, t.bottom - 10), up(q), true);
        }
    }

    // ================================================================ C1 · Takimim

    static final String DEFAULT_TEAM = "Galatasaray";

    private static boolean noFootball(Gfx g, Snapshot s) {
        WidgetData.Football fb = s.football;
        if (!fb.table.isEmpty() || !fb.past.isEmpty() || !fb.next.isEmpty()) return false;
        g.card(Gfx.BG);
        message(g, "Süper Lig", "Maç verisi alınamadı. İnternet olunca kendiliğinden yenilenir.");
        return true;
    }

    private static List<Match> teamLast(Snapshot s, String team) {
        List<Match> l = s.football.teamLast.get(team);
        List<Match> out = new ArrayList<>();
        if (l != null) out.addAll(l);
        for (Match m : s.football.past) if ((Teams.same(m.home, team) || Teams.same(m.away, team)) && !contains(out, m)) out.add(m);
        java.util.Collections.sort(out, (a, b) -> Long.compare(b.time, a.time));
        List<Match> done = new ArrayList<>();
        for (Match m : out) if (m.finished()) done.add(m);
        return done;
    }

    private static List<Match> teamNext(Snapshot s, String team) {
        List<Match> l = s.football.teamNext.get(team);
        List<Match> out = new ArrayList<>();
        if (l != null) out.addAll(l);
        for (Match m : s.football.next) if ((Teams.same(m.home, team) || Teams.same(m.away, team)) && !contains(out, m)) out.add(m);
        java.util.Collections.sort(out, (a, b) -> Long.compare(a.time, b.time));
        List<Match> fut = new ArrayList<>();
        long now = System.currentTimeMillis();
        for (Match m : out) if (!m.finished() && m.time > now - 3 * 3_600_000L) fut.add(m);
        return fut;
    }

    private static boolean contains(List<Match> l, Match m) {
        for (Match x : l) if (Teams.same(x.home, m.home) && Teams.same(x.away, m.away) && Math.abs(x.time - m.time) < 6 * 3_600_000L) return true;
        return false;
    }

    private static TeamRow row(Snapshot s, String team) {
        for (TeamRow r : s.football.table) if (Teams.same(r.name, team)) return r;
        return null;
    }

    /** Gosterilecek mac: son 36 saatte oynandiysa sonuc, yoksa siradaki mac */
    private static Match focus(Snapshot s, String team) {
        List<Match> last = teamLast(s, team), next = teamNext(s, team);
        long now = System.currentTimeMillis();
        for (Match m : next) if (m.live()) return m;
        if (!last.isEmpty() && now - last.get(0).time < 36 * 3_600_000L) return last.get(0);
        if (!next.isEmpty()) return next.get(0);
        return last.isEmpty() ? null : last.get(0);
    }

    private static void matchBlock(Gfx g, Match m, float x, float y, float width, float r, float scoreSize) {
        float cy = y + r;
        g.team(m.home, x + r, cy, r);
        g.team(m.away, x + width - r, cy, r);
        g.line1(Teams.shortName(m.home), x + r, cy + r + 13, r * 3, 10.5f, Gfx.INK, Gfx.MEDIUM, 1);
        g.line1(Teams.shortName(m.away), x + width - r, cy + r + 13, r * 3, 10.5f, Gfx.INK, Gfx.MEDIUM, 1);
        float mid = x + width / 2f;
        if (m.finished() || (m.live() && m.hs != null && m.as != null)) {
            g.line1(m.hs + "–" + m.as, mid, cy + scoreSize * 0.36f, width - r * 4, scoreSize, Gfx.INK, Gfx.MONO_BOLD, 1);
            if (m.live()) g.line1("● " + m.clock, mid, cy + scoreSize * 0.36f + 16, 70, 10, Gfx.RED, Gfx.BOLD, 1);
            else g.line1("MS", mid, cy + scoreSize * 0.36f + 16, 60, 10, Gfx.MUTED, Gfx.MEDIUM, 1);
        } else {
            g.line1("–", mid, cy + scoreSize * 0.3f, 40, scoreSize, Gfx.MUTED2, Gfx.MONO_BOLD, 1);
            g.line1(WidgetData.dayClock(m.time), mid, cy + scoreSize * 0.36f + 16, width - r * 4 + 10, 10, g.accent, Gfx.MEDIUM, 1);
        }
    }

    private static void form(Gfx g, List<Match> last, String team, float x, float y) {
        g.line1("Form", x, y + 11, 40, 10, Gfx.MUTED, Gfx.SANS, 0);
        float cx = x + 32;
        for (int i = Math.min(5, last.size()) - 1; i >= 0; i--) {
            Match m = last.get(i);
            boolean home = Teams.same(m.home, team);
            int mine = home ? m.hs : m.as, theirs = home ? m.as : m.hs;
            String t = mine > theirs ? "G" : mine == theirs ? "B" : "M";
            int col = mine > theirs ? Gfx.UP : mine == theirs ? Gfx.MUTED2 : Gfx.DOWN;
            g.round(new RectF(cx, y, cx + 15, y + 15), 4, col);
            g.line1(t, cx + 7.5f, y + 11, 15, 9, Gfx.BG_DEEP, Gfx.BOLD, 1);
            cx += 18;
        }
    }

    private static void table(Gfx g, Snapshot s, float x, float y, float width, int n, String highlight) {
        float rowH = 17;
        for (int i = 0; i < Math.min(n, s.football.table.size()); i++) {
            TeamRow r = s.football.table.get(i);
            float by = y + i * rowH + 12;
            boolean me = highlight != null && Teams.same(r.name, highlight);
            int col = me ? g.accent : Gfx.INK;
            g.line1(String.valueOf(r.rank), x, by, 16, 10.5f, Gfx.MUTED, Gfx.SANS, 0);
            g.team(r.name, x + 20, by - 4, 5);
            g.line1(Teams.shortName(r.name), x + 30, by, width - 80, 11, col, Gfx.MEDIUM, 0);
            g.line1(String.valueOf(r.played), x + width - 26, by, 24, 10.5f, Gfx.MUTED, Gfx.SANS, 2);
            g.line1(String.valueOf(r.points), x + width, by, 24, 11, col, Gfx.BOLD, 2);
        }
    }

    static void takimim(Context ctx, Gfx g, Snapshot s, int widgetId) {
        if (noFootball(g, s)) return;
        float w = g.w, h = g.h;
        String team = WidgetData.cfg(ctx, widgetId, "team", DEFAULT_TEAM);
        g.card(Gfx.BG);
        Match m = focus(s, team);
        TeamRow tr = row(s, team);
        List<Match> last = teamLast(s, team);
        if (w >= 300 && h >= 130) {
            float lw = 150;
            g.header("Süper Lig", 13, 12, lw, null, 0);
            if (m != null) matchBlock(g, m, 13, 44, lw - 13, 17, 24);
            if (!last.isEmpty()) form(g, last, team, 13, h - 28);
            g.line(lw + 12, 12, lw + 12, h - 12, Gfx.LINE, 1);
            float tx = lw + 24;
            g.line1("Puan durumu", tx, 26, w - tx - 13, 10.5f, Gfx.MUTED, Gfx.SANS, 0);
            table(g, s, tx, 34, w - tx - 13, Math.max(3, (int) ((h - 46) / 17)), team);
            return;
        }
        String star = m != null && m.live() ? "● Canlı" : "★ " + Teams.shortName(team);
        g.header("Süper Lig", 13, 12, w - 13, star, m != null && m.live() ? Gfx.RED : Gfx.MUTED2);
        if (m != null) matchBlock(g, m, 13, 42, w - 26, w < 200 ? 16 : 18, w < 200 ? 22 : 26);
        else g.line1("Maç bulunamadı", w / 2f, 70, w - 26, 11, Gfx.MUTED, Gfx.SANS, 1);
        if (w >= 200 && h >= 150) {
            if (!last.isEmpty()) form(g, last, team, 13, h - 50);
            List<Match> nx = teamNext(s, team);
            Match n = nx.isEmpty() ? null : nx.get(0);
            if (n != null && n != m) {
                g.line1("Sonraki: " + Teams.shortName(n.home) + " – " + Teams.shortName(n.away) + " · " + WidgetData.dayClock(n.time), 13, h - 14, w - 26, 10.5f, Gfx.MUTED2, Gfx.SANS, 0);
            } else if (tr != null) {
                g.line1(tr.rank + ". sıra · " + tr.points + " puan", 13, h - 14, w - 26, 10.5f, Gfx.MUTED2, Gfx.SANS, 0);
            }
        } else if (tr != null && h >= 140) {
            g.line1(tr.rank + ". sıra · " + tr.points + " puan", w / 2f, h - 14, w - 26, 10.5f, Gfx.MUTED2, Gfx.SANS, 1);
        }
    }

    // ================================================================ C2 · Tum lig

    static void lig(Gfx g, Snapshot s) {
        if (noFootball(g, s)) return;
        float w = g.w, h = g.h;
        g.card(Gfx.BG);
        boolean split = w >= 300 && !s.football.table.isEmpty();
        float lw = split ? Math.min(190, w * 0.55f) : w - 13;
        long now = System.currentTimeMillis();
        int live = 0;
        for (Match m : s.football.next) if (m.live()) live++;
        g.header("Süper Lig", 13, 12, lw, live > 0 ? live + " canlı" : null, Gfx.RED);
        int rows = Math.max(1, (int) ((h - 44) / 23));
        // son sonuclar + siradakiler, zamana gore
        List<Match> past = new ArrayList<>(s.football.past);
        List<Match> next = new ArrayList<>();
        for (Match m : s.football.next) if (!m.finished()) next.add(m);
        int nPast = Math.min(past.size(), next.isEmpty() ? rows : Math.max(rows / 2, rows - next.size()));
        List<Match> show = new ArrayList<>();
        for (int i = nPast - 1; i >= 0; i--) show.add(past.get(i));
        for (Match m : next) if (show.size() < rows) show.add(m);
        float y = 44;
        boolean narrow = lw < 200;
        for (Match m : show) {
            float cx = 13;
            float right = lw;
            float statusW = narrow ? 0 : 50;
            float teamsW = right - cx - statusW;
            g.team(m.home, cx + 6, y, 6);
            g.line1(Teams.shortName(m.home), cx + 16, y + 4, 34, 11.5f, Gfx.INK, Gfx.MEDIUM, 0);
            boolean hasScore = m.hs != null && m.as != null && (m.finished() || m.live());
            String sc = hasScore ? m.hs + "–" + m.as : "–";
            g.line1(sc, cx + teamsW / 2f, y + 4.5f, 40, 12, hasScore ? Gfx.INK : Gfx.MUTED, Gfx.MONO_BOLD, 1);
            g.line1(Teams.shortName(m.away), cx + teamsW - 16, y + 4, 34, 11.5f, Gfx.INK, Gfx.MEDIUM, 2);
            g.team(m.away, cx + teamsW - 6, y, 6);
            if (!narrow) {
                boolean on = m.live();
                String st = m.finished() ? "MS" : on ? m.clock : shortDay(m.time);
                g.line1(st, right, y + 4, statusW - 4, 10, on ? Gfx.RED : Gfx.MUTED, Gfx.MEDIUM, 2);
            }
            y += 23;
        }
        if (show.isEmpty()) g.line1("Maç bulunamadı", 13, 60, lw - 13, 11, Gfx.MUTED, Gfx.SANS, 0);
        if (split) {
            g.line(lw + 12, 12, lw + 12, h - 12, Gfx.LINE, 1);
            float tx = lw + 24;
            g.line1("Puan durumu", tx, 26, w - tx - 13, 10.5f, Gfx.MUTED, Gfx.SANS, 0);
            table(g, s, tx, 34, w - tx - 13, Math.max(3, (int) ((h - 46) / 17)), null);
        }
    }

    private static String shortDay(long t) {
        if (t <= 0) return "";
        return new SimpleDateFormat("EEE HH:mm", TR).format(t);
    }

    // ================================================================ H · Cephe sayaci

    static void cephe(Gfx g, Snapshot s) {
        float w = g.w, h = g.h;
        g.card(Gfx.BG);
        RectF r = new RectF(0.5f, 0.5f, w - 0.5f, h - 0.5f);
        g.glow(r, 22);
        g.header("Cephe", 13, 12, w - 13, "● Canlı", g.accent);
        if (s.empty()) {
            g.text("Veriler yükleniyor…", 13, 44, w - 26, 12, Gfx.MUTED2, Gfx.SANS, 3);
            return;
        }
        List<FrontStat> fs = WidgetData.fronts(s);
        int total = 0;
        for (FrontStat f : fs) total += f.count;
        int hours = WidgetData.frontWindowHours(s);
        float nw = g.line1(String.valueOf(total), 13, 72, 90, 34, Gfx.INK, Gfx.BOLD, 0);
        g.line1("olay · " + hours + " saat", 13 + nw + 7, 70, w - nw - 30, 10.5f, Gfx.MUTED, Gfx.SANS, 0);
        if (fs.isEmpty()) {
            g.line1("Son " + hours + " saatte olay yok", 13, h - 16, w - 26, 10.5f, Gfx.MUTED2, Gfx.SANS, 0);
            return;
        }
        int n = Math.max(1, Math.min(fs.size(), (int) ((h - 92) / 17)));
        n = Math.min(n, w < 200 ? 3 : 5);
        int max = fs.get(0).count;
        float labelW = w < 200 ? 50 : 62;
        float y = h - 14 - (n - 1) * 17;
        for (int i = 0; i < n; i++) {
            FrontStat f = fs.get(i);
            g.line1(f.name, 13, y + 4, labelW - 4, 10.5f, Gfx.INK, Gfx.SANS, 0);
            g.bar(new RectF(13 + labelW, y - 2.5f, w - 30, y + 2.5f), f.count / (float) max);
            g.line1(String.valueOf(f.count), w - 13, y + 4, 20, 10.5f, Gfx.INK, Gfx.MONO, 2);
            y += 17;
        }
    }

    // ================================================================ E2 · Tum cepheler haritasi

    // ns_map_region.png: Mercator, boylam 22..58, enlem 8..54, 800 px genislik
    private static final double L0 = 22, L1 = 58, P1 = 54;
    private static final float MAP_W = 800f;
    private static Bitmap mapBitmap;

    private static double ym(double lat) {
        return Math.log(Math.tan(Math.PI / 4 + Math.toRadians(lat) / 2));
    }

    private static float mx(double lng) {
        return (float) ((lng - L0) / (L1 - L0) * MAP_W);
    }

    private static float my(double lat) {
        double k = MAP_W / Math.toRadians(L1 - L0);
        return (float) ((ym(P1) - ym(lat)) * k);
    }

    private static Bitmap map(Context ctx) {
        if (mapBitmap == null) {
            BitmapFactory.Options o = new BitmapFactory.Options();
            o.inScaled = false;
            mapBitmap = BitmapFactory.decodeResource(ctx.getResources(), R.drawable.ns_map_region, o);
        }
        return mapBitmap;
    }

    private static final class Dot {
        String label;
        float x, y;
        int count;
    }

    private static List<Dot> dots(Snapshot s) {
        List<Dot> out = new ArrayList<>();
        for (FrontStat f : WidgetData.fronts(s)) {
            double lat = f.latest.lat, lng = f.latest.lng;
            if (lat == 0 && lng == 0 || lng < L0 || lng > L1 || lat < 8 || lat > P1) {
                double[] c = WidgetData.frontCenter(f.id);
                if (c == null) continue;
                lng = c[0];
                lat = c[1];
            }
            Dot d = new Dot();
            d.label = f.name;
            d.count = f.count;
            d.x = mx(lng);
            d.y = my(lat);
            out.add(d);
        }
        return out;
    }

    /** Haritayi dst'ye cizer; gorunen alan noktalari kapsayacak sekilde secilir. Nokta konumlarini dst'ye cevirir. */
    private static void drawMap(Context ctx, Gfx g, RectF dst, float radius, List<Dot> ds, boolean labels) {
        Bitmap bm = map(ctx);
        float bw = bm.getWidth(), bh = bm.getHeight();
        float minX = mx(28), maxX = mx(52), minY = my(50), maxY = my(14); // varsayilan bolge
        for (Dot d : ds) {
            minX = Math.min(minX, d.x);
            maxX = Math.max(maxX, d.x);
            minY = Math.min(minY, d.y);
            maxY = Math.max(maxY, d.y);
        }
        float pad = 40;
        minX -= pad;
        maxX += pad;
        minY -= pad;
        maxY += pad;
        float aspect = dst.width() / dst.height();
        float vw = maxX - minX, vh = maxY - minY;
        if (vw / vh < aspect) vw = vh * aspect;
        else vh = vw / aspect;
        if (vw > bw) {
            vw = bw;
            vh = vw / aspect;
        }
        if (vh > bh) {
            vh = bh;
            vw = vh * aspect;
        }
        float cx = (minX + maxX) / 2f, cy = (minY + maxY) / 2f;
        float sx = Math.max(0, Math.min(bw - vw, cx - vw / 2f)), sy = Math.max(0, Math.min(bh - vh, cy - vh / 2f));
        RectF src = new RectF(sx, sy, sx + vw, sy + vh);
        g.image(bm, src, dst, radius);
        float k = dst.width() / vw;
        // once halkalar, sonra noktalar, en son etiketler
        for (Dot d : ds) {
            float px = dst.left + (d.x - sx) * k, py = dst.top + (d.y - sy) * k;
            if (d.count >= 3) g.circle(px, py, labels ? 12 : 9, Gfx.alpha(Gfx.RED, 0x38));
        }
        for (Dot d : ds) {
            float px = dst.left + (d.x - sx) * k, py = dst.top + (d.y - sy) * k;
            g.circle(px, py, labels ? 4.6f : 4f, Gfx.BG_DEEP);
            g.circle(px, py, labels ? 3.8f : 3.2f, d.count >= 3 ? Gfx.RED : Gfx.YELLOW);
        }
        if (labels) {
            for (Dot d : ds) {
                float px = dst.left + (d.x - sx) * k, py = dst.top + (d.y - sy) * k;
                g.line1(d.label + " " + d.count, px + 7, py - 5, 120, 10, 0xFFD4D4D8, Gfx.MONO, 0);
            }
        }
    }

    static void harita(Context ctx, Gfx g, Snapshot s) {
        float w = g.w, h = g.h;
        g.card(Gfx.BG);
        List<Dot> ds = dots(s);
        List<FrontStat> fs = WidgetData.fronts(s);
        if (h < 230 && w >= 250) {
            float mw = Math.round(w * 0.5f);
            Path clip = new Path();
            clip.addRoundRect(new RectF(0.5f, 0.5f, w - 0.5f, h - 0.5f), 22, 22, Path.Direction.CW);
            g.c.save();
            g.c.clipPath(clip);
            drawMap(ctx, g, new RectF(0, 0, mw, h), 0, ds, false);
            g.c.restore();
            float x = mw + 12;
            g.header("Cepheler", x, 12, w - 13, "● Canlı", g.accent);
            if (fs.isEmpty()) {
                g.text(s.empty() ? "Veriler yükleniyor…" : "Son " + WidgetData.frontWindowHours(s) + " saatte olay yok", x, 44, w - x - 13, 11, Gfx.MUTED2, Gfx.SANS, 3);
                return;
            }
            float y = 48;
            for (int i = 0; i < fs.size() && y < h - 8; i++) {
                FrontStat f = fs.get(i);
                g.circle(x + 3, y - 3.5f, 3, f.count >= 3 ? Gfx.RED : Gfx.YELLOW);
                g.line1(f.name, x + 12, y, w - x - 45, 11.5f, Gfx.INK, Gfx.SANS, 0);
                g.line1(String.valueOf(f.count), w - 14, y, 30, 11.5f, Gfx.INK, Gfx.MONO_BOLD, 2);
                y += 19;
            }
            return;
        }
        RectF r = new RectF(0.5f, 0.5f, w - 0.5f, h - 0.5f);
        Path clip = new Path();
        clip.addRoundRect(r, 22, 22, Path.Direction.CW);
        g.c.save();
        g.c.clipPath(clip);
        drawMap(ctx, g, new RectF(0, 0, w, h), 0, ds, h >= 230);
        g.c.restore();
        g.topShade(r, 22, 0.2f);
        g.header(h >= 230 ? "Savaş takibi" : "Cepheler", 13, 12, w - 13, "● Canlı", g.accent);
        if (h < 230) return;
        g.bottomShade(r, 22, 0.6f);
        List<Event> evs = new ArrayList<>();
        List<String> seen = new ArrayList<>();
        for (Event e : s.events) {
            if (seen.contains(e.conflict)) continue;
            seen.add(e.conflict);
            evs.add(e);
            if (evs.size() == 2) break;
        }
        float y = h - 12;
        for (int i = evs.size() - 1; i >= 0; i--) {
            Event e = evs.get(i);
            float top = g.textAbove(e.title, 13, y, w - 26, 13, Gfx.INK, Gfx.BOLD, 2);
            g.circle(17, top - 8, 3, e.severity >= 2 ? Gfx.RED : Gfx.YELLOW);
            g.line1(e.place + " · " + WidgetData.ago(e.time), 25, top - 4, w - 40, 10, Gfx.MUTED2, Gfx.SANS, 0);
            y = top - 20;
        }
        if (evs.isEmpty()) g.line1(s.empty() ? "Veriler yükleniyor…" : "Son olay yok", 13, h - 16, w - 26, 11, Gfx.MUTED2, Gfx.SANS, 0);
    }

    // ================================================================ F · Pano

    static final String DEFAULT_TILES = "piyasa,cephe,takim";

    static void pano(Context ctx, Gfx g, Snapshot s, int widgetId) {
        if (noNews(g, s, "NewShit")) return;
        float w = g.w, h = g.h;
        g.card(Gfx.BG);
        // ust satir: logo + tarih
        g.poop(14, 13, 21, g.accent, Gfx.BG);
        float lx = 42;
        float a1 = g.line1("New", lx, 29, 60, 15.5f, Gfx.INK, Gfx.BOLD, 0);
        float a2 = g.line1("S", lx + a1, 29, 20, 15.5f, g.accent, Gfx.BOLD, 0);
        g.line1("hit", lx + a1 + a2, 29, 40, 15.5f, Gfx.INK, Gfx.BOLD, 0);
        g.line1(new SimpleDateFormat("d MMMM EEEE", TR).format(System.currentTimeMillis()), w - 14, 28, w - 140, 10.5f, Gfx.MUTED, Gfx.SANS, 2);

        List<Article> list = WidgetData.headlines(s, 6);
        float tilesH = h >= 330 ? 108 : h >= 260 ? 96 : 0;
        float top = 42;
        float ph = Math.max(100, Math.min(150, (h - top - tilesH - 20) * 0.62f));
        if (tilesH == 0) ph = h - top - 12;
        Article a = list.get(0);
        RectF pr = new RectF(12, top, w - 12, top + ph);
        g.photo(WidgetData.image(ctx, a), pr, 14, true);
        g.pill(tag(a), pr.left + 10, pr.top + 10, a.breaking ? g.accent : 0xCC27272A, a.breaking ? pillFg(g.accent) : Gfx.INK, 9.5f);
        g.line1(meta(a, false), pr.left + 10, pr.bottom - 10, pr.width() - 20, 10, 0xFFC4C4CC, Gfx.SANS, 0);
        g.textAbove(a.title, pr.left + 10, pr.bottom - 21, pr.width() - 20, 14.5f, Gfx.INK, Gfx.BOLD, ph > 120 ? 3 : 2);
        if (tilesH == 0) return;
        float y = pr.bottom + 9;
        float tilesTop = h - 12 - tilesH;
        int i = 1;
        while (y + 32 <= tilesTop - 6 && i < list.size()) {
            thumbRow(ctx, g, list.get(i), 14, y, w - 28, 30, 11.5f);
            y += 38;
            i++;
        }
        String[] tiles = WidgetData.cfg(ctx, widgetId, "tiles", DEFAULT_TILES).split(",");
        int k = w < 280 ? 2 : 3;
        k = Math.min(k, tiles.length);
        float gap = 8, tw = (w - 24 - gap * (k - 1)) / k;
        for (int t = 0; t < k; t++) {
            RectF r = new RectF(12 + t * (tw + gap), tilesTop, 12 + t * (tw + gap) + tw, h - 12);
            tile(ctx, g, s, tiles[t].trim(), r, widgetId);
        }
    }

    static final List<String> TILE_IDS = Arrays.asList("piyasa", "cephe", "takim", "sehit");

    private static void tile(Context ctx, Gfx g, Snapshot s, String id, RectF r, int widgetId) {
        g.round(r, 14, Gfx.TILE);
        float x = r.left + 9, tw = r.width() - 18;
        switch (id) {
            case "piyasa": {
                List<Quote> qs = quotes(ctx, s, widgetId);
                if (qs.isEmpty()) {
                    g.line1("Piyasa", x, r.top + 18, tw, 10, Gfx.MUTED, Gfx.SANS, 0);
                    return;
                }
                Quote q = qs.get(slot() % qs.size());
                g.line1(assetLabel(q.symbol), x, r.top + 18, tw, 10, Gfx.MUTED2, Gfx.MEDIUM, 0);
                g.line1(money(q.value), x, r.top + 38, tw, 15, Gfx.INK, Gfx.MONO_BOLD, 0);
                String c = pct(q.change);
                if (c != null) g.chip(c, x, r.top + 45, up(q), 9.5f);
                g.spark(q.history, new RectF(x, r.bottom - 32, r.right - 9, r.bottom - 8), up(q), true);
                return;
            }
            case "cephe": {
                g.glow(r, 14);
                List<FrontStat> fs = WidgetData.fronts(s);
                int total = 0;
                for (FrontStat f : fs) total += f.count;
                g.line1("Cephe", x, r.top + 18, tw, 10, Gfx.MUTED2, Gfx.MEDIUM, 0);
                g.line1(String.valueOf(total), x, r.top + 44, tw, 22, Gfx.INK, Gfx.BOLD, 0);
                g.line1("olay · " + WidgetData.frontWindowHours(s) + "s", x, r.top + 58, tw, 9.5f, Gfx.MUTED, Gfx.SANS, 0);
                int max = fs.isEmpty() ? 1 : fs.get(0).count;
                float by = r.bottom - 12;
                for (int i = Math.min(3, fs.size()) - 1; i >= 0; i--) {
                    g.bar(new RectF(x, by - 4, r.right - 9, by), fs.get(i).count / (float) max);
                    by -= 8;
                }
                return;
            }
            case "takim": {
                String team = WidgetData.cfg(ctx, widgetId, "team", DEFAULT_TEAM);
                Match m = focus(s, team);
                TeamRow tr = row(s, team);
                g.line1("★ " + Teams.shortName(team), x, r.top + 18, tw, 10, Gfx.MUTED2, Gfx.MEDIUM, 0);
                if (m == null) {
                    g.text("Maç verisi yok", x, r.top + 34, tw, 10.5f, Gfx.MUTED, Gfx.SANS, 3);
                    return;
                }
                float cy = r.top + 46;
                float cr = 10;
                g.team(m.home, x + cr, cy, cr);
                g.team(m.away, r.right - 9 - cr, cy, cr);
                boolean sc = m.hs != null && m.as != null && (m.finished() || m.live());
                if (sc) g.line1(m.hs + "–" + m.as, r.centerX(), cy + 5.5f, tw - cr * 4, 15, Gfx.INK, Gfx.MONO_BOLD, 1);
                else g.line1("–", r.centerX(), cy + 5, 30, 15, Gfx.MUTED2, Gfx.MONO_BOLD, 1);
                String sub = m.finished() ? "MS" : m.live() ? "● " + m.clock : WidgetData.dayClock(m.time);
                g.line1(sub, r.centerX(), cy + 26, tw, 9.5f, m.finished() ? Gfx.MUTED : m.live() ? Gfx.RED : g.accent, Gfx.MEDIUM, 1);
                if (tr != null) g.line1(tr.rank + ". sıra · " + tr.points + "p", r.centerX(), r.bottom - 10, tw, 9.5f, Gfx.MUTED, Gfx.SANS, 1);
                return;
            }
            case "sehit": {
                Article a = WidgetData.latest(s, "sehitler");
                g.line1("⚑ Şehitlerimiz", x, r.top + 18, tw, 10, Gfx.DOWN, Gfx.MEDIUM, 0);
                if (a == null) return;
                g.text(a.title, x, r.top + 26, tw, 10.5f, Gfx.INK, Gfx.SANS, (int) Math.max(1, (r.height() - 48) / 13));
                g.line1(a.source + " · " + WidgetData.ago(a.time), x, r.bottom - 9, tw, 9, Gfx.MUTED, Gfx.SANS, 0);
                return;
            }
            default:
        }
    }
}
