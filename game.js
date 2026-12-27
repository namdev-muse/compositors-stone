// The Compositor's Stone v1.0.0 — a lamplit letterpress shop in
// Three.js. The sim is pure in physics.js; this file builds the
// shop (stone table, composing stick, type case, press, hanging
// proofs), animates setting type, and wires the proof-sheet UI.
import * as THREE from 'three';
import {
  VERSION, LEVELS, FACE_NAMES, facesClash,
  createState, applyAction, lineOf, sortInk,
} from './physics.js?v=1.0.0';

const $ = (id) => document.getElementById(id);
const ROMAN = ['I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII', 'IX', 'X', 'XI', 'XII'];
const KEYMAP = '1234567890qwe';

// ---------- settings + progress ----------
const settings = Object.assign(
  { sound: true, volume: 80, shake: false, flash: false },
  JSON.parse(localStorage.getItem('compositors-stone-settings') || '{}'));
const progress = Object.assign(
  { unlocked: 1, ranks: {} },
  JSON.parse(localStorage.getItem('compositors-stone-progress') || '{}'));
const params = new URLSearchParams(location.search);
if (params.get('unlock') === '1') progress.unlocked = LEVELS.length;
function saveSettings() {
  localStorage.setItem('compositors-stone-settings', JSON.stringify(settings));
}
function saveProgress() {
  localStorage.setItem('compositors-stone-progress', JSON.stringify(progress));
}

// ---------- audio: Web Audio synth, no assets ----------
let audioCtx = null, masterGain = null;
function ensureAudio() {
  if (audioCtx) { if (audioCtx.state === 'suspended') audioCtx.resume(); return; }
  try {
    audioCtx = new (window.AudioContext || window.webkitAudioContext)();
    masterGain = audioCtx.createGain();
    masterGain.gain.value = settings.sound ? settings.volume / 100 * 0.9 : 0;
    masterGain.connect(audioCtx.destination);
  } catch { audioCtx = null; }
}
function tone(freq, dur, type = 'sine', gain = 0.2, slideTo = null, delay = 0) {
  if (!audioCtx || !settings.sound) return;
  const t0 = audioCtx.currentTime + delay;
  const osc = audioCtx.createOscillator(), g = audioCtx.createGain();
  osc.type = type; osc.frequency.setValueAtTime(freq, t0);
  if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, t0 + dur);
  g.gain.setValueAtTime(gain, t0);
  g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
  osc.connect(g); g.connect(masterGain);
  osc.start(t0); osc.stop(t0 + dur + 0.02);
}
function noiseBurst(dur, gain = 0.25, freq = 1800, delay = 0) {
  if (!audioCtx || !settings.sound) return;
  const t0 = audioCtx.currentTime + delay;
  const len = Math.max(1, (dur * audioCtx.sampleRate) | 0);
  const buf = audioCtx.createBuffer(1, len, audioCtx.sampleRate);
  const data = buf.getChannelData(0);
  for (let i = 0; i < len; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
  const src = audioCtx.createBufferSource(); src.buffer = buf;
  const filter = audioCtx.createBiquadFilter();
  filter.type = 'bandpass'; filter.frequency.value = freq; filter.Q.value = 0.8;
  const g = audioCtx.createGain(); g.gain.value = gain;
  src.connect(filter); filter.connect(g); g.connect(masterGain);
  src.start(t0);
}
const sfx = {
  hover() { tone(1400, 0.04, 'triangle', 0.03); },
  clack() { noiseBurst(0.07, 0.5, 2600); tone(320, 0.09, 'square', 0.10, 150); },
  lift() { noiseBurst(0.06, 0.3, 1900); tone(520, 0.08, 'triangle', 0.08, 760); },
  denied() { tone(140, 0.16, 'square', 0.10, 90); noiseBurst(0.08, 0.18, 500); },
  proof() {
    noiseBurst(0.5, 0.22, 900); tone(70, 0.4, 'sine', 0.5, 42, 0.18);
    noiseBurst(0.16, 0.4, 300, 0.18);
  },
  fault() { tone(196, 0.3, 'triangle', 0.16, 147); tone(147, 0.42, 'triangle', 0.14, 110, 0.16); },
  win() { [523, 659, 784, 1047].forEach((f, i) => tone(f, 0.34, 'triangle', 0.16, null, i * 0.11)); },
  stamp() { noiseBurst(0.1, 0.55, 420); tone(90, 0.22, 'sine', 0.45, 55); },
};

// ---------- renderer / scene ----------
const canvas = $('scene');
const renderer = new THREE.WebGLRenderer({ canvas, antialias: true });
renderer.setPixelRatio(Math.min(devicePixelRatio, 1.75));
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.44;
renderer.outputColorSpace = THREE.SRGBColorSpace;

const scene = new THREE.Scene();
scene.background = new THREE.Color(0x241610);
scene.fog = new THREE.Fog(0x2a1a0e, 26, 62);
const camera = new THREE.PerspectiveCamera(44, 1, 0.1, 80);
const camBase = new THREE.Vector3(0, 6.55, 12.3);
const camLook = new THREE.Vector3(0, 0.72, -0.25);
camera.position.copy(camBase);
camera.lookAt(camLook);

canvas.addEventListener('webglcontextlost', (e) => {
  e.preventDefault();
  showBanner('The lamp gutters — restoring the shop…');
});
canvas.addEventListener('webglcontextrestored', () => location.reload());

const hemi = new THREE.HemisphereLight(0xffe2b8, 0x2c1a0e, 1.08);
scene.add(hemi);
const key = new THREE.DirectionalLight(0xffd9a0, 2.45);
key.position.set(-6, 10, 6);
key.castShadow = true;
key.shadow.mapSize.set(2048, 2048);
key.shadow.camera.left = -11; key.shadow.camera.right = 11;
key.shadow.camera.top = 10; key.shadow.camera.bottom = -6;
key.shadow.bias = -0.0004;
scene.add(key);
const lampLight = new THREE.PointLight(0xffb168, 78, 24, 1.8);
lampLight.position.set(-5.35, 3.15, 1.05);
lampLight.castShadow = true;
lampLight.shadow.mapSize.set(1024, 1024);
scene.add(lampLight);
const rim = new THREE.DirectionalLight(0x8fa0c4, 0.6); // cool window light, right
rim.position.set(9, 6, -3);
scene.add(rim);

// ---------- canvas textures ----------
function canvasTex(w, h, draw) {
  const c = document.createElement('canvas');
  c.width = w; c.height = h;
  draw(c.getContext('2d'), w, h);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  return tex;
}
const woodTex = canvasTex(512, 512, (g, w, h) => {
  g.fillStyle = '#5d3f22'; g.fillRect(0, 0, w, h);
  for (let p = 0; p < 6; p++) {
    const y = p * h / 6;
    g.fillStyle = `hsl(${26 + Math.random() * 8}, 42%, ${20 + Math.random() * 8}%)`;
    g.fillRect(0, y, w, h / 6 - 3);
    for (let i = 0; i < 42; i++) {
      g.strokeStyle = `rgba(30,18,8,${0.08 + Math.random() * 0.16})`;
      g.lineWidth = 1 + Math.random() * 1.6;
      g.beginPath();
      const gy = y + Math.random() * h / 6;
      g.moveTo(0, gy);
      g.bezierCurveTo(w * 0.3, gy + 4 - Math.random() * 8,
        w * 0.7, gy + 4 - Math.random() * 8, w, gy);
      g.stroke();
    }
    g.fillStyle = 'rgba(12,7,3,0.85)'; g.fillRect(0, y + h / 6 - 3, w, 3);
  }
});
woodTex.wrapS = woodTex.wrapT = THREE.RepeatWrapping;
const wallTex = canvasTex(1024, 512, (g, w, h) => {
  const grad = g.createLinearGradient(0, 0, 0, h);
  grad.addColorStop(0, '#4c3620'); grad.addColorStop(0.72, '#42301e');
  grad.addColorStop(0.73, '#33240f'); grad.addColorStop(1, '#2c1e0e');
  g.fillStyle = grad; g.fillRect(0, 0, w, h);
  for (let i = 0; i < 2600; i++) {
    g.fillStyle = `rgba(${Math.random() > 0.5 ? '255,220,170' : '10,6,2'},${Math.random() * 0.05})`;
    g.fillRect(Math.random() * w, Math.random() * h * 0.72, 2.4, 2.4);
  }
  g.fillStyle = 'rgba(16,10,4,0.9)'; g.fillRect(0, h * 0.72, w, 5);
  for (let x = 0; x < w; x += 86) {
    g.strokeStyle = 'rgba(16,10,4,0.55)'; g.lineWidth = 3;
    g.strokeRect(x + 8, h * 0.76, 70, h * 0.2);
  }
  // Faded painted shop sign, high on the wall.
  g.fillStyle = 'rgba(236,217,174,0.20)';
  g.font = '700 44px Georgia, serif'; g.textAlign = 'center';
  g.fillText('· PRINTING · OF · EVERY · DESCRIPTION ·', w / 2, 66);
});
const stoneTex = canvasTex(512, 256, (g, w, h) => {
  g.fillStyle = '#6d675e'; g.fillRect(0, 0, w, h);
  for (let i = 0; i < 5200; i++) {
    const v = 84 + Math.random() * 52;
    g.fillStyle = `rgba(${v},${v - 4},${v - 12},${0.16 + Math.random() * 0.3})`;
    g.fillRect(Math.random() * w, Math.random() * h, 2.6, 2.6);
  }
  g.strokeStyle = 'rgba(24,20,16,0.35)';
  for (let i = 0; i < 9; i++) {
    g.lineWidth = 1; g.beginPath();
    let x = Math.random() * w, y = Math.random() * h;
    g.moveTo(x, y);
    for (let k = 0; k < 5; k++) { x += 26 - Math.random() * 52; y += 14 - Math.random() * 28; g.lineTo(x, y); }
    g.stroke();
  }
  // Ink ghosts of a thousand proofs.
  for (let i = 0; i < 26; i++) {
    g.fillStyle = `rgba(18,16,20,${0.05 + Math.random() * 0.10})`;
    g.beginPath();
    g.ellipse(Math.random() * w, Math.random() * h,
      18 + Math.random() * 46, 5 + Math.random() * 10, Math.random() * 0.4, 0, 7);
    g.fill();
  }
});
function sheetTex(lines, title) {
  return canvasTex(256, 340, (g, w, h) => {
    g.fillStyle = '#f1e3c4'; g.fillRect(0, 0, w, h);
    g.strokeStyle = 'rgba(36,26,18,0.75)'; g.lineWidth = 2;
    g.strokeRect(10, 10, w - 20, h - 20);
    g.lineWidth = 0.8; g.strokeRect(15, 15, w - 30, h - 30);
    g.fillStyle = '#241a12'; g.textAlign = 'center';
    g.font = '700 25px Georgia, serif';
    g.fillText(title, w / 2, 58);
    g.font = '15px Georgia, serif';
    lines.forEach((line, i) => g.fillText(line, w / 2, 98 + i * 26));
    g.fillStyle = 'rgba(122,31,26,0.8)';
    g.font = '700 17px Georgia, serif';
    g.fillText('✦ ✦ ✦', w / 2, h - 34);
  });
}
const glyphTexCache = new Map();
function glyphTex(sort, top, effInk = sort.ink) {
  const cacheKey = sort.glyph + (top ? '|top' : '|front') + '|' + effInk;
  if (glyphTexCache.has(cacheKey)) return glyphTexCache.get(cacheKey);
  const tex = canvasTex(256, 176, (g, w, h) => {
    const grad = g.createLinearGradient(0, 0, 0, h);
    grad.addColorStop(0, '#4a4a52'); grad.addColorStop(0.55, '#35353c');
    grad.addColorStop(1, '#26262c');
    g.fillStyle = grad; g.fillRect(0, 0, w, h);
    for (let i = 0; i < 520; i++) {
      g.fillStyle = `rgba(${Math.random() > 0.5 ? '235,230,215' : '5,5,8'},${Math.random() * 0.14})`;
      g.fillRect(Math.random() * w, Math.random() * h, 2, 2);
    }
    g.strokeStyle = 'rgba(201,174,125,0.85)'; g.lineWidth = 3;
    g.strokeRect(8, 8, w - 16, h - 16);
    g.strokeStyle = 'rgba(10,10,13,0.8)'; g.lineWidth = 1.5;
    g.strokeRect(14, 14, w - 28, h - 28);
    // Raised glyph: cream face over an oxblood shadow reads at
    // arm's length across the stone.
    const size = sort.glyph.length > 6 ? 52 : sort.glyph.length > 4 ? 64 : 78;
    const gy = top ? h / 2 + size * 0.36 : h / 2 + size * 0.28;
    g.font = `700 ${size}px Georgia, serif`; g.textAlign = 'center';
    g.fillStyle = 'rgba(122,31,26,0.9)';
    g.fillText(sort.glyph, w / 2 + 3, gy + 4);
    g.fillStyle = '#f3e7cf';
    g.fillText(sort.glyph, w / 2, gy);
    if (!top) {
      // Face letters in stamped discs; effective ink in the middle
      // (worn/damaged sorts print their true, fainter weight).
      for (const [face, fx] of [[sort.left, 34], [sort.right, w - 34]]) {
        g.beginPath(); g.arc(fx, h - 32, 21, 0, 7);
        g.fillStyle = '#f3e7cf'; g.fill();
        g.strokeStyle = '#7a1f1a'; g.lineWidth = 2.5; g.stroke();
        g.fillStyle = '#7a1f1a'; g.font = '700 26px Georgia, serif';
        g.fillText(face, fx, h - 23);
      }
      g.fillStyle = effInk < sort.ink ? '#ffb59d' : '#e8dcc0';
      g.font = '700 24px Georgia, serif';
      g.fillText(`${sort.width}u · ink ${effInk}`, w / 2, h - 23);
    }
  });
  glyphTexCache.set(cacheKey, tex);
  return tex;
}

// ---------- materials ----------
const MAT = {
  wood: new THREE.MeshStandardMaterial({ map: woodTex, roughness: 0.82 }),
  woodDark: new THREE.MeshStandardMaterial({ color: 0x4a3018, roughness: 0.88 }),
  stone: new THREE.MeshStandardMaterial({ map: stoneTex, roughness: 0.94 }),
  iron: new THREE.MeshStandardMaterial({ color: 0x33333a, roughness: 0.45, metalness: 0.78 }),
  lead: new THREE.MeshStandardMaterial({ color: 0x4c4c54, roughness: 0.5, metalness: 0.62 }),
  brass: new THREE.MeshStandardMaterial({ color: 0xb08a3e, roughness: 0.32, metalness: 0.85 }),
  paper: new THREE.MeshStandardMaterial({ color: 0xf1e3c4, roughness: 0.92 }),
  inkBlack: new THREE.MeshStandardMaterial({ color: 0x121014, roughness: 0.24, metalness: 0.1 }),
  oxblood: new THREE.MeshStandardMaterial({ color: 0x7a1f1a, roughness: 0.7 }),
};
function box(w, h, d, mat, x = 0, y = 0, z = 0, shadow = true) {
  const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat);
  m.position.set(x, y, z);
  m.castShadow = shadow; m.receiveShadow = true;
  return m;
}
function cyl(rt, rb, h, mat, x = 0, y = 0, z = 0, seg = 24) {
  const m = new THREE.Mesh(new THREE.CylinderGeometry(rt, rb, h, seg), mat);
  m.position.set(x, y, z);
  m.castShadow = true; m.receiveShadow = true;
  return m;
}

