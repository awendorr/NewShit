package com.awendorr.newshit.widget;

import android.app.PendingIntent;
import android.appwidget.AppWidgetManager;
import android.appwidget.AppWidgetProvider;
import android.content.ComponentName;
import android.content.Context;
import android.content.Intent;
import android.content.res.Configuration;
import android.graphics.Bitmap;
import android.os.Bundle;
import android.os.Looper;
import java.util.concurrent.ExecutorService;
import java.util.concurrent.Executors;
import java.util.concurrent.Future;
import java.util.concurrent.TimeUnit;
import android.widget.RemoteViews;
import com.awendorr.newshit.MainActivity;
import com.awendorr.newshit.R;

/**
 * Tum NewShit widget'larinin ortak saglayicisi. Her widget turu asagidaki ic siniflardan biridir
 * (AndroidManifest.xml'de ".widget.Widgets$SonDakika" gibi kayitli).
 *
 * Cizim tamamen Render'da bir Bitmap olarak yapilir; widget boyutu degistikce (4 ya da 5 sutunlu
 * ekran, yeniden boyutlandirma) o boyuta gore yeniden cizilir. Veri RefreshJob ile 15 dakikada bir
 * yenilenir.
 */
public abstract class Widgets extends AppWidgetProvider {

    static final String SON_DAKIKA = "sondakika";
    static final String MANSET = "manset";
    static final String SERIT = "serit";
    static final String PIYASA = "piyasa";
    static final String TAKIMIM = "takimim";
    static final String LIG = "lig";
    static final String CEPHE = "cephe";
    static final String HARITA = "harita";
    static final String PANO = "pano";

    static final String ACTION_REFRESH = "com.awendorr.newshit.widget.REFRESH";

    abstract String kind();

    public static class SonDakika extends Widgets {
        @Override
        String kind() { return SON_DAKIKA; }
    }

    public static class Manset extends Widgets {
        @Override
        String kind() { return MANSET; }
    }

    public static class Serit extends Widgets {
        @Override
        String kind() { return SERIT; }
    }

    public static class Piyasa extends Widgets {
        @Override
        String kind() { return PIYASA; }
    }

    public static class Takimim extends Widgets {
        @Override
        String kind() { return TAKIMIM; }
    }

    public static class Lig extends Widgets {
        @Override
        String kind() { return LIG; }
    }

    public static class Cephe extends Widgets {
        @Override
        String kind() { return CEPHE; }
    }

    public static class Harita extends Widgets {
        @Override
        String kind() { return HARITA; }
    }

    public static class Pano extends Widgets {
        @Override
        String kind() { return PANO; }
    }

    static final Class<?>[] ALL = {
        SonDakika.class, Manset.class, Serit.class, Piyasa.class, Takimim.class, Lig.class, Cephe.class, Harita.class, Pano.class,
    };

    static String kindOf(Class<?> c) {
        if (c == SonDakika.class) return SON_DAKIKA;
        if (c == Manset.class) return MANSET;
        if (c == Serit.class) return SERIT;
        if (c == Piyasa.class) return PIYASA;
        if (c == Takimim.class) return TAKIMIM;
        if (c == Lig.class) return LIG;
        if (c == Cephe.class) return CEPHE;
        if (c == Harita.class) return HARITA;
        return PANO;
    }

    static String kindOf(String className) {
        for (Class<?> c : ALL) if (c.getName().equals(className)) return kindOf(c);
        return null;
    }

    // ------------------------------------------------------------ yasam dongusu

    // Tum cizimler tek bir arka plan is parcaciginda, sirayla. Ana is parcaciginda (yayin alicisi)
    // buyuk feed'i okuyup fotografli bitmap cizmek ANR'ye, yani uygulamanin kapanmasina yol aciyordu;
    // ayni anda birden cok yerden cizmek de bellek tasmasina neden olabiliyordu.
    private static final ExecutorService RENDER = Executors.newSingleThreadExecutor(r -> new Thread(r, "newshit-render"));
    private static volatile Thread renderThread;

    private static Future<?> post(Runnable r) {
        return RENDER.submit(() -> {
            renderThread = Thread.currentThread();
            try {
                r.run();
            } catch (Throwable ignored) {}
        });
    }

    @Override
    public void onUpdate(Context ctx, AppWidgetManager mgr, int[] ids) {
        final Context app = ctx.getApplicationContext();
        final String k = kind();
        final PendingResult pr = goAsync();
        post(() -> {
            try {
                for (int id : ids) render(app, mgr, id, k);
            } finally {
                pr.finish();
            }
        });
        RefreshJob.schedule(ctx);
        RefreshJob.runNow(ctx, false);
    }

    @Override
    public void onAppWidgetOptionsChanged(Context ctx, AppWidgetManager mgr, int id, Bundle newOptions) {
        final Context app = ctx.getApplicationContext();
        final String k = kind();
        final PendingResult pr = goAsync();
        post(() -> {
            try {
                render(app, mgr, id, k);
            } finally {
                pr.finish();
            }
        });
    }

