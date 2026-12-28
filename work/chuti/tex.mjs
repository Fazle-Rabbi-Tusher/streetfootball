// Chuti: every picture on every surface, painted here at load time. Earth, grass, brick road,
// leaves, shop signs, rickshaw art and the notices on the lot's walls. Nothing is downloaded.
import { GG } from './gg.mjs';
(function () {
  const U = GG.U, G = GG.gfx, TAU = U.TAU;
  const X = GG.tex = {};
  const FONT = '"Baloo Da 2", "Noto Sans Bengali", "Nirmala UI", sans-serif';
  const mk = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; };
  X.mk = mk;

  function setup(t, o) {
    const T = G.THREE;
    o = o || {};
    t.wrapS = t.wrapT = o.clamp ? T.ClampToEdgeWrapping : T.RepeatWrapping;
    t.minFilter = o.nomip ? T.LinearFilter : T.LinearMipmapLinearFilter; t.magFilter = T.LinearFilter;
    t.generateMipmaps = !o.nomip; t.anisotropy = o.aniso || 1;
    t.colorSpace = o.data ? T.NoColorSpace : T.SRGBColorSpace;
    t.needsUpdate = true;
    return t;
  }
  X.canvas = (c, o) => setup(new G.THREE.CanvasTexture(c), Object.assign({ clamp: true }, o));
  // ------------------------------------------------------------------ noise that repeats without a seam
  function lattice(per, seed) { const r = U.mulberry(seed), g = new Float32Array(per * per * 2); for (let i = 0; i < per * per; i++) { const a = r() * TAU; g[i * 2] = Math.cos(a); g[i * 2 + 1] = Math.sin(a); } return g; }
  // several layers of it, worked out one layer and one row at a time
  function* fbmTile(n, pers, amps, seed) {
    const sum = new Float64Array(n * n), out = new Float32Array(n * n), X0 = new Uint16Array(n), X1 = new Uint16Array(n), FX = new Float64Array(n), UX = new Float64Array(n), ease = f => f * f * f * (f * (f * 6 - 15) + 10);
    let lo = 9, hi = -9;
    const layer = (per, k) => {
      const g = lattice(per, seed + k * 77), amp = amps[k];
      for (let x = 0; x < n; x++) { const v = (x / n) * per, i = Math.floor(v); X0[x] = i * 2; X1[x] = ((i + 1) % per) * 2; FX[x] = v - i; UX[x] = ease(v - i); }
      for (let y = 0, o = 0; y < n; y++) {
        const v = (y / n) * per, j = Math.floor(v), fy = v - j, gy = fy - 1, uy = ease(fy), wy = 1 - uy, p = j * per * 2, q = ((j + 1) % per) * per * 2;
        for (let x = 0; x < n; x++, o++) {
          const i = X0[x], e = X1[x], fx = FX[x], gx = fx - 1, ux = UX[x], a = g[p + i] * fx + g[p + i + 1] * fy, c = g[q + i] * fx + g[q + i + 1] * gy;
          sum[o] += ((a + (g[p + e] * gx + g[p + e + 1] * fy - a) * ux) * wy + (c + (g[q + e] * gx + g[q + e + 1] * gy - c) * ux) * uy) * amp;
        }
      }
    };
    for (let k = 0; k < pers.length; k++) { layer(pers[k], k); yield; }
    for (let i = 0; i < sum.length; i++) { const v = sum[i]; if (v < lo) lo = v; if (v > hi) hi = v; }
    for (let i = 0; i < out.length; i++) { out[i] = sum[i]; out[i] = (out[i] - lo) / (hi - lo); }
    return out;
  }
  function cells(n, per, seed) {           // distance to the nearest border between random cells: cracked earth
    const r = U.mulberry(seed), P = new Float64Array(per * per * 2), out = new Float32Array(n * n);
    for (let i = 0; i < P.length; i++) P[i] = r();
    for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) {
      const gx = (x / n) * per, gy = (y / n) * per, ix = Math.floor(gx), iy = Math.floor(gy); let a = 81, b = 81;
      for (let j = -1; j <= 1; j++) { const row = ((iy + j + per) % per) * per; for (let i = -1; i <= 1; i++) { const q = (row + (ix + i + per) % per) * 2, dx = ix + i + P[q] - gx, dy = iy + j + P[q + 1] - gy, d = dx * dx + dy * dy; if (d < a) { b = a; a = d; } else if (d < b) b = d; } }
      out[y * n + x] = U.clamp01((Math.sqrt(b) - Math.sqrt(a)) * 1.6);
    }
    return out;
  }
  X.noise = function* () {
    const n = 256, r = yield* fbmTile(n, [4, 8, 16, 32, 64], [1, 0.55, 0.3, 0.17, 0.09], 11), g = yield* fbmTile(n, [6, 12, 24, 48], [1, 0.6, 0.35, 0.2], 91), b = yield* fbmTile(n, [24, 48, 96], [1, 0.7, 0.5], 37), a = cells(n, 11, 5);
    const d = new Uint8Array(n * n * 4);
    for (let i = 0; i < n * n; i++) { d[i * 4] = r[i] * 255; d[i * 4 + 1] = g[i] * 255; d[i * 4 + 2] = b[i] * 255; d[i * 4 + 3] = a[i] * 255; }
    X.nr = r; X.nn = n;
    return setup(new G.THREE.DataTexture(d, n, n), { data: true, aniso: 4 });
  };

  // ------------------------------------------------------------------ lettering
  function word(g, s, x, y, size, col, o) {
    o = o || {}; g.font = (o.w || 800) + ' ' + size + 'px ' + FONT; g.textAlign = o.al || 'center'; g.textBaseline = 'middle';
    if (o.st) { g.lineJoin = 'round'; g.strokeStyle = o.st; g.lineWidth = o.sw || size * 0.14; g.strokeText(s, x, y, o.mw || 9999); }
    g.fillStyle = col; g.fillText(s, x, y, o.mw || 9999);
  }
  X.word = word; X.FONT = FONT;
  function wear(g, x, y, w, h, n, seed, light) {     // chips and scratches in old paint
    const r = U.mulberry(seed);
    for (let i = 0; i < n; i++) { g.fillStyle = light && r() < 0.5 ? 'rgba(255,255,255,0.12)' : 'rgba(60,40,28,' + (0.08 + r() * 0.22) + ')'; g.beginPath(); g.ellipse(x + r() * w, y + r() * h, 1 + r() * 5, 0.7 + r() * 2.4, r() * 3, 0, TAU); g.fill(); }
  }

  // Shop boards, school board, posters, rickshaw art: one atlas, regions by name in pixels.
  X.SIGN = {
    stall: [0, 0, 1024, 170], school: [0, 176, 1024, 170], tailor: [0, 352, 680, 150], store: [690, 352, 680, 150], pharmacy: [1380, 352, 660, 150], salon: [0, 510, 680, 150], book: [690, 510, 680, 150], sweets: [1380, 510, 660, 150],
    rickBack: [1040, 0, 500, 340], hood: [1550, 0, 490, 170], hood2: [1550, 176, 490, 164], flag: [0, 670, 400, 240], tolet: [410, 670, 230, 150], poster1: [650, 670, 220, 300], poster2: [880, 670, 220, 300], poster3: [1110, 670, 220, 300], poster4: [1340, 670, 220, 300], poster5: [1570, 670, 220, 300], chips: [410, 830, 230, 140], white: [10, 930, 40, 40], fuchka: [60, 920, 340, 76]
  };
  X.signUV = function (name) { const r = X.SIGN[name]; return [r[0] / 2048, 1 - (r[1] + r[3]) / 1024, (r[0] + r[2]) / 2048, 1 - r[1] / 1024]; };
  X.signs = function* () {
    const c = mk(2048, 1024), g = c.getContext('2d'), at = (n, fn) => { const r = X.SIGN[n]; g.save(); g.beginPath(); g.rect(r[0], r[1], r[2], r[3]); g.clip(); g.translate(r[0], r[1]); fn(r[2], r[3]); g.restore(); };
    g.clearRect(0, 0, 2048, 1024);
    const board = (name, bg, bn, sub, col, o) => at(name, (w, h) => {
      o = o || {}; g.fillStyle = bg; g.fillRect(0, 0, w, h);
      if (o.band) { g.fillStyle = o.band; g.fillRect(0, h * 0.68, w, h * 0.32); }
      g.lineWidth = 12; g.strokeStyle = o.rim || '#ffe9b0'; g.strokeRect(6, 6, w - 12, h - 12);
      const y = h * (sub ? 0.38 : 0.52), s = o.s || 78, sh = o.sh || 'rgba(18,16,44,0.75)'; for (let i = 6; i > 0; i -= 2) word(g, bn, w / 2 + i, y + i, s, sh, { mw: w - 60 });
      word(g, bn, w / 2, y, s, col, { st: o.st, sw: 12, mw: w - 60 });
      if (sub) word(g, sub, w / 2, h * 0.80, o.s2 || 30, o.c2 || '#fff7de', { w: 700, mw: w - 60 });
    });
    board('stall', '#e0302c', 'মামা টি স্টল', 'গরম চা  •  সিঙ্গারা  •  বিস্কুট  •  কলা', '#ffd23e', { st: '#5d0f10', band: '#0f7a5a', s: 88, s2: 34 });
    yield; board('school', '#0f7a5a', 'গলির মোড় সরকারি প্রাথমিক বিদ্যালয়', 'স্থাপিত ১৯৭৩', '#fdf6de', { s: 58, s2: 32, c2: '#ffd86b' });
    board('tailor', '#1c5fb4', 'নিউ ফ্যাশন টেইলার্স', 'শার্ট • প্যান্ট • স্কুল ড্রেস', '#ffffff', { s: 62, s2: 28, band: '#c9302c' });
    board('store', '#ffc52a', 'ভাই ভাই স্টোর', 'এখানে মোবাইল রিচার্জ করা হয়', '#b3171d', { s: 74, s2: 28, c2: '#1d2b57', rim: '#b3171d' });
    yield; board('pharmacy', '#f5f7f2', 'সেবা ফার্মেসি', 'দিন রাত খোলা', '#0b7a4b', { s: 72, s2: 28, c2: '#c21f2a', rim: '#0b7a4b' });
    board('salon', '#8a2f9a', 'রূপসী হেয়ার কাটিং', 'চুল • দাড়ি • মাথা মালিশ', '#ffe06a', { s: 62, s2: 28 });
    board('book', '#138a94', 'জ্ঞানের আলো লাইব্রেরি', 'বই • খাতা • কলম • ফুটবল', '#fff6d8', { s: 58, s2: 28 });
    yield; board('sweets', '#f0701c', 'আদি মিষ্টান্ন ভাণ্ডার', 'রসগোল্লা • দই • জিলাপি', '#fffbe8', { s: 58, s2: 28, band: '#8c2b13' });
    at('tolet', (w, h) => { g.fillStyle = '#f8f5ea'; g.fillRect(0, 0, w, h); g.strokeStyle = '#c21f2a'; g.lineWidth = 8; g.strokeRect(6, 6, w - 12, h - 12); word(g, 'টু-লেট', w / 2, h * 0.38, 62, '#c21f2a'); word(g, '২ রুম, গ্যাস আছে', w / 2, h * 0.78, 24, '#1d2b57', { w: 700 }); });
    // rickshaw art: peacocks, lotus, a sun over the river
    yield;
    at('rickBack', (w, h) => {
      const s = g.createLinearGradient(0, 0, 0, h); s.addColorStop(0, '#1b4fae'); s.addColorStop(0.42, '#f59a35'); s.addColorStop(0.6, '#ffd55c'); s.addColorStop(0.61, '#1f7f9e'); s.addColorStop(1, '#0f4f73'); g.fillStyle = s; g.fillRect(0, 0, w, h);
      g.fillStyle = '#ff5a34'; g.beginPath(); g.arc(w / 2, h * 0.58, 56, Math.PI, 0); g.fill();
      g.fillStyle = '#1b5e2f'; for (const sd of [-1, 1]) { const x = w / 2 + sd * 178; g.fillRect(x - 6, h * 0.2, 12, h * 0.42); for (let i = 0; i < 7; i++) { const a = -Math.PI / 2 + (i - 3) * 0.52; g.beginPath(); g.ellipse(x + Math.cos(a) * 42, h * 0.2 + Math.sin(a) * 30 + 8, 44, 9, a, 0, TAU); g.fill(); } }
      for (const sd of [-1, 1]) { g.save(); g.translate(w / 2 + sd * 86, h * 0.68); g.scale(sd, 1); for (let i = 0; i < 9; i++) { const a = -0.5 - i * 0.16; g.fillStyle = i % 2 ? '#18a05a' : '#1f74c9'; g.beginPath(); g.ellipse(Math.cos(a) * 66, Math.sin(a) * 66, 46, 11, a, 0, TAU); g.fill(); g.fillStyle = '#ffd23e'; g.beginPath(); g.arc(Math.cos(a) * 102, Math.sin(a) * 102, 7, 0, TAU); g.fill(); } g.fillStyle = '#1456b0'; g.beginPath(); g.ellipse(0, 0, 32, 21, -0.4, 0, TAU); g.fill(); g.beginPath(); g.ellipse(-28, -36, 9, 32, 0.4, 0, TAU); g.fill(); g.beginPath(); g.arc(-37, -66, 12, 0, TAU); g.fill(); g.restore(); }
      for (let i = 0; i < 5; i++) { const x = 60 + i * 95, y = h * 0.84; for (let k = 0; k < 7; k++) { const a = Math.PI + (k / 6) * Math.PI; g.fillStyle = k % 2 ? '#ff7bb0' : '#ffc0d8'; g.beginPath(); g.ellipse(x + Math.cos(a) * 15, y + Math.sin(a) * 13, 17, 8, a, 0, TAU); g.fill(); } }
      g.fillStyle = 'rgba(178,26,40,0.95)'; g.fillRect(0, h - 46, w, 46); word(g, 'মায়ের দোয়া', w / 2, h - 21, 40, '#ffe27a');
      g.strokeStyle = '#ffd23e'; g.lineWidth = 11; g.strokeRect(7, 7, w - 14, h - 14); g.strokeStyle = '#d1235e'; g.lineWidth = 4; g.strokeRect(15, 15, w - 30, h - 30);
    });
    yield; const hood = (n, a, b, d) => at(n, (w, h) => { g.fillStyle = a; g.fillRect(0, 0, w, h); for (let i = 0; i < 9; i++) { const x = 27 + i * 55; g.fillStyle = b; for (let k = 0; k < 8; k++) { const q = (k / 8) * TAU; g.beginPath(); g.ellipse(x + Math.cos(q) * 13, h / 2 + Math.sin(q) * 13, 13, 6, q, 0, TAU); g.fill(); } g.fillStyle = d; g.beginPath(); g.arc(x, h / 2, 7, 0, TAU); g.fill(); g.fillStyle = d; g.beginPath(); g.moveTo(x - 27, 0); g.lineTo(x, 34); g.lineTo(x + 27, 0); g.fill(); g.beginPath(); g.moveTo(x - 27, h); g.lineTo(x, h - 34); g.lineTo(x + 27, h); g.fill(); } g.fillStyle = b; g.fillRect(0, 38, w, 5); g.fillRect(0, h - 43, w, 5); });
    hood('hood', '#c81f56', '#ffd23e', '#12a07a'); hood('hood2', '#154fa6', '#ff9f3a', '#e8326e');
    at('flag', (w, h) => { g.fillStyle = '#006a4e'; g.fillRect(0, 0, w, h); g.fillStyle = '#f42a41'; g.beginPath(); g.arc(w * 0.45, h / 2, h / 3, 0, TAU); g.fill(); });
    at('chips', (w, h) => { const cs = ['#e63b2e', '#2d8f3f', '#f1b51c', '#2a62c4', '#d43d8a', '#ff7a1f', '#7b3fb0', '#1ca3a3']; for (let i = 0; i < 8; i++) { const x = (i % 4) * (w / 4), y = ((i / 4) | 0) * (h / 2); g.fillStyle = cs[i]; g.fillRect(x + 3, y + 3, w / 4 - 6, h / 2 - 6); g.fillStyle = 'rgba(255,255,255,0.85)'; g.beginPath(); g.ellipse(x + w / 8, y + h / 4, 18, 13, 0, 0, TAU); g.fill(); g.fillStyle = cs[(i + 3) % 8]; g.beginPath(); g.arc(x + w / 8, y + h / 4, 8, 0, TAU); g.fill(); } });
    at('white', (w, h) => { g.fillStyle = '#ffffff'; g.fillRect(0, 0, w, h); });
    at('fuchka', (w, h) => { g.fillStyle = '#ffc52a'; g.fillRect(0, 0, w, h); word(g, 'ফুচকা • চটপটি', w / 2, h * 0.54, 50, '#b3171d', { mw: w - 20 }); });
    yield; const post = (n, bg, big, lines, art) => at(n, (w, h) => { g.fillStyle = bg; g.fillRect(0, 0, w, h); art(w, h); word(g, big, w / 2, 44, 46, '#ffffff', { st: 'rgba(20,20,40,0.75)', sw: 9, mw: w - 20 }); for (let i = 0; i < lines.length; i++) word(g, lines[i], w / 2, h - 22 - (lines.length - 1 - i) * 30, 25, '#fff7d8', { st: 'rgba(20,20,40,0.7)', sw: 6, mw: w - 16 }); });
    post('poster1', '#b8232c', 'কোচিং', ['ইংরেজি • গণিত', '৬ষ্ঠ - ১০ম শ্রেণি'], (w) => { g.fillStyle = '#ffd23e'; g.beginPath(); g.arc(w / 2, 142, 62, 0, TAU); g.fill(); word(g, 'A+', w / 2, 146, 78, '#b8232c'); });
    post('poster2', '#12557a', 'পাড়া কাপ', ['ফাইনাল শুক্রবার', 'বিকাল ৪টা'], (w) => { g.fillStyle = '#f7f3e4'; g.beginPath(); g.arc(w / 2, 144, 56, 0, TAU); g.fill(); g.fillStyle = '#1a1a22'; for (let i = 0; i < 5; i++) { const a = -Math.PI / 2 + (i / 5) * TAU; g.beginPath(); g.arc(w / 2 + Math.cos(a) * 42, 144 + Math.sin(a) * 42, 14, 0, TAU); g.fill(); } g.beginPath(); g.arc(w / 2, 144, 17, 0, TAU); g.fill(); });
    post('poster3', '#5a2a86', 'বৈশাখী মেলা', ['নাগরদোলা', 'পুতুল নাচ'], (w) => { const cs = ['#ffd23e', '#ff6a3a', '#21b08a', '#ff5f9e']; for (let i = 0; i < 12; i++) { const a = (i / 12) * TAU; g.fillStyle = cs[i % 4]; g.beginPath(); g.moveTo(w / 2, 150); g.arc(w / 2, 150, 66, a, a + TAU / 12); g.fill(); } g.fillStyle = '#5a2a86'; g.beginPath(); g.arc(w / 2, 150, 17, 0, TAU); g.fill(); });
    post('poster4', '#1b7a43', 'যাত্রা পালা', ['রূপবান', 'সারা রাত ব্যাপী'], (w) => { g.fillStyle = '#ffcf5a'; g.beginPath(); g.ellipse(w / 2, 158, 44, 58, 0, 0, TAU); g.fill(); g.fillStyle = '#7a1f2a'; g.beginPath(); g.ellipse(w / 2, 112, 54, 25, 0, 0, TAU); g.fill(); g.fillStyle = '#1a1410'; g.beginPath(); g.ellipse(w / 2 - 16, 152, 7, 4, 0, 0, TAU); g.ellipse(w / 2 + 16, 152, 7, 4, 0, 0, TAU); g.fill(); g.fillStyle = '#c21f2a'; g.beginPath(); g.ellipse(w / 2, 186, 11, 5, 0, 0, TAU); g.fill(); });
    post('poster5', '#e2851c', 'শাহী চানাচুর', ['ঝাল ঝাল', 'মচমচে'], (w) => { const r = U.mulberry(3); for (let i = 0; i < 90; i++) { g.fillStyle = ['#c9731a', '#f3b13a', '#8d4a12', '#5f8a2c'][i % 4]; g.save(); g.translate(w / 2 + (r() - 0.5) * 120, 150 + (r() - 0.5) * 96); g.rotate(r() * 3); g.fillRect(-10, -3, 20, 6); g.restore(); } });
    return X.canvas(c, { aniso: 8 });
  };

  // ------------------------------------------------------------------ the lot's walls, painted 16 m at a time
  // Brick with patches of old plaster, damp at the foot, moss on top, and whatever the para has written on it.
  X.wall = function (o) {
    const PX = 128, w = 2048, h = 256, c = mk(w, h), g = c.getContext('2d'), rng = U.mulberry(o.seed), R = (a, b) => a + rng() * (b - a);
    g.fillStyle = '#8d7a66'; g.fillRect(0, 0, w, h);
    const reds = ['#a5512f', '#b4613c', '#94452b', '#a85a3a', '#8a4029', '#b86f4a'], bw = 32, bh = 10.2;
    for (let r = 0; r * bh < h; r++) for (let x = -bw + (r % 2) * bw * 0.5; x < w; x += bw) { g.fillStyle = U.shade(reds[(rng() * 6) | 0], R(-0.2, 0.12)); g.fillRect(x + 1, r * bh + 1, bw - 1.6, bh - 1.8); g.fillStyle = 'rgba(255,225,190,0.13)'; g.fillRect(x + 1, r * bh + 1, bw - 1.6, 1.4); }
    // plaster: a mask from the noise tile, with the paint colour on it
    if (o.plaster) {
      const m = mk(w, h), q = m.getContext('2d'), im = q.createImageData(w, h), N = X.nn, nr = X.nr;
      const cc = U.hex(o.plaster), c2 = U.hex(o.dado || o.plaster);
      for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
        const a = nr[((y * 0.42 + o.seed * 13) & (N - 1)) * N + ((x * 0.21 + o.seed * 31) & (N - 1))], b = nr[((y * 1.7) & (N - 1)) * N + ((x * 1.7) & (N - 1))], i = (y * w + x) * 4;
        const e = a * 0.76 + b * 0.24 - (o.cover || 0.36) - (y > h - 30 ? (y - h + 30) * 0.006 : 0), k = U.clamp01(e * 34), low = o.dado && y > h - 70, col = low ? c2 : cc, sh = 0.88 + b * 0.24 - (e < 0.018 ? 0.2 : 0);
        im.data[i] = col[0] * sh; im.data[i + 1] = col[1] * sh; im.data[i + 2] = col[2] * sh; im.data[i + 3] = k * 255;
      }
      q.putImageData(im, 0, 0); g.drawImage(m, 0, 0);
    }
    const M = (x, y) => [(x - o.x0) * PX, h - y * PX];           // metres to pixels
    for (const s of o.art || []) { const p = M(s.x, s.y); g.save(); g.translate(p[0], p[1]); if (s.r) g.rotate(s.r); s.fn(g, PX); g.restore(); }
    // rain streaks, damp and moss
    for (let i = 0; i < 90; i++) { const x = R(0, w), l = R(30, 170), ww = R(3, 14), gr = g.createLinearGradient(0, 0, 0, l); gr.addColorStop(0, 'rgba(38,34,28,0.34)'); gr.addColorStop(1, 'rgba(38,34,28,0)'); g.fillStyle = gr; g.fillRect(x, 0, ww, l); }
    const d = g.createLinearGradient(0, h - 60, 0, h); d.addColorStop(0, 'rgba(62,52,34,0)'); d.addColorStop(1, 'rgba(62,52,34,0.72)'); g.fillStyle = d; g.fillRect(0, h - 60, w, 60);
    for (let i = 0; i < 420; i++) { const top = rng() < 0.5, x = R(0, w), y = top ? Math.pow(rng(), 3) * 40 : h - Math.pow(rng(), 3) * 50; g.fillStyle = rng() < 0.6 ? 'rgba(74,100,46,0.42)' : 'rgba(52,72,36,0.4)'; g.beginPath(); g.ellipse(x, y, R(3, 13), R(2, 6), 0, 0, TAU); g.fill(); }
    wear(g, 0, 0, w, h, 420, o.seed * 3, true);
    return X.canvas(c, { aniso: 8 });
  };

  // things people paint on walls (drawn around the origin, y up is negative)
  const paint = X.paint = {
    notice: (a, b, w, col) => (g, P) => { const W2 = w * P, H2 = 0.92 * P; g.fillStyle = 'rgba(250,247,236,0.92)'; g.fillRect(-W2 / 2, -H2 / 2, W2, H2); g.strokeStyle = col; g.lineWidth = 5; g.strokeRect(-W2 / 2 + 7, -H2 / 2 + 7, W2 - 14, H2 - 14); word(g, a, 0, b ? -H2 * 0.13 : 3, H2 * 0.4, col, { mw: W2 - 40 }); if (b) word(g, b, 0, H2 * 0.28, H2 * 0.17, '#26304f', { w: 700, mw: W2 - 40 }); },
    line: (a, size, col, st) => (g, P) => word(g, a, 0, 0, size * P, col, { st, sw: size * P * 0.13 }),
    ad: (a, b, bg, col, wd) => (g, P) => { const w = wd || 3.1; g.fillStyle = bg; g.fillRect(-w / 2 * P, -0.5 * P, w * P, 1.0 * P); word(g, a, 0, -0.13 * P, 0.42 * P, col, { mw: (w - 0.2) * P }); word(g, b, 0, 0.29 * P, 0.21 * P, '#ffffff', { w: 700, mw: (w - 0.2) * P }); },
    // chalked cricket stumps and a running score: the lot has more than one use
    stumps: () => (g, P) => { g.strokeStyle = 'rgba(250,248,240,0.9)'; g.lineWidth = 5; g.lineCap = 'round'; for (let i = -1; i <= 1; i++) { g.beginPath(); g.moveTo(i * 0.11 * P, 0); g.lineTo(i * 0.11 * P + 2, -0.74 * P); g.stroke(); } g.beginPath(); g.moveTo(-0.16 * P, -0.76 * P); g.lineTo(0.17 * P, -0.75 * P); g.stroke(); },
    tally: () => (g, P) => { g.strokeStyle = 'rgba(250,248,240,0.8)'; g.lineWidth = 4; g.lineCap = 'round'; for (let k = 0; k < 3; k++) for (let i = 0; i < (k === 2 ? 3 : 5); i++) { const x = k * 0.52 * P + i * 0.085 * P; g.beginPath(); if (i === 4) { g.moveTo(k * 0.52 * P - 7, -0.05 * P); g.lineTo(k * 0.52 * P + 0.3 * P, -0.22 * P); } else { g.moveTo(x, 0); g.lineTo(x + 2, -0.28 * P); } g.stroke(); } },
    ball: () => (g, P) => { g.strokeStyle = 'rgba(250,248,240,0.85)'; g.lineWidth = 5; g.beginPath(); g.arc(0, 0, 0.34 * P, 0, TAU); g.stroke(); for (let i = 0; i < 5; i++) { const a = -Math.PI / 2 + (i / 5) * TAU; g.beginPath(); g.moveTo(Math.cos(a) * 0.13 * P, Math.sin(a) * 0.13 * P); g.lineTo(Math.cos(a) * 0.33 * P, Math.sin(a) * 0.33 * P); g.stroke(); const b = a + TAU / 5; g.beginPath(); g.moveTo(Math.cos(a) * 0.13 * P, Math.sin(a) * 0.13 * P); g.lineTo(Math.cos(b) * 0.13 * P, Math.sin(b) * 0.13 * P); g.stroke(); } },
    flower: (col) => (g, P) => { for (let i = 0; i < 8; i++) { const a = (i / 8) * TAU; g.fillStyle = col; g.beginPath(); g.ellipse(Math.cos(a) * 0.2 * P, Math.sin(a) * 0.2 * P, 0.17 * P, 0.08 * P, a, 0, TAU); g.fill(); } g.fillStyle = '#ffd23e'; g.beginPath(); g.arc(0, 0, 0.09 * P, 0, TAU); g.fill(); },
    band: (len, y0, y1, col) => (g, P) => { g.fillStyle = col; g.fillRect(-len * P / 2, -y1 * P, len * P, (y1 - y0) * P); },
    poster: (name) => (g, P) => { const r = X.SIGN[name]; g.fillStyle = 'rgba(30,24,20,0.35)'; g.fillRect(-0.29 * P + 3, -0.4 * P + 4, 0.58 * P, 0.8 * P); g.drawImage(X._signs, r[0], r[1], r[2], r[3], -0.29 * P, -0.4 * P, 0.58 * P, 0.8 * P); },
    dung: () => (g, P) => { const r = U.mulberry(8); for (let i = 0; i < 26; i++) { const x = ((i % 9) * 0.3 + (((i / 9) | 0) % 2) * 0.15) * P, y = -((i / 9) | 0) * 0.27 * P; g.fillStyle = U.shade('#5d4a2c', r() * 0.2 - 0.1); g.beginPath(); g.ellipse(x, y, 0.115 * P, 0.105 * P, 0, 0, TAU); g.fill(); g.fillStyle = 'rgba(30,22,10,0.3)'; for (let k = 0; k < 4; k++) { g.beginPath(); g.ellipse(x - 5 + k * 3.6, y - 1 + Math.abs(k - 1.5), 1.5, 5, 0, 0, TAU); g.fill(); } } }
  };

  X.init = function* () {
    G.uni.uNoise.value = yield* X.noise();
    const s = yield* X.signs(); X.tSigns = s; X._signs = s.image;
  };
})();