// ---------- the shop ----------
const shop = new THREE.Group();
scene.add(shop);
{
  const wall = new THREE.Mesh(new THREE.PlaneGeometry(34, 15),
    new THREE.MeshStandardMaterial({ map: wallTex, roughness: 0.96 }));
  wall.position.set(0, 4.6, -5.6); wall.receiveShadow = true;
  shop.add(wall);
  const floorTex = woodTex.clone();
  floorTex.repeat.set(5, 3); floorTex.needsUpdate = true;
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(36, 20),
    new THREE.MeshStandardMaterial({ map: floorTex, roughness: 0.9 }));
  floor.rotation.x = -Math.PI / 2;
  floor.position.set(0, -2.35, 1.5); floor.receiveShadow = true;
  shop.add(floor);

  // The stone: a great slab table, the compositor's altar.
  const slab = box(13.6, 0.5, 5.6, MAT.stone, 0, -0.25, 0.7);
  shop.add(slab);
  for (const sx of [-6.1, 6.1]) for (const sz of [-1.5, 2.9]) {
    shop.add(box(0.62, 1.9, 0.62, MAT.woodDark, sx, -1.45, sz));
  }
  shop.add(box(12.6, 0.34, 0.3, MAT.woodDark, 0, -1.95, 2.9));
  // Stone dressing: wood edge trim, a drawer with a brass pull,
  // cross braces between the legs.
  shop.add(box(13.8, 0.16, 5.8, MAT.woodDark, 0, -0.56, 0.7));
  shop.add(box(4.6, 0.72, 0.14, MAT.wood, 0, -1.05, 3.32));
  const pull = new THREE.Mesh(new THREE.TorusGeometry(0.17, 0.035, 10, 22), MAT.brass);
  pull.position.set(0, -1.12, 3.44); pull.castShadow = true;
  shop.add(pull);
  for (const sx of [-6.1, 6.1]) shop.add(box(0.24, 0.24, 4.4, MAT.woodDark, sx, -2.0, 0.7));
  // Woven rug under the stone, oxblood border on indigo-brown.
  const rugTex = canvasTex(512, 320, (g2, w, h) => {
    g2.fillStyle = '#3d2c33'; g2.fillRect(0, 0, w, h);
    g2.strokeStyle = '#7a1f1a'; g2.lineWidth = 26; g2.strokeRect(20, 20, w - 40, h - 40);
    g2.strokeStyle = 'rgba(201,174,125,0.8)'; g2.lineWidth = 4;
    g2.strokeRect(52, 52, w - 104, h - 104);
    g2.fillStyle = 'rgba(201,174,125,0.55)';
    for (let x = 84; x < w - 60; x += 44) for (let y = 84; y < h - 60; y += 44) {
      g2.save(); g2.translate(x, y); g2.rotate(Math.PI / 4);
      g2.fillRect(-7, -7, 14, 14); g2.restore();
    }
  });
  const rug = new THREE.Mesh(new THREE.PlaneGeometry(16.5, 9.5),
    new THREE.MeshStandardMaterial({ map: rugTex, roughness: 0.98 }));
  rug.rotation.x = -Math.PI / 2; rug.position.set(0, -2.33, 1.6);
  rug.receiveShadow = true;
  shop.add(rug);
  // Wall posts + ceiling beam: the shop has bones.
  for (const px of [-10.5, -5.25, 0, 5.25, 10.5]) {
    shop.add(box(0.42, 11.5, 0.3, MAT.woodDark, px, 3.4, -5.42));
  }
  shop.add(box(23, 0.55, 0.5, MAT.woodDark, 0, 8.15, -5.35));
  shop.add(box(23, 0.34, 0.4, MAT.woodDark, 0, 1.02, -5.42));
  // Four-pane window, right wall: cool night against the lamp.
  const win = new THREE.Group();
  win.position.set(7.45, 5.35, -5.45);
  win.scale.setScalar(0.88);
  const paneMat = new THREE.MeshStandardMaterial({
    color: 0x232f45, emissive: 0x33415e, emissiveIntensity: 0.38, roughness: 0.25 });
  win.add(box(2.5, 3.4, 0.12, paneMat, 0, 0, 0, false));
  win.add(box(2.74, 0.2, 0.2, MAT.woodDark, 0, 1.78, 0.04));
  win.add(box(2.74, 0.2, 0.2, MAT.woodDark, 0, -1.78, 0.04));
  win.add(box(0.2, 3.7, 0.2, MAT.woodDark, -1.32, 0, 0.04));
  win.add(box(0.2, 3.7, 0.2, MAT.woodDark, 1.32, 0, 0.04));
  win.add(box(0.12, 3.4, 0.16, MAT.woodDark, 0, 0, 0.05));
  win.add(box(2.5, 0.12, 0.16, MAT.woodDark, 0, 0, 0.05));
  const moon = new THREE.Mesh(new THREE.CircleGeometry(0.3, 24),
    new THREE.MeshBasicMaterial({ color: 0xe8e2cc }));
  moon.position.set(0.62, 1.05, 0.08);
  win.add(moon);
  shop.add(win);
  // Shelves left: ink bottles, stacked cases, bound bundles.
  for (const sy of [3.1, 4.55]) {
    shop.add(box(4.6, 0.14, 0.95, MAT.wood, -8.3, sy, -5.05));
    for (const bx of [-10.2, -6.4]) shop.add(box(0.14, 0.6, 0.8, MAT.woodDark, bx, sy - 0.36, -5.05));
  }
  const bottleCols = [0x1d1a20, 0x7a1f1a, 0x2e4a3a, 0x24304d, 0x1d1a20, 0x5a3d22];
  bottleCols.forEach((col, i) => {
    const bm = new THREE.MeshStandardMaterial({ color: col, roughness: 0.22, metalness: 0.15 });
    const bx = -10.1 + i * 0.72;
    shop.add(cyl(0.19, 0.23, 0.62, bm, bx, 3.48, -5.05, 18));
    shop.add(cyl(0.09, 0.13, 0.3, bm, bx, 3.93, -5.05, 14));
    shop.add(cyl(0.1, 0.1, 0.09, MAT.brass, bx, 4.1, -5.05, 14));
  });
  for (let i = 0; i < 3; i++) {
    const cs = box(1.7, 0.34, 1.05, i % 2 ? MAT.woodDark : MAT.wood,
      -9.4 + (i % 2) * 0.12, 4.8 + i * 0.37, -5.05);
    cs.rotation.y = (i - 1) * 0.05;
    shop.add(cs);
  }
  for (let i = 0; i < 5; i++) {
    const bk = box(0.3, 1.05 + (i % 3) * 0.14, 0.78,
      new THREE.MeshStandardMaterial({ color: [0x7a1f1a, 0x2e4a3a, 0x5a3d22, 0x24304d, 0x6d4a2a][i], roughness: 0.85 }),
      -7.6 + i * 0.34, 5.16, -5.05);
    bk.rotation.z = i === 4 ? -0.16 : 0;
    shop.add(bk);
  }
  // Stool + paper bundle on the floor, foreground left/right.
  const stool = new THREE.Group();
  stool.position.set(-6.9, -2.35, 3.4);
  stool.add(cyl(0.85, 0.85, 0.16, MAT.wood, 0, 1.55, 0, 26));
  for (let i = 0; i < 3; i++) {
    const leg = cyl(0.07, 0.09, 1.6, MAT.woodDark,
      Math.cos(i * 2.1) * 0.58, 0.78, Math.sin(i * 2.1) * 0.58, 10);
    leg.rotation.z = Math.cos(i * 2.1) * 0.18;
    leg.rotation.x = -Math.sin(i * 2.1) * 0.18;
    stool.add(leg);
  }
  shop.add(stool);
  for (let i = 0; i < 9; i++) {
    const sh = box(2.5, 0.05, 3.4, MAT.paper, 7.3 + (Math.random() - 0.5) * 0.2,
      -2.28 + i * 0.055, 3.1, i === 8);
    sh.rotation.y = 0.24 + (Math.random() - 0.5) * 0.14;
    shop.add(sh);
  }
}

