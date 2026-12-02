import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';

/* ============================================================
   DATOS DEL EDITOR
   ============================================================ */
const data = window.__TUDETALLE_DATA__ || {};

// El textarea del editor entrega un texto con saltos de línea; también se acepta una lista
const aLineas = v => Array.isArray(v)
  ? v.map(s => String(s).trim()).filter(Boolean)
  : String(v || '').split(/\r?\n/).map(s => s.trim()).filter(Boolean);
const lineasCarta = aLineas(data.letterLines);

const CONFIG = {
  toName:       data.toName       || 'Mi Amor',
  introLine:    data.introLine    || 'Algunas palabras, para ti',
  introHint:    data.introHint    || 'Toque en cualquier lugar',
  letterLines:  lineasCarta.length ? lineasCarta : [
    'La luna se ha ido,',
    'solo quedan las estrellas.',
    'Solo duerme tranquila.',
    'Buenas noches.',
  ],
  signature:    data.signature    || '— Con amor',
  buttonText:   data.buttonText   || 'Acepta este corazón',
  finalLine:    data.finalLine    || 'Seguirá latiendo hasta el amanecer.',
  endingTitle:  data.endingTitle  || 'Buenas noches',
  endingSub:    data.endingSub    || 'Dulces sueños',
  replayText:   data.replayText   || 'Ver otra vez',
  endingDelay:  Number(data.endingDelay) || 7,
  music:        data.music !== false && data.music !== 'false', // true por defecto
};

/* ============================================================
   RENDERER / ESCENA
   ============================================================ */
const canvas = document.getElementById('app');
const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: false });
renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
renderer.setSize(window.innerWidth, window.innerHeight);
renderer.setClearColor(0x070509, 1);
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 0.85;

const scene = new THREE.Scene();
scene.fog = new THREE.FogExp2(0x070509, 0.03);

const camera = new THREE.PerspectiveCamera(50, window.innerWidth / window.innerHeight, 0.1, 100);
camera.position.set(0, 0, 17);

const controls = new OrbitControls(camera, renderer.domElement);
controls.enableDamping = true;
controls.dampingFactor = 0.06;
controls.autoRotate = false;
controls.enableZoom = false;
controls.enableRotate = false;
controls.minDistance = 4;
controls.maxDistance = 20;

/* ---------- Textura de brillo suave ---------- */
function makeGlowTexture() {
  const size = 64;
  const c = document.createElement('canvas');
  c.width = c.height = size;
  const ctx = c.getContext('2d');
  const g = ctx.createRadialGradient(size/2, size/2, 0, size/2, size/2, size/2);
  g.addColorStop(0, 'rgba(255,255,255,1)');
  g.addColorStop(0.35, 'rgba(255,255,255,0.6)');
  g.addColorStop(1, 'rgba(255,255,255,0)');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, size, size);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}
const glowTex = makeGlowTexture();

const heartGroup = new THREE.Group();
scene.add(heartGroup);

/* ---------- Muestreo del corazón ---------- */
function sampleHeart(count, norm) {
  const out = new Float32Array(count * 3);
  let filled = 0, guard = 0;
  while (filled < count && guard < 4000000) {
    guard++;
    const t = Math.random() * Math.PI * 2;
    const st = Math.sin(t);
    const ddx = 48 * st * st * Math.cos(t);
    const ddy = -13 * st + 10 * Math.sin(2*t) + 6 * Math.sin(3*t) + 4 * Math.sin(4*t);
    if (Math.random() > Math.min(1, Math.sqrt(ddx*ddx + ddy*ddy) / 22)) continue;
    const w = Math.random() * 2 - 1;
    const c = Math.sqrt(1 - w * w);
    if (Math.random() > c + 0.15) continue;
    const hx = 16 * st * st * st;
    const hy = 13 * Math.cos(t) - 5 * Math.cos(2*t) - 2 * Math.cos(3*t) - Math.cos(4*t);
    const i3 = filled * 3;
    out[i3]     = hx * c * norm;
    out[i3 + 1] = (hy + 3) * c * norm;
    out[i3 + 2] = w * 7 * norm;
    filled++;
  }
  return out;
}

