// The Compositor's Stone v0.4.0 — solver certification + bot gates.
// The solver searches set-sequences (memoised on used-mask + last
// sort, pruned by the measure) and certifies each job solvable at
// par with a best fault; a second pass counts distinct holding
// lines. At M4 an action solver re-runs VII-XII under the live
// rules (effective ink incl. pied damage, target drift by sets,
// as-set vs re-ink-before-proof) for the ablation table. Greedy
// one-strategy bots (widest-first, narrowest-first, tray order,
// ink-greedy pace) and seeded random bots must fail under the
// shipped rules; no-input must fail.
import {
  LEVELS, createState, applyAction, lineOf, rankFor, sortInk,
} from '../physics.js';

let passed = 0, failed = 0;
function check(name, cond, extra) {
  if (cond) { passed++; console.log('  PASS ' + name); }
  else { failed++; console.error('  FAIL ' + name + (extra !== undefined ? ' — ' + extra : '')); }
}

// Best fault over all legal set-sequences, with the sort count of
// the best line (par) and one best line itself. DP over
// (mask, last) keeping, per clash count, the fewest sorts — width
// and ink are functions of the mask alone. opts carry the live
// rules for the M4 action solver: targetForPop(pop) is the ink
// target after that many settings (drying drift; constant when
// re-inked), pied {damaged, damageInk, atTurn} subtracts the
// damage once the drop has landed (pop >= atTurn). Worn sorts do
// not tax the first proof, so VII's first-proof numbers equal
// sealed by construction — the wear ablation is the re-proof.
function solve(level, opts = {}) {
  const n = level.tray.length, N = 1 << n;
  const W = new Int16Array(N), I = new Int16Array(N), pop = new Int8Array(N);
  for (let m = 1; m < N; m++) {
    const b = 31 - Math.clz32(m & -m), p = m ^ (1 << b);
    W[m] = W[p] + level.tray[b].width;
    I[m] = I[p] + level.tray[b].ink;
    pop[m] = pop[p] + 1;
  }
  const clash = (a, b) =>
    (level.tray[a].right + level.tray[b].left) === 'SS' ||
    (level.tray[a].right + level.tray[b].left) === 'RO' ||
    (level.tray[a].right + level.tray[b].left) === 'OR';
  // dp[mask*n+last] = Map clashCount -> {count, prevMask, prevLast}
  const dp = new Array(N * n).fill(null);
  for (let i = 0; i < n; i++) {
    if (level.tray[i].width <= level.measure) {
      dp[(1 << i) * n + i] = new Map([[0, { count: 1, prev: -1 }]]);
    }
  }
  for (let mask = 1; mask < N; mask++) {
    if (W[mask] >= level.measure) continue;
    for (let last = 0; last < n; last++) {
      const cur = dp[mask * n + last];
      if (!cur) continue;
      for (let i = 0; i < n; i++) {
        if ((mask >> i) & 1) continue;
        if (W[mask] + level.tray[i].width > level.measure) continue;
        const add = clash(last, i) ? 1 : 0;
        const idx = (mask | (1 << i)) * n + i;
        let d = dp[idx];
        if (!d) d = dp[idx] = new Map();
        for (const [c, v] of cur) {
          const e = d.get(c + add);
          if (!e) d.set(c + add, { count: v.count, prev: mask * n + last });
          else e.count += v.count;
        }
      }
    }
  }
  let bestFault = Infinity, bestPar = Infinity, bestAt = -1, bestClash = 0;
  let holdingLines = 0, exactLines = 0;
  let holdingPar = 0, sPar = 0, bestParFault = Infinity;
  let sealedHolding = 0, retainedHolding = 0, minPopExact = Infinity;
  for (let mask = 1; mask < N; mask++) {
    if (W[mask] !== level.measure) continue;
    if (pop[mask] < minPopExact) minPopExact = pop[mask];
    let ink = I[mask];
    if (opts.pied && pop[mask] >= opts.pied.atTurn &&
        ((mask >> opts.pied.damaged) & 1)) {
      ink -= opts.pied.damageInk;
    }
    const target = opts.targetForPop
      ? opts.targetForPop(pop[mask]) : level.inkTarget;
    for (let last = 0; last < n; last++) {
      const d = dp[mask * n + last];
      if (!d) continue;
      for (const [c, v] of d) {
        exactLines += v.count;
        const fault = Math.abs(ink - target) + c * level.clashPenalty;
        const sealedFault = Math.abs(I[mask] - level.inkTarget) +
          c * level.clashPenalty;
        if (sealedFault <= level.tolerance) {
          sealedHolding += v.count;
          if (fault <= level.tolerance) retainedHolding += v.count;
        }
        if (pop[mask] === level.par) {
          if (fault < bestParFault) bestParFault = fault;
          if (fault <= level.tolerance) holdingPar += v.count;
          if (fault <= level.tolerance * 0.25) sPar += v.count;
        }
        if (fault <= level.tolerance) {
          holdingLines += v.count;
          if (fault < bestFault ||
              (fault === bestFault && pop[mask] < bestPar)) {
            bestFault = fault; bestPar = pop[mask];
            bestAt = mask * n + last; bestClash = c;
          }
        }
      }
    }
  }
  // Reconstruct one best line by walking prev pointers. The prev
  // stored per (mask,last,clash) is the first predecessor seen;
  // clash counts along the walk are re-derived, so verify below
  // by replaying through the sim.
  const line = [];
  let at = bestAt, c = bestClash;
  while (at >= 0) {
    const last = at % n;
    line.unshift(last);
    const entry = dp[at] && dp[at].get(c);
    if (!entry || entry.prev < 0) break;
    const prevLast = entry.prev % n;
    if (clash(prevLast, last)) c--;
    at = entry.prev;
  }
  return { bestFault, bestPar, holdingLines, exactLines, line,
    holdingPar, sPar, bestParFault, sealedHolding, retainedHolding,
    minPopExact };
}

