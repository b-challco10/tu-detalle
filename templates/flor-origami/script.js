/* ============================================================
   DATOS DEL EDITOR
   ============================================================ */
const data = window.__TUDETALLE_DATA__ || {};

// El textarea entrega un texto con saltos de línea; también se acepta una lista
const aLineas = v => Array.isArray(v)
  ? v.map(s => String(s).trim()).filter(Boolean)
  : String(v || '').split(/\r?\n/).map(s => s.trim()).filter(Boolean);
const lineas = aLineas(data.letterLines);

const CONFIG = {
  toName:      (data.toName || '').trim(),
  introLine:   data.introLine  || 'Una flor, para ti',
  introHint:   data.introHint  || 'Toca para abrir',
  letterLines: lineas.length ? lineas : [
    'Eres la razón de mis sonrisas,',
    'la calma después de cada día,',
    'y el color de mis mejores momentos.',
    'Gracias por florecer a mi lado.',
  ],
  signature:   data.signature  || '— Con cariño',
  finalLine:   data.finalLine  || 'Esta flor nunca se marchita.',
  flowerColor: data.flowerColor || 'azul',
  replayText:  data.replayText || 'Ver otra vez',
};

/* ---------- Color de la flor (nombre o código hex) ---------- */
const norm = s => String(s || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').trim();
const COLORES = [
  [/azul|celeste|blue/,                  '#4a90d9'],
  [/ros|pink/,                           '#ee6aa7'],
  [/roj|red/,                            '#d93a4a'],
  [/amarill|yellow/,                     '#f2c230'],
  [/morad|lila|violeta|purple/,          '#8c68d6'],
  [/blanc|white/,                        '#f4f2ea'],
  [/naranj|orange/,                      '#f08a3c'],
];
function resolverColor(s) {
  const n = norm(s);
  if (/^#?[0-9a-f]{6}$/.test(n)) return '#' + n.replace('#', '');
  for (const [re, hex] of COLORES) if (re.test(n)) return hex;
  return '#4a90d9';
}
const FLOWER = resolverColor(CONFIG.flowerColor);

/* ============================================================
   LIENZO 2D
   Las coordenadas de las figuras son las de la imagen de referencia
   ============================================================ */
const canvas = document.getElementById('app');
const ctx = canvas.getContext('2d');
let W = 0, H = 0, escala = 1, ox = 0, oy = 0;

function ajustar() {
  const dpr = Math.min(window.devicePixelRatio || 1, 2);
  W = window.innerWidth; H = window.innerHeight;
  canvas.width = W * dpr; canvas.height = H * dpr;
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  // La planta ocupa x: 72..550, y: 36..588; se deja sitio abajo para el texto
  escala = Math.min(W * 0.94 / 480, H * 0.64 / 555);
  ox = W / 2 - 312 * escala;
  oy = H * 0.10 - 36 * escala;
}
ajustar();

/* ---------- Colores ---------- */
function tono(hex, f) { // f > 0 aclara, f < 0 oscurece
  const n = parseInt(hex.slice(1), 16), a = f < 0 ? 0 : 255, k = Math.abs(f);
  const c = [n >> 16, (n >> 8) & 255, n & 255].map(v => Math.round(v + (a - v) * k));
  return `rgb(${c.join(',')})`;
}
const VERDE = '#93b84a';

/* Cara de papel: polígono relleno con un pliegue fino */
function cara(puntos, color) {
  ctx.beginPath();
  puntos.forEach(([x, y], i) => i ? ctx.lineTo(x, y) : ctx.moveTo(x, y));
  ctx.closePath();
  ctx.fillStyle = color;
  ctx.fill();
  ctx.strokeStyle = 'rgba(20, 35, 55, 0.22)';
  ctx.lineWidth = 0.8;
  ctx.lineJoin = 'round';
  ctx.stroke();
}
function sombra(on) {
  ctx.shadowColor = on ? 'rgba(60, 60, 50, 0.20)' : 'transparent';
  ctx.shadowBlur = on ? 14 : 0;
  ctx.shadowOffsetX = on ? 5 : 0;
  ctx.shadowOffsetY = on ? 8 : 0;
}
function figura(contorno, base, caras) {
  sombra(true); cara(contorno, base); sombra(false);
  caras.forEach(([p, c]) => cara(p, c));
}
function girar(x, y, ang, fn) {
  ctx.save();
  ctx.translate(x, y); ctx.rotate(ang); ctx.translate(-x, -y);
  fn();
  ctx.restore();
}

/* ---------- Tallos ---------- */
function tallos() {
  ctx.strokeStyle = '#3f5233';
  ctx.lineCap = 'round';
  const t = (w, d) => { ctx.lineWidth = w; ctx.stroke(new Path2D(d)); };
  t(5,   'M252 586 C255 540 255 505 276 468 C292 432 318 405 318 360 C318 322 305 290 292 270 C292 235 305 200 322 170');
  t(4,   'M282 576 C278 535 270 505 278 470 C292 435 308 410 322 380 C340 340 355 310 370 275 C362 235 340 200 322 170');
  t(2.5, 'M292 270 C275 240 262 220 245 212');
  t(2.5, 'M245 212 C225 200 205 195 185 192');
  t(2.5, 'M255 222 C235 195 225 180 208 165');
  t(2.5, 'M245 212 C232 215 222 218 215 222');
  t(2.5, 'M370 275 C390 230 415 200 445 180');
}

/* ---------- Hojas ---------- */
const HOJAS = [
  { eje: [305, 405], dibujar() { // izquierda
    figura([[72,318],[130,305],[197,304],[222,318],[262,362],[305,405],[290,399],[240,398],[185,385],[135,355]], VERDE, [
      [[[72,318],[130,305],[197,304],[222,318],[262,362],[305,405],[215,345]], tono(VERDE,-0.18)],
      [[[72,318],[215,345],[305,405],[240,398],[185,385],[135,355]], tono(VERDE,0.22)],
      [[[72,318],[135,332],[185,385],[135,355]], tono(VERDE,-0.08)],
      [[[197,304],[215,345],[222,318]], tono(VERDE,-0.05)],
    ]);
  } },
  { eje: [308, 418], dibujar() { // grande, hacia arriba
    figura([[308,418],[335,370],[375,300],[425,262],[490,232],[535,196],[525,250],[495,300],[450,355],[400,385],[350,398]], VERDE, [
      [[[308,418],[335,370],[375,300],[425,262],[490,232],[535,196],[430,310]], tono(VERDE,0.25)],
      [[[308,418],[430,310],[535,196],[525,250],[495,300],[450,355],[400,385],[350,398]], tono(VERDE,-0.04)],
      [[[308,418],[430,310],[535,196],[470,295],[390,365]], tono(VERDE,-0.22)],
      [[[375,300],[405,330],[430,262]], tono(VERDE,0.14)],
      [[[405,330],[450,355],[400,385]], tono(VERDE,0.12)],
    ]);
  } },
  { eje: [298, 440], dibujar() { // derecha, abajo
    figura([[298,440],[340,408],[400,393],[470,405],[553,426],[490,438],[440,456],[385,455],[340,441]], VERDE, [
      [[[298,440],[340,408],[400,393],[470,405],[553,426],[420,433]], tono(VERDE,-0.12)],
      [[[298,440],[420,433],[553,426],[490,438],[440,456],[385,455],[340,441]], tono(VERDE,0.2)],
      [[[340,408],[360,436],[298,440]], tono(VERDE,0.1)],
      [[[420,433],[440,456],[490,438]], tono(VERDE,-0.06)],
    ]);
  } },
];

/* ---------- Capullos ---------- */
const CAPULLOS = [
  { eje: [192, 193], dibujar() {
    figura([[121,191],[143,171],[158,169],[186,185],[193,198],[172,213],[133,210]], VERDE, [
      [[[121,191],[143,171],[158,169],[165,192]], tono(VERDE,0.2)],
      [[[121,191],[165,192],[172,213],[133,210]], tono(VERDE,-0.12)],
      [[[165,192],[186,185],[193,198],[172,213]], tono(VERDE,0.05)],
    ]);
  } },
  { eje: [213, 170], dibujar() {
    figura([[178,140],[198,138],[213,150],[214,170],[196,170],[182,156]], VERDE, [
      [[[178,140],[198,138],[214,170]], tono(VERDE,-0.08)],
      [[[178,140],[214,170],[196,170],[182,156]], tono(VERDE,-0.28)],
    ]);
  } },
  { eje: [218, 205], dibujar() {
    figura([[218,204],[228,214],[224,244],[208,253],[190,246],[189,224],[200,208]], VERDE, [
      [[[218,204],[200,208],[189,224],[208,228]], tono(VERDE,0.28)],
      [[[218,204],[208,228],[208,253],[224,244],[228,214]], tono(VERDE,0.06)],
      [[[189,224],[208,228],[208,253],[190,246]], tono(VERDE,-0.15)],
    ]);
  } },
  { eje: [435, 183], dibujar() {
    figura([[433,184],[448,152],[470,139],[515,154],[505,164],[512,166],[488,198],[466,202]], VERDE, [
      [[[433,184],[448,152],[470,139],[478,170]], tono(VERDE,0.18)],
      [[[470,139],[515,154],[478,170]], tono(VERDE,0.3)],
      [[[433,184],[478,170],[466,202]], tono(VERDE,-0.2)],
      [[[478,170],[512,166],[488,198],[466,202]], tono(VERDE,-0.06)],
    ]);
  } },
];

/* ---------- Flor ---------- */
const CENTRO = [322, 168];
// c: contorno, d: mitad en sombra, l: pliegue claro
const PETALOS = [
  { c: [[318,150],[283,142],[238,97],[249,49],[303,63],[325,102],[322,140]], d: [[318,150],[325,102],[303,63],[290,105]], l: [[249,49],[290,105],[238,97]], f: -0.02 },
  { c: [[322,142],[335,92],[353,63],[394,36],[407,100],[368,140],[334,157]], d: [[334,157],[394,36],[407,100],[368,140]], l: [[353,63],[394,36],[345,125]], f: 0.04 },
  { c: [[335,158],[368,140],[403,114],[451,152],[428,186],[393,203],[345,182]], d: [[335,158],[451,152],[428,186],[393,203],[345,182]], l: [[403,114],[451,152],[385,148]], f: 0.02 },
  { c: [[328,180],[338,162],[384,168],[392,218],[386,248],[374,278],[330,250],[315,230]], d: [[328,180],[374,278],[330,250],[315,230]], l: [[338,192],[392,218],[374,278]], f: -0.04 },
  { c: [[316,176],[330,230],[300,265],[268,275],[259,214],[275,200],[305,172]], d: [[316,176],[268,275],[259,214],[275,200]], l: [[316,176],[330,230],[300,265]], f: -0.1 },
  { c: [[312,168],[306,180],[282,205],[253,214],[196,186],[217,148],[260,133],[295,150]], d: [[312,168],[196,186],[217,148],[260,133]], l: [[312,168],[253,214],[245,190]], f: -0.14 },
];
const luzActual = [0, 0, 0, 0, 0, 0];

function petalo(p, i, t) {
  const apertura = easeOutBack(clamp01((t - openAt[i]) / 1.5));
  const brillo = t > openAt[i] ? Math.max(0, 1 - (t - openAt[i]) / 2) : 0;
  // Cerrado: estrecho, corto y apuntando hacia arriba (capullo)
  const [cx, cy] = CENTRO;
  const punta = p.c.reduce((m, q) => Math.hypot(q[0]-cx, q[1]-cy) > Math.hypot(m[0]-cx, m[1]-cy) ? q : m);
  const ang = Math.atan2(punta[1] - cy, punta[0] - cx);
  let giro = -Math.PI / 2 + (i - 2.5) * 0.12 - ang;
  giro = Math.atan2(Math.sin(giro), Math.cos(giro));

  ctx.save();
  ctx.translate(cx, cy);
  ctx.rotate(ang + giro * (1 - apertura));
  ctx.scale(0.6 + 0.4 * apertura, 0.3 + 0.7 * apertura);
  ctx.rotate(-ang);
  ctx.translate(-cx, -cy);
  const base = p.f + brillo * 0.3;
  figura(p.c, tono(FLOWER, base + 0.08), [
    [p.d, tono(FLOWER, base - 0.2)],
    [p.l, tono(FLOWER, base + 0.28)],
  ]);
  ctx.restore();
}

function flor(t) {
  PETALOS.forEach((p, i) => petalo(p, i, t));
  const a = clamp01((t - Math.min(...openAt)) / 1.5);
  ctx.save();
  ctx.globalAlpha = a;
  // Pliegue central y estambre
  cara([[308,152],[322,142],[338,154],[332,172],[314,170]], tono(FLOWER,-0.45));
  cara([[314,154],[322,149],[331,156],[323,166]], tono(FLOWER,-0.65));
  cara([[318,172],[330,166],[338,180],[326,245],[314,232]], tono(FLOWER,0.1));
  cara([[318,172],[326,245],[314,232]], tono(FLOWER,-0.15));
  ctx.restore();
}

/* ---------- Pétalos de papel que caen ---------- */
const trozos = Array.from({ length: 22 }, () => nuevoTrozo(false));
function nuevoTrozo(arriba) {
  return {
    x: Math.random() * window.innerWidth,
    y: arriba ? -20 - Math.random() * 80 : -Math.random() * window.innerHeight,
    vy: 30 + Math.random() * 40, fase: Math.random() * 6,
    giro: (Math.random() - 0.5) * 2, r: 7 + Math.random() * 6,
  };
}
function caer(t, dt) {
  trozos.forEach((m, i) => {
    m.y += m.vy * dt;
    m.x += Math.sin(t * 0.9 + m.fase) * 25 * dt;
    if (m.y > H + 20) Object.assign(m, nuevoTrozo(true));
    ctx.save();
    ctx.translate(m.x, m.y);
    ctx.rotate(m.fase + t * m.giro);
    ctx.scale(Math.cos(t * 2 + m.fase), 1); // volteo del papel
    cara([[0,-m.r],[m.r*0.55,0],[0,m.r]], tono(FLOWER, 0.15));
    cara([[0,-m.r],[-m.r*0.55,0],[0,m.r]], tono(FLOWER, -0.1));
    ctx.restore();
  });
}

/* ============================================================
   ANIMACIÓN
   ============================================================ */
const inicio = performance.now();
const reloj = () => (performance.now() - inicio) / 1000;
const openAt = Array(6).fill(Infinity);
let ultimo = 0, cayendo = false, floreciendo = false;
const clamp01 = x => Math.min(1, Math.max(0, x));
const easeOutBack = x => 1 + 2.2 * Math.pow(x - 1, 3) + 1.2 * Math.pow(x - 1, 2);

function animate() {
  requestAnimationFrame(animate);
  const t = reloj();
  const dt = Math.min(t - ultimo, 0.05);
  ultimo = t;

  ctx.clearRect(0, 0, W, H);
  ctx.save();
  ctx.translate(ox, oy);
  ctx.scale(escala, escala);

  // Toda la planta se mece desde la base del tallo
  girar(266, 585, Math.sin(t * 0.8) * 0.02, () => {
    tallos();
    HOJAS.forEach((h, i) => girar(...h.eje, Math.sin(t * 1.2 + i * 1.7) * 0.03, () => h.dibujar()));
    CAPULLOS.forEach((c, i) => girar(...c.eje, Math.sin(t * 1.5 + i * 2.1) * 0.05, () => c.dibujar()));
    girar(...CENTRO, Math.sin(t * 1.1) * 0.035, () => flor(t));
  });
  ctx.restore();

  if (cayendo) caer(t, dt);
}

/* ============================================================
   FLUJO NARRATIVO
   ============================================================ */
const intro = document.getElementById('intro');
const tag = document.getElementById('toName');
const lineEl = document.getElementById('lineText');
const sigEl = document.getElementById('signature');
const finalEl = document.getElementById('finalLine');
const replay = document.getElementById('replay');

document.getElementById('introLine').textContent = CONFIG.introLine;
document.getElementById('introHint').textContent = CONFIG.introHint;
if (CONFIG.toName) tag.textContent = 'Para ' + CONFIG.toName;
replay.textContent = CONFIG.replayText;

const ORDEN = [0, 3, 1, 4, 2, 5]; // orden en que se abren los pétalos
const PASO = 2800;                 // ms por línea

function mostrarCarta() {
  const n = CONFIG.letterLines.length;
  let abiertos = 0;
  CONFIG.letterLines.forEach((txt, k) => {
    setTimeout(() => {
      lineEl.classList.remove('show');
      setTimeout(() => { lineEl.textContent = txt; lineEl.classList.add('show'); }, k ? 450 : 0);
      // Con cada línea se abren los pétalos que le corresponden
      const objetivo = Math.round(((k + 1) * 6) / n);
      const ahora = reloj();
      for (let j = abiertos; j < objetivo; j++) openAt[ORDEN[j]] = ahora + (j - abiertos) * 0.25;
      abiertos = Math.max(abiertos, objetivo);
    }, 400 + k * PASO);
  });
  setTimeout(() => {
    lineEl.classList.remove('show');
    cayendo = true;
    setTimeout(mostrarCierre, 900);
  }, 400 + n * PASO);
}

function mostrarCierre() {
  sigEl.textContent = CONFIG.signature;
  finalEl.textContent = CONFIG.finalLine;
  sigEl.classList.add('show');
  setTimeout(() => finalEl.classList.add('show'), 900);
  setTimeout(() => replay.classList.add('show'), 2400);
}

intro.addEventListener('click', () => {
  if (floreciendo) return;
  floreciendo = true;
  intro.classList.add('hidden');
  if (CONFIG.toName) tag.classList.add('show');
  mostrarCarta();
});

replay.addEventListener('click', () => location.reload());

window.addEventListener('resize', ajustar);

animate();
window.__TD_READY__ = true;