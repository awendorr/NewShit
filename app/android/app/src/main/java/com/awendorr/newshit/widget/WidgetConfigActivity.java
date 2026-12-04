package com.awendorr.newshit.widget;

import android.app.Activity;
import android.appwidget.AppWidgetManager;
import android.appwidget.AppWidgetProviderInfo;
import android.content.Intent;
import android.content.res.ColorStateList;
import android.graphics.Typeface;
import android.graphics.drawable.GradientDrawable;
import android.os.Bundle;
import android.util.TypedValue;
import android.view.Gravity;
import android.view.View;
import android.widget.Button;
import android.widget.CheckBox;
import android.widget.LinearLayout;
import android.widget.RadioButton;
import android.widget.RadioGroup;
import android.widget.ScrollView;
import android.widget.TextView;
import java.util.ArrayList;
import java.util.Arrays;
import java.util.List;

/**
 * Widget ayarlari: Piyasa (hangi varliklar), Takimim (hangi takim), Pano (alttaki kutular + takim).
 * Widget eklenirken ya da (Android 12+) uzun basip "Widget'i duzenle" ile acilir.
 * Vazgecilse bile widget varsayilanlarla eklenir.
 */
public class WidgetConfigActivity extends Activity {

    private int widgetId = AppWidgetManager.INVALID_APPWIDGET_ID;
    private String kind;
    private int accent;
    private final List<CheckBox> assetBoxes = new ArrayList<>();
    private final List<CheckBox> tileBoxes = new ArrayList<>();
    private RadioGroup teamGroup;

    static final String[] ASSETS = {"USD/TRY", "EUR/TRY", "GBP/TRY", "Gram Altın"};
    static final String[][] TILES = {{"piyasa", "Piyasa"}, {"cephe", "Cephe sayacı"}, {"takim", "Takımım (Süper Lig)"}, {"sehit", "Şehitlerimiz"}};

    @Override
    protected void onCreate(Bundle savedInstanceState) {
        super.onCreate(savedInstanceState);
        Bundle ex = getIntent().getExtras();
        if (ex != null) widgetId = ex.getInt(AppWidgetManager.EXTRA_APPWIDGET_ID, AppWidgetManager.INVALID_APPWIDGET_ID);
        Intent res = new Intent().putExtra(AppWidgetManager.EXTRA_APPWIDGET_ID, widgetId);
        setResult(RESULT_OK, res); // geri tusu da widget'i varsayilanlarla ekler
        if (widgetId == AppWidgetManager.INVALID_APPWIDGET_ID) {
            finish();
            return;
        }
        AppWidgetProviderInfo info = AppWidgetManager.getInstance(this).getAppWidgetInfo(widgetId);
        kind = info != null ? Widgets.kindOf(info.provider.getClassName()) : null;
        if (kind == null) {
            finish();
            return;
        }
        accent = WidgetData.accent(this);
        getWindow().setStatusBarColor(Gfx.BG_DEEP);
        getWindow().setNavigationBarColor(Gfx.BG_DEEP);

        LinearLayout col = new LinearLayout(this);
        col.setOrientation(LinearLayout.VERTICAL);
        int pad = dp(20);
        col.setPadding(pad, dp(28), pad, pad);
        col.setBackgroundColor(Gfx.BG_DEEP);

        TextView title = text(titleFor(kind), 22, Gfx.INK, true);
        col.addView(title);
        TextView sub = text("Seçimlerin bu widget'a özel. Sonra değiştirmek için widget'a uzun basıp ayarları açabilirsin.", 13, Gfx.MUTED2, false);
        sub.setPadding(0, dp(6), 0, dp(10));
        col.addView(sub);

        if (Widgets.PIYASA.equals(kind) || Widgets.PANO.equals(kind)) {
            col.addView(section(Widgets.PANO.equals(kind) ? "Piyasa kutusundaki varlıklar" : "Gösterilecek varlıklar (sırayla)"));
            List<String> chosen = Arrays.asList(WidgetData.cfg(this, widgetId, "assets", Render.DEFAULT_ASSETS).split(","));
            for (String a : ASSETS) {
                CheckBox cb = check(Render.assetLabel(a) + "  (" + a + ")", chosen.contains(a));
                cb.setTag(a);
                assetBoxes.add(cb);
                col.addView(cb);
            }
        }
        if (Widgets.PANO.equals(kind)) {
            col.addView(section("Alttaki kutular (en fazla 3)"));
            List<String> chosen = Arrays.asList(WidgetData.cfg(this, widgetId, "tiles", Render.DEFAULT_TILES).split(","));
            for (String[] t : TILES) {
                CheckBox cb = check(t[1], chosen.contains(t[0]));
                cb.setTag(t[0]);
                cb.setOnCheckedChangeListener((b, on) -> {
                    if (on && checkedCount(tileBoxes) > 3) b.setChecked(false);
                });
                tileBoxes.add(cb);
                col.addView(cb);
            }
        }
        if (Widgets.TAKIMIM.equals(kind) || Widgets.PANO.equals(kind)) {
            col.addView(section("Takımın"));
            teamGroup = new RadioGroup(this);
            String cur = WidgetData.cfg(this, widgetId, "team", Render.DEFAULT_TEAM);
            for (String[] t : Teams.LIST) {
                RadioButton rb = new RadioButton(this);
                rb.setText(t[0]);
                rb.setTag(t[0]);
                rb.setTextColor(Gfx.INK);
                rb.setTextSize(TypedValue.COMPLEX_UNIT_SP, 15);
                rb.setButtonTintList(ColorStateList.valueOf(accent));
                rb.setId(View.generateViewId());
                teamGroup.addView(rb);
                if (Teams.same(t[0], cur)) rb.setChecked(true);
            }
            col.addView(teamGroup);
        }

        Button save = new Button(this);
        save.setText("Kaydet");
        save.setAllCaps(false);
        save.setTextSize(TypedValue.COMPLEX_UNIT_SP, 16);
        save.setTextColor(Gfx.light(accent) ? Gfx.BG_DEEP : 0xFFFFFFFF);
        GradientDrawable bg = new GradientDrawable();
        bg.setColor(accent);
        bg.setCornerRadius(dp(24));
        save.setBackground(bg);
        LinearLayout.LayoutParams lp = new LinearLayout.LayoutParams(LinearLayout.LayoutParams.MATCH_PARENT, dp(52));
        lp.topMargin = dp(22);
        save.setLayoutParams(lp);
        save.setOnClickListener(v -> save());
        col.addView(save);

        ScrollView sv = new ScrollView(this);
        sv.setBackgroundColor(Gfx.BG_DEEP);
        sv.setFillViewport(true);
        sv.addView(col);
        setContentView(sv);
    }

