// The Compositor's Stone v0.5.1 — sim smoke tests: set/remove/
// reset/proof rules, named free denials, fault arithmetic, ranks,
// and the depth systems unsealed at M4 (worn sorts VII, ink
// drying VIII, pied type IX, all three X-XII) exercised on the
// shipped job data, plus bound-system copies for I-VI.
import {
  VERSION, LEVELS, FACE_NAMES, CLASH_PAIRS, facesClash,
  createState, applyAction, lineOf, legalSorts, rankFor,
  sortInk, inkTargetNow,
} from '../physics.js';

let passed = 0, failed = 0;
function check(name, cond, extra) {
  if (cond) { passed++; console.log('  PASS ' + name); }
  else { failed++; console.error('  FAIL ' + name + (extra !== undefined ? ' — ' + extra : '')); }
}
const L1 = LEVELS[0], L2 = LEVELS[1], L3 = LEVELS[2];
const set = (level, st, i) => applyAction(level, st, { type: 'set', sort: i });
const proof = (level, st) => applyAction(level, st, { type: 'proof' });

check('version 0.5.1', VERSION === '0.5.1', VERSION);
check('twelve jobs', LEVELS.length === 12);
check('job names', L1.name === 'The Playbill' &&
  L2.name === 'The Broadside' && L3.name === 'The Colophon' &&
  LEVELS[3].name === 'The Handbill' &&
  LEVELS[4].name === 'The Almanac' &&
  LEVELS[5].name === 'The Gazette' &&
  LEVELS[6].name === 'The Ballad Sheet' &&
  LEVELS[7].name === 'The Trade Card' &&
  LEVELS[8].name === 'The Auction Bill' &&
  LEVELS[9].name === 'The Night Edition' &&
  LEVELS[10].name === 'The Funeral Card' &&
  LEVELS[11].name === 'The Masterwork');
check('face names cover F/R/S/O',
  ['F', 'R', 'S', 'O'].every((f) => FACE_NAMES[f]));
check('clash pairs SS/RO/OR',
  CLASH_PAIRS.join(',') === 'SS,RO,OR');
check('facesClash spur-spur', facesClash('S', 'S'));
check('facesClash round-open both ways',
  facesClash('R', 'O') && facesClash('O', 'R'));
check('facesClash flat never bites',
  !facesClash('F', 'S') && !facesClash('S', 'F') && !facesClash('R', 'R'));
for (const level of LEVELS) {
  check(`job ${level.n} sorts well-formed`,
    level.tray.every((s) => s.glyph && s.width > 0 && s.ink >= 0 &&
      FACE_NAMES[s.left] && FACE_NAMES[s.right]));
  check(`job ${level.n} glyphs unique`,
    new Set(level.tray.map((s) => s.glyph)).size === level.tray.length);
  const wantRules = level.n < 7
    ? { worn: false, drying: false, pied: false }
    : level.n === 7 ? { worn: true, drying: false, pied: false }
    : level.n === 8 ? { worn: false, drying: true, pied: false }
    : level.n === 9 ? { worn: false, drying: false, pied: true }
    : { worn: true, drying: true, pied: true };
  check(`job ${level.n} depth data present, rules as unsealed`,
    level.worn.wearPerProof > 0 && level.drying.driftEvery > 0 &&
    level.pied.atTurn > 0 &&
    level.rules.worn === wantRules.worn &&
    level.rules.drying === wantRules.drying &&
    level.rules.pied === wantRules.pied,
    JSON.stringify(level.rules));
  check(`job ${level.n} hint teaches at first contact`,
    typeof level.hint === 'string' && level.hint.length > 40);
}

