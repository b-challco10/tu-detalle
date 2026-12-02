/*
  LETRA + TIEMPOS (tú la completas)
  ---------------------------------
  t    = segundo de la canción en que aparece la línea
  text = la línea de la letra
  end  = (opcional) segundo en que desaparece; si no lo pones, desaparece
         cuando empieza la siguiente línea

  Cómo sacar los tiempos:
    1) Pon SYNC_MODE = true.
    2) Abre la página, toca "Comenzar" y pulsa cualquier tecla cada vez que
       empiece una línea: la consola (F12) muestra el segundo exacto.
    3) Copia esos segundos en la lista y vuelve a poner SYNC_MODE = false.
*/
window.SYNC_MODE = false;
window.LYRICS = [
  { t: 0.0,  text: "I found a love for me" },
  { t: 10.0,  text: "Darling, just dive right " },
  { t: 16.0,  text: "in and follow my lead" },
  { t: 20.0, text: "Well, I found a girl, beautiful and sweet" },
  { t: 26.0, text: "Oh, I never knew you were " },
  { t: 38.0, text: "the someone waiting for me" },
  { t: 33.0, text: "'Cause we were just kids when we fell in love, " },
  { t: 37.0, text: "not knowing what it was" },
  { t: 40.0, text: "I will not give you up this time" },
  { t: 47.0, text: "Darling, just kiss me slow, " },
  { t: 52.0, text: "your heart is all I own" },
  { t: 57.0, text: "And in your eyes, you're holding mine" },
  { t: 62.0, text: "Baby, I'm dancin' in the dark " },
  { t: 70.0, text: "with you between my arms" },
  { t: 75.0, text: "Barefoot on the grass, " },
  { t: 78.0, text: "listening to our favorite song" },
  { t: 81.0, text: "When you said you looked a mess, " },
  { t: 85.0, text: "I whispered underneath my breath" },
  { t: 88.0, text: "But you heard it, \"Darling, \"" },
  { t: 90.0, text: "look what you've done" },
];


