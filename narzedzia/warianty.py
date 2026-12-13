#!/usr/bin/env python3
"""Generuje 10 wariantów wyglądu strony z nowym logo do /warianty/.
Treść identyczna z index.html; zmienia się tylko CSS, nagłówek z logo i motyw.
Uruchom z katalogu repo:  python3 narzedzia/warianty.py"""
import re, pathlib, html

ROOT = pathlib.Path(__file__).resolve().parent.parent
SRC = (ROOT / "index.html").read_text()
OUT = ROOT / "warianty"; OUT.mkdir(exist_ok=True)

SERIF = 'Charter,"Bitstream Charter","Iowan Old Style","Palatino Linotype",Georgia,serif'

V = [
 ("Klasyczny", "light", "Obecny wygląd, tylko nowe logo w nagłówku.", ""),
 ("Leśna zieleń", "light", "Kolory wzięte z logo: ciemna zieleń w nagłówku i ciemnych sekcjach.", """
html[data-theme]{--stone:#F1F4EF;--paper:#FFFFFF;--slab:#163A24;--on-slab:#F3F7F2;--on-slab-2:#CFE0D3;--go:#1E6B37;--go-hover:#16552B;--ink:#13261A;--ink-2:#3B4F41;}
.top{background:#fff;}
.hero-scrim{background:linear-gradient(180deg,rgba(14,40,24,.55),rgba(14,40,24,.82)) !important;}
.kicker{color:#2E7D46;}
"""),
 ("Biała kreda", "light", "Jasny, czysty, dużo bieli jak kreda; delikatne szarości.", """
html[data-theme]{--stone:#FFFFFF;--paper:#F6F7F5;--line:rgba(0,0,0,.08);--slab:#2B302D;--go:#2E7D32;--go-hover:#256A29;}
.sec{border-top:0;}
.hero-scrim{background:linear-gradient(180deg,rgba(0,0,0,.25),rgba(0,0,0,.62)) !important;}
.top{background:rgba(255,255,255,.96);backdrop-filter:blur(6px);}
"""),
 ("Pole zboża", "light", "Ciepłe, kremowe tła i złote akcenty jak dojrzałe zboże.", """
html[data-theme]{--stone:#F7F2E6;--paper:#FFFCF5;--line:rgba(60,45,10,.14);--line-2:rgba(60,45,10,.3);--ink:#1F1A10;--ink-2:#4F4632;--slab:#2A3B22;--go:#2F6B2F;--go-hover:#245624;--focus:#B8860B;}
.kicker,.hero-kicker{color:#9A6B12 !important;}
.hero-kicker{color:#F2D38A !important;}
.top{background:#FFFCF5;}
"""),
 ("Szeryfowy, z tradycją", "light", "Nagłówki krojem szeryfowym, kremowe tło, spokojny i solidny charakter.", f"""
html[data-theme]{{--stone:#F5F3EC;--paper:#FFFFFF;--slab:#1C2E22;--go:#1F5F35;--go-hover:#174A29;--ink:#1A1D1A;}}
h1,h2,h3{{font-family:{SERIF};font-weight:700;letter-spacing:-.01em;}}
.kicker{{letter-spacing:.12em;}}
"""),
 ("Duży kontrast", "light", "Największa czytelność: większe litery, czarny tekst na białym, mocne przyciski.", """
html[data-theme]{--text:20px;--stone:#FFFFFF;--paper:#F3F3F3;--ink:#000;--ink-2:#222;--line:rgba(0,0,0,.25);--line-2:rgba(0,0,0,.55);--go:#006B2E;--go-hover:#00531F;}
h1{font-size:clamp(40px,10vw,64px);}
.btn{min-height:58px;font-size:19px;border-width:2px;}
.sec-head p{font-size:21px;}
"""),
 ("Ciemny", "dark", "Ciemne tło, jasny tekst, logo na jasnej plakietce.", """
html[data-theme]{--stone:#101512;--paper:#18201B;--slab:#070A08;--go:#45C77A;--go-hover:#62D490;--on-go:#062010;}
"""),
 ("Miękki, przyjazny", "light", "Zaokrąglone karty i przyciski, miętowe tła, delikatne cienie.", """
html[data-theme]{--r-s:999px;--r-m:24px;--stone:#EEF6F0;--paper:#FFFFFF;--line:rgba(20,60,35,.10);--go:#23803F;--go-hover:#1B6A33;}
.sec-alt,.photo-card,.calc-card,.calc-in,.calc-out{box-shadow:0 6px 24px rgba(20,60,35,.08);}
.photo-card,figure{border-radius:24px;overflow:hidden;}
.top{background:#fff;border-bottom:0;box-shadow:0 2px 12px rgba(0,0,0,.05);}
"""),
 ("Rzemieślniczy", "light", "Ostre rogi, grube linie i wersaliki, jak etykieta na worku.", f"""
html[data-theme]{{--r-s:0;--r-m:0;--stone:#F2F0EA;--paper:#FBFAF6;--line:rgba(20,30,20,.6);--line-2:#1B2A1E;--go:#1F4D2B;--go-hover:#163A20;--ink:#111;}}
.sec{{border-top:3px solid #1B2A1E;}}
h2{{text-transform:uppercase;letter-spacing:.02em;font-family:{SERIF};}}
.btn{{text-transform:uppercase;letter-spacing:.06em;font-size:16px;}}
.top{{border-bottom:3px solid #1B2A1E;}}
"""),
 ("Logo na pierwszym planie", "light", "Duże logo na białym pasie nad zdjęciem; zdjęcie pola niżej, jaśniejsze.", """
html[data-theme]{--stone:#F4F6F3;--paper:#FFFFFF;--go:#1E6B37;--go-hover:#16552B;}
.logo-band{display:block !important;background:#fff;padding:28px 20px 22px;text-align:center;border-bottom:1px solid var(--line);}
.logo-band img{max-width:min(720px,92vw);height:auto;margin:0 auto;}
.top .brand img{display:none;}
.top .brand::after{content:"Trębasiewicz";font-weight:800;font-size:19px;}
.hero-scrim{background:linear-gradient(180deg,rgba(0,0,0,.18),rgba(0,0,0,.6)) !important;}
"""),
]