// Setting, line picture, removal, reset.
{
  const st = createState(L1);
  check('fresh state composing, empty', st.status === 'composing' &&
    st.line.length === 0 && st.turn === 0);
  check('legalSorts offers whole tray at start',
    legalSorts(L1, st).length === L1.tray.length);
  const r = set(L1, st, 5); // DOORS 5/3 R|S
  check('set DOORS ok', r.ok && st.line.length === 1 && st.turn === 1, r.readout);
  let pic = lineOf(L1, st);
  check('line width/ink after DOORS', pic.width === 5 && pic.ink === 3 &&
    pic.room === 23 && !pic.full, JSON.stringify(pic));
  set(L1, st, 8); // OPEN 4/3 O|R — S|O no clash
  pic = lineOf(L1, st);
  check('S|O neighbour no clash', pic.clashes === 0 && pic.width === 9);
  set(L1, st, 0); // CONCERT 3/7 O|F — R|O clash
  pic = lineOf(L1, st);
  check('R|O neighbour clashes', pic.clashes === 1 &&
    pic.clashAt[0] === 1 && pic.clashFault === L1.clashPenalty);
  check('fault = ink fault + clash fault',
    pic.fault === pic.inkFault + pic.clashFault &&
    pic.inkFault === Math.abs(pic.ink - L1.inkTarget));
  const rm = applyAction(L1, st, { type: 'remove' });
  check('remove lifts last sort free', rm.ok && st.line.length === 2 &&
    !st.used[0] && st.removals === 1 && st.turn === 3, rm.readout);
  const rs = applyAction(L1, st, { type: 'reset' });
  check('reset empties stick, counts reset', rs.ok &&
    st.line.length === 0 && st.resets === 1 && st.status === 'composing');
  const rm2 = applyAction(L1, st, { type: 'remove' });
  check('remove from empty denied by name', !rm2.ok &&
    /nothing to lift/.test(rm2.readout), rm2.readout);
}

// Named free denials cost nothing.
{
  const st = createState(L1);
  let r = set(L1, st, null);
  check('set nothing denied', !r.ok && /Choose a sort/.test(r.readout));
  r = set(L1, st, 99);
  check('set out-of-tray denied', !r.ok && st.line.length === 0);
  set(L1, st, 5);
  const turn = st.turn;
  r = set(L1, st, 5);
  check('already-set denied by name, free', !r.ok &&
    /already set/.test(r.readout) && st.turn === turn &&
    st.line.length === 1, r.readout);
  // Fill to 23, then PLAYBILL (7) would overfill.
  for (const i of [8, 6, 7, 1]) set(L1, st, i); // 5+4+5+5+4=23
  check('line at 23 of 28', lineOf(L1, st).width === 23);
  r = set(L1, st, 4);
  check('overfill denied by name, free', !r.ok &&
    /overfill the measure/.test(r.readout) &&
    lineOf(L1, st).width === 23, r.readout);
  check('legalSorts excludes overfilling and used sorts',
    !legalSorts(L1, st).includes(4) && !legalSorts(L1, st).includes(5));
  r = proof(L1, st);
  check('proof pulled short denied by name, free', !r.ok &&
    /pulled short/.test(r.readout) && st.proofs === 0 &&
    st.status === 'composing', r.readout);
  r = applyAction(L1, st, { type: 'dance' });
  check('unknown action denied', !r.ok && /not compositor/.test(r.readout));
}

// Faulted proof names its faults and keeps the line to mend;
// mended line then holds.
{
  const st = createState(L1);
  // Tray-order line: full measure, ink far too heavy, clashes.
  for (const i of [0, 1, 2, 3, 4, 5]) set(L1, st, i);
  check('tray line fills measure', lineOf(L1, st).full);
  const r = proof(L1, st);
  check('faulted proof reported', r.ok && r.event === 'faulted' &&
    st.status === 'composing' && st.proofs === 1, r.readout);
  check('fault names heavy ink', /ink too heavy/.test(r.readout), r.readout);
  check('fault names clashing faces', /clashing face/.test(r.readout), r.readout);
  check('lastProof recorded', st.lastProof && !st.lastProof.holds &&
    st.lastProof.fault > L1.tolerance);
  check('line stays set to mend', st.line.length === 6);
  applyAction(L1, st, { type: 'reset' });
  // Solver line (bot.js): SEVEN OPEN TONIGHT DOORS SHARP DUSK.
  for (const i of [7, 8, 6, 5, 3, 1]) set(L1, st, i);
  const pic = lineOf(L1, st);
  check('solver line fault 0 at par', pic.fault === 0 &&
    st.line.length === L1.par, JSON.stringify(pic));
  const r2 = proof(L1, st);
  check('proof holds, rank S', r2.event === 'proved' &&
    st.status === 'proved' && st.rank === 'S', r2.readout);
  const r3 = set(L1, st, 0);
  check('setting after proof holds denied', !r3.ok &&
    /already holds/.test(r3.readout), r3.readout);
  check('legalSorts empty after proof', legalSorts(L1, st).length === 0);
}