// One-strategy bots: each repeatedly sets one fitting sort by its
// single rule, then proofs if the measure filled. No removal, no
// second thought — that is the point.
function runBot(level, pick) {
  const st = createState(level);
  for (let guard = 0; guard < 40 && st.status === 'composing'; guard++) {
    const pic = lineOf(level, st);
    if (pic.full) { applyAction(level, st, { type: 'proof' }); break; }
    const fits = level.tray.map((s, i) => i)
      .filter((i) => !st.used[i] && level.tray[i].width <= pic.room);
    if (!fits.length) break;
    const i = pick(level, st, fits, pic);
    const r = applyAction(level, st, { type: 'set', sort: i });
    if (!r.ok) break;
  }
  return st;
}
const BOTS = {
  'widest-first': (level, st, fits) =>
    fits.reduce((a, b) => level.tray[b].width > level.tray[a].width ? b : a),
  'narrowest-first': (level, st, fits) =>
    fits.reduce((a, b) => level.tray[b].width < level.tray[a].width ? b : a),
  // Tray order follows the case as it sits — after pied type
  // swaps two places, this bot follows the swapped case.
  'tray-order': (level, st, fits) =>
    st.trayOrder.find((i) => fits.includes(i)),
  // Ink-greedy: keep effective ink on the proportional pace to
  // the current (possibly dried) target.
  'ink-greedy': (level, st, fits, pic) =>
    fits.reduce((a, b) => {
      const err = (i) => Math.abs(
        (pic.ink + sortInk(level, st, i)) -
        pic.target * (pic.width + level.tray[i].width) / level.measure);
      return err(b) < err(a) ? b : a;
    }),
};

