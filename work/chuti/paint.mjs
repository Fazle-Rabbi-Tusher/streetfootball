// Chuti: the pencil case. Everything flat on the screen is made of what a school kid has in the bag:
// ruled exercise-book paper, tape, a ball pen, a highlighter, a slate and chalk, a fat brush, and the
// comic-book lettering the shouting is done in. The pages (skin.mjs) and the match display (hud.mjs) are built from it.
import { GG } from './gg.mjs';
(function () {
  const U = GG.U, TAU = U.TAU, PI = Math.PI, C01 = U.clamp01, H = U.hash;
  const FB = '"Noto Sans Bengali", "Nirmala UI", system-ui, sans-serif';
  // b: tar brush on a wall, c: comic, h: handwriting, t: plain
  const FN = { b: '"Alkatra", "Atma", ' + FB, c: '"Atma", ' + FB, h: '"Kalam", "Atma", ' + FB, t: '"Baloo Da 2", ' + FB };
  const K = {
    ink: '#10262b', pen: '#21459f', pencil: '#5b6068', paper: '#f8efd5', cream: '#fff8e4', red: '#dc2333', mari: '#ffb41c', yellow: '#ffe04a', green: '#0c7a55', bottle: '#0a3a33',
    ember: '#ff7a1a', slate: '#2a3a3d', wood: '#c98a4b'
  };
  const P = GG.paint = { K, ctx: null, time: 0 };
  let ctx = null, SC = 1;
  P.use = function (c, t) { ctx = P.ctx = c; P.time = t; SC = Math.round(U.clamp(c.getTransform().a, 0.5, 2) * 100) / 100; c.lineCap = 'round'; c.lineJoin = 'round'; c.globalAlpha = 1; };

  // ------------------------------------------------------------------ things drawn once and kept
  const kept = new Map(); let keptN = 0;
  const spare = (w, h) => { const c = document.createElement('canvas'); c.width = Math.max(1, Math.ceil(w * SC)); c.height = Math.max(1, Math.ceil(h * SC)); const g = c.getContext('2d'); g.scale(SC, SC); g.lineCap = 'round'; g.lineJoin = 'round'; return g; };
  function keep(key, w, h, draw) {
    if (!key) { const g = spare(w, h); draw(g); return g.canvas; }
    key += '@' + SC; let c = kept.get(key);
    if (!c) { if (keptN > (GG.gfx && GG.gfx.held ? 1.2e7 : 3e7)) { kept.clear(); keptN = 0; } const g = spare(w, h); draw(g); c = g.canvas; keptN += c.width * c.height; kept.set(key, c); }
    return c;
  }
  // Letters that came late (a slow connection): whatever was written without them is written again.
  if (document.fonts && document.fonts.addEventListener) document.fonts.addEventListener('loadingdone', () => { kept.clear(); keptN = 0; wide.clear(); });

  // ------------------------------------------------------------------ shapes
  function rr(g, x, y, w, h, r) { g.beginPath(); if (g.roundRect) { g.roundRect(x, y, w, h, r); return; } const q = Math.min(r, w / 2, h / 2); g.moveTo(x + q, y); g.arcTo(x + w, y, x + w, y + h, q); g.arcTo(x + w, y + h, x, y + h, q); g.arcTo(x, y + h, x, y, q); g.arcTo(x, y, x + w, y, q); g.closePath(); }
  const poly = (g, p) => { g.beginPath(); g.moveTo(p[0], p[1]); for (let i = 2; i < p.length; i += 2) g.lineTo(p[i], p[i + 1]); g.closePath(); };
  P.box = function (x, y, w, h, r, col, line, lw) { rr(ctx, x, y, w, h, r); if (line) { ctx.lineWidth = lw || 2.4; ctx.strokeStyle = line; ctx.stroke(); } ctx.fillStyle = col; ctx.fill(); };
  P.poly = (p, col, line, lw) => { poly(ctx, p); if (line) { ctx.lineJoin = 'round'; ctx.lineWidth = lw || 2.4; ctx.strokeStyle = line; ctx.stroke(); } if (col) { ctx.fillStyle = col; ctx.fill(); } };

  // A pen line through some points, a little unsteady. Every quarter second it is drawn afresh, so it breathes.
  function pen(g, pts, o) {
    const n = pts.length / 2, j = o.j == null ? 0.7 : o.j, s = (o.seed || 0) + (o.still ? 0 : (Math.floor(P.time * 4) % 3) * 17.3), q = i => (H(i * 1.91 + s) - 0.5) * 2 * j;
    const X = i => pts[(i % n) * 2] + q(i % n), Y = i => pts[(i % n) * 2 + 1] + q((i % n) + 50);
    g.beginPath();
    if (o.hard) { g.moveTo(X(0), Y(0)); for (let i = 1; i < n; i++) g.lineTo(X(i), Y(i)); if (o.close) g.closePath(); }
    else if (o.close) { g.moveTo((X(0) + X(1)) / 2, (Y(0) + Y(1)) / 2); for (let i = 1; i <= n; i++) g.quadraticCurveTo(X(i), Y(i), (X(i) + X(i + 1)) / 2, (Y(i) + Y(i + 1)) / 2); }
    else { g.moveTo(X(0), Y(0)); for (let i = 1; i < n - 1; i++) g.quadraticCurveTo(X(i), Y(i), (X(i) + X(i + 1)) / 2, (Y(i) + Y(i + 1)) / 2); g.lineTo(X(n - 1), Y(n - 1)); }
    if (o.fill) { g.fillStyle = o.fill; g.fill(); }
    if (o.col !== null) { g.lineWidth = o.w || 2; g.strokeStyle = o.col || K.pen; g.stroke(); }
  }
  P.pen = (pts, o) => pen(ctx, pts, o || {});

  // ------------------------------------------------------------------ lettering
  // o: f font (b c h t), al align, w weight, st outline, sw its width, mw widest it may get, drop hard shadow offset
  const font = (size, o) => ((o && o.w) || (o && o.f === 'h' ? 400 : 700)) + ' ' + size + 'px ' + FN[(o && o.f) || 'c'];
  P.txt = function (s, x, y, size, col, o) {
    o = o || {}; let k = 1; if (o.mw) { const m = P.tw(s, size, o); if (m > o.mw) k = o.mw / m; }
    ctx.font = font(size * k, o); ctx.textAlign = o.al || 'center'; ctx.textBaseline = 'middle';
    if (o.st) { ctx.lineJoin = 'round'; ctx.lineWidth = o.sw || size * 0.24; ctx.strokeStyle = o.st; if (o.drop) ctx.strokeText(s, x + o.drop * 0.5, y + o.drop); ctx.strokeText(s, x, y); }
    ctx.fillStyle = col; ctx.fillText(s, x, y);
  };
  const wide = new Map(), metre = (s, size, o) => { const k = size + ((o && o.f) || '') + ((o && o.w) || '') + '|' + s; let m = wide.get(k); if (!m) { if (wide.size > 1500) wide.clear(); ctx.font = font(size, o); m = ctx.measureText(s); wide.set(k, m); } return m; };      // measured once
  P.tw = (s, size, o) => metre(s, size, o).width;

  // A shouted word: slanted, two tones with printer's dots, a lit edge, a fat dark outline pushed out to one side.
  // o: f, fill, lo (dots), hi (lit edge), out, ow outline, ex ey push, skew, rim (a thin second line), rot, k scale, a alpha, al; dry: only paint it, for later
  P.comic = function (s, x, y, size, o) {
    o = o || {}; const f = o.f || 'c', out = o.out || K.ink, ow = o.ow == null ? size * 0.13 : o.ow, ex = o.ex == null ? size * 0.05 : o.ex, ey = o.ey == null ? size * 0.10 : o.ey, sk = o.skew == null ? 0.16 : o.skew, fill = o.fill || K.mari, lo = o.lo || K.ember, hi = o.hi || '#fff6cf';
    const w = P.tw(s, size, { f }), pad = ow + Math.max(Math.abs(ex), Math.abs(ey)) + size * 0.12, W = w + Math.abs(sk) * size * 1.5 + pad * 2, T = size * 1.62 + pad * 2;
    const c = keep(['cm', s, size, f, fill, lo, hi, out, ow, ex, ey, sk, o.rim || ''].join('|'), W, T, g => {
      const put = q => { q.translate(W / 2, T / 2 + size * 0.05); q.transform(1, 0, -sk, 1, 0, 0); q.font = font(size, { f }); q.textAlign = 'center'; q.textBaseline = 'middle'; };
      put(g); g.strokeStyle = out; g.lineWidth = ow * 2; const n = Math.max(1, Math.ceil(Math.max(Math.abs(ex), Math.abs(ey)) / Math.max(2, Math.sqrt(ow * 1.6)))); for (let i = n; i >= 0; i--) g.strokeText(s, (ex * i) / n, (ey * i) / n);
      if (o.rim) { g.strokeStyle = o.rim; g.lineWidth = ow * 1.15; g.strokeText(s, 0, 0); g.strokeStyle = out; g.lineWidth = ow * 0.55; g.strokeText(s, 0, 0); }
      const t = spare(W, T), d = size * 0.026; put(t); t.fillStyle = hi; t.fillText(s, 0, 0); t.globalCompositeOperation = 'source-atop'; t.fillStyle = t.strokeStyle = fill; t.lineWidth = size * 0.012; t.fillText(s, d, d * 1.3); t.strokeText(s, d, d * 1.3);
      t.fillStyle = lo; const st = Math.max(3.4, size * 0.055); for (let j = 0, yy = -size * 0.06; yy < size * 0.85; yy += st * 0.86, j++) { const r = st * U.clamp(0.10 + (yy + size * 0.06) / size * 1.2, 0.1, 0.74); t.beginPath(); for (let xx = -w / 2 - size * 0.3 + (j % 2) * st * 0.5; xx < w / 2 + size * 0.3; xx += st) { t.moveTo(xx + r, yy); t.arc(xx, yy, r, 0, TAU); } t.fill(); }
      g.setTransform(1, 0, 0, 1, 0, 0); g.drawImage(t.canvas, 0, 0);
    }); if (o.dry) return w;
    const e = pad + Math.abs(sk) * size * 0.4; ctx.save(); ctx.translate(x, y); if (o.rot) ctx.rotate(o.rot); if (o.k != null) ctx.scale(o.k, o.k); if (o.a != null) ctx.globalAlpha *= o.a;
    ctx.drawImage(c, o.al === 'left' ? -e : o.al === 'right' ? e - W : -W / 2, -T / 2 - size * 0.05, W, T); ctx.restore(); return w;
  };

  // ------------------------------------------------------------------ paper
  // The outline of a sheet. t: which sides are torn by hand (l r t b); the rest are cut straight.
  function rim(w, h, t, seed, inset) {
    const p = [], r = i => H(i * 2.31 + seed * 7.7) - 0.5; let n = 0;
    const side = (x0, y0, x1, y1, torn, nx, ny) => {
      const L = U.len(x1 - x0, y1 - y0), m = Math.max(1, Math.round(L / (torn ? 6.5 : 46)));
      for (let i = 0; i < m; i++, n++) { const u = i / m, d = torn ? r(n) * 5.2 + Math.sin(u * L * 0.045 + seed * 5) * 1.7 + Math.sin(u * L * 0.013 + seed) * 1.5 + inset * (1.5 + r(n + 0.5) * 1.6) : r(n) * 0.9, z = torn ? r(n + 90) * 2.5 : 0; p.push(x0 + (x1 - x0) * u + nx * d + z * Math.abs(ny), y0 + (y1 - y0) * u + ny * d + z * Math.abs(nx)); }
    };
    side(0, 0, w, 0, t.includes('t'), 0, 1); side(w, 0, w, h, t.includes('r'), -1, 0); side(w, h, 0, h, t.includes('b'), 0, -1); side(0, h, 0, 0, t.includes('l'), 1, 0); return p;
  }
  const M = 26;
  // o: rule spacing of the blue lines (0 none), top where they start, margin x of the red line, torn sides, seed, col, tea stain [x, y, r], ear a folded corner, flat: no shadow, once: not kept for the next time, even: no light across it
  P.sheet = function (x, y, w, h, o) {
    o = o || {}; w = Math.round(w); h = Math.round(h); const torn = o.torn == null ? 'l' : o.torn, seed = o.seed || 1, rule = o.rule == null ? 30 : o.rule, col = o.col || K.paper, E = o.ear || 0;
    const c = keep(o.once ? '' : ['sh', w, h, torn, seed, rule, o.top || 0, o.margin || 0, col, o.tea || '', E, o.flat || 0, o.even || 0].join('|'), w + M * 2, h + M * 2, g => {
      g.translate(M, M); const ears = p => { if (!E) return p; const q = []; let done = 0; for (let i = 0; i < p.length; i += 2) if (p[i] + p[i + 1] < w + h - E) q.push(p[i], p[i + 1]); else if (!done) { q.push(w, h - E, w - E, h); done = 1; } return q; };
      const A = ears(rim(w, h, torn, seed, 0)), B = ears(rim(w, h, torn, seed, 1.5)), LIP = o.lip || '#fffdf4';
      if (!o.flat) { g.save(); g.shadowColor = 'rgba(8,24,30,0.50)'; g.shadowBlur = 13 * SC; g.shadowOffsetX = 3 * SC; g.shadowOffsetY = 7 * SC; g.fillStyle = LIP; poly(g, A); g.fill(); g.restore(); }
      g.fillStyle = LIP; poly(g, A); g.fill(); g.save(); poly(g, B); g.clip(); g.fillStyle = col; g.fillRect(-9, -9, w + 18, h + 18);
      for (let i = 0; i < w * h / 900; i++) { const l = 2 + 7 * H(i + 0.7), an = H(i + 0.2) * PI, a = H(i + seed) * w, b = H(i + 0.4 + seed) * h; g.strokeStyle = H(i + 0.9) < 0.5 ? 'rgba(150,120,70,0.10)' : 'rgba(255,255,255,0.28)'; g.lineWidth = 0.7; g.beginPath(); g.moveTo(a, b); g.lineTo(a + Math.cos(an) * l, b + Math.sin(an) * l); g.stroke(); }
      if (rule) { g.strokeStyle = 'rgba(70,140,196,0.42)'; g.lineWidth = 1.1; for (let yy = o.top || rule * 1.6; yy < h - 8; yy += rule) { g.beginPath(); g.moveTo(-9, yy + H(yy) * 0.6); g.lineTo(w + 9, yy + H(yy + 1) * 0.6); g.stroke(); } }
      if (o.margin) { g.strokeStyle = 'rgba(222,64,84,0.62)'; g.lineWidth = 1.3; for (const d of [0, 3.6]) { g.beginPath(); g.moveTo(o.margin + d, -9); g.lineTo(o.margin + d, h + 9); g.stroke(); } }
      if (o.tea) { const [tx, ty, tr] = o.tea; for (let i = 0; i < 3; i++) { g.strokeStyle = 'rgba(150,84,28,' + [0.20, 0.13, 0.10][i] + ')'; g.lineWidth = [2.6, 6, 1.4][i]; g.beginPath(); g.ellipse(tx + i, ty - i, tr - i * 2.6, tr * 0.97 - i * 2.2, 0.3, 0.3 + i * 0.5, 0.3 + i * 0.5 + TAU * [0.93, 0.62, 0.8][i]); g.stroke(); } g.fillStyle = 'rgba(150,84,28,0.05)'; g.beginPath(); g.arc(tx, ty, tr, 0, TAU); g.fill(); g.fillStyle = 'rgba(150,84,28,0.18)'; for (const d of [[1.25, 0.3, 2.4], [1.42, 0.62, 1.5], [1.2, -0.7, 1.7]]) { g.beginPath(); g.arc(tx + Math.cos(d[1]) * tr * d[0], ty + Math.sin(d[1]) * tr * d[0], d[2], 0, TAU); g.fill(); } }
      if (!o.even) { const l = g.createLinearGradient(0, 0, w, h); l.addColorStop(0, 'rgba(255,255,255,0.20)'); l.addColorStop(0.45, 'rgba(255,255,255,0)'); l.addColorStop(0.5, 'rgba(140,100,40,0.045)'); l.addColorStop(1, 'rgba(140,100,40,0.13)'); g.fillStyle = l; g.fillRect(-9, -9, w + 18, h + 18); } g.restore();
      if (E) { g.save(); g.shadowColor = 'rgba(40,30,10,0.45)'; g.shadowBlur = 7 * SC; g.shadowOffsetX = -2 * SC; g.shadowOffsetY = -2 * SC; g.fillStyle = '#e5d8b4'; g.beginPath(); g.moveTo(w, h - E); g.quadraticCurveTo(w - E * 0.62, h - E * 1.06, w - E * 0.94, h - E * 0.86); g.quadraticCurveTo(w - E * 1.04, h - E * 0.5, w - E, h); g.closePath(); g.fill(); g.restore(); }
    });
    ctx.drawImage(c, x - M, y - M, w + M * 2, h + M * 2);
  };
  // lay a page down slightly crooked and draw on it in its own coordinates
  P.on = function (x, y, w, h, rot, fn) { ctx.save(); ctx.translate(x + w / 2, y + h / 2); ctx.rotate(rot); ctx.translate(-w / 2, -h / 2); fn(); ctx.restore(); };
  P.strip = function (x, y, w, h, o) { P.sheet(x, y, w, h, Object.assign({ rule: 0, torn: 'lrtb', seed: 3 }, o)); };

  // clear sticky tape gone yellow, cut with the teeth of the roll
  P.tape = function (x, y, w, rot, col) {
    const h = 25, c = keep('tp' + w + (col || ''), w + 8, h + 8, g => {
      g.translate(4, 4); const p = [], n = 6; for (let i = 0; i <= n; i++) p.push(i % 2 ? 3.4 : 0, (h * i) / n); for (let i = n; i >= 0; i--) p.push(w - (i % 2 ? 0 : 3.4), (h * i) / n); poly(g, p); g.fillStyle = col || 'rgba(238,208,132,0.82)'; g.fill(); g.clip();
      g.fillStyle = 'rgba(255,255,255,0.32)'; g.fillRect(0, 3, w, 3.4); g.fillStyle = 'rgba(255,255,255,0.13)'; g.fillRect(0, 10, w, 7); g.fillStyle = 'rgba(120,80,20,0.12)'; g.fillRect(0, h - 4, w, 4); for (let i = 0; i < 5; i++) { g.fillStyle = 'rgba(255,255,255,0.18)'; g.fillRect(H(i + w) * w, 0, 1.4, h); }
    });
    ctx.save(); ctx.translate(x, y); ctx.rotate(rot || 0); ctx.drawImage(c, -w / 2 - 4, -h / 2 - 4, w + 8, h + 8); ctx.restore();
  };

  // one swipe of a highlighter, k of the way along
  P.mark = function (x, y, w, h, col, seed, k) {
    k = k == null ? 1 : k; if (k <= 0.01) return; const r = i => H(i * 1.7 + seed * 3.1); w *= k; ctx.save(); ctx.globalCompositeOperation = 'multiply'; ctx.fillStyle = col || K.yellow;
    for (const q of [0, 1]) { const a = q ? h * 0.42 : 0, b = q ? h : h * 0.60; poly(ctx, [x - 5 * r(1 + q), y + a + 3 * r(2 + q), x + w * 0.5, y + a - 2.4 * r(3 + q), x + w + 4 * r(4 + q), y + a + 2 * r(5 + q), x + w + 6 * r(6 + q) - 4, y + b - 2 * r(7 + q), x + w * 0.45, y + b + 2.2 * r(8 + q), x - 3 * r(9 + q), y + b]); if (q) ctx.globalAlpha *= 0.8; ctx.fill(); }
    ctx.restore();
  };
  // One pull of a fat dry brush: solid in the middle, single bristles where it starts and lifts off.
  P.brush = function (x, y, w, h, col, seed, k) {
    k = k == null ? 1 : k; if (k <= 0.01) return; const n = Math.max(9, Math.round(h / 2.6)), r = i => H(i * 1.37 + (seed || 1) * 9.1), bow = h * 0.10; ctx.fillStyle = col;
    for (let i = 0; i < n; i++) { const u = (i + 0.5) / n, e = Math.abs(u - 0.5) * 2, a = x + h * (0.08 + 0.28 * r(i) + 0.26 * e * e * r(i + 40)), b = x + w * k - h * (0.05 + 1.35 * r(i + 80) * r(i + 11) + 0.32 * e * r(i + 60)), t = h / n * (0.9 + 0.5 * r(i + 20)), yy = y + u * h; if (b <= a) continue; ctx.beginPath(); ctx.moveTo(a, yy - t * 0.45); ctx.quadraticCurveTo((a + b) / 2, yy - bow - t * 0.7, b, yy - t * 0.12); ctx.lineTo(b - h * 0.05, yy + t * 0.3); ctx.quadraticCurveTo((a + b) / 2, yy - bow + t * 0.7, a + 2, yy + t * 0.55); ctx.closePath(); ctx.fill(); }
  };

  // ------------------------------------------------------------------ slate and chalk
  P.slate = function (x, y, w, h) {
    const F = 9, c = keep('sl' + w + 'x' + h, w + 24, h + 28, g => {
      g.translate(12, 10); g.save(); g.shadowColor = 'rgba(8,24,30,0.5)'; g.shadowBlur = 10 * SC; g.shadowOffsetX = 2 * SC; g.shadowOffsetY = 6 * SC; rr(g, 0, 0, w, h, 9); g.fillStyle = K.wood; g.fill(); g.restore();
      rr(g, 0, 0, w, h, 9); g.fillStyle = K.wood; g.fill(); g.save(); g.clip(); for (let i = 0; i < 40; i++) { g.strokeStyle = i % 3 ? 'rgba(110,60,20,0.20)' : 'rgba(255,226,170,0.28)'; g.lineWidth = 0.7 + H(i) * 0.9; const yy = H(i + 0.3) * h; g.beginPath(); g.moveTo(-2, yy); g.bezierCurveTo(w * 0.3, yy + 3 * H(i + 2), w * 0.6, yy - 3 * H(i + 3), w + 2, yy + 2); g.stroke(); }
      g.fillStyle = 'rgba(80,40,12,0.30)'; g.fillRect(0, h - 4, w, 4); g.fillRect(w - 3, 0, 3, h); g.restore(); g.lineWidth = 2.6; g.strokeStyle = K.ink; rr(g, 0, 0, w, h, 9); g.stroke();
      rr(g, F, F, w - F * 2, h - F * 2, 4); g.fillStyle = K.slate; g.fill(); g.save(); g.clip(); for (let i = 0; i < 9; i++) { const q = g.createRadialGradient(H(i) * w, H(i + 1.4) * h, 2, H(i) * w, H(i + 1.4) * h, 24 + 40 * H(i + 2)); q.addColorStop(0, 'rgba(214,232,226,0.10)'); q.addColorStop(1, 'rgba(214,232,226,0)'); g.fillStyle = q; g.fillRect(0, 0, w, h); }
      for (let i = 0; i < 12; i++) { g.strokeStyle = 'rgba(230,240,236,0.06)'; g.lineWidth = 3 + 7 * H(i + 4); const yy = H(i + 5) * h, xx = H(i + 6) * w; g.beginPath(); g.moveTo(xx, yy); g.quadraticCurveTo(xx + 24, yy - 8, xx + 50, yy + 5); g.stroke(); } g.fillStyle = 'rgba(0,0,0,0.28)'; g.fillRect(F, F, w, 3); g.fillRect(F, F, 3, h); g.restore(); g.lineWidth = 1.8; g.strokeStyle = K.ink; rr(g, F, F, w - F * 2, h - F * 2, 4); g.stroke();
      for (const q of [[5, 5], [w - 5, 5], [5, h - 5], [w - 5, h - 5]]) { g.beginPath(); g.arc(q[0], q[1], 1.5, 0, TAU); g.fillStyle = '#4c2c12'; g.fill(); }
    });
    ctx.drawImage(c, x - 12, y - 10, w + 24, h + 28);
  };
  // mh: no taller than this, and centred by what is seen (Bangla 1 is far taller than 0)
  P.chalk = function (s, x, y, size, col, o) {
    o = o || {}; ctx.textBaseline = 'middle'; const m = metre(s, size, o); let w = m.width, f = o.mw && w > o.mw ? o.mw / w : 1; const W = w + 12, T = size * 1.5;
    if (o.mh) { const up = m.actualBoundingBoxAscent, dn = m.actualBoundingBoxDescent; f = Math.min(f, o.mh / Math.max(1, up + dn)); y -= (size * 0.05 + (dn - up) / 2) * f * (o.k || 1); }
    const c = keep(['ch', s, size, col, o.f || ''].join('|'), W, T, g => { g.font = font(size, o); g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillStyle = col; g.fillText(s, W / 2, T / 2 + size * 0.05); g.globalCompositeOperation = 'destination-out'; const wear = U.clamp((size - 12) / 40, 0.10, 0.85), dot = U.clamp(size / 40, 0.45, 1.15); for (let i = 0; i < W * T / 9; i++) { g.globalAlpha = (0.2 + 0.65 * H(i + 0.3)) * wear; g.fillRect(H(i + size) * W, H(i + 0.6 + size) * T, (0.7 + 1.5 * H(i + 0.1)) * dot, (0.7 + 0.8 * H(i + 0.2)) * dot); } });
    w *= f; const k = (o.k || 1) * f, dx = o.al === 'left' ? -6 * f : o.al === 'right' ? 6 * f - W * k : -W * k / 2; ctx.drawImage(c, x + dx, y - T * k / 2, W * k, T * k); return w;
  };

  // ------------------------------------------------------------------ speed lines tearing across the picture. k: 0 not there yet, 1 in place, 2 gone again
  const SL = [];
  function slits() {
    let i = 0; const r = n => H(n * 3.17 + 5.5), DK = '#a5121f', add = (v, h, x, l, col, d, dir) => SL.push({ v, h, x, l, col, d, dir, w: r(i++) });
    for (const s of [-1, 1]) {
      add(s * 1.02, 0.30, -0.10, 1.35, K.red, 0.02, -s); add(s * 0.86, 0.13, -0.2, 1.1, DK, 0.06, s); add(s * 1.20, 0.075, 0.10, 1.05, K.mari, 0.10, s); add(s * 0.70, 0.045, 0.05, 0.9, K.cream, 0.14, -s); add(s * 1.34, 0.10, -0.15, 0.62, K.red, 0.12, -s); add(s * 1.36, 0.05, 0.52, 0.62, K.bottle, 0.08, s); add(s * 1.12, 0.03, -0.1, 1.3, K.bottle, 0.05, s);
      for (let j = 0; j < 8; j++) add(s * (0.62 + 0.9 * r(i + 40)), 0.016 + 0.03 * r(i + 50), -0.2 + 1.1 * r(i + 60), 0.22 + 0.5 * r(i + 70), [K.red, K.mari, K.bottle, K.cream, DK][Math.floor(r(i + 80) * 5)], 0.05 + 0.2 * r(i + 90), r(i + 95) < 0.5 ? -1 : 1);
    }
    for (let j = 0; j < 7; j++) add((r(i + 30) - 0.5) * 1.1, 0.012 + 0.03 * r(i + 31), -0.1 + r(i + 32), 0.25 + 0.4 * r(i + 33), '#0f5145', 0.1, 1);
  }
  P.slash = function (cx, cy, VW, hh, ang, k, base) {
    if (!SL.length) slits(); const L = VW * 1.25, inn = C01(k), out = C01(k - 1), e0 = U.ease.outCubic(C01(inn * 1.5)), g0 = 1 - U.ease.inOutCubic(out); ctx.save(); ctx.translate(cx, cy); ctx.rotate(ang);
    if (g0 > 0.01 && e0 > 0.01) { const h = hh * 0.98 * g0; ctx.fillStyle = base || K.bottle; poly(ctx, [-L / 2, -h * 0.86, -L / 2 + L * e0 * 0.3, -h * 1.02, -L / 2 + L * e0, -h * 0.90, -L / 2 + L * e0 - hh * 0.5, h * 0.2, -L / 2 + L * e0, h * 0.94, -L / 2 + L * e0 * 0.4, h * 1.04, -L / 2, h * 0.9]); ctx.fill(); }
    for (const s of SL) {
      const e = U.ease.outCubic(C01((inn - s.d) / 0.6)), q = U.ease.inOutCubic(C01((out - s.d * 0.5) / 0.8)); if (e <= 0.001 || q > 0.995) continue;
      const l = s.l * L * (0.35 + 0.65 * e), x = (s.x - 0.5) * L + (1 - e) * s.dir * L * 1.1 - q * s.dir * L * 1.25, y = s.v * hh, h = s.h * hh, t = s.w; ctx.fillStyle = s.col;
      poly(ctx, [x, y + h * 0.35, x + l * (0.2 + 0.2 * t), y - h * 0.34, x + l * 0.72, y - h * 0.5, x + l, y - h * (0.62 - 0.3 * t), x + l * (0.80 + 0.12 * t), y + h * 0.12, x + l * 0.45, y + h * 0.5, x + l * 0.12, y + h * 0.46]); ctx.fill();
    }
    ctx.restore();
  };
  // rays of ink from a middle point, for a hit
  P.burst = function (x, y, r0, r1, n, col, seed) { ctx.save(); ctx.translate(x, y); ctx.fillStyle = col; for (let i = 0; i < n; i++) { const q = (i / n) * TAU + (H(i + seed) - 0.5) * 0.25, w = 0.010 + 0.030 * H(i + seed + 0.5), k = r0 * (0.86 + 0.4 * H(i + seed + 0.7)); poly(ctx, [Math.cos(q) * k, Math.sin(q) * k, Math.cos(q - w) * r1, Math.sin(q - w) * r1, Math.cos(q + w) * r1, Math.sin(q + w) * r1]); ctx.fill(); } ctx.restore(); };

  // ------------------------------------------------------------------ small pictures, all inked
  // an alarm clock; f: how much of the time is left
  P.clock = function (x, y, r, f, col) {
    ctx.lineCap = 'round'; ctx.strokeStyle = K.ink; ctx.lineWidth = r * 0.34; ctx.beginPath(); for (const s of [-1, 1]) { ctx.moveTo(x + s * r * 0.5, y + r * 0.8); ctx.lineTo(x + s * r * 0.8, y + r * 1.18); } ctx.stroke(); for (const s of [-1, 1]) { ctx.beginPath(); ctx.arc(x + s * r * 0.72, y - r * 0.86, r * 0.36, 0, TAU); ctx.fillStyle = col; ctx.lineWidth = r * 0.24; ctx.stroke(); ctx.fill(); }
    ctx.beginPath(); ctx.arc(x, y, r, 0, TAU); ctx.fillStyle = col; ctx.lineWidth = r * 0.28; ctx.stroke(); ctx.fill(); ctx.beginPath(); ctx.arc(x, y, r * 0.70, 0, TAU); ctx.fillStyle = '#fffef8'; ctx.fill(); ctx.beginPath(); ctx.moveTo(x, y); ctx.arc(x, y, r * 0.60, -PI / 2, -PI / 2 + TAU * C01(f)); ctx.closePath(); ctx.fillStyle = 'rgba(255,180,28,0.85)'; ctx.fill(); const a = -PI / 2 + TAU * f; ctx.lineWidth = r * 0.17; ctx.beginPath(); ctx.moveTo(x, y - r * 0.38); ctx.lineTo(x, y); ctx.lineTo(x + Math.cos(a) * r * 0.5, y + Math.sin(a) * r * 0.5); ctx.stroke();
  };
  // A key drawn on paper. Returns its width.
  const ARROW = { '\u2190': PI, '\u2192': 0, '\u2191': -PI / 2, '\u2193': PI / 2 }, arrows = s => { const c = [...s].filter(q => q !== ' '); return c.every(q => ARROW[q] != null) ? c : []; };      // arrow keys are painted, not typed
  P.keyW = (label, h, size) => { size = size || h * 0.56; const n = arrows(label).length; return Math.max(h, n ? n * size * 1.22 + h * 0.42 : P.tw(label, size) + h * 0.62); };
  P.key = function (x, y, label, h, size, on) {
    size = size || h * 0.56; const w = P.keyW(label, h, size); P.box(x, y - h / 2 + 3, w, h, h * 0.26, K.ink, K.ink, 3); P.box(x, y - h / 2 - (on ? -1 : 1), w, h, h * 0.26, on ? K.yellow : '#fffef8', K.ink, 3); const a = arrows(label);
    if (!a.length) P.txt(label, x + w / 2, y + (on ? 2 : 0), size, K.ink);
    else a.forEach((c, i) => {
      const s = size * 0.98; ctx.save(); ctx.translate(x + w / 2 + (i - (a.length - 1) / 2) * size * 1.22, y + (on ? 1 : -1)); ctx.rotate(ARROW[c]); ctx.strokeStyle = ctx.fillStyle = K.ink; ctx.lineCap = 'round'; ctx.lineJoin = 'round'; ctx.lineWidth = s * 0.19;
      ctx.beginPath(); ctx.moveTo(-s * 0.40, 0); ctx.lineTo(s * 0.12, 0); ctx.stroke(); ctx.lineWidth = s * 0.10; ctx.beginPath(); ctx.moveTo(s * 0.44, 0); ctx.lineTo(s * 0.03, -s * 0.31); ctx.lineTo(s * 0.03, s * 0.31); ctx.closePath(); ctx.fill(); ctx.stroke(); ctx.restore();
    });
    return w;
  };
  // a flat football, for margins and pointers
  P.ball = function (x, y, r, rot) {
    ctx.save(); ctx.translate(x, y); ctx.rotate(rot || 0); ctx.beginPath(); ctx.arc(0, 0, r, 0, TAU); ctx.lineWidth = Math.max(3, r * 0.32); ctx.strokeStyle = K.ink; ctx.stroke(); ctx.fillStyle = '#fffef8'; ctx.fill(); ctx.clip(); ctx.fillStyle = K.ink; ctx.lineWidth = r * 0.10; const A = i => (i / 5) * TAU - PI / 2;
    for (let i = 0; i < 5; i++) { const a = A(i), c = Math.cos(a), s = Math.sin(a); ctx.beginPath(); ctx.moveTo(c * r * 0.40, s * r * 0.40); ctx.lineTo(c * r * 0.78, s * r * 0.78); ctx.stroke(); ctx.beginPath(); for (let j = 0; j < 5; j++) { const b = a + (j / 5) * TAU + PI; ctx.lineTo(c * r * 1.02 + Math.cos(b) * r * 0.32, s * r * 1.02 + Math.sin(b) * r * 0.32); } ctx.fill(); }
    ctx.beginPath(); for (let i = 0; i < 5; i++) ctx.lineTo(Math.cos(A(i)) * r * 0.42, Math.sin(A(i)) * r * 0.42); ctx.fill(); ctx.restore();
  };
  // drawings in the margin: strokes about the origin, some 50 units across; first number 0 open, 1 closed, 2 closed with corners
  const arc = (cx, cy, rx, ry, a0, a1, n) => { const p = []; for (let i = 0; i <= n; i++) { const a = a0 + (a1 - a0) * i / n; p.push(cx + Math.cos(a) * rx, cy + Math.sin(a) * ry); } return p; };
  const DOO = {
    kite: [[2, 0, -30, 18, -4, 0, 28, -18, -4], [0, 0, -30, 0, 28], [0, -18, -4, 0, -9, 18, -4], [0, 0, 28, 7, 36, -3, 43, 6, 51, -2, 60], [2, 2, 40, 12, 36, 11, 46], [2, 1, 52, -9, 48, -8, 57]],
    boat: [[2, -30, 4, 30, 4, 19, 20, -19, 20], [2, -14, 4, 0, -20, 14, 4], [0, 0, -20, 0, 4], [0, -38, 25, -28, 21, -18, 26, -8, 21, 2, 26, 12, 21, 22, 26, 32, 21, 40, 25], [0, -26, 33, -16, 29, -6, 34, 4, 29, 14, 33]],
    fish: [[1, -28, 0, -16, -13, 4, -14, 20, -4, 34, -14, 30, 0, 35, 13, 20, 4, 4, 13, -16, 11], [0, -17, -11, -12, 0, -17, 10], [0, -23, -3, -21, -4], [0, -2, -8, 3, -3, -2, 2], [0, 6, -7, 11, -2, 6, 3], [0, -4, 4, 1, 7]],
    umbrella: [[0, -30, 2, -24, -18, 0, -28, 24, -18, 30, 2], [0, -30, 2, -20, -4, -10, 2, 0, -4, 10, 2, 20, -4, 30, 2], [0, 0, -28, 0, -4, 0, 24, 5, 31, 11, 26], [0, 0, -28, -10, 2], [0, 0, -28, 10, 2]],
    tea: [[2, -13, -12, 13, -12, 9, 20, -9, 20], [0, -12, -4, 0, -2, 12, -4], [0, -5, -18, -9, -26, -2, -33, -6, -41], [0, 6, -18, 2, -26, 9, -33, 5, -41]],
    plane: [[2, -32, 2, 34, -20, 6, 22, -4, 8], [0, 34, -20, -4, 8, -8, 24, 1, 14], [0, -40, 14, -52, 20, -62, 18]],
    mango: [[1, -4, -20, 14, -18, 24, 0, 14, 20, -6, 22, -20, 8, -16, -10], [0, -2, -20, -4, -30], [1, -4, -28, 10, -38, 24, -32, 10, -25]],
    kid: [[1].concat(arc(-4, -24, 7, 8, 0, TAU * 0.9, 8)), [0, -4, -16, -3, -2, -6, 6], [0, -6, 6, -16, 16, -18, 28], [0, -6, 6, 10, 8, 24, 2], [0, -4, -12, -18, -8, -26, -16], [0, -4, -12, 8, -14, 18, -22], [1].concat(arc(36, -4, 6, 6, 0, TAU * 0.9, 8))],
    cup: [[0, -18, -22, -14, 4, 0, 12, 14, 4, 18, -22], [2, -19, -22, 19, -22], [0, -18, -17, -30, -16, -26, 0, -14, 2], [0, 18, -17, 30, -16, 26, 0, 14, 2], [0, 0, 12, 0, 22], [2, -12, 22, 12, 22, 14, 30, -14, 30]],
    sun: [[1].concat(arc(0, 0, 12, 12, 0, TAU * 0.92, 10))].concat([0, 1, 2, 3, 4, 5, 6, 7].map(i => { const a = i * TAU / 8 + 0.2; return [0, Math.cos(a) * 18, Math.sin(a) * 18, Math.cos(a) * 27, Math.sin(a) * 27]; })),
  };
  P.doodle = function (name, x, y, s, col, rot, w) { ctx.save(); ctx.translate(x, y); ctx.rotate(rot || 0); ctx.scale(s, s); DOO[name].forEach((q, i) => pen(ctx, q.slice(1), { close: q[0] > 0, hard: q[0] === 2, col: col || K.pen, w: (w || 2) / s, j: 0.55 / s, seed: i * 3 + x })); ctx.restore(); };
  // an underline pulled in one go
  P.under = function (x, y, w, col, lw, seed) { pen(ctx, [x, y, x + w * 0.3, y - 2.4, x + w * 0.7, y + 1.4, x + w, y - 2], { col, w: lw || 3, j: 0.8, seed: seed || 1, still: 1 }); };
})();
