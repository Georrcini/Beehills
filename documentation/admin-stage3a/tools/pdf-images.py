"""Extract the embedded JPEG page images from an image-only PDF (standard library only).
usage: python -I pdf-images.py <pdf> <outdir> <prefix>"""
import os
import re
import sys

pdf, outdir, prefix = sys.argv[1], sys.argv[2], sys.argv[3]
data = open(pdf, "rb").read()
os.makedirs(outdir, exist_ok=True)
n = 0
for m in re.finditer(rb"<<((?:(?!>>).)*?/Subtype\s*/Image.*?)>>\s*stream\r?\n", data, re.S):
    d = m.group(1)
    start = m.end()
    end = data.find(b"endstream", start)
    w = re.search(rb"/Width\s+(\d+)", d).group(1).decode()
    h = re.search(rb"/Height\s+(\d+)", d).group(1).decode()
    path = os.path.join(outdir, f"{prefix}-page{n + 1}-{w}x{h}.jpg")
    open(path, "wb").write(data[start:end])
    print(path)
    n += 1
