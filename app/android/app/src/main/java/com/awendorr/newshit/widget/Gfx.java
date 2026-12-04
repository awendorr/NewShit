package com.awendorr.newshit.widget;

import android.graphics.Bitmap;
import android.graphics.BitmapShader;
import android.graphics.Canvas;
import android.graphics.Color;
import android.graphics.LinearGradient;
import android.graphics.Matrix;
import android.graphics.Paint;
import android.graphics.Path;
import android.graphics.RadialGradient;
import android.graphics.RectF;
import android.graphics.Shader;
import android.graphics.Typeface;
import android.text.Layout;
import android.text.StaticLayout;
import android.text.TextPaint;
import android.text.TextUtils;
import java.util.List;

/** Widget'lari dp biriminde tuvale cizen kucuk yardimci. Tasarim mockup'lariyla ayni olculer. */
final class Gfx {

    static final int BG = 0xFF121214;
    static final int BG_DEEP = 0xFF09090B;
    static final int TILE = 0xFF1A1A1E;
    static final int LINE = 0xFF26262B;
    static final int INK = 0xFFFAFAFA;
    static final int MUTED = 0xFF8B8B93;
    static final int MUTED2 = 0xFFA1A1AA;
    static final int UP = 0xFF4ADE80;
    static final int DOWN = 0xFFF87171;
    static final int RED = 0xFFEF4444;
    static final int YELLOW = 0xFFFACC15;

    static final Typeface SANS = Typeface.create("sans-serif", Typeface.NORMAL);
    static final Typeface MEDIUM = Typeface.create("sans-serif-medium", Typeface.NORMAL);
    static final Typeface BOLD = Typeface.create("sans-serif", Typeface.BOLD);
    static final Typeface MONO = Typeface.create("monospace", Typeface.NORMAL);
    static final Typeface MONO_BOLD = Typeface.create("monospace", Typeface.BOLD);

    final float w, h, s;
    final Bitmap bitmap;
    final Canvas c;
    final int accent;
    private final Paint p = new Paint(Paint.ANTI_ALIAS_FLAG | Paint.FILTER_BITMAP_FLAG);
    private final TextPaint tp = new TextPaint(Paint.ANTI_ALIAS_FLAG | Paint.SUBPIXEL_TEXT_FLAG);

    Gfx(float wDp, float hDp, float density, int accent) {
        this.w = wDp;
        this.h = hDp;
        // RemoteViews bitmap bellegi sinirli: buyuk widget'larda olcegi dusur
        float sc = Math.min(density, 3f);
        while (wDp * sc * hDp * sc > 1_400_000f && sc > 1.2f) sc -= 0.25f;
        this.s = sc;
        this.accent = accent;
        bitmap = Bitmap.createBitmap(Math.max(1, Math.round(wDp * sc)), Math.max(1, Math.round(hDp * sc)), Bitmap.Config.ARGB_8888);
        c = new Canvas(bitmap);
        c.scale(sc, sc);
    }

    // ------------------------------------------------------------ zemin

    void card(int bg) {
        card(bg, 22);
    }

    void card(int bg, float r) {
        RectF rr = new RectF(0.5f, 0.5f, w - 0.5f, h - 0.5f);
        p.setShader(null);
        p.setStyle(Paint.Style.FILL);
        p.setColor(bg);
        c.drawRoundRect(rr, r, r, p);
        p.setStyle(Paint.Style.STROKE);
        p.setStrokeWidth(1f);
        p.setColor(LINE);
        c.drawRoundRect(rr, r, r, p);
        p.setStyle(Paint.Style.FILL);
    }

    /** Vurgu renginden sicak bir parilti (Cephe kartlari) */
    void glow(RectF r, float radius) {
        int a = (accent & 0x00FFFFFF) | 0x38000000;
        p.setShader(new RadialGradient(r.left + r.width() * 0.85f, r.top + r.height() * 0.1f, Math.max(r.width(), r.height()) * 0.9f, a, 0x00000000, Shader.TileMode.CLAMP));
        c.drawRoundRect(r, radius, radius, p);
        p.setShader(null);
    }

    void round(RectF r, float radius, int color) {
        p.setShader(null);
        p.setStyle(Paint.Style.FILL);
        p.setColor(color);
        c.drawRoundRect(r, radius, radius, p);
    }

