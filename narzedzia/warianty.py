#!/usr/bin/env python3
"""Generuje 10 wariantów wyglądu strony do /warianty/, każdy z innym logo (media/logo/wNN.webp).
Treść identyczna z index.html; zmienia się tylko CSS, nagłówek z logo i motyw.
Uruchom z katalogu repo:  python3 narzedzia/warianty.py"""
import re, pathlib, html

ROOT = pathlib.Path(__file__).resolve().parent.parent
SRC = (ROOT / "index.html").read_text()
OUT = ROOT / "warianty"; OUT.mkdir(exist_ok=True)

SERIF = 'Charter,"Bitstream Charter","Iowan Old Style","Palatino Linotype",Georgia,serif'

L = 'html[data-theme="light"]'
D = 'html[data-theme="dark"]'
from PIL import Image
def logo(i):
    f = f"media/logo/w{i:02d}.webp"; w, h = Image.open(ROOT / f).size
    return "/" + f, w, h, ("sq" if w / h < 2 else "wide")

V = [
 ("Klasyczny", "Jasny wapień i pełne zdjęcie pola z lekkim przyciemnieniem tylko pod tekstem.", ""),
 ("Leśna zieleń", "Układ 50/50: ciemna zieleń z logo pod tekstem po lewej, po prawej czyste zdjęcie pola.", f"""
{L}{{--stone:#F1F4EF;--paper:#FFFFFF;--slab:#163A24;--on-slab:#F3F7F2;--on-slab-2:#CFE0D3;--go:#1E6B37;--go-hover:#16552B;--ink:#13261A;--ink-2:#3B4F41;}}
{L} .top{{background:#FFFFFF;}}
{D}{{--slab:#0E2416;--go:#4CC27E;--go-hover:#64D392;--on-go:#06210F;}}
.hero{{display:grid;grid-template-columns:1fr;align-items:stretch;min-height:0;background:var(--slab);}}
.hero-scrim{{display:none;}}
.hero-body{{order:1;padding:32px 16px 36px;max-width:none;margin:0;}}
.hero-media{{position:relative;inset:auto;z-index:0;order:2;width:100%;height:260px;}}
.hero h1,.hero-lede,.hero-where{{text-shadow:none;}}
@media (min-width:900px){{
  .hero{{grid-template-columns:1fr 1fr;min-height:540px;}}
  .hero-body{{display:flex;flex-direction:column;justify-content:center;padding:56px 48px 56px max(32px,calc(50vw - 540px + 32px));}}
  .hero-media{{height:auto;min-height:540px;}}
}}
"""),
 ("Biała kreda", "Jasny hero na białym tle u góry, poniżej wykadrowane zdjęcie w pełnych kolorach i brak linii między sekcjami.", f"""
{L}{{--stone:#FFFFFF;--paper:#F4F6F3;--line:rgba(22,26,23,.10);--line-2:rgba(22,26,23,.24);--slab:#242A26;--go:#1E6B37;--go-hover:#16552B;}}
{D}{{--stone:#121513;--paper:#1A1F1C;--slab:#0C0F0D;}}
.sec{{border-top:0;}}
.hero{{display:flex;flex-direction:column;align-items:stretch;min-height:0;background:var(--stone);color:var(--ink);padding-bottom:40px;}}
.hero-scrim{{display:none;}}
.hero-body{{order:1;padding-top:40px;padding-bottom:28px;}}
.hero h1{{color:var(--ink);text-shadow:none;max-width:18ch;}}
.hero-lede{{color:var(--ink-2);text-shadow:none;max-width:48ch;}}
.hero-lede strong{{color:var(--ink);}}
.hero .btn-line{{color:var(--ink);border-color:var(--line-2);background:transparent;}}
.hero .btn-line:hover{{border-color:var(--ink);background:var(--paper);}}
.hero-where{{color:var(--ink-2);border-top-color:var(--line);text-shadow:none;}}
.hero-media{{order:2;position:relative;inset:auto;z-index:0;width:calc(100% - 32px);max-width:calc(var(--wrap) - 64px);margin:0 auto;height:clamp(220px,38vw,440px);border-radius:var(--r-m);overflow:hidden;border:1px solid var(--line);}}
@media (min-width:900px){{.hero-body{{padding-top:56px;padding-bottom:32px;}}}}
"""),
 ("Pole zboża", "Ciepłe tła w kolorze słomy, pełne zdjęcie pola w tle i czytelna jasna karta z ofertą.", f"""
{L}{{--stone:#F6F1E3;--paper:#FFFCF4;--line:rgba(60,45,10,.14);--line-2:rgba(60,45,10,.30);--ink:#1F1A10;--ink-2:#4A412C;--slab:#2A3B22;--on-slab:#F7F5EE;--on-slab-2:#D6DDD0;--go:#24632B;--go-hover:#1B4E21;}}
{L} .top{{background:#FFFCF4;}}
{D}{{--stone:#17140D;--paper:#211D14;--ink:#F4EFE4;--ink-2:#CDC5B4;--slab:#0F140D;}}
.hero{{min-height:0;align-items:center;padding:24px 0 32px;background:var(--stone);}}
.hero-scrim{{background:rgba(20,16,8,.10);}}
.hero-body{{background:var(--paper);color:var(--ink);border:1px solid var(--line-2);border-radius:var(--r-m);padding:28px 20px;width:calc(100% - 32px);max-width:560px;margin:148px auto 0;}}
.hero h1{{color:var(--ink);text-shadow:none;max-width:16ch;}}
.hero-lede{{color:var(--ink-2);text-shadow:none;}}
.hero-lede strong{{color:var(--ink);}}
.hero .btn-line{{color:var(--ink);border-color:var(--line-2);background:transparent;}}
.hero .btn-line:hover{{border-color:var(--ink);background:var(--stone);}}
.hero-where{{color:var(--ink-2);border-top-color:var(--line);text-shadow:none;}}
@media (min-width:900px){{
  .hero{{min-height:min(76svh,640px);padding:56px 0;}}
  .hero-body{{padding:40px;margin:0 0 0 max(32px,calc(50vw - 540px + 32px));}}
}}
"""),
 ("Szeryfowy", "Klasyczne nagłówki szeryfowe, układ dwukolumnowy ze zdjęciem po lewej i tekstem na jasnym tle po prawej.", f"""
{L}{{--stone:#FAFBF8;--paper:#FFFFFF;--slab:#1C2E22;--go:#1F5F35;--go-hover:#174A29;--ink:#1A1D1A;--ink-2:#404741;}}
{D}{{--stone:#121513;--paper:#1A1F1C;--slab:#0D1610;}}
h1,h2,h3{{font-family:{SERIF};font-weight:700;letter-spacing:-.01em;}}
.hero{{display:grid;grid-template-columns:1fr;align-items:stretch;min-height:0;background:var(--paper);color:var(--ink);border-bottom:1px solid var(--line);}}
.hero-scrim{{display:none;}}
.hero-media{{position:relative;inset:auto;z-index:0;width:100%;height:260px;}}
.hero-body{{padding:32px 16px 40px;max-width:none;margin:0;}}
.hero h1{{color:var(--ink);text-shadow:none;}}
.hero-lede{{color:var(--ink-2);text-shadow:none;}}
.hero-lede strong{{color:var(--ink);}}
.hero .btn-line{{color:var(--ink);border-color:var(--line-2);background:transparent;}}
.hero .btn-line:hover{{border-color:var(--ink);background:var(--stone);}}
.hero-where{{color:var(--ink-2);border-top-color:var(--line);text-shadow:none;}}
@media (min-width:900px){{
  .hero{{grid-template-columns:1.05fr .95fr;min-height:540px;}}
  .hero-media{{height:auto;min-height:540px;}}
  .hero-body{{display:flex;flex-direction:column;justify-content:center;padding:56px max(32px,calc(50vw - 540px + 32px)) 56px 48px;}}
}}
"""),
 ("Duży kontrast", "Największa czytelność w słońcu: większe litery, wysoki kontrast, tekst nad czystym zdjęciem.", f"""
html[data-theme]{{--text:20px;}}
{L}{{--stone:#FFFFFF;--paper:#F2F2F2;--ink:#000000;--ink-2:#1E1E1E;--line:rgba(0,0,0,.28);--line-2:rgba(0,0,0,.60);--go:#006B2E;--go-hover:#005022;}}
{D}{{--stone:#000000;--paper:#121212;--ink:#FFFFFF;--ink-2:#E6E6E6;--line:rgba(255,255,255,.32);--line-2:rgba(255,255,255,.65);--go:#46D67E;--go-hover:#6BE399;--on-go:#000000;}}
h1{{font-size:clamp(38px,9vw,60px);}}
.btn{{min-height:58px;font-size:19px;border-width:2px;}}
.hero{{display:flex;flex-direction:column;align-items:stretch;min-height:0;background:var(--stone);color:var(--ink);}}
.hero-scrim{{display:none;}}
.hero-body{{order:1;padding-top:40px;padding-bottom:32px;}}
.hero h1{{color:var(--ink);text-shadow:none;max-width:16ch;}}
.hero-lede{{color:var(--ink);text-shadow:none;font-size:21px;max-width:44ch;}}
.hero-lede strong{{color:var(--ink);}}
.hero .btn-line{{color:var(--ink);border-color:var(--ink);background:transparent;}}
.hero .btn-line:hover{{background:var(--paper);}}
.hero-where{{color:var(--ink-2);border-top:2px solid var(--line-2);text-shadow:none;}}
.hero-media{{order:2;position:relative;inset:auto;z-index:0;width:100%;height:clamp(220px,34vw,380px);border-top:2px solid var(--line-2);}}
"""),
 ("Zielony nagłówek", "Ciemna zieleń marki zajmuje cały nagłówek i dolny pas z ofertą pod pełnym zdjęciem.", f"""
{L}{{--stone:#F3F5F1;--paper:#FFFFFF;--go:#1E6B37;--go-hover:#16552B;}}
{D}{{--slab:#0E2416;}}
.top{{background:#163A24;border-bottom:0;color:#F3F7F2;}}
.top .nav a{{color:#E4EFE7;}}
.top .nav a:hover{{color:#FFFFFF;background:rgba(255,255,255,.14);}}
.top .theme-btn{{color:#F3F7F2;border-color:rgba(243,247,242,.50);}}
.top .theme-btn:hover{{border-color:#FFFFFF;background:rgba(255,255,255,.12);}}
.top .btn-go{{background:#F3F7F2;color:#163A24;border-color:transparent;}}
.top .btn-go:hover{{background:#FFFFFF;color:#0E2818;}}
.top .brand img{{background:#F7F8F5;padding:4px 8px;border-radius:6px;}}
.hero{{display:flex;flex-direction:column;align-items:stretch;min-height:0;background:#163A24;border-bottom:6px solid #2E7D46;}}
{D} .hero{{background:#0E2416;}}
.hero-media{{position:relative;inset:auto;z-index:0;width:100%;height:clamp(220px,34vw,380px);}}
.hero-scrim{{display:none;}}
.hero-body{{padding-top:32px;padding-bottom:44px;}}
.hero h1,.hero-lede,.hero-where{{text-shadow:none;}}
"""),
 ("Zdjęcie bez przyciemnienia", "Zdjęcie pola na pełną szerokość w naturalnych kolorach, pod nim ciemna belka z ofertą.", f"""
.hero{{display:flex;flex-direction:column;align-items:stretch;min-height:0;background:var(--slab);}}
.hero-media{{position:relative;inset:auto;z-index:0;width:100%;height:clamp(220px,34vw,390px);}}
.hero-scrim{{display:none;}}
.hero-body{{padding-top:36px;padding-bottom:48px;}}
.hero h1,.hero-lede,.hero-where{{text-shadow:none;}}
"""),
 ("Rzemieślniczy", "Ostre rogi, mocne linie jak etykieta na worku i zdjęcie w grubej ramie obok tekstu.", f"""
html[data-theme]{{--r-s:0;--r-m:0;}}
{L}{{--stone:#F2F0EA;--paper:#FBFAF6;--line:rgba(20,30,20,.45);--line-2:#1B2A1E;--go:#1F4D2B;--go-hover:#163A20;--ink:#111111;--ink-2:#323934;}}
{D}{{--stone:#141614;--paper:#1C1F1C;--line:rgba(241,243,238,.28);--line-2:#C8D0C9;}}
.sec{{border-top:2px solid var(--line-2);}}
.top{{border-bottom:2px solid var(--line-2);}}
.btn{{letter-spacing:.02em;border-width:2px;}}
.hero{{display:grid;grid-template-columns:1fr;gap:24px;align-items:center;min-height:0;background:var(--stone);color:var(--ink);padding:32px 16px 40px;}}
.hero-scrim{{display:none;}}
.hero-body{{order:1;padding:0;margin:0;max-width:none;}}
.hero-media{{order:2;position:relative;inset:auto;z-index:0;width:100%;height:260px;border:2px solid var(--line-2);}}
.hero h1{{color:var(--ink);text-shadow:none;}}
.hero-lede{{color:var(--ink-2);text-shadow:none;}}
.hero-lede strong{{color:var(--ink);}}
.hero .btn-line{{color:var(--ink);border-color:var(--line-2);background:transparent;}}
.hero .btn-line:hover{{background:var(--paper);border-color:var(--ink);}}
.hero-where{{color:var(--ink-2);border-top:2px solid var(--line-2);text-shadow:none;}}
@media (min-width:900px){{
  .hero{{grid-template-columns:1fr 1fr;gap:40px;padding:56px max(32px,calc(50vw - 540px + 32px));}}
  .hero-media{{height:440px;}}
}}
"""),
 ("Logo na pierwszym planie", "Duże logo firmy w otwierającym pasie nad zdjęciem pola i wyśrodkowanym tytułem.", f"""
{L}{{--stone:#F4F6F3;--paper:#FFFFFF;--go:#1E6B37;--go-hover:#16552B;}}
.logo-band{{display:block !important;background:var(--paper);padding:28px 20px 24px;text-align:center;border-bottom:1px solid var(--line);}}
.logo-band img{{max-width:min(680px,90vw);max-height:220px;width:auto;height:auto;margin:0 auto;}}
.top .brand img{{display:none !important;}}
.top .brand::after{{content:"Trębasiewicz";font-weight:700;font-size:19px;letter-spacing:-.02em;}}
.hero{{min-height:min(68svh,540px);text-align:center;}}
.hero-scrim{{background:radial-gradient(ellipse 70% 75% at 50% 58%,rgba(16,20,17,.58) 0%,rgba(16,20,17,.42) 60%,rgba(16,20,17,.18) 100%);}}
.hero-lede,.hero-where{{text-shadow:0 1px 8px rgba(0,0,0,.45);}}
.hero-body{{display:flex;flex-direction:column;align-items:center;padding-top:88px;padding-bottom:44px;}}
.hero h1{{max-width:16ch;}}
.hero-lede{{max-width:44ch;}}
.hero-cta{{justify-content:center;}}
.hero-where{{width:100%;}}
"""),
]

