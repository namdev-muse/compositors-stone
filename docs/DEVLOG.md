# Devlog — The Compositor's Stone

## v0.3.0 — M3: twelve jobs (2026-12-27)

The board is full: twelve job sheets, and the menu grids them
four across without scroll. **VII The Ballad Sheet** (36, 18 ±3,
par 7) opens the deep half from an old case crowded with spur
and open faces. **VIII The Trade Card** (35, 17 ±3, par 7) is
nearly all spur faces — a spur may only follow a flat or a
round. **IX The Auction Bill** (37, 18 ±3, par 7) is lifted by
wide sorts, one sitting crooked in the case. **X The Night
Edition** (38, 19 ±2, par 8), **XI The Funeral Card** (40,
18 ±2, par 8) and **XII The Masterwork** (42, 20 ±2, par 9)
close the book at tolerance 2, the lamplight deepening job by
job.

The three deeper rules stay sealed in the shop, but the jobs
are now designed for them and the tests prove it: every par
line VII–XII holds under the rules that unseal on it at M4.
VII's clean line proofs fault 0 before wear accrues; VIII's
proofs at fault 2 after the ink target drifts +2 across seven
settings, fault 0 re-inked; IX's at fault 2 after pied type
swaps AUCTION/COTTAGE and damages ESTATE; X at fault 1 (0
re-inked), XI and XII at fault 2 (1 re-inked) with all three
binding. Solver numbers on the new jobs: best fault 0 at par,
holding lines 1,984 / 1,632 / 1,432 / 1,584 / 1,656 / 3,024,
one-strategy bots fail all twelve, seeded random clears
0.04% / 0.04% / 0.03% / 0.01% / 0.01% / 0.00%.

Baseline visual scorecard taken on active-play captures this
milestone; the M5 pass owns the gaps (menu board still covers
much of the shop, sort glyphs in the stick read dark at
distance, portrait shop small).

Next: M4 unseals worn sorts VII, ink drying VIII and pied type
IX, combined X–XII.

## v0.2.0 — M2: six jobs (2026-12-27)

The board fills to six job sheets, sawtooth-paced. **IV The
Handbill** rests after the Colophon: measure 30, ink 18 ±4, par
6 — one clash can be carried if the ink lands near exact, and
width is bought with the wide light sorts while the two
heavy-ink wide decoys proof too dark together. **V The Almanac**
spikes: measure 34, ink 16 ±2, par 7 — tolerance 2 means no
clash can be carried at all, and the case sits almost in reading
order. Set straight down the tray and the measure fills and the
proof faults at 3, one sort too heavy (WEATHER where CLEAR
belongs); the mend is one lift, one set, and a re-proof — the
exact habit worn sorts will tax from VII. **VI The Gazette**
climaxes the sealed jobs: measure 38, ink 19 ±2, par 8, five
decoys inking 6–8 that are poison in pairs (two heavies plus the
six lightest sorts already proof past tolerance), so at most one
heavy sort can ride, among the lightest company.

Solver-certified like the first three: best fault 0 at par on all
six; holding lines 834 / 756 / 1,104 on IV–VI (against 136,800 /
3,263,760 / 14,716,800 exact-fill lines — far tighter than
I–III); widest-first, narrowest-first, tray-order and ink-greedy
bots fail every job (the Almanac tray-order bot faults at exactly
3); seeded random clears 0.15% / 0.02% / 0.01% on the new jobs.
Depth seeds ride along: every new job carries worn/drying/pied
data (the Almanac's pied swap is the WEATHER/CLEAR pair itself),
the lamplight deepens job by job, and the menu board now grids
six proof-sheet cards. The three deeper rules stay sealed until
VII/VIII/IX.

Next: M3 completes the twelve jobs and takes the baseline visual
scorecard.

## v0.1.0 — M1 core (2026-12-26)

The shop opens by lamplight. Game #69 in the rolling sprint, the
third 3D game of its loop, chained from The Mason's Arch finale.

**The verb:** set type. Each job is a composing stick with an
exact measure to fill and a case of metal sorts — every sort a
glyph, a width, an ink weight, and left/right faces (flat, round,
spur, open). Tap a sort and it sets in order; Backspace lifts the
last one out free; Enter pulls a proof when the measure is full.
The proof holds when fault — ink distance from target plus 3 per
clashing pair (spur|spur, round|open) — stays within tolerance.
Rank is an oxblood proof stamp: S/A/B on fault against tolerance.

**Three jobs, solver-certified:** I The Playbill (measure 28, par
6), II The Broadside (31, tolerance tightens to 3, par 6), III
The Colophon (33, thirteen sorts, par 7). Best fault 0 on all
three; widest-first, narrowest-first, tray-order and ink-greedy
bots fail every job; seeded random clears 0.47% / 0.27% / 0.17%.

**The shop:** stone table, iron composing stick with measure
ticks and an oxblood end gauge, tilted type case with a
compartment per sort (clickable in 3D), press silhouette that
actually presses on a proof, hanging proof sheets, green-shaded
lamp with flicker, ink stone and brayer, dust on every set, and a
proof sheet that slides out stamped HOLDS or FAULT. Proof-sheet
UI kit throughout — cream paper, ink black, oxblood, serif
display type; sort-block tray cards show width, ink drops and
faces, with a ghost sort and clash preview on hover.

**Sealed in the case:** worn sorts, ink drying and pied type are
bound in `physics.js` behind per-job rules flags and
smoke-tested on unsealed copies, but do not bind on Jobs I–III.
They unseal one at a time at VII/VIII/IX in the twelve-job plan.

Next: M2 expands to six jobs.