/* ================= FUEGOS ARTIFICIALES ================= */
(() => {
  const $ = id => document.getElementById(id);
  const sctx = $('stars').getContext('2d'), gctx = $('glow').getContext('2d'),
        ctx = $('fx').getContext('2d'), lctx = $('land').getContext('2d');
  const cvs = ['stars', 'glow', 'fx', 'land'].map($);
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const rand = (a, b) => a + Math.random() * (b - a);
  const pick = a => a[(Math.random() * a.length) | 0];
  const TAU = Math.PI * 2;
  let W, H, DPR, HY;

  // Tonos (hue) románticos: rosa, carmesí, magenta, coral, lila, oro
  const HUES = [345, 350, 330, 10, 285, 42];

  function resize() {
    DPR = Math.min(devicePixelRatio || 1, 2);
    W = innerWidth; H = innerHeight; HY = H * .9;
    cvs.forEach(c => { c.width = W * DPR; c.height = H * DPR; });
    [sctx, gctx, ctx, lctx].forEach(c => c.setTransform(DPR, 0, 0, DPR, 0, 0));
    ctx.lineCap = 'round';
    drawStars(); drawLand();
  }

  function drawStars() {
    sctx.clearRect(0, 0, W, H);
    const n = Math.round(W * H / 8000);
    for (let i = 0; i < n; i++) {
      sctx.fillStyle = `hsla(${pick([330, 40, 0, 260])},60%,92%,${rand(.15, .85)})`;
      sctx.beginPath(); sctx.arc(Math.random() * W, Math.random() * HY * .9, rand(.3, 1.2), 0, TAU); sctx.fill();
    }
  }

  // Horizonte: bruma rosada, colinas y ciudad en silueta con ventanas
  function drawLand() {
    lctx.clearRect(0, 0, W, H);
    const g = lctx.createLinearGradient(0, H * .6, 0, HY);
    g.addColorStop(0, 'rgba(255,80,130,0)'); g.addColorStop(1, 'rgba(255,80,130,.18)');
    lctx.fillStyle = g; lctx.fillRect(0, H * .6, W, HY - H * .6);
    lctx.fillStyle = '#14081f'; lctx.beginPath(); lctx.moveTo(0, H);
    for (let x = 0; x <= W; x += 8) lctx.lineTo(x, HY - 22 - Math.sin(x * .004 + 1) * 16 - Math.sin(x * .011) * 8);
    lctx.lineTo(W, H); lctx.fill();
    const k = Math.min(1, H / 700 + .3);
    let x = -10;
    while (x < W) {
      const w = rand(14, 40), h = rand(8, 62) * k;
      lctx.fillStyle = '#07030d'; lctx.fillRect(x, HY - h + 10, w, h + H);
      lctx.fillStyle = 'rgba(255,200,120,.75)';
      for (let wy = HY - h + 16; wy < HY + 4; wy += 9)
        for (let wx = x + 4; wx < x + w - 4; wx += 8)
          if (Math.random() < .12) lctx.fillRect(wx, wy, 2, 3);
      x += w + rand(0, 6);
    }
    lctx.fillStyle = '#07030d'; lctx.fillRect(0, HY + 10, W, H);
  }

  const parts = [], rockets = [], flashes = [], smoke = [];
  const MAX = 3600;

  function spark(x, y, vx, vy, o) {
    if (parts.length > MAX) return;
    parts.push(Object.assign({
      x, y, px: x, py: y, vx, vy, hue: 345, sat: 95, l: 62, life: 90, size: 1.8,
      drag: .955, grav: .03, shed: 0, flick: false, crackle: false
    }, o, { max: o.life }));
  }

  // --- Formas de explosión (física realista: cascarón esférico proyectado a 2D) ---
  function sphere(x, y, o) {
    for (let i = 0; i < o.n; i++) {
      const z = rand(-1, 1), a = rand(0, TAU), r = Math.sqrt(1 - z * z), v = o.v * rand(.94, 1.04);
      const hue = o.hue2 !== undefined && i % 2 ? o.hue2 : o.hue;
      spark(x, y, Math.cos(a) * r * v, Math.sin(a) * r * v, {
        hue, sat: o.sat || 95, l: o.l || 62, life: rand(o.life[0], o.life[1]), size: o.size || 1.8,
        drag: o.drag, grav: o.grav, shed: o.shed || 0, flick: o.flick, crackle: o.crackle
      });
    }
  }
  function heart(x, y, hue) {
    const k = Math.min(Math.min(W, H) * .00048, .5) * rand(.92, 1.08), rot = rand(-.2, .2);
    const c = Math.cos(rot), s = Math.sin(rot);
    for (const [scale, n, h, l] of [[1, 150, hue, 62], [.5, 64, 45, 76]]) {
      for (let i = 0; i < n; i++) {
        const t = (i / n) * TAU;
        const hx = 16 * Math.pow(Math.sin(t), 3);
        const hy = -(13 * Math.cos(t) - 5 * Math.cos(2 * t) - 2 * Math.cos(3 * t) - Math.cos(4 * t));
        const vx = hx * k * scale, vy = hy * k * scale;
        spark(x, y, vx * c - vy * s, vx * s + vy * c, { hue: h, l, life: rand(95, 120), size: 2.1, drag: .955, grav: .014, flick: true, shed: .05 });
      }
    }
  }
  function ring(x, y, hue) {
    const tilt = rand(.35, 1), rot = rand(0, TAU), c = Math.cos(rot), s = Math.sin(rot);
    for (let i = 0; i < 80; i++) {
      const a = (i / 80) * TAU, vx = Math.cos(a) * 4.8, vy = Math.sin(a) * 4.8 * tilt;
      spark(x, y, vx * c - vy * s, vx * s + vy * c, { hue, life: rand(85, 105), size: 2, drag: .96, grav: .02, flick: true });
    }
    sphere(x, y, { n: 40, v: 1.8, hue: 45, l: 78, life: [55, 80], drag: .95, grav: .03 });
  }
  const SHAPES = {
    peony: (x, y, h) => sphere(x, y, { n: 170, v: 5.4, hue: h, hue2: h + 14, life: [80, 110], drag: .955, grav: .03, flick: true }),
    chrysanthemum: (x, y, h) => sphere(x, y, { n: 120, v: 5.6, hue: h, life: [115, 155], drag: .968, grav: .045, shed: .22, size: 2 }),
    willow: (x, y) => sphere(x, y, { n: 110, v: 4.6, hue: 42, sat: 95, l: 68, life: [170, 230], drag: .972, grav: .055, shed: .5, size: 1.8 }),
    crackle: (x, y, h) => sphere(x, y, { n: 100, v: 5, hue: h, life: [70, 95], drag: .955, grav: .035, crackle: true }),
    heart, ring
  };

  function burst(x, y, shape, hue) {
    SHAPES[shape](x, y, hue);
    flashes.push({ x, y, hue, a: 1 });
    for (let i = 0; i < 6; i++)
      smoke.push({ x: x + rand(-60, 60), y: y + rand(-50, 50), r: rand(50, 90), a: rand(.05, .09), age: 0, life: rand(320, 460), vx: rand(-.05, .12), hue });
  }

  // --- Cohete: asciende con la altura exacta que necesita (v² = 2·g·h) ---
  const RG = .06;
  function launch(shape) {
    const x = rand(W * .2, W * .8), ty = rand(H * .14, H * .42);
    const hue = shape === 'heart' ? pick([345, 350, 335]) : pick(HUES);
    rockets.push({ x, y: HY, vx: rand(-.15, .15), vy: -Math.sqrt(2 * RG * (HY - ty)), shape, hue, ph: rand(0, TAU) });
  }
  function updateRocket(r, dt) {
    r.vy += RG * dt; r.ph += .3 * dt;
    r.x += (r.vx + Math.sin(r.ph) * .12) * dt; r.y += r.vy * dt;
    for (let i = 0; i < 2; i++)
      spark(r.x + rand(-1, 1), r.y, rand(-.25, .25), rand(.3, 1.4), { hue: 32, sat: 100, l: 72, life: rand(16, 34), size: 1.4, drag: .93, grav: .06 });
    if (r.vy > -.5) { burst(r.x, r.y, r.shape, r.hue); return true; }
    return false;
  }

  // --- Coreografía ---
  const SCRIPT = ['heart', 'chrysanthemum', 'ring', 'heart', 'willow', 'crackle', 'peony', 'heart'];
  const FINALE = ['peony', 'chrysanthemum', 'heart', 'crackle', 'willow', 'heart'];
  let step = 0, timer = 45; const queue = [];

  function frame(now) {
    const dt = Math.min((now - last) / 16.667, 3) * (reduce ? .6 : 1); last = now;

    // Estela persistente: se desvanece el cuadro anterior en lugar de borrarlo
    ctx.globalCompositeOperation = 'destination-out';
    ctx.fillStyle = `rgba(0,0,0,${1 - Math.pow(.8, dt)})`; ctx.fillRect(0, 0, W, H);

    // Capa de luz: humo iluminado + resplandor del estallido sobre el cielo
    gctx.clearRect(0, 0, W, H);
    gctx.globalCompositeOperation = 'source-over';
    for (let i = smoke.length - 1; i >= 0; i--) {
      const m = smoke[i]; m.age += dt; m.x += m.vx * dt; m.r += .08 * dt;
      const t = m.age / m.life; if (t >= 1) { smoke.splice(i, 1); continue; }
      const lit = Math.max(0, 1 - t * 5), fade = Math.sin(Math.min(t * 6, 1) * Math.PI / 2) * (1 - t);
      const R = 90 + lit * 150, G = 70 + lit * 60, B = 110 + lit * 50;
      const g = gctx.createRadialGradient(m.x, m.y, 0, m.x, m.y, m.r);
      g.addColorStop(0, `rgba(${R},${G},${B},${m.a * fade})`); g.addColorStop(1, `rgba(${R},${G},${B},0)`);
      gctx.fillStyle = g; gctx.fillRect(m.x - m.r, m.y - m.r, m.r * 2, m.r * 2);
    }
    gctx.globalCompositeOperation = 'lighter';
    for (let i = flashes.length - 1; i >= 0; i--) {
      const f = flashes[i], R = Math.max(W, H) * .6;
      const g = gctx.createRadialGradient(f.x, f.y, 0, f.x, f.y, R);
      g.addColorStop(0, `hsla(${f.hue},90%,65%,${f.a * .3})`); g.addColorStop(1, `hsla(${f.hue},90%,50%,0)`);
      gctx.fillStyle = g; gctx.fillRect(0, 0, W, H);
      f.a *= Math.pow(.9, dt); if (f.a < .02) flashes.splice(i, 1);
    }

    // Programación de lanzamientos
    timer -= dt;
    if (timer <= 0) {
      const shape = SCRIPT[step % SCRIPT.length]; launch(shape);
      if (++step % SCRIPT.length === 0) FINALE.forEach((s, i) => queue.push({ d: 95 + i * 14, s }));
      timer = shape === 'heart' ? rand(100, 130) : rand(55, 85);
    }
    for (let i = queue.length - 1; i >= 0; i--) { queue[i].d -= dt; if (queue[i].d <= 0) { launch(queue[i].s); queue.splice(i, 1); } }

    ctx.globalCompositeOperation = 'lighter';
    for (let i = rockets.length - 1; i >= 0; i--) {
      const r = rockets[i];
      if (updateRocket(r, dt)) rockets.splice(i, 1);
      else { ctx.fillStyle = 'hsl(45,100%,90%)'; ctx.beginPath(); ctx.arc(r.x, r.y, 2, 0, TAU); ctx.fill(); }
    }

    for (let i = parts.length - 1; i >= 0; i--) {
      const p = parts[i];
      p.px = p.x; p.py = p.y;
      const d = Math.pow(p.drag, dt);
      p.vx *= d; p.vy = p.vy * d + p.grav * dt;
      p.x += (p.vx + .015) * dt; p.y += p.vy * dt; p.life -= dt;
      if (p.life <= 0) {
        if (p.crackle) for (let k = 0; k < 4; k++) {
          const a = rand(0, TAU), v = rand(.6, 2.2);
          spark(p.x, p.y, Math.cos(a) * v, Math.sin(a) * v, { hue: 48, sat: 100, l: 88, life: rand(8, 18), size: 1.3, drag: .92, grav: .03 });
        }
        parts.splice(i, 1); continue;
      }
      if (p.shed && Math.random() < p.shed * dt)
        spark(p.x, p.y, rand(-.25, .25), rand(-.1, .4), { hue: p.hue, sat: 95, l: 70, life: rand(22, 42), size: 1.1, drag: .93, grav: .035 });

      const t = p.life / p.max, f = 1 - t;
      let a = t * t * (p.flick && f > .5 && Math.random() < .3 ? .2 : 1);
      // Temperatura del color: blanco-caliente al nacer → tono propio → brasa anaranjada al morir
      let hue = p.hue, sat = p.sat, l = p.l;
      if (f < .1) { hue = 48; sat = 100; l = 92; }
      else if (f > .78) { hue = 22; l = 48; }
      ctx.strokeStyle = `hsla(${hue},${sat}%,${l}%,${a})`;
      ctx.lineWidth = p.size * (.5 + t * .5);
      ctx.beginPath(); ctx.moveTo(p.px, p.py); ctx.lineTo(p.x, p.y); ctx.stroke();
      if (f < .5 && p.size > 1.5) {
        ctx.fillStyle = `hsla(${hue},${sat}%,${l}%,${a * .12})`;
        ctx.beginPath(); ctx.arc(p.x, p.y, p.size * 3, 0, TAU); ctx.fill();
      }
    }
    requestAnimationFrame(frame);
  }

  let last = performance.now();
  window.fireworkShow = { launch };
  addEventListener('resize', resize);
  resize();
  requestAnimationFrame(frame);
})();


