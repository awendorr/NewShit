package com.awendorr.newshit;

import android.content.ComponentName;
import android.content.Context;
import android.content.SharedPreferences;
import android.content.pm.PackageManager;
import com.getcapacitor.JSObject;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;

/**
 * Ana ekran simgesini uygulamadaki vurgu rengine baglar.
 *
 * Android simgeyi calisma aninda boyamaya izin vermez; bu yuzden her hazir renk icin
 * AndroidManifest.xml'de bir activity-alias vardir ve ayni anda yalnizca biri aciktir.
 * Ozel secilen renkler en yakin hazir renge yuvarlanir. Degisiklik kullanici uygulamadan
 * cikinca (onStop) uygulanir; uygulama acikken alias degisirse bazi telefonlar uygulamayi kapatir.
 */
@CapacitorPlugin(name = "AppIcon")
public class AppIconPlugin extends Plugin {

    /** Ilki varsayilan. scripts/gen-app-icons.py uretir, elle duzenlemeyin. */
    // APP-ICON-COLORS:BEGIN
    static final String[] COLORS = { "A0682D", "E30A17", "FB7185", "F472B6", "E879F9", "C084FC", "A78BFA", "818CF8", "3B82F6", "38BDF8", "22D3EE", "2DD4BF", "34D399", "4ADE80", "D4E157", "FACC15", "F5B83D", "FB923C", "E4572E", "94A3B8", "E4E4E7" };
    // APP-ICON-COLORS:END

    private static final String PREFS = "newshit.appicon";
    private static final String KEY_PENDING = "pending";

    @PluginMethod
    public void setAccent(PluginCall call) {
        String hex = call.getString("hex");
        if (hex == null || !hex.matches("#?[0-9a-fA-F]{6}")) {
            call.reject("hex gecersiz");
            return;
        }
        String target = nearest(hex.replace("#", "").toUpperCase());
        // ana ekran widget'lari tam secilen rengi kullanir (simgedeki gibi yuvarlanmaz)
        com.awendorr.newshit.widget.Widgets.onAccentChanged(getContext(), hex);
        prefs().edit().putString(KEY_PENDING, target).apply();
        JSObject ret = new JSObject();
        ret.put("icon", "#" + target);
        ret.put("current", "#" + current());
        call.resolve(ret);
    }

    @Override
    protected void handleOnStop() {
        super.handleOnStop();
        applyPending();
    }

    private void applyPending() {
        String target = prefs().getString(KEY_PENDING, null);
        if (target == null) return;
        if (!target.equals(current())) {
            PackageManager pm = getContext().getPackageManager();
            // once yenisini ac, sonra digerlerini kapat: hicbir an launcher'da simgesiz kalinmasin
            pm.setComponentEnabledSetting(alias(target), PackageManager.COMPONENT_ENABLED_STATE_ENABLED, PackageManager.DONT_KILL_APP);
            for (String c : COLORS) {
                if (!c.equals(target)) {
                    pm.setComponentEnabledSetting(alias(c), PackageManager.COMPONENT_ENABLED_STATE_DISABLED, PackageManager.DONT_KILL_APP);
                }
            }
        }
        prefs().edit().remove(KEY_PENDING).apply();
    }

    /** Su an acik olan alias'in rengi */
    private String current() {
        PackageManager pm = getContext().getPackageManager();
        for (int i = 0; i < COLORS.length; i++) {
            int st = pm.getComponentEnabledSetting(alias(COLORS[i]));
            boolean on = st == PackageManager.COMPONENT_ENABLED_STATE_ENABLED
                || (st == PackageManager.COMPONENT_ENABLED_STATE_DEFAULT && i == 0);
            if (on) return COLORS[i];
        }
        return COLORS[0];
    }

    private ComponentName alias(String color) {
        return new ComponentName(getContext().getPackageName(), "com.awendorr.newshit.Icon" + color);
    }

    private SharedPreferences prefs() {
        return getContext().getSharedPreferences(PREFS, Context.MODE_PRIVATE);
    }

    /** Algisal agirlikli RGB uzakligi ("redmean") ile en yakin hazir renk */
    static String nearest(String hex) {
        int[] a = rgb(hex);
        String best = COLORS[0];
        double bestD = Double.MAX_VALUE;
        for (String c : COLORS) {
            int[] b = rgb(c);
            double rm = (a[0] + b[0]) / 2.0;
            double dr = a[0] - b[0], dg = a[1] - b[1], db = a[2] - b[2];
            double d = (2 + rm / 256) * dr * dr + 4 * dg * dg + (2 + (255 - rm) / 256) * db * db;
            if (d < bestD) {
                bestD = d;
                best = c;
            }
        }
        return best;
    }

    private static int[] rgb(String hex) {
        int n = Integer.parseInt(hex, 16);
        return new int[] { (n >> 16) & 255, (n >> 8) & 255, n & 255 };
    }
}
