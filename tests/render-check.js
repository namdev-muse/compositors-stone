// The Compositor's Stone v0.3.0 — headless render check:
// proof-sheet menu over the live shop, keyboard playthrough of
// Job I at par, named denials, faulted proof, pause/settings
// wiring, deep links, size sweep (1280x720 / 2560x1080 /
// 1080x2340) with screenshots for the eye.
import fs from 'node:fs';
import path from 'node:path';
import { launchGame, makeChecker, GAME_DIR } from './browser-harness.js';

const { check, summary } = makeChecker('render-check');
const SHOTS = path.join(GAME_DIR, 'docs', 'screenshots');

async function shotCheck(game, file) {
  const ok = await game.shot(file);
  const size = ok && fs.existsSync(file) ? fs.statSync(file).size : 0;
  check(`screenshot ${path.basename(file)} captured (${size} bytes)`, ok && size > 20000);
}

const game = await launchGame({ width: 1280, height: 720 });
const { page } = game;
const state = () => page.evaluate(() => window.__compositor.state());
const press = async (k, ms = 230) => {
  await page.keyboard.press(k);
  await page.waitForTimeout(ms);
};

try {
  await game.goto('?unlock=1');
  let s = await state();
  check('hook reports version 0.3.0', s.version === '0.3.0', s.version);
  check('menu first', s.screen === 'menu', s.screen);
  check('menu title visible', await page.locator('.title').isVisible());
  check('twelve job cards', s.jobCards === 12, String(s.jobCards));
  check('menu fits 12 cards without scroll',
    await page.evaluate(() => {
      const b = document.querySelector('.board');
      const cards = [...document.querySelectorAll('.job-card')];
      return b.scrollHeight <= b.clientHeight + 1 &&
        cards.every((c) => {
          const r = c.getBoundingClientRect();
          return r.top >= 0 && r.bottom <= innerHeight;
        });
    }));
  check('menu chips sealed (4)',
    await page.locator('#menu-chips .chip.sealed').count() === 4);
  await page.waitForTimeout(700);
  await shotCheck(game, path.join(SHOTS, 'menu-1280x720.png'));

  // Start Job I from its card; proof pulled short is denied free.
  await page.locator('.job-card').first().click();
  await page.waitForTimeout(500);
  s = await state();
  check('job I starts in play', s.screen === 'play' && s.level === 1, JSON.stringify(s));
  check('sealed chips in HUD', s.sealedChips === 3, String(s.sealedChips));
  check('tray shows 11 sorts', s.trayCards === 11, String(s.trayCards));
  await press('Enter');
  s = await state();
  check('proof-short denial named, free',
    s.proofs === 0 && /pulled short/.test(s.readout), s.readout);
  // Already-set denial: set DOORS (key 6), set it again.
  await press('6');
  await press('6');
  s = await state();
  check('already-set denial named, one sort set',
    s.line.length === 1 && /already set/.test(s.readout), s.readout);
  await press('Backspace');
  s = await state();
  check('backspace lifts last sort', s.line.length === 0, JSON.stringify(s.line));
  await shotCheck(game, path.join(SHOTS, 'job1-1280x720.png'));

  // Solver line at par 6: SEVEN OPEN TONIGHT DOORS SHARP DUSK
  // (tray indices 7,8,6,5,3,1 -> keys 8,9,7,6,4,2), then proof.
  for (const k of ['8', '9', '7']) await press(k);
  s = await state();
  check('three sorts set mid-line', s.line.length === 3 && s.width === 14,
    JSON.stringify(s));
  await shotCheck(game, path.join(SHOTS, 'job1-mid-1280x720.png'));
  for (const k of ['6', '4', '2']) await press(k);
  s = await state();
  check('measure filled exactly, fault 0',
    s.width === s.measure && s.fault === 0, JSON.stringify(s));
  await press('Enter', 400);
  s = await state();
  check('job I proof holds at par 6, rank S',
    s.status === 'proved' && s.rank === 'S' && s.line.length === 6,
    JSON.stringify(s));
  await page.waitForTimeout(1400);
  s = await state();
  check('win overlay with proof stamp S',
    s.screen === 'win' && (await page.locator('#win-stamp').textContent()) === 'S',
    s.screen);
  await shotCheck(game, path.join(SHOTS, 'win-1280x720.png'));

  // Next job, pause/resume, faulted proof names its faults.
  await page.locator('#next-btn').click();
  await page.waitForTimeout(500);
  s = await state();
  check('next job is II in play', s.screen === 'play' && s.level === 2, JSON.stringify(s));
  check('job II tray shows 12 sorts', s.trayCards === 12, String(s.trayCards));
  await shotCheck(game, path.join(SHOTS, 'job2-1280x720.png'));
  await press('p', 320);
  s = await state();
  check('pause overlay', s.screen === 'pause' && await page.locator('#pause').isVisible());
  await page.locator('#resume-btn').click();
  await page.waitForTimeout(320);
  s = await state();
  check('resume returns to play', s.screen === 'play', s.screen);
  // Tray-order line faults heavy with clashes.
  for (const k of ['1', '2', '3', '4', '5', '6', '8']) await press(k, 170);
  s = await state();
  check('job II tray line fills measure', s.width === s.measure, JSON.stringify(s));
  await press('Enter', 500);
  s = await state();
  check('faulted proof named, line kept to mend',
    s.status === 'composing' && s.proofs === 1 &&
    /proof faults/.test(s.readout) && s.line.length === 7, s.readout);
  await shotCheck(game, path.join(SHOTS, 'fault-1280x720.png'));

  // Settings wiring from the menu.
  await press('Escape', 400);
  s = await state();
  check('escape returns to menu', s.screen === 'menu', s.screen);
  await page.locator('#settings-btn').click();
  await page.waitForTimeout(320);
  check('settings overlay visible', await page.locator('#settings').isVisible());
  await page.locator('#set-shake').check();
  check('reduce-shake toggle wired', await page.locator('#set-shake').isChecked());
  await page.locator('#set-flash').check();
  check('reduce-flashing toggle wired', await page.locator('#set-flash').isChecked());
  await page.locator('#settings .close-btn').click();
  await page.waitForTimeout(250);

  // How overlay.
  await page.locator('#how-btn').click();
  await page.waitForTimeout(320);
  check('how overlay visible', await page.locator('#how').isVisible());
  await page.locator('#how .close-btn').click();
  await page.waitForTimeout(250);

  // Deep link to Job III: thirteen sorts in the case.
  await game.goto('?level=3');
  s = await state();
  check('deep link starts job III', s.screen === 'play' && s.level === 3,
    JSON.stringify(s));
  check('job III tray shows 13 sorts', s.trayCards === 13, String(s.trayCards));
  await shotCheck(game, path.join(SHOTS, 'job3-1280x720.png'));
  // Solver line: THE OLD STONE BY SET HAND AT (11,8,12,9,3,4,2
  // -> keys w,9,e,0,4,5,3), proof holds rank S.
  for (const k of ['w', '9', 'e', '0', '4', '5', '3']) await press(k, 190);
  s = await state();
  check('job III measure filled, fault 0',
    s.width === s.measure && s.fault === 0, JSON.stringify(s));
  await press('Enter', 500);
  s = await state();
  check('job III proof holds at par 7, rank S',
    s.status === 'proved' && s.rank === 'S' && s.line.length === 7,
    JSON.stringify(s));
  await page.waitForTimeout(1200);
  await shotCheck(game, path.join(SHOTS, 'job3-win-1280x720.png'));


  // Deep link to Job VI (climax): thirteen sorts, solver line
  // HARBOUR WEEKLY COURIER BRIDGE PARISH MARKET GAZETTE COUNCIL
  // (indices 9,11,12,10,8,7,5,0 -> keys 0,w,e,q,9,8,6,1).
  await game.goto('?level=6');
  s = await state();
  check('deep link starts job VI', s.screen === 'play' && s.level === 6,
    JSON.stringify(s));
  check('job VI tray shows 13 sorts', s.trayCards === 13, String(s.trayCards));
  await shotCheck(game, path.join(SHOTS, 'job6-1280x720.png'));
  for (const k of ['0', 'w', 'e', 'q']) await press(k, 190);
  s = await state();
  check('job VI four sorts set mid-line', s.line.length === 4,
    JSON.stringify(s));
  await shotCheck(game, path.join(SHOTS, 'job6-mid-1280x720.png'));
  for (const k of ['9', '8', '6', '1']) await press(k, 190);
  s = await state();
  check('job VI measure filled, fault 0',
    s.width === s.measure && s.fault === 0, JSON.stringify(s));
  await press('Enter', 500);
  s = await state();
  check('job VI proof holds at par 8, rank S',
    s.status === 'proved' && s.rank === 'S' && s.line.length === 8,
    JSON.stringify(s));
  await page.waitForTimeout(1200);
  await shotCheck(game, path.join(SHOTS, 'job6-win-1280x720.png'));

  // Deep link to Job IV (rest): twelve sorts on the tray.
  await game.goto('?level=4');
  s = await state();
  check('deep link starts job IV', s.screen === 'play' && s.level === 4,
    JSON.stringify(s));
  check('job IV tray shows 12 sorts', s.trayCards === 12, String(s.trayCards));
  await shotCheck(game, path.join(SHOTS, 'job4-1280x720.png'));

  // Deep link to Job V: tray order faults, one-sort mend holds.
  await game.goto('?level=5');
  s = await state();
  check('deep link starts job V', s.screen === 'play' && s.level === 5,
    JSON.stringify(s));
  for (const k of ['1', '2', '3', '4', '5', '6', '7']) await press(k, 170);
  s = await state();
  check('job V tray order fills at fault 3',
    s.width === s.measure && s.fault === 3, JSON.stringify(s));
  await press('Enter', 500);
  s = await state();
  check('job V tray proof faults, line kept',
    s.status === 'composing' && s.proofs === 1 &&
    /ink too heavy/.test(s.readout), s.readout);
  await shotCheck(game, path.join(SHOTS, 'job5-fault-1280x720.png'));
  await press('Backspace', 250);
  await press('8', 250);
  await press('Enter', 500);
  s = await state();
  check('job V mend holds at par 7, rank S',
    s.status === 'proved' && s.rank === 'S' && s.line.length === 7,
    JSON.stringify(s));


  // Deep link to Job XII (climax): thirteen sorts, solver line
  // FRISKET GAUGE RULE COMPOSE MEASURE PROOF INK QUOIN LETTER
  // (indices 7,10,11,5,4,3,8,6,1 -> keys 8,q,w,6,5,4,9,7,2).
  await game.goto('?level=12');
  s = await state();
  check('deep link starts job XII', s.screen === 'play' && s.level === 12,
    JSON.stringify(s));
  check('job XII tray shows 13 sorts', s.trayCards === 13, String(s.trayCards));
  await shotCheck(game, path.join(SHOTS, 'job12-1280x720.png'));
  for (const k of ['8', 'q', 'w', '6', '5']) await press(k, 190);
  s = await state();
  check('job XII five sorts set mid-line', s.line.length === 5,
    JSON.stringify(s));
  await shotCheck(game, path.join(SHOTS, 'job12-mid-1280x720.png'));
  for (const k of ['4', '9', '7', '2']) await press(k, 190);
  s = await state();
  check('job XII measure filled, fault 0',
    s.width === s.measure && s.fault === 0, JSON.stringify(s));
  await press('Enter', 500);
  s = await state();
  check('job XII proof holds at par 9, rank S',
    s.status === 'proved' && s.rank === 'S' && s.line.length === 9,
    JSON.stringify(s));
  await page.waitForTimeout(1200);
  await shotCheck(game, path.join(SHOTS, 'job12-win-1280x720.png'));

  // Deep link to Job VII: first of the deep jobs, thirteen sorts.
  await game.goto('?level=7');
  s = await state();
  check('deep link starts job VII', s.screen === 'play' && s.level === 7,
    JSON.stringify(s));
  check('job VII tray shows 13 sorts', s.trayCards === 13, String(s.trayCards));
  await shotCheck(game, path.join(SHOTS, 'job7-1280x720.png'));

  // Size sweep.
  await page.setViewportSize({ width: 2560, height: 1080 });
  await game.goto('?unlock=1');
  await page.waitForTimeout(700);
  await shotCheck(game, path.join(SHOTS, 'menu-2560x1080.png'));
  await page.locator('.job-card').first().click();
  await page.waitForTimeout(600);
  for (const k of ['8', '9', '7', '6']) await press(k, 190);
  await shotCheck(game, path.join(SHOTS, 'job1-2560x1080.png'));
  await page.setViewportSize({ width: 1080, height: 2340 });
  await game.goto('?level=1');
  await page.waitForTimeout(700);
  s = await state();
  check('portrait job I in play', s.screen === 'play' && s.level === 1, s.screen);
  await shotCheck(game, path.join(SHOTS, 'job1-1080x2340.png'));
  await game.goto('?unlock=1');
  await page.waitForTimeout(700);
  s = await state();
  check('portrait menu shows twelve job cards', s.jobCards === 12,
    String(s.jobCards));
  await shotCheck(game, path.join(SHOTS, 'menu-1080x2340.png'));

  check('no console errors', game.errors.length === 0, game.errors.join(' | '));
} finally {
  await game.close();
}
process.exit(summary() ? 1 : 0);
