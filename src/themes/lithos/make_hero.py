"""Génère src/themes/lithos/hero.html : l'accueil « Lithos » de la v2 bis.

Deux coupes de terrain identiques : la vue de base, et la vue « révélée » par la lampe
(couches nommées, pieux, sondage, veines lumineuses). Les textes des étiquettes sont dans
theme.json (traductions EN / AR) et sont traduits au chargement comme le reste du site.

Usage : python3 src/themes/lithos/make_hero.py
"""
import json
import math
from pathlib import Path

HERE = Path(__file__).parent
W, H = 1600, 1000
LAYERS = [(540, 10, .3), (640, 16, 1.7), (760, 22, 2.9), (880, 18, 4.1)]
BASE = ["#4d3e34", "#42362e", "#36312d", "#28282a"]
RICH = ["#7a5a45", "#5f4637", "#4a403a", "#33312f"]


def yat(x, y0, a, s):
    return y0 + a * math.sin(x / 170 + s) + a * .55 * math.sin(x / 61 + s * 2.3) + a * .25 * math.sin(x / 23 + s * 5)


def wave(y0, a, s):
    pts = " L".join(f"{x} {yat(x, y0, a, s):.1f}" for x in range(0, W + 1, 20))
    return f"M0 {H} L{pts} L{W} {H} Z"


def line(y0, a, s):
    return "M" + " L".join(f"{x} {yat(x, y0, a, s):.1f}" for x in range(0, W + 1, 20))


def rnd_gen(seed=7):
    v = seed
    while True:
        v = (v * 16807) % 2147483647
        yield v / 2147483647


def building(rev):
    c = "#2b2d31" if rev else "#26282b"
    g = [f'<g fill="{c}"><rect x="760" y="300" width="190" height="248"/><rect x="950" y="380" width="120" height="168"/><rect x="620" y="420" width="140" height="128"/>']
    for r in range(8):
        for k in range(5):
            if rev:
                col, op = "#EB7D70", (.3 if (r * 5 + k) % 3 else .9)
            else:
                col, op = "#e9c9a8", (.08 if (r * 3 + k) % 4 else .55)
            g.append(f'<rect x="{775 + k * 34}" y="{315 + r * 28}" width="18" height="14" fill="{col}" opacity="{op}"/>')
    g.append(f'<rect x="1180" y="190" width="10" height="355"/><rect x="1060" y="190" width="330" height="8"/><path d="M1185 190 L1185 150 L1215 190Z"/><line x1="1100" y1="198" x2="1100" y2="300" stroke="{c}" stroke-width="2"/></g>')
    if rev:
        for i in range(6):
            x, y2 = 780 + i * 52, 830 + (i % 2) * 30
            g.append(f'<line x1="{x}" y1="548" x2="{x}" y2="{y2}" stroke="#EB7D70" stroke-width="12" opacity=".15"/><line x1="{x}" y1="548" x2="{x}" y2="{y2}" stroke="#EB7D70" stroke-width="4" opacity=".9"/>')
    return "".join(g)


def svg(rev, labels):
    o = [f'<defs><linearGradient id="lx-sky{int(rev)}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#121315"/><stop offset=".7" stop-color="#2a2421"/><stop offset="1" stop-color="#4a342b"/></linearGradient>',
         f'<filter id="lx-grain{int(rev)}"><feTurbulence type="fractalNoise" baseFrequency=".9" numOctaves="2" seed="4"/><feColorMatrix values="0 0 0 0 1  0 0 0 0 1  0 0 0 0 1  0 0 0 .16 0"/></filter>',
         '<radialGradient id="lx-glow" cx=".5" cy="0" r=".8"><stop offset="0" stop-color="#EB7D70" stop-opacity=".22"/><stop offset="1" stop-color="#EB7D70" stop-opacity="0"/></radialGradient></defs>' if rev else "</defs>",
         f'<rect width="{W}" height="{H}" fill="url(#lx-sky{int(rev)})"/>', building(rev)]
    for i, l in enumerate(LAYERS):
        o.append(f'<path d="{wave(*l)}" fill="{(RICH if rev else BASE)[i]}"/>')
    o.append(f'<rect width="{W}" height="{H}" filter="url(#lx-grain{int(rev)})" opacity="{.5 if rev else .8}"/>')
    if rev:
        o.append(f'<rect width="{W}" height="{H}" fill="url(#lx-glow)"/>')
        for l in LAYERS:
            o.append(f'<path d="{line(*l)}" stroke="#EB7D70" stroke-width="2" fill="none" opacity=".85"/>')
        R = rnd_gen()
        for _ in range(26):
            x, y = next(R) * W, 660 + next(R) * 320
            d = f"M{x:.0f} {y:.0f}"
            for _ in range(6):
                x += (next(R) - .5) * 120
                y += (next(R) - .3) * 40
                d += f" L{x:.0f} {y:.0f}"
            o.append(f'<path d="{d}" stroke="#EB7D70" stroke-width="7" opacity=".14" fill="none" stroke-linecap="round"/><path d="{d}" stroke="#ffb3a8" stroke-width="1.6" fill="none" stroke-linecap="round"/>')
        o.append('<line x1="430" y1="540" x2="430" y2="985" stroke="#F3EEEA" stroke-width="3" stroke-dasharray="14 8"/>')
        for m in range(9):
            y = 548 + m * 54
            o.append(f'<line x1="420" y1="{y}" x2="440" y2="{y}" stroke="#F3EEEA" stroke-width="2"/><text x="400" y="{y + 6}" text-anchor="end" fill="#B9B2AC" font-size="15" font-family="Inter,sans-serif">{m * 2} m</text>')
        for i, l in enumerate(LAYERS):
            y = l[0] + ((LAYERS[i + 1][0] - l[0]) / 2 if i < 3 else 60)
            o.append(f'<circle cx="430" cy="{y:.0f}" r="6" fill="#EB7D70"/><rect x="452" y="{y - 19:.0f}" width="360" height="38" rx="19" fill="#1B1D20" opacity=".9"/><text x="470" y="{y + 6:.0f}" fill="#F3EEEA" font-size="17" font-family="Inter,sans-serif">{labels[i]}</text>')
        o.append(f'<text x="1000" y="700" fill="#F3EEEA" font-size="20" font-family="Inter,sans-serif">{labels[4]}</text>')
        o.append(f'<text x="1580" y="985" text-anchor="end" fill="#B9B2AC" font-size="14" font-family="Inter,sans-serif">{labels[5]}</text>')
    return "".join(o)


def main():
    th = json.loads((HERE / "theme.json").read_text(encoding="utf-8"))
    labels = [x[0] for x in th["svg_labels"]]
    tpl = (HERE / "hero.tpl.html").read_text(encoding="utf-8")
    out = tpl.replace("{{SVG_BASE}}", svg(False, labels)).replace("{{SVG_REV}}", svg(True, labels))
    (HERE / "hero.html").write_text(out, encoding="utf-8")
    print("hero.html :", len(out), "octets")


if __name__ == "__main__":
    main()
