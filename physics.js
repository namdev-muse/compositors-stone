// The Compositor's Stone v0.5.1 — pure deterministic sim.
// No DOM, no randomness: setting type, measure, ink, kerning
// clashes, named denials and ranks live here; the browser only
// animates them.
//
// One verb: SET TYPE. Each job is a composing stick with a measure
// (an exact width, in units, to fill) and a tray of type sorts.
// Every sort carries a glyph, a width, an ink weight and a left /
// right face type (F flat, R round, S spur, O open). Tap a sort
// (or its number key) to set it into the stick in order;
// Backspace / Z lifts the last sort back out free, R empties the
// stick, and Enter / Space pulls a proof once the line exactly
// fills the measure. A proof holds when the width equals the
// measure AND the total fault stays within the job's tolerance:
//
//   fault = |inkSum - inkTarget| + clashes * clashPenalty
//
// A clash is a neighbouring pair whose faces bite: spur against
// spur (S|S), or a round face against an open counter (R|O, O|R).
// Rank is deterministic on fault against tolerance: S = fault at
// most 25% of tolerance, A = at most 60%, B = holds at all. Par
// is the sort count of the solver's best line (tests/bot.js).
// Every refusal is named and free: a sort already set, a sort
// that would overfill the measure, a proof pulled short, and a
// faulted proof names its faults (ink too light / too heavy,
// clashing faces) while the line stays in the stick to mend.
//
// Depth systems, bound here behind per-job rules flags and
// UNSEALED at M4, taught one at a time: worn sorts VII, ink
// drying VIII, pied type IX, all three combined X-XII. Jobs
// I-VI keep them sealed so the measure/ink/face lesson lands
// first; their data rides in every job definition and the shop
// shows the tells subtly there (a worn sort's dull face, the
// ink stone's sheen, one sort sitting crooked in the case).
// From VII the tells are legible: live rule chips, effective
// ink on the tray cards, a drift note on the ink gauge, and a
// pied readout that names the swapped and damaged sorts:
//   worn   — a sort prints fainter with every proof pulled
//            through it: effective ink drops by wearPerProof per
//            proof. A line that held once may proof light twice.
//   drying — the ink target drifts by driftBy every driftEvery
//            turns as the stone dries; re-inking (I) resets the
//            drift but spends a turn.
//   pied   — at a scheduled turn a sort drops in the case: two
//            tray places swap and one sort is damaged (its ink
//            weight falls by damageInk for the rest of the job).
// Systems interact: drying punishes dithering, wear punishes
// re-proofing the same line, and pied type breaks a memorised
// tray. The stone shows widths, ink and faces — never the line.

export const VERSION = '0.5.1';

export const FACE_NAMES = {
  F: 'flat', R: 'round', S: 'spur', O: 'open',
};

// Neighbouring face pairs that bite (right face | left face).
export const CLASH_PAIRS = ['SS', 'RO', 'OR'];

export function facesClash(rightFace, leftFace) {
  return CLASH_PAIRS.includes(rightFace + leftFace);
}

const so = (glyph, width, ink, left, right) =>
  ({ glyph, width, ink, left, right });