    private void save() {
        if (!assetBoxes.isEmpty()) {
            StringBuilder sb = new StringBuilder();
            for (CheckBox cb : assetBoxes) if (cb.isChecked()) sb.append(sb.length() > 0 ? "," : "").append(cb.getTag());
            if (sb.length() > 0) WidgetData.setCfg(this, widgetId, "assets", sb.toString());
        }
        if (!tileBoxes.isEmpty()) {
            StringBuilder sb = new StringBuilder();
            for (CheckBox cb : tileBoxes) if (cb.isChecked()) sb.append(sb.length() > 0 ? "," : "").append(cb.getTag());
            if (sb.length() > 0) WidgetData.setCfg(this, widgetId, "tiles", sb.toString());
        }
        if (teamGroup != null) {
            View v = teamGroup.findViewById(teamGroup.getCheckedRadioButtonId());
            if (v != null) WidgetData.setCfg(this, widgetId, "team", String.valueOf(v.getTag()));
        }
        Widgets.render(this, AppWidgetManager.getInstance(this), widgetId, kind);
        RefreshJob.schedule(this);
        RefreshJob.runNow(this, false);
        finish();
    }

    private static String titleFor(String kind) {
        switch (kind) {
            case Widgets.PIYASA: return "Piyasa widget'ı";
            case Widgets.TAKIMIM: return "Takımım widget'ı";
            case Widgets.PANO: return "Pano widget'ı";
            default: return "Widget ayarları";
        }
    }

    private static int checkedCount(List<CheckBox> l) {
        int n = 0;
        for (CheckBox c : l) if (c.isChecked()) n++;
        return n;
    }

    private TextView text(String s, float sp, int color, boolean bold) {
        TextView t = new TextView(this);
        t.setText(s);
        t.setTextSize(TypedValue.COMPLEX_UNIT_SP, sp);
        t.setTextColor(color);
        if (bold) t.setTypeface(Typeface.DEFAULT_BOLD);
        return t;
    }

    private TextView section(String s) {
        TextView t = text(s, 13, accent, true);
        t.setPadding(0, dp(18), 0, dp(4));
        t.setGravity(Gravity.START);
        return t;
    }

    private CheckBox check(String label, boolean on) {
        CheckBox cb = new CheckBox(this);
        cb.setText(label);
        cb.setChecked(on);
        cb.setTextColor(Gfx.INK);
        cb.setTextSize(TypedValue.COMPLEX_UNIT_SP, 15);
        cb.setButtonTintList(ColorStateList.valueOf(accent));
        return cb;
    }

    private int dp(float v) {
        return Math.round(v * getResources().getDisplayMetrics().density);
    }
}