/* ---------- Muestreo del gato (Q-version) ---------- */
function sampleCat(count, colOut) {
  const out = new Float32Array(count * 3);
  let idx = 0;
  const rnd = (a, b) => a + Math.random() * (b - a);

  const cFurTop   = new THREE.Color('#f9edd9');
  const cFurDeep  = new THREE.Color('#cf9a68');
  const cEye      = new THREE.Color('#ffc355');
  const cNose     = new THREE.Color('#e58a97');
  const cWhisker  = new THREE.Color('#fff8ec');

  function putColor(fixedColor) {
    const i = (idx / 3 - 1) | 0;
    const y = out[i * 3 + 1];
    const col = new THREE.Color();
    if (fixedColor) col.copy(fixedColor);
    else {
      const t = THREE.MathUtils.clamp((y + 2.3) / 4.6, 0, 1);
      col.lerpColors(cFurDeep, cFurTop, t);
    }
    const b = 0.7 + Math.random() * 0.3;
    colOut[i * 3]     = col.r * b;
    colOut[i * 3 + 1] = col.g * b;
    colOut[i * 3 + 2] = col.b * b;
  }

  function sphere(n, cx, cy, cz, rx, ry, rz, fixedColor) {
    for (let i = 0; i < n; i++) {
      const u = Math.random() * 2 - 1;
      const th = Math.random() * Math.PI * 2;
      const s = Math.sqrt(1 - u * u);
      out[idx++] = cx + rx * s * Math.cos(th);
      out[idx++] = cy + ry * u;
      out[idx++] = cz + rz * s * Math.sin(th);
      putColor(fixedColor);
    }
  }
  function cone(n, cx, cy, cz, r, h, fixedColor) {
    for (let i = 0; i < n; i++) {
      const lam = Math.sqrt(Math.random());
      const th = Math.random() * Math.PI * 2;
      out[idx++] = cx + lam * r * Math.cos(th);
      out[idx++] = cy + h * (1 - lam);
      out[idx++] = cz + lam * r * Math.sin(th);
      putColor(fixedColor);
    }
  }
  function cylinder(n, cx, cz, y0, y1, r, fixedColor) {
    for (let i = 0; i < n; i++) {
      const th = Math.random() * Math.PI * 2;
      out[idx++] = cx + r * Math.cos(th);
      out[idx++] = rnd(y0, y1);
      out[idx++] = cz + r * Math.sin(th);
      putColor(fixedColor);
    }
  }
  function tube(n, p0, p1, p2, r, fixedColor) {
    const T = new THREE.Vector3(), N = new THREE.Vector3(), B = new THREE.Vector3();
    const UP = new THREE.Vector3(0, 1, 0);
    for (let i = 0; i < n; i++) {
      const t = Math.random();
      const u = 1 - t;
      const px = u*u*p0[0] + 2*u*t*p1[0] + t*t*p2[0];
      const py = u*u*p0[1] + 2*u*t*p1[1] + t*t*p2[1];
      const pz = u*u*p0[2] + 2*u*t*p1[2] + t*t*p2[2];
      T.set(
        2*u*(p1[0]-p0[0]) + 2*t*(p2[0]-p1[0]),
        2*u*(p1[1]-p0[1]) + 2*t*(p2[1]-p1[1]),
        2*u*(p1[2]-p0[2]) + 2*t*(p2[2]-p1[2])
      ).normalize();
      N.crossVectors(T, UP).normalize();
      if (N.lengthSq() < 0.01) N.set(1, 0, 0);
      B.crossVectors(T, N).normalize();
      const th = Math.random() * Math.PI * 2;
      out[idx++] = px + (N.x*Math.cos(th) + B.x*Math.sin(th)) * r;
      out[idx++] = py + (N.y*Math.cos(th) + B.y*Math.sin(th)) * r;
      out[idx++] = pz + (N.z*Math.cos(th) + B.z*Math.sin(th)) * r;
      putColor(fixedColor);
    }
  }
  function whisker(n, x0, y0, z0, x1, y1, z1) {
    for (let i = 0; i < n; i++) {
      const t = Math.random();
      out[idx++] = x0 + (x1-x0)*t + (Math.random()-0.5)*0.02;
      out[idx++] = y0 + (y1-y0)*t + (Math.random()-0.5)*0.02;
      out[idx++] = z0 + (z1-z0)*t + (Math.random()-0.5)*0.02;
      putColor(cWhisker);
    }
  }

  const nBody=3400, nHead=4200, nEar=850, nLeg=900, nPaw=700;
  const nHaunch=700, nHindPaw=500;
  const nEye=250, nNose=120, nWhisker=130;
  const nTail = count - nBody - nHead - nEar*2 - nLeg*2 - nPaw*2
    - nHaunch*2 - nHindPaw*2 - nEye*2 - nNose - nWhisker*6;

  sphere(nBody, 0, -0.9, 0, 0.9, 0.95, 0.75);
  sphere(nHead, 0, 0.95, 0.1, 0.95, 0.95, 0.95);
  cone(nEar, -0.55, 1.72, 0.05, 0.34, 0.6);
  cone(nEar, 0.55, 1.72, 0.05, 0.34, 0.6);
  cylinder(nLeg, -0.3, 0.4, -1.95, -1.2, 0.16);
  cylinder(nLeg, 0.3, 0.4, -1.95, -1.2, 0.16);
  sphere(nPaw, -0.3, -1.98, 0.48, 0.23, 0.19, 0.25);
  sphere(nPaw, 0.3, -1.98, 0.48, 0.23, 0.19, 0.25);
  sphere(nHaunch, -0.72, -1.3, 0.05, 0.38, 0.6, 0.55);
  sphere(nHaunch, 0.72, -1.3, 0.05, 0.38, 0.6, 0.55);
  sphere(nHindPaw, -0.62, -2.02, 0.42, 0.26, 0.16, 0.34);
  sphere(nHindPaw, 0.62, -2.02, 0.42, 0.26, 0.16, 0.34);
  tube(nTail, [0.68, -1.4, -0.3], [1.8, -1.65, 0.1], [0.9, -1.95, 0.55], 0.15);

  sphere(nEye, -0.34, 1.15, 0.92, 0.11, 0.12, 0.08, cEye);
  sphere(nEye, 0.34, 1.15, 0.92, 0.11, 0.12, 0.08, cEye);
  sphere(nNose, 0, 0.88, 1.0, 0.09, 0.07, 0.06, cNose);

  for (const side of [-1, 1]) {
    whisker(nWhisker, side*0.35, 1.0, 0.82, side*1.25, 1.1, 0.45);
    whisker(nWhisker, side*0.35, 0.9, 0.82, side*1.3, 0.88, 0.45);
    whisker(nWhisker, side*0.35, 0.8, 0.82, side*1.2, 0.68, 0.45);
  }

  return out;
}