export const LEVELS = [
  {
    n: 1, name: 'The Playbill', place: 'Doors at dusk, by lamplight',
    measure: 28, inkTarget: 17, tolerance: 4, clashPenalty: 3,
    // Tray order is the case order. A clean line exists at par 6
    // with fault 0; the heavy-ink decoys (CONCERT, TICKETS,
    // PLAYBILL, BOXES, SEATS) proof far too dark if they crowd in.
    tray: [
      so('CONCERT', 3, 7, 'O', 'F'), so('DUSK', 4, 2, 'F', 'F'),
      so('TICKETS', 4, 8, 'S', 'R'), so('SHARP', 5, 2, 'O', 'S'),
      so('PLAYBILL', 7, 6, 'S', 'F'), so('DOORS', 5, 3, 'R', 'S'),
      so('TONIGHT', 5, 2, 'R', 'R'), so('SEVEN', 5, 5, 'F', 'O'),
      so('OPEN', 4, 3, 'O', 'R'), so('BOXES', 4, 7, 'S', 'S'),
      so('SEATS', 4, 6, 'R', 'O'),
    ],
    worn: { wearPerProof: 1 }, drying: { driftEvery: 6, driftBy: 1 },
    pied: { atTurn: 9, swap: [0, 10], damaged: 4, damageInk: 2 },
    rules: { worn: false, drying: false, pied: false },
    par: 6,
    hint: 'Tap a sort to set it in the stick. Fill the measure exactly (28), keep the ink near 17, and mind the faces: spur against spur and round against open both clash (+3 fault). Enter pulls a proof.',
    lamp: 0xffc98a, wall: 0x4a3826,
  },
  {
    n: 2, name: 'The Broadside', place: 'A lost hound, a standing reward',
    measure: 31, inkTarget: 17, tolerance: 3, clashPenalty: 3,
    // Tolerance tightens to 3: one clash now eats the whole
    // allowance. The ink-greedy line proofs with four clashes;
    // the tray order proofs far too heavy.
    tray: [
      so('NOTICE', 4, 6, 'F', 'O'), so('FOR', 4, 2, 'F', 'F'),
      so('AUCTION', 5, 6, 'R', 'F'), so('THE', 5, 2, 'F', 'F'),
      so('SALE', 4, 6, 'S', 'S'), so('FAIR', 4, 7, 'S', 'O'),
      so('OF', 6, 7, 'F', 'F'), so('MARKET', 5, 8, 'F', 'O'),
      so('CONCERT', 6, 8, 'S', 'R'), so('REWARD', 5, 2, 'R', 'F'),
      so('RETURN', 5, 2, 'S', 'R'), so('HOUND', 6, 2, 'F', 'R'),
    ],
    worn: { wearPerProof: 1 }, drying: { driftEvery: 5, driftBy: 1 },
    pied: { atTurn: 8, swap: [1, 11], damaged: 8, damageInk: 2 },
    rules: { worn: false, drying: false, pied: false },
    par: 6,
    hint: 'Tolerance is 3 now — a single clashing pair spends it all. Sort by ink as much as by width: the heavy sorts are bait, and the light ones only hold in the right faces.',
    lamp: 0xffbe78, wall: 0x44321f,
  },
  {
    n: 3, name: 'The Colophon', place: 'Set by hand at the old stone',
    measure: 33, inkTarget: 17, tolerance: 3, clashPenalty: 3,
    // Seven sorts at par, thirteen in the case. Six decoys carry
    // ink 6-8; any two of them together proof too heavy, so the
    // line is built almost entirely from light sorts — but their
    // faces clash in most orders.
    tray: [
      so('FOUNDRY', 7, 8, 'R', 'F'), so('MATRIX', 5, 8, 'O', 'R'),
      so('AT', 4, 2, 'S', 'R'), so('SET', 5, 3, 'O', 'S'),
      so('HAND', 4, 2, 'O', 'F'), so('COLOPHON', 7, 3, 'O', 'S'),
      so('VELLUM', 5, 8, 'F', 'O'), so('IMPRINT', 5, 8, 'O', 'O'),
      so('OLD', 4, 1, 'R', 'R'), so('BY', 6, 6, 'O', 'S'),
      so('EDITION', 5, 7, 'R', 'O'), so('THE', 5, 2, 'F', 'R'),
      so('STONE', 5, 1, 'F', 'O'),
    ],
    worn: { wearPerProof: 1 }, drying: { driftEvery: 5, driftBy: 1 },
    pied: { atTurn: 10, swap: [2, 12], damaged: 0, damageInk: 3 },
    rules: { worn: false, drying: false, pied: false },
    par: 7,
    hint: 'Seven sorts, thirteen in the case, and six of them ink-heavy enough to sink the proof in pairs. Build light, then order the light sorts so no faces bite.',
    lamp: 0xffb168, wall: 0x3d2c1c,
  },
  {
    n: 4, name: 'The Handbill', place: 'A fair-day notice, pasted by noon',
    measure: 30, inkTarget: 18, tolerance: 4, clashPenalty: 3,
    // Sawtooth rest after the Colophon: tolerance eases back to 4,
    // so one clash can be carried if the ink lands near exact.
    // Three wide sorts (7 units) do the heavy lifting; the two
    // heavy-ink wide decoys (JUGGLER, LANTERNS) proof too dark
    // together, so width must be bought with light ink.
    tray: [
      so('JUGGLER', 7, 6, 'R', 'S'), so('LANTERNS', 7, 8, 'F', 'O'),
      so('MUSIC', 4, 2, 'R', 'F'), so('CAROUSEL', 7, 3, 'S', 'O'),
      so('PRIZES', 3, 4, 'F', 'R'), so('TICKET', 3, 4, 'F', 'R'),
      so('MARIGOLD', 7, 3, 'S', 'R'), so('RIBBON', 3, 3, 'F', 'R'),
      so('CIDER', 3, 6, 'R', 'F'), so('FIDDLE', 4, 2, 'R', 'F'),
      so('BANNERS', 4, 5, 'F', 'O'), so('HANDBILL', 4, 3, 'R', 'F'),
    ],
    worn: { wearPerProof: 1 }, drying: { driftEvery: 5, driftBy: 1 },
    pied: { atTurn: 9, swap: [0, 11], damaged: 1, damageInk: 2 },
    rules: { worn: false, drying: false, pied: false },
    par: 6,
    hint: 'A rest after the Colophon: tolerance eases to 4, so one clash can be carried if the ink lands near exact. The wide sorts do the heavy lifting — but the two heavy-ink wide sorts proof too dark together.',
    lamp: 0xffaa5e, wall: 0x382818,
  },
  {
    n: 5, name: 'The Almanac', place: 'Planting days and weather signs',
    measure: 34, inkTarget: 16, tolerance: 2, clashPenalty: 3,
    // Spike: tolerance 2 means no clash can be carried at all.
    // The case is set almost in reading order — setting straight
    // down the tray fills the measure and faults at 3, one sort
    // too heavy (WEATHER where CLEAR belongs). The mend is one
    // lift and one set, then re-proof: the re-proofing lesson the
    // worn sorts will later tax.
    tray: [
      so('SEASONS', 5, 3, 'R', 'O'), so('MOON', 4, 3, 'O', 'O'),
      so('RAINS', 4, 2, 'O', 'R'), so('SOLSTICE', 7, 1, 'S', 'O'),
      so('EQUINOX', 5, 2, 'S', 'F'), so('FROST', 5, 2, 'R', 'R'),
      so('WEATHER', 4, 6, 'F', 'S'), so('CLEAR', 4, 3, 'F', 'O'),
      so('STORM', 3, 8, 'S', 'F'), so('THUNDER', 5, 6, 'R', 'R'),
      so('DROUGHT', 3, 8, 'O', 'F'), so('WINDS', 6, 6, 'F', 'F'),
      so('ECLIPSE', 7, 7, 'O', 'F'),
    ],
    worn: { wearPerProof: 1 }, drying: { driftEvery: 4, driftBy: 1 },
    pied: { atTurn: 8, swap: [6, 7], damaged: 12, damageInk: 3 },
    rules: { worn: false, drying: false, pied: false },
    par: 7,
    hint: 'Tolerance tightens to 2 — no clash can be carried now, and the ink must land within two. The case sits almost in reading order. Almost: check the last sort before you proof.',
    lamp: 0xffa254, wall: 0x332414,
  },
  {
    n: 6, name: 'The Gazette', place: 'The week’s news, set before the carrier rides',
    measure: 38, inkTarget: 19, tolerance: 2, clashPenalty: 3,
    // Climax of the sealed jobs: eight sorts at par, the widest
    // measure yet, tolerance still 2. Five decoys ink 6-8 and are
    // poison in pairs (two of them plus the six lightest sorts
    // already proof past tolerance); at most one heavy sort can
    // ride, and only among the lightest company.
    tray: [
      so('COUNCIL', 4, 3, 'S', 'O'), so('SCANDAL', 4, 6, 'F', 'F'),
      so('MURDER', 4, 8, 'O', 'O'), so('ELECTION', 4, 6, 'F', 'O'),
      so('VERDICT', 4, 8, 'O', 'R'), so('GAZETTE', 5, 4, 'R', 'O'),
      so('HEADLINE', 6, 6, 'O', 'F'), so('MARKET', 6, 3, 'R', 'R'),
      so('PARISH', 4, 1, 'R', 'F'), so('HARBOUR', 6, 1, 'S', 'O'),
      so('BRIDGE', 4, 1, 'R', 'R'), so('WEEKLY', 5, 4, 'S', 'S'),
      so('COURIER', 4, 2, 'R', 'S'),
    ],
    worn: { wearPerProof: 1 }, drying: { driftEvery: 4, driftBy: 1 },
    pied: { atTurn: 10, swap: [0, 12], damaged: 5, damageInk: 2 },
    rules: { worn: false, drying: false, pied: false },
    par: 8,
    hint: 'Eight sorts, thirty-eight units, tolerance 2: no clash carried, ink within two. Five sorts ink 6 or more and they are poison in pairs — at most one heavy sort can ride, among the lightest company.',
    lamp: 0xff9a4a, wall: 0x2e2012,
  },
  {
    n: 7, name: 'The Ballad Sheet', place: 'A lament for the miller’s daughter',
    measure: 36, inkTarget: 18, tolerance: 3, clashPenalty: 3,
    // First of the deep jobs: worn sorts unseal here. The
    // case is old — spur and open faces
    // crowd it, so most orderings of the light sorts bite
    // somewhere; the six heavy sorts proof too dark in company.
    tray: [
      so('MELODY', 3, 8, 'R', 'O'), so('VERSE', 4, 2, 'S', 'S'),
      so('CHORUS', 7, 7, 'O', 'R'), so('LAMENT', 6, 4, 'S', 'S'),
      so('REFRAIN', 6, 4, 'O', 'O'), so('SINGER', 4, 7, 'F', 'O'),
      so('TUNE', 5, 1, 'R', 'S'), so('BALLAD', 6, 8, 'R', 'S'),
      so('HARPER', 6, 2, 'F', 'R'), so('SONG', 3, 4, 'F', 'O'),
      so('LYRIC', 4, 3, 'S', 'O'), so('DITTY', 3, 5, 'O', 'S'),
      so('CAROL', 5, 2, 'R', 'R'),
    ],
    worn: { wearPerProof: 1 }, drying: { driftEvery: 5, driftBy: 1 },
    pied: { atTurn: 9, swap: [0, 12], damaged: 2, damageInk: 2 },
    rules: { worn: true, drying: false, pied: false },
    par: 7,
    hint: 'Worn sorts bind here: a sort prints 1 ink fainter for every proof pulled through it, and worn stays worn for the job. Make the first proof count — or mend with fresh sorts, or leave and re-take the job from the board for an unworn case. Spur and open faces crowd this old case.',
    lamp: 0xff9442, wall: 0x2a1c0f,
  },
  {
    n: 8, name: 'The Trade Card', place: 'Every craftsman in the parish, one card',
    measure: 35, inkTarget: 17, tolerance: 3, clashPenalty: 3,
    // Ink drying unseals here (driftEvery 3: the target has
    // crept +2 by the time seven sorts are set, so the clean
    // line proofs at fault 2 unless the stone is re-inked).
    tray: [
      so('BAKER', 4, 8, 'F', 'S'), so('TAILOR', 6, 3, 'S', 'S'),
      so('BUTCHER', 6, 8, 'O', 'F'), so('COOPER', 5, 6, 'S', 'R'),
      so('SMITH', 3, 5, 'S', 'R'), so('DYER', 3, 1, 'S', 'R'),
      so('MILLER', 5, 8, 'O', 'R'), so('SADDLER', 5, 2, 'O', 'R'),
      so('JOINER', 6, 2, 'S', 'S'), so('POTTER', 3, 3, 'R', 'S'),
      so('WEAVER', 6, 7, 'S', 'R'), so('TANNER', 5, 3, 'S', 'O'),
      so('CHANDLER', 7, 3, 'S', 'F'),
    ],
    worn: { wearPerProof: 1 }, drying: { driftEvery: 3, driftBy: 1 },
    pied: { atTurn: 8, swap: [0, 12], damaged: 0, damageInk: 2 },
    rules: { worn: false, drying: true, pied: false },
    par: 7,
    hint: 'Ink drying binds here: as the stone dries the ink target drifts +1 every 3 turns. Press I to re-ink (it spends a turn) — best just before you proof. Nearly every face is a spur: a spur may only follow a flat or a round.',
    lamp: 0xff8e3a, wall: 0x26180d,
  },
  {
    n: 9, name: 'The Auction Bill', place: 'The cottage, the meadow, and all therein',
    measure: 37, inkTarget: 18, tolerance: 3, clashPenalty: 3,
    // Pied type unseals here: at turn 5 the AUCTION and
    // COTTAGE places swap and OFFER is damaged (ink 3 to 1),
    // so the clean line proofs at fault 2 after the drop.
    // (Retuned at M4: damaging ESTATE rescued the ink-greedy
    // bot, fault 4 sealed to 2 live; OFFER leaves it faulting
    // at 5, so one-strategy play fails IX like every job.)
    tray: [
      so('ESTATE', 7, 4, 'R', 'O'), so('HAMMER', 7, 5, 'R', 'F'),
      so('PARCEL', 6, 8, 'S', 'S'), so('BIDDER', 5, 2, 'S', 'R'),
      so('GAVEL', 3, 8, 'S', 'F'), so('OFFER', 3, 3, 'S', 'S'),
      so('CATALOG', 4, 8, 'S', 'F'), so('AUCTION', 7, 8, 'R', 'F'),
      so('RESERVE', 4, 8, 'O', 'O'), so('TENANT', 6, 1, 'O', 'S'),
      so('MEADOW', 6, 3, 'S', 'O'), so('COTTAGE', 7, 1, 'R', 'S'),
      so('TITLE', 3, 4, 'S', 'O'),
    ],
    worn: { wearPerProof: 1 }, drying: { driftEvery: 5, driftBy: 1 },
    pied: { atTurn: 5, swap: [7, 11], damaged: 5, damageInk: 2 },
    rules: { worn: false, drying: false, pied: true },
    par: 7,
    hint: 'Pied type binds here: at turn 5 a sort drops — two case places swap and one sort is damaged, printing fainter. Wide sorts do the lifting; mind the spur faces between them, and check the case after the drop.',
    lamp: 0xff8832, wall: 0x22150b,
  },
  {
    n: 10, name: 'The Night Edition', place: 'Set after midnight, out with the carrier',
    measure: 38, inkTarget: 19, tolerance: 2, clashPenalty: 3,
    // All three depth systems bind from here. Drift
    // (every 5) lifts the target +1 across eight settings;
    // pied type at turn 6 swaps RUMOUR and NIGHT and damages
    // RUMOUR (ink 7 to 5, still poison). The clean line holds
    // at fault 1, or fault 0 re-inked.
    tray: [
      so('EXTRA', 3, 3, 'R', 'S'), so('RUMOUR', 6, 7, 'S', 'S'),
      so('PRESS', 3, 1, 'R', 'O'), so('SIGNAL', 5, 7, 'O', 'R'),
      so('WIRE', 4, 1, 'F', 'S'), so('COPY', 3, 1, 'R', 'R'),
      so('FLASH', 3, 8, 'O', 'R'), so('MIDNIGHT', 7, 4, 'O', 'S'),
      so('LANTERN', 7, 4, 'R', 'O'), so('CARRIER', 7, 2, 'S', 'O'),
      so('RAILWAY', 6, 7, 'F', 'R'), so('BULLETIN', 4, 6, 'S', 'O'),
      so('NIGHT', 4, 3, 'R', 'S'),
    ],
    worn: { wearPerProof: 1 }, drying: { driftEvery: 5, driftBy: 1 },
    pied: { atTurn: 6, swap: [1, 12], damaged: 1, damageInk: 2 },
    rules: { worn: true, drying: true, pied: true },
    par: 8,
    hint: 'All three bind now: worn sorts, drying ink, pied type at turn 6. Re-ink (I) before proofing, and do not spend proofs lightly. Tolerance 2; three wide sorts anchor the line, the small sorts chosen by ink and face together.',
    lamp: 0xff822a, wall: 0x1e1209,
  },
  {
    n: 11, name: 'The Funeral Card', place: 'Black borders, set with a steady hand',
    measure: 40, inkTarget: 18, tolerance: 2, clashPenalty: 3,
    // Combined systems: drift every 5 (+1 across eight
    // settings) and pied type at turn 6 swapping COFFIN and
    // EPITAPH, EPITAPH damaged (ink 4 to 3). The clean line
    // holds at fault 2 as set, fault 1 re-inked.
    tray: [
      so('REQUIEM', 5, 2, 'O', 'O'), so('MOURNER', 6, 8, 'R', 'S'),
      so('VIGIL', 5, 1, 'O', 'S'), so('PSALM', 5, 2, 'R', 'R'),
      so('CHAPEL', 6, 2, 'R', 'R'), so('HEARSE', 5, 3, 'O', 'R'),
      so('COFFIN', 4, 8, 'O', 'O'), so('CEMETERY', 7, 6, 'F', 'R'),
      so('BELL', 3, 1, 'R', 'R'), so('WREATH', 5, 7, 'O', 'O'),
      so('SERMON', 5, 3, 'F', 'O'), so('EPITAPH', 6, 4, 'F', 'O'),
      so('ASHES', 4, 8, 'R', 'R'),
    ],
    worn: { wearPerProof: 1 }, drying: { driftEvery: 5, driftBy: 1 },
    pied: { atTurn: 6, swap: [6, 11], damaged: 11, damageInk: 1 },
    rules: { worn: true, drying: true, pied: true },
    par: 8,
    hint: 'All three bind: worn, drying, pied type at turn 6. Re-ink (I) before proofing. Forty units, tolerance 2 — the line that holds is built from the quiet sorts, whose open faces bite against every round.',
    lamp: 0xff7c22, wall: 0x1a1007,
  },
  {
    n: 12, name: 'The Masterwork', place: 'The piece by which the shop is judged',
    measure: 42, inkTarget: 20, tolerance: 2, clashPenalty: 3,
    // Climax: nine sorts, the widest measure, tolerance 2.
    // Combined systems: drift every 6 (+1 across nine
    // settings), pied type at turn 7 swapping GILDED and
    // MASTER and damaging MEASURE (ink 3 to 2). The clean
    // line holds at fault 2 as set, fault 1 re-inked; worn
    // sorts tax any second proof through the same line.
    tray: [
      so('HONOUR', 5, 5, 'O', 'R'), so('LETTER', 7, 2, 'S', 'S'),
      so('GILDED', 4, 8, 'O', 'O'), so('PROOF', 4, 3, 'O', 'S'),
      so('MEASURE', 7, 3, 'R', 'S'), so('COMPOSE', 6, 3, 'S', 'S'),
      so('QUOIN', 4, 3, 'S', 'R'), so('FRISKET', 5, 2, 'S', 'S'),
      so('INK', 3, 1, 'O', 'O'), so('PLATEN', 7, 6, 'S', 'O'),
      so('GAUGE', 3, 2, 'O', 'S'), so('RULE', 3, 1, 'O', 'O'),
      so('MASTER', 5, 6, 'O', 'S'),
    ],
    worn: { wearPerProof: 1 }, drying: { driftEvery: 6, driftBy: 1 },
    pied: { atTurn: 7, swap: [2, 12], damaged: 4, damageInk: 1 },
    rules: { worn: true, drying: true, pied: true },
    par: 9,
    hint: 'All three bind, and the first proof is the cheap one: worn sorts tax every re-proof, the target dries, pied type drops at turn 7. Re-ink (I) before proofing. Nine sorts, forty-two units, tolerance 2 — the joins are the whole job.',
    lamp: 0xff761a, wall: 0x160d05,
  },
];

