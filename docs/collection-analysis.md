# Collection analysis — the reference videos

Status: first pass. The videos are **other designers' work** (every one carries a visible mark), so
nothing from them goes into the shipped catalogue until Ahmed confirms what is his. This file
records what each video shows, what can be measured, and what is still an estimate.

Method: one frame per second with `ffmpeg` (122 frames over the four readable videos), then
full-resolution frames at the moments a piece fills the frame, cropped and read by eye. A number
here is either **counted** (I counted beads on a frame) or **estimated** (I judged it from the
piece's proportions), and it says which.

## Files

| File                 | Length | Readable | Visible mark         | Verdict                                                                                                                          |
| -------------------- | ------ | -------- | -------------------- | -------------------------------------------------------------------------------------------------------------------------------- |
| `video-3fb90819.mp4` | 21 s   | yes      | patternnouk.etsy.com | A screen recording of a competitor's product page. **Reference for presentation only** — not a product, no pattern made from it. |
| `video-b7a9e3d9.mp4` | 35 s   | yes      | «molalaker»          | A brick-stitch earring being worked, with the diagram on screen.                                                                 |
| `video-0635bd2d.mp4` | 39 s   | yes      | «Mehrumah3211»       | A worn collection: burgundy + gold.                                                                                              |
| `video-fb68d99a.mp4` | 27 s   | yes      | «@Maimonaa.2023»     | A worn collection: red + gold.                                                                                                   |
| `video-1c23716e.mp4` | —      | **no**   | —                    | Corrupt header: ffprobe and ffmpeg refuse it (`contradictionary STSC and STCO`). Needs a re-send.                                |

## Pieces

### 1. Leaf earring — `video-b7a9e3d9`

- **Type**: earring (a pair, one shown).
- **Stitch**: brick stitch. The diagram shows the middle column offset by half a bead against the
  two outer columns, which is the brick offset; peyote would line every column up in the same rows.
  Confidence: high (the diagram draws the offset explicitly).
- **Size**: 3 beads across × 6 rows, **counted** on the diagram: 10 cream beads (two columns of 5)
  and 6 green beads (one column of 6, the top one above the first cream pair). 16 large beads.
- **Spacers**: the diagram labels «1.5mm silver seed beads» — small beads between the large ones.
  They are structure, not pattern colour.
- **Bead size**: the large beads look pearl-like, roughly 4–6 mm; the spacers are 1.5 mm. Estimate,
  low confidence — no scale in frame.
- **Palette**: cream (10), sage green (6), silver spacers (not counted).
- **Name**: «حلق ورقة» (leaf earring).

### 2. Knot bracelet — `video-3fb90819`

Competitor listing, so recorded only as a format reference: a knot bracelet, **17 knots × 87 rows**,
3 DMC threads (3866, 347, 820), sold as a PDF chart, a phone PNG and a 3D GIF. Nothing from it is
copied into the catalogue.

### 3. Burgundy + gold collection — `video-0635bd2d`

Pieces seen (counted by eye across the frames, one piece each unless noted):

| Piece                         | Type     | Stitch (probability) | Notes                                                     |
| ----------------------------- | -------- | -------------------- | --------------------------------------------------------- |
| Oval drop earrings            | earring  | peyote, even count   | long oval medallion with a gold outline, hung from a hook |
| Choker with a centre oval     | necklace | peyote, even count   | a band with a larger oval motif at the centre             |
| Necklace with an oval pendant | necklace | peyote               | a chain of gold seed beads with an oval medallion         |
| Wide bracelet                 | bracelet | peyote, even count   | a band matching the choker, gold edging                   |

Colours: burgundy / oxblood, gold, and a light cream or pearl accent. Counts not yet made — the
pieces are worn at an angle in every frame, and the bead edges are soft at 720p. Sizes: **not yet
measured**; that needs a frame where one piece lies flat, which this video does not have.

### 4. Red + gold collection — `video-fb68d99a`

| Piece                                   | Type     | Stitch (probability)  | Notes                                                  |
| --------------------------------------- | -------- | --------------------- | ------------------------------------------------------ |
| Chevron earrings                        | earring  | brick stitch          | a triangular flap, gold edge, red field                |
| Choker                                  | necklace | peyote, even count    | narrow band, gold edge                                 |
| Long necklace with a triangular pendant | necklace | peyote                | fine gold chain, red triangle pendant                  |
| Fringe bracelet                         | bracelet | peyote + brick fringe | a wide band with a beaded fringe hanging from one edge |
| Ring                                    | ring     | peyote, even count    | a narrow band                                          |

Colours: bright red, gold, cream accent. Sizes: **not yet measured** (same reason).

## What is still missing

1. A frame per piece where it lies flat and fills the frame. The worn videos do not give one, so
   every row × column number for the two collections is still unmeasured. Asking Ahmed for one flat
   photo per piece is the shortest path to exact sizes.
2. Bead size: needs a reference object or the designer's own spec; a 720p video cannot settle it.
3. Ownership: all four readable videos carry another designer's mark. The catalogue should ship
   patterns Banan owns; these can guide type, stitch and proportions.

## Presentation notes worth keeping (from `video-3fb90819`)

The competitor sells one pattern as: a photo of the finished piece, a row-by-row strip that advances
one row at a time, a colour legend with DMC codes, a 3D turning preview, and a PDF + phone PNG pair.
That is the same set Banan now has, minus the turning preview — which is the 3D phase.