/* ---------- Preparar partículas ---------- */
const HEART_NORM = 2.3 / 17;
const heartCount = 18000;
const heartPos = sampleHeart(heartCount, HEART_NORM);
const catCol = new Float32Array(heartCount * 3);
const catPos = sampleCat(heartCount, catCol);

const scatterPos = new Float32Array(heartCount * 3);
const formDelay = new Float32Array(heartCount);
for (let i = 0; i < heartCount; i++) {
  const r = 12 + Math.random() * 12;
  const theta = Math.random() * Math.PI * 2;
  const phi = Math.acos(2 * Math.random() - 1);
  const i3 = i * 3;
  scatterPos[i3]     = r * Math.sin(phi) * Math.cos(theta);
  scatterPos[i3 + 1] = r * Math.sin(phi) * Math.sin(theta);
  scatterPos[i3 + 2] = r * Math.cos(phi);
  formDelay[i] = Math.random() * 1.2;
}

const heartCol = new Float32Array(heartCount * 3);
const cTop  = new THREE.Color('#ffb3c1');
const cMid  = new THREE.Color('#ff5d73');
const cDeep = new THREE.Color('#b5173f');
for (let i = 0; i < heartCount; i++) {
  const tt = THREE.MathUtils.clamp((heartPos[i*3+1] / (14*HEART_NORM)) * 0.5 + 0.5, 0, 1);
  const col = new THREE.Color();
  if (tt < 0.5) col.lerpColors(cDeep, cMid, tt * 2);
  else col.lerpColors(cMid, cTop, (tt - 0.5) * 2);
  const b = 0.55 + Math.random() * 0.3;
  heartCol[i*3]   = col.r * b;
  heartCol[i*3+1] = col.g * b;
  heartCol[i*3+2] = col.b * b;
}