// Hanging proof sheets on a line, swaying in the lamp warmth.
const hanging = [];
{
  const sheets = [
    sheetTex(['DOORS OPEN', 'AT SEVEN SHARP', 'TONIGHT ONLY'], 'THEATRE'),
    sheetTex(['REWARD FOR', 'THE RETURN', 'OF A HOUND'], 'LOST'),
    sheetTex(['FRESH OYSTERS', 'BY THE', 'MORNING COACH'], 'NOTICE'),
    sheetTex(['AUCTION', 'OF FURNITURE', 'SATURDAY NEXT'], 'SALE'),
    sheetTex(['SET BY HAND', 'AT THE', 'OLD STONE'], 'COLOPHON'),
  ];
  const lineGeo = new THREE.BufferGeometry().setFromPoints(
    [new THREE.Vector3(-9.5, 5.8, -4.7), new THREE.Vector3(9.5, 5.8, -4.7)]);
  shop.add(new THREE.Line(lineGeo,
    new THREE.LineBasicMaterial({ color: 0x1c120a })));
  sheets.forEach((tex, i) => {
    const pivot = new THREE.Group();
    pivot.position.set(-7.4 + i * 3.7, 5.8, -4.7);
    const sheet = new THREE.Mesh(new THREE.PlaneGeometry(1.85, 2.45),
      new THREE.MeshStandardMaterial({ map: tex, side: THREE.DoubleSide, roughness: 0.92 }));
    sheet.position.y = -1.28; sheet.castShadow = true;
    pivot.add(sheet);
    for (const px of [-0.72, 0.72]) {
      pivot.add(box(0.09, 0.3, 0.09, MAT.woodDark, px, -0.08, 0));
    }
    pivot.userData.phase = i * 1.37;
    shop.add(pivot);
    hanging.push(pivot);
  });
}

// The press, silhouetted at the back right.
let pressPlaten = null, pressLever = null;
{
  const press = new THREE.Group();
  press.position.set(5.75, 0, -3.0);
  press.rotation.y = -0.34;
  for (const sx of [-1.15, 1.15]) {
    press.add(box(0.42, 4.9, 0.55, MAT.woodDark, sx, 2.45 - 2.35, 0));
  }
  press.add(box(3.1, 0.5, 0.7, MAT.woodDark, 0, 2.35, 0));
  press.add(box(3.1, 0.42, 0.7, MAT.wood, 0, 0.72, 0));
  press.add(box(2.7, 0.3, 1.7, MAT.stone, 0, -0.42, 0.35));
  const screw = cyl(0.21, 0.21, 1.7, MAT.iron, 0, 1.55, 0);
  press.add(screw);
  pressPlaten = box(1.9, 0.34, 1.35, MAT.iron, 0, 0.62, 0.1);
  press.add(pressPlaten);
  pressLever = new THREE.Group();
  pressLever.position.set(0, 2.18, 0);
  const bar = cyl(0.07, 0.07, 3.6, MAT.wood, 0.9, 0, 0);
  bar.rotation.z = Math.PI / 2;
  pressLever.add(bar);
  const knob = new THREE.Mesh(new THREE.SphereGeometry(0.19, 18, 14), MAT.oxblood);
  knob.position.set(2.65, 0, 0); knob.castShadow = true;
  pressLever.add(knob);
  pressLever.rotation.z = 0.32;
  press.add(pressLever);
  const forme = box(1.8, 0.16, 1.25, MAT.lead, 0, -0.18, 0.35);
  press.add(forme);
  // Flywheel with spokes on the right cheek, treadle below.
  const wheel = new THREE.Group();
  wheel.position.set(-1.62, 0.62, 0.55);
  wheel.rotation.y = Math.PI / 2;
  const rimT = new THREE.Mesh(new THREE.TorusGeometry(1.05, 0.11, 12, 36), MAT.wood);
  rimT.castShadow = true;
  wheel.add(rimT);
  for (let i = 0; i < 4; i++) {
    const spoke = cyl(0.05, 0.05, 2.0, MAT.brass, 0, 0, 0, 8);
    spoke.rotation.z = i * Math.PI / 4;
    wheel.add(spoke);
  }
  wheel.add(cyl(0.2, 0.2, 0.3, MAT.brass, 0, 0, 0, 16));
  press.add(wheel);
  press.userData.wheel = wheel;
  const treadle = box(1.7, 0.1, 0.55, MAT.wood, 0, -2.18, 0.75);
  treadle.rotation.x = -0.14;
  press.add(treadle);
  for (const sx of [-1.15, 1.15]) {
    const brace = box(0.16, 2.6, 0.16, MAT.woodDark, sx, -0.9, 0.62);
    brace.rotation.x = 0.42;
    press.add(brace);
  }
  // Inking rollers + a fresh sheet waiting on the forme.
  for (const rz of [-0.28, 0.02]) {
    const roller = cyl(0.14, 0.14, 1.9,
      new THREE.MeshStandardMaterial({ color: 0x1d1a20, roughness: 0.3 }), 0, 0.98, rz, 20);
    roller.rotation.z = Math.PI / 2;
    press.add(roller);
  }
  const pressSheet = new THREE.Mesh(new THREE.PlaneGeometry(1.55, 1.1),
    new THREE.MeshStandardMaterial({
      map: sheetTex(['SET BY HAND', 'AT THE OLD STONE'], 'PROOF'),
      roughness: 0.92, side: THREE.DoubleSide }));
  pressSheet.rotation.x = -Math.PI / 2 + 0.06;
  pressSheet.position.set(0, -0.06, 0.35);
  press.add(pressSheet);
  const plate = box(1.15, 0.3, 0.05, MAT.brass, 0, 2.35, 0.39, false);
  press.add(plate);
  shop.add(press);
  shop.userData.pressWheel = wheel;
}