BASE_CSS = """
.brand img{height:38px;width:auto;display:block;}
.nav a{white-space:nowrap;}
@media (max-width:420px){.brand img{height:34px;max-width:62vw;object-fit:contain;}}
html[data-theme="dark"] .brand img,html[data-theme="dark"] .logo-band img{background:#fff;border-radius:8px;padding:4px 10px;}
.logo-band{display:none;}
.wariant-bar{position:fixed;left:12px;bottom:calc(92px + env(safe-area-inset-bottom));z-index:200;display:flex;gap:6px;align-items:center;
  background:#111;color:#fff;font:600 15px/1.2 system-ui,sans-serif;padding:8px 10px;border-radius:12px;box-shadow:0 4px 18px rgba(0,0,0,.3);}
.wariant-bar a{color:#fff;text-decoration:none;padding:8px 10px;border-radius:8px;background:#2a2a2a;min-width:40px;text-align:center;}
@media (min-width:900px){.wariant-bar{bottom:16px;}}
"""

def rel(s):
    # ścieżki względne -> absolutne (warianty leżą w /warianty/)
    s = re.sub(r'(?<=["\s,])(media/)', r'/\1', s)
    s = s.replace('href="polityka-prywatnosci.html"', 'href="/polityka-prywatnosci.html"')
    return s

def build(i, name, theme, desc, css):
    s = rel(SRC)
    s = re.sub(r'<html([^>]*)>', lambda m: '<html' + re.sub(r'\sdata-theme="[^"]*"', '', m.group(1)) + f' data-theme="{theme}">', s, count=1)
    s = s.replace('</title>', f' — wariant {i}</title>', 1) if '</title>' in s else s
    s = s.replace('<head>', '<head>\n<meta name="robots" content="noindex, nofollow">', 1)
    # logo w nagłówku zamiast SVG + napisu
    s = re.sub(r'(<a class="brand"[^>]*>)\s*<svg.*?</svg>\s*<span class="brand-name">Trębasiewicz</span>',
               r'\1<img src="/media/logo-full.png" alt="Trębasiewicz — wapno kredowe" width="1659" height="226">', s, count=1, flags=re.S)
    s = s.replace('<main>', '<div class="logo-band"><img src="/media/logo-full.png" alt="" width="1659" height="226"></div>\n<main>', 1)
    s = s.replace('</head>', f'<style id="wariant">{BASE_CSS}{css}</style>\n</head>', 1)
    prev, nxt = (i - 2) % len(V) + 1, i % len(V) + 1
    bar = (f'<nav class="wariant-bar" aria-label="Warianty"><a href="/warianty/{prev:02d}.html" aria-label="Poprzedni">‹</a>'
           f'<a href="/warianty/">Wariant {i}: {html.escape(name)}</a><a href="/warianty/{nxt:02d}.html" aria-label="Następny">›</a></nav>')
    s = s.replace('</body>', bar + '\n</body>', 1)
    (OUT / f"{i:02d}.html").write_text(s)

for i, (name, theme, desc, css) in enumerate(V, 1):
    build(i, name, theme, desc, css)

items = "\n".join(f'<li><a href="/warianty/{i:02d}.html"><b>{i}. {html.escape(n)}</b><span>{html.escape(d)}</span></a></li>'
                  for i, (n, t, d, c) in enumerate(V, 1))
(OUT / "index.html").write_text(f"""<!DOCTYPE html>
<html lang="pl"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<meta name="robots" content="noindex, nofollow"><title>Warianty strony — Trębasiewicz</title>
<style>body{{margin:0;font:18px/1.5 system-ui,sans-serif;background:#F1F4EF;color:#13261A}}main{{max-width:720px;margin:0 auto;padding:24px 18px 60px}}
img{{max-width:100%;height:auto}}h1{{font-size:28px;margin:18px 0 6px}}ol{{list-style:none;padding:0;display:grid;gap:12px}}
a{{display:grid;gap:4px;padding:16px 18px;background:#fff;border-radius:12px;text-decoration:none;color:inherit;border:1px solid rgba(0,0,0,.1)}}
a b{{font-size:20px;color:#1E6B37}}span{{color:#3B4F41}}</style></head>
<body><main><img src="/media/logo-full.png" alt="Trębasiewicz — wapno kredowe" width="1659" height="226">
<h1>Która wersja strony podoba się najbardziej?</h1><p>Treść we wszystkich jest taka sama, różni się tylko wygląd. Na dole każdej strony są strzałki do przechodzenia między wariantami.</p>
<ol>{items}</ol></main></body></html>""")
print("ok", len(V))
