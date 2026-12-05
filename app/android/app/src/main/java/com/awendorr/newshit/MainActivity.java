package com.awendorr.newshit;

import android.content.Intent;
import android.os.Bundle;
import androidx.activity.EdgeToEdge;
import com.awendorr.newshit.widget.CrashLog;
import com.awendorr.newshit.widget.Notifier;
import com.awendorr.newshit.widget.RefreshJob;
import com.getcapacitor.BridgeActivity;

public class MainActivity extends BridgeActivity {

    @Override
    protected void onCreate(Bundle savedInstanceState) {
        CrashLog.install(this);
        registerPlugin(AppIconPlugin.class);
        registerPlugin(NotifyPlugin.class);
        super.onCreate(savedInstanceState);
        EdgeToEdge.enable(this);
        handle(getIntent());
    }

    @Override
    public void onResume() {
        super.onResume();
        // ana ekran widget'larini uygulama acikken (internet kesin varken) doldur
        try {
            RefreshJob.refreshFromApp(this);
        } catch (RuntimeException ignored) {}
    }

    @Override
    protected void onNewIntent(Intent intent) {
        super.onNewIntent(intent);
        handle(intent);
    }

    /** Bildirime dokunuldu: ilgili haberi (ya da Super Lig ekranini) ac */
    private void handle(Intent intent) {
        if (intent == null) return;
        String target = intent.getStringExtra(Notifier.EXTRA_ARTICLE);
        if (target != null) {
            intent.removeExtra(Notifier.EXTRA_ARTICLE);
            NotifyPlugin.opened(target);
        }
    }
}
