"""Build PDF anchor positions for the Stage 7 visual comparison.

usage: python pdf_anchors.py <pdf> <anchors.txt> <out.json>
anchors.txt: one anchor per line, "label | text [| n]" — text is a substring
of one PDF text line; n (default 1) picks the nth matching line from the top.
The browser side picks the nth match in document order the same way.
Output: [{label, text, pdf: {x, top, bottom, cy}}] — line bbox in PDF points
(1 pt = 1 CSS px at 1440 wide).
"""
import json
import sys

import pymupdf

pdf, anchors_path, out_path = sys.argv[1:4]
page = pymupdf.open(pdf)[0]
lines = []
for block in page.get_text("dict")["blocks"]:
    for line in block.get("lines", []):
        text = "".join(s["text"] for s in line["spans"])
        if text.strip():
            x0, y0, x1, y1 = line["bbox"]
            lines.append({"text": text, "x": x0, "top": y0, "bottom": y1})
lines.sort(key=lambda l: (round(l["top"]), l["x"]))

result = []
for raw in open(anchors_path, encoding="utf-8"):
    raw = raw.strip()
    if not raw or raw.startswith("#"):
        continue
    parts = [part.strip() for part in raw.split("|")]
    label, text = parts[0], parts[1]
    dom_text = None
    if " => " in text:  # "pdf text => dom text" when the build shows a placeholder instead
        text, dom_text = [t.strip() for t in text.split(" => ")]
    if text.startswith("@"):  # element box: "label | @css-selector | x0,y0,x1,y1"
        result.append({"label": label, "selector": text[1:], "box": [float(v) for v in parts[2].split(",")]})
        continue
    # "n" = nth match on both sides; "p,d" = pth PDF line, dth DOM match
    counts = parts[2].split(",") if len(parts) > 2 else ["1"]
    nth, dom_nth = int(counts[0]), int(counts[-1])
    matches = [line for line in lines if text in line["text"]]
    if len(matches) < nth:
        print("NOT FOUND:", label, "|", text)
        continue
    line = matches[nth - 1]
    result.append({
        "label": label,
        "text": dom_text or text,
        "nth": dom_nth,
        "pdf": {"x": round(line["x"], 1), "top": round(line["top"], 1), "bottom": round(line["bottom"], 1),
                "cy": round((line["top"] + line["bottom"]) / 2, 1)},
    })

json.dump(result, open(out_path, "w", encoding="utf-8"), ensure_ascii=False, indent=1)
print(f"{len(result)} anchors → {out_path}")
