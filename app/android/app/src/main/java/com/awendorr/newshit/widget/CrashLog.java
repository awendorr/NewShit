package com.awendorr.newshit.widget;

import android.content.Context;
import java.io.File;
import java.io.FileOutputStream;
import java.io.PrintWriter;
import java.io.StringWriter;
import java.nio.charset.StandardCharsets;

/** Cokme olursa yigin izini dosyaya yazar; uygulamadaki Bildirimler ekraninda gosterilir. */
public final class CrashLog {

    private static boolean installed;

    private CrashLog() {}

    public static synchronized void install(Context ctx) {
        if (installed) return;
        installed = true;
        final File f = new File(ctx.getApplicationContext().getFilesDir(), "last_crash.txt");
        final Thread.UncaughtExceptionHandler prev = Thread.getDefaultUncaughtExceptionHandler();
        Thread.setDefaultUncaughtExceptionHandler((t, e) -> {
            try {
                StringWriter sw = new StringWriter();
                e.printStackTrace(new PrintWriter(sw));
                String s = new java.util.Date() + " [" + t.getName() + "]\n" + sw;
                if (s.length() > 6000) s = s.substring(0, 6000);
                try (FileOutputStream o = new FileOutputStream(f)) {
                    o.write(s.getBytes(StandardCharsets.UTF_8));
                }
            } catch (Throwable ignored) {}
            if (prev != null) prev.uncaughtException(t, e);
        });
    }

    public static String read(Context ctx) {
        File f = new File(ctx.getFilesDir(), "last_crash.txt");
        if (!f.exists()) return null;
        try {
            return new String(java.nio.file.Files.readAllBytes(f.toPath()), StandardCharsets.UTF_8);
        } catch (Exception e) {
            return null;
        }
    }

    public static void clear(Context ctx) {
        //noinspection ResultOfMethodCallIgnored
        new File(ctx.getFilesDir(), "last_crash.txt").delete();
    }
}