const heartGeo = new THREE.BufferGeometry();
const posAttr = new THREE.BufferAttribute(new Float32Array(scatterPos), 3);
const colAttr = new THREE.BufferAttribute(new Float32Array(heartCol), 3);
heartGeo.setAttribute('position', posAttr);
heartGeo.setAttribute('color', colAttr);
const heartMat = new THREE.PointsMaterial({
  size: 0.058,
  map: glowTex,
  vertexColors: true,
  transparent: true,
  opacity: 0.22,
  depthWrite: false,
  blending: THREE.AdditiveBlending,
  sizeAttenuation: true
});
heartGroup.add(new THREE.Points(heartGeo, heartMat));

/* ---------- Corazón pequeño en el pecho del gato ---------- */
const CHEST = new THREE.Vector3(0, -0.45, 0.42);
const miniCount = 1500;
const miniRaw = sampleHeart(miniCount, HEART_NORM * 0.09);
const miniPos = new Float32Array(miniCount * 3);
for (let i = 0; i < miniCount * 3; i += 3) {
  miniPos[i]     = miniRaw[i]     + CHEST.x;
  miniPos[i + 1] = miniRaw[i + 1] + CHEST.y;
  miniPos[i + 2] = miniRaw[i + 2] + CHEST.z;
}
const miniGeo = new THREE.BufferGeometry();
miniGeo.setAttribute('position', new THREE.BufferAttribute(miniPos, 3));
const miniCol = new Float32Array(miniCount * 3);
for (let i = 0; i < miniCount; i++) {
  const col = new THREE.Color().lerpColors(cMid, cTop, Math.random());
  miniCol[i*3] = col.r; miniCol[i*3+1] = col.g; miniCol[i*3+2] = col.b;
}
miniGeo.setAttribute('color', new THREE.BufferAttribute(miniCol, 3));
const miniMat = new THREE.PointsMaterial({
  size: 0.05,
  map: glowTex,
  vertexColors: true,
  transparent: true,
  opacity: 0,
  depthWrite: false,
  blending: THREE.AdditiveBlending
});
const miniHeart = new THREE.Points(miniGeo, miniMat);
miniHeart.renderOrder = 5;
heartGroup.add(miniHeart);

/* ---------- Sprite con el nombre ---------- */
function makeTextTexture(text) {
  const w = 1024, h = 380;
  const c = document.createElement('canvas');
  c.width = w; c.height = h;
  const ctx = c.getContext('2d');
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  const fontSize = Math.min(215, Math.floor(820 / Math.max(1, text.length - 0.5)));
  ctx.font = `bold ${fontSize}px "Cormorant Garamond", "PingFang SC", serif`;
  const cx = w / 2, cy = h / 2 + 8;
  ctx.lineJoin = 'round';
  ctx.lineWidth = 12;
  ctx.strokeStyle = 'rgba(140, 20, 55, 0.9)';
  ctx.strokeText(text, cx, cy);
  ctx.shadowColor = '#ff6b8f';
  ctx.shadowBlur = 24;
  const grad = ctx.createLinearGradient(0, cy - 120, 0, cy + 120);
  grad.addColorStop(0, '#fff3f6');
  grad.addColorStop(0.55, '#ffc9d6');
  grad.addColorStop(1, '#ff7d9e');
  ctx.fillStyle = grad;
  ctx.fillText(text, cx, cy);
  ctx.shadowBlur = 10;
  ctx.fillText(text, cx, cy);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  return tex;
}
const textMat = new THREE.SpriteMaterial({
  map: makeTextTexture(CONFIG.toName),
  transparent: true,
  depthWrite: false,
  opacity: 0
});
const textSprite = new THREE.Sprite(textMat);
const TEXT_W = 3.7;
textSprite.scale.set(TEXT_W, TEXT_W * 380 / 1024, 1);
textSprite.position.y = -0.15;
textSprite.renderOrder = 10;
heartGroup.add(textSprite);

