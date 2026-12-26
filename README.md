# The Compositor's Stone

A 3D movable-type composing puzzle in a lamplit letterpress shop.
Set metal sorts into the composing stick to fill the measure to
the unit, keep the ink near its target, and let no faces bite —
then pull the proof and see what the stone thinks of your line.

**Play:** https://namdev-muse.github.io/compositors-stone/

![The proof-sheet menu over the lamplit shop](docs/screenshots/menu-1280x720.png)

## How to play

One verb: **set type**. Tap a sort in the type case (or press
**1–0**, then **Q–E** for a fuller case) and it sets into the
composing stick in order. **⌫** or **Z** lifts the last sort back
out free, **R** empties the stick, **.** lets a turn pass, and
**Enter** (or Space) pulls a proof once the line exactly fills
the **measure**.

Every sort carries a **width**, an **ink weight**, and a left /
right **face** — flat, round, spur or open. The proof holds when:

- the total width equals the measure exactly, and
- the total **fault** stays within the job's tolerance, where
  fault = |ink − ink target| + 3 per **clashing pair**
  (spur against spur, or a round face against an open counter).

The job sheet shows the line as set — measure bar, ink against
its target band, clash count — never the line that would hold.
Every refusal is named and free (a sort already set, a sort that
would overfill, a proof pulled short), and a faulted proof names
its faults — ink too light, ink too heavy, clashing faces — and
leaves the line in the stick to mend. Rank is a proof stamp,
graded on fault against tolerance: **S** at most 25% of
tolerance, **A** at most 60%, **B** holds at all. **P** pauses,
**M** mutes.

![Setting type on Job I, The Playbill](docs/screenshots/job1-mid-1280x720.png)

## Jobs

| Job | Name | Measure | Ink target | Tolerance | Par |
| --- | --- | --- | --- | --- | --- |
| I | The Playbill | 28 | 17 | 4 | 6 |
| II | The Broadside | 31 | 17 | 3 | 6 |
| III | The Colophon | 33 | 17 | 3 | 7 |
| IV | The Handbill | 30 | 18 | 4 | 6 |
| V | The Almanac | 34 | 16 | 2 | 7 |
| VI | The Gazette | 38 | 19 | 2 | 8 |

The board sawtooths: IV rests (tolerance back to 4, one clash
carried if the ink is near exact), V spikes (tolerance 2 — no
clash carried, and the case sits almost in reading order: set
straight down the tray and the proof faults one sort too heavy),
VI climaxes the sealed jobs (eight sorts, five heavy decoys that
are poison in pairs). Six more job sheets are coming (VII–XII),
with three
deeper rules unsealed one at a time:

- **Worn sorts** (VII) — a sort prints fainter with every proof
  pulled through it; a line that held once may proof light twice.
- **Ink drying** (VIII) — the ink target drifts as the stone
  dries; re-inking resets it but spends a turn.
- **Pied type** (IX) — a sort drops in the case: two places swap
  and one sort is damaged for the rest of the job.

From X all three bind together. At v0.2.0 they are sealed: bound
in the sim and smoke-tested, shown in the shop as `?` chips, but
not yet binding on Jobs I–VI. Their seeds show in the new jobs:
V teaches the one-sort mend and re-proof that worn sorts will
tax, and every job definition carries its wear, drift and pied
data.

![The proof holds on Job III](docs/screenshots/job3-win-1280x720.png)

## Tech

- Three.js 0.160.0 via CDN import map, no build step — static
  files on GitHub Pages. Desktop-first 1920×1080, mouse +
  keyboard; discrete taps only.
- Pure deterministic sim in `physics.js` (no DOM, no randomness):
  setting, measure, ink, kerning clashes, named denials, ranks,
  and the sealed depth systems behind per-job rules flags.
- Every job is solver-certified in `tests/bot.js` (best fault 0
  at par; widest-first, narrowest-first, tray-order and
  ink-greedy bots all fail; seeded random clears at most 0.47% on Job I, down to 0.01% on
  Job VI).
- Web Audio synth SFX (sort clack, proof pull, press thump, proof
  stamp), settings for sound / volume / reduce shake / reduce
  flashing, progress in localStorage.
- Tests: `npm test` (smoke + bot + tail-check),
  `npm run render-check` (headless Chromium playthrough + size
  sweep), `npm run screenshots`.

## License

MIT — see [LICENSE](LICENSE).
