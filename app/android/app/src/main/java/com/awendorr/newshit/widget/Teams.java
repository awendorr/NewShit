package com.awendorr.newshit.widget;

import java.text.Normalizer;
import java.util.Locale;

/** Super Lig takimlari: kisaltma ve forma renkleri (arma yerine iki renkli daire). */
final class Teams {

    private Teams() {}

    /** {gorunen ad, kisaltma, renk1, renk2, eslesme anahtarlari...} */
    static final String[][] LIST = {
        {"Galatasaray", "GS", "#F59E0B", "#B91C1C", "galatasaray"},
        {"Fenerbahçe", "FB", "#1E3A8A", "#FACC15", "fenerbahce"},
        {"Beşiktaş", "BJK", "#0A0A0A", "#F5F5F5", "besiktas"},
        {"Trabzonspor", "TS", "#7F1D1D", "#38BDF8", "trabzonspor"},
        {"Başakşehir", "BŞK", "#F97316", "#1E3A8A", "basaksehir", "istanbul basaksehir"},
        {"Samsunspor", "SAM", "#DC2626", "#F5F5F5", "samsunspor"},
        {"Göztepe", "GÖZ", "#FACC15", "#DC2626", "goztepe"},
        {"Kasımpaşa", "KAS", "#1D4ED8", "#F5F5F5", "kasimpasa"},
        {"Eyüpspor", "EYP", "#7C3AED", "#FACC15", "eyupspor"},
        {"Kocaelispor", "KOC", "#16A34A", "#0A0A0A", "kocaelispor"},
        {"Alanyaspor", "ALN", "#F97316", "#16A34A", "alanyaspor"},
        {"Antalyaspor", "ANT", "#DC2626", "#F5F5F5", "antalyaspor"},
        {"Konyaspor", "KON", "#16A34A", "#F5F5F5", "konyaspor"},
        {"Kayserispor", "KAY", "#DC2626", "#FACC15", "kayserispor"},
        {"Rizespor", "RİZ", "#16A34A", "#1D4ED8", "rizespor", "caykur rizespor"},
        {"Gaziantep FK", "GFK", "#B91C1C", "#0A0A0A", "gaziantep"},
        {"Gençlerbirliği", "GB", "#DC2626", "#0A0A0A", "genclerbirligi"},
        {"Karagümrük", "KGM", "#B91C1C", "#0A0A0A", "karagumruk", "fatih karagumruk"},
        {"Sivasspor", "SVS", "#DC2626", "#F5F5F5", "sivasspor"},
        {"Hatayspor", "HTY", "#7F1D1D", "#F5F5F5", "hatayspor"},
        {"Bodrum FK", "BDR", "#16A34A", "#F5F5F5", "bodrum"},
        {"Adana Demirspor", "ADS", "#1D4ED8", "#38BDF8", "adana demirspor"},
    };

    static String norm(String s) {
        if (s == null) return "";
        String n = s.toLowerCase(new Locale("tr")).replace('ı', 'i');
        n = Normalizer.normalize(n, Normalizer.Form.NFD).replaceAll("\\p{M}", "");
        return n.replaceAll("[^a-z ]", " ").replaceAll("\\s+", " ").trim();
    }

    static String[] find(String name) {
        String n = norm(name);
        for (String[] t : LIST) {
            for (int i = 4; i < t.length; i++) if (n.contains(t[i])) return t;
        }
        return null;
    }

    static boolean same(String a, String b) {
        String[] x = find(a), y = find(b);
        if (x != null && y != null) return x == y;
        return norm(a).equals(norm(b));
    }

    static String shortName(String name) {
        String[] t = find(name);
        if (t != null) return t[1];
        String n = name == null ? "" : name.replaceAll("[^\\p{L}]", "");
        return n.length() <= 3 ? n.toUpperCase(new Locale("tr")) : n.substring(0, 3).toUpperCase(new Locale("tr"));
    }

    static String display(String name) {
        String[] t = find(name);
        return t != null ? t[0] : name;
    }

    static int[] colors(String name) {
        String[] t = find(name);
        if (t == null) return new int[] {0xFF52525B, 0xFFA1A1AA};
        return new int[] {android.graphics.Color.parseColor(t[2]), android.graphics.Color.parseColor(t[3])};
    }
}
