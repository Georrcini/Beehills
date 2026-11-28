"""Side-by-side PDF (left) vs build (right) at 1440, plus a reduced overview sheet.
usage: python side-by-side.py <reference.png> <build.png> <out.png> <sheet.png>"""
import sys
from PIL import Image
ref_path, build_path, out_path, sheet_path = sys.argv[1:5]
ref, build = Image.open(ref_path).convert("RGB"), Image.open(build_path).convert("RGB")
h = max(ref.height, build.height)
canvas = Image.new("RGB", (2900, h), "white")
canvas.paste(ref, (0, 0)); canvas.paste(build, (1460, 0))
canvas.save(out_path)
# overview: cut into 1800px bands and lay them side by side at 1/3 scale
bands = []
for y in range(0, h, 1800):
    bands.append(canvas.crop((0, y, 2900, min(h, y + 1800))).resize((967, round((min(h, y + 1800) - y) / 3))))
sheet = Image.new("RGB", (sum(b.width + 10 for b in bands), max(b.height for b in bands)), "white")
x = 0
for b in bands:
    sheet.paste(b, (x, 0)); x += b.width + 10
sheet.save(sheet_path)
