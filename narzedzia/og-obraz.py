"""Obraz do udostępnień (og:image, 1200x630): kadr zdjęcia pola z hero i biały pasek z logo.
Uruchom z katalogu repo: python3 narzedzia/og-obraz.py  → media/og.jpg"""
from PIL import Image

W, H, PASEK = 1200, 630, 150
pole = Image.open('media/pole-zniwa.webp').convert('RGB')
skala = W / pole.width
pole = pole.resize((W, round(pole.height * skala)), Image.LANCZOS)
gora = (pole.height - (H - PASEK)) // 2
obraz = Image.new('RGB', (W, H), 'white')
obraz.paste(pole.crop((0, gora, W, gora + H - PASEK)), (0, 0))
logo = Image.open('media/logo/logo.webp').convert('RGBA')
lw = 760
logo = logo.resize((lw, round(logo.height * lw / logo.width)), Image.LANCZOS)
obraz.paste(logo, ((W - lw) // 2, H - PASEK + (PASEK - logo.height) // 2), logo)
obraz.save('media/og.jpg', quality=85, optimize=True, progressive=True)
print('media/og.jpg', obraz.size)
