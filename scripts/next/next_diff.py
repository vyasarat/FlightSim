#!/usr/bin/env python3
"""The new engine's picture arithmetic (scripts/next/next_renders.js): how far apart are two sides' pictures of the same view?

  python3 scripts/next/next_diff.py DIR [a=old] [b=eng] [--sheet]

For every <view>-<a>.png with a <view>-<b>.png beside it: the mean absolute difference per channel (0..255), the
share of pixels more than 24 apart, and each side's mean colour and luminance. --sheet also writes
<view>-<a>-<b>-sheet.png (a | b side by side, half size) for looking at.
"""
import os, sys
from PIL import Image, ImageChops, ImageStat

def main():
    args = [a for a in sys.argv[1:] if not a.startswith("--")]
    d = args[0]; a = args[1] if len(args) > 1 else "old"; b = args[2] if len(args) > 2 else "eng"
    for f in sorted(os.listdir(d)):
        if not f.endswith("-%s.png" % a):
            continue
        view = f[: -len("-%s.png" % a)]
        fb = os.path.join(d, "%s-%s.png" % (view, b))
        if not os.path.exists(fb):
            continue
        A = Image.open(os.path.join(d, f)).convert("RGB"); B = Image.open(fb).convert("RGB")
        if A.size != B.size:
            print(view, "sizes differ", A.size, B.size); continue
        diff = ImageChops.difference(A, B)
        mean = sum(ImageStat.Stat(diff).mean) / 3
        far = sum(1 for p in diff.convert("L").getdata() if p > 24) / float(A.size[0] * A.size[1])
        ma = ImageStat.Stat(A).mean; mb = ImageStat.Stat(B).mean
        lum = lambda m: 0.2126 * m[0] + 0.7152 * m[1] + 0.0722 * m[2]
        print("%-8s %s vs %s: mean |diff| %.2f/255, %.1f%% of pixels over 24; mean colour %s (lum %.0f) vs %s (lum %.0f)" % (
            view, a, b, mean, far * 100, [round(x) for x in ma], lum(ma), [round(x) for x in mb], lum(mb)))
        if "--sheet" in sys.argv:
            w, h = A.size
            S = Image.new("RGB", (w, h // 2))
            S.paste(A.resize((w // 2, h // 2), Image.LANCZOS), (0, 0)); S.paste(B.resize((w // 2, h // 2), Image.LANCZOS), (w // 2, 0))
            S.save(os.path.join(d, "%s-%s-%s-sheet.png" % (view, a, b)))

if __name__ == "__main__":
    main()
