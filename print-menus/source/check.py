"""Cross-checks the printed menus against the owner's source PDFs. Run after every rebuild.

  python check.py "<regular source.pdf>" "<jain source.pdf>"

1. every "Name - Rs price" line in the source is in menu-data.mjs with the same price, and nothing extra;
2. thali / combo / Chulha contents match the source;
3. in the finished PDF each dish stands next to its own price, and the PDF holds no other price.
Exit code 1 if anything differs.
"""
import json
import re
import subprocess
import sys
from collections import Counter
from pathlib import Path

import pymupdf

sys.stdout.reconfigure(encoding="utf-8")
HERE = Path(__file__).resolve().parent
data = json.loads(subprocess.check_output(
    ["node", "-e", "import(process.argv[1]).then(m=>process.stdout.write(JSON.stringify({regular:m.REGULAR,jain:m.JAIN})))",
     (HERE / "menu-data.mjs").as_uri()], encoding="utf-8"))
key = lambda s: re.sub(r"[^a-z0-9&]", "", s.lower())


def source_lines(path):
    """visual lines of every page, left to right"""
    for page in pymupdf.open(path):
        words = sorted(page.get_text("words"), key=lambda w: (w[1] + w[3]) / 2)
        line, y = [], None
        for w in words:
            cy = (w[1] + w[3]) / 2
            if y is not None and abs(cy - y) >= 6:
                yield " ".join(x[4] for x in sorted(line, key=lambda w: w[0]))
                line, y = [], None
            line.append(w)
            y = cy if y is None else y
        if line:
            yield " ".join(x[4] for x in sorted(line, key=lambda w: w[0]))


def listed(menu):
    """(name, price) for every dish in menu-data; Chulha Misal is checked on its own"""
    for section, rows in menu.items():
        if section not in ("chulha", "note"):
            for r in rows:
                yield r[0], r[1]


def pdf_rows(path):
    for number, page in enumerate(pymupdf.open(path), 1):
        spans = [(s["bbox"], s["text"].strip()) for b in page.get_text("dict")["blocks"] for l in b.get("lines", []) for s in l["spans"] if s["text"].strip()]
        yield number, spans


problems = []
for label, src, out in [("regular", sys.argv[1], HERE.parent / "Misal-Hub-Regular-Menu.pdf"),
                        ("jain", sys.argv[2], HERE.parent / "Misal-Hub-Jain-Menu.pdf")]:
    menu = data[label]
    lines = list(source_lines(src))
    text = key(" ".join(lines))
    in_source = Counter()
    for l in lines:
        m = re.match(r"^(.+?)\s*[–-]\s*₹\s*(\d+|\*+)\s*(?:/-)?$", l.strip())
        if m and "chulha" not in l.lower() and len(key(m[1])) > 2:
            in_source[(key(m[1]), None if "*" in m[2] else int(m[2]))] += 1
    in_data = Counter((key(n), p) for n, p in listed(menu))
    for pair in (in_source - in_data):
        problems.append(f"{label}: in the source PDF but not in the new menu: {pair}")
    for pair in (in_data - in_source):
        problems.append(f"{label}: in the new menu but not in the source PDF: {pair}")

    for section in ("thali", "combo"):
        for row in menu.get(section, []):
            if key(row[2]) not in text:
                problems.append(f"{label}: contents of {row[0]} differ from the source")
    if "chulha" in menu:
        for item in menu["chulha"]["includes"]:
            if key(item) not in text:
                problems.append(f"{label}: Chulha Misal item not in source: {item}")

    expected = Counter(p for _, p in listed(menu) if p is not None)
    if "chulha" in menu:
        expected[menu["chulha"]["price"]] += 1
    printed, pages = Counter(), list(pdf_rows(out))
    for _, spans in pages:
        for _, t in spans:
            for p in re.findall(r"₹\s*(\d+)", t):
                printed[int(p)] += 1
    if printed != expected:
        problems.append(f"{label}: prices in the PDF differ. missing={dict(expected - printed)} extra={dict(printed - expected)}")

    for section, rows in menu.items():
        if section in ("chulha", "note"):
            continue
        for row in rows:
            name, price = row[0], row[1]
            want = "Seasonal Price" if price is None else f"₹{price}"
            ok = False
            for _, spans in pages:
                for box, t in spans:
                    if not (key(name) == key(t) or (len(t) > 8 and key(name).startswith(key(t)))):
                        continue
                    if section in ("thali", "combo"):   # price sits under the name
                        below = sorted((b[1], x) for b, x in spans if x.startswith("₹") and b[1] >= box[1] and abs((b[0] + b[2]) / 2 - (box[0] + box[2]) / 2) < 200)
                        ok = ok or bool(below) and below[0][1] == want
                    else:                               # price sits on the same line, first one to the right
                        right = sorted((b[0], x) for b, x in spans if (x.startswith("₹") or x == "Seasonal Price") and b[0] >= box[2] and b[1] < box[3] and b[3] > box[1])
                        ok = ok or bool(right) and right[0][1] == want
            if not ok:
                problems.append(f"{label}: could not confirm '{name}' next to {want} in the PDF")

    fonts = {f[3]: f[1] for page in pymupdf.open(out) for f in page.get_fonts()}
    loose = [n for n, ext in fonts.items() if ext == "n/a"]
    if loose:
        problems.append(f"{label}: fonts not embedded: {loose}")
    print(f"{label}: {sum(in_data.values())} dishes{' + Chulha Misal' if 'chulha' in menu else ''}; {len(fonts)} embedded fonts: {', '.join(sorted({n.split('+')[-1] for n in fonts}))}")

print("\n".join(problems) if problems else "OK: both menus match their own source PDF, and every price sits with its dish.")
sys.exit(1 if problems else 0)
