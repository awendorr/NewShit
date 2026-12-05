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

    static final int PERIODIC = 41_001;
    static final int NOW = 41_002;

    public static void schedule(Context ctx) {
        JobScheduler js = ctx.getSystemService(JobScheduler.class);
        if (js == null) return;
        if (js.getPendingJob(PERIODIC) != null) return;
        js.schedule(new JobInfo.Builder(PERIODIC, new ComponentName(ctx, RefreshJob.class))
            .setPeriodic(15 * 60_000L)
            .setRequiredNetworkType(JobInfo.NETWORK_TYPE_ANY)
            .setPersisted(true)
            .build());
    }

    public static void runNow(Context ctx, boolean force) {
        JobScheduler js = ctx.getSystemService(JobScheduler.class);
        if (js == null) return;
        PersistableBundle ex = new PersistableBundle();
        ex.putBoolean("force", force);
        js.schedule(new JobInfo.Builder(NOW, new ComponentName(ctx, RefreshJob.class))
            .setOverrideDeadline(1_000)
            .setExtras(ex)
            .build());
    }

    static void cancelAll(Context ctx) {
        JobScheduler js = ctx.getSystemService(JobScheduler.class);
        if (js != null) {
            js.cancel(PERIODIC);
            js.cancel(NOW);
        }
    }

    @Override
    public boolean onStartJob(JobParameters params) {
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