function rng(seed) {
  let s = seed >>> 0;
  return () => {
    s = (s + 0x6D2B79F5) | 0;
    let t = Math.imul(s ^ (s >>> 15), 1 | s);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

// Random bot: shuffles the case, sets every sort that still fits
// in that order, proofs if full. 20000 seeded trials per job.
function randomRate(level, trials = 20000, seed = 6900 + level.n) {
  const rand = rng(seed);
  let wins = 0, full = 0;
  for (let t = 0; t < trials; t++) {
    const order = level.tray.map((_, i) => i);
    for (let i = order.length - 1; i > 0; i--) {
      const j = (rand() * (i + 1)) | 0;
      [order[i], order[j]] = [order[j], order[i]];
    }
    const st = createState(level);
    for (const i of order) applyAction(level, st, { type: 'set', sort: i });
    if (lineOf(level, st).full) {
      full++;
      applyAction(level, st, { type: 'proof' });
      if (st.status === 'proved') wins++;
    }
  }
  return { wins, full, pct: wins / trials * 100 };
}

console.log('bot: solver certification');
for (const level of LEVELS) {
  const s = solve(level);
  console.log(`  job ${level.n} ${level.name}: par ${s.bestPar}, ` +
    `best fault ${s.bestFault}, holding lines ${s.holdingLines} ` +
    `of ${s.exactLines} exact-fill lines, ` +
    `best line [${s.line.map((i) => level.tray[i].glyph).join(' ')}] ` +
    `tray indices [${s.line.join(',')}]`);
  check(`job ${level.n} solvable (best fault <= tolerance)`,
    s.bestFault <= level.tolerance, s.bestFault);
  check(`job ${level.n} best fault is 0 (S reachable)`, s.bestFault === 0);
  check(`job ${level.n} par matches level data (${level.par})`,
    s.bestPar === level.par, s.bestPar);
  check(`job ${level.n} holding lines exist but are a minority`,
    s.holdingLines > 0 && s.holdingLines < s.exactLines / 10,
    `${s.holdingLines}/${s.exactLines}`);
  // Replay the solver line through the real sim.
  const st = createState(level);
  for (const i of s.line) {
    const r = applyAction(level, st, { type: 'set', sort: i });
    check(`job ${level.n} solver set ${level.tray[i].glyph} legal`, r.ok, r.readout);
  }
  const liveFault = lineOf(level, st).fault;
  const r = applyAction(level, st, { type: 'proof' });
  check(`job ${level.n} sealed solver line proofs at par under shipped rules (fault ${liveFault})`,
    st.status === 'proved' && st.line.length === level.par &&
    st.rank === rankFor(level, liveFault), r.readout);
  if (level.n <= 7) {
    check(`job ${level.n} solver line still rank S live`,
      st.rank === 'S', st.rank);
  }
}

console.log('bot: M4 action solver + ablation (VII-XII, live rules)');
// Honest ablation note: raw holding-line counts RISE live on
// VIII-XII, because drift/damage shift the target toward the
// heavy exact-fill ink distribution — the systems tax the
// sealed solution shape (retention, S-at-par, best fault at
// par), not the raw count. The table prints all of it; the
// checks assert the tax where it actually lands.
console.log('  job | sealed best/hold/S-par | live as-set best/hold/S-par/retained | re-inked best/hold');
for (const level of LEVELS.slice(6)) {
  const sealed = solve(level);
  const liveOpts = {
    targetForPop: level.rules.drying
      ? (pop) => level.inkTarget +
        Math.floor(pop / level.drying.driftEvery) * level.drying.driftBy
      : null,
    pied: level.rules.pied ? level.pied : null,
  };
  const live = solve(level, liveOpts);
  const reinked = level.rules.drying ? solve(level, {
    targetForPop: () => level.inkTarget,
    // The re-ink turn itself can drop pied type.
    pied: level.rules.pied
      ? { ...level.pied, atTurn: level.pied.atTurn - 1 } : null,
  }) : null;
  console.log(`  job ${level.n} ${level.name}: sealed ${sealed.bestFault}/${sealed.holdingLines}/${sealed.sPar}` +
    ` | live ${live.bestFault}/${live.holdingLines}/${live.sPar}/${live.retainedHolding}` +
    (reinked ? ` | re-inked ${reinked.bestFault}/${reinked.holdingLines}` : '') +
    ` | live best line [${live.line.map((i) => level.tray[i].glyph).join(' ')}]`);
  if (level.rules.pied) {
    check(`job ${level.n} pied lands before any proof (atTurn ${level.pied.atTurn} < par ${level.par}, <= min sorts ${live.minPopExact})`,
      level.pied.atTurn < level.par &&
      level.pied.atTurn <= live.minPopExact);
  }
  check(`job ${level.n} live as-set solvable (best fault ${live.bestFault} <= tolerance)`,
    live.bestFault <= level.tolerance, live.bestFault);
  // Replay the live best line through the real sim, as set.
  const st = createState(level);
  for (const i of live.line) applyAction(level, st, { type: 'set', sort: i });
  const pic = lineOf(level, st);
  check(`job ${level.n} action-solver line fault matches sim (${live.bestFault})`,
    pic.full && pic.fault === live.bestFault, JSON.stringify(pic));
  applyAction(level, st, { type: 'proof' });
  check(`job ${level.n} action-solver line proofs live`,
    st.status === 'proved', st.readout);
  if (reinked) {
    check(`job ${level.n} re-inked solvable (best fault ${reinked.bestFault})`,
      reinked.bestFault <= level.tolerance, reinked.bestFault);
    const st2 = createState(level);
    for (const i of reinked.line) applyAction(level, st2, { type: 'set', sort: i });
    applyAction(level, st2, { type: 'reink' });
    const pic2 = lineOf(level, st2);
    check(`job ${level.n} re-inked solver line fault matches sim (${reinked.bestFault})`,
      pic2.full && pic2.fault === reinked.bestFault, JSON.stringify(pic2));
    applyAction(level, st2, { type: 'proof' });
    check(`job ${level.n} re-inked solver line proofs live`,
      st2.status === 'proved', st2.readout);
  }
  if (level.n === 7) {
    check('job VII first-proof live equals sealed (wear not yet accrued)',
      live.holdingLines === sealed.holdingLines &&
      live.bestFault === sealed.bestFault);
    // Wear ablation: re-proofing the best line faults by its
    // sort count (-1 ink per worn sort).
    const stw = createState(level);
    for (const i of sealed.line) applyAction(level, stw, { type: 'set', sort: i });
    applyAction(level, stw, { type: 'proof' });
    applyAction(level, stw, { type: 'reset' });
    for (const i of sealed.line) applyAction(level, stw, { type: 'set', sort: i });
    const rw = applyAction(level, stw, { type: 'proof' });
    check(`job VII re-proof of best line faults at ${sealed.line.length} (wear ablation)`,
      rw.event === 'faulted' && rw.proof.fault === sealed.line.length,
      rw.readout);
  }
  if (level.n === 8) {
    check('job VIII drying taxes sealed lines (retained < sealed holding)',
      live.retainedHolding < sealed.holdingLines,
      `${live.retainedHolding}/${sealed.holdingLines}`);
    check('job VIII re-inking restores sealed holding + best fault',
      reinked.holdingLines === sealed.holdingLines &&
      reinked.bestFault === sealed.bestFault);
  }
  if ([9, 11, 12].includes(level.n)) {
    check(`job ${level.n} live best fault higher than sealed (${live.bestFault} > ${sealed.bestFault})`,
      live.bestFault > sealed.bestFault);
  }
  if ([9, 10, 11, 12].includes(level.n)) {
    check(`job ${level.n} S-at-par lines taxed away live (${live.sPar} < ${sealed.sPar})`,
      live.sPar < sealed.sPar);
  }
  if (level.n === 10) {
    check('job X live best fault at par higher than sealed (1 > 0)',
      live.bestParFault > sealed.bestParFault,
      `${live.bestParFault}/${sealed.bestParFault}`);
  }
}

console.log('bot: one-strategy gates (shipped rules)');
for (const level of LEVELS) {
  for (const [name, pick] of Object.entries(BOTS)) {
    const st = runBot(level, pick);
    const pic = lineOf(level, st);
    console.log(`  job ${level.n} ${name}: ${st.status}, ` +
      `width ${pic.width}/${level.measure}, fault ${pic.fault}, ` +
      `line [${st.line.map((i) => level.tray[i].glyph).join(' ')}]`);
    // Job IX pied retune (M4): damage moved ESTATE -> OFFER
    // (ink 3 to 1) after ESTATE damage rescued ink-greedy
    // (fault 4 sealed to 2 live, held); ink-greedy now faults
    // at 5 live, so every one-strategy bot fails every job.
    check(`job ${level.n} ${name} bot fails`, st.status !== 'proved');
  }
  const idle = createState(level);
  check(`job ${level.n} no-input bot fails`,
    idle.status === 'composing' && idle.line.length === 0);
}

console.log('bot: seeded random gates');
for (const level of LEVELS) {
  const r = randomRate(level);
  console.log(`  job ${level.n} random: ${r.wins}/20000 holds ` +
    `(${r.pct.toFixed(2)}%), measure filled ${r.full} times`);
  check(`job ${level.n} random clear rate <= 1%`, r.pct <= 1, r.pct.toFixed(2));
}

console.log(`bot: ${passed} passed, ${failed} failed`);
process.exit(failed ? 1 : 0);
