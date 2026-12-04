#!/usr/bin/env python3
"""Uygulama simgesinin her hazir vurgu rengi icin Android vector drawable surumlerini uretir.

Kaynak: logo-taslaklari/final/newshit-ikon-koyu.svg (gazete kaka, #09090B zemin).
Renkler: Gece temasinin varsayilan vurgusu (#A0682D) + src/designs/themes.ts icindeki ACCENT_PRESETS.
Cikti:  android/app/src/main/res/drawable/ic_launcher_fg_<renk>.xml
        android/app/src/main/res/mipmap-anydpi-v26/ic_launcher_<renk>.xml (+ _round)
        AndroidManifest.xml icindeki activity-alias listesi (APP-ICON-ALIASES isaretleri arasi)
        AppIconPlugin.java icindeki COLORS dizisi (APP-ICON-COLORS isaretleri arasi)
Eski renklerin dosyalari silinir.

Calistirma: python3 app/scripts/gen-app-icons.py
"""
import glob
import os
import re

DEFAULT = 'A0682D'
BG = '#09090B'

# SVG ic koordinatlari (200x200, icerik merkezi 100,119.5)
SHAPES = [  # (x, y, w, h, r) yuvarlak dikdortgenler
    (40.0, 136, 120.0, 32, 16.0),
    (54.4, 114, 91.2, 28, 14.0),
    (70.0, 95, 60.0, 25, 12.5),
]
TIP = [('M', 85.6, 99), ('Q', 95.2, 83.0, 107.2, 71.0), ('Q', 102.4, 87.8, 116.8, 99)]
LINES = [  # gazete satirlari (simgede zemin rengiyle cizilir)
    (56.0, 146.56, 88.0, 3.2, 1), (56.0, 155.52, 71.2, 3.2, 1),
    (68.4, 123.24, 63.2, 2.8, 1), (68.4, 131.08, 46.4, 2.8, 1),
    (82.5, 103.25, 35.0, 2.5, 1), (82.5, 110.25, 18.2, 2.5, 1),
]
# 108dp adaptive-icon tuvali; guvenli bolge 33dp yaricap. Icerigin en uzak noktasi ~70.7 birim -> 0.46 ile ~32.5dp
S = 0.46
CX, CY = 100.0, 119.5


def tx(x):
    return round((x - CX) * S + 54, 3)


def ty(y):
    return round((y - CY) * S + 54, 3)


def rrect(x, y, w, h, r):
    r = min(r, w / 2, h / 2)
    x0, y0, x1, y1, rs = tx(x), ty(y), tx(x + w), ty(y + h), round(r * S, 3)
    return (f'M{x0 + rs},{y0} L{x1 - rs},{y0} A{rs},{rs} 0 0 1 {x1},{y0 + rs} '
            f'L{x1},{y1 - rs} A{rs},{rs} 0 0 1 {x1 - rs},{y1} L{x0 + rs},{y1} '
            f'A{rs},{rs} 0 0 1 {x0},{y1 - rs} L{x0},{y0 + rs} A{rs},{rs} 0 0 1 {x0 + rs},{y0} Z')


def tip():
    out = []
    for cmd, *p in TIP:
        pts = ' '.join(f'{tx(p[i])},{ty(p[i + 1])}' for i in range(0, len(p), 2))
        out.append(f'{cmd}{pts}')
    return ' '.join(out) + ' Z'


def foreground(color):
    body = ' '.join(rrect(*s) for s in SHAPES) + ' ' + tip()
    lines = ' '.join(rrect(*l) for l in LINES)
    return f'''<?xml version="1.0" encoding="utf-8"?>
<!-- gen-app-icons.py tarafindan uretildi, elle duzenlemeyin -->
<vector xmlns:android="http://schemas.android.com/apk/res/android"
    android:width="108dp"
    android:height="108dp"
    android:viewportWidth="108"
    android:viewportHeight="108">
    <path android:fillColor="#{color}" android:pathData="{body}" />
    <path android:fillColor="{BG}" android:pathData="{lines}" />
</vector>
'''


def adaptive(color):
    return f'''<?xml version="1.0" encoding="utf-8"?>
<adaptive-icon xmlns:android="http://schemas.android.com/apk/res/android">
    <background android:drawable="@color/ic_launcher_background"/>
    <foreground android:drawable="@drawable/ic_launcher_fg_{color.lower()}"/>
</adaptive-icon>
'''


def alias(color):
    l = color.lower()
    return f'''        <activity-alias
            android:name=".Icon{color}"
            android:targetActivity=".MainActivity"
            android:label="@string/title_activity_main"
            android:icon="@mipmap/ic_launcher_{l}"
            android:roundIcon="@mipmap/ic_launcher_{l}_round"
            android:enabled="{'true' if color == DEFAULT else 'false'}"
            android:exported="true">
            <intent-filter>
                <action android:name="android.intent.action.MAIN" />
                <category android:name="android.intent.category.LAUNCHER" />
            </intent-filter>
        </activity-alias>
'''


def between(path, begin, end, body):
    s = open(path).read()
    pat = re.compile(r'(^[^\n]*' + re.escape(begin) + r'[^\n]*\n)(.*?)(^[^\n]*' + re.escape(end) + r')', re.S | re.M)
    if not pat.search(s):
        raise SystemExit(f'{path}: {begin} / {end} isaretleri bulunamadi')
    s = pat.sub(lambda m: m.group(1) + body + m.group(3), s, count=1)
    open(path, 'w').write(s)


def main():
    app = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..')
    themes = open(os.path.join(app, 'src', 'designs', 'themes.ts')).read()
    block = re.search(r'ACCENT_PRESETS = \[(.*?)\]', themes, re.S).group(1)
    colors = [DEFAULT] + [c.upper() for c in re.findall(r"'#([0-9a-fA-F]{6})'", block) if c.upper() != DEFAULT]
    main_dir = os.path.join(app, 'android', 'app', 'src', 'main')
    res = os.path.join(main_dir, 'res')
    for f in glob.glob(os.path.join(res, 'drawable', 'ic_launcher_fg_*.xml')) + glob.glob(os.path.join(res, 'mipmap-anydpi-v26', 'ic_launcher_??????*.xml')):
        if re.search(r'ic_launcher_(fg_)?[0-9a-f]{6}(_round)?\.xml$', f):
            os.remove(f)
    for c in colors:
        with open(os.path.join(res, 'drawable', f'ic_launcher_fg_{c.lower()}.xml'), 'w') as f:
            f.write(foreground(c))
        for suffix in ('', '_round'):
            with open(os.path.join(res, 'mipmap-anydpi-v26', f'ic_launcher_{c.lower()}{suffix}.xml'), 'w') as f:
                f.write(adaptive(c))
    between(os.path.join(main_dir, 'AndroidManifest.xml'), 'APP-ICON-ALIASES:BEGIN', 'APP-ICON-ALIASES:END',
            ''.join(alias(c) for c in colors))
    arr = ', '.join(f'"{c}"' for c in colors)
    between(os.path.join(main_dir, 'java', 'com', 'awendorr', 'newshit', 'AppIconPlugin.java'),
            'APP-ICON-COLORS:BEGIN', 'APP-ICON-COLORS:END', f'    static final String[] COLORS = {{ {arr} }};\n')
    print(f'{len(colors)} renk icin simge uretildi')


if __name__ == '__main__':
    main()