BASE_CSS = """
.brand img{height:40px;width:auto;max-width:min(320px,52vw);object-fit:contain;}
.brand img.sq{height:72px;margin:4px 0;}
.nav a{white-space:nowrap;}
@media (max-width:420px){.brand img{height:34px;}.brand img.sq{height:56px;}}
/* ciemny motyw: oryginalne logo na jasnej plakietce (bez przemalowywania) */
html[data-theme="dark"] .brand img,html[data-theme="dark"] .logo-band img{background:#F7F8F5;padding:4px 8px;border-radius:6px;}
.logo-band{display:none;}
.wariant-bar{
  background:#181C19;color:#F4F6F2;border-bottom:1px solid rgba(244,246,242,.18);
  font:600 15px/1.25 system-ui,-apple-system,sans-serif;
}
.wariant-bar-in{
  max-width:var(--wrap);margin:0 auto;padding:6px 16px;
  display:flex;align-items:center;justify-content:space-between;gap:8px;
}
@media (min-width:700px){.wariant-bar-in{padding:6px 32px;}}
.wariant-bar a{
  color:#F4F6F2;text-decoration:none;padding:8px 12px;border-radius:6px;
  background:#262C28;min-width:44px;min-height:44px;
  display:inline-flex;align-items:center;justify-content:center;text-align:center;
  transition:background-color .15s ease;
}
.wariant-bar a:hover{background:#343D37;}
.wariant-bar .wb-mid{flex:1;min-width:0;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;background:transparent;}
.wariant-bar .wb-mid:hover{background:#262C28;}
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
    src, lw, lh, shape = logo(i)
    s = re.sub(r'(<a class="brand"[^>]*>)\s*<svg.*?</svg>\s*<span class="brand-name">Trębasiewicz</span>',
               lambda m: m.group(1) + f'<img class="{shape}" src="{src}" alt="Trębasiewicz, wapno kredowe" width="{lw}" height="{lh}">', s, count=1, flags=re.S)
    s = s.replace('<main>', f'<div class="logo-band"><img src="{src}" alt="" width="{lw}" height="{lh}"></div>\n<main>', 1)
    s = s.replace('</head>', f'<style id="wariant">{BASE_CSS}{css}</style>\n</head>', 1)
    prev, nxt = (i - 2) % len(V) + 1, i % len(V) + 1
    bar = (f'<nav class="wariant-bar" aria-label="Wybór wariantu wyglądu"><div class="wariant-bar-in">'
           f'<a href="/warianty/{prev:02d}.html" aria-label="Poprzedni wariant">‹</a>'
           f'<a class="wb-mid" href="/warianty/">Wariant {i}/{len(V)}: {html.escape(name)}</a>'
           f'<a href="/warianty/{nxt:02d}.html" aria-label="Następny wariant">›</a>'
           f'</div></nav>\n')
    s = s.replace('<header class="top">', bar + '<header class="top">', 1)
    (OUT / f"{i:02d}.html").write_text(s)

for i, (name, desc, css) in enumerate(V, 1):
    build(i, name, desc, css)

items = "\n".join(f'<li><a href="/warianty/{i:02d}.html"><img src="{logo(i)[0]}" alt="" width="{logo(i)[1]}" height="{logo(i)[2]}"><b>{i}. {html.escape(n)}</b><span>{html.escape(d)}</span></a></li>'
                  for i, (n, d, c) in enumerate(V, 1))
(OUT / "index.html").write_text(f"""<!DOCTYPE html>
<html lang="pl"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<meta name="robots" content="noindex, nofollow"><title>Warianty strony — Trębasiewicz</title>
<style>
:root{{--bg:#F1F4EF;--card:#FFFFFF;--ink:#13261A;--ink2:#3B4F41;--accent:#1E6B37;--line:rgba(19,38,26,.16);--focus:#C77A00;}}
@media (prefers-color-scheme:dark){{:root{{--bg:#121513;--card:#1B201D;--ink:#F1F3EE;--ink2:#C2CAC4;--accent:#4CC27E;--line:rgba(241,243,238,.18);--focus:#F0A63A;}}}}
*,*::before,*::after{{box-sizing:border-box;}}
body{{margin:0;font:18px/1.55 system-ui,-apple-system,sans-serif;background:var(--bg);color:var(--ink);}}
main{{max-width:720px;margin:0 auto;padding:24px 16px 64px;}}
a img{{height:72px;width:auto;max-width:100%;object-fit:contain;object-position:left;margin-bottom:6px;}}
@media (prefers-color-scheme:dark){{a img{{background:#F7F8F5;padding:4px 8px;border-radius:6px;}}}}
img{{max-width:100%;height:auto;display:block;}}
h1{{font-size:clamp(26px,5vw,32px);line-height:1.2;margin:20px 0 8px;}}
p{{max-width:65ch;color:var(--ink2);margin:0 0 24px;}}
ol{{list-style:none;padding:0;margin:0;display:grid;gap:12px;}}
a{{display:grid;gap:4px;padding:16px 18px;background:var(--card);border-radius:8px;text-decoration:none;color:inherit;border:1px solid var(--line);transition:border-color .15s ease;}}
a:hover{{border-color:var(--ink);}}
a:focus-visible{{outline:3px solid var(--focus);outline-offset:3px;}}
a b{{font-size:19px;color:var(--accent);}}
span{{color:var(--ink2);font-size:16px;}}
</style></head>
<body><main>
<h1>Która wersja strony podoba się najbardziej?</h1>
<p>Każdy wariant ma inne logo i inny wygląd; treść jest wszędzie ta sama. Na samej górze każdej strony jest pasek ze strzałkami do przechodzenia między wariantami.</p>
<ol>{items}</ol>
</main></body></html>""")
print("ok", len(V))