    void line(float x1, float y1, float x2, float y2, int color, float width) {
        p.setStyle(Paint.Style.STROKE);
        p.setStrokeWidth(width);
        p.setColor(color);
        c.drawLine(x1, y1, x2, y2, p);
        p.setStyle(Paint.Style.FILL);
    }

    void circle(float cx, float cy, float r, int color) {
        p.setShader(null);
        p.setStyle(Paint.Style.FILL);
        p.setColor(color);
        c.drawCircle(cx, cy, r, p);
    }

    // ------------------------------------------------------------ fotograf

    /** Gorseli dikdortgene "centerCrop" ile yuvarlak koseli cizer; dark=true ise alta karartma. */
    void photo(Bitmap bm, RectF r, float radius, boolean dark) {
        if (bm != null) {
            BitmapShader sh = new BitmapShader(bm, Shader.TileMode.CLAMP, Shader.TileMode.CLAMP);
            float sc = Math.max(r.width() / bm.getWidth(), r.height() / bm.getHeight());
            Matrix m = new Matrix();
            m.setScale(sc, sc);
            m.postTranslate(r.left + (r.width() - bm.getWidth() * sc) / 2f, r.top + (r.height() - bm.getHeight() * sc) / 2f);
            sh.setLocalMatrix(m);
            p.setShader(sh);
            c.drawRoundRect(r, radius, radius, p);
            p.setShader(null);
        } else {
            // gorsel yoksa: tasarimdaki koyu mavi sis
            p.setShader(new RadialGradient(r.left + r.width() * 0.4f, r.top + r.height() * 0.35f, Math.max(r.width(), r.height()) * 0.7f,
                new int[] {0xFF3C5A8A, 0xFF1B2740, 0xFF10141D}, new float[] {0f, 0.6f, 1f}, Shader.TileMode.CLAMP));
            c.drawRoundRect(r, radius, radius, p);
            p.setShader(null);
        }
        if (dark) {
            p.setShader(new LinearGradient(0, r.top + r.height() * 0.2f, 0, r.bottom, new int[] {0x0009090B, 0xB309090B, 0xF209090B},
                new float[] {0f, 0.55f, 1f}, Shader.TileMode.CLAMP));
            c.drawRoundRect(r, radius, radius, p);
            p.setShader(null);
        }
    }

    /** Ust kenarda okunurluk icin hafif karartma (harita/fotograf ustu basliklar) */
    void topShade(RectF r, float radius, float frac) {
        p.setShader(new LinearGradient(0, r.top, 0, r.top + r.height() * frac, 0xD909090B, 0x0009090B, Shader.TileMode.CLAMP));
        c.drawRoundRect(r, radius, radius, p);
        p.setShader(null);
    }

    void bottomShade(RectF r, float radius, float fromFrac) {
        p.setShader(new LinearGradient(0, r.top + r.height() * fromFrac, 0, r.bottom, new int[] {0x0009090B, 0xF209090B, 0xF809090B},
            new float[] {0f, 0.55f, 1f}, Shader.TileMode.CLAMP));
        c.drawRoundRect(r, radius, radius, p);
        p.setShader(null);
    }

    // ------------------------------------------------------------ yazi

    private TextPaint paint(float size, int color, Typeface tf) {
        tp.setTextSize(size);
        tp.setColor(color);
        tp.setTypeface(tf);
        tp.setLetterSpacing(0f);
        return tp;
    }

    private StaticLayout layout(String text, float width, float size, int color, Typeface tf, int maxLines, float spacing) {
        TextPaint t = new TextPaint(paint(size, color, tf));
        int wi = Math.max(1, (int) width);
        return StaticLayout.Builder.obtain(text == null ? "" : text, 0, text == null ? 0 : text.length(), t, wi)
            .setAlignment(Layout.Alignment.ALIGN_NORMAL)
            .setLineSpacing(0f, spacing)
            .setIncludePad(false)
            .setMaxLines(maxLines)
            .setEllipsize(TextUtils.TruncateAt.END)
            .build();
    }

    /** Cok satirli yazi; ust-sol (x,y). Yuksekligi dondurur. */
    float text(String text, float x, float y, float width, float size, int color, Typeface tf, int maxLines) {
        StaticLayout l = layout(text, width, size, color, tf, maxLines, 1.12f);
        c.save();
        c.translate(x, y);
        l.draw(c);
        c.restore();
        return l.getHeight();
    }