// The lamp, front left — the shop's sun.
let lampFlame = null;
{
  const lamp = new THREE.Group();
  lamp.position.set(-5.4, 0, 0.95);
  lamp.add(cyl(0.52, 0.66, 0.18, MAT.brass, 0, 0.09, 0));
  lamp.add(cyl(0.09, 0.13, 2.5, MAT.brass, 0, 1.4, 0));
  const shade = new THREE.Mesh(
    new THREE.CylinderGeometry(0.5, 1.12, 0.95, 28, 1, true),
    new THREE.MeshStandardMaterial({
      color: 0x2e4a3a, roughness: 0.4, metalness: 0.35,
      side: THREE.DoubleSide,
    }));
  shade.position.y = 3.05; shade.castShadow = true;
  lamp.add(shade);
  lampFlame = new THREE.Mesh(new THREE.SphereGeometry(0.3, 20, 16),
    new THREE.MeshStandardMaterial({
      color: 0xffd9a0, emissive: 0xffa64d, emissiveIntensity: 2.6,
      roughness: 0.4,
    }));
  lampFlame.position.y = 2.78;
  lamp.add(lampFlame);
  // Warm halo so the lamp reads as the shop's sun in one frame.
  const glowTex = canvasTex(256, 256, (g2, w, h) => {
    const rg = g2.createRadialGradient(w/2, h/2, 4, w/2, h/2, w/2);
    rg.addColorStop(0, 'rgba(255,205,140,0.85)');
    rg.addColorStop(0.35, 'rgba(255,170,90,0.32)');
    rg.addColorStop(1, 'rgba(255,150,70,0)');
    g2.fillStyle = rg; g2.fillRect(0, 0, w, h);
  });
  const glow = new THREE.Sprite(new THREE.SpriteMaterial({
    map: glowTex, transparent: true, depthWrite: false,
    blending: THREE.AdditiveBlending, opacity: 0.85 }));
  glow.scale.setScalar(4.6);
  glow.position.y = 2.82;
  lamp.add(glow);
  lamp.userData.glow = glow;
  shop.add(lamp);
  shop.userData.lampGlow = glow;
  // Pendant lamp hung from the beam over the stone.
  const pendant = new THREE.Group();
  pendant.position.set(-2.1, 0, -1.7);
  pendant.add(cyl(0.035, 0.035, 2.6, MAT.iron, 0, 6.6, 0, 8));
  const pShade = new THREE.Mesh(
    new THREE.CylinderGeometry(0.34, 0.88, 0.72, 28, 1, true),
    new THREE.MeshStandardMaterial({
      color: 0x2e4a3a, roughness: 0.38, metalness: 0.4,
      side: THREE.DoubleSide }));
  pShade.position.y = 5.15; pShade.castShadow = true;
  pendant.add(pShade);
  const pBulb = new THREE.Mesh(new THREE.SphereGeometry(0.24, 18, 14),
    new THREE.MeshStandardMaterial({
      color: 0xffd9a0, emissive: 0xffa64d, emissiveIntensity: 2.4, roughness: 0.4 }));
  pBulb.position.y = 4.92;
  pendant.add(pBulb);
  const pGlow = new THREE.Sprite(new THREE.SpriteMaterial({
    map: glowTex, transparent: true, depthWrite: false,
    blending: THREE.AdditiveBlending, opacity: 0.7 }));
  pGlow.scale.setScalar(3.6);
  pGlow.position.y = 4.95;
  pendant.add(pGlow);
  shop.add(pendant);
}

// Ink stone + brayer, front right; paper stack; quoins.
let brayer = null;
{
  const inkStone = cyl(0.8, 0.9, 0.22, MAT.stone, 5.15, 0.11, 1.95, 36);
  shop.add(inkStone);
  const inkPool = cyl(0.6, 0.6, 0.06, MAT.inkBlack, 5.15, 0.24, 1.95, 36);
  shop.add(inkPool);
  brayer = new THREE.Group();
  brayer.position.set(5.0, 0.52, 1.82);
  const roller = cyl(0.26, 0.26, 1.25,
    new THREE.MeshStandardMaterial({ color: 0x1d1a20, roughness: 0.32 }), 0, 0, 0, 28);
  roller.rotation.z = Math.PI / 2;
  brayer.add(roller);
  for (const sx of [-0.78, 0.78]) {
    const arm = box(0.09, 0.09, 0.85, MAT.iron, sx, 0.18, -0.36);
    arm.rotation.x = 0.5;
    brayer.add(arm);
  }
  const grip = cyl(0.1, 0.1, 1.15, MAT.wood, 0, 0.42, -0.72);
  grip.rotation.z = Math.PI / 2;
  brayer.add(grip);
  brayer.rotation.y = 0.5;
  shop.add(brayer);
  for (let i = 0; i < 7; i++) {
    const sheet = box(2.3, 0.035, 3.1, MAT.paper,
      -4.35 + (Math.random() - 0.5) * 0.14, 0.04 + i * 0.04, -0.9,
      i === 6);
    sheet.rotation.y = (Math.random() - 0.5) * 0.16;
    shop.add(sheet);
  }
  // Spare sorts resting on the stone + a quoin key.
  [[-3.6, 2.35, 0.3], [-3.05, 2.5, -0.2], [3.35, 2.45, 0.55]].forEach(([x, z, r], i) => {
    const spare = box(0.62, 0.34, 0.5, MAT.lead, x, 0.17, z);
    spare.rotation.y = r;
    shop.add(spare);
    const cap = box(0.5, 0.06, 0.38, i === 1 ? MAT.oxblood : MAT.brass, x, 0.37, z, false);
    cap.rotation.y = r;
    shop.add(cap);
  });
  const qkey = cyl(0.05, 0.05, 0.85, MAT.iron, 2.6, 0.08, 2.6, 10);
  qkey.rotation.z = Math.PI / 2; qkey.rotation.y = 0.5;
  shop.add(qkey);
  const qgrip = box(0.34, 0.12, 0.2, MAT.wood, 2.28, 0.08, 2.78);
  qgrip.rotation.y = 0.5;
  shop.add(qgrip);
  for (const [x, z, r] of [[3.2, 0.4, 0.4], [3.65, 0.15, -0.3], [-3.1, 1.9, 0.9]]) {
    const quoin = box(0.55, 0.3, 0.34, MAT.iron, x, 0.15, z);
    quoin.rotation.y = r;
    shop.add(quoin);
  }
}

// The type case, tilted at the back left: a compartment per sort.
const caseGroup = new THREE.Group();
caseGroup.position.set(-3.75, 0.18, -2.75);
caseGroup.rotation.set(-0.52, 0.3, 0);
shop.add(caseGroup);
const caseBlocks = [];
{
  caseGroup.add(box(4.5, 0.18, 3.1, MAT.wood, 0, -0.1, 0));
  caseGroup.add(box(4.5, 0.5, 0.16, MAT.woodDark, 0, 0.12, -1.55));
  caseGroup.add(box(4.5, 0.5, 0.16, MAT.woodDark, 0, 0.12, 1.55));
  caseGroup.add(box(0.16, 0.5, 3.1, MAT.woodDark, -2.25, 0.12, 0));
  caseGroup.add(box(0.16, 0.5, 3.1, MAT.woodDark, 2.25, 0.12, 0));
  for (let c = 1; c < 5; c++) {
    caseGroup.add(box(0.07, 0.34, 3.0, MAT.woodDark, -2.25 + c * 0.9, 0.05, 0));
  }
  for (let r = 1; r < 3; r++) {
    caseGroup.add(box(4.4, 0.34, 0.07, MAT.woodDark, 0, 0.05, -1.55 + r * 1.03));
  }
}