/* ================= KARAOKE ================= */
(() => {
  const lines = (window.LYRICS || []).slice().sort((a, b) => a.t - b.t);
  const el = document.getElementById('lyric');
  const audio = document.getElementById('song');
  const btn = document.getElementById('start');

  const FADE_OUT = 0.55;       // segundos de desvanecimiento antes de terminar la línea
  const REVEAL = 0.55;         // fracción de la línea usada para ir mostrando palabra por palabra
  const FIREWORK_EVERY = 3;    // lanza un corazón cada N líneas (0 = desactivado)

  let running = false, useAudio = false, t0 = 0, idx = -1, shown = false;

  // Reloj maestro: el audio manda; si no hay audio, usa un cronómetro interno
  const clock = () => (useAudio ? audio.currentTime : (performance.now() - t0) / 1000);
  const endOf = i => lines[i].end ?? (lines[i + 1] ? lines[i + 1].t : lines[i].t + 4);

  function render(i) {
    const dur = Math.max(endOf(i) - lines[i].t, 1);
    const words = lines[i].text.split(/\s+/).filter(Boolean);
    el.textContent = '';
    words.forEach((w, k) => {
      const s = document.createElement('span');
      s.textContent = w;
      s.style.setProperty('--d', ((k / words.length) * dur * REVEAL).toFixed(2) + 's');
      el.appendChild(s);
      el.appendChild(document.createTextNode(' '));
    });
    void el.offsetWidth;        // reinicia la transición
    el.classList.add('on');
    shown = true;
  }

  function tick() {
    if (running && lines.length) {
      const t = clock();
      let i = -1;
      for (let k = 0; k < lines.length; k++) { if (lines[k].t <= t) i = k; else break; }

      if (i !== idx) {                       // cambió la línea (también funciona si adelantas el audio)
        idx = i;
        el.classList.remove('on'); shown = false;
        if (i >= 0 && lines[i].text) {
          render(i);
          if (FIREWORK_EVERY && i % FIREWORK_EVERY === 0 && window.fireworkShow) window.fireworkShow.launch('heart');
        }
      }
      if (shown && t > endOf(idx) - FADE_OUT) { el.classList.remove('on'); shown = false; }
    }
    requestAnimationFrame(tick);
  }

  btn.addEventListener('click', async () => {
    btn.classList.add('hide');
    try { await audio.play(); useAudio = true; }
    catch (e) { useAudio = false; t0 = performance.now(); }   // sin audio: cronómetro interno
    running = true;
  });

  audio.addEventListener('ended', () => { running = false; el.classList.remove('on'); });

  if (window.SYNC_MODE) addEventListener('keydown', () => console.log(clock().toFixed(2)));

  requestAnimationFrame(tick);
})();