    float textHeight(String text, float width, float size, Typeface tf, int maxLines) {
        return layout(text, width, size, INK, tf, maxLines, 1.12f).getHeight();
    }

    /** Alt kenari "bottom" olacak sekilde cok satirli yazi; ust y'yi dondurur. */
    float textAbove(String text, float x, float bottom, float width, float size, int color, Typeface tf, int maxLines) {
        StaticLayout l = layout(text, width, size, color, tf, maxLines, 1.12f);
        float top = bottom - l.getHeight();
        c.save();
        c.translate(x, top);
        l.draw(c);
        c.restore();
        return top;
    }

    /** Tek satir, sigmazsa "..." ; y = taban cizgisi. Genisligi dondurur. align: 0 sol, 1 orta, 2 sag */
    float line1(String text, float x, float baseline, float maxW, float size, int color, Typeface tf, int align) {
        TextPaint t = paint(size, color, tf);
        String s = TextUtils.ellipsize(text == null ? "" : text, t, Math.max(1, maxW), TextUtils.TruncateAt.END).toString();
        float tw = t.measureText(s);
        float dx = align == 1 ? x - tw / 2f : align == 2 ? x - tw : x;
        c.drawText(s, dx, baseline, t);
        return tw;
    }

    float measure(String text, float size, Typeface tf) {
        return paint(size, INK, tf).measureText(text == null ? "" : text);
    }

    // ------------------------------------------------------------ parcalar

    /** Dolu hap etiket; sol-ust (x,y). Genisligi dondurur. */
    float pill(String text, float x, float y, int bg, int fg, float size) {
        float tw = measure(text, size, BOLD);
        float ph = size + 6, pw = tw + 12;
        round(new RectF(x, y, x + pw, y + ph), ph / 2f, bg);
        line1(text, x + 6, y + ph / 2f + size * 0.36f, tw + 2, size, fg, BOLD, 0);
        return pw;
    }

    /** Renkli degisim kutucugu (+0,43%) */
    float chip(String text, float x, float y, boolean up, float size) {
        float tw = measure(text, size, MONO_BOLD);
        float ph = size + 5, pw = tw + 8;
        round(new RectF(x, y, x + pw, y + ph), 5, up ? 0x2616A34A : 0x26DC2626);
        line1(text, x + 4, y + ph / 2f + size * 0.36f, tw + 2, size, up ? UP : DOWN, MONO_BOLD, 0);
        return pw;
    }

    /** Gazete-kaka simgesi; sol-ust (x,y), genislik size. cut: cizgilerin rengi (zemin). */
    void poop(float x, float y, float size, int color, int cut) {
        float k = size / 124f;
        c.save();
        c.translate(x - 38 * k, y - 66 * k);
        c.scale(k, k);
        p.setShader(null);
        p.setStyle(Paint.Style.FILL);
        p.setColor(color);
        c.drawRoundRect(new RectF(40, 136, 160, 168), 16, 16, p);
        c.drawRoundRect(new RectF(54.4f, 114, 145.6f, 142), 14, 14, p);
        c.drawRoundRect(new RectF(70, 95, 130, 120), 12.5f, 12.5f, p);
        Path f = new Path();
        f.moveTo(85.6f, 99);
        f.quadTo(95.2f, 83, 107.2f, 71);
        f.quadTo(102.4f, 87.8f, 116.8f, 99);
        f.close();
        c.drawPath(f, p);
        p.setColor(cut);
        float[][] lines = {{56, 146.5f, 88, 4}, {56, 155.5f, 71, 4}, {68, 123, 63, 3.6f}, {68, 131, 46, 3.6f}, {82, 103, 35, 3.2f}, {82, 110, 18, 3.2f}};
        for (float[] l : lines) c.drawRoundRect(new RectF(l[0], l[1], l[0] + l[2], l[1] + l[3]), 1, 1, p);
        c.restore();
    }

    /** Simge + kalin baslik; sag tarafta istege bagli soluk yazi. Satir yuksekligi ~18dp. */
    void header(String title, float x, float y, float right, String rightText, int rightColor) {
        poop(x, y + 2, 17, accent, BG);
        line1(title, x + 23, y + 14, right - x - 23 - (rightText != null ? measure(rightText, 10, MEDIUM) + 8 : 0), 13, INK, BOLD, 0);
        if (rightText != null) line1(rightText, right, y + 13, 120, 10, rightColor, MEDIUM, 2);
    }

