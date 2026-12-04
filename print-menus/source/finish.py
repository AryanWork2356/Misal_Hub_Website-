"""Turns the browser's PDFs into the files to hand out.

For each menu:
  print-menus/Misal-Hub-<name>-Menu.pdf                       A4, cut to the finished size (view, share, office printer)
  print-menus/for-print-shop/Misal-Hub-<name>-Menu-bleed.pdf  216 x 303 mm with 3 mm bleed; TrimBox and BleedBox set
"""
from pathlib import Path

import pymupdf

HERE = Path(__file__).resolve().parent
OUT = HERE.parent
SHOP = OUT / "for-print-shop"
SHOP.mkdir(exist_ok=True)
BLEED = 3 * 72 / 25.4

for raw, name, title in [("regular", "Regular", "Misal Hub Menu"), ("jain", "Jain", "Misal Hub Jain Menu")]:
    for target, trim_only in [(OUT / f"Misal-Hub-{name}-Menu.pdf", True), (SHOP / f"Misal-Hub-{name}-Menu-bleed.pdf", False)]:
        doc = pymupdf.open(HERE / f"{raw}.raw.pdf")
        for page in doc:
            m = page.mediabox
            trim = pymupdf.Rect(m.x0 + BLEED, m.y0 + BLEED, m.x1 - BLEED, m.y1 - BLEED)
            doc.xref_set_key(page.xref, "BleedBox", f"[{m.x0} {m.y0} {m.x1} {m.y1}]")
            doc.xref_set_key(page.xref, "TrimBox", f"[{trim.x0} {trim.y0} {trim.x1} {trim.y1}]")
            if trim_only:
                doc.xref_set_key(page.xref, "CropBox", f"[{trim.x0} {trim.y0} {trim.x1} {trim.y1}]")
        doc.set_metadata({"title": title, "author": "Misal Hub", "creator": "Misal Hub menu builder"})
        doc.save(target, garbage=4, deflate=True)
        size = doc[0].rect
        print(f"{target.relative_to(OUT)}: {len(doc)} pages, {size.width * 25.4 / 72:.1f} x {size.height * 25.4 / 72:.1f} mm, {target.stat().st_size / 1e6:.1f} MB")
        doc.close()