// ---------- composing stick + set sorts ----------
const UNIT = 0.25; // world units per measure unit
const stickGroup = new THREE.Group();
stickGroup.position.set(0, 0.16, 1.05);
stickGroup.rotation.x = -0.07;
shop.add(stickGroup);
let stickBase = null, stickRail = null, stickStop = null, measureTicks = null;
const sortMeshes = new Map(); // line position -> mesh
let ghostMesh = null;
const dropAnims = []; // {mesh, t, fromY, toY}

function sortMesh(sort, ghost = false, effInk = sort.ink) {
  const w = sort.width * UNIT - 0.045, h = 1.34, d = 0.72;
  const top = new THREE.MeshStandardMaterial({
    map: glyphTex(sort, true, effInk), roughness: 0.42, metalness: 0.55,
    transparent: ghost, opacity: ghost ? 0.45 : 1,
  });
  const front = new THREE.MeshStandardMaterial({
    map: glyphTex(sort, false, effInk), roughness: 0.46, metalness: 0.55,
    transparent: ghost, opacity: ghost ? 0.45 : 1,
  });
  const side = ghost
    ? new THREE.MeshStandardMaterial({
      color: 0xf3e7cf, transparent: true, opacity: 0.3, roughness: 0.6 })
    : MAT.lead;
  const mesh = new THREE.Mesh(new THREE.BoxGeometry(w, h, d),
    [side, side, top, side, front, side]);
  mesh.castShadow = !ghost;
  mesh.receiveShadow = true;
  // A nick in the body, as real sorts carry for the fingers.
  const nick = box(w * 0.8, 0.09, 0.05, MAT.inkBlack, 0, -0.32, d / 2 + 0.01, false);
  mesh.add(nick);
  return mesh;
}

function buildStick(level) {
  for (const m of [stickBase, stickRail, stickStop, measureTicks]) {
    if (m) stickGroup.remove(m);
  }
  const len = level.measure * UNIT + 0.7;
  stickBase = new THREE.Group();
  stickBase.add(box(len + 0.55, 0.14, 1.5, MAT.wood, 0, -0.02, 0.02));
  stickBase.add(box(len + 0.55, 0.16, 0.12, MAT.woodDark, 0, 0.0, 0.74));
  for (const cx of [-1, 1]) {
    stickBase.add(box(0.2, 0.34, 1.5, MAT.brass, cx * (len / 2 + 0.2), 0.1, 0.02));
  }
  stickBase.add(box(len, 0.22, 1.05, MAT.iron, 0, 0.11, 0));
  stickRail = box(len, 0.62, 0.14, MAT.iron, 0, 0.5, -0.46);
  stickStop = box(0.2, 0.95, 1.05, MAT.brass, -len / 2 + 0.1, 0.58, 0);
  stickGroup.add(stickBase, stickRail, stickStop);
  // Measure ticks along the front lip, every 2 units.
  measureTicks = new THREE.Group();
  for (let u = 0; u <= level.measure; u += 2) {
    const x = -level.measure * UNIT / 2 + u * UNIT;
    measureTicks.add(box(0.035, u % 10 === 0 ? 0.3 : 0.18, 0.04,
      MAT.brass, x, 0.16, 0.55, false));
  }
  stickGroup.add(measureTicks);
  // The end gauge: where the measure must be met exactly.
  const gauge = box(0.07, 1.62, 0.07, MAT.oxblood,
    level.measure * UNIT / 2, 1.0, 0.42, false);
  measureTicks.add(gauge);
  const finial = new THREE.Mesh(new THREE.SphereGeometry(0.13, 16, 12), MAT.brass);
  finial.position.set(level.measure * UNIT / 2, 1.86, 0.42);
  finial.castShadow = true;
  measureTicks.add(finial);
  const flag = box(0.52, 0.3, 0.03, MAT.oxblood,
    level.measure * UNIT / 2 + 0.29, 1.62, 0.42, false);
  measureTicks.add(flag);
}

function lineX(level, uptoWidth) {
  return -level.measure * UNIT / 2 + uptoWidth * UNIT;
}

// Rebuild set-sort meshes from sim state. `animateLast` drops the
// newest sort in from the compositor's hand.
function syncSorts(level, state, animateLast = false) {
  for (const mesh of sortMeshes.values()) stickGroup.remove(mesh);
  sortMeshes.clear();
  let w = 0;
  state.line.forEach((sortIdx, pos) => {
    const sort = level.tray[sortIdx];
    const mesh = sortMesh(sort, false, sortInk(level, state, sortIdx));
    const x = lineX(level, w + sort.width / 2);
    mesh.position.set(x, 0.22 + 0.67, 0.02);
    mesh.rotation.y = (Math.sin(sortIdx * 12.9898) * 0.5) * 0.03;
    if (animateLast && pos === state.line.length - 1) {
      dropAnims.push({ mesh, t: 0, fromY: 3.4, toY: mesh.position.y });
      mesh.position.y = 3.4;
    }
    stickGroup.add(mesh);
    sortMeshes.set(pos, mesh);
    w += sort.width;
  });
  syncCaseBlocks(level, state);
  hideGhost();
}

function syncCaseBlocks(level, state) {
  for (const b of caseBlocks) caseGroup.remove(b);
  caseBlocks.length = 0;
  state.trayOrder.forEach((sortIdx, pos) => {
    const sort = level.tray[sortIdx];
    const col = pos % 5, row = (pos / 5) | 0;
    const block = sortMesh(sort, false, sortInk(level, state, sortIdx));
    block.scale.set(0.68, 0.38, 0.68);
    block.position.set(-1.8 + col * 0.9, 0.22, -1.03 + row * 1.03);
    // One sort sits crooked — the pied tell before IX; from
    // IX the drop itself swaps two of these blocks.
    if (pos === 3) block.rotation.y = 0.28;
    block.userData.sortIdx = sortIdx;
    if (state.used[sortIdx]) {
      block.traverse((m) => {
        if (m.isMesh) {
          m.material = Array.isArray(m.material)
            ? m.material.map((mm) => mm.clone())
            : m.material.clone();
          const mats = Array.isArray(m.material) ? m.material : [m.material];
          mats.forEach((mm) => { mm.transparent = true; mm.opacity = 0.22; });
        }
      });
      block.position.y = 0.1;
    }
    caseGroup.add(block);
    caseBlocks.push(block);
  });
}

function showGhost(level, state, sortIdx) {
  hideGhost();
  const pic = lineOf(level, state);
  const sort = level.tray[sortIdx];
  if (sort.width > pic.room || state.used[sortIdx]) return;
  ghostMesh = sortMesh(sort, true);
  ghostMesh.position.set(
    lineX(level, pic.width + sort.width / 2), 0.22 + 0.67, 0.02);
  stickGroup.add(ghostMesh);
}
function hideGhost() {
  if (ghostMesh) { stickGroup.remove(ghostMesh); ghostMesh = null; }
}

// ---------- proof sheet ----------
const proofCanvas = document.createElement('canvas');
proofCanvas.width = 1024; proofCanvas.height = 400;
const proofTex = new THREE.CanvasTexture(proofCanvas);
proofTex.colorSpace = THREE.SRGBColorSpace;
const proofSheet = new THREE.Mesh(
  new THREE.PlaneGeometry(6.4, 2.5),
  new THREE.MeshStandardMaterial({
    map: proofTex, roughness: 0.92, side: THREE.DoubleSide,
    transparent: true, opacity: 0,
  }));
proofSheet.position.set(0, 0.72, 3.55);
proofSheet.rotation.x = -0.62;
proofSheet.castShadow = true;
shop.add(proofSheet);
let proofAnim = null; // {t}

function drawProof(level, state) {
  const g = proofCanvas.getContext('2d');
  const w = proofCanvas.width, h = proofCanvas.height;
  g.fillStyle = '#f3e7cf'; g.fillRect(0, 0, w, h);
  for (let i = 0; i < 900; i++) {
    g.fillStyle = `rgba(87,67,46,${Math.random() * 0.06})`;
    g.fillRect(Math.random() * w, Math.random() * h, 2, 2);
  }
  g.strokeStyle = 'rgba(36,26,18,0.8)'; g.lineWidth = 3;
  g.strokeRect(18, 18, w - 36, h - 36);
  g.lineWidth = 1; g.strokeRect(27, 27, w - 54, h - 54);
  g.fillStyle = '#241a12'; g.textAlign = 'center';
  g.font = 'italic 30px Georgia, serif';
  g.fillText(`${level.name} — proof`, w / 2, 76);
  const line = state.line.map((i) => level.tray[i].glyph).join('  ');
  let size = 74;
  g.font = `700 ${size}px Georgia, serif`;
  while (g.measureText(line).width > w - 130 && size > 18) {
    size -= 2; g.font = `700 ${size}px Georgia, serif`;
  }
  g.fillText(line, w / 2, h / 2 + size * 0.36);
  const proof = state.lastProof;
  if (proof) {
    g.save();
    g.translate(w - 168, h - 104);
    g.rotate(-0.16);
    g.strokeStyle = '#7a1f1a'; g.lineWidth = 4;
    g.strokeRect(-118, -42, 236, 84);
    g.fillStyle = '#7a1f1a';
    g.font = '700 34px Georgia, serif';
    g.fillText(proof.holds ? `HOLDS · ${state.rank}` : `FAULT ${proof.fault}`, 0, 12);
    g.restore();
  }
  proofTex.needsUpdate = true;
}