/* ---------- Polvo brillante de fondo ---------- */
const moteCount = 160;
const motePos = new Float32Array(moteCount * 3);
const moteSpeed = new Float32Array(moteCount);
for (let i = 0; i < moteCount; i++) {
  motePos[i*3]   = (Math.random() - 0.5) * 16;
  motePos[i*3+1] = (Math.random() - 0.5) * 12;
  motePos[i*3+2] = (Math.random() - 0.5) * 8;
  moteSpeed[i] = 0.15 + Math.random() * 0.35;
}
const moteGeo = new THREE.BufferGeometry();
moteGeo.setAttribute('position', new THREE.BufferAttribute(motePos, 3));
const motes = new THREE.Points(moteGeo, new THREE.PointsMaterial({
  size: 0.09, map: glowTex, color: 0xd0708a,
  transparent: true, opacity: 0.4, depthWrite: false, blending: THREE.AdditiveBlending
}));
scene.add(motes);

const dustCount = 600;
const dustPos = new Float32Array(dustCount * 3);
for (let i = 0; i < dustCount; i++) {
  const r = 10 + Math.random() * 16;
  const theta = Math.random() * Math.PI * 2;
  const phi = Math.acos(2 * Math.random() - 1);
  dustPos[i*3]   = r * Math.sin(phi) * Math.cos(theta);
  dustPos[i*3+1] = r * Math.sin(phi) * Math.sin(theta);
  dustPos[i*3+2] = r * Math.cos(phi);
}
const dustGeo = new THREE.BufferGeometry();
dustGeo.setAttribute('position', new THREE.BufferAttribute(dustPos, 3));
const dust = new THREE.Points(dustGeo, new THREE.PointsMaterial({
  size: 0.06, map: glowTex, color: 0x8a5a78,
  transparent: true, opacity: 0.45, depthWrite: false, blending: THREE.AdditiveBlending
}));
scene.add(dust);

/* ---------- Bloom ---------- */
const composer = new EffectComposer(renderer);
composer.addPass(new RenderPass(scene, camera));
const bloom = new UnrealBloomPass(new THREE.Vector2(window.innerWidth, window.innerHeight), 0.32, 0.45, 0.3);
composer.addPass(bloom);
composer.addPass(new OutputPass());

/* ---------- Máquina de estados ---------- */
let phase = 'idle';
let phaseT = 0;
let phaseT0 = 0;
const FORM_DUR = 2.8;
const FORM_SPREAD = 1.2;

let camAnim = null;
let endingScattered = false;
const camLook = new THREE.Vector3(0, 0, 0);
function startCamAnim(toPos, toLook, dur) {
  camAnim = {
    fromPos: camera.position.clone(),
    toPos: toPos.clone(),
    fromLook: camLook.clone(),
    toLook: toLook.clone(),
    t0: clock.getElapsedTime(),
    dur
  };
}

const clock = new THREE.Clock();
const easeInOut = x => x < 0.5 ? 4*x*x*x : 1 - Math.pow(-2*x + 2, 3) / 2;
const easeOut = x => 1 - Math.pow(1 - x, 3);

function heartbeat(t) {
  const cycle = t % 1.2;
  if (cycle < 0.12) return Math.sin(cycle / 0.12 * Math.PI);
  if (cycle < 0.32) return 0;
  if (cycle < 0.44) return 0.6 * Math.sin((cycle - 0.32) / 0.12 * Math.PI);
  return 0;
}

