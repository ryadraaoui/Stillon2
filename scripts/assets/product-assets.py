"""Builds the site's product images from the founder's approved renders (stillonnn/brand/references/product).
Nothing is drawn or invented: images are cropped, background-removed (grey studio sweep) and resized only.
Usage: python3 scripts/assets/product-assets.py <path-to-stillonnn/brand/references/product>
"""
import sys
from PIL import Image, ImageDraw, ImageFilter, ImageEnhance
import numpy as np
from collections import deque

SRC = sys.argv[1].rstrip("/")
OUT = "src/assets/product"
sheet = Image.open(f"{SRC}/product-contact-sheet-all-angles.webp").convert("RGB")


def up(im, f):
    im = im.resize((round(im.width * f), round(im.height * f)), Image.LANCZOS)
    return im.filter(ImageFilter.UnsharpMask(radius=1.4, percent=60, threshold=2))


def cutout(im, sat_max=26, light_max=196):
    """Removes the neutral grey sweep connected to the image border (and its soft shadow)."""
    a = np.asarray(im.convert("RGB")).astype(int)
    mx, mn = a.max(2), a.min(2)
    cand = ((mx - mn) < sat_max) & (mx < light_max)
    h, w = cand.shape
    bg = np.zeros_like(cand)
    q = deque((y, x) for y in range(h) for x in (0, w - 1) if cand[y, x])
    q.extend((y, x) for x in range(w) for y in (0, h - 1) if cand[y, x])
    for y, x in q:
        bg[y, x] = True
    while q:
        y, x = q.popleft()
        for ny, nx in ((y + 1, x), (y - 1, x), (y, x + 1), (y, x - 1)):
            if 0 <= ny < h and 0 <= nx < w and cand[ny, nx] and not bg[ny, nx]:
                bg[ny, nx] = True
                q.append((ny, nx))
    alpha = Image.fromarray(np.where(bg, 0, 255).astype("uint8"), "L").filter(ImageFilter.MinFilter(3)).filter(ImageFilter.GaussianBlur(0.8))
    out = im.convert("RGBA")
    out.putalpha(alpha)
    return out.crop(alpha.point(lambda v: 255 if v > 8 else 0).getbbox())


def save(im, name, q=90):
    im.save(f"{OUT}/{name}.webp", quality=q, method=6)
    print(name, im.size)


# the drawer: flat front view, so these are straight rectangle crops (no background to remove)
save(up(sheet.crop((160, 370, 415, 675)), 2.4), "drawer-sleeve")
save(up(sheet.crop((415, 375, 601, 671)), 2.4), "drawer-tray")
# packshots
save(cutout(Image.open(f"{SRC}/box-front-3q.webp")), "box-3q")
save(cutout(up(sheet.crop((785, 352, 1340, 698)), 2.0)), "box-open-3q")
save(cutout(Image.open(f"{SRC}/sachet-front.webp")), "sachet")
save(Image.open(f"{SRC}/box-back-supplement-facts.webp").convert("RGB"), "box-back", 88)