export function createState(level) {
  return {
    level: level.n,
    line: [],                    // tray indices, in set order
    used: level.tray.map(() => false),
    trayOrder: level.tray.map((_, i) => i),
    status: 'composing',         // composing | proved
    turn: 0, proofs: 0, removals: 0, resets: 0,
    wear: level.tray.map(() => 0),
    damaged: level.tray.map(() => 0),
    inkAge: 0, piedDone: false,
    lastProof: null, rank: null,
    readout: 'The stick is empty. Choose a sort from the case.',
  };
}

// Effective ink of one sort right now (wear + damage, when bound).
export function sortInk(level, state, i) {
  let ink = level.tray[i].ink - state.damaged[i];
  if (level.rules.worn) ink -= state.wear[i] * level.worn.wearPerProof;
  return Math.max(0, ink);
}

// The ink target right now (drying drift, when bound).
export function inkTargetNow(level, state) {
  if (!level.rules.drying) return level.inkTarget;
  const steps = Math.floor(state.inkAge / level.drying.driftEvery);
  return level.inkTarget + steps * level.drying.driftBy;
}

// Current-state picture of the line: width, ink, clashes, fault.
// This is what the HUD may show — the line as set, never a hint
// at the line that would hold.
export function lineOf(level, state) {
  let width = 0, ink = 0;
  const clashAt = [];
  state.line.forEach((i, k) => {
    width += level.tray[i].width;
    ink += sortInk(level, state, i);
    if (k > 0) {
      const prev = level.tray[state.line[k - 1]];
      if (facesClash(prev.right, level.tray[i].left)) clashAt.push(k - 1);
    }
  });
  const target = inkTargetNow(level, state);
  const inkFault = Math.abs(ink - target);
  const clashFault = clashAt.length * level.clashPenalty;
  return {
    width, ink, target, clashAt, clashes: clashAt.length,
    inkFault, clashFault, fault: inkFault + clashFault,
    full: width === level.measure,
    room: level.measure - width,
  };
}