// ---------- dust particles ----------
const DUST_N = 260;
const dustPos = new Float32Array(DUST_N * 3);
const dustVel = new Float32Array(DUST_N * 3);
const dustLife = new Float32Array(DUST_N);
const dustGeo = new THREE.BufferGeometry();
dustGeo.setAttribute('position', new THREE.BufferAttribute(dustPos, 3));
const dust = new THREE.Points(dustGeo, new THREE.PointsMaterial({
  color: 0xe8d9b0, size: 0.04, transparent: true, opacity: 0.38,
  depthWrite: false,
}));
dust.frustumCulled = false;
scene.add(dust);
let dustCursor = 0;
function puff(x, y, z, n = 16, spread = 0.5) {
  for (let k = 0; k < n; k++) {
    const i = dustCursor;
    dustCursor = (dustCursor + 1) % DUST_N;
    dustPos.set([x, y, z], i * 3);
    dustVel.set([
      (Math.random() - 0.5) * spread,
      Math.random() * 0.55 + 0.12,
      (Math.random() - 0.5) * spread,
    ], i * 3);
    dustLife[i] = 0.7 + Math.random() * 0.7;
  }
}
for (let i = 0; i < DUST_N; i++) { // ambient motes, always drifting
  dustPos.set([-6 + Math.random() * 12, Math.random() * 4.6, -3 + Math.random() * 6], i * 3);
  dustVel.set([(Math.random() - 0.5) * 0.07, 0.02 + Math.random() * 0.05,
    (Math.random() - 0.5) * 0.07], i * 3);
  dustLife[i] = 2 + Math.random() * 6;
}
function stepDust(dt) {
  for (let i = 0; i < DUST_N; i++) {
    if (dustLife[i] <= 0) { // respawn as a slow ambient mote
      dustPos.set([-6 + Math.random() * 12, Math.random() * 4.2, -3 + Math.random() * 6], i * 3);
      dustVel.set([(Math.random() - 0.5) * 0.07, 0.02 + Math.random() * 0.05,
        (Math.random() - 0.5) * 0.07], i * 3);
      dustLife[i] = 3 + Math.random() * 6;
      continue;
    }
    dustLife[i] -= dt;
    dustPos[i * 3] += dustVel[i * 3] * dt;
    dustPos[i * 3 + 1] += dustVel[i * 3 + 1] * dt;
    dustPos[i * 3 + 2] += dustVel[i * 3 + 2] * dt;
    dustVel[i * 3 + 1] -= dt * 0.35;
  }
  dustGeo.attributes.position.needsUpdate = true;
}

// ---------- game state + UI ----------
let screen = 'menu'; // menu | play | pause | win | how | settings
let overlayReturn = 'menu';
let levelIdx = 0;
let level = LEVELS[0];
let state = createState(level);
let trauma = 0;
let bannerTimer = null;
let baseReadout = '';

function showBanner(text, ms = 1900) {
  const banner = $('banner');
  banner.textContent = text;
  banner.classList.remove('hidden');
  banner.style.animation = 'none';
  void banner.offsetWidth;
  banner.style.animation = '';
  clearTimeout(bannerTimer);
  bannerTimer = setTimeout(() => banner.classList.add('hidden'), ms);
}
function floater(text, bad = false) {
  const el = document.createElement('div');
  el.className = 'floater' + (bad ? ' bad' : '');
  el.textContent = text;
  el.style.left = (44 + Math.random() * 12) + '%';
  el.style.top = '46%';
  $('floaters').appendChild(el);
  setTimeout(() => el.remove(), 1200);
}
function setReadout(text, denied = false) {
  baseReadout = text;
  const el = $('readout');
  el.textContent = text;
  el.classList.toggle('denied', denied);
}

function buildJobCards() {
  const wrap = $('job-cards');
  wrap.innerHTML = '';
  LEVELS.forEach((lv, i) => {
    const locked = i + 1 > progress.unlocked;
    const card = document.createElement('button');
    card.className = 'job-card' + (locked ? ' locked' : '');
    card.disabled = locked;
    const rank = progress.ranks[lv.n];
    card.innerHTML =
      `<span class="job-no">Job ${ROMAN[i]}${locked ? ' · sealed' : ''}</span>` +
      (rank ? `<span class="job-rank">${rank}</span>` : '') +
      `<span class="job-title">${lv.name}</span>` +
      `<span class="job-place">${lv.place}</span>` +
      `<span class="job-meta">measure ${lv.measure} · ink ${lv.inkTarget} ±${lv.tolerance} · par ${lv.par}</span>`;
    card.addEventListener('click', () => { ensureAudio(); startJob(i); });
    card.addEventListener('mouseenter', () => sfx.hover());
    wrap.appendChild(card);
  });
}

function faceMark(face, clash) {
  return clash ? `<b>${face}</b>` : face;
}
function buildTray() {
  const tray = $('tray');
  tray.innerHTML = '';
  const pic = lineOf(level, state);
  const last = state.line.length
    ? level.tray[state.line[state.line.length - 1]] : null;
  state.trayOrder.forEach((sortIdx, pos) => {
    const sort = level.tray[sortIdx];
    const card = document.createElement('button');
    const used = state.used[sortIdx];
    const over = !used && sort.width > pic.room;
    const clashNext = !used && last && facesClash(last.right, sort.left);
    const effInk = sortInk(level, state, sortIdx);
    const wornAmt = level.rules.worn ? state.wear[sortIdx] : 0;
    const hurtAmt = state.damaged[sortIdx];
    const inkKind = wornAmt && hurtAmt ? 'worn+damaged'
      : wornAmt ? 'worn' : hurtAmt ? 'damaged' : '';
    card.className = 'sort-card' + (used ? ' used' : '') +
      (over ? ' overfill' : '') + (clashNext ? ' clash-next' : '') +
      (wornAmt ? ' worn' : '') + (hurtAmt ? ' damaged' : '');
    card.disabled = used;
    card.title = `${sort.glyph} — ${sort.width} units, ink ${effInk}` +
      (inkKind ? ` (printed ${sort.ink}, ${inkKind})` : '') + ', ' +
      `${FACE_NAMES[sort.left]} left face, ${FACE_NAMES[sort.right]} right face`;
    card.innerHTML =
      `<span class="key">${KEYMAP[pos].toUpperCase()}</span>` +
      `<span class="glyph">${sort.glyph}</span>` +
      `<span class="meta">${sort.width}u · ink ${effInk}</span>` +
      `<span class="kind">${inkKind || '&nbsp;'}</span>` +
      `<span class="faces"><span class="face">${faceMark(sort.left, false)}</span>` +
      `<span class="face-join">|</span>` +
      `<span class="face${clashNext ? ' clash' : ''}">${faceMark(sort.right, clashNext)}</span></span>`;
    card.addEventListener('click', () => { ensureAudio(); doAction({ type: 'set', sort: sortIdx }); });
    card.addEventListener('mouseenter', () => {
      sfx.hover();
      if (!used && screen === 'play') {
        showGhost(level, state, sortIdx);
        const clashText = clashNext
          ? ` — ${FACE_NAMES[last.right]} against ${FACE_NAMES[sort.left]}: CLASH +${level.clashPenalty}`
          : last ? ' — faces sit clean' : '';
        const overText = over ? ` — only ${pic.room} units remain, it would overfill` : '';
        const kindText = inkKind
          ? ` (${inkKind}, printed ${sort.ink})` : '';
        $('readout').textContent =
          `${sort.glyph}: ${sort.width} units, ink +${effInk}${kindText} → ${pic.ink + effInk} ` +
          `(target ${pic.target}), faces ${sort.left}|${sort.right}${clashText}${overText}.`;
        $('readout').classList.toggle('denied', !!over);
      }
    });
    card.addEventListener('mouseleave', () => {
      hideGhost();
      $('readout').textContent = baseReadout;
      $('readout').classList.remove('denied');
    });
    tray.appendChild(card);
  });
}

function renderRuleChips(pic) {
  const wrap = $('rule-chips');
  const drift = pic.target - level.inkTarget;
  const chips = [
    level.rules.worn
      ? ['live', 'Worn sorts — live'] : ['sealed', '? Worn sorts · VII'],
    level.rules.drying
      ? ['live', `Ink drying — target +${drift}`]
      : ['sealed', '? Ink drying · VIII'],
    level.rules.pied
      ? ['live', state.piedDone
        ? 'Pied type — dropped' : `Pied type — turn ${level.pied.atTurn}`]
      : ['sealed', '? Pied type · IX'],
  ];
  wrap.innerHTML = chips
    .map(([cls, label]) => `<span class="chip ${cls}">${label}</span>`)
    .join('');
}