function lerpParticles(posFrom, posTo, colFrom, colTo, el, dur) {
  const arr = posAttr.array;
  const carr = colAttr.array;
  let allDone = true;
  for (let i = 0; i < heartCount; i++) {
    const i3 = i * 3;
    const p = Math.min(1, Math.max(0, (el - formDelay[i]) / dur));
    if (p < 1) allDone = false;
    const e = easeInOut(p);
    arr[i3]     = posFrom[i3]     + (posTo[i3]     - posFrom[i3])     * e;
    arr[i3 + 1] = posFrom[i3 + 1] + (posTo[i3 + 1] - posFrom[i3 + 1]) * e;
    arr[i3 + 2] = posFrom[i3 + 2] + (posTo[i3 + 2] - posFrom[i3 + 2]) * e;
    carr[i3]     = colFrom[i3]     + (colTo[i3]     - colFrom[i3])     * e;
    carr[i3 + 1] = colFrom[i3 + 1] + (colTo[i3 + 1] - colFrom[i3 + 1]) * e;
    carr[i3 + 2] = colFrom[i3 + 2] + (colTo[i3 + 2] - colFrom[i3 + 2]) * e;
  }
  posAttr.needsUpdate = true;
  colAttr.needsUpdate = true;
  return allDone;
}

function animate() {
  requestAnimationFrame(animate);
  const t = clock.getElapsedTime();

  switch (phase) {
    case 'forming': {
      const el = t - phaseT;
      if (lerpParticles(scatterPos, heartPos, heartCol, heartCol, el, FORM_DUR)) {
        posAttr.array.set(heartPos);
        posAttr.needsUpdate = true;
        phase = 'formed';
        phaseT = t;
        controls.enableRotate = true;
        controls.enableZoom = true;
        document.querySelector('.tip').classList.add('show');
      }
      heartMat.opacity = 0.22 + Math.min(1, el / (FORM_DUR * 0.8)) * 0.63;
      break;
    }
    case 'burst': {
      const el = t - phaseT;
      const b = easeOut(Math.min(1, el / 0.9));
      const arr = posAttr.array;
      for (let i = 0; i < heartCount * 3; i++) arr[i] = heartPos[i] + (scatterPos[i] - heartPos[i]) * b;
      posAttr.needsUpdate = true;
      bloom.strength = 0.32 + b * 0.5;
      textMat.opacity = Math.max(0, textMat.opacity - 0.05);
      if (el >= 0.9) { phase = 'gather'; phaseT = t; }
      break;
    }
    case 'gather': {
      const el = t - phaseT;
      bloom.strength = Math.max(0.32, bloom.strength - 0.01);
      if (lerpParticles(scatterPos, catPos, heartCol, catCol, el, 2.6)) {
        posAttr.array.set(catPos);
        colAttr.array.set(catCol);
        posAttr.needsUpdate = true;
        colAttr.needsUpdate = true;
        phase = 'zoomHeart';
        phaseT = t;
        startCamAnim(new THREE.Vector3(0, -0.25, 2.6), CHEST, 2.0);
      }
      break;
    }
    case 'zoomHeart': {
      miniMat.opacity = Math.min(0.95, miniMat.opacity + 0.02);
      if (t - phaseT >= camAnim.dur) { phase = 'hold'; phaseT = t; }
      break;
    }
    case 'hold': {
      if (t - phaseT >= 0.9) {
        phase = 'pullback';
        phaseT = t;
        startCamAnim(new THREE.Vector3(0, 0.3, 10), new THREE.Vector3(0, -0.2, 0), 2.6);
      }
      break;
    }
    case 'pullback': {
      if (t - phaseT >= camAnim.dur) {
        phase = 'catbeat';
        phaseT = t;
        controls.target.copy(camLook);
        controls.enabled = true;
        showFinal();
      }
      break;
    }
    case 'ending': {
      const el = t - phaseT;
      if (el > 1.5 && !endingScattered) {
        if (lerpParticles(catPos, scatterPos, catCol, heartCol, el - 1.5, 4.5)) {
          posAttr.array.set(scatterPos);
          posAttr.needsUpdate = true;
          endingScattered = true;
        }
        miniMat.opacity = Math.max(0, miniMat.opacity - 0.008);
      }
      bloom.strength = 0.32 + 0.3 * Math.sin(Math.min(Math.PI, (el / 6) * Math.PI));
      break;
    }
  }

  if (camAnim && (phase === 'zoomHeart' || phase === 'hold' || phase === 'pullback' || phase === 'ending')) {
    const e = easeInOut(Math.min(1, (t - camAnim.t0) / camAnim.dur));
    camera.position.lerpVectors(camAnim.fromPos, camAnim.toPos, e);
    camLook.lerpVectors(camAnim.fromLook, camAnim.toLook, e);
    camera.lookAt(camLook);
  } else if (phase !== 'burst' && phase !== 'gather') {
    controls.update();
  }

  const beat = heartbeat(t);
  if (phase === 'formed' || phase === 'letter') {
    heartGroup.scale.setScalar(1 + beat * 0.09);
    heartMat.opacity = Math.max(heartMat.opacity, 0.75 + beat * 0.15);
  } else if (phase === 'catbeat' || phase === 'ending') {
    heartGroup.scale.setScalar(1);
    heartMat.opacity = 0.85;
    if (miniMat.opacity > 0) miniHeart.scale.setScalar(1 + beat * 0.35);
  }

  if (phase === 'formed' || phase === 'letter') {
    textMat.opacity = Math.min(0.98, textMat.opacity + 0.012);
    textSprite.position.y = -0.15 + Math.sin(t * 1.3) * 0.16;
    textMat.rotation = Math.sin(t * 0.8) * 0.045;
    const ts = 1 + Math.sin(t * 1.3 + 0.6) * 0.03 + beat * 0.04;
    textSprite.scale.set(TEXT_W * ts, (TEXT_W * 380 / 1024) * ts, 1);
  }

  if (phase === 'forming' || phase === 'formed' || phase === 'letter') {
    const dolly = Math.min(1, (t - phaseT0) / 4.5);
    camera.position.z = 17 - easeOut(dolly) * 9.5;
  }

  const mp = moteGeo.attributes.position.array;
  for (let i = 0; i < moteCount; i++) {
    mp[i*3+1] += moteSpeed[i] * 0.016;
    if (mp[i*3+1] > 7) mp[i*3+1] = -7;
  }
  moteGeo.attributes.position.needsUpdate = true;

  dust.rotation.y = t * 0.02;
  dust.rotation.x = Math.sin(t * 0.05) * 0.05;

  composer.render();
}