    /** Tek bir widget'i arka planda ciz (ayar ekranindan) */
    public static void renderAsync(Context ctx, int id, String kind) {
        final Context app = ctx.getApplicationContext();
        post(() -> render(app, AppWidgetManager.getInstance(app), id, kind));
    }

    @Override
    public void onDeleted(Context ctx, int[] ids) {
        for (int id : ids) WidgetData.dropCfg(ctx, id);
    }

    @Override
    public void onReceive(Context ctx, Intent intent) {
        CrashLog.install(ctx);
        super.onReceive(ctx, intent);
        if (ACTION_REFRESH.equals(intent.getAction())) RefreshJob.runNow(ctx, true);
    }

    // ------------------------------------------------------------ cizim

    static void render(Context ctx, AppWidgetManager mgr, int id, String kind) {
        try {
            Bundle o = mgr.getAppWidgetOptions(id);
            boolean land = ctx.getResources().getConfiguration().orientation == Configuration.ORIENTATION_LANDSCAPE;
            int minW = o.getInt(AppWidgetManager.OPTION_APPWIDGET_MIN_WIDTH), maxW = o.getInt(AppWidgetManager.OPTION_APPWIDGET_MAX_WIDTH);
            int minH = o.getInt(AppWidgetManager.OPTION_APPWIDGET_MIN_HEIGHT), maxH = o.getInt(AppWidgetManager.OPTION_APPWIDGET_MAX_HEIGHT);
            float w = land ? (maxW > 0 ? maxW : minW) : (minW > 0 ? minW : maxW);
            float h = land ? (minH > 0 ? minH : maxH) : (maxH > 0 ? maxH : minH);
            if (w <= 0) w = defaultW(kind);
            if (h <= 0) h = defaultH(kind);
            Bitmap bm = Render.draw(ctx, kind, id, w, h);
            RemoteViews rv = new RemoteViews(ctx.getPackageName(), R.layout.ns_widget);
            rv.setImageViewBitmap(R.id.ns_widget_img, bm);
            rv.setContentDescription(R.id.ns_widget_img, "NewShit");
            rv.setOnClickPendingIntent(R.id.ns_widget_root, openApp(ctx, id, kind));
            mgr.updateAppWidget(id, rv);
        } catch (Throwable ignored) {
            // bir widget'in hatasi digerlerini durdurmasin
        }
    }

    private static float defaultW(String kind) {
        switch (kind) {
            case MANSET: case SERIT: case LIG: case HARITA: case PANO: return 300;
            default: return 150;
        }
    }

    private static float defaultH(String kind) {
        switch (kind) {
            case SERIT: return 70;
            case PANO: return 340;
            default: return 160;
        }
    }

    private static PendingIntent openApp(Context ctx, int id, String kind) {
        Intent i = new Intent(ctx, MainActivity.class);
        i.setFlags(Intent.FLAG_ACTIVITY_NEW_TASK | Intent.FLAG_ACTIVITY_SINGLE_TOP);
        i.putExtra("newshit.widget", kind);
        return PendingIntent.getActivity(ctx, id, i, PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE);
    }

    static int[] ids(Context ctx, Class<?> c) {
        return AppWidgetManager.getInstance(ctx).getAppWidgetIds(new ComponentName(ctx, c));
    }

    static boolean any(Context ctx) {
        for (Class<?> c : ALL) if (ids(ctx, c).length > 0) return true;
        return false;
    }

    static boolean any(Context ctx, Class<?>... cs) {
        for (Class<?> c : cs) if (ids(ctx, c).length > 0) return true;
        return false;
    }

    /**
     * Tum widget'lari onbellekteki veriyle yeniden ciz. Ana is parcacigindan cagrilirsa arka planda
     * yapar; diger is parcaciklarinda bitene kadar bekler (RefreshJob bitmeden cizim tamamlansin).
     */
    public static void updateAll(Context ctx) {
        final Context app = ctx.getApplicationContext();
        if (Thread.currentThread() == renderThread) {
            updateAllNow(app);
            return;
        }
        Future<?> f = post(() -> updateAllNow(app));
        if (Looper.myLooper() == Looper.getMainLooper()) return;
        try {
            f.get(90, TimeUnit.SECONDS);
        } catch (Exception ignored) {}
    }

    private static void updateAllNow(Context ctx) {
        AppWidgetManager mgr = AppWidgetManager.getInstance(ctx);
        for (Class<?> c : ALL) {
            String k = kindOf(c);
            for (int id : ids(ctx, c)) render(ctx, mgr, id, k);
        }
    }

    /** Uygulamada vurgu rengi degisince (AppIconPlugin) widget'lar da o renge gecer */
    public static void onAccentChanged(Context ctx, String hex) {
        WidgetData.setAccent(ctx, hex);
        final Context app = ctx.getApplicationContext();
        if (any(app)) post(() -> updateAllNow(app));
    }
}
