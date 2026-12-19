#!/usr/bin/env python3
"""Convierte imagenes locales a WebP y AVIF si no existen ya (idempotente)."""
import os
from PIL import Image

ROOT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'assets', 'images')
ROOT = os.path.normpath(ROOT)

SOURCES = ('.jpg', '.jpeg', '.png', '.gif', '.webp')
TARGETS = (('webp', 'WEBP', 80), ('avif', 'AVIF', 70))

count = 0
for dp, _, files in os.walk(ROOT):
    for f in files:
        if not f.lower().endswith(SOURCES):
            continue
        src = os.path.join(dp, f)
        base = os.path.splitext(src)[0]
        for ext, fmt, quality in TARGETS:
            dst = base + '.' + ext
            if os.path.exists(dst):
                continue
            try:
                with Image.open(src) as im:
                    if im.mode in ('RGBA', 'LA') and fmt == 'WEBP':
                        im.save(dst, fmt, quality=quality, method=6)
                    elif im.mode in ('RGBA', 'LA'):
                        im.save(dst, fmt, quality=quality)
                    else:
                        im.convert('RGB').save(dst, fmt, quality=quality)
                count += 1
            except Exception as e:
                print('FAIL', src, fmt, e)
print('converted:', count)