// Tray indices that may legally be set next (unused and fitting).
export function legalSorts(level, state) {
  if (state.status !== 'composing') return [];
  const { room } = lineOf(level, state);
  return state.trayOrder.filter(
    (i) => !state.used[i] && level.tray[i].width <= room);
}

export function rankFor(level, fault) {
  if (fault <= level.tolerance * 0.25) return 'S';
  if (fault <= level.tolerance * 0.6) return 'A';
  return 'B';
}

// The pied readout names what dropped: the swapped glyphs and
// the damaged glyph with its ink loss, so the player can find
// them in the case without memorising the tray.
export function piedReadout(level) {
  const [a, b] = level.pied.swap;
  const hurt = level.tray[level.pied.damaged];
  return `A sort drops in the case — pied type! ` +
    `${level.tray[a].glyph} and ${level.tray[b].glyph} swap places, ` +
    `and ${hurt.glyph} is damaged (ink ${hurt.ink} to ` +
    `${hurt.ink - level.pied.damageInk}, -${level.pied.damageInk}). ` +
    `Check the case before you set on.`;
}

function deny(state, readout) {
  state.readout = readout;
  return { ok: false, readout };
}

// Turn bookkeeping shared by every action that spends a turn:
// ink ages, and pied type drops on its scheduled turn.
function spendTurn(level, state) {
  state.turn++;
  state.inkAge++;
  let event = null;
  if (level.rules.pied && !state.piedDone &&
      state.turn >= level.pied.atTurn) {
    state.piedDone = true;
    const [a, b] = level.pied.swap;
    const pa = state.trayOrder.indexOf(a);
    const pb = state.trayOrder.indexOf(b);
    if (pa >= 0 && pb >= 0) {
      state.trayOrder[pa] = b;
      state.trayOrder[pb] = a;
    }
    state.damaged[level.pied.damaged] += level.pied.damageInk;
    event = 'pied';
  }
  return event;
}

