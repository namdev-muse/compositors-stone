// The Compositor's Stone v0.5.0 — capture the README/doc
// screenshot set from the local build (menu, jobs I-XII, mid-line,
// proof sequence, win, fault).
import path from 'node:path';
import { launchGame, GAME_DIR } from './browser-harness.js';

const SHOTS = path.join(GAME_DIR, 'docs', 'screenshots');
const game = await launchGame({ width: 1280, height: 720 });
const { page } = game;
const press = async (k, ms = 230) => {
  await page.keyboard.press(k);
  await page.waitForTimeout(ms);
};

try {
  await game.goto('?unlock=1');
  await page.waitForTimeout(900);
  await game.shot(path.join(SHOTS, 'menu-1280x720.png'));
  await page.locator('.job-card').first().click();
  await page.waitForTimeout(700);
  await game.shot(path.join(SHOTS, 'job1-1280x720.png'));
  for (const k of ['8', '9', '7']) await press(k);
  await game.shot(path.join(SHOTS, 'job1-mid-1280x720.png'));
  for (const k of ['6', '4', '2']) await press(k);
  // Motion sequence: proof anticipation -> press -> sheet out.
  await page.keyboard.press('Enter');
  await page.waitForTimeout(160);
  await game.shot(path.join(SHOTS, 'proof-seq-1-1280x720.png'));
  await page.waitForTimeout(320);
  await game.shot(path.join(SHOTS, 'proof-seq-2-1280x720.png'));
  await page.waitForTimeout(520);
  await game.shot(path.join(SHOTS, 'proof-seq-3-1280x720.png'));
  await page.waitForTimeout(1100);
  await game.shot(path.join(SHOTS, 'win-1280x720.png'));
  await page.locator('#next-btn').click();
  await page.waitForTimeout(700);
  await game.shot(path.join(SHOTS, 'job2-1280x720.png'));
  for (const k of ['1', '2', '3', '4', '5', '6', '8']) await press(k, 180);
  await press('Enter', 800);
  await game.shot(path.join(SHOTS, 'fault-1280x720.png'));
  await game.goto('?level=3');
  await page.waitForTimeout(700);
  await game.shot(path.join(SHOTS, 'job3-1280x720.png'));
  for (const k of ['w', '9', 'e', '0']) await press(k, 200);
  await game.shot(path.join(SHOTS, 'job3-mid-1280x720.png'));
  for (const k of ['4', '5', '3']) await press(k, 200);
  await press('Enter', 900);
  await game.shot(path.join(SHOTS, 'job3-win-1280x720.png'));
  await game.goto('?level=6');
  await page.waitForTimeout(700);
  await game.shot(path.join(SHOTS, 'job6-1280x720.png'));
  for (const k of ['0', 'w', 'e', 'q']) await press(k, 200);
  await game.shot(path.join(SHOTS, 'job6-mid-1280x720.png'));
  for (const k of ['9', '8', '6', '1']) await press(k, 200);
  await press('Enter', 900);
  await game.shot(path.join(SHOTS, 'job6-win-1280x720.png'));
  await game.goto('?level=5');
  await page.waitForTimeout(700);
  for (const k of ['1', '2', '3', '4', '5', '6', '7']) await press(k, 180);
  await press('Enter', 800);
  await game.shot(path.join(SHOTS, 'job5-fault-1280x720.png'));

  await game.goto('?level=7');
  await page.waitForTimeout(700);
  await game.shot(path.join(SHOTS, 'job7-1280x720.png'));
  await game.goto('?level=8');
  await page.waitForTimeout(700);
  for (const k of ['1', '2', '3']) await press(k, 200);
  await game.shot(path.join(SHOTS, 'job8-1280x720.png'));
  await game.goto('?level=9');
  await page.waitForTimeout(700);
  for (const k of ['1', '2', '3', '4', '5']) await press(k, 200);
  await game.shot(path.join(SHOTS, 'job9-pied-1280x720.png'));
  await game.goto('?level=12');
  await page.waitForTimeout(700);
  await game.shot(path.join(SHOTS, 'job12-1280x720.png'));
  for (const k of ['8', 'q', 'w', '6', '5']) await press(k, 200);
  await game.shot(path.join(SHOTS, 'job12-mid-1280x720.png'));
  for (const k of ['4', '9', '7', '2']) await press(k, 200);
  await press('i', 300); // re-ink the dried stone before proofing
  await page.keyboard.press('Enter');
  await page.waitForTimeout(900);
  await game.shot(path.join(SHOTS, 'job12-win-1280x720.png'));
  console.log('screenshots captured to docs/screenshots/');
  if (game.errors.length) console.error('console errors:', game.errors.join(' | '));
} finally {
  await game.close();
}
