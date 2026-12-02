(() => {
  'use strict';

  /* ---------- Configuración ---------- */
  const STRANDS = 40;   // hilos de luces que bajan desde la estrella
  const LEDS = 24;      // LEDs por hilo
  const FOCAL = 900;    // perspectiva

  const PALETTES = {
    rainbow: { name: 'Arcoíris', stops: ['#ff2a2a', '#ffb02e', '#e6ff3d', '#3dff6b', '#18d6ff', '#3a5bff', '#c13bff', '#ff3bb0'] },
    neon:    { name: 'Neón',     stops: ['#18f0ff', '#3a7bff', '#b13bff', '#ff3bd0', '#ff6a8a'] },
    warm:    { name: 'Cálido',   stops: ['#fff2c2', '#ffc857', '#ff9a2e', '#ff6a2e'] },
    cool:    { name: 'Hielo',    stops: ['#ffffff', '#bfe8ff', '#5fb8ff', '#3a6bff'] },
    xmas:    { name: 'Navidad',  stops: ['#ff2a2a', '#ffffff', '#22d65a', '#ffd23f'] },
    candy:   { name: 'Dulce',    stops: ['#ff5fa8', '#ffa6d6', '#b58cff', '#6fd0ff'] }
  };

  const EFFECTS = {
    static:  'Fijo',
    flow:    'Flujo',
    twinkle: 'Destellos',
    spiral:  'Espiral'
  };

  const state = { palette: 'rainbow', effect: 'flow', speed: 1, bright: 1.3, spin: true, rot: 0 };

  /* ---------- Datos de la plataforma (plantilla) ---------- */
  const data = window.__TUDETALLE_DATA__ || {};

  const mensajes = [
    'Brillas más que todas las luces de este árbol juntas.',
    'Te regalaría un diciembre eterno si pudiera envolverlo.',
    'Que esta Navidad te traiga tantas alegrías como luces tiene este árbol.',
    'Cada lucecita de este árbol es un deseo que pido por ti.',
    'No hay árbol de Navidad más bonito que el brillo de tus ojos.'
  ];

  const tituloEl = document.getElementById('titulo');
  tituloEl.textContent = data.titulo || 'Un árbol de luces para alegrar tu Navidad';

  const mensaje = (data.subtitulo && data.subtitulo.trim() !== '')
    ? data.subtitulo.trim()
    : mensajes[Math.floor(Math.random() * mensajes.length)];

  /* ---------- Utilidades de color ---------- */
  const hexToRgb = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16));
  Object.values(PALETTES).forEach(p => (p.rgb = p.stops.map(hexToRgb)));

  // Muestrea un gradiente cíclico (t entre 0 y 1, se repite)
  function sample(rgb, t) {
    t = ((t % 1) + 1) % 1;
    const n = rgb.length, x = t * n, i = Math.floor(x), f = x - i;
    const a = rgb[i % n], b = rgb[(i + 1) % n];
    return [a[0] + (b[0] - a[0]) * f, a[1] + (b[1] - a[1]) * f, a[2] + (b[2] - a[2]) * f];
  }

  /* ---------- LEDs ---------- */
  const leds = [];
  for (let s = 0; s < STRANDS; s++) {
    for (let j = 0; j < LEDS; j++) {
      leds.push({
        a: (s / STRANDS) * Math.PI * 2, // ángulo del hilo
        t: (j + 1) / LEDS,              // 0 = punta, 1 = base
        ph: Math.random() * Math.PI * 2 // fase para destellos
      });
    }
  }

  /* ---------- Canvas ---------- */
  const canvas = document.getElementById('tree');
  const ctx = canvas.getContext('2d');
  let W = 0, H = 0, dpr = 1;

  function resize() {
    dpr = Math.min(window.devicePixelRatio || 1, 2);
    W = window.innerWidth;
    H = window.innerHeight;
    canvas.width = W * dpr;
    canvas.height = H * dpr;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }
  window.addEventListener('resize', resize);
  resize();

  /* ---------- Color de cada LED según efecto ---------- */
  function ledColor(l, time) {
    const rgb = PALETTES[state.palette].rgb;
    const k = time * state.speed;
    let t, b = 1;
    switch (state.effect) {
      case 'static':  t = 1 - l.t; break;
      case 'flow':    t = (1 - l.t) * 0.9 - k * 0.12; break;
      case 'spiral':  t = (1 - l.t) * 0.6 + l.a / (Math.PI * 2) - k * 0.1; break;
      case 'twinkle':
        t = (1 - l.t) * 0.9 - k * 0.03;
        b = 0.25 + 0.75 * (0.5 + 0.5 * Math.sin(k * 3 + l.ph));
        break;
    }
    return { c: sample(rgb, t), b };
  }

  /* ---------- Dibujo ---------- */
  function glow(x, y, r, c, a) {
    const g = ctx.createRadialGradient(x, y, 0, x, y, r);
    const col = `${c[0] | 0},${c[1] | 0},${c[2] | 0}`;
    g.addColorStop(0, `rgba(255,255,255,${Math.min(a, 1)})`);
    g.addColorStop(0.18, `rgba(${col},${Math.min(a, 1)})`);
    g.addColorStop(0.5, `rgba(${col},${Math.min(a * 0.35, 1)})`);
    g.addColorStop(1, `rgba(${col},0)`);
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fill();
  }

  function star(cx, cy, R, c, pulse) {
    const pts = [];
    for (let i = 0; i < 10; i++) {
      const r = i % 2 ? R * 0.45 : R;
      const an = -Math.PI / 2 + (i * Math.PI) / 5;
      pts.push([cx + Math.cos(an) * r, cy + Math.sin(an) * r]);
    }
    glow(cx, cy, R * 3.2, c, 0.5 * pulse);
    ctx.beginPath();
    pts.forEach((p, i) => (i ? ctx.lineTo(p[0], p[1]) : ctx.moveTo(p[0], p[1])));
    ctx.closePath();
    ctx.fillStyle = `rgba(255,246,214,${0.9 * pulse})`;
    ctx.strokeStyle = 'rgba(255,255,255,0.9)';
    ctx.lineWidth = 1.5;
    ctx.fill();
    ctx.stroke();
  }

  /* ---------- Cinta 3D en espiral con el mensaje ---------- */
  const RIB = {
    turns: 3,        // vueltas alrededor del árbol
    width: 0.07,     // ancho de la cinta (relativo al alto del árbol)
    segments: 260,   // suavidad de la espiral
    t0: 0.93,        // inicio: cerca de la base
    t1: 0.14,        // final: cerca de la punta
    h: 128,          // alto de la textura del texto (px)
    speed: 150       // velocidad del texto (px de textura por segundo)
  };
  const RIB_PAD = 160;
  const ribRadius = t => 0.3 * t * 1.12 + 0.012; // un poco por fuera de las luces

  // Geometría precalculada (en unidades relativas al alto del árbol)
  const rib = { ang: [], t: [], u: [] };
  (function () {
    let acc = 0, prev = null;
    for (let i = 0; i <= RIB.segments; i++) {
      const k = i / RIB.segments;
      const t = RIB.t0 + (RIB.t1 - RIB.t0) * k;
      const ang = k * RIB.turns * Math.PI * 2;
      const r = ribRadius(t);
      const p = [Math.cos(ang) * r, t, Math.sin(ang) * r];
      if (prev) acc += Math.hypot(p[0] - prev[0], p[1] - prev[1], p[2] - prev[2]);
      prev = p;
      rib.ang.push(ang);
      rib.t.push(t);
      rib.u.push((acc / RIB.width) * RIB.h); // posición en píxeles de textura
    }
  })();

  // Textura con el mensaje repetido (se desplaza para animarlo)
  let tile = null, tileW = 0, ribOff = 0;

  function buildTile(texto) {
    const h = RIB.h, sep = '   ✦   ', MAXW = 4096;
    const fuente = px => `italic 500 ${px}px Fraunces, Georgia, serif`;
    const m = document.createElement('canvas').getContext('2d');
    let px = 74;
    m.font = fuente(px);
    let w = m.measureText(texto + sep).width;
    if (w > MAXW) {
      px = Math.max(40, (px * MAXW) / w);
      m.font = fuente(px);
      w = m.measureText(texto + sep).width;
    }
    tileW = Math.min(MAXW, Math.max(300, Math.ceil(w)));

    const c = document.createElement('canvas');
    c.width = tileW + RIB_PAD;
    c.height = h;
    const g = c.getContext('2d');

    const fondo = g.createLinearGradient(0, 0, 0, h);
    fondo.addColorStop(0, '#a50f1d');
    fondo.addColorStop(0.5, '#d7263d');
    fondo.addColorStop(1, '#8d0b17');
    g.fillStyle = fondo;
    g.fillRect(0, 0, c.width, h);

    g.fillStyle = '#f4c95d';
    g.fillRect(0, 6, c.width, 5);
    g.fillRect(0, h - 11, c.width, 5);
    g.fillStyle = 'rgba(255,236,170,0.55)';
    g.fillRect(0, 15, c.width, 2);
    g.fillRect(0, h - 17, c.width, 2);

    g.font = fuente(px);
    g.textBaseline = 'middle';
    g.textAlign = 'left';
    g.fillStyle = '#fff4d6';
    g.shadowColor = 'rgba(0,0,0,0.45)';
    g.shadowBlur = 6;
    // Se dibuja dos veces para que el empalme sea continuo
    g.fillText(texto + sep, 0, h / 2 + 3, tileW);
    g.fillText(texto + sep, tileW, h / 2 + 3, tileW);

    tile = c;
  }

  const esperaFuente = (document.fonts && document.fonts.load)
    ? Promise.race([document.fonts.load('italic 500 74px Fraunces'), new Promise(r => setTimeout(r, 2000))])
    : Promise.resolve();
  esperaFuente.catch(() => {}).then(() => buildTile(mensaje));

  // Dibuja la cinta: front=false → parte trasera (cara interior), front=true → parte delantera (con texto)
  function drawRibbon(front, P, semi, rot) {
    const S = RIB.segments;
    for (let i = 0; i < S; i++) {
      const a0 = rib.ang[i], a1 = rib.ang[i + 1];
      const mid = Math.sin((a0 + a1) / 2 + rot);   // < 0: mira hacia la cámara
      if ((mid < 0) !== front) continue;

      const t0 = rib.t[i], t1 = rib.t[i + 1];
      const o  = P(t0 - semi, a0);   // borde superior, inicio
      const xe = P(t1 - semi, a1);   // borde superior, final
      const ye = P(t0 + semi, a0);   // borde inferior, inicio
      const pe = P(t1 + semi, a1);   // borde inferior, final

      if (front && tile) {
        const sw = rib.u[i + 1] - rib.u[i];
        const sx = (rib.u[i] + ribOff) % tileW;
        ctx.setTransform(
          ((xe[0] - o[0]) / sw) * dpr, ((xe[1] - o[1]) / sw) * dpr,
          ((ye[0] - o[0]) / RIB.h) * dpr, ((ye[1] - o[1]) / RIB.h) * dpr,
          o[0] * dpr, o[1] * dpr
        );
        ctx.drawImage(tile, sx, 0, sw + 1, RIB.h, 0, 0, sw + 1, RIB.h);
        ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

        // Sombreado hacia los costados para dar volumen
        const shade = 0.55 * (1 + mid);
        if (shade > 0.02) {
          ctx.fillStyle = `rgba(40,0,6,${shade})`;
          ctx.beginPath();
          ctx.moveTo(o[0], o[1]); ctx.lineTo(xe[0], xe[1]); ctx.lineTo(pe[0], pe[1]); ctx.lineTo(ye[0], ye[1]);
          ctx.closePath();
          ctx.fill();
        }
      } else {
        ctx.fillStyle = front ? '#a50f1d' : '#5c0912';
        ctx.beginPath();
        ctx.moveTo(o[0], o[1]); ctx.lineTo(xe[0], xe[1]); ctx.lineTo(pe[0], pe[1]); ctx.lineTo(ye[0], ye[1]);
        ctx.closePath();
        ctx.fill();
      }
    }
  }

  let last = performance.now(), time = 0;

  function frame(now) {
    const dt = Math.min((now - last) / 1000, 0.05);
    last = now;
    time += dt;
    if (tileW) ribOff = (ribOff + RIB.speed * state.speed * dt) % tileW;
    if (state.spin) state.rot += dt * 0.35 * Math.max(state.speed, 0.15);

    ctx.clearRect(0, 0, W, H);

    // Dimensiones del árbol
    const treeH = Math.min(H * 0.7, W * 1.25);
    const R = treeH * 0.3;
    const cx = W / 2;
    const top = H * 0.5 - treeH * 0.52;
    const tilt = 0.16; // inclinación para ver la base como elipse

    // Proyección de un punto de la cinta (mismo sistema 3D que las luces)
    const P = (t, ang) => {
      const r = ribRadius(t) * treeH;
      const x3 = Math.cos(ang + state.rot) * r;
      const z3 = Math.sin(ang + state.rot) * r;
      const sc = FOCAL / (FOCAL + z3);
      return [cx + x3 * sc, top + treeH * t + z3 * tilt * sc];
    };
    const semi = RIB.width / 2;

    // Resplandor del suelo con el color de la base
    const baseCol = ledColor({ a: 0, t: 1, ph: 0 }, time).c;
    const gy = top + treeH;
    const gg = ctx.createRadialGradient(cx, gy, 0, cx, gy, R * 1.6);
    gg.addColorStop(0, `rgba(${baseCol[0] | 0},${baseCol[1] | 0},${baseCol[2] | 0},${0.28 * state.bright})`);
    gg.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.save();
    ctx.translate(0, 0);
    ctx.fillStyle = gg;
    ctx.beginPath();
    ctx.ellipse(cx, gy, R * 1.6, R * 0.5, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();

    // Proyección 3D de cada LED
    const proj = leds.map(l => {
      const ang = l.a + state.rot;
      const r = R * l.t;
      const x3 = Math.cos(ang) * r;
      const z3 = Math.sin(ang) * r;
      const sc = FOCAL / (FOCAL + z3);
      return {
        l,
        x: cx + x3 * sc,
        y: top + treeH * l.t + z3 * tilt * sc,
        sc,
        z: z3
      };
    });

    // Los de atrás primero
    proj.sort((p, q) => q.z - p.z);

    drawRibbon(false, P, semi, state.rot);

    ctx.globalCompositeOperation = 'lighter';

    // Hilos finos (cable casi invisible)
    ctx.lineWidth = 0.6;
    for (let s = 0; s < STRANDS; s++) {
      const ang = (s / STRANDS) * Math.PI * 2 + state.rot;
      const z3 = Math.sin(ang) * R;
      const sc = FOCAL / (FOCAL + z3);
      const col = ledColor({ a: (s / STRANDS) * Math.PI * 2, t: 0.7, ph: 0 }, time).c;
      ctx.strokeStyle = `rgba(${col[0] | 0},${col[1] | 0},${col[2] | 0},${0.1 * sc})`;
      ctx.beginPath();
      ctx.moveTo(cx, top);
      ctx.lineTo(cx + Math.cos(ang) * R * sc, top + treeH + z3 * tilt * sc);
      ctx.stroke();
    }

    // LEDs
    const depthFade = p => 0.8 + 0.2 * ((R - p.z) / (2 * R)); // los de atrás apenas más tenues
    for (const p of proj) {
      const { c, b } = ledColor(p.l, time);
      const a = b * state.bright * depthFade(p);
      const size = (3.5 + p.l.t * 3.5) * p.sc * (treeH / 600);
      glow(p.x, p.y, size * 3.4, c, a * 0.9);   // halo amplio
      glow(p.x, p.y, size * 1.3, c, a * 1.4);   // núcleo intenso
    }

    // Parte delantera de la cinta (con el mensaje)
    ctx.globalCompositeOperation = 'source-over';
    drawRibbon(true, P, semi, state.rot);
    ctx.globalCompositeOperation = 'lighter';

    // Poste central y estrella
    const starCol = sample(PALETTES[state.palette].rgb, -time * state.speed * 0.05);
    star(cx, top - 6, treeH * 0.035, starCol, 0.85 + 0.15 * Math.sin(time * 2.5));

    ctx.globalCompositeOperation = 'source-over';
    requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);

  /* ---------- Interfaz ---------- */
  const palettesEl = document.getElementById('palettes');
  const effectsEl = document.getElementById('effects');

  Object.entries(PALETTES).forEach(([key, p]) => {
    const b = document.createElement('button');
    b.className = 'swatch' + (key === state.palette ? ' active' : '');
    b.title = p.name;
    b.setAttribute('aria-label', 'Color ' + p.name);
    b.style.background = `linear-gradient(135deg, ${p.stops.join(',')})`;
    b.addEventListener('click', () => {
      state.palette = key;
      palettesEl.querySelectorAll('.swatch').forEach(x => x.classList.toggle('active', x === b));
    });
    palettesEl.appendChild(b);
  });

  Object.entries(EFFECTS).forEach(([key, name]) => {
    const b = document.createElement('button');
    b.className = 'chip' + (key === state.effect ? ' active' : '');
    b.textContent = name;
    b.addEventListener('click', () => {
      state.effect = key;
      effectsEl.querySelectorAll('.chip').forEach(x => x.classList.toggle('active', x === b));
    });
    effectsEl.appendChild(b);
  });

  document.getElementById('speed').addEventListener('input', e => (state.speed = +e.target.value));
  document.getElementById('bright').addEventListener('input', e => (state.bright = +e.target.value));
  document.getElementById('spin').addEventListener('change', e => (state.spin = e.target.checked));

  // Arrastrar para girar el árbol
  let dragX = null;
  canvas.addEventListener('pointerdown', e => { dragX = e.clientX; canvas.classList.add('dragging'); canvas.setPointerCapture(e.pointerId); });
  canvas.addEventListener('pointermove', e => {
    if (dragX === null) return;
    state.rot += (e.clientX - dragX) * 0.01;
    dragX = e.clientX;
  });
  const endDrag = () => { dragX = null; canvas.classList.remove('dragging'); };
  canvas.addEventListener('pointerup', endDrag);
  canvas.addEventListener('pointercancel', endDrag);
})();