// Light-ink fault naming (job 3 light line, wrong faces).
{
  const thirsty = { ...L3, inkTarget: 30 };
  const st = createState(thirsty);
  for (const i of [11, 8, 12, 9, 3, 4, 2]) set(thirsty, st, i);
  const pic = lineOf(thirsty, st);
  check('light-line fixture is full and light',
    pic.full && pic.ink < pic.target, JSON.stringify(pic));
  const r = proof(thirsty, st);
  check('fault names light ink', /ink too light/.test(r.readout), r.readout);
}

// Ranks deterministic on fault vs tolerance.
check('rank S at 25% of tolerance', rankFor(L1, 1) === 'S' && rankFor(L2, 0) === 'S');
check('rank A at 60% of tolerance', rankFor(L1, 2) === 'A' && rankFor(L2, 1) === 'A');
check('rank B holds at tolerance', rankFor(L1, 4) === 'B' && rankFor(L2, 3) === 'B');

// Wait + sealed re-ink denial.
{
  const st = createState(L1);
  const r = applyAction(L1, st, { type: 'wait' });
  check('wait spends a turn', r.ok && st.turn === 1);
  const r2 = applyAction(L1, st, { type: 'reink' });
  check('re-ink sealed denial named, free', !r2.ok &&
    /sealed until Job VIII/.test(r2.readout) && st.turn === 1, r2.readout);
  check('sealed systems do not bind: target steady, ink full',
    inkTargetNow(L1, st) === L1.inkTarget && sortInk(L1, st, 0) === L1.tray[0].ink);
}

// Sealed systems BOUND: unsealed copies behave as designed (M4).
{
  const wornLevel = { ...L1, rules: { worn: true, drying: false, pied: false } };
  const st = createState(wornLevel);
  for (const i of [7, 8, 6, 5, 3, 1]) set(wornLevel, st, i);
  const before = lineOf(wornLevel, st).ink;
  proof(wornLevel, st); // holds; sorts wear
  check('worn: proof wears set sorts', st.wear[7] === 1 && st.wear[0] === 0);
  check('worn: effective ink drops per proof',
    sortInk(wornLevel, st, 7) === L1.tray[7].ink - L1.worn.wearPerProof &&
    lineOf(wornLevel, st).ink === before - 6);
  const sealed = createState(L1);
  for (const i of [7, 8, 6, 5, 3, 1]) set(L1, sealed, i);
  proof(L1, sealed);
  check('worn sealed: no wear accrues', sealed.wear.every((w) => w === 0));
}
{
  const dryLevel = { ...L1, rules: { worn: false, drying: true, pied: false } };
  const st = createState(dryLevel);
  for (let k = 0; k < L1.drying.driftEvery; k++) {
    applyAction(dryLevel, st, { type: 'wait' });
  }
  check('drying: target drifts after driftEvery turns',
    inkTargetNow(dryLevel, st) === L1.inkTarget + L1.drying.driftBy,
    String(inkTargetNow(dryLevel, st)));
  const r = applyAction(dryLevel, st, { type: 'reink' });
  check('drying: re-ink resets drift', r.ok &&
    inkTargetNow(dryLevel, st) === L1.inkTarget, r.readout);
}
{
  const piedLevel = { ...L1, rules: { worn: false, drying: false, pied: true } };
  const st = createState(piedLevel);
  let ev = null;
  for (let k = 0; k < L1.pied.atTurn; k++) {
    ev = applyAction(piedLevel, st, { type: 'wait' });
  }
  check('pied: drops on scheduled turn, named', ev.event === 'pied' &&
    /pied type/.test(ev.readout), ev.readout);
  check('pied: readout names swapped + damaged glyphs and ink loss',
    /CONCERT and SEATS swap places/.test(ev.readout) &&
    /PLAYBILL is damaged \(ink 6 to 4, -2\)/.test(ev.readout),
    ev.readout);
  const [a, b] = L1.pied.swap;
  check('pied: tray places swapped',
    st.trayOrder.indexOf(a) === b && st.trayOrder.indexOf(b) === a);
  check('pied: damaged sort loses ink',
    sortInk(piedLevel, st, L1.pied.damaged) ===
      L1.tray[L1.pied.damaged].ink - L1.pied.damageInk);
  const ev2 = applyAction(piedLevel, st, { type: 'wait' });
  check('pied: drops only once', ev2.event === 'wait');
  // Reset keeps the pied case (the case does not un-drop).
  applyAction(piedLevel, st, { type: 'reset' });
  check('pied: reset keeps swapped case + damage',
    st.piedDone && st.trayOrder.indexOf(a) === b &&
    st.damaged[L1.pied.damaged] === L1.pied.damageInk);
}


