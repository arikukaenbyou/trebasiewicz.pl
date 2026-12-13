#!/usr/bin/env python3
"""Generuje 10 wariantów wyglądu strony z nowym logo do /warianty/.
Treść identyczna z index.html; zmienia się tylko CSS, nagłówek z logo i motyw.
Uruchom z katalogu repo:  python3 narzedzia/warianty.py"""
import re, pathlib, html

ROOT = pathlib.Path(__file__).resolve().parent.parent
SRC = (ROOT / "index.html").read_text()
OUT = ROOT / "warianty"; OUT.mkdir(exist_ok=True)

SERIF = 'Charter,"Bitstream Charter","Iowan Old Style","Palatino Linotype",Georgia,serif'

L = 'html[data-theme="light"]'
D = 'html[data-theme="dark"]'
V = [
 ("Klasyczny", "Obecny wygląd, tylko nowe logo w nagłówku.", ""),
 ("Leśna zieleń", "Kolory wzięte z logo: ciemna zieleń w ciemnych sekcjach, biały nagłówek.", f"""
{L}{{--stone:#F1F4EF;--paper:#FFFFFF;--slab:#163A24;--on-slab:#F3F7F2;--on-slab-2:#CFE0D3;--go:#1E6B37;--go-hover:#16552B;--ink:#13261A;--ink-2:#3B4F41;}}
{L} .top{{background:#fff;}}
{D}{{--slab:#0E2416;--go:#4CC27E;}}
"""),
 ("Biała kreda", "Jasny i czysty jak kreda, bez linii między sekcjami.", f"""
{L}{{--stone:#FFFFFF;--paper:#F5F6F4;--line:rgba(0,0,0,.09);--slab:#2B302D;--go:#2E7D32;--go-hover:#256A29;}}
.sec{{border-top:0;}}
"""),
 ("Pole zboża", "Ciepłe tła w kolorze słomy, zieleń tylko na przyciskach.", f"""
{L}{{--stone:#F6F1E3;--paper:#FFFCF4;--line:rgba(60,45,10,.14);--line-2:rgba(60,45,10,.3);--ink:#1F1A10;--ink-2:#4A412C;--slab:#2A3B22;--go:#2F6B2F;--go-hover:#245624;}}
{L} .top{{background:#FFFCF4;}}
{D}{{--stone:#17140D;--paper:#211D14;--slab:#0E0C07;}}
"""),
 ("Szeryfowy", "Nagłówki krojem szeryfowym na białym tle, spokojny i solidny charakter.", f"""
{L}{{--stone:#FFFFFF;--paper:#F4F6F3;--slab:#1C2E22;--go:#1F5F35;--go-hover:#174A29;--ink:#1A1D1A;}}
h1,h2,h3{{font-family:{SERIF};font-weight:700;letter-spacing:-.01em;}}
"""),
 ("Duży kontrast", "Największa czytelność: większe litery, czarny tekst na białym, mocne przyciski.", f"""
html[data-theme]{{--text:20px;}}
{L}{{--stone:#FFFFFF;--paper:#F2F2F2;--ink:#000;--ink-2:#1E1E1E;--line:rgba(0,0,0,.25);--line-2:rgba(0,0,0,.55);--go:#006B2E;--go-hover:#00531F;}}
{D}{{--stone:#000;--paper:#111;--ink:#fff;--ink-2:#E6E6E6;--line:rgba(255,255,255,.3);--line-2:rgba(255,255,255,.6);}}
h1{{font-size:clamp(40px,10vw,64px);}}
.btn{{min-height:58px;font-size:19px;border-width:2px;}}
"""),
 ("Zielony nagłówek", "Kolor marki zajmuje cały nagłówek i pasek pod zdjęciem.", f"""
{L}{{--stone:#F3F5F1;--paper:#FFFFFF;--go:#1E6B37;--go-hover:#16552B;}}
.top{{background:#163A24;border-bottom:0;color:#F3F7F2;}}
.top .nav a{{color:#F3F7F2;}}
.top .theme-btn{{color:#F3F7F2;border-color:rgba(243,247,242,.45);}}
.top .btn-go{{background:#F3F7F2;color:#163A24;}}
.brand .logo-l{{display:none !important;}} .brand .logo-d{{display:block !important;}}
.hero{{border-bottom:10px solid #2E7D46;}}
"""),
 ("Zdjęcie bez przyciemnienia", "Zdjęcie pola w pełnych kolorach, tekst pod nim na jednolitym tle.", f"""
.hero{{display:flex;flex-direction:column;min-height:0 !important;}}
.hero-media{{position:relative !important;inset:auto !important;z-index:0 !important;height:clamp(220px,42vw,460px);}}
.hero-scrim{{display:none !important;}}
.hero-body{{padding-top:28px !important;background:var(--slab);}}
"""),
 ("Rzemieślniczy", "Ostre rogi i grube linie jak etykieta na worku.", f"""
html[data-theme]{{--r-s:0;--r-m:0;}}
{L}{{--stone:#F2F0EA;--paper:#FBFAF6;--line:rgba(20,30,20,.6);--line-2:#1B2A1E;--go:#1F4D2B;--go-hover:#163A20;--ink:#111;}}
.sec{{border-top:3px solid var(--line-2);}}
.top{{border-bottom:3px solid var(--line-2);}}
.btn{{letter-spacing:.02em;}}
"""),
 ("Logo na pierwszym planie", "Duże logo na pasie nad zdjęciem pola.", f"""
{L}{{--stone:#F4F6F3;--paper:#FFFFFF;--go:#1E6B37;--go-hover:#16552B;}}
.logo-band{{display:block !important;background:var(--paper);padding:28px 20px 22px;text-align:center;border-bottom:1px solid var(--line);}}
.logo-band img{{max-width:min(720px,92vw);height:auto;margin:0 auto;}}
.top .brand img{{display:none !important;}}
.top .brand::after{{content:"Trębasiewicz";font-weight:800;font-size:19px;}}
"""),
]

