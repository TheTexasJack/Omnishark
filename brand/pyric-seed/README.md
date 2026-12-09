# Pyric Seed Software

**Brand guide v1.1** · December 8, 2026

Pyric Seed Software makes computer games and software tools: board-game-inspired games, table displays like OMNISCREEN and OMNISLATE, and small utilities.  This guide is the logo bible.  It covers which marks exist, how they are built, the colors and type behind them, and how to use them.

The name joins fire and growth.  **Pyric** means "of fire."  **Seed** carries three meanings at once: fire-born seeds (lodgepole and jack pine cones stay sealed until fire opens them), the random seed that generates a game world, and the spark that starts something new.

## How to read this guide

Every rule in this guide is decided.  The v1.0 drafts (choosing a mark, clear space, minimum sizes, the night ground, print, grounds, and do and don't) were approved on December 8, 2026.

## The two marks

Pyric Seed has two marks.  Each one stands alone.

### The mark: the flaming book, logo v1.1 (decided)

An open book framed in flame, a blade down its spine, and a slit-pupil eye at its center.  The book's four panels carry the maker's mark: **P** top left, **S** top right, **S** bottom left, **@** bottom right.  The flames frame the book and the pages stay whole, so it reads as an arcane sigil.

- Ink: one color, Pyric Red `#FC2F2B` (`pyric-red`).
- Files: `assets/Logos/`.

### The wordmark: Sunset Stripes, v1.0 (decided)

PYRIC SEED in red geometric capitals, wrapped in two outline stripes (burnt orange inside, harvest gold outside), with SOFTWARE letter-spaced beneath.  The lettering comes from the 1970s.

- Light grounds: SOFTWARE in Walnut (`walnut`).
- Dark grounds: SOFTWARE in Harvest Gold (`harvest-gold`).
- Files: `assets/Wordmarks/`.

### One or the other, never together (decided)

The mark and the wordmark never share a layout.  No lockups, no side-by-side placement, no mark stacked over the words.  Each piece of work picks one.

Choosing one:

- Square or tight spaces (avatars, app icons, server icons, splash screens, stickers): the mark.
- Wide spaces (banners, title cards, headers, store page art, footers): the wordmark.

## Mark specifications

| Spec | Value |
| --- | --- |
| Artboard | 895 × 1170 units (the SVG viewBox) |
| Drawn area | 872.5 × 1151.5 units, centered inside the artboard |
| Proportion | width = 0.765 × height (`mark-aspect`) |
| PSS@ letters | cap height 79 units, 6.8% of the artboard height (`mark-letter-height`) |
| Letter placement | each letter sits in open space at least 6 units clear of the art; P and S share one top line, S and @ share another |
| Circle center | the smallest circle around the art centers at (448.8, 583.0), radius 575.5 units; center round crops on this point |
| Ink | `pyric-red` only |

**Clear space**: keep empty space of at least 1/10 of the mark's height on every side (`mark-clear-space`).  The 1024 px PNG already includes it.

**Minimum size**:

- Screen: 48 px tall.  The PSS@ letters read clearly from about 256 px tall and up.  Smaller than that they become texture, which is accepted.
- Print: 0.75 in (19 mm) tall.

## Wordmark specifications

All measures use **C**, the cap height of PYRIC SEED.

| Spec | Value |
| --- | --- |
| Letters | TeX Gyre Adventor Bold, all caps, tracking +40/1000 em, the PY pair kerned in by 50/1000 em |
| Letter color | `pyric-red` |
| Band 1, gap | 0 to 0.083C out from the letter edge, transparent |
| Band 2, orange stripe | 0.083C to 0.135C, `burnt-orange` |
| Band 3, gap | 0.135C to 0.177C, transparent |
| Band 4, gold stripe | 0.177C to 0.229C, `harvest-gold` |
| Stripe corners | round joins |
| SOFTWARE | TeX Gyre Adventor Regular, cap height 0.31C, spaced to the full width of PYRIC SEED with a 0.052C inset each side, cap top 0.31C below the gold stripe |
| Artwork proportion | 3.8 : 1, width to height (`wordmark-aspect`); height = 2.1C |

The gaps between the stripes are transparent, so the wordmark sits cleanly on any solid ground.

**Clear space**: at least C/2 on every side, measured from the gold stripe (`wordmark-clear-space`).

**Minimum size**: 320 px wide on screen, 2 in (51 mm) wide in print.  Smaller than that, the stripes start to merge.

## Color

| Token | Hex | RGB | Role |
| --- | --- | --- | --- |
| `pyric-red` | `#FC2F2B` | 252 47 43 | The mark; the wordmark letters |
| `burnt-orange` | `#E8731E` | 232 115 30 | Wordmark inner stripe |
| `harvest-gold` | `#F2B33D` | 242 179 61 | Wordmark outer stripe; SOFTWARE on dark grounds |
| `walnut` | `#4A2C1A` | 74 44 26 | SOFTWARE on light grounds; text on light grounds |
| `cream` | `#F6EBD3` | 246 235 211 | Light panels; text on dark grounds |
| `paper` | `#FBF6EA` | 251 246 234 | Light page ground |
| `night` | `#1D1410` | 29 20 16 | Dark page ground |

Pyric Red was sampled from the original logo art.  Orange, gold, walnut and cream are the 1970s palette chosen with the Sunset Stripes wordmark.

Contrast:

- `walnut` on `paper`: 11.7 : 1, safe for any text.
- `pyric-red` on `paper`: 3.5 : 1.  Good for the mark and display type at 24 px and up; too low for small body text.
- `pyric-red` on `night`: 4.8 : 1.
- `harvest-gold` on `paper`: 1.7 : 1, decoration only on light grounds.  On `night` it reaches 9.7 : 1.

**Print**: give the printer the hex values and ask for a matched proof.  CMYK conversions vary by press and paper.

## Typography

- **TeX Gyre Adventor** is the brand face, the open-source cousin of ITC Avant Garde Gothic, the geometric sans of 1970s design.  Bold for headlines and display, Regular for body and supporting lines.  The GUST Font License allows use, embedding, and shipping inside games and tools.  Files: `fonts/`, with the license texts beside them (`GUST-FONT-LICENSE.txt` and `lppl.txt`, LPPL 1.3c).  Ship the fonts unmodified and keep both license files with them.
- The wordmark and the PSS@ letters are artwork.  Use the supplied files; rebuilding them with live type changes the spacing and the stripes.
- The PSS@ letters are hand-drawn tribal shapes matched to the flames.  They exist only in the mark files.

Type styles (display, heading, subhead, body, caption) live in the tokens.

## Grounds

- Light grounds (`paper`, `cream`, white): the mark in red, the light wordmark.
- Dark grounds (`night`, near-black): the mark in red, the dark wordmark.
- Avoid mid-tone grounds, red or orange grounds, and busy photos.  When a photo has to sit behind a mark, put the mark on a solid panel of `paper` or `night`.

## Do and don't

Do:

- Use the supplied files at their own proportions.
- Keep the clear space.
- Pick the mark for square spaces and the wordmark for wide ones.

Don't:

- Put the mark and the wordmark in the same layout.
- Stretch, squash, rotate, or skew either one.
- Recolor parts of the mark or the wordmark stripes.
- Add shadows, glows, bevels, or outlines.
- Move, retype, or remove the PSS@ letters.
- Change the stripe count or order (red letters, then orange, then gold).
- Set the wordmark in another typeface.

## Files

Logos (`assets/Logos/`):

- `pyric-seed-logo-pss-v1.1.svg`: the master, scales to any size.
- `pyric-seed-logo-pss-v1.1.png`: 1836 × 2400, transparent.
- `pyric-seed-logo-pss-v1.1-1024.png`: 818 × 1024 with clear space, transparent.
- `pyric-seed-logo-pss-v1.1-discord-1024.png`: 1024 × 1024 square, centered for circle crops like Discord icons.

Wordmarks (`assets/Wordmarks/`):

- `pyric-seed-wordmark-v1.0.svg`, `.png` (2400 wide), `-1024.png` (with clear space): light grounds.
- `pyric-seed-wordmark-dark-v1.0.svg`, `.png` (2400 wide), `-1024.png` (with clear space): dark grounds.

Every file carries its version in its name, and every change bumps it.

## Version history

| Version | Date | Change |
| --- | --- | --- |
| v1.0 | December 8, 2026 | First guide: logo v1.1, Sunset Stripes wordmark v1.0, colors, type, usage rules |
| v1.1 | December 8, 2026 | All v1.0 drafts approved: choosing a mark, clear space, minimum sizes, night ground, print, grounds, do and don't |