// M2 jobs: sawtooth shapes + the Almanac tray trap and its mend.
{
  const L4 = LEVELS[3], L5 = LEVELS[4], L6 = LEVELS[5];
  check('sawtooth tolerances IV rest 4, V/VI spike 2',
    L4.tolerance === 4 && L5.tolerance === 2 && L6.tolerance === 2);
  check('pars IV 6, V 7, VI 8',
    L4.par === 6 && L5.par === 7 && L6.par === 8);
  // Setting straight down the Almanac tray fills the measure and
  // faults at 3 (WEATHER too heavy where CLEAR belongs).
  const st = createState(L5);
  for (const i of [0, 1, 2, 3, 4, 5, 6]) set(L5, st, i);
  const pic = lineOf(L5, st);
  check('almanac tray order fills, faults at 3',
    pic.full && pic.fault === 3 && pic.clashes === 0,
    JSON.stringify(pic));
  const r = proof(L5, st);
  check('almanac tray proof faults, names heavy ink',
    r.event === 'faulted' && /ink too heavy/.test(r.readout), r.readout);
  // One lift, one set: the mend holds at fault 0.
  applyAction(L5, st, { type: 'remove' });
  set(L5, st, 7); // CLEAR
  const r2 = proof(L5, st);
  check('almanac one-sort mend holds rank S',
    r2.event === 'proved' && st.rank === 'S' &&
    st.line.length === L5.par, r2.readout);
  // Gazette heavy sorts are poison in pairs: the two lightest
  // heavy decoys plus the six lightest other sorts already ink
  // past target + tolerance.
  const heavy = L6.tray.filter((t) => t.ink >= 6);
  check('gazette five heavy decoys', heavy.length === 5);
  const lightInks = L6.tray.filter((t) => t.ink < 6)
    .map((t) => t.ink).sort((a, b) => a - b);
  const pairFloor = heavy.map((t) => t.ink).sort((a, b) => a - b)
    .slice(0, 2).reduce((a, b) => a + b, 0) +
    lightInks.slice(0, 6).reduce((a, b) => a + b, 0);
  check('gazette heavy pair cannot hold',
    pairFloor > L6.inkTarget + L6.tolerance, String(pairFloor));
}


