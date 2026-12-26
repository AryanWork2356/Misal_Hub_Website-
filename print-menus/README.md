# Misal Hub printed menus

| File | What it is |
| --- | --- |
| `Misal-Hub-Regular-Menu.pdf` | Regular menu, 8 pages, A4. View, share, office printer. |
| `Misal-Hub-Jain-Menu.pdf` | Jain menu, 4 pages, A4. |
| `for-print-shop/Misal-Hub-Regular-Menu-bleed.pdf` | Same menu for the press: 216 × 303 mm, 3 mm bleed. |
| `for-print-shop/Misal-Hub-Jain-Menu-bleed.pdf` | Same, Jain. |

## Notes for the printer

- Finished size A4 portrait (210 × 297 mm). Bleed 3 mm on every side; TrimBox and BleedBox are set.
- Text is at least 12 mm inside the cut line. Fonts are embedded.
- Booklet: Regular is 8 pages (two A3 sheets, folded and stapled), Jain is 4 pages (one A3 sheet, folded).
- Colour is sRGB. Please convert to your press CMYK profile and show a printed proof first: the dark browns and the gold are the colours to check.
- Suggested stock: 250–300 gsm art card with matt lamination.

## Changing a dish or a price

1. Edit `source/menu-data.mjs` (the regular and Jain lists are separate on purpose).
2. `node source/build.mjs` (needs `puppeteer-core`, Python with PyMuPDF, and Microsoft Edge).
3. `python source/check.py "<regular source.pdf>" "<jain source.pdf>"` compares the result with the owner's source PDFs.

These files are not published by the website. The back page has two QR codes: `assets/qr-offer.png` opens `https://www.misalhub.com/offer?src=card` (online order, 10% off the first one) and `assets/qr-review.png` opens the Google review box for Misal Hub.

Regular prices follow the owner's handwritten Non-A/C list (December 2026); `check.py` still compares against the older source PDFs, so it reports the new prices as differences.

## Photos

- The regular front page uses the large misal bowl illustration (hero.jpg, AI-generated), as in the first design. The misal pav, usal, thali and vada pav pictures and both moong dal bhajiya pictures are Misal Hub's own photos (December 2026), sent over WhatsApp at 1200 x 1600. For the sharpest print, replace them with the camera originals (send as a document, not as a photo).
- The Jain cover and the Jain misal, usal, sabudana khichdi and poha pictures are AI-generated illustrations: the shop's own misal photos show the onion bowl, so they are not used on the Jain menu.
- Sabudana vada and Chulha Misal come from Misal Hub's older artwork.
- Puri bhaji (Ask27, CC BY-SA 4.0) and the grilled sandwich (Quickspicerecipes, CC BY-SA 4.0) are from Wikimedia Commons. The credit line on the back page must stay while they are used.

Fonts: Playfair Display, Poppins and Yatra One, SIL Open Font License (see `source/fonts/`).

## Visiting-card price card

`source/card-mini.mjs` builds the 90 x 54 mm card (2 Misal Pav: Zomato against direct). The prices are constants at the top of that file: check them before every print run.

`source/card-v2.mjs` builds the upright 54 x 90 mm poster-style card (the newer design), with the same price constants at the top. Its fonts are Anton and Baloo 2 (SIL Open Font License).

`source/card-designs.mjs` builds three alternative bag cards to choose from (Black and Gold, Two Bills, Bright Pop) into `card-designs/`. Prices are constants at the top; one app price is printed for Zomato, Swiggy and Toing, so check all three before printing.

## Four alternative menu designs

`menu-designs/` holds four complete menus to choose from (regular 8 pages, Jain 4 pages, plus print-shop files): 1 Warli (brown), 2 Kraft Paper (brown), 3 Chalkboard, 4 Bold Magazine. `menu-designs/Choose-a-menu.pdf` shows the front and the Misal Pav page of each. All four read the dishes and prices from `source/menu-data.mjs`.

To rebuild: `node source/menu-designs/build.mjs` (needs `puppeteer-core` and Microsoft Edge), then `python source/menu-designs/finish.py` (needs PyMuPDF). The finished PDFs are large, so git keeps only the sources and `Choose-a-menu.pdf`.

## Counter review stand

`source/review-stand.mjs` builds the A5 counter stand asking customers to review on Google, into `review-stand/`. It offers no reward for reviews, because Google does not allow that.
