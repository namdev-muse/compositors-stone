// The Compositor's Stone v0.2.0 — solver certification + bot gates.
// The solver searches set-sequences (memoised on used-mask + last
// sort, pruned by the measure) and certifies each job solvable at
// par with a best fault; a second pass counts distinct holding
// lines. Greedy one-strategy bots (widest-first, narrowest-first,
// tray order, ink-greedy pace) and seeded random bots must fail;
// no-input must fail.
import {
  LEVELS, createState, applyAction, lineOf,
} from '../physics.js';

let passed = 0, failed = 0;
function check(name, cond, extra) {
  if (cond) { passed++; console.log('  PASS ' + name); }
  else { failed++; console.error('  FAIL ' + name + (extra !== undefined ? ' — ' + extra : '')); }
}

// Best fault over all legal set-sequences, with the sort count of
// the best line (par) and one best line itself. DP over
// (mask, last) keeping, per clash count, the fewest sorts — width
// and ink are functions of the mask alone.
function solve(level) {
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
  for (let mask = 1; mask < N; mask++) {
    if (W[mask] !== level.measure) continue;
    for (let last = 0; last < n; last++) {
      const d = dp[mask * n + last];
      if (!d) continue;
      for (const [c, v] of d) {
        exactLines += v.count;
        const fault = Math.abs(I[mask] - level.inkTarget) +
          c * level.clashPenalty;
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
  return { bestFault, bestPar, holdingLines, exactLines, line };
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
  'tray-order': (level, st, fits) => fits[0],
  // Ink-greedy: keep ink on the proportional pace to the target.
  'ink-greedy': (level, st, fits, pic) =>
    fits.reduce((a, b) => {
      const err = (i) => Math.abs(
        (pic.ink + level.tray[i].ink) -
        level.inkTarget * (pic.width + level.tray[i].width) / level.measure);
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
  const r = applyAction(level, st, { type: 'proof' });
  check(`job ${level.n} solver line proofs at par, rank S`,
    st.status === 'proved' && st.rank === 'S' &&
    st.line.length === level.par, r.readout);
}

console.log('bot: one-strategy gates');
for (const level of LEVELS) {
  for (const [name, pick] of Object.entries(BOTS)) {
    const st = runBot(level, pick);
    const pic = lineOf(level, st);
    console.log(`  job ${level.n} ${name}: ${st.status}, ` +
      `width ${pic.width}/${level.measure}, fault ${pic.fault}, ` +
      `line [${st.line.map((i) => level.tray[i].glyph).join(' ')}]`);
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
