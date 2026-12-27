# The Compositor's Stone

A 3D movable-type composing puzzle in a lamplit letterpress shop.
Set metal sorts into the composing stick to fill the measure to
the unit, keep the ink near its target, and let no faces bite —
then pull the proof and see what the stone thinks of your line.

**Play (v1.0.0):** https://namdev-muse.github.io/compositors-stone/

Twelve jobs, from The Playbill to The Masterwork — the second
six unseal worn sorts, ink drying and pied type, taught one at
a time and combined for the last three. Every job is
solver-certified and every one-strategy bot fails it.

![The proof-sheet menu over the lamplit shop](docs/screenshots/menu-1280x720.png)

## How to play

One verb: **set type**. Tap a sort in the type case (or press
**1–0**, then **Q–E** for a fuller case) and it sets into the
composing stick in order. **⌫** or **Z** lifts the last sort back
out free, **R** empties the stick, **.** lets a turn pass,
**I** re-inks the stone (from Job VIII), and **Enter** (or
Space) pulls a proof once the line exactly fills the
**measure**.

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
| VII | The Ballad Sheet | 36 | 18 | 3 | 7 |
| VIII | The Trade Card | 35 | 17 | 3 | 7 |
| IX | The Auction Bill | 37 | 18 | 3 | 7 |
| X | The Night Edition | 38 | 19 | 2 | 8 |
| XI | The Funeral Card | 40 | 18 | 2 | 8 |
| XII | The Masterwork | 42 | 20 | 2 | 9 |

The board sawtooths: IV rests (tolerance back to 4, one clash
carried if the ink is near exact), V spikes (tolerance 2 — no
clash carried, and the case sits almost in reading order: set
straight down the tray and the proof faults one sort too heavy),
VI climaxes the first half (eight sorts, five heavy decoys that
are poison in pairs). The second half unseals the three deeper
rules one at a time, and X–XII combine all three, up to The
Masterwork — nine sorts, forty-two units, tolerance 2, every
face in the case biting something:

- **Worn sorts** (VII) — a sort prints 1 ink fainter for every
  proof pulled through it, and worn stays worn for the job
  (emptying the stick does not un-wear the case). The Ballad
  Sheet's clean line proofs fault 0 first, fault 7 re-proofed;
  mend with fresh sorts, or leave and re-take the job from the board for an unworn case.
  Tray cards show effective ink, marked `(worn)`.
- **Ink drying** (VIII) — the ink target drifts +1 every few
  turns as the stone dries (every 3 turns on the Trade Card,
  so its clean line proofs fault 2 as set); **I** re-inks,
  resetting the target but spending a turn — best just before
  proofing, back to fault 0. The job sheet shows the drift.
- **Pied type** (IX) — at a set turn a sort drops: two case
  places swap and one sort is damaged for the rest of the job
  (turn 5 on the Auction Bill: AUCTION and COTTAGE swap,
  OFFER ink 3 to 1, clean line fault 2). The readout names
  the swapped and damaged sorts; damaged cards are hatched.

From X all three bind together, and the first proof is the
cheap one: the Masterwork's clean line proofs fault 2 as set,
fault 1 re-inked. The job sheet's chips say which rules bind
on the job in hand; Jobs I–VI keep them sealed.

Ablation (action solver, `tests/bot.js`): sealed vs live
best fault / holding lines / S-rank-at-par lines — VII
0/1,984/552 → 0/1,984/552 (first proof; the wear tax is the
re-proof, fault 7), VIII 0/1,632/96 → 0/4,662/240 as set
(0/1,632 re-inked; only 480 of the sealed holding lines still
hold dried), IX 0/1,432/180 → 1/1,984/0, X 0/1,584/1,584 →
0/5,686/0 (best fault at par 1; 0/2,562 re-inked), XI
0/1,656/1,656 → 2/3,276/0 (1/1,656 re-inked), XII
0/3,024/2,160 → 1/39,096/0 (0/16,320 re-inked). Raw holding
counts rise live because drift and damage shift the target
toward the heavy exact-fill ink distribution; the tax lands
on the sealed solution shape — S-at-par lines vanish on
IX–XII and best fault rises on IX, XI and XII. Retune note:
pied damage on IX was moved from ESTATE to OFFER (ink 3 to 1)
after ESTATE damage rescued the ink-greedy bot (fault 4
sealed → 2 live, held); ink-greedy now faults at 5 live, so
every one-strategy bot fails every job.

![The proof holds on Job III](docs/screenshots/job3-win-1280x720.png)

## Tech

- Three.js 0.160.0 via CDN import map, no build step — static
  files on GitHub Pages. Desktop-first 1920×1080, mouse +
  keyboard; discrete taps only.
- Pure deterministic sim in `physics.js` (no DOM, no randomness):
  setting, measure, ink, kerning clashes, named denials, ranks,
  and the depth systems behind per-job rules flags (sealed
  I–VI, unsealed VII/VIII/IX, combined X–XII).
- Every job is solver-certified in `tests/bot.js` (sealed best
  fault 0 at par on all twelve; an action solver re-certifies
  VII–XII under live rules, as set and re-inked; widest-first,
  narrowest-first, tray-order and ink-greedy bots fail every
  job live;
  seeded random clears at most 0.47% on Job I, down to 0.03%
  on Job XII).
- Web Audio synth SFX (sort clack, proof pull, press thump, proof
  stamp), settings for sound / volume / reduce shake / reduce
  flashing, progress in localStorage.
- Tests: `npm test` (smoke + bot + tail-check),
  `npm run render-check` (headless Chromium playthrough + size
  sweep), `npm run screenshots`.

## License

MIT — see [LICENSE](LICENSE).
