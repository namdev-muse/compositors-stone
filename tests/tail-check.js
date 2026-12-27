// The Compositor's Stone v0.5.1 — tail check: shipped files,
// version strings, identity hygiene.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const read = (f) => fs.readFileSync(path.join(ROOT, f), 'utf8');
let passed = 0, failed = 0;
function check(name, cond, extra) {
  if (cond) { passed++; console.log('  PASS ' + name); }
  else { failed++; console.error('  FAIL ' + name + (extra !== undefined ? ' — ' + extra : '')); }
}

for (const f of ['index.html', 'style.css', 'game.js', 'physics.js', 'README.md',
  'docs/DEVLOG.md', 'favicon.svg', 'LICENSE', 'package.json']) {
  check(`ships ${f}`, fs.existsSync(path.join(ROOT, f)));
}
const pkg = JSON.parse(read('package.json'));
check('package version 0.5.1', pkg.version === '0.5.1', pkg.version);
check('package name compositors-stone', pkg.name === 'compositors-stone');
const index = read('index.html');
check('style cache-bust 0.5.1', index.includes('style.css?v=0.5.1'));
check('game cache-bust 0.5.1', index.includes('game.js?v=0.5.1'));
check('three pinned 0.160.0', index.includes('three@0.160.0'));
check('title present', index.includes("The Compositor's Stone"));
check('menu chips unsealed (4 live, 0 sealed)',
  (index.match(/chip live/g) || []).length === 4 &&
  !(index.match(/chip sealed/g) || []).length &&
  index.includes('Worn sorts · VII') &&
  index.includes('All three · X–XII') &&
  !index.includes('? Worn'));
check('HUD rule chips rendered per job by game.js',
  index.includes('<div id="rule-chips"></div>'));
check('proof/remove/re-ink controls shipped',
  index.includes('proof-btn') && index.includes('remove-btn') &&
  index.includes('reink-btn') &&
  index.includes('ink-gauge') && index.includes('measure-bar'));
check('settings wired in markup',
  index.includes('set-sound') && index.includes('set-volume') &&
  index.includes('set-shake') && index.includes('set-flash'));
const game = read('game.js');
check('game.js header version 0.5.1', game.includes("Compositor's Stone v0.5.1"));
check('physics import cache-bust 0.5.1', game.includes('physics.js?v=0.5.1'));
check('test hook window.__compositor', game.includes('window.__compositor'));
check('ACES tone mapping', game.includes('ACESFilmicToneMapping'));
check('shadows on', game.includes('shadowMap.enabled = true'));
check('DPR capped at 1.75', game.includes('Math.min(devicePixelRatio, 1.75)'));
check('context-lost handled', game.includes('webglcontextlost'));
check('deep links supported', game.includes("params.get('level')") &&
  game.includes("params.get('unlock')"));
const physics = read('physics.js');
check('physics header version 0.5.1', physics.includes("Compositor's Stone v0.5.1"));
check('physics VERSION 0.5.1', physics.includes("VERSION = '0.5.1'"));
check('sim has no DOM', !physics.includes('document.') && !physics.includes('window.'));
check('sim has no Math.random', !physics.includes('Math.random'));
check('depth systems bound in sim',
  physics.includes('rules.worn') && physics.includes('rules.drying') &&
  physics.includes('rules.pied'));
check('systems unsealed VII/VIII/IX + X-XII (4 jobs each)',
  (physics.match(/worn: true/g) || []).length === 4 &&
  (physics.match(/drying: true/g) || []).length === 4 &&
  (physics.match(/pied: true/g) || []).length === 4);
check('game renders live/sealed rule chips + effective ink',
  game.includes('renderRuleChips') && game.includes('chip ${cls}') &&
  game.includes('sortInk') && game.includes('reink-btn'));
const readme = read('README.md');
check('README play link', readme.includes('https://namdev-muse.github.io/compositors-stone/'));
check('README lists jobs', /Playbill/.test(readme) &&
  /Broadside/.test(readme) && /Colophon/.test(readme) &&
  /Handbill/.test(readme) && /Almanac/.test(readme) &&
  /Gazette/.test(readme) && /Ballad Sheet/.test(readme) &&
  /Trade Card/.test(readme) && /Auction Bill/.test(readme) &&
  /Night Edition/.test(readme) && /Funeral Card/.test(readme) &&
  /Masterwork/.test(readme));
check('README names the unsealed depth rules',
  /worn/i.test(readme) && /drying/i.test(readme) && /pied/i.test(readme));
check('DEVLOG has v0.1.0..v0.5.1 entries',
  read('docs/DEVLOG.md').includes('v0.1.0') &&
  read('docs/DEVLOG.md').includes('v0.2.0') &&
  read('docs/DEVLOG.md').includes('v0.3.0') &&
  read('docs/DEVLOG.md').includes('v0.4.0') &&
  read('docs/DEVLOG.md').includes('v0.5.1'));
check('LICENSE is MIT', read('LICENSE').includes('MIT License'));
check('favicon is an SVG sort', read('favicon.svg').includes('<svg'));

const banned = 'ne' + 'on';
for (const f of ['index.html', 'style.css', 'game.js', 'physics.js', 'README.md', 'docs/DEVLOG.md']) {
  check(`no banned glow-word in ${f}`, !read(f).toLowerCase().includes(banned));
  check(`no placeholder text in ${f}`, !/lorem|TODO|FIXME|placeholder/i.test(read(f)));
}

console.log(`tail-check: ${passed} passed, ${failed} failed`);
process.exit(failed ? 1 : 0);