// M4 jobs VII-XII: unsealed in the shipped data (VII worn,
// VIII drying, IX pied, X-XII all three). Each par line from
// tests/bot.js is replayed through the shipped rules and must
// hold at the exact fault certified at M3.
{
  const LINES = {
    7: [6, 12, 10, 8, 3, 4, 1],        // TUNE CAROL LYRIC HARPER LAMENT REFRAIN VERSE
    8: [12, 11, 8, 9, 7, 5, 1],        // CHANDLER TANNER JOINER POTTER SADDLER DYER TAILOR
    9: [12, 10, 3, 5, 11, 9, 0],       // TITLE MEADOW BIDDER OFFER COTTAGE TENANT ESTATE
    10: [12, 8, 9, 7, 5, 2, 4, 0],     // NIGHT LANTERN CARRIER MIDNIGHT COPY PRESS WIRE EXTRA
    11: [8, 11, 5, 4, 3, 10, 2, 0],    // BELL EPITAPH HEARSE CHAPEL PSALM SERMON VIGIL REQUIEM
    12: [7, 10, 11, 5, 4, 3, 8, 6, 1], // FRISKET GAUGE RULE COMPOSE MEASURE PROOF INK QUOIN LETTER
  };
  // Fault of the par line as set under live rules, and after
  // re-inking the stone (VIII/X/XI/XII; VII/IX have no drying).
  const FAULT = { 7: [0, null], 8: [2, 0], 9: [2, null],
    10: [1, 0], 11: [2, 1], 12: [2, 1] };
  check('pars VII-IX 7, X-XI 8, XII 9',
    LEVELS[6].par === 7 && LEVELS[7].par === 7 &&
    LEVELS[8].par === 7 && LEVELS[9].par === 8 &&
    LEVELS[10].par === 8 && LEVELS[11].par === 9);
  check('tolerances VII-IX 3, X-XII 2',
    LEVELS.slice(6, 9).every((l) => l.tolerance === 3) &&
    LEVELS.slice(9).every((l) => l.tolerance === 2));
  for (const lv of LEVELS.slice(6)) {
    const live = lv; // shipped rules, unsealed at M4
    const st = createState(live);
    for (const i of LINES[lv.n]) set(live, st, i);
    const pic = lineOf(live, st);
    check(`job ${lv.n} par line holds under shipped rules (fault ${FAULT[lv.n][0]})`,
      pic.full && pic.fault === FAULT[lv.n][0] &&
      pic.fault <= lv.tolerance, JSON.stringify(pic));
    const r = proof(live, st);
    check(`job ${lv.n} shipped-rules proof holds at par`,
      r.event === 'proved' && st.line.length === lv.par, r.readout);
    if (FAULT[lv.n][1] !== null) {
      const st2 = createState(live);
      for (const i of LINES[lv.n]) set(live, st2, i);
      applyAction(live, st2, { type: 'reink' });
      const pic2 = lineOf(live, st2);
      check(`job ${lv.n} re-inked par line fault ${FAULT[lv.n][1]}`,
        pic2.fault === FAULT[lv.n][1], JSON.stringify(pic2));
      proof(live, st2);
      check(`job ${lv.n} re-inked proof holds`,
        st2.status === 'proved', st2.readout);
    }
  }
  // Pied drops land during the par lines of IX-XII and swap the
  // recorded places; drying drift is what the fault above pays.
  const ix = LEVELS[8];
  const stIx = createState(ix);
  let piedEv = null;
  for (const i of LINES[9]) {
    const r = set(ix, stIx, i);
    if (r.event === 'pied') piedEv = r;
  }
  check('job IX pied dropped, AUCTION/COTTAGE swapped, OFFER damaged',
    stIx.piedDone && stIx.trayOrder.indexOf(7) === 11 &&
    stIx.trayOrder.indexOf(11) === 7 &&
    sortInk(ix, stIx, 5) === LEVELS[8].tray[5].ink - 2 &&
    sortInk(ix, stIx, 5) === 1 &&
    sortInk(ix, stIx, 0) === LEVELS[8].tray[0].ink);
  check('job IX pied readout names AUCTION/COTTAGE/OFFER ink 3 to 1',
    piedEv && /AUCTION and COTTAGE swap places/.test(piedEv.readout) &&
    /OFFER is damaged \(ink 3 to 1, -2\)/.test(piedEv.readout),
    piedEv && piedEv.readout);

  // VII wear tax: the par line holds fault 0, then the SAME
  // line re-set and re-proofed faults at exactly 7 (seven
  // sorts, -1 ink each, ink 11 against 18). Reset does not
  // un-wear the case.
  const vii = LEVELS[6];
  const st7 = createState(vii);
  for (const i of LINES[7]) set(vii, st7, i);
  const first = proof(vii, st7);
  check('job VII par line first proof holds fault 0',
    first.event === 'proved' && first.proof.fault === 0, first.readout);
  applyAction(vii, st7, { type: 'reset' });
  check('job VII reset preserves wear',
    LINES[7].every((i) => st7.wear[i] === 1));
  for (const i of LINES[7]) set(vii, st7, i);
  const wornPic = lineOf(vii, st7);
  check('job VII worn par line ink 11, fault 7',
    wornPic.ink === 11 && wornPic.fault === 7, JSON.stringify(wornPic));
  const second = proof(vii, st7);
  check('job VII second proof of same line faults at 7 (wear tax)',
    second.event === 'faulted' && second.proof.fault === 7,
    second.readout);
  check('job VII faulted readout teaches worn mend',
    /now worn \(-1 ink each\); mending may want fresh sorts/.test(second.readout),
    second.readout);
  // Mend after the faulted re-proof (par sorts now wear 2):
  // no single-sort swap in place holds, but a fresh-heavy
  // line does — VERSE CHORUS TUNE BALLAD HARPER CAROL SONG,
  // fault 1 through the worn case. Solver-free replay.
  let swapHolds = 0;
  LINES[7].forEach((orig, pos) => {
    vii.tray.forEach((cand, ci) => {
      if (LINES[7].includes(ci) || cand.width !== vii.tray[orig].width) return;
      const trial = createState(vii);
      trial.wear = [...st7.wear];
      trial.line = LINES[7].map((v, k) => (k === pos ? ci : v));
      trial.line.forEach((i) => { trial.used[i] = true; });
      if (lineOf(vii, trial).fault <= vii.tolerance) swapHolds++;
    });
  });
  check('job VII no single-sort in-place swap mends the twice-worn line',
    swapHolds === 0, String(swapHolds));
  applyAction(vii, st7, { type: 'reset' });
  for (const i of [1, 2, 6, 7, 8, 12, 9]) set(vii, st7, i);
  const mendPic = lineOf(vii, st7);
  check('job VII fresh-heavy mend line fault 1 through worn case',
    mendPic.full && mendPic.fault === 1, JSON.stringify(mendPic));
  const mend = proof(vii, st7);
  check('job VII mend proof holds',
    mend.event === 'proved' && st7.status === 'proved', mend.readout);
  // Re-ink denied on VII (drying sealed until VIII), free.
  const st7b = createState(vii);
  const denied = applyAction(vii, st7b, { type: 'reink' });
  check('job VII re-ink denied by name, free',
    !denied.ok && /sealed until Job VIII/.test(denied.readout) &&
    st7b.turn === 0, denied.readout);
  // Re-ink denied on IX names the real reason (no drying binds).
  const st9b = createState(LEVELS[8]);
  const denied9 = applyAction(LEVELS[8], st9b, { type: 'reink' });
  check('job IX re-ink denial accurate (no drying binds)',
    !denied9.ok && /No drying binds/.test(denied9.readout) &&
    st9b.turn === 0, denied9.readout);

  // VIII drying tax, explicit: par line fault 2 as set after
  // the target drifts +2, fault 0 re-inked before proofing.
  const viii = LEVELS[7];
  const st8 = createState(viii);
  for (const i of LINES[8]) set(viii, st8, i);
  check('job VIII target dried +2 across seven settings',
    inkTargetNow(viii, st8) === viii.inkTarget + 2 &&
    lineOf(viii, st8).fault === 2, JSON.stringify(lineOf(viii, st8)));
  const re = applyAction(viii, st8, { type: 'reink' });
  check('job VIII re-ink before proof restores fault 0',
    re.ok && /re-inked|glossy/.test(re.readout) &&
    lineOf(viii, st8).fault === 0, re.readout);
  const p8 = proof(viii, st8);
  check('job VIII re-inked proof holds rank S',
    p8.event === 'proved' && st8.rank === 'S', p8.readout);
}

console.log(`smoke: ${passed} passed, ${failed} failed`);
process.exit(failed ? 1 : 0);
