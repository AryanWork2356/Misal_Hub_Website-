"""Turns the browser's PDFs of the four designs into the files to hand out, in print-menus/menu-designs/:

  <design>/Misal-Hub-<kind>-Menu.pdf                   A4, cut to the finished size (view, share, office printer)
  <design>/for-print-shop/Misal-Hub-<kind>-bleed.pdf   216 x 303 mm with 3 mm bleed; TrimBox and BleedBox set
  Choose-a-menu.pdf                                    cover and Misal page of each design side by side
"""
from pathlib import Path

import pymupdf

SOURCE = Path(__file__).resolve().parent.parent
OUT = SOURCE.parent / "menu-designs"
BLEED = 3 * 72 / 25.4
TITLES = {
    "1-Warli-Brown": "Menu 1: Warli art (brown)",
    "2-Kraft-Brown": "Menu 2: Kraft paper scrapbook (brown)",
    "3-Chalkboard": "Menu 3: Chalkboard",
    "4-Bold-Magazine": "Menu 4: Bold food magazine",
}

for key in TITLES:
    for kind in ("Regular", "Jain"):
        raw = SOURCE / f"design-{key}-{kind}.raw.pdf"
        if not raw.exists():
            continue
        folder = OUT / key
        (folder / "for-print-shop").mkdir(parents=True, exist_ok=True)
        for target, trim_only in [(folder / f"Misal-Hub-{kind}-Menu.pdf", True), (folder / "for-print-shop" / f"Misal-Hub-{kind}-Menu-bleed.pdf", False)]:
            doc = pymupdf.open(raw)
            for page in doc:
                m = page.mediabox
                trim = pymupdf.Rect(m.x0 + BLEED, m.y0 + BLEED, m.x1 - BLEED, m.y1 - BLEED)
                doc.xref_set_key(page.xref, "BleedBox", f"[{m.x0} {m.y0} {m.x1} {m.y1}]")
                doc.xref_set_key(page.xref, "TrimBox", f"[{trim.x0} {trim.y0} {trim.x1} {trim.y1}]")
                if trim_only:
                    doc.xref_set_key(page.xref, "CropBox", f"[{trim.x0} {trim.y0} {trim.x1} {trim.y1}]")
            doc.set_metadata({"title": f"{TITLES[key]} - {kind}", "author": "Misal Hub"})
            doc.save(target, garbage=4, deflate=True)
            print(f"{target.relative_to(OUT)}: {len(doc)} pages, {target.stat().st_size / 1e6:.1f} MB")
            doc.close()
        raw.unlink()

# one look at all four: an A4 landscape page per design with its cover and its Misal page
choose = pymupdf.open()
for key, title in TITLES.items():
    path = OUT / key / "Misal-Hub-Regular-Menu.pdf"
    if not path.exists():
        continue
    menu = pymupdf.open(path)
    page = choose.new_page(width=842, height=595)
    page.draw_rect(page.rect, color=None, fill=(0.91, 0.9, 0.88))
    page.insert_textbox(pymupdf.Rect(0, 12, 842, 42), title, fontsize=17, fontname="hebo", align=1)
    for n, x in enumerate((48, 434)):
        page.show_pdf_page(pymupdf.Rect(x, 48, x + 360, 48 + 509), menu, n)
    menu.close()
choose.save(OUT / "Choose-a-menu.pdf", garbage=4, deflate=True)
print("Choose-a-menu.pdf:", len(choose), "pages")