BASE_CSS = """
html[data-theme]{--r-m:8px;}
.brand img{height:38px;width:auto;}
.nav a{white-space:nowrap;}
@media (max-width:420px){.brand img{height:32px;max-width:58vw;object-fit:contain;}}
.logo-d{display:none;}
html[data-theme="dark"] .logo-l{display:none;} html[data-theme="dark"] .logo-d{display:block;}
html[data-theme="dark"] .logo-band .logo-d{display:inline-block;}
.logo-band{display:none;}
.kicker,.hero-kicker{display:none;}
.wariant-bar{position:fixed;left:12px;bottom:calc(92px + env(safe-area-inset-bottom));z-index:200;display:flex;gap:6px;align-items:center;
  background:#111;color:#fff;font:600 15px/1.2 system-ui,sans-serif;padding:6px;border-radius:8px;box-shadow:0 2px 10px rgba(0,0,0,.3);}
.wariant-bar a{color:#fff;text-decoration:none;padding:10px 12px;border-radius:6px;background:#2a2a2a;min-width:44px;min-height:44px;display:flex;align-items:center;justify-content:center;}
@media (min-width:900px){.wariant-bar{bottom:16px;}}
"""

def rel(s):
    # ścieżki względne -> absolutne (warianty leżą w /warianty/)
    s = re.sub(r'(?<=["\s,])(media/)', r'/\1', s)
    s = s.replace('href="polityka-prywatnosci.html"', 'href="/polityka-prywatnosci.html"')
    return s

def build(i, name, desc, css):
    s = rel(SRC)
    s = s.replace('</title>', f' — wariant {i}</title>', 1) if '</title>' in s else s
    s = s.replace('<head>', '<head>\n<meta name="robots" content="noindex, nofollow">', 1)
    # logo w nagłówku zamiast SVG + napisu
    s = re.sub(r'(<a class="brand"[^>]*>)\s*<svg.*?</svg>\s*<span class="brand-name">Trębasiewicz</span>',
               r'\1<img class="logo-l" src="/media/logo-full.png" alt="Trębasiewicz, wapno kredowe" width="1659" height="226"><img class="logo-d" src="/media/logo-full-dark.png" alt="Trębasiewicz, wapno kredowe" width="1659" height="226">', s, count=1, flags=re.S)
    s = s.replace('<main>', '<div class="logo-band"><img class="logo-l" src="/media/logo-full.png" alt="" width="1659" height="226"><img class="logo-d" src="/media/logo-full-dark.png" alt="" width="1659" height="226"></div>\n<main>', 1)
    s = s.replace('</head>', f'<style id="wariant">{BASE_CSS}{css}</style>\n</head>', 1)
    prev, nxt = (i - 2) % len(V) + 1, i % len(V) + 1
    bar = (f'<nav class="wariant-bar" aria-label="Warianty"><a href="/warianty/{prev:02d}.html" aria-label="Poprzedni">‹</a>'
           f'<a href="/warianty/">Wariant {i}: {html.escape(name)}</a><a href="/warianty/{nxt:02d}.html" aria-label="Następny">›</a></nav>')
    s = s.replace('</body>', bar + '\n</body>', 1)
    (OUT / f"{i:02d}.html").write_text(s)

for i, (name, desc, css) in enumerate(V, 1):
    build(i, name, desc, css)

items = "\n".join(f'<li><a href="/warianty/{i:02d}.html"><b>{i}. {html.escape(n)}</b><span>{html.escape(d)}</span></a></li>'
                  for i, (n, d, c) in enumerate(V, 1))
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
