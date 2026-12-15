#!/usr/bin/env python3
"""Jasna wersja logo nr 1 na ciemny motyw: ten sam kształt, litery i pole w kolorze kremowym,
listki i kulka bez zmian. Uruchom z katalogu repo: python3 narzedzia/logo-ciemne.py"""
from PIL import Image
import numpy as np
src = Image.open('media/logo/w01.webp').convert('RGBA')
bialy = Image.new('RGBA', src.size, (255, 255, 255, 255)); bialy.alpha_composite(src)
c = np.asarray(bialy).astype(float)[..., :3]; a = np.asarray(src).astype(float)
lum = c @ [.2126, .7152, .0722]
H, W = lum.shape; Y, X = np.mgrid[0:H, 0:W]
KREM = np.array([241, 247, 241.])
out = np.zeros((H, W, 4)); out[..., :3] = KREM
out[..., 3] = np.clip((225 - lum) / (225 - 70), 0, 1) * 255        # litery i linie pola: krycie z ciemności kreski
R = np.hypot(X - 135, Y - 138); KULKA = 33
gora = (X < 300) & (Y < 104)
out[gora] = a[gora]
m = np.clip(KULKA - R + .5, 0, 1)[..., None]                       # kulka jako pełny krążek
m[gora] = 0
out[..., :3] = out[..., :3] * (1 - m) + c * m
out[..., 3] = np.maximum(out[..., 3] * (1 - m[..., 0]), m[..., 0] * 255)
d = Image.fromarray(out.round().astype('uint8'), 'RGBA')
d.resize((884, 120), Image.LANCZOS).save('media/logo/logo-ciemne.webp', quality=92, method=6)
