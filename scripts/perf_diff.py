#!/usr/bin/env python3
"""Two PNGs of the same frame: the mean |difference| per channel (of 255), how many pixels differ by more than 2,
the box they are in -- and, with a third argument, a picture of the two crops side by side with the differing pixels
marked red beside them (scaled up). For evidence/perf/ (v263): python3 scripts/perf_diff.py a.png b.png [out.png]"""
import sys
from PIL import Image, ImageChops

a = Image.open(sys.argv[1]).convert("RGB")
b = Image.open(sys.argv[2]).convert("RGB")
if a.size != b.size:
    print("sizes differ", a.size, b.size)
    sys.exit(1)
d = ImageChops.difference(a, b)
px = d.load()
w, h = a.size
tot = 0
big = 0
box = None
for y in range(h):
    for x in range(w):
        r, g, bl = px[x, y]
        tot += r + g + bl
        if max(r, g, bl) > 2:
            big += 1
            box = (x, y, x, y) if box is None else (min(box[0], x), min(box[1], y), max(box[2], x), max(box[3], y))
print("mean |diff| %.4f/255, %d px (%.4f%%) differ by more than 2, box %s" % (tot / (w * h * 3.0), big, 100.0 * big / (w * h), box))
if len(sys.argv) > 3 and box:
    m = 12
    c = (max(0, box[0] - m), max(0, box[1] - m), min(w, box[2] + m), min(h, box[3] + m))
    ca, cb = a.crop(c), b.crop(c)
    mask = ca.copy()
    mp = mask.load()
    dp = d.crop(c).load()
    for y in range(mask.size[1]):
        for x in range(mask.size[0]):
            if max(dp[x, y]) > 2:
                mp[x, y] = (255, 0, 0)
    k = max(1, min(6, 1000 // max(1, ca.size[0])))
    out = Image.new("RGB", (ca.size[0] * k, ca.size[1] * k * 3 + 8))
    for i, im in enumerate((ca, cb, mask)):
        out.paste(im.resize((im.size[0] * k, im.size[1] * k), Image.NEAREST), (0, i * (ca.size[1] * k + 4)))
    out.save(sys.argv[3])
