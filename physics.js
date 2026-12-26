// The Compositor's Stone v0.1.0 — pure deterministic sim.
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
// Depth systems, bound here behind per-job rules flags and SEALED
// at M1 (unsealed at M4, taught one at a time: worn sorts VII,
// ink drying VIII, pied type IX, all three combined X-XII).
// Jobs I-III keep them sealed so the measure/ink/face lesson
// lands first; their data rides in every job definition and the
// shop shows the tells subtly (a worn sort's dull face, the ink
// stone's sheen, one sort sitting crooked in the case):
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

export const VERSION = '0.1.0';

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
      ? 'A sort drops in the case — pied type! Two places have swapped, and one sort is damaged.'
      : 'You let the lamp burn a moment. Nothing is set.';
    return { ok: true, readout: state.readout, event: ev || 'wait' };
  }
  if (action.type === 'reink') {
    if (!level.rules.drying) {
      return deny(state,
        'Re-inking is sealed until Job VIII. The stone is fresh yet.');
    }
    state.inkAge = 0;
    const ev = spendTurn(level, state);
    state.inkAge = 0;
    state.readout = 'The brayer rolls the stone glossy again.';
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
      `The proof faults at ${pic.fault} (tolerance ${level.tolerance}): ${faults.join('; ')}. Mend the line and pull again.`;
    return { ok: true, readout: state.readout, event: 'faulted',
      proof: state.lastProof };
  }
  if (action.type !== 'set') {
    return deny(state, 'That is not compositor\u2019s work.');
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
    ? 'A sort drops in the case — pied type! Two places have swapped, and one sort is damaged.'
    : now.full
      ? `${sort.glyph} fills the measure. Pull a proof (Enter) when the ink and faces please you.`
      : `${sort.glyph} set — ${now.width} of ${level.measure} units, ink ${now.ink} against ${now.target}.`;
  return { ok: true, readout: state.readout, event: ev || 'set', sort: i };
}