/* ---------- Música generativa (WebAudio) ---------- */
let audioStarted = false;
function startMusic() {
  if (!CONFIG.music || audioStarted) return;
  audioStarted = true;
  const ctx = new (window.AudioContext || window.webkitAudioContext)();
  const master = ctx.createGain();
  master.gain.value = 0;
  master.connect(ctx.destination);
  master.gain.linearRampToValueAtTime(0.15, ctx.currentTime + 4);

  const delay = ctx.createDelay(1); delay.delayTime.value = 0.42;
  const fb = ctx.createGain(); fb.gain.value = 0.32;
  const wet = ctx.createGain(); wet.gain.value = 0.35;
  delay.connect(fb); fb.connect(delay); delay.connect(wet); wet.connect(master);

  const chords = [
    [261.63, 329.63, 392.00, 493.88],
    [220.00, 261.63, 329.63, 392.00],
    [174.61, 220.00, 261.63, 349.23],
    [196.00, 246.94, 293.66, 392.00],
  ];
  let chordIdx = 0;
  function playChord(freqs) {
    const t0 = ctx.currentTime;
    freqs.forEach(f => {
      const o = ctx.createOscillator();
      o.type = 'triangle';
      o.frequency.value = f;
      o.detune.value = (Math.random() - 0.5) * 6;
      const g = ctx.createGain();
      g.gain.setValueAtTime(0, t0);
      g.gain.linearRampToValueAtTime(0.045, t0 + 2);
      g.gain.linearRampToValueAtTime(0, t0 + 5.4);
      const lp = ctx.createBiquadFilter();
      lp.type = 'lowpass'; lp.frequency.value = 1200;
      o.connect(g); g.connect(lp); lp.connect(master); lp.connect(delay);
      o.start(t0); o.stop(t0 + 5.6);
    });
  }
  playChord(chords[0]);
  setInterval(() => { chordIdx = (chordIdx + 1) % chords.length; playChord(chords[chordIdx]); }, 5200);

  const penta = [523.25, 587.33, 659.25, 783.99, 880.00, 1046.50];
  function pluck() {
    const t0 = ctx.currentTime;
    const o = ctx.createOscillator();
    o.type = 'sine';
    o.frequency.value = penta[Math.floor(Math.random() * penta.length)];
    const g = ctx.createGain();
    g.gain.setValueAtTime(0.08, t0);
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + 1.8);
    o.connect(g); g.connect(master); g.connect(delay);
    o.start(t0); o.stop(t0 + 2);
    setTimeout(pluck, 350 + Math.random() * 900);
  }
  setTimeout(pluck, 1500);
}