function refreshHud() {
  const pic = lineOf(level, state);
  $('job-name').textContent = level.name;
  $('job-sub').textContent = `${level.place} · Job ${ROMAN[level.n - 1]}`;
  $('measure-count').textContent = `${pic.width} / ${level.measure}`;
  $('measure-sub').textContent = `units · par ${level.par}`;
  const bar = $('measure-bar');
  bar.innerHTML = '';
  state.line.forEach((sortIdx, pos) => {
    const seg = document.createElement('div');
    seg.className = 'seg' + (pic.clashAt.includes(pos) ? ' clash' : '');
    seg.style.width = (level.tray[sortIdx].width / level.measure * 100) + '%';
    bar.appendChild(seg);
  });
  let driftNote = '';
  if (level.rules.drying) {
    const drift = pic.target - level.inkTarget;
    if (drift > 0) driftNote = ` (dried +${drift} · I re-inks)`;
    else {
      const k = level.drying.driftEvery -
        (state.inkAge % level.drying.driftEvery);
      driftNote = ` (dries in ${k} turn${k > 1 ? 's' : ''})`;
    }
  }
  $('ink-label').textContent =
    `ink ${pic.ink} · target ${pic.target} ±${level.tolerance}${driftNote}`;
  renderRuleChips(pic);
  const reinkBtn = $('reink-btn');
  reinkBtn.disabled = !level.rules.drying;
  reinkBtn.title = level.rules.drying
    ? 'Re-ink the stone (I) — resets the dried target, spends a turn'
    : 'Re-ink (I) — no drying binds on this job';
  $('tray-keys').textContent = level.rules.drying
    ? 'keys 1–0 Q–E · ⌫ lift last · I re-ink · Enter proof'
    : 'keys 1–0 Q–E · ⌫ lift last · Enter proof';
  const clashLabel = $('clash-label');
  clashLabel.textContent = pic.clashes
    ? `${pic.clashes} clash${pic.clashes > 1 ? 'es' : ''} (+${pic.clashFault} fault)`
    : 'no clashes';
  clashLabel.classList.toggle('bad', pic.clashes > 0);
  const gaugeMax = Math.max(pic.target + level.tolerance + 7, pic.ink + 2);
  const band = $('ink-band');
  band.style.left = ((pic.target - level.tolerance) / gaugeMax * 100) + '%';
  band.style.width = (level.tolerance * 2 / gaugeMax * 100) + '%';
  const marker = $('ink-marker');
  marker.style.left = (pic.ink / gaugeMax * 100) + '%';
  marker.classList.toggle('in-band',
    Math.abs(pic.ink - pic.target) <= level.tolerance);
  $('hint').textContent = level.hint;
  buildTray();
}

function startJob(i) {
  levelIdx = i;
  level = LEVELS[i];
  state = createState(level);
  screen = 'play';
  $('menu').classList.add('hidden');
  $('win').classList.add('hidden');
  $('pause').classList.add('hidden');
  $('hud').classList.remove('hidden');
  proofSheet.material.opacity = 0;
  proofAnim = null;
  buildStick(level);
  syncSorts(level, state);
  setReadout(state.readout);
  refreshHud();
  lampLight.color.set(level.lamp);
  showBanner(`Job ${ROMAN[level.n - 1]} — ${level.name}`, 1600);
}

function toMenu() {
  screen = 'menu';
  $('hud').classList.add('hidden');
  $('win').classList.add('hidden');
  $('pause').classList.add('hidden');
  $('how').classList.add('hidden');
  $('settings').classList.add('hidden');
  $('menu').classList.remove('hidden');
  buildJobCards();
}

function doAction(action) {
  if (screen !== 'play') return { ok: false };
  const result = applyAction(level, state, action);
  setReadout(result.readout, !result.ok);
  if (!result.ok) {
    sfx.denied();
    if (!settings.shake) trauma = Math.min(1, trauma + 0.14);
    refreshHud();
    return result;
  }
  if (action.type === 'set') {
    sfx.clack();
    syncSorts(level, state, true);
    const pic = lineOf(level, state);
    const mesh = sortMeshes.get(state.line.length - 1);
    if (mesh) {
      setTimeout(() => puff(mesh.position.x, 0.5, 1.7, 14, 0.7), 240);
    }
    if (pic.clashes > 0 && state.line.length > 1) {
      const prev = level.tray[state.line[state.line.length - 2]];
      const cur = level.tray[state.line[state.line.length - 1]];
      if (facesClash(prev.right, cur.left)) {
        floater(`clash +${level.clashPenalty}`, true);
      }
    }
    proofSheet.material.opacity = Math.max(0, proofSheet.material.opacity - 0.5);
  } else if (action.type === 'remove') {
    sfx.lift();
    syncSorts(level, state);
  } else if (action.type === 'reset') {
    sfx.lift();
    syncSorts(level, state);
    proofSheet.material.opacity = 0;
  } else if (action.type === 'proof') {
    sfx.proof();
    if (!settings.shake) trauma = Math.min(1, trauma + 0.34);
    drawProof(level, state);
    proofAnim = { t: 0 };
    pressAnim = { t: 0 };
    puff(0, 0.6, 3.2, 26, 1.6);
    if (result.event === 'proved') {
      setTimeout(() => { sfx.stamp(); sfx.win(); }, 420);
      progress.ranks[level.n] = state.rank;
      progress.unlocked = Math.max(progress.unlocked,
        Math.min(LEVELS.length, level.n + 1));
      saveProgress();
      setTimeout(showWin, 1250);
    } else {
      setTimeout(() => sfx.fault(), 420);
      showBanner(`Proof faults at ${result.proof.fault}`, 2100);
      floater(`fault ${result.proof.fault} / ${level.tolerance}`, true);
    }
  } else if (action.type === 'wait') {
    sfx.hover();
  } else if (action.type === 'reink') {
    sfx.lift();
    if (result.event !== 'pied') {
      showBanner('Stone re-inked', 1500);
      floater('stone re-inked');
    }
  }
  if (result.event === 'pied') {
    sfx.fault();
    if (!settings.shake) trauma = Math.min(1, trauma + 0.2);
    showBanner('Pied type!', 2400);
    floater('pied type — check the case', true);
    syncSorts(level, state, action.type === 'set');
  }
  refreshHud();
  return result;
}

function showWin() {
  if (state.status !== 'proved') return;
  screen = 'win';
  $('win-stamp').textContent = state.rank;
  $('win-title').textContent = 'The proof holds';
  const proof = state.lastProof;
  $('win-line').textContent =
    `${level.name} proofs clean: ${state.line.length} sorts at par ${level.par}, ` +
    `fault ${proof.fault} of ${level.tolerance} allowed, ` +
    `${state.proofs} proof${state.proofs > 1 ? 's' : ''} pulled. ` +
    (levelIdx + 1 < LEVELS.length
      ? 'The next job sheet is on the board.'
      : 'That is the last sheet on the board — the Masterwork stands, worn, dried and pied, and it held.');
  $('next-btn').textContent = levelIdx + 1 < LEVELS.length ? 'Next job' : 'Job sheets';
  $('win-menu-btn').classList.toggle('hidden',
    levelIdx + 1 >= LEVELS.length);
  $('win').classList.remove('hidden');
}

// ---------- input ----------
document.addEventListener('keydown', (e) => {
  ensureAudio();
  const k = e.key.toLowerCase();
  if (screen === 'menu') {
    if (k === 'enter' || k === ' ') {
      e.preventDefault();
      startJob(Math.min(progress.unlocked, LEVELS.length) - 1);
    }
    return;
  }
  if (screen === 'how' || screen === 'settings') {
    if (k === 'escape') closeOverlay(screen);
    return;
  }
  if (screen === 'win') {
    if (k === 'enter' || k === ' ') { e.preventDefault(); nextJob(); }
    if (k === 'escape') toMenu();
    return;
  }
  if (screen === 'pause') {
    if (k === 'p' || k === 'escape' || k === 'enter') resume();
    return;
  }
  // play
  const keyPos = KEYMAP.indexOf(k);
  if (keyPos >= 0 && keyPos < state.trayOrder.length) {
    doAction({ type: 'set', sort: state.trayOrder[keyPos] });
  } else if (k === 'backspace' || k === 'z') {
    e.preventDefault();
    doAction({ type: 'remove' });
  } else if (k === 'enter' || k === ' ') {
    e.preventDefault();
    doAction({ type: 'proof' });
  } else if (k === 'r') {
    doAction({ type: 'reset' });
  } else if (k === '.') {
    doAction({ type: 'wait' });
  } else if (k === 'i') {
    doAction({ type: 'reink' });
  } else if (k === 'p') {
    pause();
  } else if (k === 'm') {
    toggleMute();
  } else if (k === 'escape') {
    toMenu();
  }
});

const raycaster = new THREE.Raycaster();
const pointer = new THREE.Vector2();
canvas.addEventListener('pointerdown', (e) => {
  ensureAudio();
  if (screen !== 'play') return;
  pointer.set((e.clientX / innerWidth) * 2 - 1,
    -(e.clientY / innerHeight) * 2 + 1);
  raycaster.setFromCamera(pointer, camera);
  const hits = raycaster.intersectObjects(caseBlocks, true);
  if (hits.length) {
    let obj = hits[0].object;
    while (obj && obj.userData.sortIdx === undefined) obj = obj.parent;
    if (obj) doAction({ type: 'set', sort: obj.userData.sortIdx });
  }
});
let mouseX = 0, mouseY = 0;
document.addEventListener('pointermove', (e) => {
  mouseX = (e.clientX / innerWidth) * 2 - 1;
  mouseY = (e.clientY / innerHeight) * 2 - 1;
});

