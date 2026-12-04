#!/usr/bin/env python3
"""Uygulama simgesinin her hazir vurgu rengi icin Android vector drawable surumlerini uretir.

Kaynak: logo-taslaklari/final/newshit-ikon-koyu.svg (gazete kaka, #09090B zemin).
Cikti:  android/app/src/main/res/drawable/ic_launcher_fg_<renk>.xml
        android/app/src/main/res/mipmap-anydpi-v26/ic_launcher_<renk>.xml (+ _round)
Renk listesi AppIconPlugin.java ve AndroidManifest.xml'deki alias listesiyle ayni olmali.

Calistirma: python3 app/scripts/gen-app-icons.py
"""
import os

COLORS = ['A0682D', '34D399', '2DD4BF', '3B82F6', 'E30A17', 'E4572E', 'F5B83D', 'D4E157', 'F472B6']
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


def main():
    res = os.path.join(os.path.dirname(__file__), '..', 'android', 'app', 'src', 'main', 'res')
    for c in COLORS:
        with open(os.path.join(res, 'drawable', f'ic_launcher_fg_{c.lower()}.xml'), 'w') as f:
            f.write(foreground(c))
        for suffix in ('', '_round'):
            with open(os.path.join(res, 'mipmap-anydpi-v26', f'ic_launcher_{c.lower()}{suffix}.xml'), 'w') as f:
                f.write(adaptive(c))
    print(f'{len(COLORS)} renk icin simge uretildi')


if __name__ == '__main__':
    main()