/* ---------- Flujo narrativo ---------- */
const intro = document.getElementById('intro');
const letter = document.getElementById('letter');
const action = document.getElementById('action');
document.getElementById('introLine').textContent = CONFIG.introLine;
document.getElementById('introHint').textContent = CONFIG.introHint;
action.textContent = CONFIG.buttonText;

function showLines(lines, onDone) {
  letter.innerHTML = '';
  lines.forEach((text, i) => {
    const p = document.createElement('p');
    p.textContent = text;
    letter.appendChild(p);
    setTimeout(() => p.classList.add('show'), 600 + i * 1700);
  });
  setTimeout(onDone, 600 + lines.length * 1700 + 800);
}

intro.addEventListener('click', () => {
  if (phase !== 'idle') return;
  intro.classList.add('hidden');
  startMusic();
  phase = 'forming';
  const t = clock.getElapsedTime();
  phaseT = t;
  phaseT0 = t;
  setTimeout(() => {
    if (phase !== 'formed') return;
    phase = 'letter';
    showLines([...CONFIG.letterLines, CONFIG.signature], () => {
      letter.querySelectorAll('p').forEach(p => p.classList.remove('show'));
      setTimeout(() => {
        letter.innerHTML = '';
        action.classList.add('show');
      }, 1600);
    });
  }, (FORM_DUR + FORM_SPREAD + 1.2) * 1000);
});

action.addEventListener('click', () => {
  if (phase !== 'letter' && phase !== 'formed') return;
  action.classList.remove('show');
  controls.enabled = false;
  phase = 'burst';
  phaseT = clock.getElapsedTime();
});

function showFinal() {
  const p = document.createElement('p');
  p.className = 'final';
  p.textContent = CONFIG.finalLine;
  letter.innerHTML = '';
  letter.appendChild(p);
  setTimeout(() => p.classList.add('show'), 400);
  setTimeout(showEnding, CONFIG.endingDelay * 1000);
}

function showEnding() {
  phase = 'ending';
  phaseT = clock.getElapsedTime();
  endingScattered = false;
  controls.enabled = false;

  letter.querySelectorAll('p').forEach(p => p.classList.remove('show'));
  document.getElementById('dim').classList.add('show');
  document.querySelector('.tip').classList.remove('show');
  setTimeout(() => { letter.innerHTML = ''; }, 1600);
  startCamAnim(new THREE.Vector3(0, 0.8, 20), new THREE.Vector3(0, -0.2, 0), 6.5);

  const ending = document.getElementById('ending');
  const title = document.createElement('p');
  title.textContent = CONFIG.endingTitle;
  const sub = document.createElement('p');
  sub.className = 'sub';
  sub.textContent = CONFIG.endingSub;
  ending.insertBefore(title, ending.firstChild);
  ending.insertBefore(sub, document.getElementById('replay'));
  setTimeout(() => title.classList.add('show'), 6800);
  setTimeout(() => sub.classList.add('show'), 8300);
  const replay = document.getElementById('replay');
  replay.textContent = CONFIG.replayText;
  setTimeout(() => replay.classList.add('show'), 9800);
}

document.getElementById('replay').addEventListener('click', (e) => {
  e.stopPropagation();
  location.reload();
});

animate();

// Avisa al HTML de que la escena cargó correctamente
window.__TD_READY__ = true;

window.addEventListener('resize', () => {
  camera.aspect = window.innerWidth / window.innerHeight;
  camera.updateProjectionMatrix();
  renderer.setSize(window.innerWidth, window.innerHeight);
  composer.setSize(window.innerWidth, window.innerHeight);
});