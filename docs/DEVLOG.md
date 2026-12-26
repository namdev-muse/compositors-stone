# Devlog — The Compositor's Stone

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