// Apply one action. Returns {ok, readout, event?, proof?}.
// Denials are named and free: no turn passes, nothing is spent.
// Actions: {type:'set', sort} | {type:'remove'} | {type:'reset'}
//        | {type:'proof'} | {type:'wait'} | {type:'reink'}
export function applyAction(level, state, action) {
  if (action.type === 'reset') {
    const fresh = createState(level);
    fresh.resets = state.resets + 1;
    fresh.proofs = state.proofs;
    fresh.wear = state.wear;
    fresh.damaged = state.damaged;
    fresh.piedDone = state.piedDone;
    fresh.trayOrder = state.trayOrder;
    Object.assign(state, fresh);
    state.readout = 'The stick is emptied back into the case.';
    return { ok: true, readout: state.readout, event: 'reset' };
  }
  if (state.status !== 'composing') {
    return deny(state,
      'The proof already holds. Take the next job from the board.');
  }
  if (action.type === 'wait') {
    const ev = spendTurn(level, state);
    state.readout = ev === 'pied'
      ? piedReadout(level)
      : 'You let the lamp burn a moment. Nothing is set.';
    return { ok: true, readout: state.readout, event: ev || 'wait' };
  }
  if (action.type === 'reink') {
    if (!level.rules.drying) {
      return deny(state, level.n < 8
        ? 'Re-inking is sealed until Job VIII. The stone is fresh yet.'
        : 'No drying binds on this job — the stone needs no re-inking.');
    }
    state.inkAge = 0;
    const ev = spendTurn(level, state);
    state.inkAge = 0;
    state.readout = ev === 'pied'
      ? piedReadout(level) + ' The stone is re-inked, for what that is worth.'
      : 'The stone is re-inked — the brayer rolls it glossy again, target back to ' +
        `${level.inkTarget}.`;
    return { ok: true, readout: state.readout, event: ev || 'reink' };
  }
  if (action.type === 'remove') {
    if (!state.line.length) {
      return deny(state, 'The stick is empty — nothing to lift out.');
    }
    const i = state.line.pop();
    state.used[i] = false;
    state.removals++;
    state.readout = `${level.tray[i].glyph} lifts back into the case.`;
    return { ok: true, readout: state.readout, event: 'remove', sort: i };
  }
  if (action.type === 'proof') {
    const pic = lineOf(level, state);
    if (!pic.full) {
      return deny(state,
        `The proof is pulled short: ${pic.width} of ${level.measure} units set. Fill the measure first.`);
    }
    state.proofs++;
    if (level.rules.worn) {
      for (const i of state.line) state.wear[i]++;
    }
    const holds = pic.fault <= level.tolerance;
    const faults = [];
    if (pic.ink < pic.target) {
      faults.push(`ink too light (${pic.ink} against ${pic.target})`);
    } else if (pic.ink > pic.target) {
      faults.push(`ink too heavy (${pic.ink} against ${pic.target})`);
    }
    if (pic.clashes) {
      faults.push(`${pic.clashes} clashing face${pic.clashes > 1 ? 's' : ''} (+${pic.clashFault} fault)`);
    }
    state.lastProof = {
      fault: pic.fault, ink: pic.ink, target: pic.target,
      clashes: pic.clashes, holds,
      line: [...state.line],
    };
    if (holds) {
      state.status = 'proved';
      state.rank = rankFor(level, pic.fault);
      state.readout =
        `The proof holds — fault ${pic.fault} of ${level.tolerance} allowed. Rank ${state.rank}.`;
      return { ok: true, readout: state.readout, event: 'proved',
        proof: state.lastProof };
    }
    state.readout =
      `The proof faults at ${pic.fault} (tolerance ${level.tolerance}): ${faults.join('; ')}. Mend the line and pull again.` +
      (level.rules.worn
        ? ` The line's sorts are now worn (-1 ink each); mending may want fresh sorts.`
        : '');
    return { ok: true, readout: state.readout, event: 'faulted',
      proof: state.lastProof };
  }
  if (action.type !== 'set') {
    return deny(state, 'That is not compositor’s work.');
  }
  const i = action.sort;
  if (i === null || i === undefined || i < 0 || i >= level.tray.length) {
    return deny(state, 'Choose a sort from the case first.');
  }
  if (state.used[i]) {
    return deny(state, `${level.tray[i].glyph} is already set in the stick.`);
  }
  const pic = lineOf(level, state);
  const sort = level.tray[i];
  if (sort.width > pic.room) {
    return deny(state,
      `${sort.glyph} is ${sort.width} units wide and only ${pic.room} remain — it would overfill the measure.`);
  }
  state.line.push(i);
  state.used[i] = true;
  const ev = spendTurn(level, state);
  const now = lineOf(level, state);
  state.readout = ev === 'pied'
    ? piedReadout(level)
    : now.full
      ? `${sort.glyph} fills the measure. Pull a proof (Enter) when the ink and faces please you.`
      : `${sort.glyph} set — ${now.width} of ${level.measure} units, ink ${now.ink} against ${now.target}.`;
  return { ok: true, readout: state.readout, event: ev || 'set', sort: i };
}
