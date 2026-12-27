# Devlog — The Compositor's Stone

## v1.0.0 — release (2026-12-27)

The stone is set. Twelve jobs in a lamplit letterpress shop:
set metal sorts to fill the measure exactly, keep the ink near
its target, let no faces bite, and pull the proof. Jobs VII–IX
unseal worn sorts, ink drying and pied type one at a time;
X–XII combine all three up to The Masterwork (measure 42,
tolerance 2, par 9). Every job is solver-certified (best fault
0 sealed; re-certified under live rules), widest / narrowest /
tray-order / ink-greedy / no-input bots fail all twelve, and
seeded random clears at most 0.47%. The M5 lamplight pass —
galley, cream glyphs, authored press, moonlit window, dust in
the lamp halo — carries the release unchanged; v1.0.0 is the
playtested build with the version set in type.

## v0.5.1 — playtest polish (2026-12-27)

Live Job XII playtest fixes: the SET stamp no longer covers
tray card names, the round tool buttons join the lead-sort
kit, and the window rides higher so the moon clears the
controls in play framing.

## v0.5.0 — M5: the shop by lamplight (2026-12-27)

The PEAK graphics and menu pass. The camera steps closer and
the composing stick rides a wooden galley with brass corners,
its sorts taller with cream raised glyphs on dark lead, face
letters stamped in oxblood discs, and the front of every sort
now prints its *effective* ink — a worn or damaged sort shows
its true fainter weight in the stick and the case, not just
on the tray card. The measure gauge gains a brass finial and
an oxblood flag. The shop gains bones: wall posts and a
ceiling beam, a four-pane window with a cool moon against the
lamp's warm halo, shelves of ink bottles, stacked cases and
bound bundles, a woven rug under the stone, a drawer with a
brass pull, a stool, spare sorts and a quoin key on the slab.
The press is authored at last — spoked flywheel turning at
idle, treadle, braces, inking rollers, a fresh proof sheet on
the forme, a brass nameplate. Dust motes drift in the
lamplight between proofs. The menu board tightens so the live
shop frames it, the job sheet narrows, and tray cards drop
the ink dots for a clean width/ink line, a worn/damaged badge
line and face discs the SET stamp no longer crowds. Frame
rate and draw calls are measured in the test hook for the
performance scorecard.

## v0.4.0 — M4: the case unseals (2026-12-27)

Worn sorts, ink drying and pied type bind at last, taught one
at a time. **VII The Ballad Sheet** wears: a sort prints 1 ink
fainter per proof pulled through it, worn stays worn through
resets, and the clean line that proofs fault 0 first proofs
fault 7 re-proofed — no single-sort swap mends the twice-worn
line, but a fresh-heavy line (VERSE CHORUS TUNE BALLAD HARPER
CAROL SONG, fault 1) does, so the faulted readout teaches
mending with fresh sorts. **VIII The Trade Card** dries: the
target drifts +1 every 3 turns (+2 across seven settings,
clean line fault 2), and **I** re-inks it back to fault 0 at
the cost of a turn. **IX The Auction Bill** drops pied type
at turn 5 — AUCTION and COTTAGE swap places, OFFER is
damaged ink 3 to 1, clean line fault 2 — and the readout now
names the swapped and damaged sorts. **X–XII** bind all
three: clean lines fault 1/2/2 as set, 0/1/1 re-inked. The
job sheet carries live rule chips (worn live, drying target
+N, pied turn/dropped), tray cards show effective ink marked
worn/damaged, the ink label shows the drift, a Re-ink tool
button joins the controls, and the Masterwork win overlay no
longer duplicates "Job sheets".

Ablation by action solver (sealed → live as-set best
fault / holding / S-at-par; re-inked where drying binds):
VII 0/1,984/552 → 0/1,984/552 (re-proof fault 7), VIII
0/1,632/96 → 0/4,662/240 (re-inked 0/1,632; retained sealed
lines 480/1,632), IX 0/1,432/180 → 1/1,984/0, X
0/1,584/1,584 → 0/5,686/0 (best at par 1, re-inked 0/2,562),
XI 0/1,656/1,656 → 2/3,276/0 (re-inked 1/1,656), XII
0/3,024/2,160 → 1/39,096/0 (re-inked 0/16,320). Raw holding
counts rise live — drift/damage shift the target toward the
heavy exact-fill distribution — so the tax is measured on
retention, S-at-par (gone on IX–XII) and best fault (up on
IX, XI, XII). Retune: pied damage on IX moved ESTATE →
OFFER (ink 3 to 1) after ESTATE damage rescued ink-greedy
(fault 4 sealed → 2 live, held); ink-greedy now faults at 5
live. Widest/narrowest/tray-order/ink-greedy/no-input fail
all twelve live; seeded random ≤0.47% (IX 0.06%).

Next: M5 PEAK graphics + menu max-out.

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
