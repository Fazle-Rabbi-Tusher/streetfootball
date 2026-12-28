// Chuti: বালুর মাঠ, the sand field. Low land in the bend of a river, pumped full of sand through a long iron pipe. Until
// somebody builds here it belongs to whoever has a ball: the pipe to sit on, a heap to climb, half a house going up on the
// left, and past the tea stall and the steps nothing but water, sails, nets and the green bank on the other side.
import { GG } from './gg.mjs';
(function () {
  const U = GG.U, G = GG.gfx, E = GG.geo, X = GG.tex, FL = GG.flora, T = GG.terrain, W = GG.weather, TAU = U.TAU, PI = Math.PI;
  const HL = 18.34, HW = 9.52, GAP = 2.12;                                       // where the ball bounces: half length, half width; half of what the goals leave open in the end walls
  const PIPE = { r: 0.33, y: 0.46, z: -HW - 0.36, joint: 4.2 }, NETZ = PIPE.z - PIPE.r - 0.07;
  const BRICK = ['#c25a34', '#d46f42', '#b04c30', '#d0643c', '#dd7848', '#b8502f'], SAND = ['#cfb288', '#dcc59c', '#e9d9b9', '#bf9f73'], RUST = ['#a9542e', '#8f4126', '#c06a38', '#7a3520', '#cf8148'], POLE = ['#dcb35c', '#c99746', '#e8c878'], BAG = ['#ecdfc4', '#e2d1ad', '#f3e9d4', '#d8c398'];
  const clean = { d: 0 }, bare = { ink: 0, d: 0 }, v3 = h => 'vec3(' + E.lin(h).map(v => v.toFixed(4)).join(',') + ')';
  let K, near, far, sig, sigFar, art, leaf, leafFar, netS, R, pick, lin, panel;
  const take = k => { K = k; ({ near, far, sig, sigFar, art, leaf, leafFar, netS, R, pick, lin, panel } = k); };
  // everything solid, moved and turned together
  function put(x, y, z, ry, f, s) { const h = new Set([near, far, sig, sigFar, art]); for (const q of h) { q.push().move(x, y, z).ry(ry); if (s) q.scale(s); } f(); for (const q of h) q.pop(); }

  // ------------------------------------------------------------------ the river. It comes round the north and the east of the lot
  // where the land stops to the north, and how far it is from (x, z) to the water: below zero in it. The ground shader does the same sum
  const bankN = x => -15.8 - 20 * U.smooth((-1 - x) / 14);
  function shore(x, z) { const a = 23.8 - x, b = z - bankN(x), h = Math.max(8 - Math.abs(a - b), 0) / 8; return Math.min(a, b) - h * h * 2; }
  // Bulbs on bamboo poles round the lot, and the small lights on the water: [x, height, z]. The ground shader draws their streaks on the river
  const BULBS = [[-14.9, 4.5, -10.7], [-4.9, 4.7, -10.7], [9.6, 4.5, -10.7], [19.5, 4.4, -9.0], [-19.6, 4.4, 8.6], [19.6, 4.4, 8.4]], BOATS = [[3.6, 1.0, -22.8], [21.4, 1.0, -19.0], [28.6, 1.1, -7.0], [29.2, 1.0, 5.4], [15.0, 4.4, -47.0]];
  // one of them as a sum for the river's shader; k: how strong
  const glow = (b, k) => k.toFixed(2) + ' * streak(vec3(' + b.map(v => v.toFixed(2)).join(',') + '))';

  // ------------------------------------------------------------------ boards and lettering
  const ART = {
    plot: [0, 0, 760, 380], plot2: [770, 0, 500, 380], build: [1280, 0, 768, 180], stall: [1280, 190, 768, 150], ice: [1280, 350, 460, 200], jhal: [1750, 350, 298, 200], cup: [0, 390, 1100, 140],
    side: [0, 540, 900, 150], tail: [910, 540, 520, 150], nosit: [1440, 560, 600, 130], k1: [0, 704, 220, 300], k2: [230, 704, 220, 300], k3: [460, 704, 220, 300], back: [690, 704, 300, 90], ad1: [690, 800, 300, 204],
    barge: [1000, 704, 520, 100], vekku: [1530, 704, 518, 100], crown: [1000, 812, 618, 100], team: [1000, 920, 700, 104], no12: [1710, 812, 338, 212]
  };
  const uvOf = n => { const r = ART[n]; return [r[0] / 2048, 1 - (r[1] + r[3]) / 1024, (r[0] + r[2]) / 2048, 1 - r[1] / 1024]; };
  const pic = (name, x0, y0, x1, y1, z, o) => art.quad([x0, y0, z], [x1, y0, z], [x1, y1, z], [x0, y1, z], [1, 1, 1], Object.assign({ d: 0.25 }, o), uvOf(name));
  const INKY = '#231a33';
  function paintings() {
    const c = X.mk(2048, 1024), g = c.getContext('2d'), word = X.word, r = U.mulberry(31), at = (n, fn) => { const q = ART[n]; g.save(); g.beginPath(); g.rect(q[0], q[1], q[2], q[3]); g.clip(); g.translate(q[0], q[1]); fn(q[2], q[3]); g.restore(); };
    const fill = (col, f, lw) => { g.beginPath(); f(); g.fillStyle = col; g.fill(); if (lw) { g.strokeStyle = INKY; g.lineWidth = lw; g.lineJoin = g.lineCap = 'round'; g.stroke(); } }, circ = (x, y, q, col, lw) => fill(col, () => g.arc(x, y, q, 0, TAU), lw);
    const poly = (p, col, lw) => fill(col, () => { p.forEach((q, i) => (i ? g.lineTo(q[0], q[1]) : g.moveTo(q[0], q[1]))); g.closePath(); }, lw), rect = (x, y, w, h, col) => { g.fillStyle = col; g.fillRect(x, y, w, h); };
    const ball = (x, y, q) => { circ(x, y, q, '#fffaf0', q * 0.09); for (let i = 0; i < 6; i++) { const a = i ? -PI / 2 + (i - 1) / 5 * TAU : 0, d = i ? q * 0.72 : 0, p = []; for (let k = 0; k < 5; k++) { const b = -PI / 2 + k / 5 * TAU + (i ? PI : 0); p.push([x + Math.cos(a) * d + Math.cos(b) * q * 0.27, y + Math.sin(a) * d + Math.sin(b) * q * 0.27]); } poly(p, INKY); } g.strokeStyle = INKY; g.lineWidth = q * 0.10; g.beginPath(); g.arc(x, y, q, 0, TAU); g.stroke(); };
    const flower = (x, y, q, a, b, n) => { for (let i = 0; i < n; i++) { const t = i / n * TAU; fill(a, () => g.ellipse(x + Math.cos(t) * q * 0.6, y + Math.sin(t) * q * 0.6, q * 0.46, q * 0.24, t, 0, TAU)); } circ(x, y, q * 0.28, b); };
    // sun and rain have been at every board: scuffs, a run of rust from the nails
    const worn = (w, h, n) => { for (let i = 0; i < n; i++) { g.fillStyle = r() < 0.5 ? 'rgba(255,244,220,0.30)' : 'rgba(90,50,40,0.16)'; g.beginPath(); g.ellipse(r() * w, r() * h, 2 + r() * 12, 1 + r() * 5, r() * 3, 0, TAU); g.fill(); } };
    // one plot, three kathas, a house that is so far only paint
    at('plot', (w, h) => {
      rect(0, 0, w, h, '#bfe6f0'); rect(0, h - 96, w, 96, '#1f8a4a'); rect(0, 0, w, 84, '#1c4f9a'); word(g, 'শালিক আবাসন', w / 2, 46, 62, '#ffe06a', { st: '#10305f', sw: 8, mw: w - 40 });
      poly([[508, 284], [508, 168], [596, 118], [700, 168], [700, 284]], '#fff3da', 6); poly([[488, 176], [596, 104], [720, 176], [700, 188], [596, 130], [508, 188]], '#d83a2c', 5); for (const q of [[528, 200], [648, 200]]) { rect(q[0], q[1], 34, 38, '#2f7fd0'); } rect(584, 214, 40, 70, '#8a4a28'); for (const q of [[474, 268, 26], [726, 266, 24]]) circ(q[0], q[1], q[2], '#3fae55', 4);
      word(g, 'প্লট বিক্রয়', 244, 172, 112, '#d3202c', { st: '#fffaf0', sw: 14, mw: 440 }); word(g, '৩ ও ৫ কাঠা', 244, 252, 48, '#1c2f6a', { mw: 420 }); word(g, 'নগদ ও কিস্তিতে  •  যোগাযোগ: সাইট অফিস', w / 2, h - 44, 40, '#fff6dc', { w: 700, mw: w - 40 }); worn(w, h, 60);
    });
    at('plot2', (w, h) => { rect(0, 0, w, h, '#ffd23e'); g.strokeStyle = '#c21f2a'; g.lineWidth = 16; g.strokeRect(12, 12, w - 24, h - 24); word(g, 'এই জমির মালিক', w / 2, 82, 52, '#7a1420', { mw: w - 60 }); word(g, 'হাজী কলিম গং', w / 2, 172, 74, '#c21f2a', { st: '#fff6dc', sw: 9, mw: w - 60 }); word(g, 'জমি ১২ শতাংশ', w / 2, 262, 48, '#1c2f6a', { mw: w - 80 }); word(g, 'বিনা অনুমতিতে প্রবেশ নিষেধ', w / 2, 324, 30, '#7a1420', { w: 700, mw: w - 60 }); worn(w, h, 46); });
    at('build', (w, h) => { rect(0, 0, w, h, '#ffc52a'); for (const y of [0, h - 30]) for (let i = -1; i < 20; i++) poly([[i * 44, y + 30], [i * 44 + 22, y + 30], [i * 44 + 44, y], [i * 44 + 22, y]], INKY); word(g, 'নির্মাণ কাজ চলিতেছে', w / 2, h * 0.44, 74, '#b3171d', { mw: w - 50 }); word(g, 'সাবধানে চলুন', w / 2, h * 0.72, 32, INKY, { w: 700 }); worn(w, h, 30); });
    at('stall', (w, h) => { rect(0, 0, w, h, '#0f6f6a'); g.strokeStyle = '#ffd23e'; g.lineWidth = 10; g.strokeRect(7, 7, w - 14, h - 14); word(g, 'নদীর হাওয়া টি স্টল', w / 2, h * 0.42, 74, '#fff6dc', { st: '#083a3a', sw: 10, mw: w - 130 }); word(g, 'চা  •  বিস্কুট  •  কলা  •  মুড়ি', w / 2, h * 0.79, 30, '#ffe06a', { w: 700, mw: w - 160 }); for (const x of [52, w - 52]) flower(x, h / 2, 30, '#ff8ab4', '#ffd23e', 7); worn(w, h, 26); });
    at('ice', (w, h) => { rect(0, 0, w, h, '#fff3f4'); poly([[0, 0], [w, 0], [w, 30], [0, 62]], '#ff7fae'); poly([[0, h], [w, h], [w, h - 50], [0, h - 22]], '#3fb4e0'); word(g, 'কুলফি মালাই', w / 2 - 44, h * 0.42, 66, '#d3204c', { st: '#ffffff', sw: 10, mw: 300 }); word(g, 'ঠান্ডা ঠান্ডা, ৫ টাকা', w / 2 - 44, h * 0.68, 32, '#1c4f9a', { w: 700, mw: 300 }); for (const q of [[392, 60, 0.12, '#ff9a5a'], [424, 78, 0.24, '#fff0b8']]) { g.save(); g.translate(q[0], q[1]); g.rotate(q[2]); rect(-4, 60, 8, 44, '#c98a44'); fill(q[3], () => { g.moveTo(-17, 66); g.lineTo(-13, 0); g.quadraticCurveTo(0, -20, 13, 0); g.lineTo(17, 66); g.closePath(); }, 5); g.restore(); } });
    at('jhal', (w, h) => { rect(0, 0, w, h, '#c8262f'); g.strokeStyle = '#ffd23e'; g.lineWidth = 10; g.strokeRect(8, 8, w - 16, h - 16); word(g, 'ঝালমুড়ি', w / 2, h * 0.44, 78, '#ffe06a', { st: '#5d0f10', sw: 10, mw: w - 44 }); word(g, 'টক-ঝাল-মিষ্টি', w / 2, h * 0.76, 32, '#fff6dc', { w: 700, mw: w - 50 }); });
    at('cup', (w, h) => { rect(0, 0, w, h, '#fff3da'); rect(0, 0, w, 15, '#1f7fae'); rect(0, h - 15, w, 15, '#1f7fae'); word(g, 'বালুর মাঠ কাপ', w / 2, h * 0.55, 92, '#d3202c', { st: '#ffd23e', sw: 13, mw: w - 300 }); ball(84, h / 2, 42); ball(w - 84, h / 2, 42); });
    // the side of the truck: river, sunset, peacock blue and a border of flowers, as every truck wears it
    at('side', (w, h) => { rect(0, 0, w, h, '#1c5fb4'); const n = 5, p = w / n; for (let i = 0; i < n; i++) { const x = i * p + 9, y = 26, a = p - 18, b = h - 52; g.save(); g.beginPath(); g.rect(x, y, a, b); g.clip(); g.translate(x, y); if (i % 2 === 0) { rect(0, 0, a, b, '#ffb23e'); circ(a / 2, b * 0.62, 30, '#ff5a2a'); rect(0, b * 0.62, a, b, '#1f9fb4'); for (let k = 0; k < 4; k++) rect(a / 2 - 26 + k * 5, b * 0.68 + k * 8, 52 - k * 10, 3, '#ffe08a'); poly([[a * 0.2, b * 0.70], [a * 0.8, b * 0.70], [a * 0.7, b * 0.84], [a * 0.3, b * 0.84]], '#7a3a24', 3); poly([[a * 0.5, b * 0.14], [a * 0.5, b * 0.66], [a * 0.24, b * 0.62]], '#fff3da', 3); poly([[a * 0.54, b * 0.22], [a * 0.54, b * 0.66], [a * 0.76, b * 0.62]], '#e2344e', 3); } else { rect(0, 0, a, b, '#e2344e'); flower(a / 2, b / 2, 42, '#ffd23e', '#fff6dc', 9); for (const q of [[22, 20], [a - 22, 20], [22, b - 20], [a - 22, b - 20]]) flower(q[0], q[1], 17, '#ff9ac2', '#ffe06a', 6); } g.restore(); g.strokeStyle = '#ffd23e'; g.lineWidth = 6; g.strokeRect(x, y, a, b); } for (let x = 14; x < w; x += 28) for (const y of [12, h - 12]) circ(x, y, 7, (x / 28 | 0) % 2 ? '#ffd23e' : '#ff7fae'); });
    at('tail', (w, h) => { rect(0, 0, w, h, '#ffc52a'); g.strokeStyle = '#1f8a4a'; g.lineWidth = 14; g.strokeRect(7, 7, w - 14, h - 14); word(g, 'সমগ্র বাংলাদেশ', w / 2, h * 0.36, 58, '#b3171d', { mw: w - 60 }); word(g, '৫ টন', w / 2, h * 0.74, 56, '#1c2f6a', { mw: w - 60 }); });
    at('crown', (w, h) => { rect(0, 0, w, h, '#d3202c'); g.strokeStyle = '#ffd23e'; g.lineWidth = 9; g.strokeRect(6, 6, w - 12, h - 12); word(g, 'নদীর টানে', w / 2, h * 0.55, 64, '#ffe06a', { st: '#5d0f10', sw: 9 }); for (const x of [70, w - 70]) flower(x, h / 2, 34, '#fff6dc', '#ffd23e', 8); });
    // painted on iron by somebody with a brush and no ladder. The ground of these two is left out
    at('nosit', (w, h) => { word(g, 'বসা নিষেধ', w / 2, h * 0.54, 112, '#fff3da', { mw: w - 30 }); }); at('vekku', (w, h) => { word(g, 'ভেকু ভাই', w / 2, h * 0.54, 92, '#3a1a1c', { mw: w - 30 }); });
    at('barge', (w, h) => { rect(0, 0, w, h, '#1f4f8a'); word(g, 'এম ভি বালুচর-২', w / 2, h * 0.54, 74, '#fff6dc', { mw: w - 30 }); });
    at('team', (w, h) => { rect(0, 0, w, h, '#1f7f5a'); g.strokeStyle = '#ffd23e'; g.lineWidth = 9; g.strokeRect(6, 6, w - 12, h - 12); word(g, 'বালুর মাঠ একাদশ', w / 2, h * 0.54, 72, '#fff6dc', { st: '#0c3f2a', sw: 9, mw: w - 40 }); });
    at('no12', (w, h) => { rect(0, 0, w, h, '#f6f8f1'); g.strokeStyle = '#1c4f9a'; g.lineWidth = 12; g.strokeRect(8, 8, w - 16, h - 16); word(g, 'প্লট নং ১২', w / 2, h * 0.38, 62, '#1c4f9a', { mw: w - 40 }); word(g, 'বিক্রি হয়ে গেছে', w / 2, h * 0.74, 36, '#c21f2a', { w: 700, mw: w - 40 }); });
    // posters, one ink on cheap paper, and what the shutters and the three-wheelers wear
    const post = (n, ink, a, b, fn) => at(n, (w, h) => { rect(0, 0, w, h, '#fdf8ea'); g.strokeStyle = ink; g.lineWidth = 8; g.strokeRect(9, 9, w - 18, h - 18); rect(9, h - 92, w - 18, 83, ink); fn(w, ink); word(g, a, w / 2, h - 64, 42, '#fdf8ea', { mw: w - 34 }); word(g, b, w / 2, h - 28, 25, '#fdf8ea', { w: 700, mw: w - 34 }); });
    post('k1', '#1b2f6a', 'নৌকা বাইচ', 'শুক্রবার বিকাল', (w, k) => { poly([[24, 128], [w - 24, 128], [w - 58, 168], [58, 168]], k); poly([[w / 2, 24], [w / 2, 120], [42, 114]], k); poly([[w / 2 + 12, 40], [w / 2 + 12, 120], [w - 44, 114]], k); }); post('k2', '#b3202c', 'বালুর মাঠ কাপ', 'ফাইনাল খেলা', w => ball(w / 2, 104, 70));
    post('k3', '#0f6a44', 'ঘুড়ি উৎসব', 'নদীর পাড়ে', (w, k) => { poly([[w / 2, 26], [w / 2 + 66, 98], [w / 2, 172], [w / 2 - 66, 98]], k); poly([[w / 2, 26], [w / 2 + 66, 98], [w / 2, 98]], '#8fd0a8'); poly([[w / 2, 172], [w / 2 - 66, 98], [w / 2, 98]], '#8fd0a8'); });
    at('back', (w, h) => { rect(0, 0, w, h, '#ffc52a'); word(g, 'আবার দেখা হবে', w / 2, h * 0.54, 44, '#b3171d', { mw: w - 20 }); }); at('ad1', (w, h) => { rect(0, 0, w, h, '#3fb4e0'); ball(w / 2, 76, 54); word(g, 'মাঠে চলো', w / 2, 168, 56, '#fff6dc', { st: '#16304f', sw: 10, mw: w - 20 }); });
    return c;
  }

  // ------------------------------------------------------------------ sand, bricks, iron: small parts
  // A heap as it slides off a truck: steep, round on top, its foot running out. Gives back how high it is at (x, z)
  function heap(S, x, z, r, h, o) {
    o = o || {}; const p = [R(0, TAU), R(0, TAU), R(0, TAU)], sx = o.sx || 1, sz = o.sz || 1, nu = o.nu || 44, rings = [0, 0.1, 0.2, 0.34, 0.5, 0.66, 0.8, 0.9, 1.02, 1.2], col = (o.tones || SAND).map(q => lin(q));
    const edge = a => r * (1 + 0.09 * Math.sin(2 * a + p[0]) + 0.06 * Math.sin(3 * a + p[1]) + 0.03 * Math.sin(7 * a + p[2]));
    const prof = q => h * (q < 0.2 ? 0.9 - q * q * 2.5 : q < 0.84 ? 1 - q : q < 1.2 ? 0.16 * Math.pow((1.2 - q) / 0.36, 2) : 0), at = (X0, Z0) => { const a = (X0 - x) / sx, b = (Z0 - z) / sz; return prof(U.len(a, b) / edge(Math.atan2(b, a))); };
    const f = S.k; S.ink = 2.95;
    for (const q of rings) for (let i = 0; i <= nu; i++) {
      const a = i / nu * TAU, e = edge(a) * q * (q > 1.1 ? 0.90 + 0.22 * U.hash((i % nu) * 3.7 + p[0]) : 1), X0 = x + Math.cos(a) * e * sx, Z0 = z + Math.sin(a) * e * sz, d = 0.08, t = U.noise2(Math.cos(a) * 4 + p[0] + 9, Math.sin(a) * 4 + q * 1.6 + 9) + (q - 0.5) * 0.12;
      S.v(X0, prof(q), Z0, at(X0 - d, Z0) - at(X0 + d, Z0), 2 * d, at(X0, Z0 - d) - at(X0, Z0 + d), col[t < 0.34 ? 3 : t < 0.58 ? 0 : t < 0.78 ? 1 : 2], { d: 0.3 }, 0, 0);
    }
    for (let j = 0; j < rings.length - 1; j++) for (let i = 0; i < nu; i++) { const a = f + j * (nu + 1) + i, b = a + nu + 1; S.tri(a, a + 1, b + 1); S.tri(a, b + 1, b); }
    S.ink = 0; return at;
  }
  // Bricks as the lorry gang leaves them: course on course, joints broken, a few more thrown on top
  function bricks(S, x, z, ry, w, h, d, o) {
    o = o || {}; const rows = Math.max(1, Math.round(h / 0.1)), n = Math.max(1, Math.round(w / 0.25)), m = Math.max(1, Math.round(d / 0.25)), bw = w / n, bd = d / m, H = rows * 0.1, tone = () => lin(pick(BRICK), R(0.84, 1.12)), fl = { ink: 0, d: 0.25 };
    S.push().move(x, o.y || 0, z).ry(ry); S.box(0, 0, 0, w - 0.05, H - 0.012, d - 0.05, '#5d261d', { d: 0.6 });
    for (let r = 0; r < rows; r++) {
      const y0 = r * 0.1 + 0.007, y1 = y0 + 0.086, k = r % 2 ? 0.5 : 0;
      for (let i = 0; i < n + (k ? 1 : 0); i++) { const a = -w / 2 + Math.max(0, i - k) * bw + 0.007, b = -w / 2 + Math.min(n, i + 1 - k) * bw - 0.007; S.quad([a, y0, d / 2], [b, y0, d / 2], [b, y1, d / 2], [a, y1, d / 2], tone(), fl); if (o.all) S.quad([b, y0, -d / 2], [a, y0, -d / 2], [a, y1, -d / 2], [b, y1, -d / 2], tone(), fl); }
      for (let i = 0; i < m + (k ? 1 : 0); i++) { const a = -d / 2 + Math.max(0, i - k) * bd + 0.007, b = -d / 2 + Math.min(m, i + 1 - k) * bd - 0.007; S.quad([w / 2, y0, b], [w / 2, y0, a], [w / 2, y1, a], [w / 2, y1, b], tone(), fl); S.quad([-w / 2, y0, a], [-w / 2, y0, b], [-w / 2, y1, b], [-w / 2, y1, a], tone(), fl); }
    }
    for (let i = 0; i < n; i++) for (let j = 0; j < m; j++) { const a = -w / 2 + i * bw + 0.007, b = a + bw - 0.014, p = -d / 2 + j * bd + 0.007, q = p + bd - 0.014; S.quad([a, H, q], [b, H, q], [b, H, p], [a, H, p], tone(), fl); }
    for (let i = 0; i < (o.loose || 0); i++) { S.push().move(R(-0.42, 0.42) * w, H + (i % 4 === 3 ? 0.075 : 0), R(-0.36, 0.36) * d).ry(R(-0.6, 0.6)); S.box(0, 0, 0, 0.24, 0.075, 0.115, pick(BRICK), { d: 0.1 }); S.pop(); }
    S.pop();
  }
  // bricks tipped out in a heap
  function rubble(S, x, z, r, n) { for (let i = 0; i < n; i++) { const a = R(0, TAU), q = Math.sqrt(R(0, 1)), y = Math.max(0, (1 - q) * r * 0.62 + R(-0.06, 0.02)); S.push().move(x + Math.cos(a) * q * r, y, z + Math.sin(a) * q * r * 0.8).ry(R(0, PI)).rz(R(-0.6, 0.6)); S.box(0, 0, 0, 0.24, 0.075, 0.115, pick(BRICK), { d: 0.1 }); S.pop(); } }
  // A bag filled with sand: square in plan, plump, its mouth tied into two ears; some still carry the faded print of what they brought. n: which print
  function sack(S, x, y, z, ry, c, w, h, d, n) {
    const nu = 11, nv = 6, f = S.k, p = (t, k) => Math.sign(t) * Math.pow(Math.abs(t), k), q = lin(c, R(0.94, 1.05)), m = { d: 0.18 }; S.push().move(x, y + h / 2, z).ry(ry).rx(R(-0.05, 0.05)); S.ink = 2.16;
    for (let j = 0; j <= nv; j++) for (let i = 0; i <= nu; i++) { const a = i / nu * TAU, b = j / nv * PI, u = p(Math.cos(a), 0.48) * p(Math.sin(b), 0.52), v = p(Math.cos(b), 0.86), t = p(Math.sin(a), 0.48) * p(Math.sin(b), 0.52), k = 1 - 0.16 * Math.pow(Math.abs(u), 5); S.v(u * w / 2, v * h / 2 * k, t * d / 2 * k, u * 0.7 / w, v / h, t / d, q, m, 0, 0); }
    for (let j = 0; j < nv; j++) for (let i = 0; i < nu; i++) { const a = f + j * (nu + 1) + i, b = a + nu + 1; S.tri(a, a + 1, b + 1); S.tri(a, b + 1, b); } S.ink = 0;
    const e = R(0, 1) < 0.5 ? -1 : 1, g = lin(c, 0.80); for (const k of [-1, 1]) S.tube([[e * w * 0.46, 0, k * d * 0.24], [e * w * 0.53, 0.015, k * d * 0.34]], [0.030, 0.012], g, 5, clean);
    if (n < 3) { const col = ['#d08a78', '#8aa6bf', '#8fb39a'][n], o = { ink: 0, d: 0.1 }; panel(S, -0.13, 0.13, 0.005, 0.045, d / 2 + 0.003, col, o); panel(S, -0.09, 0.09, -0.035, -0.012, d / 2 + 0.003, col, o); } S.pop();
  }
  // Something cut out of plate: its upper and lower edge as lists of [x, y] from left to right, z0..z1 its thickness. Inked along the edges, not at the joints
  function beam(S, up, lo, z0, z1, col, o) {
    const c = lin(col), n = up.length;
    for (const s of [1, -1]) { const f = S.k, z = s > 0 ? z1 : z0; S.ink = 1; for (let i = 0; i < n; i++) { S.v(lo[i][0], lo[i][1], z, 0, 0, s, c, o, 0.5, 0); S.v(up[i][0], up[i][1], z, 0, 0, s, c, o, 0.5, 1); } for (let i = 0; i < n - 1; i++) { const a = f + i * 2; if (s > 0) { S.tri(a, a + 2, a + 3); S.tri(a, a + 3, a + 1); } else { S.tri(a, a + 3, a + 2); S.tri(a, a + 1, a + 3); } } S.ink = 0; }
    for (let i = 0; i < n - 1; i++) { const a = up[i], b = up[i + 1], p = lo[i], q = lo[i + 1]; S.quad([a[0], a[1], z1], [b[0], b[1], z1], [b[0], b[1], z0], [a[0], a[1], z0], c, o); S.quad([p[0], p[1], z0], [q[0], q[1], z0], [q[0], q[1], z1], [p[0], p[1], z1], c, o); }
    const a = up[0], b = up[n - 1], p = lo[0], q = lo[n - 1]; S.quad([p[0], p[1], z0], [p[0], p[1], z1], [a[0], a[1], z1], [a[0], a[1], z0], c, o); S.quad([q[0], q[1], z1], [q[0], q[1], z0], [b[0], b[1], z0], [b[0], b[1], z1], c, o);
  }
  // a wheel lying on its axle, that is, a drum on its side; along z
  const drum = (S, x, y, z, r, w, c, seg) => { S.push().move(x, y, z).rx(PI / 2); S.cyl(0, -w / 2, 0, r, r, w, c, seg || 14, clean); S.pop(); };
  const barrel = (S, x, y, z, s, c) => { S.lathe(x, y, z, [[0.27 * s, 0], [0.285 * s, 0.03 * s], [0.285 * s, 0.28 * s], [0.30 * s, 0.30 * s], [0.285 * s, 0.32 * s], [0.285 * s, 0.56 * s], [0.30 * s, 0.58 * s], [0.285 * s, 0.60 * s], [0.285 * s, 0.86 * s], [0.27 * s, 0.88 * s], [0, 0.88 * s]], c, 13, { d: 0.3 }); };
  // round poles tied with rope, cheaper than K.bamboo where nobody comes close
  const pole = (S, a, b, r) => S.tube([a, b], r || 0.045, pick(POLE), 6, { d: 0.1 });

  // The dredger's pipe: iron lengths bolted together, rust over what is left of the paint. path: points along its middle
  function pipeline(S, path, r, joint, from) {
    const P = [], N = []; for (let i = 0; i < path.length - 1; i++) { const a = path[i], b = path[i + 1], n = Math.max(1, Math.ceil(U.len(b[0] - a[0], b[1] - a[1], b[2] - a[2]) / 0.7)); for (let k = 0; k < n; k++) { const t = k / n; P.push([U.lerp(a[0], b[0], t), U.lerp(a[1], b[1], t), U.lerp(a[2], b[2], t)]); } } P.push(path[path.length - 1]);
    let s = 0; const at = P.map((p, i) => { if (i) s += U.len(p[0] - P[i - 1][0], p[1] - P[i - 1][1], p[2] - P[i - 1][2]); return s; });
    const tone = at.map(q => { const k = Math.floor((q + (from || 0)) / joint), t = U.noise1(q * 1.3 + 5); return lin(U.hash(k * 3.3) > 0.72 && t < 0.62 ? '#4f8a86' : RUST[t < 0.35 ? 1 : t < 0.65 ? 0 : 2], 0.94 + 0.12 * U.hash(k)); }); S.tube(P, r, tone, 16, { d: 0.5 });
    // light along its back and a dark belly, laid on with a full brush
    for (const w of [[-1.30, -0.44, 0.50, 0.30], [0.80, 1.18, 1.42, 0.20], [0.34, 0.44, 1.20, 0.16]]) P.forEach((p, i) => { const a = P[Math.max(0, i - 1)], b = P[Math.min(P.length - 1, i + 1)], l = U.len(b[0] - a[0], b[2] - a[2]) || 1, u = [-(b[2] - a[2]) / l, (b[0] - a[0]) / l], f = S.k, c = tone[i].map(e => e * w[2]); [w[0], w[1]].forEach((t, k) => { const g = t + (U.noise1(at[i] * 1.9 + k * 7 + w[0] * 5) - 0.5) * w[3] * 2, n = [u[0] * Math.cos(g), Math.sin(g), u[1] * Math.cos(g)]; S.v(p[0] + n[0] * (r + 0.004), p[1] + n[1] * (r + 0.004), p[2] + n[2] * (r + 0.004), n[0], n[1], n[2], c, { ink: 0, d: 0.2 }, 0, 0); }); if (i) { S.tri(f - 2, f, f + 1); S.tri(f - 2, f + 1, f - 1); } });
    // every joint: two collars and the bolts through them
    for (let q = joint / 2 - (from || 0) % joint; q < s; q += joint) {
      if (q < 0.4) continue; let i = 1; while (i < P.length - 1 && at[i] < q) i++; const a = P[i - 1], b = P[i], t = (q - at[i - 1]) / (at[i] - at[i - 1]), p = [0, 1, 2].map(k => U.lerp(a[k], b[k], t)), l = U.len(b[0] - a[0], b[1] - a[1], b[2] - a[2]), d = [0, 1, 2].map(k => (b[k] - a[k]) / l), go = (e, k) => p.map((v, j) => v + d[j] * e + (k ? k[j] : 0));
      S.tube([go(-0.075), go(-0.012)], r * 1.27, '#6e3322', 16, { cap: 1, d: 0.2 }); S.tube([go(0.012), go(0.075)], r * 1.27, '#8f4a2c', 16, { cap: 1, d: 0.2 });
      const u = Math.abs(d[1]) < 0.9 ? [-d[2], 0, d[0]] : [1, 0, 0], ul = Math.hypot(...u), e = u.map(v => v / ul), f = [d[1] * e[2] - d[2] * e[1], d[2] * e[0] - d[0] * e[2], d[0] * e[1] - d[1] * e[0]]; for (let k = 0; k < 8; k++) { const w = k / 8 * TAU, m = e.map((v, j) => (v * Math.cos(w) + f[j] * Math.sin(w)) * r * 1.14); S.tube([go(-0.115, m), go(0.115, m)], 0.024, '#d8a070', 5, { d: 0, cap: 1 }); } N.push(p);
    }
    return N;
  }

  // ------------------------------------------------------------------ round the pitch
  const joints = [];                                                             // where along the far line the collars are: nobody sits on a bolt
  let words = 0;                                                                 // and where the words begin that ask them not to
  function edges() {
    const S = near, y = PIPE.y, z = PIPE.z, r = PIPE.r;
    // The pipe: its mouth on a heap past the left corner, then the whole length of the far line, round the right corner and down to the river
    const path = [[-25.4, 1.16, z - 1.2], [-24.0, 0.98, z - 0.75], [-22.4, 0.62, z - 0.24], [-21.2, y, z], [20.0, y, z]]; for (let i = 1; i <= 7; i++) { const a = i / 7 * 1.22; path.push([20.0 + 2.4 * Math.sin(a), y, z - 2.4 * (1 - Math.cos(a))]); } path.push(FLOAT[0]);
    for (const p of pipeline(S, path, r, PIPE.joint, 0)) { if (p[2] === z) joints.push(p[0]); if (p[1] < 0.5) for (const e of [-0.42, 0.42]) { const h = Math.abs(p[2] - z) < 0.01; S.box(p[0] + (h ? e : 0), 0, p[2] + (h ? 0 : e), h ? 0.19 : 1.1, y - r + 0.012, h ? 1.06 : 0.19, pick(['#8a5a34', '#7a4a2a', '#a06a3c']), { d: 0.5 }); } }
    { const a = path[0], q = [0.93, -0.12, 0.30]; S.tube([[a[0] + q[0] * 0.03, a[1] + q[1] * 0.03, a[2] + q[2] * 0.03], [a[0] - q[0] * 0.05, a[1] - q[1] * 0.05, a[2] - q[2] * 0.05]], r * 1.24, '#6e3322', 16, { d: 0.2 }); S.tube([[a[0] + 0.1, a[1], a[2]], [a[0] + 0.02, a[1], a[2]]], r * 0.99, '#1f1216', 16, { cap: 1, d: 0, ink: 0 }); }
    words = joints.find(x => x > 0) + 1.0;
    // rust in patches, and what is left of an old coat of blue and yellow
    const dab = (x, a, w, h, c) => { const f = S.k, q = lin(c), o = { ink: 0, d: 0.3 }, e = r + 0.006, v = (dx, da) => { const t = a + da, n = [0, Math.sin(t), Math.cos(t)]; S.v(x + dx, y + n[1] * e, z + n[2] * e, 0, n[1], n[2], q, o, 0, 0); }; v(0, 0); for (let i = 0; i <= 11; i++) { const t = i / 11 * TAU, k = 0.72 + 0.4 * U.hash(x * 3.1 + (i % 11) * 1.7); v(Math.cos(t) * w * k, Math.sin(t) * h * k); } for (let i = 0; i < 11; i++) S.tri(f, f + i + 1, f + i + 2); };
    for (let i = 0; i < 95; i++) { const x = R(-21, 19.8); if (Math.abs(x - words - 1.1) > 1.7) dab(x, R(-0.6, 1.5), R(0.10, 0.55), R(0.10, 0.42), pick(['#7a3520', '#cf8148', '#8f4126', '#e09a5c', '#b9602f', '#4f8a86', '#e0b04a'])); }
    // "Do not sit here": the one thing on the lot nobody has ever read
    art.sheet(8, 6, (u, v) => { const a = U.lerp(-0.52, 0.92, v); return [words + u * 2.2, y + Math.sin(a) * (r + 0.012), z + Math.cos(a) * (r + 0.012)]; }, [1, 1, 1], { d: 0.3, ink: 0 }); wrapUV('nosit', 63);
    // the net above it, on bamboo, its upper rope strung with floats; a gap for the score
    for (const q of [[-HL, -7.9], [-5.1, HL]]) { K.net(q[0], q[1], 1.78, NETZ); const n = Math.max(1, Math.round((q[1] - q[0]) / 3.6)); for (let x = q[0] + 0.45; x < q[1] - 0.2; x += 0.92) { const u = (x - q[0]) / (q[1] - q[0]); S.ball(x, 1.78 - Math.abs(Math.sin(u * n * PI)) * 0.10, NETZ + 0.03, 0.052, pick(['#ff8a2a', '#ff8a2a', '#fff0cd', '#f0502c']), clean, 1.5, 1, 1, 6, 4); } }
    K.blackboard(-6.5, -HW - 0.74, 0, 0.93);

    // the ends: bricks on the left, stacked and not yet paid for; bags of sand on the right. Nets above both
    for (const sd of [-1, 1]) for (const s of [-1, 1]) {
      const a = s < 0 ? -HW - 0.2 : GAP, b = s < 0 ? -GAP : HW + 0.2; for (const q of [near, netS]) q.push().move(sd * HL, 0, 0).ry(-sd * PI / 2);
      if (sd < 0) bricks(S, (a + b) / 2, -0.25, 0, b - a, 0.6, 0.5, { loose: 18 });
      else for (let k = 0; k < 3; k++) { const n = Math.floor((b - a - (k % 2) * 0.5) / 0.585), x0 = (a + b) / 2 - (n - 1) * 0.2925; for (let i = 0; i < n; i++) sack(S, x0 + i * 0.585 + R(-0.02, 0.02), k * 0.198 - 0.01, -0.25 + R(-0.02, 0.02) - k * 0.012, R(-0.07, 0.07), pick(BAG), 0.63, 0.225, 0.44, Math.floor(R(0, 9))); }
      K.net(a + 0.1, b - 0.1, 1.65, -0.58); for (const q of [near, netS]) q.pop();
    }
    // the near side: bricks set on their corners, every other one limed. Nothing that could hide a ball
    for (let i = 0; i < 186; i++) { S.push().move(-18.5 + i * 0.2, -0.095, HW + 0.36 + R(-0.01, 0.01)).rz(0.74 + R(-0.05, 0.05)); S.box(0, 0, 0, 0.078, 0.25, 0.12, i % 2 ? '#fbf1dc' : pick(BRICK), { d: 0.35 }); S.pop(); }
    // bulbs under tin shades, each on its own bamboo, the wire looped from one to the next behind the pipe
    for (const [x, h, bz] of BULBS) { const s = x < -HL ? 1 : x > HL ? -1 : 0, px = x - s * 0.55, pz = s ? bz : bz - 0.45; pole(S, [px, 0, pz], [px + R(-0.05, 0.05), h + 0.55, pz], 0.05); S.bar(px, h + 0.42, pz, x, h + 0.34, bz, 0.024, '#5a4a40', 5, clean); S.lathe(x, h, bz, [[0.25, 0.0], [0.09, 0.15], [0.04, 0.30], [0, 0.31]], '#2f8f7a', 10, clean); S.ball(x, h - 0.03, bz, 0.12, '#ffe9a8', { g: 3, d: 0, ink: 0 }, 1, 1, 1, 8, 6); K.light(S, x, h - 0.1, bz, { r: 13, k: 1.25, halo: 1.3 }); }
    for (let i = 0; i < 3; i++) { const a = BULBS[i], b = BULBS[i + 1]; K.wire(S, [a[0], a[1] + 0.42, a[2] - 0.45], [b[0] + (i > 1 ? 0.55 : 0), b[1] + 0.42, b[2] - (i > 1 ? 0 : 0.45)], 0.5, 0.012, '#3a3248'); }
    K.goals({ bar: ['#fff8e4', '#d9bd86', '#fdeecb'], band: '#1f7fc0' });
  }
  // the last n corners laid on the art heap by sheet() take their picture from the board called name
  function wrapUV(name, n) { const r = uvOf(name); for (let i = art.k - n; i < art.k; i++) { art.t[i * 2] = U.lerp(r[0], r[2], art.t[i * 2]); art.t[i * 2 + 1] = U.lerp(r[1], r[3], art.t[i * 2 + 1]); } }

  // ------------------------------------------------------------------ machines
  // A painted truck, facing +x: every panel somebody's masterpiece. s: which heap takes it
  function truck(S, o) {
    const m = clean, Y = o.cab || '#ffb81f', D = '#2b2530';
    for (const q of [-0.84, 0.84]) for (const p of [[2.12, 0.26], [-1.45, 0.42]]) { drum(S, p[0], 0.47, q, 0.47, p[1], '#23222e', 18); drum(S, p[0], 0.47, q, 0.24, p[1] + 0.03, '#e8402c', 10); drum(S, p[0], 0.47, q, 0.10, p[1] + 0.07, '#ffd23e', 8); }
    S.box(-0.25, 0.60, 0, 6.3, 0.20, 0.9, D, m); S.box(0.6, 0.52, 0.86, 1.0, 0.36, 0.40, '#3a7a8a', { d: 0.3 }); S.box(-1.45, 0.98, 0, 1.5, 0.06, 2.24, D, m);
    // cab: flat nose, raked screen, a crown board over it
    beam(S, [[1.22, 2.52], [2.42, 2.56], [2.95, 1.70], [3.16, 1.62]], [[1.22, 0.78], [2.42, 0.78], [2.95, 0.78], [3.16, 0.78]], -1.04, 1.04, Y, { d: 0.35 });
    for (const s of [-1, 1]) { const z = s * 1.052, q = (x0, x1, y0, y1, e, c, o2) => (s > 0 ? S.quad([x0, y0, z + e], [x1, y0, z + e], [x1, y1, z + e], [x0, y1, z + e], c, o2 || m) : S.quad([x1, y0, z - e], [x0, y0, z - e], [x0, y1, z - e], [x1, y1, z - e], c, o2 || m)); q(1.55, 2.30, 1.70, 2.34, 0.002, '#28505e'); q(1.62, 1.86, 1.74, 2.30, 0.006, '#6fa8b2', bare); q(1.32, 3.02, 0.92, 1.14, 0.002, '#1f66c4'); q(1.32, 2.96, 1.24, 1.34, 0.002, '#e2402c', bare); q(1.46, 2.42, 0.86, 2.42, 0.001, lin(Y, 0.94)); S.tube([[2.2, 2.30, z], [2.55, 2.36, z + s * 0.26], [2.55, 2.02, z + s * 0.26]], 0.018, D, 5, m); S.box(2.55, 1.86, z + s * 0.26, 0.05, 0.30, 0.18, D, m); S.ball(3.17, 1.14, s * 0.74, 0.13, '#fff3c4', { g: 2, d: 0 }, 0.5, 1, 1, 9, 6); S.ball(3.16, 1.42, s * 0.78, 0.07, '#ff8a2a', { g: 1, d: 0 }, 0.6, 1, 1, 7, 5); }
    S.quad([2.92, 1.80, 0.92], [2.92, 1.80, -0.92], [2.50, 2.48, -0.90], [2.50, 2.48, 0.90], '#28505e', m); S.quad([2.90, 1.84, 0.60], [2.90, 1.84, 0.30], [2.53, 2.44, 0.05], [2.53, 2.44, 0.35], '#6fa8b2', bare); for (let i = 0; i < 5; i++) S.box(3.17, 0.98 + i * 0.10, 0, 0.03, 0.05, 1.05, i % 2 ? '#ffe06a' : '#c9d3da', m);
    S.box(3.26, 0.56, 0, 0.16, 0.24, 2.16, '#e2402c', { d: 0.3 }); for (let i = -3; i <= 3; i += 2) S.box(3.345, 0.58, i * 0.27, 0.012, 0.20, 0.26, '#fff3da', m);
    beam(S, [[1.5, 2.74], [3.05, 2.94]], [[1.5, 2.58], [3.05, 2.62]], -1.14, 1.14, '#1f9a62', m); S.push().move(3.07, 0, 0).ry(PI / 2); S.box(0, 2.60, 0, 2.30, 0.46, 0.05, '#8a1420', m); art.push().move(3.07, 0, 0).ry(PI / 2); pic('crown', -1.12, 2.64, 1.12, 3.02, 0.032); art.pop(); S.pop();
    for (let i = 0; i < 9; i++) S.ball(3.10, 2.60 - (i % 2) * 0.03, -1.04 + i * 0.26, 0.045, i % 2 ? '#ffd23e' : '#ff5a9a', m, 1, 1.3, 1, 6, 4);
    // the bed, its boards painted like a picture book
    S.box(-1.17, 1.04, 0, 4.58, 0.12, 2.24, '#8a4f28', { d: 0.4 }); S.box(1.10, 1.14, 0, 0.08, 1.36, 2.24, '#1f66c4', { d: 0.2 });
    for (const s of [-1, 1]) { S.box(-1.17, 1.14, s * 1.08, 4.56, 0.80, 0.07, '#b9302a', { d: 0.2 }); S.box(-1.17, 1.94, s * 1.08, 4.62, 0.07, 0.11, '#ffd23e', m); for (let i = 0; i <= 5; i++) S.box(-3.40 + i * 0.892, 1.06, s * 1.10, 0.07, 0.96, 0.10, '#ffd23e', m); }
    pic('side', -3.40, 1.17, 1.06, 1.91, 1.122); S.box(-3.45, 1.10, 0, 0.07, 0.86, 2.24, '#1f8a4a', m); art.push().move(-3.49, 0, 0).ry(-PI / 2); pic('tail', -1.06, 1.18, 1.06, 1.80, 0.002); art.pop();
    if (o.load) { bricks(S, -1.18, 0, 0, 4.3, 1.1, 2.0, { y: 1.16, loose: 22 }); }
  }
  // The digger, resting: boom out in front (+x), bucket on whatever lies there. Its driver paints his name on everything
  function digger(S) {
    const m = clean, Y = '#f6b21c', D = '#2c2933', Q = '#d9951a', z = 0.12;
    for (const s of [-1, 1]) {
      const a = s * 0.98 - 0.27, b = s * 0.98 + 0.27; beam(S, [[-1.78, 0.44], [-1.52, 0.74], [1.52, 0.74], [1.78, 0.44]], [[-1.78, 0.38], [-1.48, 0.0], [1.48, 0.0], [1.78, 0.38]], a, b, D, { d: 0.3 }); for (let i = 0; i < 15; i++) S.box(-1.47 + i * 0.21, 0.735, s * 0.98, 0.11, 0.045, 0.56, '#4a4550', bare);
      for (const e of [-1, 1]) { drum(S, e * 1.42, 0.40, s * 0.98, 0.25, 0.57, Q, 12); drum(S, e * 1.42, 0.40, s * 0.98, 0.10, 0.60, D, 8); } for (let i = 0; i < 4; i++) drum(S, -0.78 + i * 0.52, 0.22, s * 0.98, 0.14, 0.57, Q, 9);
    }
    S.box(0, 0.36, 0, 1.7, 0.38, 1.5, D, m); S.cyl(0, 0.72, 0, 0.74, 0.74, 0.20, '#4a4550', 18, m);
    beam(S, [[-1.72, 2.02], [-1.30, 2.16], [0.10, 2.12], [0.92, 1.66]], [[-1.72, 0.94], [-1.30, 0.92], [0.10, 0.92], [0.92, 0.92]], -1.18, 1.18, Y, { d: 0.35 }); beam(S, [[-2.18, 1.72], [-2.02, 1.98], [-1.70, 2.04]], [[-2.18, 1.02], [-2.02, 0.90], [-1.70, 0.90]], -1.12, 1.12, D, { d: 0.3 });
    for (const s of [-1, 1]) for (let i = 0; i < 6; i++) S.box(-1.42 + i * 0.13, 1.16, s * 1.185, 0.06, 0.52, 0.012, D, bare); S.cyl(-1.0, 2.12, 0.6, 0.06, 0.06, 0.44, D, 8, m); S.tube([[-1.0, 2.55, 0.6], [-1.10, 2.68, 0.6]], 0.06, D, 8, m);
    // the cab, on its left hand
    beam(S, [[-0.06, 2.92], [0.92, 2.92], [1.22, 2.10], [1.26, 1.7]], [[-0.06, 0.98], [0.92, 0.98], [1.22, 0.98], [1.26, 0.98]], -1.20, -0.22, Y, { d: 0.2 }); S.box(0.44, 2.92, -0.71, 1.14, 0.07, 1.10, D, m);
    const gl = (x0, x1, y0, y1, c, o) => S.quad([x1, y0, -1.206], [x0, y0, -1.206], [x0, y1, -1.206], [x1, y1, -1.206], c, o); gl(0.06, 0.86, 1.62, 2.80, '#2a5866', m); gl(0.14, 0.34, 1.66, 2.76, '#7fb4bc', bare); gl(0.10, 0.82, 1.08, 1.50, Q, m); S.quad([1.235, 2.06, -0.28], [1.235, 2.06, -1.14], [0.95, 2.84, -1.14], [0.95, 2.84, -0.28], '#2a5866', m);
    // boom, arm, bucket, and the rams that move them
    beam(S, [[0.72, 1.86], [1.86, 3.72], [2.86, 4.72], [4.86, 4.36]], [[1.10, 1.30], [2.26, 3.28], [3.02, 4.14], [4.80, 4.00]], z - 0.21, z + 0.21, Y, { d: 0.15 }); beam(S, [[4.30, 4.72], [5.04, 4.40], [5.62, 1.62]], [[4.20, 4.36], [4.62, 3.90], [5.30, 1.58]], z - 0.17, z + 0.17, Y, { d: 0.15 });
    for (const q of [[[1.18, 1.16], [1.72, 2.2], [2.22, 3.44], 0.35], [[2.70, 4.86], [3.60, 4.86], [4.34, 4.60], 0]]) for (const e of q[3] ? [-1, 1] : [0]) { S.bar(q[0][0], q[0][1], z + e * q[3], q[1][0], q[1][1], z + e * q[3], 0.095, Q, 9, m); S.bar(q[1][0], q[1][1], z + e * q[3], q[2][0], q[2][1], z + e * q[3], 0.05, '#e4ecef', 8, m); } S.bar(5.02, 3.95, z, 5.38, 2.75, z, 0.08, Q, 9, m); S.bar(5.38, 2.75, z, 5.62, 1.95, z, 0.045, '#e4ecef', 8, m);
    beam(S, [[4.72, 0.98], [5.06, 1.52], [5.50, 1.60], [5.80, 1.10]], [[4.60, 0.72], [4.96, 0.44], [5.44, 0.46], [5.78, 1.00]], z - 0.44, z + 0.44, D, { d: 0.3 }); for (let i = 0; i < 5; i++) S.box(4.60, 0.66, z - 0.36 + i * 0.18, 0.16, 0.07, 0.07, '#c9d3da', m);
    art.push().move(-0.62, 1.55, 1.19); pic('vekku', -0.62, -0.13, 0.62, 0.11, 0); art.pop(); art.push().move(-0.62, 1.55, -1.19).ry(PI); pic('vekku', -0.62, -0.13, 0.62, 0.11, 0); art.pop();
  }

  // ------------------------------------------------------------------ the row right behind the pipe: work on the left, water on the right
  const hill = {};                                                               // how high each heap is, for whoever stands on it
  function firstRow() {
    const S = near;
    hill.mouth = heap(S, -27.9, -12.3, 3.5, 2.2, { nu: 32 }); hill.big = heap(S, -10.6, -14.9, 3.7, 2.7); heap(S, -13.6, -16.8, 2.2, 1.3, { nu: 28 });
    // red and yellow, loaded to the rails with bricks
    put(-19.6, 0, -14.4, -0.16, () => truck(S, { load: 1 }));
    bricks(S, -14.7, -12.5, 0.05, 1.9, 1.25, 1.0, { loose: 7 }); bricks(S, -15.4, -14.1, -0.04, 1.75, 1.7, 1.0, { loose: 5 }); rubble(S, -12.9, -12.3, 0.8, 34);
    put(-3.4, 0, -14.2, PI - 0.06, () => digger(S)); tong(7.4, -13.2); kulfi(16.2, -12.7); jhalmuri(5.2, -12.2); van(12.9, -12.7, 0.12, 0); tubewell(18.9, -13.0);
    // plots for sale: the boards came long before the roads
    plot(-13.4, -17.4, 2.05, 3.0, 'plot'); plot(21.2, -10.4, 1.0, 1.0, 'no12'); for (const p of [[-17.2, -11.8], [20.4, 11.4]]) { S.box(p[0], 0, p[1], 0.16, 0.78, 0.16, '#fbf1dc', { d: 0.8 }); S.box(p[0], 0.78, p[1], 0.17, 0.16, 0.17, '#d83a2c', clean); }
    // things of the day: school bags along the pipe, sandals beside them, bicycles against the net
    const bags = [['#7a3fc0', '#ffc52a'], ['#ff7a1f', '#2f3550'], ['#1f8fd0', '#ffe08a'], ['#e2344e', '#2f3550'], ['#1fae7a', '#ffe08a']]; for (let i = 0; i < 5; i++) satchel(-12.6 + i * 0.52, -HW + 0.20 + R(-0.03, 0.03), R(-0.4, 0.4), bags[i % 5]); for (let i = 0; i < 3; i++) satchel(13.2 + i * 0.56, -HW + 0.20, R(-0.4, 0.4), bags[(i * 2 + 1) % 5]);
    for (let i = 0; i < 10; i++) { S.push().move(-12.7 + ((i / 2) | 0) * 0.55 + (i % 2) * 0.13, 0, -HW + 0.62 + R(-0.05, 0.05)).ry(R(-0.5, 0.5)); S.box(0, 0, 0, 0.085, 0.03, 0.22, pick(['#2f7fd0', '#e2344e', '#ffc52a', '#2f3550', '#1fae7a']), clean); S.pop(); }
    K.cycle(S, 10.6, -11.0, 0.02, '#12a07a');
    // paper flags from pole to pole, and the banner of the cup
    const P = [[-16.9, -11.4, 5.0], [-5.6, -11.4, 4.6], [5.0, -11.4, 4.5], [14.8, -11.4, 4.8], [20.6, -11.8, 4.6]]; for (const p of P) { pole(S, [p[0], 0, p[1]], [p[0] + R(-0.1, 0.1), p[2] + 0.5, p[1]], 0.045); pennant(p[0], p[2] + 0.5, p[1]); } for (let i = 0; i < P.length - 1; i++) K.flags([P[i][0], P[i][2], P[i][1]], [P[i + 1][0], P[i + 1][2], P[i + 1][1]], 0.65, [28, 26, 24, 15][i]); K.flags([-16.9, 4.9, -11.4], [-20.4, 8.9, -19.1], 0.5, 20); K.flags([-5.6, 4.5, -11.4], [-13.4, 8.9, -19.1], 0.6, 26);
    for (const x of [-3.9, 2.7]) K.bamboo(S, [x, 0, -11.72], [x + (x < 0 ? -0.10 : 0.12), 5.55, -11.72], 0.052); banner('cup', -3.55, 2.35, 4.42, 5.17, -11.70); for (const y of [4.42, 5.17]) for (const s of [-1, 1]) S.tube([[-0.6 + s * 2.95, y, -11.70], [-0.6 + s * 3.35, y + 0.05, -11.72]], 0.012, '#fff0cd', 4, clean);
    ghat(1.7, -12.9);
  }
  // The steps down to the river, limed once and worn since, with a post on each side for the boats
  function ghat(x, z) {
    const S = near, m = { d: 0.7 }; S.box(x, 0, z - 0.75, 4.3, 0.52, 1.5, '#e6d6b8', m); for (let i = 0; i < 4; i++) S.box(x, 0, z - 1.76 - i * 0.52, 4.3, 0.42 - i * 0.11, 0.54, i % 2 ? '#e2cfac' : '#d2bd98', m); S.box(x, 0.52, z - 0.10, 4.4, 0.07, 0.24, '#f3e6cc', clean);
    for (const s of [-1, 1]) { S.box(x + s * 2.32, 0, z - 0.9, 0.36, 1.0, 1.9, '#d8674a', m); S.box(x + s * 2.32, 1.0, z - 0.9, 0.46, 0.09, 2.0, '#f3e6cc', clean); S.box(x + s * 2.32, 0, z - 3.4, 0.30, 0.95, 0.30, '#fbf1dc', m); S.box(x + s * 2.32, 0.95, z - 3.4, 0.36, 0.14, 0.36, '#d83a2c', clean); }
    S.lathe(x + 1.5, 0.52, z - 0.55, [[0.10, 0], [0.21, 0.13], [0.22, 0.24], [0.11, 0.36], [0.14, 0.42]], '#c9763f', 11, clean); S.lathe(x + 1.05, 0.52, z - 0.7, [[0.09, 0], [0.18, 0.12], [0.19, 0.20], [0.10, 0.31], [0.12, 0.36]], '#c9d3da', 11, clean);
  }
  // a strip of cloth in the wind with a board's words on it
  function banner(name, x0, x1, y0, y1, z) { art.sheet(12, 3, (u, v) => [U.lerp(x0, x1, u), U.lerp(y0, y1, v) - Math.sin(u * PI) * 0.12, z + Math.sin(u * 8) * 0.05], [1, 1, 1], (u) => ({ d: 0, ink: 0, w: 0.04 + 0.06 * Math.sin(u * PI) })); wrapUV(name, 52); }
  const pennant = (x, y, z) => { const c = pick(['#e2344e', '#ffc52a', '#1fae5a', '#2f7fe0']), k = near.k; near.v(x, y, z, -0.3, 0.3, 1, lin(c), bare); near.v(x, y - 0.42, z, -0.3, 0.3, 1, lin(c), bare); near.v(x + 0.85, y - 0.22, z + 0.06, -0.3, 0.3, 1, lin(c), { ink: 0, d: 0, w: 0.16 }); near.tri(k, k + 1, k + 2); };
  function satchel(x, z, r, c) { const S = near, m = clean; S.push().move(x, 0, z).ry(r).rx(-0.16); S.box(0, 0, 0, 0.36, 0.42, 0.18, c[0], m); S.box(0, 0.42, 0, 0.28, 0.07, 0.15, c[0], m); S.box(0, 0.04, 0.115, 0.26, 0.20, 0.07, lin(c[0], 0.68), m); S.box(0, 0.18, 0.155, 0.05, 0.06, 0.02, c[1], m); S.box(0, 0.36, 0.095, 0.36, 0.03, 0.02, c[1], m); S.tube([[-0.08, 0.47, 0], [0, 0.58, 0], [0.08, 0.47, 0]], 0.018, '#2f3550', 5, m); S.pop(); }
  // a board on two bamboo legs. y: its lower edge, w: how wide
  function plot(x, z, y, w, name) { const r = ART[name], h = w * r[3] / r[2]; for (const s of [-1, 1]) { K.bamboo(near, [x + s * w * 0.38, 0, z - 0.06], [x + s * w * 0.38 + R(-0.04, 0.04), y + h + 0.22, z - 0.06], 0.045); } near.box(x, y - 0.05, z, w + 0.10, h + 0.10, 0.05, '#7a4a30', clean); pic(name, x - w / 2, y, x + w / 2, y + h, z + 0.028); }

  // The tea stall: a cupboard on legs with its lid propped open, benches round it, a kettle that is never off the fire
  function tong(x, z) {
    const S = near, m = clean, w = 2.7, d = 1.6, y = 0.40, cs = [lin('#1f8fb8'), lin('#fff3d2')], goods = ['#e8412c', '#ffc52a', '#2f8fd0', '#3fae55', '#fff0cd', '#e8508f']; put(x, 0, z, 0, () => {
      for (const p of [-1.25, 0, 1.25]) for (const q of [0, -d]) S.box(p, 0, q, 0.09, y, 0.09, '#7a4a28', { d: 0.5 }); S.box(0, y - 0.06, -d / 2, w, 0.09, d + 0.1, '#a8622c', { d: 0.3 }); S.box(-0.42, 0, -0.62, 0.70, y - 0.055, 0.60, '#6f3f24', { d: 0.5 });      // the well he stands in
      S.box(0, y, -d + 0.02, w, 1.95, 0.05, '#7a3f22', { d: 0, g: 0.3 }); for (const s of [-1, 1]) { S.box(s * (w / 2 - 0.03), y, -d / 2, 0.06, 1.95, d, '#1f9a86', { d: 0.4 }); for (let i = 0; i < 5; i++) { const q = -d + 0.16 + i * 0.32; S.box(s * (w / 2 + 0.002), y + 0.02, q, 0.012, 1.90, 0.035, '#147062', bare); } }
      // front boards, painted with sunflowers
      S.box(0, y, 0, w, 0.58, 0.06, '#ffb21e', { d: 0.4 }); for (let i = 0; i < 5; i++) { const q = -1.06 + i * 0.53; for (let k = 0; k < 8; k++) { const a = k / 8 * TAU; S.quad([q, y + 0.29, 0.034], [q + Math.cos(a - 0.26) * 0.13, y + 0.29 + Math.sin(a - 0.26) * 0.13, 0.034], [q + Math.cos(a) * 0.20, y + 0.29 + Math.sin(a) * 0.20, 0.034], [q + Math.cos(a + 0.26) * 0.13, y + 0.29 + Math.sin(a + 0.26) * 0.13, 0.034], i % 2 ? '#fff6dc' : '#e2344e', bare); } S.ball(q, y + 0.29, 0.034, 0.055, i % 2 ? '#e2344e' : '#fff6dc', bare, 1, 1, 0.2, 8, 4); }
      S.box(0, y + 0.58, 0.05, w + 0.12, 0.055, 0.44, '#e09a4c', m); const ct = y + 0.635;
      for (let r = 0; r < 3; r++) { S.box(0, 1.22 + r * 0.38, -d + 0.20, w - 0.14, 0.04, 0.28, '#8a4f28', m); for (let i = 0; i < 13; i++) { const q = -1.14 + i * 0.19; if (r === 1) { S.cyl(q, 1.26 + r * 0.38, -d + 0.2, 0.07, 0.07, 0.17, pick(['#ffb84a', '#e8632c', '#ffe08a', '#9fc44a']), 9, { d: 0, g: 0.25 }); S.cyl(q, 1.43 + r * 0.38, -d + 0.2, 0.072, 0.055, 0.04, '#e0302c', 9, m); } else S.box(q, 1.26 + r * 0.38, -d + 0.2, 0.14, R(0.17, 0.28), 0.09, pick(goods), { d: 0, g: 0.25 }); } }
      // stove and kettle, glasses, jars
      const kx = -0.98; S.cyl(kx, ct, 0.02, 0.18, 0.15, 0.15, '#7a4a34', 12, m); S.ball(kx, ct + 0.13, 0.02, 0.10, '#ff8a2a', { g: 2.2, d: 0 }, 1, 0.3, 1); S.lathe(kx, ct + 0.15, 0.02, [[0.14, 0], [0.18, 0.05], [0.17, 0.15], [0.11, 0.23], [0.06, 0.245], [0.05, 0.27], [0, 0.29]], '#c9d3da', 14, m); S.tube([[kx + 0.15, ct + 0.23, 0.02], [kx + 0.27, ct + 0.30, 0.02], [kx + 0.32, ct + 0.40, 0.02]], [0.036, 0.026, 0.02], '#c9d3da', 7, m); S.tube([[kx - 0.14, ct + 0.30, 0.02], [kx - 0.11, ct + 0.50, 0.02], [kx + 0.11, ct + 0.50, 0.02], [kx + 0.14, ct + 0.30, 0.02]], 0.015, '#3a3548', 6, m);
      for (let i = 0; i < 6; i++) S.cyl(-0.58 + (i % 3) * 0.11, ct, 0.14 - ((i / 3) | 0) * 0.13, 0.03, 0.04, 0.08, '#fff0cd', 8, m); for (let i = 0; i < 5; i++) { const q = 0.0 + i * 0.29; S.cyl(q, ct, -0.02, 0.12, 0.12, 0.27, ['#ffa63e', '#ffe08a', '#c9682c', '#fff0b8', '#e2523a'][i], 12, { d: 0, g: 0.2 }); S.cyl(q, ct + 0.27, -0.02, 0.125, 0.10, 0.05, ['#e2302c', '#2f7fd0', '#ffc52a'][i % 3], 12, m); }
      // tin roof, and the sheet of striped plastic that keeps rain and sun off the benches
      const tin = [lin('#8fb2b8'), lin('#6c949c')]; for (let i = 0; i < 17; i++) { const a = -w / 2 - 0.22 + i * 0.185; S.quad([a, 2.42, 0.30], [a + 0.185, 2.42, 0.30], [a + 0.185, 2.72, -d - 0.25], [a, 2.72, -d - 0.25], i === 4 || i === 11 ? lin('#b8643c') : tin[i % 2], { ink: 0, d: 0.3 }); } S.box(0, 2.38, 0.29, w + 0.46, 0.05, 0.05, '#4a5a62', m);
      const n = 14, aw = w + 0.7, sag = q => 0.06 * Math.sin(q / n * PI * 3); for (let i = 0; i < n; i++) { const a = -aw / 2 + i / n * aw, b = a + aw / n, c = cs[i % 2]; S.quad([a, 2.02 - sag(i), 1.85], [b, 2.02 - sag(i + 1), 1.85], [b, 2.36, 0.28], [a, 2.36, 0.28], c, { ink: 0, d: 0, w: 0.03 }); S.quad([a, 1.84 - sag(i), 1.855], [b, 1.84 - sag(i + 1), 1.855], [b, 2.02 - sag(i + 1), 1.855], [a, 2.02 - sag(i), 1.855], c, { ink: 0, d: 0, w: 0.04 }); } for (const s of [-1, 1]) K.bamboo(S, [s * (aw / 2 - 0.08), 0, 1.82], [s * (aw / 2 - 0.08), 2.08, 1.82], 0.034);
      S.box(0, 2.74, 0.04, 3.34, 0.70, 0.07, '#5b1c1c', m); pic('stall', -1.6, 2.78, 1.6, 3.405, 0.078, { g: 0.5 }); for (const s of [-1, 1]) S.bar(s * 1.3, 2.5, 0.0, s * 1.3, 3.4, 0.0, 0.03, '#a8622c', 5, m);
      for (const q of [-1.28, 1.12]) { S.bar(q, 2.34, 0.36, q, 2.0, 0.36, 0.010, '#7a5a3a', 4, m); for (let i = 0; i < 13; i++) { const a = i / 13 * TAU * 2, h = 2.0 - i / 13 * 0.42; S.tube([[q, h, 0.36], [q + Math.cos(a) * 0.09, h - 0.03, 0.36 + Math.sin(a) * 0.09], [q + Math.cos(a) * 0.13, h + 0.07, 0.36 + Math.sin(a) * 0.13]], [0.018, 0.027, 0.010], i % 5 === 0 ? '#cfd84a' : '#ffd23e', 6, { d: 0, w: 0.03 }); } } for (let k = 0; k < 6; k++) { const q = -0.62 + k * 0.25; K.sign(sig, 'chips', q - 0.09, 1.55, q + 0.09, 2.32, 0.34, { w: 0.03, g: 0.25 }); }
      S.bar(0.2, 2.38, -0.5, 0.2, 2.16, -0.5, 0.008, '#222', 4, m); S.ball(0.2, 2.10, -0.5, 0.07, '#ffdf9a', { g: 6, d: 0 }, 1, 1.2, 1);
      // benches, a water drum, a gas bottle
      for (const q of [[-0.55, 1.02, 2.0], [2.35, 0.4, 1.7]]) { S.box(q[0], 0.40, q[1], q[2], 0.06, 0.28, '#d98a42', m); for (const s of [-1, 1]) S.box(q[0] + s * (q[2] / 2 - 0.12), 0, q[1], 0.07, 0.40, 0.22, '#a8622c', { d: 0.3 }); } barrel(S, -1.75, 0, -0.5, 0.95, '#2f7fd0'); S.lathe(1.75, 0, -1.0, [[0.14, 0], [0.17, 0.03], [0.17, 0.44], [0.1, 0.54], [0.05, 0.56], [0.05, 0.62], [0, 0.63]], '#e8412c', 12, m);
    }); GG.set.lamp = [x + 0.2, 1.8, z + 0.3];
  }
  // the ice man: a painted box on two wheels under a big umbrella
  function kulfi(x, z) {
    const S = near, m = clean; put(x, 0, z, 0.06, () => { for (const s of [-1, 1]) K.wheel(S, 0.0, 0.33, s * 0.44, 0.33); S.box(0, 0.40, 0, 1.36, 0.62, 0.74, '#fff3f4', { d: 0.2 }); pic('ice', -0.66, 0.42, 0.66, 0.995, 0.376); S.box(0, 1.02, 0, 1.44, 0.07, 0.82, '#ff7fae', m); for (const q of [-0.36, 0.36]) { S.cyl(q, 1.09, 0, 0.24, 0.24, 0.06, '#e4ecef', 14, m); S.cyl(q, 1.15, 0, 0.05, 0.03, 0.06, '#2f3550', 7, m); } for (const s of [-1, 1]) S.tube([[-0.66, 0.86, s * 0.3], [-1.12, 0.98, s * 0.3]], 0.022, '#8a4f28', 6, m); S.bar(-1.12, 0.98, -0.34, -1.12, 0.98, 0.34, 0.024, '#e2344e', 6, m); S.bar(-0.6, 0.42, 0, -0.72, 0, 0, 0.03, '#8a4f28', 6, m); for (let i = 0; i < 9; i++) { const a = i / 9 * TAU; S.box(0.05 + Math.cos(a) * 0.05, 1.1, 0.24 + Math.sin(a) * 0.05, 0.05, 0.22, 0.03, pick(['#ff9a5a', '#fff0b8', '#ff8ab4', '#a8e0a0']), m); } }); K.umbrella(S, x + 0.15, z - 0.05, 2.18, 1.35, '#e2344e', '#fff3d2', 0.05);
  }
  // puffed rice, onions and chillies, shaken in a tin: a basket on three bamboo legs
  function jhalmuri(x, z) { const S = near, m = clean; for (let i = 0; i < 3; i++) { const a = i / 3 * TAU + 0.5; S.bar(x + Math.cos(a) * 0.36, 0, z + Math.sin(a) * 0.36, x - Math.cos(a) * 0.16, 0.80, z - Math.sin(a) * 0.16, 0.022, '#c99746', 6, m); } S.cyl(x, 0.78, z, 0.42, 0.50, 0.14, '#b9743a', 16, m); S.ball(x - 0.1, 0.92, z, 0.30, '#fff3d2', m, 1, 0.42, 1, 12, 6); for (const p of [[0.22, 0.16, '#e2344e'], [0.30, -0.10, '#3fae55'], [0.12, -0.26, '#ffc52a'], [-0.2, 0.3, '#c9d3da']]) S.cyl(x + p[0], 0.92, z + p[1], 0.075, 0.075, 0.17, p[2], 9, m); K.bamboo(S, [x + 0.62, 0, z - 0.1], [x + 0.62, 2.2, z - 0.1], 0.028); S.box(x + 0.62, 1.52, z - 0.06, 0.96, 0.66, 0.03, '#5d0f10', m); pic('jhal', x + 0.17, 1.55, x + 1.07, 2.15, z - 0.042); }
  // the flat three-wheeler that carries whatever there is, today mostly school bags
  function van(x, z, ry, back) {
    const S = near, m = clean, fr = '#1f66c4'; put(x, 0, z, ry, () => {
      K.wheel(S, 1.42, 0.34, 0, 0.34); K.wheel(S, -0.62, 0.34, 0.60, 0.34); K.wheel(S, -0.62, 0.34, -0.60, 0.34); S.bar(-0.62, 0.34, -0.64, -0.62, 0.34, 0.64, 0.024, '#6e767c', 6, m); S.bar(1.42, 0.34, 0.05, 1.24, 0.95, 0.03, 0.018, '#eef2f4', 6, m); S.bar(1.42, 0.34, -0.05, 1.24, 0.95, -0.03, 0.018, '#eef2f4', 6, m); S.bar(1.24, 0.95, 0, 1.18, 1.10, 0, 0.024, fr, 6, m); S.tube([[1.06, 1.06, 0.27], [1.15, 1.12, 0.2], [1.19, 1.1, 0], [1.15, 1.12, -0.2], [1.06, 1.06, -0.27]], 0.017, '#eef2f4', 6, m);
      S.bar(1.22, 0.9, 0, 0.78, 0.42, 0, 0.025, fr, 6, m); S.bar(1.22, 0.97, 0, 0.66, 0.78, 0, 0.022, fr, 6, m); S.bar(0.78, 0.42, 0, 0.62, 0.92, 0, 0.022, fr, 6, m); S.bar(0.78, 0.42, 0, -0.62, 0.38, 0, 0.026, fr, 6, m); S.ball(0.60, 0.96, 0, 0.12, '#33222a', m, 1.3, 0.42, 0.85, 9, 6);
      for (let i = 0; i < 6; i++) S.box(-0.62, 0.64, -0.50 + i * 0.20, 1.92, 0.05, 0.185, i % 2 ? '#d99a52' : '#c08040', m); for (const s of [-1, 1]) { S.box(-0.62, 0.57, s * 0.55, 1.92, 0.07, 0.06, fr, m); S.box(-0.62 + s * 0.92, 0.57, 0, 0.06, 0.07, 1.1, fr, m); }
      if (!back) { near.push().move(-0.2, 0.69, -0.22); satchel(0, 0, 0.4, ['#e2344e', '#2f3550']); satchel(-0.44, 0.06, -0.3, ['#1f8fd0', '#ffe08a']); satchel(-0.84, -0.04, 0.2, ['#1fae7a', '#ffe08a']); near.pop(); }
    });
  }
  function tubewell(x, z) { const S = near, g = '#1f8a6a', m = clean; S.box(x, 0, z, 1.6, 0.13, 1.5, '#cdbda4', { d: 0.8 }); S.cyl(x, 0.13, z, 0.06, 0.06, 0.62, g, 9, m); S.cyl(x, 0.75, z, 0.11, 0.11, 0.3, g, 10, m); S.tube([[x - 0.08, 0.87, z], [x - 0.32, 0.87, z], [x - 0.38, 0.74, z]], 0.04, g, 7, m); S.tube([[x, 1.08, z], [x + 0.25, 1.22, z], [x + 0.64, 0.93, z], [x + 0.72, 0.62, z]], [0.028, 0.032, 0.026, 0.034], g, 7, m); S.lathe(x - 0.42, 0.13, z + 0.1, [[0.11, 0], [0.17, 0.27], [0.18, 0.28], [0.14, 0.26], [0.09, 0.03]], '#ff6a3a', 11, m); S.lathe(x + 0.5, 0.13, z - 0.45, [[0.10, 0], [0.21, 0.13], [0.22, 0.24], [0.11, 0.36], [0.14, 0.42]], '#c9763f', 11, m); }

  // ------------------------------------------------------------------ animals
  // four legs, facing +x. s: size (1 is a goat of .62 m at the shoulder), c: coat, p: patches
  function goat(S, x, y, z, ry, s, c, p, low) {
    const m = clean; S.push().move(x, y, z).ry(ry).scale(s); S.ball(0, 0.47, 0, 0.19, c, m, 1.75, 0.92, 0.86, 12, 8); if (p) { S.ball(-0.12, 0.50, 0, 0.192, p, m, 0.72, 0.93, 0.88, 10, 7); } for (const a of [-1, 1]) for (const b of [-1, 1]) S.tube([[a * 0.23, 0.42, b * 0.09], [a * 0.23 - 0.02, 0.2, b * 0.09], [a * 0.24, 0, b * 0.09]], [0.055, 0.032, 0.03], a > 0 && p ? p : c, 6, m);
    const h = low ? [0.52, 0.30] : [0.42, 0.80]; S.tube([[0.24, 0.52, 0], [0.34, (0.52 + h[1]) / 2 + 0.03, 0], [h[0], h[1], 0]], [0.12, 0.085, 0.07], c, 8, m); S.push().move(h[0], h[1], 0).rz(low ? -1.1 : -0.35); S.ball(0.08, 0.02, 0, 0.085, c, m, 1.55, 0.95, 0.85, 9, 7); for (const b of [-1, 1]) { S.tube([[0.0, 0.07, b * 0.04], [-0.05, 0.17, b * 0.055], [-0.12, 0.21, b * 0.07]], [0.022, 0.016, 0.006], '#8a7a64', 5, m); S.quad([-0.01, 0.05, b * 0.06], [0.05, 0.02, b * 0.07], [0.02, -0.02, b * 0.19], [-0.05, 0.0, b * 0.18], p || c, m); S.ball(0.11, 0.05, b * 0.066, 0.013, '#1a1420', bare, 1, 1, 1, 5, 4); } S.bar(0.13, -0.05, 0, 0.12, -0.15, 0, 0.012, '#6a5a4a', 4, m); S.pop(); S.tube([[-0.32, 0.55, 0], [-0.40, 0.63, 0], [-0.44, 0.60, 0]], [0.03, 0.028, 0.01], c, 5, m); S.pop();
  }
  function cow(S, x, z, ry, c, low) {
    const m = { d: 0.1 }; S.push().move(x, 0, z).ry(ry); S.ball(0, 0.95, 0, 0.40, c, m, 1.75, 0.92, 0.82, 14, 9); S.ball(0.42, 1.28, 0, 0.17, c, m, 1.1, 1.0, 0.8, 9, 7); for (const a of [-1, 1]) for (const b of [-1, 1]) S.tube([[a * 0.50, 0.85, b * 0.18], [a * 0.50 - 0.03, 0.44, b * 0.18], [a * 0.51, 0.06, b * 0.18]], [0.13, 0.065, 0.06], c, 7, m); for (const a of [-1, 1]) for (const b of [-1, 1]) S.cyl(a * 0.51, 0, b * 0.18, 0.07, 0.06, 0.08, '#3a2c2a', 7, m);
    const h = low ? [1.10, 0.42] : [1.02, 1.32]; S.tube([[0.50, 1.02, 0], [0.80, (1.05 + h[1]) / 2, 0], [h[0], h[1], 0]], [0.27, 0.19, 0.14], c, 9, m); S.push().move(h[0], h[1], 0).rz(low ? -1.0 : -0.4); S.ball(0.14, 0, 0, 0.15, c, m, 1.6, 0.95, 0.85, 10, 7); S.ball(0.36, -0.02, 0, 0.085, '#e8c8b0', m, 0.8, 0.9, 1.0, 8, 6); for (const b of [-1, 1]) { S.tube([[0.0, 0.11, b * 0.08], [-0.03, 0.24, b * 0.17], [0.04, 0.36, b * 0.17]], [0.035, 0.026, 0.008], '#efe2c8', 6, m); S.quad([-0.02, 0.06, b * 0.10], [0.06, 0.01, b * 0.11], [0.03, -0.04, b * 0.33], [-0.05, 0.02, b * 0.31], c, m); S.ball(0.20, 0.06, b * 0.115, 0.022, '#1a1420', bare, 1, 1, 1, 5, 4); } S.pop(); S.tube([[-0.66, 1.08, 0], [-0.76, 0.9, 0.02], [-0.75, 0.5, 0.04], [-0.76, 0.36, 0.05]], [0.04, 0.026, 0.02, 0.05], c, 6, m); S.pop();
  }

  // ------------------------------------------------------------------ houses going up
  const CON = '#cfbfa6', CON2 = '#ab9b86';
  // brick courses without their plaster: a flat ground and a scatter of single bricks. sh: inside, out of the sun
  function brickwork(S, x0, x1, y0, y1, z, sh) { const o = sh ? { ink: 0, d: 0.3, g: -1 } : { ink: 0, d: 0.35 }, w = x1 - x0, h = y1 - y0, rows = Math.floor(h / 0.13); panel(S, x0, x1, y0, y1, z, '#bd5c37', sh ? { d: 0.5, g: -1 } : { d: 0.7 }); if (w < 0.3 || rows < 1) return; for (let i = Math.round(w * h * (sh ? 3 : 6)); i > 0; i--) { const r = Math.floor(R(0, rows)), x = x0 + R(0, w - 0.25), y = y0 + r * 0.13 + 0.015; panel(S, x, x + 0.235, y, y + 0.1, z + 0.005, pick(['#d9774a', '#a9482c', '#e08a5a', '#c9683e', '#96402a']), o); } }
  // Posts and floors first, walls as the money comes. x across, z the front (facing +z). nx, nz bays of w by d metres, n floors.
  // fill: a row of letters for each floor. b: bricked up round a window, h: a wall that has only got so far, p: props under the slab above, t: a sheet of plastic, .: open
  function frame(S, o) {
    const nx = o.nx, nz = o.nz, w = o.w, d = o.d, W0 = nx * w, D0 = nz * d, fh = 3.05, H = o.n * fh, x0 = -W0 / 2, m = { d: 0.5 }; put(o.x, 0, o.z, o.ry || 0, () => {
      S.box(0, 0, -D0 / 2, W0 + 0.7, 0.32, D0 + 0.7, CON2, { d: 1 });
      for (let i = 0; i <= nx; i++) for (let j = 0; j <= nz; j++) S.box(x0 + i * w, 0.3, -j * d, 0.30, H - 0.3 + (o.stub || 0.5), 0.30, (i + j) % 2 ? CON : '#c2b198', { d: 0.6 });
      for (let f = 1; f <= o.n; f++) { S.box(0, f * fh - 0.17, -D0 / 2, W0 + 1.0, 0.18, D0 + 1.0, CON, m); S.box(0, f * fh - 0.44, 0, W0, 0.28, 0.24, CON2, m); S.box(0, f * fh - 0.44, -D0, W0, 0.28, 0.24, CON2, m); for (const s of [0, nx]) S.box(x0 + s * w, f * fh - 0.44, -D0 / 2, 0.24, 0.28, D0, CON2, m); }
      for (let f = 0; f < o.n; f++) for (let b = 0; b < nx; b++) {
        const k = o.fill[f][b], a = x0 + b * w + 0.15, e = a + w - 0.30, y = f * fh + (f ? 0.01 : 0.32), t = (f + 1) * fh - 0.44, c = (a + e) / 2;
        if (k !== 'b') brickwork(S, a, e, y, t, -D0 + 0.13, 1);                                                       // looking through to the back wall
        if (k === 'b') { const p = c - 0.62, q = c + 0.62, s = y + 0.95, u = y + 2.05; brickwork(S, a, p, y, t, 0.06); brickwork(S, q, e, y, t, 0.06); brickwork(S, p, q, y, s, 0.06); brickwork(S, p, q, u, t, 0.06); panel(S, p, q, s, u, -0.02, '#33202a', { d: 0, g: -1 }); S.box(c, u, 0.08, 1.6, 0.14, 0.14, CON, clean); S.box(c, s - 0.05, 0.10, 1.4, 0.06, 0.16, CON, clean); }
        else if (k === 'h') { const n = 5, g = (e - a) / n; for (let i = 0; i < n; i++) { const h = 0.5 + 0.34 * ((i * 3 + b * 2 + f) % 5) * 0.62; S.box(a + (i + 0.5) * g, y, -0.02, g, h, 0.16, '#a9482c', clean); brickwork(S, a + i * g, a + (i + 1) * g, y, y + h, 0.066); } }
        else if (k === 'p') for (let i = 0; i < 6; i++) { const p = a + 0.25 + (i % 3) * (w - 0.8) / 2 + R(-0.12, 0.12), q = -0.4 - ((i / 3) | 0) * 1.5; pole(S, [p, y, q], [p + R(-0.16, 0.16), t + 0.24, q + R(-0.1, 0.1)], 0.05); }
        else if (k === 't') S.sheet(6, 5, (u, v) => [U.lerp(a, e, u), t - v * 2.0, 0.14 + Math.sin(u * 9 + b) * 0.06 * (0.3 + v)], o.tarp || '#2f7fd0', (u, v) => ({ d: 0, w: v * 0.10 }), true);
      }
      // rods for the floor that is still to come
      for (let i = 0; i <= nx; i++) for (let j = 0; j <= nz; j++) for (const s of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) { const p = x0 + i * w + s[0] * 0.10, q = -j * d + s[1] * 0.10, h = H + (o.stub || 0.5), e = R(0.75, 1.25); S.tube([[p, h, q], [p + R(-0.02, 0.02), h + e * 0.7, q], [p + s[0] * R(0.02, 0.16), h + e, q + R(-0.05, 0.05)]], 0.021, '#8f4126', 4, clean); }
      if (o.more) o.more(S, { x0, W0, D0, H, fh });
    });
  }
  // bamboo tied with jute, floor by floor; z: how far in front of the wall. walks: [x0, x1, y] of the planks somebody stands on
  function scaffold(S, x0, x1, z, h, walks) {
    const n = Math.max(2, Math.round((x1 - x0) / 1.75)); for (let i = 0; i <= n; i++) { const x = U.lerp(x0, x1, i / n) + R(-0.08, 0.08); K.bamboo(S, [x, 0, z + R(-0.04, 0.04)], [x + R(-0.14, 0.14), h + R(0.1, 1.2), z + R(-0.05, 0.05)], 0.046); for (let y = 1.45; y < h; y += 1.5) pole(S, [x, y, z + 0.12], [x, y, z - 1.0], 0.034); }
    for (let y = 1.45; y < h; y += 1.5) pole(S, [x0 - R(0.2, 0.7), y + R(-0.07, 0.07), z + 0.08], [x1 + R(0.2, 0.7), y + R(-0.07, 0.07), z + 0.08], 0.042); for (let i = 0; i < n; i += 2) { const a = U.lerp(x0, x1, i / n), b = U.lerp(x0, x1, Math.min(1, (i + 2) / n)); pole(S, [a, 0.2, z + 0.15], [b, Math.min(h, 4.5), z + 0.15], 0.036); }
    for (const q of walks || []) for (const e of [0.14, -0.20, -0.54]) S.box((q[0] + q[1]) / 2, q[2], z - 0.30 + e, q[1] - q[0], 0.045, 0.30, pick(['#b9824a', '#a8713c', '#c99455']), clean);
  }
  function secondRow() {
    // the big one, three floors up and climbing
    frame(far, { x: -18.6, z: -19.6, nx: 3, nz: 2, w: 3.4, d: 2.9, n: 3, fill: ['bph', 'hbt', 'p.p'], tarp: '#2f8fd0', more: (S, q) => {
      scaffold(S, q.x0 - 0.3, -q.x0 + 0.3, 1.25, 9.3, [[-5.0, -1.4, 5.9], [1.2, 5.2, 2.92], [-1.8, 2.6, 7.38]]); S.box(1.2, 5.12, 1.40, 3.86, 0.98, 0.05, '#7a4a30', clean); pic('build', -0.65, 5.17, 3.05, 6.04, 1.43);
      bricks(S, -3.6, -1.6, 0, 1.6, 0.8, 0.9, { y: q.H + 0.01, loose: 6 }); heap(S.push().move(0, q.H + 0.01, 0), 1.8, -1.9, 1.3, 0.7, { nu: 20 }); S.pop();
      // a hoist: one beam, one wheel, one rope, one basket
      pole(S, [3.0, q.H, -1.2], [3.9, q.H + 2.3, 1.9], 0.06); pole(S, [4.6, q.H, -1.2], [3.9, q.H + 2.3, 1.9], 0.06); drum(S, 3.9, q.H + 2.12, 1.9, 0.14, 0.07, '#e2402c', 12); S.tube([[4.02, q.H + 2.12, 1.9], [4.02, 3.9, 1.95]], 0.012, '#e8d2a0', 4, clean); K.basket(S, 4.02, 3.55, 1.95, 0.30, '#d9a35c'); S.tube([[3.74, 3.86, 1.95], [4.02, 4.2, 1.95], [4.30, 3.86, 1.95]], 0.012, '#e8d2a0', 4, clean);
      K.bamboo(S, [-4.4, q.H, -3.4], [-4.4, q.H + 3.0, -3.4], 0.04); K.cloth(S, -3.7, q.H + 2.95, -3.4, 1.3, 0.85, '#e2344e', '#ffd23e');
    } });
    // and those that are done, and painted at once
    K.house({ x0: -33.4, x1: -25.8, z: -20.6, n: 2, col: '#8fd6cc', plan: ['wdw', 'aba'], roof: 'tin', rise: 1.9, trim: '#fffbe8', base: '#3f8f86', shut: '#d2562f', rail: '#d2562f' });
    K.house({ x0: -42.6, x1: -34.6, z: -19.4, n: 3, col: '#ff9f86', plan: ['w0d', 'bWb', 'aba'], shops: [{ sign: 'store', a: '#1f8fb8' }], trim: '#fff3da', shut: '#1b5f6e', rail: '#1b5f6e', tk: 0.7, line: 0.28 });
    // the town behind them, thinning out toward the water; every other roof still waiting for its next floor
    const cols = ['#ffd9a8', '#bfe0e6', '#ffbfa0', '#d9e8b8', '#fff0c8', '#cfc6ec', '#e9a488']; for (const q of [[-51, -30, 12, 7], [-42, -33, 14, 6.4], [-33.5, -31.5, 11.5, 7], [-25.5, -32.5, 12.6, 6.4]]) {
      const c = pick(cols), n = Math.floor(q[2] / 3.05), H = n * 3.05; far.box(q[0], 0, q[1], q[3], H, 6, c, { d: 0.6 }); for (let f = 0; f < n; f++) { for (let k = 0; k < 3; k++) { const a = q[0] - q[3] / 2 + 0.55 + k * (q[3] / 3); panel(far, a - 0.1, a + 1.15, f * 3.05 + 0.85, f * 3.05 + 2.35, q[1] + 3.01, '#fff3da', bare); panel(far, a, a + 1.05, f * 3.05 + 0.95, f * 3.05 + 2.25, q[1] + 3.02, R(0, 1) < 0.5 ? '#6b4038' : '#356474', { g: R(0, 1) < 0.45 ? 2.2 : 0, d: 0 }); } far.box(q[0], f * 3.05 + 2.88, q[1], q[3] + 0.3, 0.16, 6.2, '#fff3da', clean); }
      if (R(0, 1) < 0.55) { for (let k = 0; k < 6; k++) { const x = q[0] - q[3] / 2 + 0.3 + (k % 3) * (q[3] / 2 - 0.3), z = q[1] + (k < 3 ? 2.6 : -2.4); far.box(x, H, z, 0.3, 1.0, 0.3, CON, clean); for (const s of [-1, 1]) far.bar(x + s * 0.1, H + 1, z, x + s * R(0.1, 0.3), H + 2.0, z, 0.035, '#8f4126', 4, clean); } } else { far.box(q[0], H, q[1] + 2.95, q[3] + 0.2, 0.75, 0.2, c, clean); K.tank(far, q[0] + 1, H, q[1] + 1, 1.5, R(0, 1) < 0.6 ? '#2668b0' : '#2f3550'); }
    }
  }

  // ------------------------------------------------------------------ on the water
  const floats = [];                                                             // what drifts, rocks or steams along: see update
  // painted reflection: a few flat strokes in the water, under a hull and toward the lot
  function gleam(S, w, d, c) { for (let i = 0; i < 6; i++) { const z = 0.3 + (i / 5 + 0.05) * d, l = w * (1 - i * 0.11) * R(0.42, 0.52), x = R(-0.06, 0.06) * w; S.sheet(12, 1, (u, v) => [x + (u * 2 - 1) * l, 0.02, z + d * (Math.sin(u * 9 + i * 1.7) * 0.014 + (v - 0.5) * 0.10 * Math.pow(Math.max(0, Math.sin(u * PI)), 0.6) * (0.85 + 0.35 * Math.sin(u * 19 + i * 2.1 + v)))], lin(c, 1 + i * 0.05), { ink: 0, d: 0, g: -0.6 }); } }
  // A country boat, 5.2 m times s, with a sail sewn from whatever there was. ya: how the yard is turned
  function nouka(S, s, sail, hood, ya) {
    const m = clean; S.push().scale(s); K.boat(S, 0, 0, 0, hood); if (sail) {
      const c = sail.map(q => lin(q)), h = 3.5, b = 0.62, tl = 2.15, tr = 1.35; S.tube([[0.55, 0.2, 0], [0.55, b + h + 0.35, 0]], [0.05, 0.03], '#8a5a34', 7, m); S.push().move(0.55, 0, 0).ry(ya); const P = (u, v) => [U.lerp(-tl * (0.72 + 0.28 * v), tr * (0.84 + 0.16 * v), u), b + v * h * (0.86 + 0.14 * (1 - u)), 0.07 + Math.sin(u * PI) * 0.62 * (0.55 + 0.45 * Math.sin(v * PI))];
      const at = (a0, a1, b0, b1, up) => (u, v) => { const p = P(U.lerp(a0, a1, u), U.lerp(b0, b1, v)); p[2] += up; return p; };                    // sewn from whatever there was
      for (const back of [false, true]) { for (let i = 0; i < 5; i++) S.sheet(2, 9, at(i / 5, (i + 1) / 5, 0, 1, 0), c[0].map(e => e * (0.90 + 0.05 * ((i * 3 + (s * 10 | 0)) % 5))), { d: 0.25, w: 0.03 }, back); [[0.06, 0.30, 0.10, 0.28, 1], [0.58, 0.80, 0.52, 0.72, 2], [0.36, 0.52, 0.76, 0.90, 3], [0.70, 0.94, 0.14, 0.26, 1]].forEach((q, i) => { if ((i + (s * 100 | 0)) % 4) S.sheet(3, 3, at(q[0], q[1], q[2], q[3], back ? -0.02 : 0.02), c[q[4]], { d: 0.1, w: 0.03 }, back); }); }
            for (const v of [0, 1]) S.tube([P(-0.03, v), P(0.5, v), P(1.03, v)], 0.032, '#a8713c', 6, m); S.pop(); S.tube([[2.3, 0.55, 0], [0.55, b + h + 0.3, 0], [-2.35, 0.6, 0]], 0.012, '#e8d2a0', 4, m);
    } S.tube([[-2.45, 0.62, 0.05], [-2.9, 1.0, 0.1], [-3.0, 0.1, 0.12]], [0.02, 0.022, 0.05], '#8a5a34', 6, m); S.pop();
  }
  // The passenger launch on its evening run: two decks, a funnel, washing on the rail
  function launch(S) {
    const m = { d: 0.15 }, W1 = '#fff6e4', B = '#1f66b4', D = '#2a4a5c'; beam(S, [[-8.4, 1.35], [-5, 1.05], [3, 1.05], [8.8, 1.95]], [[-7.6, -0.05], [-5, -0.05], [3, -0.05], [7.0, -0.05]], -1.75, 1.75, B, m); beam(S, [[-8.5, 1.52], [-5, 1.22], [3, 1.22], [8.95, 2.12]], [[-8.42, 1.33], [-5, 1.03], [3, 1.03], [8.82, 1.93]], -1.82, 1.82, '#ffd23e', clean); beam(S, [[-7.9, 0.34], [-5, 0.30], [3, 0.30], [7.5, 0.42]], [[-7.6, -0.05], [-5, -0.05], [3, -0.05], [7.0, -0.05]], -1.79, 1.79, '#b3302a', clean);
    S.box(-1.4, 1.2, 0, 11.4, 1.75, 3.1, W1, m); for (const s of [-1, 1]) for (let i = 0; i < 9; i++) S.box(-6.3 + i * 1.22, 1.75, s * 1.56, 0.86, 0.82, 0.02, i % 3 === 1 ? '#c96a3a' : D, { d: 0, g: 1.6 }); S.box(-0.9, 2.95, 0, 13.0, 0.13, 3.7, '#1f8a6a', clean); S.box(-2.0, 3.08, 0, 8.6, 1.45, 2.7, W1, m); for (const s of [-1, 1]) for (let i = 0; i < 6; i++) S.box(-5.4 + i * 1.35, 3.48, s * 1.36, 0.95, 0.70, 0.02, D, { d: 0, g: 1.6 }); S.box(-1.4, 4.53, 0, 10.6, 0.13, 3.3, '#e2402c', clean);
    for (let i = 0; i <= 11; i++) for (const s of [-1, 1]) { const x = -7.2 + i * 1.14; S.bar(x, 3.08, s * 1.78, x, 3.95, s * 1.78, 0.022, '#fff6e4', 4, clean); if (i % 3 === 0) S.bar(x, 3.95, s * 1.6, x, 4.55, s * 1.6, 0.03, '#fff6e4', 4, clean); } for (const s of [-1, 1]) for (const y of [3.52, 3.95]) S.bar(-7.2, y, s * 1.78, 5.34, y, s * 1.78, 0.022, '#fff6e4', 4, clean);
    beam(S, [[2.9, 6.05], [4.9, 6.05], [5.3, 4.9]], [[2.9, 4.6], [4.9, 4.6], [5.3, 4.6]], -1.05, 1.05, W1, m); for (const s of [-1, 1]) S.box(3.9, 5.15, s * 1.06, 1.5, 0.62, 0.02, D, { d: 0, g: 1.4 }); S.box(5.12, 5.2, 0, 0.12, 0.55, 1.7, D, clean); S.box(3.9, 6.05, 0, 2.4, 0.12, 2.5, B, clean); S.lathe(-1.8, 4.6, 0, [[0.55, 0], [0.55, 1.5], [0.62, 1.55], [0.62, 1.9], [0.42, 1.9]], '#ffb81f', 14, clean); S.lathe(-1.8, 5.5, 0, [[0.565, 0], [0.565, 0.3]], '#e2402c', 14, clean); for (const x of [-5.2, 0.6, 2.2]) for (const s of [-1, 1]) ring(S, x, 4.25, s * 1.82, 0.24);
    S.bar(6.6, 2.0, 0, 6.6, 4.6, 0, 0.035, '#8a5a34', 5, clean); for (let i = 0; i < 9; i++) { const t = i / 9, k = S.k, c = lin(['#f0322c', '#ffc52a', '#1fae5a', '#2f7fe0'][i % 4]), x = U.lerp(6.6, 2.9, t), y = U.lerp(4.6, 6.1, t) - Math.sin(PI * t) * 0.3; S.v(x, y, 0.05, 0, 0.2, 1, c, bare); S.v(x - 0.24, y + 0.02, 0.05, 0, 0.2, 1, c, bare); S.v(x - 0.12, y - 0.36, 0.05, 0, 0.2, 1, c, { ink: 0, d: 0, w: 0.1 }); S.tri(k, k + 2, k + 1); }
  }
  function ring(S, x, y, z, r) { const p = []; for (let i = 0; i <= 12; i++) { const a = i / 12 * TAU; p.push([x + Math.cos(a) * r, y + Math.sin(a) * r, z]); } S.tube(p, r * 0.26, p.map((_, i) => lin((i >> 1) % 3 ? '#fff6e4' : '#ff5a2a')), 6, clean); }
  // The sand carrier, low in the water with a hill in its hold
  function barge(S) {
    const m = { d: 0.35 }, H = '#b9392c'; beam(S, [[-11.4, 1.9], [-9, 1.35], [8.4, 1.35], [11.8, 2.1]], [[-10.4, -0.05], [-9, -0.05], [8.4, -0.05], [9.8, -0.05]], -2.7, 2.7, '#1f4f8a', m); beam(S, [[-10.75, 0.52], [-9, 0.48], [8.4, 0.48], [10.35, 0.60]], [[-10.4, -0.05], [-9, -0.05], [8.4, -0.05], [9.8, -0.05]], -2.74, 2.74, H, m); beam(S, [[-11.5, 2.02], [-9, 1.47], [8.4, 1.47], [11.95, 2.22]], [[-11.4, 1.86], [-9, 1.31], [8.4, 1.31], [11.8, 2.06]], -2.78, 2.78, '#ffd23e', clean); pic('barge', 3.6, 0.62, 7.6, 1.30, 2.755);
    S.box(1.2, 1.45, 0, 14.2, 0.45, 4.6, '#8a3c26', m); S.push().move(1.2, 1.89, 0); heap(S, 0, 0, 3.4, 1.55, { sx: 1.90, sz: 0.56, nu: 36 }); heap(S, -3.4, 0, 2.6, 1.15, { sx: 1.15, sz: 0.72, nu: 26 }); heap(S, 3.7, 0, 2.5, 1.05, { sx: 1.15, sz: 0.74, nu: 26 }); S.pop();
    // wheelhouse aft
    S.box(-8.3, 1.4, 0, 3.6, 2.2, 3.8, '#fff3da', { d: 0.4 }); S.box(-8.3, 1.4, 0, 3.66, 0.5, 3.86, '#1f8a6a', { d: 0.3 }); for (let i = 0; i < 3; i++) S.box(-9.4 + i * 1.1, 2.35, 1.91, 0.72, 0.72, 0.03, '#2a4a5c', { d: 0, g: 1.4 }); S.box(-8.3, 3.6, 0, 4.2, 0.13, 4.4, '#e2402c', clean); S.box(-8.0, 3.73, 0, 2.2, 1.25, 2.4, '#fff3da', m); S.box(-8.0, 4.05, 1.21, 1.7, 0.6, 0.03, '#2a4a5c', { d: 0, g: 1.4 }); S.box(-8.0, 4.98, 0, 2.7, 0.11, 2.9, '#1f66b4', clean); S.cyl(-9.6, 3.7, 0.9, 0.17, 0.17, 1.5, '#2c2933', 9, clean);
    for (const x of [-6, -3.1, -0.2, 2.7, 8.5]) { S.push().move(x, 0.98, 2.82); ring2(S, 0.34); S.pop(); } S.tube([[10.6, 1.9, 0], [10.6, 4.4, 0]], 0.05, '#8a5a34', 6, clean); K.cloth(S, 11.05, 4.35, 0, 0.9, 0.55, '#1f8a4a', '#1f8a4a'); K.cloth(S, -6.0, 3.4, 2.0, 0.7, 0.9, '#ff9d1e', '#c21f3a');
  }
  function ring2(S, r) { const p = []; for (let i = 0; i <= 12; i++) { const a = i / 12 * TAU; p.push([Math.cos(a) * r, Math.sin(a) * r, 0]); } S.tube(p, 0.10, '#23222e', 6, clean); }
  // The dredger: an engine, a roof and a crane on a raft. This is where all the sand comes from
  function dredger(S) {
    const m = { d: 0.35 }, Y = '#f0a51e'; beam(S, [[-5.0, 1.0], [5.0, 1.0], [5.5, 0.9]], [[-4.6, -0.05], [4.6, -0.05], [5.1, -0.05]], -2.3, 2.3, '#c2452c', m); S.box(0, 0.98, 0, 10.3, 0.09, 4.7, '#8a5a34', m); for (let i = 0; i < 5; i++) { S.push().move(-4 + i * 2, 0.55, 2.36); ring2(S, 0.30); S.pop(); }
    for (const x of [-4.4, 0.2]) for (const z of [-1.9, 1.9]) S.bar(x, 1.05, z, x, 3.5, z, 0.06, '#8a5a34', 6, clean); for (let i = 0; i < 24; i++) { const a = -4.9 + i * 0.235; S.quad([a, 3.35, 2.5], [a + 0.235, 3.35, 2.5], [a + 0.235, 4.15, 0], [a, 4.15, 0], lin(i % 7 === 3 ? '#b8643c' : i % 2 ? '#8fb2b8' : '#6c949c'), { ink: 0, d: 0.2 }); S.quad([a + 0.235, 3.35, -2.5], [a, 3.35, -2.5], [a, 4.15, 0], [a + 0.235, 4.15, 0], lin(i % 2 ? '#8fb2b8' : '#6c949c'), { ink: 0, d: 0.2 }); }
    S.box(-2.2, 1.07, 0.2, 2.9, 1.25, 1.5, Y, m); S.box(-2.2, 2.32, 0.2, 2.2, 0.35, 1.0, '#2f7fd0', clean); drum(S, -0.35, 1.75, 0.2, 0.55, 0.34, '#2c2933', 16); drum(S, -0.35, 1.75, 0.2, 0.22, 0.40, '#e8402c', 10); S.cyl(-2.8, 2.6, 0.2, 0.10, 0.10, 2.3, '#2c2933', 9, clean); barrel(S, 1.0, 1.07, 1.7, 1, '#e2402c'); barrel(S, 1.7, 1.07, 1.75, 1, '#2f7fd0'); barrel(S, 1.05, 1.07, -1.6, 1, '#1f9a62');
    // the crane that lowers the suction pipe
    for (const s of [-1, 1]) { S.bar(3.6, 1.05, s * 1.5, 5.2, 6.2, s * 0.35, 0.10, Y, 7, clean); S.bar(1.8, 1.05, s * 1.5, 5.2, 6.2, s * 0.30, 0.06, Y, 6, clean); } for (const y of [2.6, 4.2]) { const t = (y - 1.05) / 5.15; S.bar(3.6 + 1.6 * t, y, -1.5 + 1.15 * t, 3.6 + 1.6 * t, y, 1.5 - 1.15 * t, 0.06, Y, 6, clean); } S.tube([[1.4, 2.0, 0], [4.4, 1.7, 0], [7.6, -0.2, 0]], 0.24, '#8f4126', 11, m); S.bar(5.2, 6.15, 0, 6.6, 0.6, 0, 0.025, '#2c2933', 4, clean); S.box(4.0, 1.07, 0, 0.9, 0.7, 1.2, '#2f8f6a', m);
    S.tube([[-1.2, 1.6, -0.6], [-3.6, 1.5, -1.6], [-5.3, 1.1, -1.7], [-6.4, 0.4, -1.7]], 0.24, '#a9542e', 11, m); S.bar(-4.6, 1.05, 1.9, -4.6, 5.2, 1.9, 0.04, '#8a5a34', 5, clean); K.cloth(S, -4.05, 5.15, 1.9, 1.1, 0.7, '#e2344e', '#e2344e');
  }
  // white egrets in the shallows: body, neck, bill and two legs
  function egret(S, x, z, ry, s) { const m = clean, w = '#fffdf4'; S.push().move(x, 0, z).ry(ry).scale(s); S.ball(0, 0.52, 0, 0.13, w, m, 1.9, 0.9, 0.85, 8, 6); S.tube([[0.18, 0.56, 0], [0.30, 0.72, 0], [0.24, 0.90, 0], [0.32, 1.0, 0]], [0.06, 0.035, 0.03, 0.045], w, 5, m); S.tube([[0.33, 1.0, 0], [0.50, 0.97, 0]], [0.022, 0.006], '#ffb21e', 4, m); for (const k of [-1, 1]) S.bar(k * 0.03, 0.45, k * 0.04, k * 0.05, 0, k * 0.04, 0.010, '#3a3440', 3, m); S.pop(); }
  // Somebody at the oar, for boats so far out that a real onlooker would cost too much
  function rower(S, x, y, c, l) { const m = clean, k = '#8a5230'; S.push().move(x, y, 0); S.lathe(0, 0, 0, [[0.17, 0], [0.21, 0.10], [0.16, 0.62], [0.15, 0.72]], l, 7, m); S.lathe(0, 0.70, 0, [[0.16, 0], [0.21, 0.40], [0.07, 0.52], [0, 0.53]], c, 7, m); S.ball(0.03, 1.37, 0, 0.125, k, m, 0.95, 1.1, 0.95, 7, 6); S.ball(0.0, 1.43, 0, 0.128, '#231a20', m, 1, 0.9, 1, 7, 5); for (const e of [-1, 1]) S.bar(0, 1.12, e * 0.2, -0.36, 0.86, e * 0.05 + 0.1, 0.04, k, 5, m); S.bar(-0.14, 1.25, 0.12, -1.1, -0.35, 0.35, 0.026, '#a8713c', 5, m); S.pop(); }
  // A lift net: four arms bent out over the water, the net hanging between them, a pole with a rope to haul it up. a: which way the water is, s: size
  function liftNet(x, z, a, s) {
    const S = far, P = (u, y, v) => [x + (u * Math.cos(a) + v * Math.sin(a)) * s, y * s, z + (v * Math.cos(a) - u * Math.sin(a)) * s], b = P(0, 0.3, 0), l = P(3.2, 3.0, -2.9), r = P(3.2, 3.0, 2.9), o = P(6.0, 2.5, 0), t = P(3.0, 5.0, 0);
    for (const q of [l, r, o, P(0.3, 2.6, 0)]) S.tube([t, [(t[0] + q[0]) / 2, (t[1] + q[1]) / 2 + 0.34 * s, (t[2] + q[2]) / 2], q], [0.05 * s, 0.042 * s, 0.03 * s], pick(POLE), 5, clean); S.tube([b, t, P(2.7, 5.5, 0)], [0.07 * s, 0.055 * s, 0.04 * s], '#c99746', 6, clean); S.tube([P(-1.7, 0, 0.1), P(-0.5, 2.2, 0.1), t], 0.014 * s, '#e8d2a0', 4, clean); for (const e of [-0.7, 0.7]) pole(S, P(-0.6, 0, e), P(0.3, 1.5, -e * 0.2), 0.045 * s);
    const c = [P(0.3, 2.6, 0), l, o, r], k0 = netS.k; netS.sheet(10, 10, (u, v) => { const q = i => U.lerp(U.lerp(c[0][i], c[1][i], u), U.lerp(c[3][i], c[2][i], u), v); return [q(0), q(1) - Math.sin(u * PI) * Math.sin(v * PI) * 1.25 * s, q(2)]; }, [1, 1, 1], null); for (let i = k0; i < netS.k; i++) { netS.t[i * 2] *= 22 * s; netS.t[i * 2 + 1] *= 22 * s; }
    for (let i = 0; i < 4; i++) S.tube([c[i], c[(i + 1) % 4]], 0.014 * s, '#fff0cd', 4, clean);
  }
  const FLOAT = [[24.3, 0.44, -16.9], [24.9, 0.42, -18.8], [24.8, 0.42, -21.0], [24.0, 0.42, -23.4], [23.0, 0.42, -25.0], [22.0, 0.45, -25.9]];      // where the pipe goes on across the water, riding on drums
  function river() {
    const S = far, still = (x, z, ry, f, w, d) => { put(x, 0, z, ry, () => f(S)); if (w) { S.push().move(x, 0, z); gleam(S, w, d, '#1d5a62'); S.pop(); } }, light = (x, y, z) => { S.ball(x, y, z, 0.10, '#ffe0a0', { g: 3, d: 0 }, 0.8, 1.2, 0.8, 7, 5); K.light(S, x, y, z, { r: 3.4, k: 0.5, halo: 0.7 }); };
    still(23.0, -47.0, 0.03, barge, 22, 6); still(28.5, -27.0, 0.42, dredger, 11, 6);
    pipeline(S, FLOAT, 0.27, 3.4, 0); for (let i = 1; i < 6; i++) { const a = FLOAT[i], b = FLOAT[Math.min(5, i + 1)], r = Math.atan2(-(b[2] - a[2]), b[0] - a[0]) + PI / 2; for (const s of [-1, 1]) { S.push().move(a[0], 0.10, a[2]).ry(r).move(s * 0.52, 0, 0); drumX(S, 0.27, 0.86, i % 2 ? '#2f7fd0' : '#ff8a2a'); S.pop(); } }
    // moored at the steps and along both banks
    still(3.6, -22.8, -0.12, q => nouka(q, 1.1, ['#fff0cd', '#e2523a', '#3f9fb4', '#ffb21e'], true, 0.5), 7, 2.6); still(-0.6, -19.4, 0.2, q => nouka(q, 1.05, null, false), 5, 2); still(20.9, -19.0, 0.16, q => nouka(q, 1.3, null, true), 7, 2.4); still(9.4, -18.7, -0.22, q => nouka(q, 1.15, null, true), 6, 2);
    still(28.6, -7.4, 1.32, q => nouka(q, 1.5, ['#f0e0b8', '#e2523a', '#3f9fb4', '#ffb21e'], true, -2.3)); still(29.2, 5.4, 1.75, q => nouka(q, 1.35, null, true)); still(32.0, 11.4, 2.1, q => nouka(q, 1.2, null, false)); for (const b of BOATS.slice(0, 4)) light(b[0], b[1], b[2] + 0.3);
    liftNet(17.4, -15.6, PI / 2 + 0.3, 1.15); liftNet(23.2, 10.2, -0.15, 1.05);
    for (const q of [[7.0, -16.6, 0.4, 1], [6.2, -17.3, 2.6, 0.9], [11.8, -17.4, 0.2, 1.05], [14.4, -16.9, 2.9, 0.95], [24.5, -3.6, 1.2, 1], [25.0, -2.7, 2.0, 0.9]]) egret(S, ...q);
    // under way: they glide with the evening
    const drift = (q, x, z, ry, go) => { const L = new E.Soup(); q(L); const mesh = L.mesh(GG.set.stMat, false, true); mesh.position.set(x, 0, z); mesh.rotation.y = ry; K.root.add(mesh); floats.push(Object.assign({ m: mesh, x, z, ry, p: R(0, 9) }, go)); return mesh; };
    const boat = (s, c, hood, ya) => L => { nouka(L, s, c, hood, ya); rower(L, -1.9 * s, 0.35 * s, pick(['#fff3da', '#e2523a', '#3f9be0']), pick(['#2f7f62', '#3a7fc8', '#8a5ac0'])); if (ya > 0) gleam(L, 9, 5, '#2a5f62'); };
    drift(boat(1.45, ['#ff9a4a', '#fff0cd', '#c23a34', '#2f8fb4'], true, 0.55), -7, -40, 0.05, { a: 12, w: 0.045 }); drift(boat(1.7, ['#ffd98a', '#e2523a', '#fff0cd', '#2f7fb4'], false, 0.45), 14, -44, PI - 0.05, { a: 16, w: 0.034 }); drift(boat(1.7, ['#f0dcae', '#c96a3a', '#d8264e', '#2f8fb4'], true, -2.5), 45, 4, 1.5, { a: 14, w: 0.036, side: 1 });
    { const m = drift(L => { launch(L); gleam(L, 17, 7, '#1d5a62'); }, -30, -56, 0, { sail: 1.6 }), c = X.mk(512, 96), g = c.getContext('2d'); g.fillStyle = '#d3202c'; g.fillRect(0, 0, 512, 96); X.word(g, 'এম ভি কাশফুল', 256, 52, 66, '#fff6dc', { mw: 490 }); const n = K.textured(X.canvas(c, { aniso: 8 }), q => { for (const s of [-1, 1]) q.quad([s * -3.9, 4.70, s * 1.7], [s * 0.9, 4.70, s * 1.7], [s * 0.9, 5.45, s * 1.7], [s * -3.9, 5.45, s * 1.7], [1, 1, 1], clean, [0, 0, 1, 1]); }); m.add(n); }
    // the other bank: huts under palms, boats pulled up before them, and the chimneys of the brick kilns, one of them smoking
    const hut = (x, z, w, h, c, r) => { S.box(x, 0, z, w, h, 4, c, { d: 0.6 }); S.box(x + w * 0.12, 0, z + 2.02, 0.9, h * 0.78, 0.04, '#6b4038', { ink: 0, d: 0, g: 1.4 }); for (const s of [-1, 1]) S.quad([x - w / 2 - 0.5, h - 0.15, z + s * 2.6], [x + w / 2 + 0.5, h - 0.15, z + s * 2.6], [x + w / 2 + 0.2, h + 1.5, z], [x - w / 2 - 0.2, h + 1.5, z], lin(r, s > 0 ? 1 : 0.8), { d: 0.2 }); };
    [[-44, -67, 6], [-31, -66, 7], [-24, -67, 5.6], [-7, -66, 6.4], [0.5, -67.4, 5.4], [12, -66, 6.6], [21, -67, 6], [36, -66, 6.6], [43, -67.6, 5.6], [56, -66.4, 6.4]].forEach((q, i) => hut(q[0], q[1], q[2], 2.6, ['#f3dcae', '#6fb8d0', '#e8a07a', '#8fd0a8'][i % 4], ['#c8452c', '#3f8f72', '#a8703c'][i % 3])); for (const q of [[-18, 0.1], [6, -0.12], [29, 0.08]]) still(q[0], -62.2, q[1], p => nouka(p, 1.3, null, q[1] > 0));
    const kiln = (x, z, h) => S.lathe(x, 0, z, [[2.3, 0], [2.05, 1.5], [1.6, h * 0.5, '#c4603a'], [1.6, h * 0.5 + 0.05, '#fff0d8'], [1.5, h * 0.6, '#fff0d8'], [1.5, h * 0.6 + 0.05, '#c4603a'], [1.2, h - 0.9], [1.42, h - 0.7], [1.42, h], [1.0, h]], '#b8502f', 12, { d: 0.5 }); kiln(-15.5, -76, 19); kiln(30, -82, 21); kiln(38, -86, 18); for (const q of [[-15.5, -76], [33, -83]]) { S.box(q[0], 0, q[1], 17, 2.4, 8, '#b4532c', { d: 1 }); S.box(q[0], 2.4, q[1], 17.4, 0.3, 8.4, '#e0a070', clean); } smoke(-15.5, 18.6, -75.6);
    // and up the river, blue with distance, the city
    const sky = ['#a9b8cf', '#b9c6d8', '#9fb0ca', '#c6cbd6', '#aebfd2']; for (let i = 0; i < 15; i++) { const x = -92 + i * 5.9 + R(-1.6, 1.6), h = 13.5 + 10 * Math.pow(U.noise1(i * 0.62 + 3), 1.4) + R(0, 3.4), w = R(3.6, 6.2), z = -124 - (i * 5 % 3) * 5 + Math.abs(x) * 0.12, c = pick(sky); S.box(x, 0, z, w, h, 5, c, bare); const nw = Math.max(2, Math.round(w / 1.35)), dw = (w - 0.5) / nw; for (let y = 12.4; y < h - 1; y += 1.75) for (let k = 0; k < nw; k++) panel(S, x - w / 2 + 0.45 + k * dw, x - w / 2 + 0.05 + (k + 1) * dw, y, y + 0.95, z + 2.52, lin(c, 0.84), { ink: 0, d: 0, g: U.hash(i * 5.3 + y * 2.7 + k * 9.1) < 0.36 ? 1.6 : 0 }); }
  }
  const drumX = (S, r, w, c) => { S.push().rx(PI / 2); S.cyl(0, -w / 2, 0, r, r, w, c, 12, clean); S.pop(); };
  // the kiln's smoke, painted on one upright sheet: thin at the mouth, leaning with the wind, torn at the edges
  function smoke(x, y, z) {
    const Z = G.THREE, g = new Z.PlaneGeometry(34, 26), m = new Z.Mesh(g, new Z.ShaderMaterial({
      transparent: true, depthWrite: false, uniforms: GG.toon.uniforms(), vertexShader: 'varying vec2 q; varying vec3 vWp; void main(){ q = vec2(position.x, position.y + 13.0); vec4 w = modelMatrix * vec4(position, 1.0); vWp = w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }',
      fragmentShader: GG.toon.PARS + `
        varying vec2 q; varying vec3 vWp;
        void main(){
          float h = q.y, t = uTime, x = q.x - (uWind.x * 1.1 + 0.34) * h * h * 0.026 - (texture2D(uNoise, vec2(h * 0.016 - t * 0.010, 0.31)).r - 0.5) * h * 0.55, w = 0.62 + h * 0.105, e = x / w;
          float n = texture2D(uNoise, vec2(x * 0.040, h * 0.036 - t * 0.030)).r * 0.6 + texture2D(uNoise, vec2(x * 0.13 + 0.3, h * 0.10 - t * 0.065)).g * 0.4, a = smoothstep(0.98, 0.80, abs(e) + (n - 0.5) * 1.5) * smoothstep(25.0, 7.0, h + (n - 0.5) * 9.0) * 0.72; if (a < 0.01) discard;
          float l = smoothstep(0.10, -0.12, e + (n - 0.5) * 1.8); gl_FragColor = vec4(hazed(painted(${v3('#cfc6c0')}, l * 0.8), length(cameraPosition - vWp) * 0.8), a);
        }` })); m.position.set(x, y + 13, z); K.root.add(m);
  }

  // ------------------------------------------------------------------ behind the goals: the building site on the left, the river on the right
  function west() {
    frame(near, { x: -31.0, z: -3.6, ry: PI / 2, nx: 3, nz: 2, w: 3.5, d: 2.8, n: 3, fill: ['hpb', 'b.h', 'tp.'], tarp: '#1fa07a', more: (S, q) => { scaffold(S, q.x0 - 0.2, -q.x0 + 0.2, 1.2, 9.2, [[-4.8, -0.8, 2.92], [0.4, 4.6, 5.9]]); bricks(S, 2.6, -1.5, 0, 1.6, 0.9, 1.0, { y: q.H + 0.01, loose: 6 }); } });
    const S = near; hill.west = heap(S, -26.6, 5.8, 3.9, 2.5, { nu: 34 }); heap(S, -24.0, 8.8, 2.2, 1.2, { nu: 26 }); bricks(S, -23.0, -7.4, PI / 2, 2.2, 1.4, 1.0, { all: 1, loose: 6 }); bricks(S, -23.2, -4.9, PI / 2 + 0.06, 1.8, 1.0, 1.0, { all: 1, loose: 7 }); rubble(S, -22.6, -3.0, 0.8, 26);
    K.each(s => s.push().move(-34.0, 0, 0).ry(PI / 2)); K.house({ x0: -17.4, x1: -9.8, z: 0, n: 2, col: '#ffd45e', plan: ['wdw', 'bab'], roof: 'tin', shut: '#1b5f6e', rail: '#c8452c', red: '#c8452c' }); K.each(s => s.pop());
    // a mixer, a few drums, the first board on the plots
    put(-24.2, 0, 1.4, 0.9, () => { const m = clean; for (const s of [-1, 1]) K.wheel(S, 0, 0.3, s * 0.5, 0.3); S.bar(-0.9, 0.35, 0, 0.9, 0.35, 0, 0.05, '#2c2933', 6, m); S.push().move(0, 1.02, 0).rz(0.5); S.lathe(0, -0.6, 0, [[0.24, 0], [0.46, 0.25], [0.52, 0.55], [0.46, 0.85], [0.30, 1.15], [0.27, 1.15]], '#ff7a2a', 14, { d: 0.3 }); S.lathe(0, -0.6, 0, [[0.53, 0.5], [0.55, 0.54], [0.55, 0.60], [0.53, 0.64]], '#8a3c26', 14, m); S.pop(); S.box(0.75, 0.42, 0, 0.5, 0.45, 0.5, '#2f7fd0', m); }); barrel(S, -21.8, 0, 6.6, 1, '#2f7fd0'); barrel(S, -22.4, 0, 7.1, 1, '#e2402c');
    near.push().move(-22.6, 0, 10.9).ry(PI / 2 + 0.35); art.push().move(-22.6, 0, 10.9).ry(PI / 2 + 0.35); plot(0, 0, 1.35, 2.3, 'plot2'); near.pop(); art.pop();
    for (let i = 0; i < 3; i++) { const z = [-10, 12, 26][i], x = -54 - (i % 2) * 6, h = [9.15, 12.2, 9.15][i], c = pick(['#ffd9a8', '#bfe0e6', '#ffbfa0', '#d9e8b8']); far.box(x, 0, z, 7, h, 8, c, { d: 0.6 }); far.box(x, h, z, 7.4, 0.4, 8.4, '#f6e6c4', { d: 0.3 }); far.push().move(x + 3.55, 0, z).ry(PI / 2); for (let r = 0; r * 3.05 < h - 1; r++) for (const q of [-2.5, 0, 2.5]) { panel(far, q - 0.72, q + 0.72, r * 3.05 + 0.85, r * 3.05 + 2.35, 0, '#fff3da', bare); panel(far, q - 0.58, q + 0.58, r * 3.05 + 0.95, r * 3.05 + 2.25, 0.02, (r + q + i) % 2 ? '#356474' : '#6b4038', { d: 0, g: 0.8 }); } far.pop(); }
  }
  function east() {
    const S = near;
    // a landing of split bamboo out to the boats
    for (let i = 0; i < 4; i++) for (const s of [-1, 1]) pole(S, [23.0 + i * 1.7, -0.1, 4.4 + s * 0.6], [23.0 + i * 1.7, 0.86, 4.4 + s * 0.6], 0.045); for (let i = 0; i < 26; i++) S.box(22.6 + i * 0.225, 0.44, 4.4, 0.19, 0.05, 1.3, pick(['#d99a52', '#c08040', '#e0ac64']), clean); for (const s of [-1, 1]) pole(S, [22.8, 0.82, 4.4 + s * 0.6], [28.3, 0.84, 4.4 + s * 0.6], 0.032);
    for (let i = 0; i < 9; i++) sack(S, 22.6 + R(-0.05, 0.05), ((i / 5) | 0) * 0.198, -2.6 + (i % 5) * 0.60 + ((i / 5) | 0) * 0.3, PI / 2 + R(-0.12, 0.12), pick(BAG), 0.63, 0.225, 0.44, Math.floor(R(0, 9))); barrel(S, 21.6, 0, 6.8, 1, '#ff8a2a'); barrel(S, 22.2, 0, 7.3, 1, '#2f7fd0');
    // washing between two poles
    const x = 22.2; for (const z of [-9.4, -4.6]) pole(S, [x, 0, z], [x, 2.2, z], 0.04); K.wire(S, [x, 2.12, -9.4], [x, 2.12, -4.6], 0.14, 0.012, '#fff0cd'); S.push().move(x + 0.02, 0, -7.0).ry(-PI / 2); for (let i = 0; i < 4; i++) { const c = K.SARI[(i * 2 + 1) % 7]; K.cloth(S, -1.6 + i * 1.08, 2.05, 0, 0.9, [1.4, 0.8, 1.35, 0.95][i], c[0], i % 2 ? null : c[1]); } S.pop();
    goat(S, 21.4, 0, 9.6, 0.6, 0.95, '#33262a', null, 0); cow(S, 21.8, 12.6, 2.6, '#c98a54', 1); goat(S, 10.2, 0, -12.0, 2.7, 0.95, '#a8633a', null, 1); goat(S, -13.0, hill.big(-13.0, -14.3) - 0.02, -14.3, 0.5, 0.9, '#b87a48', '#f2e6d2', 0);
  }

  // ------------------------------------------------------------------ plants
  // তালগাছ: one straight trunk and a round head of stiff fans
  function tal(S, L, x, z, h) {
    const c = [lin('#5f4c44'), lin('#7a6353')], p = [], col = [], r = []; for (let i = 0; i <= 14; i++) { const t = i / 14; p.push([x + Math.sin(t * 2.4 + x) * 0.14, t * h, z]); col.push(c[i % 2]); r.push(U.lerp(0.27, 0.19, t) * (i ? 1 : 1.45) * (i % 2 ? 1.05 : 0.97)); } S.tube(p, r, col, 9, { d: 0.6, wf: t => t * t * 0.05 }); const q = p[14];
    for (let i = 0; i < 24; i++) {
      const a = i * 2.4 + R(-0.2, 0.2), e = U.lerp(1.3, -0.95, Math.pow(i / 23, 0.8)), d = [Math.cos(a) * Math.cos(e), Math.sin(e), Math.sin(a) * Math.cos(e)], l = R(0.85, 1.2), m = [q[0] + d[0] * l, q[1] + 0.15 + d[1] * l, q[2] + d[2] * l], s = [-Math.sin(a), 0, Math.cos(a)], n = [-Math.cos(a) * Math.sin(e), Math.cos(e), -Math.sin(a) * Math.sin(e)], kind = i > 20 ? 'dry' : 'mango';
      L.dab([[q[0] - s[0] * 0.03, q[1], q[2] - s[2] * 0.03], [q[0] + s[0] * 0.03, q[1], q[2] + s[2] * 0.03], [m[0] + s[0] * 0.02, m[1], m[2] + s[2] * 0.02], [m[0] - s[0] * 0.02, m[1], m[2] - s[2] * 0.02]], 0, 1, 0, 'cane', 0.1, 0, 0.5);
      for (let k = -6; k <= 6; k++) { const b = k / 6 * 1.75, v = j => d[j] * Math.cos(b) + s[j] * Math.sin(b), D = [v(0), v(1), v(2)], u = [n[1] * D[2] - n[2] * D[1], n[2] * D[0] - n[0] * D[2], n[0] * D[1] - n[1] * D[0]], g = R(0.86, 1.06), w = 0.095, at = (t, y, f) => [m[0] + D[0] * t * g + u[0] * y + n[0] * f, m[1] + D[1] * t * g + u[1] * y + n[1] * f - t * t * 0.10, m[2] + D[2] * t * g + u[2] * y + n[2] * f]; L.dab([m, at(0.62, w, 0.03), at(1, 0, -0.02), at(0.62, -w, 0.03)], n[0] * 0.8 - 0.25, Math.abs(n[1]) * 0.7 + 0.25, n[2] * 0.8 + 0.3, kind, 0.16 + 0.05 * Math.abs(k), k % 2 ? 0.05 : -0.05, 0.3 + 0.4 * U.hash(i * 13 + k)); }
    }
  }
  // no kash where people walk, trade or moor, and none where the river should be seen
  const KEEP = [[7.4, -13.4, 3.0], [12.9, -12.7, 1.9], [16.2, -12.7, 1.9], [5.2, -12.2, 1.2], [1.7, -15, 3.4], [-3.4, -14, 3.2], [-10.4, -14.9, 3.8], [18.9, -13.0, 1.6], [17.4, -15.6, 1.6], [23.2, 10.2, 1.8], [25, 4.4, 2.0], [23.4, -0.6, 2.6], [22.2, -7, 2.2], [24.3, -17, 1.4], [21.8, 12.6, 1.6]];
  const open = (x, z) => KEEP.every(k => U.len(x - k[0], z - k[1]) > k[2]);
  function* greens() {
    FL.seed(5150); const small = { s: 0.20, w: 0.52, sway: 0.22, under: 'spray', count: 4, out: 0.6, loose: 1 }, mid = { s: 0.26, w: 0.5, sway: 0.2, under: 'spray', count: 4, out: 0.6, loose: 1 }, big = { s: 0.46, w: 0.52, sway: 0.18, under: 'spray', count: 4, out: 0.6, loose: 1 }, k = (kind, o, sy) => Object.assign({}, o, { kind, sy });
    // the old koroi: older than the sand, older than the pipe. The tea stall lives in its shade
    yield* FL.grow(near, leaf, { x: 11.4, z: -14.7, h: 4.7, r: 4.9, lean: [0.5, 0.5], n: 4600, blobs: 11, w: 0.42, flat: 0.72, deep: 0.66, bark: '#7a4c34', leaf: k('rain', small, 0.68) }); yield* FL.grow(near, leaf, { x: -24.6, z: -15.6, h: 3.3, r: 3.3, lean: [0.3, 0.2], n: 1700, blobs: 8, w: 0.27, flat: 0.92, bark: '#5f3f34', leaf: k('mango', mid, 0.78) });
    // palms: coconut along the bank, tal in a row where there used to be a field
    for (const p of [[20.6, -14.7, 8.8, 1.1], [22.2, -13.4, 9.8, -0.6], [-6.4, -18.4, 9.8, -1.0], [22.6, 8.0, 9.0, 1.0], [21.6, 14.6, 8.4, -0.8]]) FL.palm(near, leaf, { x: p[0], z: p[1], h: p[2], lean: p[3], len: 2.9, fat: 1.3, fronds: 13, leaflets: 11 }); yield; for (const p of [[-28.6, -15.4, 9.4], [-31.0, -14.4, 8.2], [-25.6, 14.4, 8.6]]) tal(near, leafFar, p[0], p[1], p[2]); yield;
    for (const p of [[-48, -65, 11], [-35, -64.6, 12], [-27, -65, 10.5], [-11, -64.8, 11.4], [-3, -64.4, 10.4], [9, -64.8, 11.2], [16, -65.2, 12], [25, -64.6, 10.6], [40, -65, 11.8], [50, -64.8, 11], [60, -65.6, 12]]) FL.palm(far, leafFar, { x: p[0], z: p[1], h: p[2], lean: R(-1.2, 1.2), len: 3.6, fat: 2.4, fronds: 11, leaflets: 8, nuts: 0 }); yield;
    // crowns over the roofs on the left, and in a green line on the other bank
    for (const t of [[-44, -26.5, 5.2, 4.6, 'mango'], [-34, -26.8, 5.6, 4.8, 'rain'], [-23.6, -28, 4.6, 4.0, 'mango'], [-42, 6, 4.8, 4.6, 'rain'], [-41, 18, 5.0, 4.8, 'mango'], [-40, -70, 4.4, 5.4, 'mango'], [-20, -71, 4.8, 5.8, 'rain'], [4.5, -70.5, 4.2, 5.2, 'mango'], [18, -72, 5.0, 6.0, 'rain'], [32, -70.5, 4.4, 5.2, 'mango'], [48, -71, 4.8, 5.8, 'rain'], [66, -66, 4.4, 5.6, 'mango']]) yield* FL.grow(far, leafFar, { x: t[0], z: t[1], h: t[2], r: t[3], n: 480, blobs: 5, w: 0.34, flat: 0.95, bark: '#6b4438', leaf: k(t[4], big, 0.80) });
    for (const p of [[-24.4, -18.8, 2.0, 7], [-29.8, 9.2, 2.0, 7]]) FL.banana(near, leafFar, p[0], p[1], p[2], p[3]); K.climber(leafFar, -38.6, -35.4, 3.4, -18.6, 1.8, 'pink');
    // Kash. Along the water and in clumps between everything else, with gaps to look through
    const tuft = (x, z, n, r, s) => { if (open(x, z)) FL.kash(leaf, x, z, n, r, s); };
    for (let i = 0, n = 0; i < 900 && n < 24; i++) { const x = R(6, 23.6), z = R(-18, 14), q = shore(x, z); if (q < 0.5 || q > 2.2 || (x < 18 && z > -13.8)) continue; n++; tuft(x, z, 13, 0.8, 1.05); if (n % 6 === 0) yield; }
    for (const p of [[-7.2, -17.6, 14], [-6.6, -12.0, 10], [-13.6, -13.6, 10], [-16.6, -12.8, 10], [9.6, -14.6, 12], [14.8, -14.0, 12], [18.0, -14.4, 14], [19.9, -11.8, 10], [-23.2, -12.6, 12], [-21.6, -11.9, 10], [-21.0, 9.8, 12], [-21.2, -9.2, 10], [20.9, 13.8, 14], [21.0, -11.8, 12]]) tuft(p[0], p[1], p[2], 0.75, 1.15); yield;
    const ks = ['leaf', 'mango', 'rain'], fs = ['pink', null, 'dry', null, 'bloom', null]; for (let i = 0; i < 20; i++) { const x = -18 + i * 1.9 + R(-0.4, 0.4), z = -10.95 - R(0, 0.25); if (Math.abs(x + 6.5) < 1.4 || Math.abs(x - 1.7) < 3.4 || Math.abs(x - 7.4) < 2.4) continue; K.bush(leaf, x, z, R(0.24, 0.40), ks[i % 3], fs[(i * 5 + (i >> 2)) % 6]); }
    for (let i = 0; i < 8; i++) { const s = i % 2 ? 1 : -1, z = (i - 3.5) * 2.4; if (Math.abs(z) < 3.4) continue; K.bush(leafFar, s * (HL + R(1.0, 1.7)), z, R(0.34, 0.52), ks[i % 3], fs[(i * 5) % 6]); } FL.raft(leafFar, 8.6, -21.2, 2.2, 0.9, 80); FL.raft(leafFar, 26.6, -11.6, 1.2, 2.2, 80); FL.raft(leafFar, -8.0, -26.4, 2.2, 0.9, 70); for (let i = 0; i < 6; i++) K.kochu(leafFar, 23.4 + R(-0.3, 0.3), -10.6 + i * 4.3 + R(-1, 1), R(1.0, 1.4));
  }

  // ------------------------------------------------------------------ the embankment in front, for the shots that turn round
  function* south() {
    const S = far, m = clean; K.each(s => s.push().move(0, 0, 25.4).ry(PI));
    K.house({ x0: -20.6, x1: -12.8, z: -0.4, n: 3, col: '#ffe08a', plan: ['0d1', 'WbW', 'aba'], shops: [{ sign: 'store' }, { sign: 'sweets', a: '#ff8a2a' }], tk: 0.4, shut: '#2f7a4a', rail: '#2f7a4a' }); yield; K.house({ x0: 1.4, x1: 9.2, z: 0, n: 2, col: '#ff9f86', plan: ['cdw', 'bWb'], roof: 'tin', rise: 1.9 }); K.house({ x0: 11.0, x1: 18.8, z: -0.4, n: 2, col: '#a8d8ea', plan: ['w0d', 'aba'], shops: [{ sign: 'salon', a: '#7a3fb0' }], porch: ['#d2562f', '#fff3da'], tk: 0.7, line: 0.3 }); yield; K.house({ x0: 29.4, x1: 37.4, z: 0, n: 3, col: '#ffc48a', plan: ['0dc', 'wbw', 'WbW'], shops: [{ sign: 'pharmacy', a: '#1fae7a' }], tk: 0.6 }); K.each(s => s.pop());
    yield; frame(S, { x: 5.6, z: 26.8, ry: PI, nx: 3, nz: 2, w: 3.3, d: 3.0, n: 2, fill: ['bpb', 'h.p'], more: (q, a) => scaffold(q, a.x0, -a.x0, 1.1, 5.8, [[-4.6, 0, 2.92]]) }); yield; frame(S, { x: -24.2, z: 26.4, ry: PI, nx: 2, nz: 2, w: 3.3, d: 3.0, n: 3, fill: ['pb', 'hb', '.p'], tarp: '#ff8a2a', more: (q, a) => scaffold(q, a.x0, -a.x0, 1.1, 8.8, []) });
    yield;
    // on this side there is a road on a bank, and it is the busiest place of all
    heap(S, -25.4, 20.6, 2.8, 1.8, { nu: 30 }); put(-6.4, 0, 19.4, PI + 0.05, () => truck(S, { cab: '#3fb4e0', load: 1 })); yield; K.rickshaw(S, sig, 3.6, 16.4, 0.06, { hood: 'hood', frame: '#12a07a', seat: '#e0264e' }); K.rickshaw(S, sig, 13.6, 16.8, PI, { hood: 'hood2', frame: '#e2402c', seat: '#ffb21e' }); K.cng(S, -15.6, 16.6, 0.04); bricks(S, 12.6, 20.8, 0, 2.2, 1.2, 1.0, { all: 1, loose: 6 }); yield;
    for (let i = 0; i < 40; i++) S.box(-42 + i * 1.6, 0, 18.2, 0.9, 0.42, 0.18, i % 2 ? '#fff3d2' : '#2f3550', { d: 0.3 }); const Q = [[-34, 7.4], [-16.4, 7.4], [1.6, 7.3], [19.8, 7.4]]; for (const p of Q) K.pole(p[0], 18.7, p[1]); for (let i = 0; i < 3; i++) for (const y of [0.35, 0.95]) for (const s of [-0.75, 0.45]) K.wire(S, [Q[i][0] + s, Q[i][1] - y + 0.2, 18.7], [Q[i + 1][0] + s, Q[i + 1][1] - y + 0.2, 18.7], R(0.45, 0.8), 0.014); K.flags([-16.4, 5.2, 18.5], [1.6, 5.2, 18.5], 1.0, 36); K.flags([1.6, 5.0, 18.5], [19.8, 5.0, 18.5], 1.0, 36);
    K.umbrella(S, 8.8, 19.4, 2.2, 1.3, '#ffb21e', '#1f8fb8', 0.05); for (let i = 0; i < 6; i++) K.basket(S, 8.1 + (i % 3) * 0.62, 0, 19.2 + ((i / 3) | 0) * 0.62, 0.28, pick(['#ffb52a', '#8fc43a', '#e8412c', '#f07a22'])); K.lampPost(S, -9.4, 18.9); K.lampPost(S, 11.4, 18.9);
    yield;
    // past the end of the road the river again
    put(29.6, 0, 19.6, 0.5, () => nouka(S, 1.5, ['#c96a3a', '#fff0cd', '#d8264e', '#1f8fb8'], true, 2.6));
    FL.seed(616); const md = { s: 0.27, w: 0.5, sway: 0.2, under: 'spray', count: 4, out: 0.6, loose: 1 }; for (const t of [[-29.5, 21.4, 3.6, 4.0, 'mango', 1300], [-1.9, 22.0, 3.8, 4.0, 'rain', 1600], [21.6, 21.8, 3.6, 3.8, 'mango', 1300]]) yield* FL.grow(near, leaf, { x: t[0], z: t[1], h: t[2], r: t[3], n: t[5], blobs: 7, w: 0.3, flat: 0.88, bark: '#6b4438', leaf: Object.assign({ kind: t[4], sy: 0.76 }, md) }); for (const t of [[-20, 38, 5.4, 5], [0, 39, 5.6, 5], [18, 38, 5.2, 5]]) yield* FL.grow(far, leaf, { x: t[0], z: t[1], h: t[2], r: t[3], n: 500, blobs: 5, w: 0.34, flat: 0.95, leaf: Object.assign({}, md, { kind: 'rain', sy: 0.8, s: 0.46 }) }); for (const p of [[-10.2, 30.6, 10.2, 0.9], [12.4, 31, 9.8, -0.8], [22.4, 29, 10.4, 0.9]]) FL.palm(far, leaf, { x: p[0], z: p[1], h: p[2], lean: p[3], len: 3.0, fat: 1.4 }); yield;
    for (let i = 0; i < 18; i++) { const x = -22 + i * 2.5 + R(-0.8, 0.8), z = 12.7 + R(0, 1.2); if (i % 4) FL.kash(leaf, x, z, 10, 0.7, 0.95); } for (let i = 0; i < 11; i++) K.bush(leaf, -20 + i * 3.8 + R(-1, 1), 17.9 + R(-0.2, 0.1), R(0.3, 0.5), ['leaf', 'mango', 'rain'][i % 3], ['pink', null, 'dry'][i % 3]);
    yield;
    // what stands right behind the near touchline goes out of the way a little sooner: a cord on pegs, bamboo and rope, bicycles, a few bushes
    const T0 = K.back.strip, L = K.back.stripLeaf, D = HL / 5; for (let i = 0; i <= 10; i++) { const x = -HL + i * D, y = 1.42 + R(0, 0.3); pole(T0, [x, 0, HW + 1.3], [x + R(-0.05, 0.05), y, HW + 1.3], 0.042); T0.tube([[x + D / 2, 0, HW + 0.86], [x + D / 2, 0.24, HW + 0.86]], 0.026, pick(POLE), 5, clean); if (i < 10) { for (const h of [0.5, 0.95, 1.36]) T0.tube([[x, h, HW + 1.33], [x + D / 2, h - 0.08, HW + 1.33], [x + D, h, HW + 1.33]], 0.013, '#fff0cd', 4, clean); if (i < 9) T0.tube([0, 1, 2, 3, 4, 5, 6].map(k => [x + D / 2 + D * k / 6, 0.225 - Math.sin(PI * k / 6) * 0.11, HW + 0.86]), 0.010, '#fff0cd', 4, clean); } }
    K.cycle(T0, -7.6, HW + 1.75, 0.05, '#1f6fd0'); K.cycle(T0, -6.2, HW + 1.8, 0.02, '#e2344e'); K.cycle(T0, 10.4, HW + 1.75, PI, '#12a07a'); for (let i = 0; i < 13; i++) { const x = -17.6 + i * 2.9 + R(-0.6, 0.6); if (i % 3 === 0) K.bush(L, x, HW + 2.0, R(0.30, 0.46), ['leaf', 'mango', 'rain'][i % 3], ['pink', 'dry', null][(i / 3 | 0) % 3]); else if (i % 3 === 1) FL.kash(L, x, HW + 2.2, 9, 0.6, 0.95); }
  }

  // ------------------------------------------------------------------ people
  // nobody sits on a bolt, or over the words
  const seatAt = x => { if (x > words - 0.3 && x < words + 2.5) x = words + 2.8; for (const j of joints) if (Math.abs(x - j) < 0.34) x = j + (x < j ? -0.36 : 0.36); return x; };
  // How far each walker goes before he turns round. Every one has a lane that nothing stands in
  const PATHS = [[[-3.6, 3.4]], [[-14.0, 1.0], [5.2, 12.4]]];
  // Beside the players the onlookers look like dolls at the size they have elsewhere, so here they are larger: kids, and grown-ups
  const KID = 1.08, GROWN = 1.26;
  function* people(add0, Q) {
    const old = { man: 1, uncle: 1, aunty: 1 }, sized = (k, l) => l.map(p => (p.s ? p : Object.assign({}, p, { s: (old[k] ? GROWN : KID) * (p.exact ? 1 : Q.R(0.95, 1.05)) }))), add = (k, pose, l, o) => add0(k, pose, sized(k, l), Object.assign({ q: 0.36 }, o)), walk = (k, l, o) => Q.walk(k, sized(k, l), o);
    const N = -PI / 2, SO = PI / 2, at = Q.at, L = x => ({ x: seatAt(x), y: 0.89, z: PIPE.z + 0.07, f: N }), w = z => ({ x: -HL - 0.10, y: 0.70, z, f: 0 }), e = z => ({ x: HL + 0.12, y: 0.70, z, f: PI }), H = (h, x, z, f, o) => at(x, z, f, Object.assign({ y: hill[h](x, z) - 0.02 }, o));
    const sit = (x, y, z, f, o) => at(x, z, f, Object.assign({ y }, o)), so = (x, z, f, o) => at(x, z, f, Object.assign({ hide: 'south' }, o)), fe = x => at(x, HW + 1.72, SO, { hide: 'strip' });
    // along the pipe in twos and threes, with room between them for the river
    add('boy', 'ledge', [L(-17.5), L(-13.6), L(-9.3), L(-3.3), L(-2.4), L(9.3), L(12.7), L(17.4), w(-6.3), e(-5.4), sit(-20.3, 2.345, -13.9, N - 0.2), sit(-15.3, 1.785, -13.6, N)]); yield;
    add('curls', 'elbows', [L(-15.8), L(-10.2), L(-4.2), L(7.5), L(11.0), L(15.8), w(5.6), e(4.4)]); yield;
    add('crop', 'knee', [L(-16.7), L(-11.0), L(3.4), L(8.5), L(11.9), w(-4.0), sit(-14.6, 1.335, -12.1, N), sit(12.7, 0.77, -12.15, N + 0.12)]); yield;
    add('braids', 'elbows', [L(-12.8), L(-8.5), L(15.0), w(7.8), e(-7.7), e(6.8)]); yield;
    // on the heaps, behind the pipe, behind the goals, on the steps, on the planks
    add('boy', 'stand', [H('big', -10.2, -14.4, N, { shirt: '#ffd21f' }), H('mouth', -27.2, -11.8, 0.2), H('west', -25.8, 5.4, 0), at(-20.9, -2.2, 0), at(20.6, 2.0, PI), at(17.2, -11.4, -0.8, { hard: 1.4 }), sit(-15.6, 9.17, -19.5, N + 0.3), so(-10.2, 15.0, SO), so(6.4, 14.8, SO)]); yield;
    add('scarf', 'stand', [at(-20.8, 1.2, 0.1), H('big', -11.4, -14.0, N), at(18.0, -11.5, -2.4, { hard: 1.4 }), so(-9.4, 15.2, SO), so(12.0, 15, SO)]); yield;
    add('man', 'fold', [at(-8.2, -10.9, N), at(14.0, -11.0, N), at(20.8, -0.4, PI), sit(-20.8, 5.95, -18.6, N, { shirt: '#ff8a2a' }), sit(-16.2, 2.97, -18.4, N + 0.4, { shirt: '#fff3da' }), sit(-18.2, 7.43, -18.4, N, { shirt: '#3f9be0' }), sit(25.6, 1.44, -44.8, N), sit(25.9, 1.08, -24.4, N), sit(-1.2, 0.30, -19.2, N, { shirt: '#fff3da' }), sit(2.2, 0.32, -22.6, N, { shirt: '#e2523a' }), sit(29.0, 0.36, -4.6, PI), sit(26.4, 0.50, 4.4, PI + 0.3), so(-13.6, 15.4, SO), so(16.4, 16, SO)]); yield;
    add('uncle', 'fold', [at(9.4, -11.5, 2.6, { hard: 1.4 }), at(16.4, -13.7, N, { shirt: '#fff3da', low: '#2f7fb0', hard: 1.6 }), at(20.9, 5.2, PI), sit(19.7, 0.40, -18.7, N), so(2.4, 15.6, SO)]); yield;
    add('man', 'bench', [sit(6.35, 0.48, -12.18, N, { shirt: '#fff3da', low: '#3a3a5c' }), sit(7.3, 0.48, -12.18, N, { shirt: '#3f9be0', low: '#8a5230' }), sit(9.4, 0.48, -12.8, N, { shirt: '#ffc23a', low: '#2f7f62' }), sit(3.0, 0.56, -14.2, SO, { shirt: '#5fc48a', low: '#3a3a5c' })]); yield;
    add('uncle', 'pour', [sit(7.0, 0.16, -13.82, N, { shirt: '#fdf8ea', low: '#3a7fc8', hard: 1.6, exact: 1, s: 1.18 }), at(5.05, -12.9, N, { shirt: '#ff9d1e', low: '#2f5f8a', hard: 1.6, exact: 1, s: 1.2 })], { stir: 1, keep: 1, q: 0.5 }); yield;
    add('aunty', 'stand', [at(0.6, -13.8, SO - 0.4, { y: 0.52 }), at(21.6, -5.4, PI), at(-21.0, 3.6, 0.1)]); yield;
    add('boy', 'fence', [fe(-15.0), fe(-8.6), fe(-3.4), fe(7.8), fe(13.6)]); yield; add('bob', 'fence', [fe(-14.2), fe(-2.6), fe(8.6)]); yield;
    // balconies and shop fronts of the houses that are lived in
    const rail = [], shop = []; Q.spots.forEach((q, i) => { const o = { y: q.y, hide: q.south ? 'south' : 0 }, c = -Math.sin(q.f), s = Math.cos(q.f), d = Q.R(-0.5, 0.5); if (q.k === 'balcony' && i % 4 !== 3) rail.push(at(q.x + c * d, q.z + s * d, q.f, o)); else if (q.k === 'shop') shop.push(at(q.x + c * d, q.z + s * d, q.f + PI + Q.R(-0.5, 0.5), Object.assign({ hard: 1.4 }, o))); });
    if (rail.length) add('aunty', 'rail', rail); if (shop.length) add('man', 'fold', shop); yield;
    // walking home along the river path, or pretending to
    const go = (x, z, f, shirt, low) => at(x, z, f, Object.assign({ exact: 1, hard: 2 }, shirt ? { shirt } : {}, { low })); walk('aunty', [go(-1, -11.75, 0, 0, '#ff9328')]); walk('aunty', [go(-12, 16.4, 0, 0, '#8a48c8'), go(9, 14.4, PI, 0, '#ee4f94')], { south: 1 }); yield;
    // three strings run up from the heap, the roof and the landing
    const hb = hill.big(-10.2, -14.4); Q.kites([{ x: -5.4, y: 11.5, z: -34, hand: [-10.1, hb + 1.6, -14.2], a: '#f0322c', b: '#ffd23e', p: 0 }, { x: -20.5, y: 15.5, z: -38, hand: [-15.5, 10.8, -19.3], a: '#1f8fe8', b: '#fff6e0', p: 2 }, { x: 12.6, y: 12.5, z: -42, hand: [-1.1, 1.7, -19.2], a: '#a04fd8', b: '#a8e84a', p: 1 }]);
    Q.perch([[-5.6, 5.15, -11.4], [5.0, 5.05, -11.4], [14.8, 5.35, -11.4], [-16.9, 5.55, -11.4], [-14.4, 1.88, -9.92], [16.2, 1.86, -9.92], [-6.2, 4.95, -14.2], [-14.0, 3.7, -17.4], [-12.3, 3.7, -17.4], [8.4, 3.52, -13.15], [HL + 0.6, 1.75, -5.0], [-HL - 0.6, 1.75, 4.6]]);
  }

  // ------------------------------------------------------------------ what moves
  const DRY = ['#e6d4b0', '#d9c49c', '#f1e6ce'].map(h => E.lin(h)), DAMP = ['#94785a', '#836a4c', '#a68b68'].map(h => E.lin(h)); const steps = [];
  // Sand in the air. The game's own dust is made for brown earth; here a foot or a ball throws up a low pale puff and a handful of grains. Everywhere else FX.dust stays what it was
  const FX = GG.fx, dust0 = FX.dust, MAXS = 360; let air = null;
  FX.dust = function (x, y, n, pow) {
    if (GG.fields.cur !== FIELD) return dust0.call(FX, x, y, n, pow); const wet = T.wet > 0.35, c = wet ? DAMP : DRY, r = U.rand;
    if (!wet) for (let i = 0; i < n; i++) { const a = r(0, TAU), v = r(0.3, 1.4) * pow; FX.add('sand', x + r(-0.12, 0.12), y + r(-0.12, 0.12), 0.05, Math.cos(a) * v, Math.sin(a) * v * 0.6, r(0.25, 0.85) * pow, r(0.40, 0.80), r(0.09, 0.20), U.pick(c), -0.25); }
    for (let i = 0; i < n * (wet ? 3 : 4); i++) { const a = r(0, TAU), v = r(0.3, 1.9) * pow; FX.add('grain', x + r(-0.06, 0.06), y + r(-0.06, 0.06), 0.04, Math.cos(a) * v, Math.sin(a) * v, r(0.9, 3.0) * pow, r(0.25, 0.60), r(0.010, 0.024), U.pick(c), 9.8); }
  };
  function sandAir() {
    const Z = G.THREE, g = new Z.InstancedBufferGeometry(), a = { iP: new Float32Array(MAXS * 4), iC: new Float32Array(MAXS * 4), iR: new Float32Array(MAXS) }; g.setAttribute('position', new Z.Float32BufferAttribute([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0], 3)); g.setIndex([0, 1, 2, 0, 2, 3]); for (const k in a) g.setAttribute(k, new Z.InstancedBufferAttribute(a[k], k === 'iR' ? 1 : 4).setUsage(Z.DynamicDrawUsage));
    const m = new Z.Mesh(g, new Z.ShaderMaterial({
      uniforms: GG.toon.uniforms(), side: Z.DoubleSide, vertexShader: 'attribute vec4 iP, iC; attribute float iR; varying vec2 q; varying vec4 vC; varying float vr; void main(){ q = position.xy; vC = iC; vr = iR; vec4 v = viewMatrix * vec4(iP.xyz, 1.0); v.xy += q * iP.w * (iR < 0.0 ? vec2(1.0) : vec2(1.25, 0.85)); gl_Position = projectionMatrix * v; }',
      fragmentShader: GG.toon.PARS + `
        varying vec2 q; varying vec4 vC; varying float vr;
        void main(){ float r = length(q); vec3 L = vC.rgb * uLit * mix(0.62, 1.0, uSunK), S = mix(shadeOf(vC.rgb), L, 0.58), c = L; if (vr < 0.0) { if (r > 1.0) discard; c = mix(S, L, step(-0.2, q.y - q.x)); }
          else { float n = texture2D(uNoise, q * 0.15 + vr).r - 0.5, k = texture2D(uNoise, q * 0.40 + vr * 1.7).g - 0.5, d = r + n * 0.95 + k * 0.30; if (d > mix(0.05, 0.74, vC.a)) discard; c = mix(S, L, step(0.0, dot(q, vec2(-0.45, 0.80)) + n * 0.8 + 0.24)); }
          gl_FragColor = vec4(c, 1.0); }` })); m.frustumCulled = false; m.castShadow = m.receiveShadow = false; K.root.add(m); air = { m, g, a };
  }
  function blow(dt) {
    const k = Math.exp(-2.6 * dt), a = air.a; let n = 0; for (const p of FX.parts) {
      const s = p.type === 'sand'; if (!s && p.type !== 'grain' || n >= MAXS) continue; if (s) { p.vx = p.vx * k + W.wx * 0.8 * dt; p.vy = p.vy * k + W.wy * 0.8 * dt; p.vz *= k; } const t = p.life / p.max, z = s ? p.size * (0.7 + 1.15 * (1 - t)) : p.size, i = n * 4;
      a.iP[i] = p.x; a.iP[i + 1] = p.z + (s ? z * 0.35 : 0.01); a.iP[i + 2] = -p.y - (s ? 0.16 : 0); a.iP[i + 3] = z;                    // a puff stays behind the ball that raised it
      a.iC[i] = p.col[0]; a.iC[i + 1] = p.col[1]; a.iC[i + 2] = p.col[2]; a.iC[i + 3] = Math.min(1, t * 1.5); a.iR[n++] = s ? Math.abs(p.rot) % 6.28 : -1;
    }
    air.g.instanceCount = n; air.m.visible = n > 0; if (n) for (const q in a) air.g.attributes[q].needsUpdate = true;
  }
  // every bare foot leaves its mark, for the rest of the match: one a stride, the longer the faster he runs. steps: how much of the stride each has behind him
  function prints(dt) {
    const ps = GG.match.players || []; for (let i = 0; i < ps.length; i++) {
      const p = ps[i], v = p.vx == null ? 0 : U.len(p.vx, p.vy), q = steps[i] || (steps[i] = { d: 0, n: i }); if (v < 0.6 || v > 14 || p.lift || p.state !== 'run') continue;
      q.d += v * dt; if (q.d < 0.42 + v * 0.13) continue; q.d = 0; const s = q.n++ & 1 ? 1 : -1, a = Math.atan2(p.vy, p.vx); T.addPrint(p.x - Math.sin(a) * 0.10 * s, p.y + Math.cos(a) * 0.10 * s, a + s * 0.10, s, U.clamp(0.62 + v * 0.05, 0, 0.95));
    }
  }
  function sail(t, dt) {
    for (const q of floats) {
      const m = q.m, o = t * 0.8 + q.p; m.rotation.z = Math.sin(o) * 0.018; m.position.y = Math.sin(o * 0.7) * 0.03;
      if (q.sail) { if (q.dir == null) { q.dir = 1; q.x0 = q.x; q.f = 0; } q.x0 += Math.cos(q.f) * q.sail * dt; if (q.x0 > 50) q.dir = -1; else if (q.x0 < -44) q.dir = 1; q.f = U.approach(q.f, q.dir > 0 ? 0 : PI, dt * 0.22); m.position.x = q.x0; m.position.z = q.z - Math.sin(q.f) * 6; m.rotation.y = q.f; } else { const d = Math.sin(t * q.w + q.p) * q.a; if (q.side) m.position.z = q.z + d; else m.position.x = q.x + d; }
    }
  }
  function strollers(dt) { const c = FIELD.crowd; c.walk.forEach((t, k) => { const a = t.I.iP; for (let i = 0; i < t.N; i++) { const q = PATHS[k][i], x = a[i * 4]; if (!q) { a[i * 4] = a[i * 4 - 4] - 0.12; a[i * 4 + 3] = a[i * 4 - 1]; continue; } if (q.f == null) q.f = q.to = a[i * 4 + 3]; if (x > q[1]) q.to = PI; else if (x < q[0]) q.to = 0; q.f = U.approach(q.f, q.to, dt * 3.4); a[i * 4 + 3] = q.f; } t.g.attributes.iP.needsUpdate = true; }); }

  // ------------------------------------------------------------------ the field
  const FIELD = GG.fields.reg({
    id: 'balu', bn: 'বালুর মাঠ', en: 'The sand field',
    terrain: {
      seed: 4711, spots: [[-10.5, 4.2, 1.5, 0.8], [9.4, -5.4, 1.6, 0.8]],
      dirt: (x, y) => { const g = (HL - Math.abs(x) - 2.0) / 2.6, m = U.fbm2(x * 0.16 + 4, y * 0.16); return U.clamp01(m * 0.62 - 0.08 + Math.exp(-(x * x + y * y) / 20) * 0.46 + Math.exp(-g * g - y * y / 15) * 0.62 + U.clamp01(1 - (HW - Math.abs(y)) / 2.4) * 0.30); },   // loosest where the feet are: the centre, the goals, the lines
      feel: (S, wet) => { S.mud = 0; S.slick = 0.36 * U.smooth(wet / 0.6); S.dirt = 0.58; },
      dust: ['#e6d4b0', '#d9c49c', '#f1e6ce'], clod: ['#94785a', '#836a4c', '#a68b68']
    },
    ground: {
      chalk: '#fffaf0', deep: '#8a7052', tread: 0.74, edge: 0.26, seed: 91, thick: 46, blades: 8, area: [-HL - 7, -HW - 6, HL + 5, HW + 3.4],
      tones: ['#8a8a3a', '#b4a94a', '#d8c65c', '#f3e79a', '#3a4526', '#56602f', '#7d7f3e'],
      // tufts of thin dry grass: along the foot of the pipe, in the corners, in drifts on the ground nobody walks on
      tuft: (x, z, r, rng) => {
        const ix = HL - Math.abs(x), iz = HW - Math.abs(z), n = U.fbm2(x * 0.42 + 11, z * 0.42 + 5);
        if (ix > 0 && iz > 0) { if (Math.abs(z) < 4.2 && ix < 3) return 0; const e = Math.min(ix, iz * (z > 0 ? 1.6 : 1)); return e < 0.75 && n > 0.50 && rng() < (1 - e / 0.8) * 0.55 ? r(0.5, 1.05) : 0; }
        if (Math.abs(z) < 4.6 && Math.abs(x) < HL + 5) return 0; if (z < -HW && z > PIPE.z - 0.5 && Math.abs(x) < HL + 1.5) return z < PIPE.z - 0.36 && rng() < 0.45 ? r(0.7, 1.4) : 0;
        if (shore(x, z) < 0.6 || (z < -11.0 && z > -12.4 && x < 20)) return 0; return n > (z > HW ? 0.44 : 0.52) && rng() < 0.62 ? r(0.7, 1.7) : 0;
      },
      flower: (x, z) => (Math.abs(x) > HL || Math.abs(z) > HW ? 0.02 : 0),
      glsl: `
        const vec3 S0 = ${v3('#cbb690')}, S1 = ${v3('#d6c29e')}, S2 = ${v3('#e0cfae')}, S3 = ${v3('#ebdfc6')}, W0 = ${v3('#a37d50')}, W1 = ${v3('#ba9465')}, W2 = ${v3('#cda97a')}, DA = ${v3('#a58c67')};
        vec3 gSand = vec3(0.0); float gScuff = 0.0;                                                                  // the sand itself, and how much of it has been kicked over the lines
        vec4 four(vec2 p){ vec4 q = fract(p.xyxy * vec4(0.1031, 0.1030, 0.0973, 0.1099)); q += dot(q, q.wzxy + 33.33); return fract((q.xxyz + q.yzzw) * q.zywx); }
        // how far it is to the river, below zero in it. The same sum as shore() in the scenery
        float shore(vec2 p, vec4 a, vec4 b){
          float e = clamp((-1.0 - p.x) / 14.0, 0.0, 1.0), x = 23.8 - p.x, z = p.y + 15.8 + 20.0 * e * e * (3.0 - 2.0 * e), h = max(8.0 - abs(x - z), 0.0) / 8.0; vec2 q = abs(p - vec2(0.0, 8.0)) - vec2(68.0, 62.0);
          return max(min(x, z) - h * h * 2.0, length(max(q, 0.0)) + min(max(q.x, q.y), 0.0) - 8.0) + (a.r - 0.5) * 1.3 + (b.g - 0.5) * 0.3;
        }
        // An old footprint, at most one to a square of p. x: the wall that lies in its own shade, y: the one that looks at the sun. k: how many squares have one
        vec2 foot(vec2 p, vec2 s, float k){
          vec2 c = floor(p), o = p - c - 0.5; vec4 h = four(c); if (h.x > k) return vec2(0.0); o -= (h.yz - 0.5) * 0.46; float a = (h.w - 0.5) * 2.6; vec2 d = vec2(cos(a), sin(a)), q = vec2(dot(o, d), dot(o, vec2(-d.y, d.x)));
          float e = min(length((q - vec2(0.085, 0.0)) * vec2(0.86, 1.30)) - 0.105, length((q + vec2(0.105, 0.0)) * vec2(0.95, 1.35)) - 0.080), t = dot(o, s) * 7.0; return vec2(smoothstep(0.035, -0.045, e) * smoothstep(-0.8, 0.5, t), smoothstep(0.065, 0.0, abs(e - 0.012)) * smoothstep(0.0, -0.9, t));
        }
        // a heel dragged through it: a long shallow groove, bent a little
        vec2 drag(vec2 p, vec2 s, float k){
          vec2 c = floor(p), o = p - c - 0.5; vec4 h = four(c + 71.0); if (h.x > k) return vec2(0.0); o -= (h.yz - 0.5) * 0.36; float a = (h.w - 0.5) * 2.2; vec2 d = vec2(cos(a), sin(a)), u = vec2(-d.y, d.x), q = vec2(dot(o, d), dot(o, u)); q.y += q.x * q.x * (h.y - 0.5) * 2.8;
          float w = 0.034 * smoothstep(0.31, 0.10, abs(q.x + 0.02)), e = abs(q.y) - w, t = q.y * sign(dot(u, s) + 0.001) / 0.034; return vec2(smoothstep(0.014, -0.012, e) * smoothstep(-0.7, 0.5, t), smoothstep(0.030, 0.004, abs(e)) * smoothstep(0.2, -0.8, t)) * step(0.004, w);
        }
        void soil(vec2 P, float D, float lot, float l, float soak, vec4 nA, vec4 nB, vec4 nC, vec4 sp, vec4 b1, vec4 b2, out vec3 col, out vec3 raw, out float hard){
          // River sand, washed and pale: three quiet tones in broad strokes. px: how much ground one row of the picture covers here; what is finer than that is left out
          float px = D * D * 0.00086 / max(cameraPosition.y, 0.8) * (1.0 + 0.8 * uLite), ev = nA.r * 0.46 + b1.r * 0.34 + nB.g * 0.20, trod = mix(0.30, smoothstep(0.34, 0.80, sp.r + (nB.r - 0.5) * 0.36), lot); vec2 s = normalize(uSun.xz);
          vec3 e = mix(S0, S1, smoothstep(0.30, 0.46, ev)); e = mix(e, S2, smoothstep(0.52, 0.60, ev) * 0.85); e = mix(e, S3, smoothstep(0.66, 0.73, ev + (b2.g - 0.5) * 0.10) * 0.7);
          vec3 w = mix(W0, W1, smoothstep(0.34, 0.48, ev)); w = mix(w, W2, smoothstep(0.56, 0.66, ev) * 0.8);
          // low places stay damp for days, with a soft edge
          float damp = max(smoothstep(0.25, 0.95, sp.g) * lot, smoothstep(0.62, 0.84, nA.g + (nB.r - 0.5) * 0.14) * 0.8); e = mix(e, DA, damp * 0.52 * (0.8 + 0.4 * b2.g)); e = mix(e, w, clamp(soak * 1.15, 0.0, 1.0));
          e *= 1.0 + (b2.g - 0.5) * 0.050 + (b1.b - 0.5) * 0.045;                                                    // the hairs of the brush
          // The wind's own work, in patches where nobody has run lately: long low ripples, lit on one side
          float lie = smoothstep(0.52, 0.62, texture2D(uNoise, P * 0.027 + 0.37).g + (nB.g - 0.5) * 0.12 - (trod - 0.3) * 0.14) * (1.0 - trod * 0.6) * (1.0 - 0.75 * soak) * smoothstep(0.17, 0.05, px), ph = (P.x * 0.21 + P.y) * 13.0 + (nA.g - 0.5) * 20.0 + (nB.r - 0.5) * 2.4, r0 = sin(ph), r1 = sin(ph + 1.15), br = (0.5 + 0.5 * smoothstep(0.36, 0.58, b2.g * 0.6 + nC.r * 0.4)) * (1.0 - 0.45 * smoothstep(0.012, 0.055, px));
          e *= 1.0 + lie * br * (0.115 * smoothstep(0.25, 0.95, r0) - 0.165 * smoothstep(0.20, 0.95, -r1));
          // where they play it is all footprints, and heels dragged by somebody who had to stop
          float near = smoothstep(0.15, 0.04, px); vec2 mk = vec2(0.0); if (near > 0.0) { mk = foot(P * 1.72, s, trod * 0.62) + foot(mat2(0.80, 0.60, -0.60, 0.80) * P * 1.86 + 7.3, s, trod * 0.55 - 0.04); mk = max(mk, drag(mat2(0.96, 0.28, -0.28, 0.96) * P * 0.62 + 3.1, s, trod * 0.72 - 0.10) * lot); mk = clamp(mk, 0.0, 1.0) * near; }
          { vec2 k = 1.0 / vec2(${(T.EX * 2).toFixed(2)}, -${(T.EY * 2).toFixed(2)}); float a = texture2D(uStamp, P * k + 0.5).r, b = texture2D(uStamp, (P + s * 0.045) * k + 0.5).r; mk = min(mk + vec2(max(a - b, 0.0) * 1.3 + a * 0.35, max(b - a, 0.0) * 1.3) * near * lot, 1.0); }   // today's feet
          e *= 1.0 - mk.x * 0.27; e *= 1.0 + mk.y * 0.14; gScuff = clamp((mk.x + mk.y) * 0.75 + trod * smoothstep(0.60, 0.72, nC.r * 0.5 + b2.g * 0.5) * 0.8, 0.0, 1.0) * lot;
          if (lot < 0.5) { float y = P.y + 11.7 + sin(P.x * 0.16) * 0.2, t = abs(abs(y) - 0.62); if (P.x > 20.0) t = 9.0; e *= 1.0 - 0.15 * smoothstep(0.17, 0.09, t + (nC.r - 0.5) * 0.10) * (0.7 + 0.3 * sin(P.x * 26.0) * near); }   // two wheels have been along the path behind the pipe
          // shells, and small stones the pump brought up
          if (near > 0.0) { vec2 q = P * 3.3, c = floor(q); vec4 h = four(c + 5.5); float r = mix(0.022, 0.055, h.w * h.w), d = length((q - c - 0.5 - (h.yz - 0.5) * 0.8) * vec2(1.0, 1.0 + h.y)); e = mix(e, h.z > 0.42 ? ${v3('#fbf3e0')} : ${v3('#8a7358')}, smoothstep(r + 0.02, r - 0.01, d) * step(0.86, h.x) * near * 0.8); }
          raw = e; hard = 0.55; col = painted(e, l); gSand = col;
          // grass has crept in at the edges; past the last plots the old green country goes on
          float out0 = max(boxd(P, L), 0.0), old = smoothstep(44.0, 54.0, max(-P.x, P.y + 4.0)) + step(61.5, max(P.x - 14.0, -P.y)), v = lush(P) + nB.r * 0.22 + min(out0 * 0.006, 0.10) - 0.02 - 0.30 * (1.0 - smoothstep(0.7, 3.0, out0 + (nB.r - 0.5) * 2.6)); v = max(smoothstep(0.62, 0.68, v) * step(0.3, out0), old) * step(lot, 0.5);
          if (v > 0.0) { float m = lush(P * 1.7) + (b1.r - 0.5) * 0.3; vec3 a = mix(GL0, GL1, smoothstep(0.38, 0.52, m)), b = mix(GS0, GS1, smoothstep(0.40, 0.55, m)); a = mix(a, GL2, smoothstep(0.60, 0.68, m) * 0.8); a = mix(a, ${v3('#7fae3f')}, old * 0.65); col = mix(col, mix(b * uShT, a * uLit, l), v * 0.92); hard *= 1.0 - v; }
        }
        // the light of a lamp at L on flat water: a narrow path between the place where it mirrors and the eye
        float streak(vec3 L){ vec2 a = L.xz - cameraPosition.xz, p = vWp.xz - cameraPosition.xz; float d = length(a), h = max(cameraPosition.y, 0.3), m = d * h / (h + L.y); a /= d; float s = dot(p, a), c = abs(dot(p, vec2(-a.y, a.x))); return smoothstep(0.12 + 0.028 * m, 0.0, c) * smoothstep(m * 0.45, m * 0.95, s) * smoothstep(m * 1.5, m, s); }
        // the river: teal, in long strokes that lie across the view wherever one stands, sky on the far reaches, the sun in splinters
        vec3 river(vec3 col, vec3 e, float d, float l, float D, vec4 nB, vec4 nC){
          vec2 P = vWp.xz; float t = uTime, wd = 0.35 + uWind.z;
          col = mix(col, painted(e * vec3(0.78, 0.72, 0.68), l), smoothstep(2.4, 0.6, d + (nB.r - 0.5) * 1.6) * 0.85); col = mix(col, painted(e * vec3(0.44, 0.38, 0.37), l), smoothstep(0.34, 0.05, d)); float w = smoothstep(0.02, -0.03, d); if (w <= 0.0) return col;
          vec2 c = P - vec2(0.0, 9.0); float r = length(c), a = atan(c.x, -c.y); vec2 q = vec2(a * 6.0, log(r) * 7.0); float n1 = texture2D(uNoise, q * vec2(0.26, 0.60) + vec2(t * 0.004, -t * 0.006)).r, n2 = texture2D(uNoise, q * vec2(1.05, 2.60) + vec2(-t * 0.010, t * 0.022)).g, v = n1 + (n2 - 0.5) * 0.30;
          vec3 V = (vWp - cameraPosition) / D; float nv = clamp(-V.y, 0.0, 1.0), fr = 0.10 + 0.75 * pow(1.0 - nv, 6.0), far0 = 70.0 - max(abs(P.x) - 6.0, abs(P.y - 8.0));
          vec3 body = mix(${v3('#3fa89c')}, ${v3('#15737c')}, smoothstep(-1.0, -14.0, d)) * mix(uShT, uLit, 0.35 + 0.55 * l), sky = mix(uSky * 1.08, vec3(0.80, 0.92, 0.94) * uLit, 0.22), o = mix(body, sky, fr * 0.34);
          o = mix(o, body * 0.70, smoothstep(0.44, 0.385, v) * 0.75); o = mix(o, sky * 1.10, smoothstep(0.575, 0.615, v) * (0.35 + 0.5 * fr)); o = mix(o, sky * 1.35 + 0.05, smoothstep(0.665, 0.69, v + (nC.r - 0.5) * 0.05 * wd) * 0.7);
          o = mix(o, mix(${v3('#1d5a4a')}, ${v3('#4f9a56')}, 0.35) * mix(uShT, uLit, 0.5), smoothstep(17.0, 2.0, far0 + (n1 - 0.5) * 16.0) * 0.62);                                        // the far bank upside down
          o = mix(o, body * 0.66, smoothstep(-1.4, -0.10, d) * 0.5); o += uSunCol * 0.16 * uSunK * smoothstep(0.685, 0.72, n2 + (n1 - 0.5) * 0.3) * l;
          o = mix(o, uSky * 1.35 + 0.12, rings(P * 1.2, t) * 0.7); o = mix(o, sky * 1.25 + 0.12, smoothstep(0.07, 0.02, abs(d + 0.09 + 0.05 * sin(t * 1.3 + P.x + P.y))) * 0.75);
          // after dark every bulb and lantern draws a long broken streak toward the eye
          if (uNight > 0.02) o += (${BULBS.slice(0, 4).map(b => glow(b, 1)).concat(BOATS.map(b => glow(b, 0.8))).join(' + ')}) * vec3(1.0, 0.62, 0.24) * uNight * (0.7 + 1.6 * smoothstep(0.42, 0.62, n2));
          return mix(col, o, w);
        }`,
      over: `
        if (rim > 0.0) {                                                                                             // a hollow: sand that gets darker and firmer toward the water, then a hand of clear water over it that shows the sky and whoever stands there
          float n0 = (nC.r - 0.5) * 0.06 + (b2.g - 0.5) * 0.06, k = smoothstep(-0.25, -0.17, w + n0) * 0.45 + smoothstep(-0.10, -0.05, w + n0) * 0.55, d = smoothstep(0.05, 0.60, w + n0), in0 = smoothstep(0.0, 0.03, w + n0 * 0.4); vec2 sl = (texture2D(uNoise, P * vec2(0.22, 0.95) + uWind.xy * uTime * 0.035).rg - 0.5) * vec2(0.006, 0.030) * in0;
          vec3 V = (cameraPosition - vWp) / D, s0 = mix(gSand, painted(solid * vec3(0.72, 0.62, 0.50), l), k * 0.92); s0 = mix(s0, painted(${v3('#fffaf0')} * 0.9, l), chalk(P, nB, nC) * (1.0 - 0.6 * k) * 0.8);
          vec3 b0 = painted(mix(solid * vec3(0.66, 0.66, 0.56), ${v3('#5f9c98')}, d * 0.62), l); b0 = mix(b0, painted(vec3(0.95), l), chalk(P, nB, nC) * 0.30); float fr = pow(1.0 - clamp(V.y, 0.0, 1.0), 2.2), gl = texture2D(uNoise, P * vec2(0.10, 0.75) + vec2(uTime * 0.012, 0.3)).r; vec4 mp = uMirrorM * vec4(vWp, 1.0); vec2 mu = mp.xy / mp.w + sl; vec3 r0 = uSky, r1 = uSky; if (uMirrorOn > 0.5) { r0 = min(textureLod(uMirror, mu, 0.6).rgb, vec3(3.0)); r1 = min(textureLod(uMirror, mu, 3.2).rgb, vec3(2.0)); }
          col = mix(s0, r1, k * (0.06 + 0.30 * fr)); vec3 q = mix(b0, r0 * vec3(0.92, 0.95, 0.94), clamp(0.16 + 0.80 * fr, 0.0, 0.88)); q = mix(q, uSky * 1.15 + 0.10, smoothstep(0.62, 0.65, gl) * 0.22); col = mix(col, q, in0);
          col += lamp(mix(col, solid, 0.5), vWp) * (1.0 - in0 * 0.6);
        }
        { float sc = gScuff * (1.0 - rim); if (sc > 0.02) col = mix(col, gSand, sc * chalk(P, nB, nC)); }                                                                     // sand kicked over the lines
        { float rd = abs(P.y - 16.2 + (nA.r - 0.5) * 0.6) - 1.75; if (rd < 0.6 && P.x < 21.0) { vec3 q = painted(mix(${v3('#a8866a')}, ${v3('#bd9a7a')}, smoothstep(0.45, 0.55, b1.r)) * mix(1.0, 0.62, soak), l); col = mix(col, q, smoothstep(0.15, -0.10, rd + (nB.r - 0.5) * 0.5)); }      // the road in front
          float d = shore(P, nA, nB); if (d < 3.2) col = river(col, solid, d, l, D, nB, nC);
          // dry and windy: a veil of sand running low over the ground
          float dry0 = (1.0 - soak) * smoothstep(0.26, 0.62, uWind.z) * step(0.5, d); if (dry0 > 0.01) { vec2 u = normalize(uWind.xy + 1e-4), a = vec2(dot(P, u), dot(P, vec2(-u.y, u.x))); float z = texture2D(uNoise, vec2(a.x * 0.026 - uTime * 0.21, a.y * 0.17)).r * 0.62 + texture2D(uNoise, vec2(a.x * 0.07 - uTime * 0.40, a.y * 0.52 + 0.3)).g * 0.38; col = mix(col, painted(${v3('#efd6a6')}, max(l, 0.35)), smoothstep(0.53, 0.66, z) * dry0 * 0.52); } }`
    },
    // the walls behind the goals, for a camera that gets behind them. The long sides have nothing it would have to look over
    boards: { x: HL, z: 99, h: 0.62 },
    shade: 0, seed: 7207, leafSeed: 5150, art: paintings, span: 999,
    // cut up by place, in few large pieces: every piece is a draw call of its own
    cell: (x, z) => (z > HW + 0.4 && x > -HL - 1 && x < HL + 1 || z > 13 ? x < -2 ? 0 : 1 : z < -38 ? 2 : z > -13.2 && Math.abs(x) > HL + 0.8 ? (x < 0 ? 3 : 4) : z > -17.6 || x < -8 ? (x < -8 ? 5 : 6) : 7),
    build: [function* (k) { take(k); joints.length = floats.length = 0; k.horizon(); yield; edges(); yield; sandAir(); }, k => { take(k); firstRow(); }, k => { take(k); secondRow(); }, k => { take(k); river(); }, function* (k) { take(k); west(); yield; east(); }, k => { take(k); return greens(); }, function* (k) { take(k); yield* k.inFront(q => { take(q); return south(); }); take(k); }],
    people, loose: ['#fffdf4', '#f6efdc', '#fffdf4', '#d9c27a', '#c9a24e', '#f3e6c2'],
    drop() { near = far = sig = sigFar = art = leaf = leafFar = netS = null; },
    enter() { steps.length = 0; },
    update(dt) { prints(dt); blow(dt); sail(GG.render.t, dt); strollers(dt); },
    // a small picture of the place for the choice card: the half-built house, a sail on the river, kids on the pipe, a ball on the sand
    card(g, w, h) {
      const INK = INKY, box = (x, y, a, b, c, l) => { g.beginPath(); g.rect(x, y, a, b); done(c, l); }, done = (c, l) => { if (c) { g.fillStyle = c; g.fill(); } if (l) { g.strokeStyle = INK; g.lineWidth = l; g.stroke(); } }, poly = (p, c, l) => { g.beginPath(); p.forEach((q, i) => (i ? g.lineTo(q[0], q[1]) : g.moveTo(q[0], q[1]))); g.closePath(); done(c, l); }, disc = (x, y, r, c, l) => { g.beginPath(); g.arc(x, y, r, 0, TAU); done(c, l); }, line = (p, c, l) => { g.beginPath(); p.forEach((q, i) => (i ? g.lineTo(q[0], q[1]) : g.moveTo(q[0], q[1]))); g.strokeStyle = c; g.lineWidth = l; g.stroke(); };
      g.save(); g.scale(w / 300, h / 170); g.lineJoin = g.lineCap = 'round';
      const sky = g.createLinearGradient(0, 0, 0, 72); sky.addColorStop(0, '#2b8bdc'); sky.addColorStop(1, '#a9dcee'); box(0, 0, 300, 76, sky); for (const q of [[150, 34, 15], [172, 24, 20], [196, 32, 16], [214, 40, 10]]) disc(q[0], q[1], q[2], '#fff3da'); for (const q of [[158, 42, 11], [182, 42, 13], [204, 43, 9]]) disc(q[0], q[1], q[2], '#fbe3bd');
      for (const q of [[108, 46, 9], [120, 40, 8], [228, 44, 9], [240, 36, 11], [254, 47, 9], [270, 41, 10]]) box(q[0], q[1], q[2], 72 - q[1], '#8fc4de'); for (let i = 0; i < 17; i++) disc(88 + i * 13.4, 70, 6 + (i * 7 % 4), '#5fa98a'); box(0, 71, 300, 30, '#23908f'); box(0, 100, 300, 20, '#cdb388'); for (const q of [[96, 77, 30], [150, 82, 22], [236, 78, 34], [262, 88, 26], [180, 90, 30], [112, 90, 26]]) line([[q[0], q[1]], [q[0] + q[2], q[1]]], '#bfeae4', 1.6);
      // the nouka
      poly([[205, 26], [240, 31], [235, 72], [202, 72]], '#d9713f', 2); poly([[219, 40], [229, 41], [228, 51], [218, 50]], '#2f8fb4', 1.2); poly([[207, 55], [215, 56], [214, 64], [206, 64]], '#fff0cd', 1.2); line([[221, 20], [220, 80]], '#6a3a24', 2.4); g.beginPath(); g.moveTo(184, 71); g.quadraticCurveTo(220, 84, 258, 70); g.quadraticCurveTo(246, 88, 220, 88); g.quadraticCurveTo(194, 88, 184, 71); done('#8a4526', 2);
      // the house that has been nearly finished for two years
      for (let i = 0; i < 4; i++) for (const d of [0, 4]) line([[14 + i * 22 + d, 24], [13 + i * 22 + d * 1.6, 13 - (i * 5 % 4)]], '#a04a2c', 1.4); box(12, 27, 72, 74, '#6e4a4c'); box(16, 34, 20, 26, '#c9572f'); box(60, 34, 20, 26, '#d8683a'); box(16, 68, 20, 34, '#d8683a'); box(38, 68, 20, 34, '#c9572f'); box(60, 68, 20, 34, '#5fb0c4'); for (const x of [10, 33, 55, 78]) box(x, 26, 6, 76, '#cbb79c', 1.6); for (const y of [24, 60]) box(7, y, 80, 7, '#ddcbb0', 1.8); for (const x of [3, 45, 91]) line([[x, 10], [x + 1, 102]], '#e2b45a', 2.6); for (const y of [47, 84]) line([[-2, y], [97, y - 1]], '#e2b45a', 2.2);
      g.beginPath(); g.moveTo(92, 100); g.quadraticCurveTo(116, 66, 128, 66); g.quadraticCurveTo(142, 68, 170, 100); done('#e2c797', 2); poly([[128, 66], [134, 69], [166, 100], [134, 100]], '#c9a873');
      // kash, the pipe, and who sits on it
      for (const q of [[270, 100, 262, 60], [277, 100, 276, 52], [285, 100, 289, 58], [294, 100, 301, 64], [98, 100, 94, 74], [103, 100, 106, 70]]) { line([[q[0], q[1]], [(q[0] + q[2]) / 2 - 1, (q[1] + q[3]) / 2], [q[2], q[3]]], '#8fa83c', 1.8); line([[q[2] + (q[0] - q[2]) * 0.3, q[3] + 12], [q[2] - (q[0] - q[2]) * 0.12, q[3] - 5]], '#fffdf4', 5.5); }
      box(-4, 97, 308, 17, '#b2562c', 2.4); box(-4, 99.5, 308, 3, '#dc8b4c'); box(-4, 109, 308, 3.6, '#8a3d22'); box(150, 98.4, 34, 14.4, '#c9733a'); for (const x of [30, 104, 200, 262]) box(x, 94, 6, 23, '#8a3d22', 2);
      [[48, '#ffd21f', '#2f3550'], [66, '#e2344e', '#2b6fb8'], [124, '#fdf8ea', '#2b3f9e'], [142, '#1fae7a', '#7a3fc0'], [222, '#ff8a2a', '#2f3550'], [240, '#4aa0e0', '#fff0cd']].forEach((q, i) => { const x = q[0], u = i % 3 === 1; if (u) for (const s of [-1, 1]) line([[x + s * 4, 86], [x + s * 8, 75]], '#a3683f', 3); for (const s of [-1, 1]) line([[x + s * 2.6, 97], [x + s * 3, 106]], '#a3683f', 3); box(x - 5.5, 83, 11, 12, q[1], 1.6); box(x - 5.5, 93.5, 11, 5, q[2], 1.4); disc(x, 77, 5.6, '#b97a4c', 1.6); g.beginPath(); g.arc(x, 76, 5.9, PI, TAU); g.closePath(); done(INK); });
      // sand, chalk and the ball
      box(0, 117, 300, 60, '#e8d5b0'); box(0, 117, 300, 3, '#cdb388'); for (let i = 0; i < 15; i++) { const x = (i * 71) % 290, y = 126 + (i * 17) % 40, l = 18 + (i * 13) % 26; g.beginPath(); g.moveTo(x, y); g.quadraticCurveTo(x + l / 2, y - 3, x + l, y + 1); g.strokeStyle = i % 3 ? '#d6be92' : '#f6e9cc'; g.lineWidth = 2; g.stroke(); } g.beginPath(); g.ellipse(80, 178, 120, 40, 0, PI * 1.08, TAU * 0.985); g.strokeStyle = '#fffaf0'; g.lineWidth = 4; g.stroke();
      g.beginPath(); g.ellipse(181, 157, 20, 4.5, 0, 0, TAU); done('#a88f74'); disc(164, 144, 14, '#fffdf6', 2.4); g.save(); g.beginPath(); g.arc(164, 144, 13, 0, TAU); g.clip(); for (let i = 0; i < 5; i++) { const a = i / 5 * TAU - PI / 2; line([[164 + Math.cos(a) * 5, 144 + Math.sin(a) * 5], [164 + Math.cos(a) * 11, 144 + Math.sin(a) * 11]], INK, 1.6); disc(164 + Math.cos(a) * 14, 144 + Math.sin(a) * 14, 4.6, INK); } poly([0, 1, 2, 3, 4].map(i => [164 + Math.cos(i / 5 * TAU - PI / 2) * 5.6, 144 + Math.sin(i / 5 * TAU - PI / 2) * 5.6]), INK); g.restore(); g.restore();
    }
  });
})();