    /** Yatay sira noktalari (secili olan uzun) */
    void dots(int n, int idx, float x, float y, int on, int off) {
        float cx = x;
        for (int i = 0; i < Math.min(n, 8); i++) {
            float wd = i == idx ? 14 : 5;
            round(new RectF(cx, y, cx + wd, y + 5), 2.5f, i == idx ? on : off);
            cx += wd + 4;
        }
    }

    void vdots(int n, int idx, float x, float y, int on, int off) {
        float cy = y;
        for (int i = 0; i < Math.min(n, 6); i++) {
            float hd = i == idx ? 12 : 4;
            round(new RectF(x, cy, x + 4, cy + hd), 2, i == idx ? on : off);
            cy += hd + 3;
        }
    }

    /** Mini grafik; veri yoksa kesik duz cizgi */
    void spark(List<Double> data, RectF r, boolean up, boolean fill) {
        int col = up ? UP : DOWN;
        p.setShader(null);
        if (data == null || data.size() < 2) {
            p.setStyle(Paint.Style.STROKE);
            p.setStrokeWidth(1.2f);
            p.setColor(0x55FFFFFF);
            p.setPathEffect(new android.graphics.DashPathEffect(new float[] {3, 3}, 0));
            c.drawLine(r.left, r.centerY(), r.right, r.centerY(), p);
            p.setPathEffect(null);
            p.setStyle(Paint.Style.FILL);
            return;
        }
        double mn = Double.MAX_VALUE, mx = -Double.MAX_VALUE;
        for (double v : data) {
            mn = Math.min(mn, v);
            mx = Math.max(mx, v);
        }
        double span = mx - mn < 1e-9 ? 1 : mx - mn;
        Path line = new Path();
        for (int i = 0; i < data.size(); i++) {
            float x = r.left + r.width() * i / (data.size() - 1f);
            float y = (float) (r.bottom - 2 - (data.get(i) - mn) / span * (r.height() - 4));
            if (i == 0) line.moveTo(x, y);
            else line.lineTo(x, y);
        }
        if (fill) {
            Path area = new Path(line);
            area.lineTo(r.right, r.bottom);
            area.lineTo(r.left, r.bottom);
            area.close();
            p.setColor((col & 0x00FFFFFF) | 0x1F000000);
            c.drawPath(area, p);
        }
        p.setStyle(Paint.Style.STROKE);
        p.setStrokeWidth(1.6f);
        p.setStrokeJoin(Paint.Join.ROUND);
        p.setColor(col);
        c.drawPath(line, p);
        p.setStyle(Paint.Style.FILL);
    }

    /** Takim: iki renkli daire */
    void team(String name, float cx, float cy, float r) {
        int[] col = Teams.colors(name);
        RectF o = new RectF(cx - r, cy - r, cx + r, cy + r);
        p.setShader(null);
        p.setStyle(Paint.Style.FILL);
        p.setColor(col[0]);
        c.drawArc(o, 90, 180, true, p);
        p.setColor(col[1]);
        c.drawArc(o, 270, 180, true, p);
    }

    /** Ilerleme cubugu (Cephe sayaci) */
    void bar(RectF r, float frac) {
        round(r, r.height() / 2f, 0xFF27272A);
        if (frac > 0) round(new RectF(r.left, r.top, r.left + Math.max(r.height(), r.width() * Math.min(1f, frac)), r.bottom), r.height() / 2f, accent);
    }

    void image(Bitmap bm, RectF src, RectF dst, float radius) {
        BitmapShader sh = new BitmapShader(bm, Shader.TileMode.CLAMP, Shader.TileMode.CLAMP);
        Matrix m = new Matrix();
        m.setRectToRect(src, dst, Matrix.ScaleToFit.FILL);
        sh.setLocalMatrix(m);
        p.setShader(sh);
        c.drawRoundRect(dst, radius, radius, p);
        p.setShader(null);
    }

    static int alpha(int color, int a) {
        return (color & 0x00FFFFFF) | (a << 24);
    }

    static boolean light(int color) {
        return (Color.red(color) * 299 + Color.green(color) * 587 + Color.blue(color) * 114) / 1000 > 160;
    }
}
