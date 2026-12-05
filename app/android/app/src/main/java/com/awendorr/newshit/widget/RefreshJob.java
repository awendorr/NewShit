package com.awendorr.newshit.widget;

import android.app.job.JobInfo;
import android.app.job.JobParameters;
import android.app.job.JobScheduler;
import android.app.job.JobService;
import android.content.ComponentName;
import android.content.Context;
import android.os.PersistableBundle;
import java.util.HashSet;
import java.util.LinkedHashSet;
import java.util.Set;

/**
 * 15 dakikada bir: feed'i (20 dk'dan eskiyse) ve Super Lig verisini (30 dk) indirir, haber
 * gorsellerini onbellege alir ve widget'lari yeniden cizer. Son dakika / serit / piyasa kartlari
 * her calismada sonraki habere/varliga gecer.
 */
public class RefreshJob extends JobService {

    // Eski surumlerdeki isler (41_001/41_002) ag kosulu olmadan kuruluyordu. Android, ag kosulu
    // olmayan arka plan islerine (Doze / uygulama bekleme modu) internet vermeyebiliyor; bu yuzden
    // widget'lar hic veri alamiyordu. Yeni kimliklerle ag kosullu kurulur, eskiler silinir.
    static final int PERIODIC = 41_011;
    static final int NOW = 41_012;
    private static final int[] OLD = {41_001, 41_002};

    public static void schedule(Context ctx) {
        JobScheduler js = ctx.getSystemService(JobScheduler.class);
        if (js == null) return;
        for (int old : OLD) js.cancel(old);
        if (js.getPendingJob(PERIODIC) != null) return;
        try {
            js.schedule(new JobInfo.Builder(PERIODIC, new ComponentName(ctx, RefreshJob.class))
                .setPeriodic(15 * 60_000L)
                .setRequiredNetworkType(JobInfo.NETWORK_TYPE_ANY)
                .setPersisted(true)
                .build());
        } catch (RuntimeException ignored) {
            // izin/kisit sorunu uygulamayi cokertmesin
        }
    }

    public static void runNow(Context ctx, boolean force) {
        JobScheduler js = ctx.getSystemService(JobScheduler.class);
        if (js == null) return;
        PersistableBundle ex = new PersistableBundle();
        ex.putBoolean("force", force);
        try {
            js.schedule(new JobInfo.Builder(NOW, new ComponentName(ctx, RefreshJob.class))
                .setRequiredNetworkType(JobInfo.NETWORK_TYPE_ANY)
                .setExtras(ex)
                .build());
        } catch (RuntimeException ignored) {}
    }

    /**
     * Uygulama on plandayken (internet kesin acik) widget verisini hemen yeniler. Arka plan isi
     * telefonun pil tasarrufu yuzunden gecikse de uygulama her acildiginda widget'lar dolar.
     */
    public static void refreshFromApp(Context ctx) {
        final Context app = ctx.getApplicationContext();
        if (!Widgets.any(app) && !Notifier.enabled(app)) return;
        schedule(app);
        new Thread(() -> {
            try {
                work(app, false);
            } catch (Throwable ignored) {}
        }, "newshit-widget-app").start();
    }

    static void cancelAll(Context ctx) {
        JobScheduler js = ctx.getSystemService(JobScheduler.class);
        if (js != null) {
            js.cancel(PERIODIC);
            js.cancel(NOW);
            for (int old : OLD) js.cancel(old);
        }
    }

    @Override
    public boolean onStartJob(JobParameters params) {
        CrashLog.install(this);
        final boolean force = params.getExtras() != null && params.getExtras().getBoolean("force", false);
        final Context ctx = getApplicationContext();
        new Thread(() -> {
            try {
                work(ctx, force);
            } catch (Throwable ignored) {
            } finally {
                jobFinished(params, false);
            }
        }, "newshit-widget").start();
        return true;
    }

    @Override
    public boolean onStopJob(JobParameters params) {
        return false;
    }

    static void work(Context ctx, boolean force) {
        boolean widgets = Widgets.any(ctx);
        boolean notify = Notifier.enabled(ctx);
        if (!widgets && !notify) {
            cancelAll(ctx);
            return;
        }
        if (!widgets) {
            // yalnizca bildirimler: feed'i yenile, yeni haber/gol varsa bildir
            WidgetData.refreshFeed(ctx, force);
            Notifier.check(ctx);
            return;
        }
        // once eldeki veriyle ciz (donen basliklar hemen ilerlesin)
        Widgets.updateAll(ctx);
        boolean fresh = WidgetData.refreshFeed(ctx, force);
        WidgetData.Snapshot s = WidgetData.load(ctx);
        Set<WidgetData.Article> need = new LinkedHashSet<>();
        need.addAll(WidgetData.breaking(s, 6));
        need.addAll(WidgetData.headlines(s, 8));
        int n = 0;
        for (WidgetData.Article a : need) {
            if (n++ >= 14) break;
            WidgetData.prefetchImage(ctx, a);
        }
        if (Widgets.any(ctx, Widgets.Takimim.class, Widgets.Lig.class, Widgets.Pano.class)) {
            Set<String> teams = new HashSet<>();
            for (int id : Widgets.ids(ctx, Widgets.Takimim.class)) teams.add(WidgetData.cfg(ctx, id, "team", Render.DEFAULT_TEAM));
            for (int id : Widgets.ids(ctx, Widgets.Pano.class)) {
                if (WidgetData.cfg(ctx, id, "tiles", Render.DEFAULT_TILES).contains("takim")) teams.add(WidgetData.cfg(ctx, id, "team", Render.DEFAULT_TEAM));
            }
            WidgetData.refreshFootball(ctx, teams, force);
        }
        if (fresh) WidgetData.pruneImages(ctx);
        Widgets.updateAll(ctx);
        if (notify) Notifier.check(ctx);
    }
}