function pause() {
  if (screen !== 'play') return;
  screen = 'pause';
  $('pause').classList.remove('hidden');
}
function resume() {
  if (screen !== 'pause') return;
  screen = 'play';
  $('pause').classList.add('hidden');
}
function nextJob() {
  if (levelIdx + 1 < LEVELS.length) startJob(levelIdx + 1);
  else toMenu();
}
function toggleMute() {
  settings.sound = !settings.sound;
  $('set-sound').checked = settings.sound;
  if (masterGain) masterGain.gain.value = settings.sound ? settings.volume / 100 * 0.9 : 0;
  saveSettings();
  showBanner(settings.sound ? 'Sound on' : 'Sound off', 900);
}
function openOverlay(id) {
  overlayReturn = screen;
  screen = id;
  $(id).classList.remove('hidden');
}
function closeOverlay(id) {
  $(id).classList.add('hidden');
  screen = overlayReturn === id ? 'menu' : overlayReturn;
}

$('play-btn').addEventListener('click', () => {
  ensureAudio();
  startJob(Math.min(progress.unlocked, LEVELS.length) - 1);
});
$('how-btn').addEventListener('click', () => openOverlay('how'));
$('settings-btn').addEventListener('click', () => openOverlay('settings'));
document.querySelectorAll('.close-btn').forEach((btn) => {
  btn.addEventListener('click', () => closeOverlay(btn.dataset.close));
});
$('proof-btn').addEventListener('click', () => { ensureAudio(); doAction({ type: 'proof' }); });
$('remove-btn').addEventListener('click', () => { ensureAudio(); doAction({ type: 'remove' }); });
$('reink-btn').addEventListener('click', () => { ensureAudio(); doAction({ type: 'reink' }); });
$('restart-btn').addEventListener('click', () => { ensureAudio(); doAction({ type: 'reset' }); });
$('pause-btn').addEventListener('click', pause);
$('mute-btn').addEventListener('click', () => { ensureAudio(); toggleMute(); });
$('menu-btn').addEventListener('click', toMenu);
$('resume-btn').addEventListener('click', resume);
$('pause-menu-btn').addEventListener('click', toMenu);
$('next-btn').addEventListener('click', nextJob);
$('win-menu-btn').addEventListener('click', toMenu);
document.querySelectorAll('button').forEach((btn) => {
  btn.addEventListener('mouseenter', () => sfx.hover());
});

// Settings wiring.
$('set-sound').checked = settings.sound;
$('set-volume').value = settings.volume;
$('set-shake').checked = settings.shake;
$('set-flash').checked = settings.flash;
$('set-sound').addEventListener('change', (e) => {
  settings.sound = e.target.checked;
  ensureAudio();
  if (masterGain) masterGain.gain.value = settings.sound ? settings.volume / 100 * 0.9 : 0;
  saveSettings();
});
$('set-volume').addEventListener('input', (e) => {
  settings.volume = Number(e.target.value);
  if (masterGain && settings.sound) masterGain.gain.value = settings.volume / 100 * 0.9;
  saveSettings();
});
$('set-shake').addEventListener('change', (e) => {
  settings.shake = e.target.checked; saveSettings();
});
$('set-flash').addEventListener('change', (e) => {
  settings.flash = e.target.checked; saveSettings();
});

// ---------- loop ----------
let pressAnim = null;
let fpsEma = 0;
let lastT = performance.now();
let elapsed = 0;
function resize() {
  renderer.setSize(innerWidth, innerHeight);
  camera.aspect = innerWidth / innerHeight;
  camera.updateProjectionMatrix();
}
addEventListener('resize', resize);
resize();

function animate(now) {
  requestAnimationFrame(animate);
  const rawDt = (now - lastT) / 1000;
  const dt = Math.min(0.05, rawDt);
  lastT = now;
  if (rawDt > 0.001 && rawDt < 1) {
    const inst = 1 / rawDt;
    fpsEma = fpsEma ? fpsEma * 0.92 + inst * 0.08 : inst;
  }
  if (screen === 'pause') { renderer.render(scene, camera); return; }
  elapsed += dt;

  // Lamp flicker (stilled by reduce-flashing).
  const flicker = settings.flash ? 1
    : 1 + Math.sin(elapsed * 11.3) * 0.035 + Math.sin(elapsed * 23.7) * 0.025;
  lampLight.intensity = 78 * flicker;
  lampFlame.scale.setScalar(1 + (flicker - 1) * 2.2);
  if (shop.userData.lampGlow) {
    shop.userData.lampGlow.material.opacity = settings.flash ? 0.8 : 0.8 + (flicker - 1) * 2.4;
  }
  if (shop.userData.pressWheel) {
    shop.userData.pressWheel.rotation.x += dt * (pressAnim ? 2.6 : 0.14);
  }

  // Hanging proofs sway; brayer rests; press breathes at idle.
  for (const pivot of hanging) {
    pivot.rotation.x = Math.sin(elapsed * 0.7 + pivot.userData.phase) * 0.045;
    pivot.rotation.z = Math.sin(elapsed * 0.53 + pivot.userData.phase * 1.7) * 0.02;
  }
  if (pressAnim) {
    pressAnim.t += dt / 0.85;
    const t = Math.min(1, pressAnim.t);
    const press = Math.sin(t * Math.PI);
    pressPlaten.position.y = 0.62 - press * 0.34;
    pressLever.rotation.z = 0.32 - press * 0.42;
    if (t >= 1) pressAnim = null;
  } else {
    pressLever.rotation.z = 0.32 + Math.sin(elapsed * 0.4) * 0.012;
  }

  // Sort drops with overshoot settle.
  for (let i = dropAnims.length - 1; i >= 0; i--) {
    const a = dropAnims[i];
    a.t += dt / 0.34;
    const t = Math.min(1, a.t);
    const ease = 1 - Math.pow(1 - t, 3);
    const overshoot = Math.sin(t * Math.PI) * 0.05 * (1 - t);
    a.mesh.position.y = a.fromY + (a.toY - a.fromY) * ease - overshoot;
    if (t >= 1) { a.mesh.position.y = a.toY; dropAnims.splice(i, 1); }
  }
  // Proof sheet slides out from under the press side.
  if (proofAnim) {
    proofAnim.t += dt / 0.7;
    const t = Math.min(1, proofAnim.t);
    const ease = 1 - Math.pow(1 - t, 3);
    proofSheet.material.opacity = Math.min(1, t * 1.6);
    proofSheet.position.z = 2.55 + ease * 1.0;
    proofSheet.position.y = 0.45 + ease * 0.27;
    proofSheet.rotation.x = -0.9 + ease * 0.28;
    if (t >= 1) proofAnim = null;
  }
  stepDust(dt);

  // Camera: gentle parallax + trauma shake (never moves the sim).
  trauma = Math.max(0, trauma - dt * 1.6);
  const shakeAmp = settings.shake ? 0 : trauma * trauma * 0.22;
  const menuSway = screen === 'menu' ? Math.sin(elapsed * 0.22) * 0.55 : 0;
  const aspect = innerWidth / innerHeight;
  const pull = aspect < 1.25 ? Math.min(1.9, 1.25 / Math.max(aspect, 0.4)) : 1;
  camera.position.set(
    camBase.x + mouseX * 0.55 + menuSway +
      (Math.random() - 0.5) * shakeAmp,
    camBase.y * (0.72 + 0.28 * pull) - mouseY * 0.35 +
      (Math.random() - 0.5) * shakeAmp,
    camBase.z * pull + (screen === 'menu' ? 0.9 : 0));
  camera.lookAt(camLook);
  renderer.render(scene, camera);
}
requestAnimationFrame(animate);

// ---------- boot + test hook ----------
buildStick(level);
syncSorts(level, state);
buildJobCards();
refreshHud();
const levelParam = Number(params.get('level'));
if (levelParam >= 1 && levelParam <= LEVELS.length) {
  startJob(levelParam - 1);
} else {
  toMenu();
}
window.__compositor = {
  version: VERSION,
  start: (n) => startJob(n - 1),
  set: (i) => doAction({ type: 'set', sort: i }),
  proof: () => doAction({ type: 'proof' }),
  state: () => {
    const pic = lineOf(level, state);
    return {
      version: VERSION, screen, level: level.n, status: state.status,
      line: [...state.line], width: pic.width, measure: level.measure,
      ink: pic.ink, target: pic.target, fault: pic.fault,
      clashes: pic.clashes, rank: state.rank, proofs: state.proofs,
      turn: state.turn, readout: $('readout').textContent,
      trayCards: document.querySelectorAll('.sort-card').length,
      sealedChips: document.querySelectorAll('#rule-chips .chip.sealed').length,
      liveChips: document.querySelectorAll('#rule-chips .chip.live').length,
      piedDone: state.piedDone, inkAge: state.inkAge,
      wearTotal: state.wear.reduce((a, b) => a + b, 0),
      jobCards: document.querySelectorAll('.job-card').length,
      fps: Math.round(fpsEma * 10) / 10,
      drawCalls: renderer.info.render.calls,
      triangles: renderer.info.render.triangles,
    };
  },
};
