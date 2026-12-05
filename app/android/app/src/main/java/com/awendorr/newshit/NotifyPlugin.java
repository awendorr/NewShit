package com.awendorr.newshit;

import android.Manifest;
import android.content.Intent;
import android.os.Build;
import android.provider.Settings;
import com.awendorr.newshit.widget.Notifier;
import com.getcapacitor.JSObject;
import com.getcapacitor.PermissionState;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;
import com.getcapacitor.annotation.Permission;
import com.getcapacitor.annotation.PermissionCallback;

/**
 * Bildirim ayarlari (uygulamadaki Bildirimler ekrani) ve bildirime dokununca acilacak haber.
 * Asil kontrol arka planda RefreshJob + Notifier ile yapilir.
 */
@CapacitorPlugin(name = "Notify", permissions = { @Permission(strings = { Manifest.permission.POST_NOTIFICATIONS }, alias = "notifications") })
public class NotifyPlugin extends Plugin {

    private static String pendingOpen;
    private static NotifyPlugin instance;

    @Override
    public void load() {
        instance = this;
    }

    /** MainActivity bir bildirimden acildiginda cagirir */
    static void opened(String target) {
        if (target == null) return;
        if (instance != null && instance.hasListeners("open")) {
            JSObject o = new JSObject();
            o.put("target", target);
            instance.notifyListeners("open", o);
        } else {
            pendingOpen = target;
        }
    }

    private JSObject status() {
        JSObject o = new JSObject();
        o.put("enabled", Notifier.enabled(getContext()));
        o.put("cats", Notifier.cats(getContext()));
        o.put("permitted", Notifier.permitted(getContext()));
        String perm = "granted";
        if (Build.VERSION.SDK_INT >= 33) {
            PermissionState s = getPermissionState("notifications");
            perm = s == PermissionState.GRANTED ? "granted" : s == PermissionState.DENIED ? "denied" : "prompt";
        }
        o.put("permission", perm);
        o.put("crash", com.awendorr.newshit.widget.CrashLog.read(getContext()));
        return o;
    }

    @PluginMethod
    public void getStatus(PluginCall call) {
        call.resolve(status());
    }

    @PluginMethod
    public void configure(PluginCall call) {
        Notifier.configure(getContext(), call.getBoolean("enabled", false), call.getString("cats"));
        call.resolve(status());
    }

    @PluginMethod
    public void requestPermission(PluginCall call) {
        if (Build.VERSION.SDK_INT < 33 || getPermissionState("notifications") == PermissionState.GRANTED) {
            call.resolve(status());
            return;
        }
        requestPermissionForAlias("notifications", call, "permDone");
    }

    @PermissionCallback
    private void permDone(PluginCall call) {
        call.resolve(status());
    }

    @PluginMethod
    public void openSettings(PluginCall call) {
        Intent i = new Intent(Settings.ACTION_APP_NOTIFICATION_SETTINGS);
        i.putExtra(Settings.EXTRA_APP_PACKAGE, getContext().getPackageName());
        i.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK);
        getContext().startActivity(i);
        call.resolve();
    }

    @PluginMethod
    public void test(PluginCall call) {
        JSObject o = new JSObject();
        o.put("sent", Notifier.test(getContext()));
        call.resolve(o);
    }

    /** Uygulamanin indirdigi feed ve Super Lig verisini ana ekran widget'larina aktarir */
    @PluginMethod
    public void pushWidgetData(PluginCall call) {
        final String feed = call.getString("feed");
        final String football = call.getString("football");
        final android.content.Context ctx = getContext().getApplicationContext();
        new Thread(() -> {
            if (com.awendorr.newshit.widget.WidgetData.acceptFromApp(ctx, feed, football)) {
                com.awendorr.newshit.widget.Widgets.updateAll(ctx);
            }
        }, "newshit-widget-push").start();
        call.resolve();
    }

    @PluginMethod
    public void clearCrash(PluginCall call) {
        com.awendorr.newshit.widget.CrashLog.clear(getContext());
        call.resolve();
    }

    @PluginMethod
    public void consumeOpen(PluginCall call) {
        JSObject o = new JSObject();
        o.put("target", pendingOpen);
        pendingOpen = null;
        call.resolve(o);
    }
}
