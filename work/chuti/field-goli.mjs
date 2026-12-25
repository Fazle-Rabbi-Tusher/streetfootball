// Chuti: পুরান ঢাকার গলি. A lane of Old Dhaka that widens into a paved square between tall old houses. Along the far side,
// from left to right: Kusum Villa with its arcade, the bakarkhani bakery, the kite shop with the pigeon loft on its roof, the
// ochre mansion, a slit of an alley, the spice merchant's narrow house with a fig tree in its wall, the biryani cook and a barber.
// The bazaar runs off behind the left goal, the Peacock Gate stands behind the right one, and white domes with blue stars look
// over the roofs. The houses in front are cut away for the camera.
// Every front stands along the line where the ball bounces (HW, HL). Below the height of a player nothing reaches over it.
import { GG } from './gg.mjs';
(function () {
  const U = GG.U, X = GG.tex, FL = GG.flora, E = GG.geo, G = GG.gfx, TAU = U.TAU, PI = Math.PI;
  const HL = 18.34, HW = 9.52, EX = 20.5, ZF = -HW - 0.06;             // where the ball bounces: the end walls and the long sides; the houses at both ends; the plane of the far fronts
  const SIT = 0.60, FOOT = 0.42, GF = 3.55, FH = 2.75;                 // the stone seat, how far it stands behind the line to leave room for feet, the first floor, and from there to the next
  const NEAR = HW + 0.67;                                              // the plane of the near fronts: a step runs along them, and its face is in line with the wall
  const N0 = { ink: 0, d: 0 }, M0 = { d: 0 }, CREAM = '#fff0cd', SLAB = '#ecd2a6', IRON = '#1c3f49', GREEN = '#1f7f5e', WOOD = '#9a5630', INKY = '#231a33';
  const lin = E.lin, lerp = U.lerp;
  let K, T, D, A, CROWD = [], SHEET = null, south = 0;    // T: heap that throws shadows, D: heap that does not, A: pictures from the sheet below
  const use = k => { K = k; T = k.near; D = k.far; A = k.art; };

  // ------------------------------------------------------------------ the painted sheet: shop boards, stucco, iron, bricks behind fallen plaster, posters, chalk
  const PIC = {
    bakar: [0, 0, 640, 110], biri: [650, 0, 640, 110], ghuri: [1300, 0, 500, 110], gate: [1810, 0, 238, 110],
    mosla: [0, 116, 500, 104], salon: [510, 116, 470, 104], tailor: [990, 116, 440, 104], paan: [1440, 116, 380, 104], tea: [1830, 116, 218, 104],
    cup: [0, 226, 900, 92], nopost: [910, 226, 520, 92], noball: [1440, 226, 600, 92],
    iron1: [0, 324, 256, 120], iron2: [262, 324, 256, 120], wood: [524, 324, 256, 120], fringe: [786, 324, 256, 56], merlon: [786, 386, 256, 58],
    rose: [1048, 324, 120, 120], cap: [1174, 324, 120, 120], swag: [1300, 324, 250, 120], crest: [1556, 324, 240, 200], mayur: [1802, 324, 240, 200],
    brick0: [0, 450, 250, 180], brick1: [256, 450, 250, 180], brick2: [512, 450, 200, 180], brick3: [718, 450, 250, 100], kusum: [718, 556, 250, 74],
    blot0: [974, 450, 200, 180], blot1: [1180, 450, 200, 180], drip: [1386, 450, 164, 180], bazar: [1556, 530, 490, 100],
    vine: [0, 636, 700, 64], chini: [710, 636, 700, 64], tiles: [1420, 636, 620, 64],
    // the kit's own posters, tail board and shutter picture are looked for at these very places
    k1: [0, 704, 220, 300], k2: [230, 704, 220, 300], k3: [460, 704, 220, 300], back: [690, 704, 300, 90], ad1: [690, 800, 300, 204],
    chalk0: [1000, 704, 250, 200], chalk1: [1256, 704, 250, 200], chalk2: [1512, 704, 240, 200], film: [1760, 704, 288, 320],
    kite0: [1000, 910, 106, 114], kite1: [1110, 910, 106, 114], kite2: [1220, 910, 106, 114], kite3: [1330, 910, 106, 114], kite4: [1440, 910, 106, 114], menu: [1556, 910, 196, 114]
  };
  const UV = n => { const r = PIC[n]; return [(r[0] + 0.5) / 2048, 1 - (r[1] + r[3] - 0.5) / 1024, (r[0] + r[2] - 0.5) / 2048, 1 - (r[1] + 0.5) / 1024]; };

  function paint() {
    const c = X.mk(2048, 1024), g = c.getContext('2d'), W = X.word, rnd = U.mulberry(1896), Q = (a, b) => a + rnd() * (b - a), pick = a => a[(rnd() * a.length) | 0];
    const on = (n, f) => { const r = PIC[n]; g.save(); g.beginPath(); g.rect(r[0], r[1], r[2], r[3]); g.clip(); g.translate(r[0], r[1]); g.lineJoin = g.lineCap = 'round'; f(r[2], r[3]); g.restore(); };
    const shape = (col, f, lw, ink) => { g.beginPath(); f(); if (col) { g.fillStyle = col; g.fill(); } if (lw) { g.strokeStyle = ink || INKY; g.lineWidth = lw; g.stroke(); } };
    const disc = (x, y, r, col, lw, ink) => shape(col, () => g.arc(x, y, r, 0, TAU), lw, ink), oval = (x, y, a, b, col, lw, t, ink) => shape(col, () => g.ellipse(x, y, a, b, t || 0, 0, TAU), lw, ink);
    const poly = (p, col, lw, ink) => shape(col, () => { p.forEach((q, i) => (i ? g.lineTo(q[0], q[1]) : g.moveTo(q[0], q[1]))); g.closePath(); }, lw, ink), line = (p, col, lw) => { g.beginPath(); p.forEach((q, i) => (i ? g.lineTo(q[0], q[1]) : g.moveTo(q[0], q[1]))); g.strokeStyle = col; g.lineWidth = lw; g.stroke(); };
    const box = (x, y, w, h, col) => { g.fillStyle = col; g.fillRect(x, y, w, h); };
    const worn = (w, h, n) => { for (let i = 0; i < n; i++) { g.fillStyle = i % 3 ? 'rgba(90,52,40,0.16)' : 'rgba(255,240,214,0.35)'; g.beginPath(); g.ellipse(Q(0, w), rnd() < 0.6 ? h - Q(0, 14) : Q(0, h), Q(2, 14), Q(1, 4), Q(-0.4, 0.4), 0, TAU); g.fill(); } };
    const ball = (x, y, r) => { disc(x, y, r, '#fffaf0', r * 0.12); for (let i = 0; i < 6; i++) { const a = i ? -PI / 2 + (i - 1) / 5 * TAU : 0, d = i ? r * 0.70 : 0, p = []; for (let k = 0; k < 5; k++) { const b = -PI / 2 + k / 5 * TAU + (i ? PI : 0); p.push([x + Math.cos(a) * d + Math.cos(b) * r * (i ? 0.24 : 0.30), y + Math.sin(a) * d + Math.sin(b) * r * (i ? 0.24 : 0.30)]); } poly(p, INKY); } disc(x, y, r, null, r * 0.12); };
    const flower = (x, y, r, a, b, n) => { for (let i = 0; i < n; i++) { const q = i / n * TAU; oval(x + Math.cos(q) * r * 0.58, y + Math.sin(q) * r * 0.58, r * 0.44, r * 0.24, a, 0, q); } disc(x, y, r * 0.28, b); };
    // a fighter kite of Old Dhaka: a bent rib, a straight rib, and its own pattern
    const kite = (x, y, s, k) => {
      const P = [[x, y - s], [x + s * 0.92, y - s * 0.06], [x, y + s * 0.92], [x - s * 0.92, y - s * 0.06]], C = [['#e8322c', '#ffd23e', '#1f5fb4'], ['#2f9fe0', '#fff3da', '#e2344e'], ['#ffc52a', '#d8264e', '#2b2140'], ['#fff3da', '#2b2140', '#e2344e'], ['#2fae5a', '#ff8a2a', '#fff3da']][k % 5];
      g.save(); g.beginPath(); P.forEach((q, i) => (i ? g.lineTo(q[0], q[1]) : g.moveTo(q[0], q[1]))); g.closePath(); g.clip(); box(x - s, y - s, s * 2, s * 2, C[0]);
      if (k % 5 === 0) { poly([P[0], P[1], [x, y]], C[1]); poly([P[2], P[3], [x, y]], C[1]); disc(x, y, s * 0.26, C[2]); } else if (k % 5 === 1) { for (const e of [-1, 1]) { disc(x + e * s * 0.34, y - s * 0.10, s * 0.21, C[1]); disc(x + e * s * 0.34, y - s * 0.10, s * 0.10, C[2]); } poly([[x - s * 0.5, y + s * 0.42], [x + s * 0.5, y + s * 0.42], [x, y + s]], C[1]); }
      else if (k % 5 === 2) { shape(C[1], () => { g.moveTo(x, y + s * 0.42); g.bezierCurveTo(x - s * 0.75, y - s * 0.05, x - s * 0.30, y - s * 0.55, x, y - s * 0.20); g.bezierCurveTo(x + s * 0.30, y - s * 0.55, x + s * 0.75, y - s * 0.05, x, y + s * 0.42); }); } else if (k % 5 === 3) { const q = s * 0.29; for (let i = -4; i < 4; i++) for (let j = -4; j < 4; j++) if ((i + j) & 1) { g.save(); g.translate(x, y); g.rotate(PI / 4); box(i * q, j * q, q, q, C[1]); g.restore(); } }
      else for (let i = -3; i < 4; i += 2) box(x + (i - 0.5) * s * 0.24, y - s, s * 0.24, s * 2, C[1]); g.restore();
      g.strokeStyle = INKY; g.lineWidth = s * 0.05; g.beginPath(); g.moveTo(x, y - s); g.lineTo(x, y + s * 0.92); g.moveTo(P[3][0], P[3][1]); g.quadraticCurveTo(x, y - s * 0.62, P[1][0], P[1][1]); g.stroke(); poly(P, null, s * 0.10); poly([[x - s * 0.13, y + s * 1.10], [x, y + s * 0.90], [x + s * 0.13, y + s * 1.10]], C[1], s * 0.06);
    };

    // --- boards over the shops
    const board = (n, bg, rim, text, s, col, st, sub, c2, x) => on(n, (w, h) => { box(0, 0, w, h, bg); g.strokeStyle = rim; g.lineWidth = 9; g.strokeRect(4.5, 4.5, w - 9, h - 9); g.strokeStyle = st; g.lineWidth = 2; g.strokeRect(12, 12, w - 24, h - 24); const cx = w / 2 + (x || 0), mw = w - 40 - Math.abs(x || 0) * 2; W(g, text, cx, h * (sub ? 0.43 : 0.54), s, col, { st, sw: s * 0.14, mw }); if (sub) W(g, sub, cx, h * 0.815, s * 0.38, c2, { w: 700, mw }); worn(w, h, 26); });
    board('bakar', '#c8322c', '#ffd23e', 'রহমত চাচার বাকরখানি', 58, '#fff3d2', '#5a0f14', 'সকাল সন্ধ্যা গরম গরম', '#ffe06a', 42); on('bakar', (w, h) => { for (let i = 0; i < 5; i++) { oval(62, 82 - i * 12, 40 - i, 13, '#e8a94e', 3); oval(62, 79 - i * 12, 30, 7, '#f6cf82'); } });
    board('biri', '#ffd23e', '#c8322c', 'লাল হাঁড়ির বিরিয়ানি', 57, '#c21f2e', '#fff6dc', 'তেহারি  •  মোরগ পোলাও  •  বোরহানি', '#7a1420', -46); on('biri', (w, h) => { const x = w - 66; oval(x, 66, 46, 32, '#c9ced2', 4); shape('#d8202e', () => { g.moveTo(x - 48, 58); g.quadraticCurveTo(x, 34, x + 48, 58); g.lineTo(x + 40, 38); g.quadraticCurveTo(x, 18, x - 40, 38); g.closePath(); }, 4); oval(x, 30, 32, 9, '#eef2f4', 4); disc(x, 20, 5, '#eef2f4', 3); });
    board('ghuri', '#1f6fb8', '#fff3d2', 'রঙিলা ঘুড়ি ঘর', 57, '#ffe06a', '#12264a', 'নাটাই  •  সুতা  •  লেজ', '#fff6dc', 34); on('ghuri', () => kite(56, 54, 36, 0));
    board('mosla', '#1f7a4a', '#ffd23e', 'সাত রঙের মসলা', 54, '#fff3d2', '#0c3a26', 'হলুদ  •  মরিচ  •  এলাচ  •  দারুচিনি', '#ffe06a'); board('salon', '#f7f1e2', '#1f8fb8', 'কাঁচি চিরুনি সেলুন', 50, '#d8264e', '#ffffff', 'চুল দাড়ি যত্ন করে কাটা হয়', '#1f5f8a');
    board('tailor', '#6a2f8f', '#ffd98a', 'মনু টেইলার্স', 53, '#fff3d2', '#2c0f44', 'শার্ট  •  প্যান্ট  •  পাঞ্জাবি', '#ffd98a'); board('paan', '#0f6a4a', '#ffe06a', 'টিপু ভাইয়ের পান', 50, '#ffe9a0', '#06301f'); board('tea', '#e2502c', '#fff3d2', 'গলির চা', 54, '#fff6dc', '#5a160c');
    board('gate', '#f3ead2', '#2f7fa8', 'ময়ূর ফটক', 44, '#1f4f7a', '#ffffff', 'সন ১৩০৩', '#8a3a2c'); board('bazar', '#17305f', '#ffd23e', 'ময়ূর গলির বাজার', 55, '#ffe06a', '#0a1430', 'চুড়ি  •  ফিতা  •  আতর  •  কাপড়', '#fff3d2');
    on('kusum', (w, h) => { box(0, 0, w, h, '#f6f1e6'); for (let i = 0; i < 7; i++) { g.strokeStyle = 'rgba(120,130,150,0.25)'; g.lineWidth = Q(1, 4); g.beginPath(); g.moveTo(Q(0, w), 0); g.quadraticCurveTo(Q(0, w), h / 2, Q(0, w), h); g.stroke(); } g.strokeStyle = '#6a5a52'; g.lineWidth = 6; g.strokeRect(3, 3, w - 6, h - 6); W(g, 'কুসুম ভিলা', w / 2, h * 0.38, 37, '#2b2433', { mw: w - 30 }); W(g, 'স্থাপিত ১৩৩৫', w / 2, h * 0.84, 15, '#5a4a48', { w: 700 }); });
    on('cup', (w, h) => { box(0, 0, w, h, '#fff6de'); box(0, 0, w, 9, '#d8262e'); box(0, h - 9, w, 9, '#d8262e'); W(g, 'গলি কাপ ফুটবল', w * 0.40, h * 0.54, 66, '#c21f2e', { st: '#ffd23e', sw: 9, mw: 470 }); W(g, 'শুক্রবার বিকাল ৪টা', w * 0.80, h * 0.54, 36, '#1f4f8a', { mw: 230 }); ball(54, h / 2, 31); });
    on('nopost', (w, h) => { g.globalAlpha = 0.94; for (let i = 0; i < 9; i++) box(Q(0, 14), i * 10 + 2, w - Q(4, 30), 11, '#f8f0dc'); g.globalAlpha = 1; W(g, 'পোস্টার লাগানো নিষেধ', w / 2, h * 0.55, 54, '#c4242c', { mw: w - 40 }); });
    on('noball', (w, h) => W(g, 'দেয়ালে বল মারবেন না', w / 2, h * 0.55, 66, '#ffffff', { mw: w - 16 }));
    on('menu', (w, h) => { box(0, 0, w, h, '#1f3f38'); g.strokeStyle = '#d98a42'; g.lineWidth = 9; g.strokeRect(4, 4, w - 8, h - 8); [['কাচ্চি', '১২০'], ['তেহারি', '৮০'], ['বোরহানি', '২৫']].forEach((q, i) => { W(g, q[0], 66, 28 + i * 30, 24, '#fff6dc', { mw: 100 }); W(g, q[1], 152, 28 + i * 30, 24, '#ffe06a', {}); }); });

    // --- iron, wood and stucco: painted white, and given their colour by whoever hangs them up
    const scroll = (x, y, r, a, dir, lw) => { g.beginPath(); for (let i = 0; i <= 26; i++) { const t = i / 26, q = a + dir * t * 5.2, e = r * (1 - t * 0.72); g[i ? 'lineTo' : 'moveTo'](x + Math.cos(q) * e, y + Math.sin(q) * e); } g.lineWidth = lw; g.stroke(); };
    const iron = (n, f) => on(n, (w, h) => { for (const [dx, dy, col] of [[2, 2, '#8e8e8e'], [0, 0, '#ffffff']]) { g.save(); g.translate(dx, dy); g.strokeStyle = g.fillStyle = col; f(w, h, col); g.restore(); } });
    iron('iron1', (w, h, col) => { for (let i = -1; i < 2; i++) { const x = 64 + i * 128; g.lineWidth = 9; g.beginPath(); g.arc(x, h / 2, 40, 0, TAU); g.stroke(); for (let k = 0; k < 4; k++) oval(x + Math.cos(k * PI / 2) * 19, h / 2 + Math.sin(k * PI / 2) * 19, 15, 9, col, 0, k * PI / 2); disc(x, h / 2, 8, col); for (const s of [-1, 1]) { scroll(x + 64, h / 2 + s * 30, 19, -s * PI / 2, s, 8); } g.lineWidth = 10; g.beginPath(); g.moveTo(x - 64, 0); g.lineTo(x - 64, h); g.moveTo(x + 64, 0); g.lineTo(x + 64, h); g.stroke(); } g.lineWidth = 12; g.beginPath(); g.moveTo(0, 6); g.lineTo(w, 6); g.moveTo(0, h - 6); g.lineTo(w, h - 6); g.stroke(); });
    iron('iron2', (w, h, col) => { for (let i = 0; i < 4; i++) { const x = 32 + i * 64; g.lineWidth = 8; for (const s of [-1, 1]) { g.beginPath(); g.moveTo(x, h - 8); g.bezierCurveTo(x + s * 40, h * 0.62, x + s * 26, h * 0.16, x + s * 8, h * 0.30); g.stroke(); } g.beginPath(); g.moveTo(x, 4); g.lineTo(x, h - 4); g.stroke(); oval(x, h * 0.20, 8, 13, col); g.lineWidth = 9; g.beginPath(); g.moveTo(x + 32, 0); g.lineTo(x + 32, h); g.stroke(); } g.lineWidth = 12; g.beginPath(); g.moveTo(0, 6); g.lineTo(w, 6); g.moveTo(0, h - 6); g.lineTo(w, h - 6); g.stroke(); });
    on('wood', (w, h) => { box(0, 0, w, h, '#f4f0ea'); for (let i = 0; i < 4; i++) { const x = 32 + i * 64; box(x - 32, 0, 5, h, '#8a8078'); g.globalCompositeOperation = 'destination-out'; oval(x + 2, h * 0.36, 12, 17, '#000'); oval(x + 2, h * 0.66, 9, 12, '#000'); poly([[x + 2, h * 0.78], [x + 10, h * 0.88], [x + 2, h * 0.98], [x - 6, h * 0.88]], '#000'); g.globalCompositeOperation = 'source-over'; oval(x + 2, h * 0.36, 13, 18, null, 4, 0, '#6a6058'); oval(x + 2, h * 0.66, 10, 13, null, 4, 0, '#6a6058'); } box(0, 0, w, 10, '#ffffff'); box(0, h - 9, w, 9, '#cfc8be'); });
    on('fringe', (w, h) => { for (let i = 0; i < 8; i++) { const x = 16 + i * 32; shape('#ffffff', () => { g.moveTo(x - 16, 0); g.lineTo(x + 16, 0); g.lineTo(x + 16, h * 0.55); g.quadraticCurveTo(x + 10, h * 0.62, x, h - 4); g.quadraticCurveTo(x - 10, h * 0.62, x - 16, h * 0.55); g.closePath(); }, 3, '#5a4a48'); disc(x, h * 0.42, 5, '#5a4a48'); } box(0, 0, w, 8, '#d8d0c4'); });
    on('merlon', (w, h) => { for (let i = 0; i < 4; i++) { const x = 32 + i * 64; shape('#ffffff', () => { g.moveTo(x - 30, h); g.lineTo(x - 30, h * 0.62); g.quadraticCurveTo(x - 30, h * 0.30, x - 12, h * 0.26); g.quadraticCurveTo(x - 4, h * 0.20, x, 3); g.quadraticCurveTo(x + 4, h * 0.20, x + 12, h * 0.26); g.quadraticCurveTo(x + 30, h * 0.30, x + 30, h * 0.62); g.lineTo(x + 30, h); g.closePath(); }, 4, '#6a5a58'); flower(x, h * 0.62, 13, '#b8aca0', '#ffffff', 6); } });
    const ST = ['#ffffff', '#d2c6b6', '#7d6c66'];
    on('rose', (w, h) => { const x = w / 2, y = h / 2; disc(x + 2, y + 3, 56, ST[1], 3, ST[2]); for (let k = 0; k < 2; k++) for (let i = 0; i < 8; i++) { const q = i / 8 * TAU + k * 0.39, r = k ? 20 : 36; oval(x + Math.cos(q) * r, y + Math.sin(q) * r, k ? 14 : 18, k ? 8 : 11, ST[0], 3, q, ST[2]); } disc(x, y, 10, ST[1], 3, ST[2]); });
    on('cap', (w, h) => { poly([[6, 4], [w - 6, 4], [w - 10, 22], [10, 22]], ST[0], 4, ST[2]); shape(ST[0], () => { g.moveTo(16, 24); g.lineTo(w - 16, 24); g.quadraticCurveTo(w - 24, 70, w - 30, h - 6); g.lineTo(30, h - 6); g.quadraticCurveTo(24, 70, 16, 24); }, 4, ST[2]); for (const s of [-1, 1]) { disc(w / 2 + s * 40, 36, 14, ST[0], 4, ST[2]); disc(w / 2 + s * 40, 36, 5, ST[2]); } for (const [x, y, s] of [[47, 84, 0.9], [73, 84, 0.9], [36, 108, 0.8], [60, 108, 0.8], [84, 108, 0.8]]) shape(ST[0], () => { g.moveTo(x - 13 * s, y); g.quadraticCurveTo(x - 15 * s, y - 34 * s, x, y - 40 * s); g.quadraticCurveTo(x + 15 * s, y - 34 * s, x + 13 * s, y); g.closePath(); }, 4, ST[2]); box(28, h - 12, w - 56, 8, ST[1]); });
    on('swag', (w, h) => { const P = t => [18 + t * (w - 36), 22 + Math.sin(t * PI) * 62]; for (const [dy, col, lw] of [[3, ST[2], 26], [0, ST[1], 20]]) { g.strokeStyle = col; g.lineWidth = lw; g.beginPath(); for (let i = 0; i <= 20; i++) { const p = P(i / 20); g[i ? 'lineTo' : 'moveTo'](p[0], p[1] + dy); } g.stroke(); } for (let i = 1; i < 10; i++) { const p = P(i / 10); flower(p[0], p[1], i === 5 ? 21 : 15, ST[0], ST[2], 6); } for (const x of [18, w - 18]) { disc(x, 20, 13, ST[0], 4, ST[2]); shape(ST[0], () => { g.moveTo(x - 7, 32); g.lineTo(x + 7, 32); g.lineTo(x + 11, 92); g.lineTo(x, 82); g.lineTo(x - 11, 92); g.closePath(); }, 4, ST[2]); } });
    on('crest', (w, h) => { const x = w / 2; for (const s of [-1, 1]) for (const [lw, col] of [[22, ST[2]], [15, ST[0]]]) { g.strokeStyle = col; scroll(x + s * 74, 128, 34, s > 0 ? PI : 0, s, lw); scroll(x + s * 62, 62, 24, s > 0 ? PI * 0.8 : PI * 0.2, -s, lw * 0.8); } oval(x, 108, 62, 58, ST[0], 6, 0, ST[2]); oval(x, 108, 48, 45, '#efe2cc', 4, 0, ST[2]); W(g, '১৩৩৫', x, 112, 42, '#8a3a2c', { mw: 86 }); for (let i = 0; i < 7; i++) { const a = -PI * (0.14 + i * 0.12); shape(ST[0], () => g.ellipse(x + Math.cos(a) * 34, 40 + Math.sin(a) * 22, 22, 8, a, 0, TAU), 4, ST[2]); } disc(x, 42, 11, ST[1], 4, ST[2]); shape(ST[0], () => { g.moveTo(x - 84, 184); g.quadraticCurveTo(x, 200, x + 84, 184); g.lineTo(x + 62, 164); g.quadraticCurveTo(x, 182, x - 62, 164); g.closePath(); }, 4, ST[2]); });
    // the peacock of the gate, laid in pieces of broken china
    on('mayur', (w, h) => { const x = w / 2, y = 150; for (let r = 0; r < 2; r++) for (let i = 0; i < 13 - r * 4; i++) { const n = 12 - r * 4, a = -PI + PI * i / n, d = r ? 78 : 112, ex = x + Math.cos(a) * d, ey = y + Math.sin(a) * d * 1.04; line([[x, y], [ex, ey]], r ? '#1f8a6a' : '#17695a', 12); oval(ex, ey, 21, 15, r ? '#2fae7a' : '#1f8f7a', 4, a); disc(ex, ey, 9, '#ffc52a', 0); disc(ex, ey, 5, '#1f3f9a', 0); } shape('#1f5fc4', () => { g.moveTo(x - 24, 190); g.quadraticCurveTo(x - 34, 134, x - 10, 118); g.quadraticCurveTo(x - 16, 84, x + 2, 72); g.quadraticCurveTo(x + 18, 76, x + 14, 96); g.quadraticCurveTo(x + 36, 140, x + 24, 190); g.closePath(); }, 5); disc(x + 4, 82, 3.4, '#fff'); poly([[x + 13, 80], [x + 30, 86], [x + 12, 91]], '#ffb21e', 3); for (let i = -1; i < 2; i++) { line([[x + 2, 70], [x + 2 + i * 9, 50]], '#17305f', 3); disc(x + 2 + i * 9, 49, 4, '#2fae7a'); } });
    // --- what age has done to the walls
    const ragged = (w, h, m, k) => { const p = [], n = 26; for (let i = 0; i < n; i++) { const a = i / n * TAU, r = 1 - k * rnd(), q = Math.pow(Math.pow(Math.abs(Math.cos(a)), 3) + Math.pow(Math.abs(Math.sin(a)), 3), -1 / 3); p.push([w / 2 + Math.cos(a) * q * r * (w / 2 - m), h / 2 + Math.sin(a) * q * r * (h / 2 - m)]); } return p; };
    for (let i = 0; i < 4; i++) on('brick' + i, (w, h) => { const p = ragged(w, h, 7, 0.36); g.save(); g.beginPath(); p.forEach((q, j) => (j ? g.lineTo(q[0], q[1]) : g.moveTo(q[0], q[1]))); g.closePath(); g.clip(); box(0, 0, w, h, '#7d4436'); for (let y = -4, r = 0; y < h; y += 15, r++) for (let x = -Q(8, 40); x < w; x += 44) { const l = Q(38, 42); box(x, y, l, 12, pick(['#c4603a', '#d1744a', '#b34f33', '#a5472f', '#c86a48', '#d98a5c'])); box(x, y + 9, l, 3, 'rgba(70,24,24,0.30)'); } g.strokeStyle = 'rgba(60,24,30,0.75)'; g.lineWidth = 15; g.beginPath(); p.forEach((q, j) => (j ? g.lineTo(q[0] - 3, q[1] - 6) : g.moveTo(q[0] - 3, q[1] - 6))); g.closePath(); g.stroke(); g.restore(); poly(p, null, 6, '#f3dfbe'); poly(p.map(q => [q[0] + 2.5, q[1] + 2.5]), null, 2.5, 'rgba(60,30,40,0.85)'); });
    for (let i = 0; i < 2; i++) on('blot' + i, (w, h) => { poly(ragged(w, h, 4, 0.5), '#ffffff'); for (let k = 0; k < 34; k++) { const a = Q(0, TAU); oval(w / 2 + Math.cos(a) * w * Q(0.30, 0.46), h / 2 + Math.sin(a) * h * Q(0.30, 0.46), Q(3, 16), Q(2, 8), '#ffffff', 0, Q(-0.4, 0.4)); } });
    on('drip', (w, h) => { for (let x = 4; x < w - 4; x += Q(5, 15)) { const l = h * Math.pow(rnd(), 1.5) * 0.95 + 12, b = Q(4, 11); shape('#ffffff', () => { g.moveTo(x - b, 0); g.quadraticCurveTo(x - b * 0.4, l * 0.5, x, l); g.quadraticCurveTo(x + b * 0.4, l * 0.5, x + b, 0); g.closePath(); }); } });
    on('vine', (w, h) => { for (const [lw, col, dy] of [[9, ST[2], 2], [5, ST[0], 0]]) { g.strokeStyle = col; g.lineWidth = lw; g.beginPath(); for (let x = 0; x <= w; x += 5) g[x ? 'lineTo' : 'moveTo'](x, h / 2 + Math.sin(x / 100 * TAU) * 13 + dy); g.stroke(); } for (let x = 25; x < w; x += 50) { const s = (x / 50 | 0) % 2 ? -1 : 1; flower(x, h / 2 - s * 3, 19, ST[0], ST[2], 7); disc(x, h / 2 - s * 3, 20, null, 2, ST[2]); oval(x + 25, h / 2 + s * 16, 13, 6, ST[0], 3, s * 0.5, ST[2]); } });
    on('chini', (w, h) => { box(0, 0, w, h, '#fbf5e6'); for (let i = 0; i < 300; i++) { g.save(); g.translate(Q(0, w), Q(0, h)); g.rotate(Q(0, 6)); box(-4, -3, Q(5, 10), Q(4, 7), pick(['#ffffff', '#dfeaf0', '#f3e2cc'])); g.restore(); } for (let x = 35; x < w; x += 70) { flower(x, h / 2, 26, (x / 70 | 0) % 2 ? '#d8264e' : '#1f6fc4', '#ffc52a', 8); for (const s of [-1, 1]) oval(x + 35, h / 2 + s * 14, 12, 5, '#2f9a5a', 0, s * 0.7); } box(0, 0, w, 5, '#1f5fa8'); box(0, h - 5, w, 5, '#1f5fa8'); });
    on('tiles', (w, h) => { for (let i = 0; i * 64 < w; i++) { const x = i * 64; box(x, 0, 64, 64, i % 2 ? '#c8452c' : '#f3e2b8'); poly([[x + 32, 6], [x + 58, 32], [x + 32, 58], [x + 6, 32]], i % 2 ? '#f3e2b8' : '#1f6f7a'); flower(x + 32, 32, 16, i % 2 ? '#1f6f7a' : '#ffd98a', '#c8452c', 6); } });
    // --- paper and chalk
    const sheet = (n, ink, big, sub, f) => on(n, (w, h) => { box(0, 0, w, h, '#fbf4e2'); g.strokeStyle = ink; g.lineWidth = 8; g.strokeRect(9, 9, w - 18, h - 18); box(9, h - 92, w - 18, 83, ink); f(w, h, ink); W(g, big, w / 2, h - 64, 43, '#fdf8ea', { mw: w - 34 }); W(g, sub, w / 2, h - 28, 24, '#fdf8ea', { w: 700, mw: w - 34 }); });
    sheet('k1', '#1b2f6a', 'ঘুড়ি উৎসব', 'ছাদে ছাদে, সারা দিন', w => kite(w / 2, 104, 78, 0)); sheet('k2', '#b3202c', 'গলি কাপ', 'শুক্রবার বিকাল', w => ball(w / 2, 106, 72)); sheet('k3', '#0f6a44', 'অঙ্ক শেখাই', 'বাসায় গিয়ে পড়াই', (w, h, k) => { W(g, '২+২', w / 2, 74, 76, k, {}); W(g, '= ৪', w / 2, 150, 76, '#c21f2e', {}); });
    on('back', (w, h) => { box(0, 0, w, h, '#ffc52a'); W(g, 'আস্তে চলুন', w / 2, h * 0.54, 50, '#b3171d', { mw: w - 20 }); });
    on('ad1', (w, h) => { box(0, 0, w, h, '#2f9fd0'); shape('#ffcf33', () => { for (let i = 0; i < 24; i++) { const a = i / 24 * TAU, r = i % 2 ? 104 : 148; g[i ? 'lineTo' : 'moveTo'](w / 2 + Math.cos(a) * r, 102 + Math.sin(a) * r * 0.66); } g.closePath(); }); g.font = '700 112px "Alkatra", ' + X.FONT; g.textAlign = 'center'; g.textBaseline = 'middle'; g.lineJoin = 'round'; g.strokeStyle = INKY; g.lineWidth = 17; g.strokeText('ছুটি', w / 2, 104); g.fillStyle = '#fff6dc'; g.fillText('ছুটি', w / 2, 104); ball(w / 2 - 63, 155, 19); });
    // a hand-painted film poster: the hero never takes off his dark glasses
    on('film', (w, h) => { box(0, 0, w, h, '#e2502c'); for (let i = 0; i < 16; i++) { const a = i / 16 * TAU; shape('#ff9a2a', () => { g.moveTo(w / 2, 130); g.arc(w / 2, 130, 330, a, a + TAU / 32); g.closePath(); }); } shape('#1f3f8a', () => { g.moveTo(24, 262); g.quadraticCurveTo(50, 196, 112, 190); g.lineTo(180, 190); g.quadraticCurveTo(244, 196, 268, 262); g.closePath(); }, 6); poly([[116, 172], [174, 172], [182, 204], [145, 232], [108, 204]], '#b8703f', 5); shape('#d08a54', () => { g.moveTo(84, 92); g.quadraticCurveTo(80, 168, 118, 192); g.quadraticCurveTo(146, 208, 174, 192); g.quadraticCurveTo(210, 168, 206, 92); g.closePath(); }, 6); shape('#1c1424', () => { g.moveTo(78, 112); g.quadraticCurveTo(66, 40, 132, 26); g.quadraticCurveTo(216, 14, 214, 112); g.quadraticCurveTo(204, 76, 168, 78); g.quadraticCurveTo(116, 90, 98, 70); g.quadraticCurveTo(86, 86, 78, 112); }, 4); for (const s of [-1, 1]) { shape('#15101f', () => { const x = 145 + s * 31; g.moveTo(x - 24, 106); g.lineTo(x + 24, 106); g.quadraticCurveTo(x + 24, 138, x, 140); g.quadraticCurveTo(x - 24, 138, x - 24, 106); }, 4); line([[145 + s * 31 - 10, 113], [145 + s * 31 - 2, 127]], '#8fd0f0', 5); } line([[134, 110], [156, 110]], '#15101f', 6); line([[145, 128], [139, 150], [150, 152]], '#7a4426', 5); shape('#1c1424', () => { g.moveTo(112, 168); g.quadraticCurveTo(130, 152, 145, 160); g.quadraticCurveTo(160, 152, 178, 168); g.quadraticCurveTo(160, 168, 145, 170); g.quadraticCurveTo(130, 168, 112, 168); }, 3); poly([[96, 200], [194, 200], [212, 224], [145, 246], [78, 224]], '#ffd23e', 5); box(0, 246, w, 74, '#1b1230'); W(g, 'গলির রাজা', w / 2, 284, 60, '#ffe06a', { st: '#c21f2e', sw: 9, mw: w - 20 }); g.strokeStyle = '#fff3da'; g.lineWidth = 7; g.strokeRect(3, 3, w - 6, h - 6); });
    const chalk = (n, f) => on(n, (w, h) => { g.strokeStyle = g.fillStyle = '#ffffff'; g.lineWidth = 7; f(w, h); g.globalCompositeOperation = 'destination-out'; for (let i = 0; i < 170; i++) { g.globalAlpha = 0.6; disc(Q(0, w), Q(0, h), Q(0.8, 2.6), '#000'); } g.globalAlpha = 1; g.globalCompositeOperation = 'source-over'; }), ck = (p, col) => line(p, col || '#ffffff', 7);
    chalk('chalk0', () => { for (const x of [84, 116, 148]) ck([[x, 44], [x, 190]]); ck([[78, 40], [154, 40]]); ck([[40, 192], [196, 192]]); W(g, 'আউট!', 198, 66, 34, '#ffd98a', {}); for (let i = 0; i < 4; i++) ck([[186 + i * 13, 104], [184 + i * 13, 140]]); ck([[178, 136], [236, 108]]); });
    chalk('chalk1', () => { ck([[60, 190], [60, 120], [110, 78], [160, 120], [160, 190], [60, 190]], '#ffd0dc'); ck([[96, 190], [96, 146], [124, 146], [124, 190]]); disc(208, 48, 22, null, 7, '#ffe27a'); for (let i = 0; i < 9; i++) { const a = i / 9 * TAU; ck([[208 + Math.cos(a) * 30, 48 + Math.sin(a) * 30], [208 + Math.cos(a) * 42, 48 + Math.sin(a) * 42]], '#ffe27a'); } ck([[30, 20], [56, 48], [30, 78], [6, 48], [30, 20]], '#a8e0ff'); ck([[30, 78], [44, 96], [28, 112], [42, 128]], '#a8e0ff'); ck([[204, 190], [204, 140]], '#b8f0b0'); for (let i = 0; i < 5; i++) { const a = i / 5 * TAU; disc(204 + Math.cos(a) * 15, 124 + Math.sin(a) * 15, 8, null, 6, '#ffd0dc'); } });
    chalk('chalk2', () => { W(g, 'অ আ ই', 82, 38, 46, '#ffffff', {}); disc(178, 74, 17, null, 7, '#ffffff'); ck([[178, 92], [174, 138], [150, 178]]); ck([[174, 138], [212, 160]]); ck([[176, 106], [146, 122]]); ck([[176, 106], [212, 96]]); disc(224, 172, 12, null, 7, '#ffe27a'); ck([[20, 188], [20, 92], [112, 92], [112, 188]], '#ffd0dc'); for (let i = 1; i < 4; i++) { ck([[20 + i * 23, 92], [20 + i * 23, 188]], 'rgba(255,208,220,0.55)'); } });
    for (let i = 0; i < 5; i++) on('kite' + i, () => kite(53, 54, 48, i));
    return c;
  }

  // ------------------------------------------------------------------ small tools. Whatever is built faces +z, with its front in the plane z = 0
  const at = (x, z, a, f, y) => { K.each(s => s.push().move(x, y || 0, z).ry(a || 0)); return GG.set.after(f(), () => K.each(s => s.pop())); }, inset = (z, f) => at(0, z, 0, f);
  const world = (x, y, z) => { const m = T.m; return [m[0] * x + m[1] * y + m[2] * z + m[3], m[4] * x + m[5] * y + m[6] * z + m[7], m[8] * x + m[9] * y + m[10] * z + m[11]]; };
  const face = (x0, x1, y0, y1, z, c, o) => K.panel(T, x0, x1, y0, y1, z, c, o || N0);
  const cable = (a, b, sag, r, c) => K.wire(T, world(...a), world(...b), sag, r, c);
  const pic = (n, x0, y0, x1, y1, z, c, o) => A.quad([x0, y0, z], [x1, y0, z], [x1, y1, z], [x0, y1, z], c || [1, 1, 1], Object.assign({ d: 0.3 }, o), UV(n));
  // How large somebody is beside our players. Whoever leans on a rail or sits on a saddle has to fit it
  const sizeOf = (kind, pose) => { const big = kind === 'man' || kind === 'uncle' || kind === 'aunty'; return pose === 'rail' ? (big ? 1.17 : 1.05) : pose === 'ride' ? 1.17 : big ? 1.30 : 1.08; };
  // Somebody, put down where things are being built. turn: how far he looks away from straight ahead (+: toward local +x)
  function who(kind, pose, x, y, z, turn, o) {
    const m = T.m, s = Math.sin(turn || 0), c = Math.cos(turn || 0), size = sizeOf(kind, pose), p = world(x, y + (pose === 'ledge' || pose === 'elbows' || pose === 'knee' ? 0.092 * size : 0), z);
    CROWD.push(Object.assign({ kind, pose, s: size, x: p[0], y: p[1], z: p[2], f: Math.atan2(-(m[8] * s + m[10] * c), m[0] * s + m[2] * c) }, south ? { hide: 'south' } : {}, o));
  }
  // a sitter on the stone seat; k picks who, and how
  const SEAT = [['boy', 'ledge'], ['braids', 'elbows'], ['crop', 'knee'], ['curls', 'elbows'], ['bob', 'ledge'], ['boy', 'ledge'], ['crop', 'knee'], ['braids', 'elbows'], ['curls', 'elbows']], sit = (k, x, y, o) => { const q = SEAT[k % 9]; who(q[0], q[1], x, y == null ? SIT : y, -FOOT - 0.12, 0, o); };
  // people leaning on a rail, looking down
  const LEAN = ['aunty', 'man', 'braids', 'aunty', 'crop', 'man', 'braids', 'aunty', 'crop']; let nLean = 0;
  const lean = (x0, x1, y, z, n) => { for (let i = 0; i < n; i++) who(LEAN[nLean++ % 9], 'rail', n > 1 ? lerp(x0, x1, i / (n - 1)) + K.R(-0.14, 0.14) : (x0 + x1) / 2, y, z, K.R(-0.25, 0.25)); };

  // ------------------------------------------------------------------ walls
  // a stretch of wall with openings cut out of it: holes [x0, x1, y0, y1]
  function wall(x0, x1, y0, y1, c, holes) {
    const o = { ink: 0, d: 1 }; let x = x0;
    for (const h of (holes || []).slice().sort((a, b) => a[0] - b[0])) { if (h[0] > x + 1e-3) face(x, h[0], y0, y1, 0, c, o); if (h[2] > y0 + 1e-3) face(h[0], h[1], y0, h[2], 0, c, o); if (h[3] < y1 - 1e-3) face(h[0], h[1], h[3], y1, 0, c, o); x = h[1]; }
    if (x < x1 - 1e-3) face(x, x1, y0, y1, 0, c, o);
  }
  // the rest of the house: two sides, a flat roof, a back
  function body(x0, x1, h, d, c) {
    const o = { d: 1 }; T.quad([x0, 0, -d], [x0, 0, 0], [x0, h, 0], [x0, h, -d], c, o); T.quad([x1, 0, 0], [x1, 0, -d], [x1, h, -d], [x1, h, 0], c, o);
    T.quad([x0, h, 0], [x1, h, 0], [x1, h, -d], [x0, h, -d], '#d2b594', { ink: 0, d: 0.6 }); D.quad([x1, 0, -d], [x0, 0, -d], [x0, h, -d], [x1, h, -d], c, o);
  }
  const skirt = (x0, x1, h, c, gaps) => { let x = x0; const put = (a, b) => { if (b - a > 0.03) T.box((a + b) / 2, 0, 0, b - a, h, 0.07, c, { d: 1 }); }; for (const g of gaps || []) if (g[2] < h) { put(x, g[0]); x = g[1]; } put(x, x1); };
  // the inside of an opening: back wall, sides, ceiling, floor
  function room(x0, x1, y0, y1, d, c, o) {
    const q = Object.assign({ ink: 0, d: 0.5 }, o), s = lin(c, 0.80); face(x0, x1, y0, y1, -d, c, q);
    T.quad([x0, y0, 0], [x0, y0, -d], [x0, y1, -d], [x0, y1, 0], s, q); T.quad([x1, y0, -d], [x1, y0, 0], [x1, y1, 0], [x1, y1, -d], s, q); T.quad([x0, y1, -d], [x1, y1, -d], [x1, y1, 0], [x0, y1, 0], lin(c, 0.62), q); T.quad([x0, y0, 0], [x1, y0, 0], [x1, y0, -d], [x0, y0, -d], '#b98a68', q);
  }
  // The stone over an arch. kind: round, flat, or foil with its five scallops; ys: where it springs, yt: top of the opening it fills
  const ARCH = { round: t => Math.sqrt(Math.max(0, 1 - (2 * t - 1) * (2 * t - 1))), flat: t => Math.sin(PI * t) * 0.55, foil: t => 0.84 * Math.pow(Math.sin(PI * t), 0.62) + 0.16 * Math.abs(Math.sin(PI * 5 * t)) };
  function arch(x0, x1, ys, yt, kind, c, t, o) {
    o = o || {}; const w = x1 - x0, r = Math.min(w / 2, yt - ys - 0.06), n = kind === 'foil' ? 25 : 14, th = o.th || 0.26, f = ARCH[kind], P = i => [x0 + w * i / n, ys + f(i / n) * r], q = { ink: 0, d: o.d == null ? 0.8 : o.d }, line = [], sh = lin(c, 0.82), y0 = o.y0 || 0;
    for (let i = 0; i < n; i++) { const a = P(i), b = P(i + 1); T.quad([a[0], a[1], 0], [b[0], b[1], 0], [b[0], yt, 0], [a[0], yt, 0], c, q); T.quad([a[0], a[1], -th], [b[0], b[1], -th], [b[0], b[1], 0], [a[0], a[1], 0], sh, q); }
    for (const s of [x0, x1]) T.quad([s, y0, 0], [s, y0, -th], [s, ys, -th], [s, ys, 0], sh, q);
    line.push([x0, y0, 0.015]); for (let i = 0; i <= n; i++) { const p = P(i); line.push([p[0], p[1], 0.015]); } line.push([x1, y0, 0.015]); T.tube(line, o.r || 0.045, t, 6, { d: 0.2 });
    if (o.key !== 0) { const p = P(n / 2); pic('rose', p[0] - 0.17, ys + r - 0.05, p[0] + 0.17, ys + r + 0.29, 0.03, lin(t)); }
  }
  // the moulding between two storeys, and the big one under the roof
  function course(x0, x1, y, t) { const cx = (x0 + x1) / 2, w = x1 - x0; T.box(cx, y - 0.13, 0.05, w + 0.06, 0.13, 0.12, t, { d: 0.5 }); T.box(cx, y, 0.09, w + 0.14, 0.07, 0.22, t, { d: 0.3 }); }
  function cornice(x0, x1, y, t, vine) {
    const cx = (x0 + x1) / 2, w = x1 - x0, n = Math.round(w / 0.26); T.box(cx, y - 0.30, 0.05, w + 0.06, 0.09, 0.12, t, { d: 0.5 }); for (let i = 0; i <= n; i++) T.box(lerp(x0 + 0.06, x1 - 0.06, i / n), y - 0.20, 0.08, 0.12, 0.14, 0.16, t, { d: 0.2 });
    T.box(cx, y - 0.06, 0.13, w + 0.22, 0.10, 0.34, t, { d: 0.4 }); T.box(cx, y + 0.04, 0.17, w + 0.32, 0.07, 0.44, t, { d: 0.2 }); if (vine) { const k = Math.max(1, Math.round(w / 3.3)); for (let i = 0; i < k; i++) pic('vine', lerp(x0 + 0.1, x1 - 0.1, i / k), y - 0.62, lerp(x0 + 0.1, x1 - 0.1, (i + 1) / k), y - 0.31, 0.02, lin(t)); }
  }
  function pilaster(x, y0, y1, w, t) {
    T.box(x, y0, 0.05, w + 0.14, 0.24, 0.16, t, { d: 0.6 }); T.box(x, y0 + 0.24, 0.03, w, y1 - y0 - 0.24, 0.10, t, { d: 0.6 }); for (const s of [-1, 1]) face(x + s * w * 0.22 - w * 0.07, x + s * w * 0.22 + w * 0.07, y0 + 0.36, y1 - w * 1.7, 0.092, lin(t, 0.74));
    T.box(x, y1 - 0.09, 0.06, w + 0.18, 0.09, 0.18, t, { d: 0.2 }); pic('cap', x - w * 0.78, y1 - 0.09 - w * 1.45, x + w * 0.78, y1 - 0.09, 0.105, lin(t));
  }
  const urn = (x, y, z, s, t) => T.lathe(x, y, z, [[0.13 * s, 0], [0.06 * s, 0.07 * s], [0.17 * s, 0.24 * s], [0.18 * s, 0.33 * s], [0.12 * s, 0.38 * s], [0.14 * s, 0.42 * s], [0.05 * s, 0.50 * s], [0, 0.58 * s]], t, 10, { d: 0.1 });
  // what stands along the edge of a roof. kind: wall (pierced), balus (turned balusters), merlon (little battlements)
  const RAIL = 0.74;
  function parapet(x0, x1, y, kind, c, t, d) {
    const cx = (x0 + x1) / 2, w = x1 - x0, h = RAIL;
    if (kind === 'balus') {
      const n = Math.max(2, Math.round(w / 1.9)); T.box(cx, y, -0.09, w, 0.13, 0.22, t, { d: 0.6 }); T.box(cx, y + h - 0.13, -0.09, w + 0.04, 0.10, 0.22, t, { d: 0.3 });
      for (let i = 0; i <= n; i++) { const x = lerp(x0 + 0.12, x1 - 0.12, i / n); T.box(x, y, -0.09, 0.26, h + 0.03, 0.28, t, { d: 0.5 }); T.ball(x, y + h + 0.13, -0.09, 0.12, t, { d: 0 }, 1, 1.15, 1, 8, 6); if (i < n) { const m = Math.round(w / n / 0.27), e = (w - 0.24) / n; for (let k = 1; k < m; k++) T.lathe(x + e * k / m, y + 0.13, -0.09, [[0.075, 0], [0.04, 0.08], [0.088, 0.22], [0.045, 0.38], [0.07, 0.48]], t, 6, { d: 0.1 }); } }
    } else {
      T.box(cx, y, -0.08, w, h - 0.09, 0.16, c, { d: 1 }); T.box(cx, y + h - 0.09, -0.06, w + 0.12, 0.09, 0.28, t, { d: 0.4 }); const n = Math.round(w / 0.66); if (kind === 'merlon') { const k = Math.round(w / 1.6); for (let i = 0; i < k; i++) pic('merlon', x0 + w * i / k, y + h - 0.02, x0 + w * (i + 1) / k, y + h + 0.36, -0.02, lin(t)); }
      for (let i = 1; i < n; i++) { const x = lerp(x0, x1, i / n); face(x - 0.15, x + 0.15, y + 0.20, y + 0.50, 0.015, lin(c, 0.36), M0); face(x - 0.02, x + 0.02, y + 0.20, y + 0.50, 0.025, lin(c, 0.9)); }
    }
    for (const s of [x0 + 0.08, x1 - 0.08]) T.box(s, y, -d / 2, 0.16, h - 0.05, d, c, { d: 1 }); D.box(cx, y, 0.08 - d, w, h - 0.05, 0.16, c, { d: 1 });
  }
  // a curved gable over the middle of a front
  function gable(cx, y, w, h, c, t) {
    const S = [[1, 0], [0.97, 0.20], [0.86, 0.27], [0.78, 0.30], [0.73, 0.46], [0.62, 0.55], [0.48, 0.61], [0.42, 0.78], [0.30, 0.93], [0.15, 0.99], [0, 1]], P = S.map(q => [cx - q[0] * w / 2, y + q[1] * h]).concat(S.slice(0, -1).reverse().map(q => [cx + q[0] * w / 2, y + q[1] * h])), o = { ink: 0, d: 0.7 };
    for (let i = 0; i < P.length - 1; i++) { const a = P[i], b = P[i + 1]; if (b[0] - a[0] < 1e-4) continue; for (const z of [0.02, -0.18]) T.quad([a[0], y, z], [b[0], y, z], [b[0], b[1], z], [a[0], a[1], z], c, o); }
    T.tube(P.map(p => [p[0], p[1], -0.08]), 0.085, t, 7, { d: 0.2 }); for (const s of [-1, 1]) { T.box(cx + s * w / 2, y, -0.08, 0.34, 0.42, 0.36, t, { d: 0.4 }); urn(cx + s * w / 2, y + 0.42, -0.08, 0.9, t); } T.ball(cx, y + h + 0.16, -0.08, 0.14, t, M0, 1, 1.2, 1, 9, 7);
  }
  // age: plaster gone, another year's lime-wash, long green streaks under a ledge
  const bricks = (k, x, y, w, h, z) => pic('brick' + k, x - w / 2, y - h / 2, x + w / 2, y + h / 2, z || 0.018, null, { d: 0.6 }), blot = (k, x, y, w, h, c, m) => pic('blot' + k, x - w / 2, y - h / 2, x + w / 2, y + h / 2, 0.009, lin(c, m), { d: 0.8 }), drip = (x, y, w, h, c) => pic('drip', x - w / 2, y - h, x + w / 2, y, 0.013, lin(c), { d: 0.5 });
  const stuck = (n, x, y, w, a, z) => { const r = PIC[n], h = w * r[3] / r[2]; A.push().move(x, y, z || 0.024).rz(a || 0); pic(n, -w / 2, -h / 2, w / 2, h / 2, 0, null, { d: 0.6 }); A.pop(); };          // something pasted or chalked on a wall

  // ------------------------------------------------------------------ the foot of the houses
  // rowak: the stone seat along the front, with a low step before it whose face is in line with the wall. gaps: where steps go up to a door
  function rowak(x0, x1, c, gaps, d) {
    const seat = (a, b) => { if (b - a < 0.05) return; const w = b - a, m = (a + b) / 2; T.box(m, 0, -FOOT / 2, w, 0.17, FOOT, '#dcc094', { d: 0.8 }); T.box(m, 0, -(d + FOOT) / 2, w, SIT - 0.08, d - FOOT, c, { d: 1 }); T.box(m, SIT - 0.08, -(d + FOOT) / 2 + 0.02, w, 0.08, d - FOOT + 0.04, SLAB, { d: 0.5 }); }; let x = x0;
    for (const g of gaps || []) { seat(x, g[0]); for (let i = 0; i < 3; i++) T.box((g[0] + g[1]) / 2, 0, -d / 2 - i * d / 6, g[1] - g[0], 0.2 * (i + 1), d - i * d / 3, i % 2 ? SLAB : '#dcc094', { d: 0.6 }); x = g[1]; } seat(x, x1);
  }
  // a pair of old plank doors with brass studs. ajar: how far one leaf has been pushed in; then there is a lit passage behind
  function doors(x, y, w, h, c, t, ajar) {
    if (ajar) room(x - w / 2, x + w / 2, y, y + h, 1.1, '#b8682f', { g: 0.9 }); else face(x - w / 2, x + w / 2, y, y + h, 0.004, '#2c1713', { d: 0, g: 0.25 });
    for (const s of [-1, 1]) {
      const lw = w / 2 - 0.015, k = -s; T.push().move(x + s * w / 2, y, 0.01).ry((s < 0 ? 1 : -0.12) * (ajar || 0)); T.box(k * lw / 2, 0.02, 0.03, lw, h - 0.04, 0.06, c, { d: 0.4 });
      for (const [a, b] of [[0.07, 0.40], [0.48, 0.92]]) { T.box(k * lw / 2, h * a, 0.065, lw - 0.16, h * (b - a), 0.02, lin(c, 1.18), M0); face(k * lw / 2 - (lw - 0.30) / 2, k * lw / 2 + (lw - 0.30) / 2, h * a + 0.07, h * b - 0.07, 0.085, lin(c, 0.72), M0); } for (let i = 0; i < 4; i++) T.ball(k * lw * 0.88, h * (0.12 + i * 0.25), 0.075, 0.024, '#f0c04a', M0, 1, 1, 0.6, 6, 4); T.pop();
    }
    for (const s of [-1, 1]) T.box(x + s * (w / 2 + 0.03), y, 0.05, 0.08, h, 0.12, t, { d: 0.4 }); T.box(x, y + h, 0.05, w + 0.14, 0.10, 0.14, t, { d: 0.3 });
  }
  // the way into a house: a niche in the wall with two steps, doors, coloured glass in the arch, a lamp at its side. ENTRY: what the wall has to leave open for it
  const ENTRY = x => [x - 0.58, x + 0.58, 0, 3.10];
  function entry(x, c, t, dc, ajar, light) {
    arch(x - 0.58, x + 0.58, 2.36, 3.10, 'round', c, t, { th: 0.42, r: 0.055 }); T.box(x, 0, -0.21, 1.16, 0.18, 0.42, SLAB, { d: 0.7 }); T.box(x, 0.18, -0.30, 1.16, 0.18, 0.24, SLAB, { d: 0.7 });
    inset(-0.42, () => { doors(x, 0.36, 1.08, 1.92, dc, t, ajar); face(x - 0.58, x + 0.58, 2.36, 3.0, 0.004, '#4a2a22', M0); K.fanlight(T, x, 2.40, 0.01, 1.0, t); }); if (light) lamp(x + light * 0.86, 2.25);
  }
  // shutters of a shop that has gone home
  function roller(x0, x1, y0, y1, c, t) { const n = Math.round((y1 - y0) / 0.13), cx = (x0 + x1) / 2, w = x1 - x0; face(x0, x1, y0, y1, 0.02, c, { d: 0.9 }); for (let i = 0; i < n; i++) face(x0 + 0.03, x1 - 0.03, y0 + (i + 0.55) * (y1 - y0) / n, y0 + (i + 1) * (y1 - y0) / n, 0.03, lin(c, 0.72), N0); for (const s of [x0 - 0.05, x1 + 0.05]) T.box(s, y0, 0.04, 0.12, y1 - y0, 0.13, t, { d: 0.6 }); T.box(cx, y1, 0.11, w + 0.24, 0.27, 0.26, lin(c, 0.8), { d: 0.4 }); T.box(cx, y0, 0.05, w, 0.07, 0.07, lin(c, 0.5), M0); for (const s of [-0.3, 0.3]) T.box(cx + s * w, y0 + 0.02, 0.09, 0.10, 0.13, 0.05, '#d9a23a', M0); }
  // the old way: planks slid in one by one, a bar across
  function planks(x0, x1, y0, y1, c, t) { const n = Math.round((x1 - x0) / 0.26), w = (x1 - x0) / n; for (let i = 0; i < n; i++) T.box(x0 + (i + 0.5) * w, y0, 0.02 + (i % 2) * 0.014, w - 0.012, y1 - y0, 0.05, lin(c, 0.86 + 0.24 * ((i * 7) % 5) / 5), { d: 0.7 }); T.box((x0 + x1) / 2, y0 + (y1 - y0) * 0.42, 0.075, x1 - x0, 0.09, 0.05, lin(c, 0.55), M0); T.box((x0 + x1) / 2, y0 + (y1 - y0) * 0.42 - 0.05, 0.11, 0.13, 0.17, 0.06, '#d9a23a', M0); for (const s of [x0 - 0.05, x1 + 0.05]) T.box(s, y0, 0.04, 0.12, y1 - y0, 0.13, t, { d: 0.6 }); T.box((x0 + x1) / 2, y1, 0.05, x1 - x0 + 0.34, 0.14, 0.17, t, { d: 0.4 }); }
  // a painted board, its top leaning out over the lane so that it can be read from below
  function board(n, x, y, w, z, frame) { const r = PIC[n], h = w * r[3] / r[2]; for (const s of [T, A]) s.push().move(x, y, (z || 0) + 0.07).rx(0.13); T.box(0, -0.05, 0, w + 0.12, h + 0.10, 0.07, frame || '#4a231a', M0); pic(n, -w / 2, 0, w / 2, h, 0.045, null, { d: 0, g: 0.4 }); T.pop(); A.pop(); return h; }
  // a short striped awning on two struts, its edge cut in scallops
  function awning(x0, x1, y1, y0, d, ca, cb) {
    const w = x1 - x0, n = Math.max(6, Math.round(w / 0.30)), a = lin(ca), b = lin(cb); for (let i = 0; i < n; i++) { const p = x0 + w * i / n, q = x0 + w * (i + 1) / n, m = (p + q) / 2, c = i % 2 ? b : a; T.quad([p, y0, d], [q, y0, d], [q, y1, 0.03], [p, y1, 0.03], c, { ink: 0, d: 0, w: 0.012 }); T.quad([p, y0 - 0.13, d + 0.004], [q, y0 - 0.13, d + 0.004], [q, y0, d + 0.004], [p, y0, d + 0.004], c, { ink: 0, d: 0, w: 0.02 }); T.quad([m - w / n * 0.30, y0 - 0.20, d + 0.004], [m + w / n * 0.30, y0 - 0.20, d + 0.004], [q, y0 - 0.13, d + 0.004], [p, y0 - 0.13, d + 0.004], c, { ink: 0, d: 0, w: 0.02 }); }
    T.box((x0 + x1) / 2, y0 - 0.012, d, w, 0.025, 0.025, lin(ca, 0.4), N0); for (const x of [x0 + 0.04, x1 - 0.04]) T.bar(x, y0 - 0.42, 0.03, x, y0, d - 0.02, 0.018, '#4a2a1e', 5, M0);
  }
  const bulb = (x, y, z, top) => { T.bar(x, y, z, x, top, z, 0.007, '#231a22', 3, M0); T.ball(x, y - 0.05, z, 0.055, '#ffe6a0', { d: 0, g: 6 }, 1, 1.25, 1, 7, 5); T.lathe(x, y, z, [[0.13, 0], [0.05, 0.07], [0, 0.08]], '#2f6a5a', 9, M0); K.light(T, x, y - 0.05, z, { r: 4.5, k: 0.38, halo: 0.42 }); };
  // a lamp on an iron arm by a door
  const lamp = (x, y) => { T.tube([[x, y, 0.02], [x, y + 0.20, 0.10], [x, y + 0.22, 0.26], [x, y + 0.10, 0.34]], 0.016, IRON, 5, M0); T.lathe(x, y - 0.20, 0.34, [[0.05, 0], [0.095, 0.05], [0.115, 0.22], [0.13, 0.24], [0.04, 0.32], [0, 0.35]], IRON, 6, M0); T.lathe(x, y - 0.17, 0.34, [[0.095, 0.02], [0.122, 0.17]], '#ffe6a0', 6, { d: 0, g: 5 }); K.light(T, x, y - 0.06, 0.34, { r: 5, k: 0.42, halo: 0.6 }); };
  const meter = (x, y) => { T.box(x, y, 0.07, 0.30, 0.40, 0.14, '#7f929a', { d: 0.4 }); face(x - 0.09, x + 0.09, y + 0.18, y + 0.32, 0.15, '#dfeaea', M0); T.bar(x, y + 0.4, 0.05, x, y + 1.0, 0.05, 0.016, '#231a22', 4, M0); };
  const pipe = (x, y0, y1, c) => { T.bar(x, y0, 0.08, x, y1, 0.08, 0.05, c, 7, { d: 0.6 }); for (let y = y0 + 0.4; y < y1; y += 1.15) T.box(x, y, 0.05, 0.18, 0.05, 0.12, lin(c, 0.7), M0); };

  // ------------------------------------------------------------------ upstairs
  // A tall window down to the floor. o: shut, trim, fan (a half round of coloured glass) or hood, open (how far the leaves are thrown back, [left, right]), curtain, rail (a small iron one in front)
  function french(x, y, w, h, o) {
    const t = o.trim || CREAM, c = o.shut || GREEN, op = o.open || [0, 0], any = op[0] + op[1] > 0; face(x - w / 2, x + w / 2, y, y + h, 0.012, '#3a1c16', { d: 0, g: 0.6 });
    if (any) { face(x - w / 2 + 0.04, x + w / 2 - 0.04, y + 0.03, y + h * 0.66, 0.02, K.pick(['#c9702c', '#b8602a', '#d98a3a']), { ink: 0, d: 0, g: 1.1 }); if (o.curtain) for (const s of [-1, 1]) face(s < 0 ? x - w / 2 : x + w * 0.22, s < 0 ? x - w * 0.22 : x + w / 2, y + 0.03, y + h - 0.03, 0.028, o.curtain, { ink: 0, d: 0, g: 0.6 }); }
    for (const s of [-1, 1]) { T.push().move(x + s * w / 2, y, 0.03).ry(s < 0 ? -op[0] : op[1]); K.louvre(T, -s * w / 4, 0, 0, w / 2 - 0.02, h, c); T.pop(); }
    for (const s of [-1, 1]) T.box(x + s * (w / 2 + 0.045), y - 0.02, 0.04, 0.09, h + 0.06, 0.12, t, { d: 0.2 }); T.box(x, y + h, 0.05, w + 0.20, 0.09, 0.15, t, { d: 0.1 }); T.box(x, y - 0.09, 0.06, w + 0.26, 0.08, 0.18, t, { d: 0.4 });
    if (o.fan) K.fanlight(T, x, y + h + 0.09, 0.02, w - 0.06, t); else if (o.hood) { T.box(x, y + h + 0.28, 0.17, w + 0.36, 0.08, 0.40, t, { d: 0.4 }); for (const s of [-1, 1]) T.box(x + s * (w / 2 + 0.06), y + h + 0.09, 0.08, 0.09, 0.19, 0.16, t, { d: 0.2 }); }
    if (o.rail) { ironwork(x - w / 2 - 0.10, x + w / 2 + 0.10, y, 0.24, 0.70, o.rail, IRON); for (const s of [-1, 1]) T.bar(x + s * (w / 2 + 0.10), y + 0.68, 0.0, x + s * (w / 2 + 0.10), y + 0.68, 0.24, 0.020, IRON, 4, M0); }
  }
  // one run of railing, from the sheet, between a floor bar and a hand rail
  function ironwork(x0, x1, y, z, h, n, c) { const m = Math.max(1, Math.round((x1 - x0) / (h * 2.05))), col = lin(c), w = (x1 - x0) / m; for (let i = 0; i < m; i++) pic(n, x0 + i * w, y + 0.03, x0 + (i + 1) * w, y + h - 0.02, z, col, { d: 0 }); T.box((x0 + x1) / 2, y + h - 0.03, z, x1 - x0 + 0.03, 0.06, 0.07, c, M0); T.box((x0 + x1) / 2, y + 0.01, z, x1 - x0, 0.035, 0.05, c, M0); }
  // A balcony along the front. o: d (depth), rail (iron1, iron2, wood), col, trim, roof (colour of the tin over it), lace, hold (where its brackets are, so that they keep clear of the signs)
  function gallery(x0, x1, y, o) {
    const d = o.d || 0.95, cx = (x0 + x1) / 2, w = x1 - x0, t = o.trim || CREAM, c = o.col || IRON, h = 0.96, n = Math.max(1, Math.round(w / 1.6));
    T.box(cx, y - 0.13, d / 2, w, 0.13, d, t, { d: 0.4 }); T.box(cx, y - 0.05, d / 2 + 0.03, w + 0.06, 0.06, d + 0.04, t, { d: 0.2 });
    for (const x of o.hold || Array.from({ length: n + 1 }, (_, i) => lerp(x0 + 0.12, x1 - 0.12, i / n))) { const p = []; T.tube([[x, y - 0.14, d - 0.10], [x, y - 0.30, d * 0.62], [x, y - 0.52, d * 0.22], [x, y - 0.86, 0.03]], [0.034, 0.03, 0.03, 0.04], c, 6, M0); for (let k = 0; k <= 9; k++) { const a = k / 9 * TAU; p.push([x, y - 0.32 + Math.sin(a) * 0.11, d * 0.27 + Math.cos(a) * 0.12]); } T.tube(p, 0.018, c, 4, M0); }
    ironwork(x0 + 0.03, x1 - 0.03, y, d - 0.03, h, o.rail || 'iron1', c); for (const s of [x0 + 0.03, x1 - 0.03]) at(s, d - 0.03, PI / 2, () => ironwork(0, d - 0.03, y, 0, h, o.rail || 'iron1', c));
    for (let i = 0; i <= n; i++) { const x = lerp(x0 + 0.03, x1 - 0.03, i / n); T.box(x, y, d - 0.03, 0.07, o.roof ? 2.16 : h + 0.04, 0.07, c, M0); if (!o.roof) T.ball(x, y + h + 0.09, d - 0.03, 0.05, c, M0, 1, 1, 1, 6, 5); }
    if (o.roof) { const m = Math.round(w / 0.17), a = lin(o.roof), b = lin(o.roof, 0.78), e = 0.16; for (let i = 0; i < m; i++) { const p = x0 - 0.1 + (w + 0.2) * i / m, q = x0 - 0.1 + (w + 0.2) * (i + 1) / m; T.quad([p, y + 2.10, d + e], [q, y + 2.10, d + e], [q, y + 2.46, 0.03], [p, y + 2.46, 0.03], K.rng() < 0.06 ? lin('#b0603c') : i % 2 ? b : a, { ink: 0, d: 0.3 }); } T.box(cx, y + 2.06, d + e, w + 0.2, 0.045, 0.04, lin(o.roof, 0.5), N0); const k = Math.max(1, Math.round(w / 1.15)); for (let i = 0; i < k; i++) pic('fringe', x0 + w * i / k, y + 1.84, x0 + w * (i + 1) / k, y + 2.09, d + 0.02, lin(o.lace || t), { d: 0 }); }
  }
  // the women's window: a closed box of lattice and louvres hung on the wall, with a little curved roof
  function bay(x, y, w, h, d, c, t) {
    for (let i = 0; i < 4; i++) T.box(x, y - 0.12 * (i + 1), (d - i * d * 0.2) / 2, w - i * w * 0.17, 0.12, d - i * d * 0.2, lin(c, 1.1 - i * 0.12), { d: 0.2 });
    T.box(x, y, d / 2, w, h, d, c, { d: 0.3 }); K.jali(T, x, y + h * 0.40, d, w - 0.34, h * 0.50, { trim: t }); for (const s of [-1, 1]) face(x + s * w / 4 - w * 0.19, x + s * w / 4 + w * 0.19, y + 0.10, y + h * 0.30, d + 0.012, lin(c, 0.7), M0);
    for (const s of [-1, 1]) at(x + s * w / 2, d / 2, s * PI / 2, () => K.louvre(T, 0, y + h * 0.36, 0, d - 0.16, h * 0.54, c));
    const e = 0.14, n = 8, yy = q => y + h + 0.16 * Math.sin(PI * q); for (let i = 0; i < n; i++) { const p = i / n, q = (i + 1) / n, a = x - w / 2 - e, m = w + e * 2; T.quad([a + p * m, yy(p), d + e], [a + q * m, yy(q), d + e], [a + q * m, yy(q) + 0.26, 0.02], [a + p * m, yy(p) + 0.26, 0.02], i % 2 ? '#c8452c' : '#b03a26', { ink: 0, d: 0.3 }); T.quad([a + p * m, yy(p) - 0.09, d + e], [a + q * m, yy(q) - 0.09, d + e], [a + q * m, yy(q), d + e], [a + p * m, yy(p), d + e], t, N0); }
    for (let i = 0; i < n; i++) { const p = i / n, q = (i + 1) / n, a = x - w / 2 - e, m = w + e * 2; T.quad([a + p * m, yy(p) + 0.23, 0.02], [a + q * m, yy(q) + 0.23, 0.02], [a + q * m, yy(q) - 0.03, d + e], [a + p * m, yy(p) - 0.03, d + e], lin(c, 0.8), N0); const u = U.clamp(a + p * m, x - w / 2, x + w / 2), v = U.clamp(a + q * m, x - w / 2, x + w / 2); if (v > u) T.quad([u, y + h, d - 0.01], [v, y + h, d - 0.01], [v, yy(q) + 0.05, d - 0.01], [u, yy(p) + 0.05, d - 0.01], lin(c, 0.9), N0); }
    for (const s of [-1, 1]) { const u = x + s * (w / 2 + e), lo = [[u, y + h - 0.09, d + e], [u, y + h + 0.17, 0.02]], hi = [[u, y + h + 0.26, 0.02], [u, y + h, d + e]]; if (s > 0) T.quad(lo[0], lo[1], hi[0], hi[1], t, N0); else T.quad(lo[1], lo[0], hi[1], hi[0], t, N0); } urn(x, y + h + 0.36, d * 0.5, 0.5, '#ffc52a');
  }
  const wash = (x0, x1, y, z, n, l) => { for (let i = 0; i < n; i++) { const c = K.pick(K.SARI), w = (x1 - x0) / n; K.cloth(T, x0 + (i + 0.5) * w, y, z, w * K.R(0.62, 0.86), (l || 0.9) * K.R(0.7, 1.1), c[0], K.rng() < 0.7 ? c[1] : null); } };
  // on the roofs: a line of washing between two poles, the little room the stairs come up into, an aerial, flower pots along the edge
  const airing = (x0, x1, y, z, n) => { for (const x of [x0, x1]) T.bar(x, y, z, x, y + 1.95, z, 0.028, '#8a5a34', 5, M0); cable([x0, y + 1.9, z], [x1, y + 1.9, z], 0.08, 0.011, '#fff0cd'); wash(x0 + 0.1, x1 - 0.1, y + 1.86, z, n, 1.0); };
  function hut(x, y, z, w, c, t, tank) { const h = 2.25, d = 2.2; T.box(x, y, z - d / 2, w, h, d, c, { d: 0.9 }); T.box(x, y + h, z - d / 2 + 0.06, w + 0.3, 0.12, d + 0.3, t, { d: 0.4 }); face(x - 0.42, x + 0.42, y, y + 1.85, z + 0.012, '#3a1c16', { d: 0, g: 0.5 }); T.push().move(x - 0.42, y, z + 0.02).ry(-1.2); T.box(0.42, 0.02, 0.02, 0.82, 1.8, 0.05, GREEN, { d: 0.3 }); T.pop(); if (tank) K.tank(T, x + w * 0.16, y + h + 0.12, z - d / 2, 1.0, tank); }
  const aerial = (x, y, z, h) => { T.bar(x, y, z, x, y + h, z, 0.02, '#4a4a5a', 4, M0); for (let i = 0; i < 5; i++) T.bar(x - 0.34 + i * 0.05, y + h - 0.08 - i * 0.02, z - 0.35 + i * 0.17, x + 0.34 - i * 0.05, y + h - 0.08 - i * 0.02, z - 0.35 + i * 0.17, 0.010, '#4a4a5a', 3, M0); T.bar(x, y + h - 0.12, z - 0.4, x, y + h - 0.12, z + 0.4, 0.012, '#4a4a5a', 3, M0); };
  const potted = (xs, y, z) => xs.forEach((x, i) => K.pot(x, y, z, K.R(1.0, 1.2), 'leaf', ['pink', 'bloom', null, 'pink', 'sonalu'][i % 5])), garden = (x0, x1, y, n, z) => { for (let i = 0; i < n; i++) K.pot(lerp(x0, x1, n > 1 ? i / (n - 1) : 0.5) + K.R(-0.12, 0.12), y, z == null ? -0.06 : z, K.R(1.0, 1.35), K.pick(['leaf', 'mango', 'leaf']), ['pink', 'bloom', null, 'pink', 'sonalu'][i % 5]); };

  // ------------------------------------------------------------------ goods
  const sack = (x, y, z, s, c) => { T.lathe(x, y, z, [[0.20 * s, 0], [0.27 * s, 0.06 * s], [0.27 * s, 0.28 * s], [0.24 * s, 0.36 * s], [0.285 * s, 0.38 * s], [0.285 * s, 0.43 * s], [0.22 * s, 0.43 * s]], '#dcc095', 10, { d: 0.3 }); T.lathe(x, y, z, [[0.24 * s, 0.41 * s], [0.12 * s, 0.57 * s], [0, 0.68 * s]], c, 10, { d: 0, g: 0.3 }); };
  // a biryani cook's pot, big enough to hide in, tied up in red cloth
  const degh = (x, y, z, s) => { T.lathe(x, y, z, [[0.20 * s, 0], [0.42 * s, 0.05 * s], [0.54 * s, 0.20 * s], [0.55 * s, 0.34 * s]], '#aab4bc', 16, { d: 0.4 }); T.lathe(x, y, z, [[0.60 * s, 0.27 * s], [0.62 * s, 0.33 * s], [0.57 * s, 0.46 * s], [0.45 * s, 0.60 * s], [0.48 * s, 0.67 * s]], '#dc1f2e', 16, M0); for (let i = 0; i < 9; i++) { const a = 0.3 + i / 9 * PI; T.bar(x + Math.cos(a) * 0.61 * s, y + 0.30 * s, z + Math.sin(a) * 0.61 * s, x + Math.cos(a) * 0.46 * s, y + 0.60 * s, z + Math.sin(a) * 0.46 * s, 0.014 * s, '#8f1220', 3, M0); } T.lathe(x, y, z, [[0.49 * s, 0.66 * s], [0.51 * s, 0.69 * s], [0.46 * s, 0.73 * s], [0.16 * s, 0.81 * s], [0.05 * s, 0.82 * s], [0.06 * s, 0.87 * s], [0, 0.89 * s]], '#e6edf0', 16, M0); };
  const jar = (x, y, z, s, c, lid) => { T.cyl(x, y, z, 0.085 * s, 0.085 * s, 0.20 * s, c, 8, { d: 0, g: 0.3 }); T.cyl(x, y + 0.20 * s, z, 0.09 * s, 0.075 * s, 0.045 * s, lid || '#e2302c', 8, M0); };
  const SWEET = ['#e8412c', '#ffc52a', '#2f8fd0', '#3fae55', '#fff0cd', '#e8508f', '#ff8a2a', '#7a4fc0'];
  // shelves against the back of a shop, with packets or jars on them
  const shelves = (x0, x1, y, z, n, jars) => { for (let r = 0; r < n; r++) { const yy = y + r * 0.42, m = Math.round((x1 - x0) / 0.19); T.box((x0 + x1) / 2, yy, z + 0.12, x1 - x0, 0.04, 0.24, '#8a4f28', M0); for (let i = 0; i < m; i++) { const x = x0 + (i + 0.5) * (x1 - x0) / m; if (jars) jar(x, yy + 0.04, z + 0.12, 1, K.pick(['#ffb84a', '#e8632c', '#ffe08a', '#9fc44a', '#c9682c']), K.pick(['#e2302c', '#2f7fd0', '#ffc52a'])); else T.box(x, yy + 0.04, z + 0.12, 0.14, K.R(0.16, 0.30), 0.10, K.pick(SWEET), { d: 0, g: 0.35 }); } } };
  // a kite from the sheet, hung up by its nose
  const hang = (k, x, y, s, z, a) => { A.push().move(x, y, z).rz(a || 0); pic('kite' + k % 5, -s * 0.465, -s / 2, s * 0.465, s / 2, 0, null, { d: 0, g: 0.3, w: 0.015 }); A.pop(); };
  // natai: the reel a kite flyer holds between his palms
  const reel = (x, y, z, c, a) => { T.push().move(x, y, z).ry(a || 0).rz(PI / 2); T.cyl(0, -0.11, 0, 0.085, 0.085, 0.22, c, 10, M0); for (const s of [-1, 1]) T.cyl(0, s * 0.125 - 0.01, 0, 0.115, 0.115, 0.02, '#e8b96a', 10, M0); T.bar(0, -0.30, 0, 0, 0.30, 0, 0.016, '#a8622c', 5, M0); T.pop(); };
  // folding shutters of a shop, thrown back against the wall on both sides
  const flung = (h, c) => { for (const s of [0, 1]) { const x = h[s] + (s ? 0.29 : -0.29); K.louvre(T, x, h[2] + 0.05, 0.02, 0.40, h[3] - h[2] - 0.12, c); } };
  // An open shop in the hole h of a wall. o: d (depth), c (inside), sill, a, b (awning), sign, sw (its width), sx, shut
  function shop(h, o) {
    const cx = (h[0] + h[1]) / 2, w = h[1] - h[0], z = o.d || 1.3; room(h[0], h[1], h[2], h[3], z, o.c || '#d98f4a', { g: o.g || 0.55 });
    for (const s of [0, 1]) T.box(h[s], h[2] - 0.06, 0.03, 0.11, h[3] - h[2] + 0.12, 0.13, o.post || '#7a3a22', { d: 0.4 }); T.box(cx, h[3], 0.03, w + 0.2, 0.10, 0.14, o.post || '#7a3a22', { d: 0.3 }); T.box(cx, h[2] - 0.08, -0.08, w + 0.20, 0.08, 0.36, o.sill || '#d99a52', { d: 0.3 });
    if (o.shut) flung(h, o.shut); if (o.a) awning(h[0] - 0.16, h[1] + 0.16, 2.80, 2.60, 0.60, o.a, o.b || '#fff3d2'); if (o.sign) board(o.sign, cx + (o.sx || 0), 2.84, o.sw || w + 0.3);
  }

  // ------------------------------------------------------------------ a whole front in one go
  // The storeys above the street. o.up: [what stands in each bay of the first floor], [second], …: f tall window with a fanlight, F the same behind a small rail, h under a hood, o thrown open,
  // G on a balcony (neighbours share one), b lattice bay, j lattice, - nothing. o.pil: pilasters between them; o.gal: what the balcony is like; o.folk: how many on it
  const thrown = () => [[2.7, 2.5], [2.2, 2.8], [0, 2.6], [2.5, 0], [0, 0]][(K.rng() * 5) | 0];
  function floors(o) {
    const x0 = o.x0, x1 = o.x1, t = o.t || CREAM, w = x1 - x0;
    o.up.forEach((row, f) => {
      const y = GF + FH * f, bw = w / row.length, last = f === o.up.length - 1; course(x0, x1, y, t);
      if (o.pil) for (let i = 0; i <= row.length; i++) pilaster(U.clamp(x0 + i * bw, x0 + 0.17, x1 - 0.17), y + 0.08, y + FH - (last ? 0.32 : 0.14), 0.24, t);
      row.forEach((k, i) => {
        const x = x0 + (i + 0.5) * bw, ww = Math.min(0.98, bw * 0.52), cur = K.pick(['#f6d9a0', '#d95f4c', '#7fb8a0', '#f0b84a', '#e88ab0']);
        if (k === 'f' || k === 'F') french(x, y + 0.14, ww, 1.55, { trim: t, shut: o.shut, fan: 1, rail: k === 'F' ? 'iron2' : 0, open: k === 'F' ? thrown() : 0, curtain: cur }); else if (k === 'h') french(x, y + 0.14, ww, 1.74, { trim: t, shut: o.shut, hood: 1 });
        else if (k === 'o') french(x, y + 0.14, ww, 1.74, { trim: t, shut: o.shut, hood: 1, rail: 'iron1', open: [2.5, 2.7], curtain: cur }); else if (k === 'G') french(x, y + 0.08, ww, 1.62, { trim: t, shut: o.shut, fan: !(o.gal && o.gal.roof), open: thrown(), curtain: cur }); else if (k === 'j') K.jali(T, x, y + 0.42, 0.01, ww * 1.15, 1.75, { trim: t }); else if (k === 'b') bay(x, y + 0.42, ww * 1.4, 1.62, 0.62, o.wood || WOOD, t);
      });
      let a = -1; row.concat('-').forEach((k, i) => { if (k === 'G') { if (a < 0) a = i; return; } if (a < 0) return; const g0 = x0 + a * bw + 0.16, g1 = x0 + i * bw - 0.16; gallery(g0, g1, y + 0.02, Object.assign({ trim: t }, o.gal)); lean(g0 + 0.5, g1 - 0.5, y + 0.03, 0.55, o.folk == null ? Math.max(1, Math.round((g1 - g0) / 1.5)) : o.folk); a = -1; });
    });
  }
  // o: x0 x1 n (storeys) c (wall) t (trim) shut base d (depth); down: [[what, share of the width, …], …] along the street: d door, r roller, p planks, s shop, w window behind a grille, j lattice,
  // - nothing; up, pil, gal as above; top: wall, balus, merlon; vine: stucco flowers under the cornice
  function town(o) {
    const { x0, x1, c } = o, t = o.t || CREAM, n = o.up.length + 1, H = GF + FH * (n - 1), w = x1 - x0, d = o.d || 6, sum = o.down.reduce((a, b) => a + b[1], 0), holes = []; let x = x0;
    const bays = o.down.map(b => { const m = w * b[1] / sum, q = { k: b[0], x: x + m / 2, w: m, a: b[2], b: b[3], c: b[4] }; x += m; if (q.k === 's') holes.push(q.h = [q.x - m / 2 + 0.30, q.x + m / 2 - 0.30, 0.58, 2.46]); if (q.k === 'd') holes.push(ENTRY(q.x)); return q; });
    wall(x0, x1, 0, H, c, holes); body(x0, x1, H, d, c); skirt(x0, x1, 0.40, o.base || lin(c, 0.62), holes);
    for (const b of bays) {
      const a = b.x - b.w / 2 + 0.24, e = b.x + b.w / 2 - 0.24; if (b.k === 'd') entry(b.x, c, t, b.a || o.shut || GREEN, b.b, b.c == null ? 1 : b.c); else if (b.k === 'r') roller(a, e, 0.14, 2.46, b.a || '#4f8fae', t); else if (b.k === 'p') planks(a, e, 0.14, 2.42, b.a || '#a8683a', t); else if (b.k === 'j') K.jali(T, b.x, 0.9, 0.01, Math.min(1.3, b.w - 0.5), 1.7, { trim: t });
      else if (b.k === 'w') { const g = Math.min(1.05, b.w - 0.5); french(b.x, 1.0, g, 1.45, { trim: t, shut: o.shut, hood: 1, open: b.a ? [2.6, 2.6] : 0, curtain: '#f6d9a0' }); for (let i = 0; i <= 5; i++) T.box(b.x - g / 2 + i * g / 5, 1.0, 0.13, 0.03, 1.45, 0.03, IRON, M0); for (let i = 0; i < 4; i++) T.box(b.x, 1.08 + i * 0.42, 0.13, g, 0.03, 0.03, IRON, M0); }
      else if (b.k === 's') { shop(b.h, Object.assign({ c: '#d98f4a' }, b.a)); inset(-1.3, () => shelves(b.h[0] + 0.06, b.h[1] - 0.06, 0.95, 0, 3, b.b)); if (b.a.tea) teas(b.x); else for (let i = 0; i < 4; i++) if (i !== b.c) sack(lerp(b.h[0] + 0.3, b.h[1] - 0.3, i / 3), 0.58, -0.30, 0.62, K.pick(['#e0301e', '#ffb01e', '#8a5a2a', '#5f8a3a', '#f3e2b8', '#d98a3a'])); }
    }
    floors(o); cornice(x0, x1, H, t, o.vine); parapet(x0, x1, H + 0.02, o.top || 'wall', c, t, d); return H;
  }

  // ------------------------------------------------------------------ the far side, house by house
  const NORTH = f => at(0, ZF, 0, f);
  // Kusum Villa: three arches to sit under, an iron balcony, roses in stucco
  function villa() {
    const x0 = -20.4, x1 = -13.6, c = '#ec8f86', t = '#fff3dc', cx = -17, bw = 2.2, H = GF + 2 * FH, holes = [-1, 0, 1].map(i => [cx + i * bw - 0.86, cx + i * bw + 0.86, 0, 3.02]);
    wall(x0, x1, 0, H, c, holes); body(x0, x1, H, 6.2, c); for (const h of holes) arch(h[0], h[1], 1.96, 3.02, 'round', c, t, { y0: 0.17, th: FOOT, key: 0, r: 0.055 });
    T.box(cx, 0, -FOOT / 2 - 0.01, x1 - x0 - 0.1, 0.17, FOOT, '#dcc094', { d: 0.8 }); T.box(cx, 0, -FOOT - 0.66, x1 - x0 - 0.1, SIT - 0.08, 1.28, '#b9625a', { d: 1 }); T.box(cx, SIT - 0.08, -FOOT - 0.66, x1 - x0 - 0.1, 0.08, 1.36, SLAB, { d: 0.5 }); inset(-FOOT, () => room(x0 + 0.12, x1 - 0.12, SIT, 3.10, 1.28, '#e07d74', { d: 0.8 }));
    inset(-FOOT - 1.28, () => { doors(cx, SIT, 1.25, 1.98, '#1f7f5e', t, 0.9); for (const s of [-1, 1]) french(cx + s * bw, SIT + 0.30, 0.92, 1.65, { trim: t, shut: '#1f8f6a', fan: 0, hood: 0, open: s < 0 ? [2.6, 2.4] : 0, curtain: '#f6d9a0' }); }); bulb(cx, 2.62, -0.9, 3.1);
    for (let i = 0; i < 4; i++) { const x = U.clamp(cx + (i - 1.5) * bw, x0 + 0.21, x1 - 0.21); pilaster(x, SIT, 3.34, 0.26, t); } pic('kusum', cx - 0.46, 3.10, cx + 0.46, 3.38, 0.03, null, { d: 0 });
    floors({ x0, x1, t, shut: '#1f8f6a', pil: 1, up: [['G', 'G', 'G'], ['F', 'f', 'F']], gal: { rail: 'iron1', hold: [-20.12, -18.1, -15.9, -13.88] }, folk: 4 }); cornice(x0, x1, H, t, 1); parapet(x0, x1, H + 0.02, 'balus', c, t, 6.2); for (const s of [-1, 0, 1]) pic('swag', cx + s * bw - 0.62, GF + FH - 0.62, cx + s * bw + 0.62, GF + FH - 0.10, 0.02, lin(t));
    bricks(0, x0 + 0.62, 1.32, 0.62, 0.86); bricks(3, x1 - 0.95, 5.55, 1.2, 0.50); drip(x0 + 0.9, GF + FH - 0.14, 1.2, 0.9, '#b8625a'); drip(x1 - 0.6, GF - 0.13, 0.8, 0.7, '#b8625a'); blot(0, x1 - 0.5, 1.15, 0.8, 1.0, c, 1.18);
    [[-19.72, 0], [-19.10, 1], [-18.62, 2], [-17.42, 3], [-16.55, 4], [-15.20, 5], [-14.45, 7]].forEach(q => sit(q[1], q[0])); 
    // grandfather has had his stool brought out, and nobody may sit in front of him
    inset(-0.32, () => { T.lathe(-17.98, SIT, -0.80, [[0.20, 0], [0.21, 0.04], [0.13, 0.21], [0.20, 0.38], [0.21, 0.42], [0, 0.43]], '#e0a85a', 12, M0); T.lathe(-17.98, SIT + 0.17, -0.80, [[0.145, 0], [0.145, 0.07]], '#c8322c', 12, M0); who('uncle', 'bench', -17.98, SIT + 0.43, -0.80, 0.15, { shirt: '#fdf8ea', low: '#2f7fb0', exact: 1 }); T.tube([[-17.70, SIT, -0.28], [-17.74, SIT + 0.74, -0.38], [-17.75, SIT + 0.82, -0.42], [-17.76, SIT + 0.80, -0.49]], 0.016, '#7a4020', 6, M0); });
    who('aunty', 'stand', -16.6, SIT, -1.3, -0.2); who('man', 'fold', -15.0, SIT, -1.25, 0.1);
  }

  // the bakarkhani bakery: a clay oven with the fire showing, and a roofed wooden balcony where the family lives
  function bakery() {
    const x0 = -13.6, x1 = -8.2, c = '#3fb8a8', t = '#fff6dc', H = GF + FH, h = [-13.18, -9.86, 0.62, 2.46], ex = -8.98;
    wall(x0, x1, 0, H, c, [h, ENTRY(ex)]); body(x0, x1, H, 6, c); skirt(x0, x1, 0.16, '#2a7f78', [ENTRY(ex)]); shop(h, { d: 1.6, c: '#e8a45c', a: '#e2402c', b: '#fff3d2', sign: 'bakar', sw: 3.55, post: '#8a3a22' }); for (let i = 0; i < 2; i++) pic('tiles', -13.18 + i * 1.66, 0.18, -11.52 + i * 1.66, 0.52, 0.045, null, { d: 0.5 });
    entry(ex, c, t, '#8a3a2a', 0.8, 1);
    // the oven is a clay jar as tall as a boy, its mouth full of embers
    const ox = -12.48, oz = -0.92, m = M0; T.lathe(ox, 0.62, oz, [[0.56, 0], [0.62, 0.20], [0.60, 0.52], [0.46, 0.82], [0.30, 0.94], [0.33, 1.00], [0.24, 1.00]], '#d08a56', 16, { d: 0.4 }); T.ball(ox, 1.02, oz + 0.55, 0.20, '#5a2416', m, 1.15, 1, 0.45, 12, 8); T.ball(ox, 0.99, oz + 0.60, 0.15, '#ff8a1e', { d: 0, g: 3 }, 1.15, 0.9, 0.45, 12, 8); T.ball(ox, 0.95, oz + 0.65, 0.09, '#ffe06a', { d: 0, g: 4 }, 1.1, 0.8, 0.4, 9, 6); T.ball(ox, 1.62, oz, 0.20, '#ff9a2a', { d: 0, g: 3 }, 1, 0.2, 1, 12, 4);
    T.bar(ox + 0.5, 0.66, oz + 0.5, ox + 0.9, 1.95, oz - 0.2, 0.018, '#8a5a34', 5, m); T.box(-10.7, 0.62, -0.75, 1.7, 0.32, 0.55, '#a8622c', { d: 0.3 });
    // breads by the stack, in glass, in baskets, on trays along the sill
    const pile = (x, y, z, n) => { for (let i = 0; i < n; i++) T.cyl(x + K.R(-0.01, 0.01), y + i * 0.032, z, 0.092, 0.088, 0.028, i % 3 ? '#e8a54a' : '#f3c06a', 9, m); };
    for (let i = 0; i < 5; i++) { const x = -11.55 + i * 0.36; T.cyl(x, 0.62, -0.12, 0.155, 0.165, 0.02, '#aab4bc', 12, m); pile(x, 0.64, -0.12, [6, 8, 5, 9, 7][i]); } for (let i = 0; i < 6; i++) pile(-11.35 + i * 0.25, 0.94, -0.72, [7, 9, 6, 8, 10, 7][i]); inset(-1.6, () => shelves(-11.6, -9.95, 1.35, 0, 2, 1)); bulb(-11.2, 2.02, -0.55, 2.46); GG.set.lamp = [-11.9, 1.6, ZF + 0.3];
    who('uncle', 'stand', -11.75, 0.36, -1.05, 0.2, { shirt: '#fff6e0', low: '#c9602c', hard: 1.5 }); who('man', 'fold', -10.35, 0.36, -1.15, -0.2, { shirt: '#ffd23e' });
    floors({ x0, x1, t, shut: '#e2602c', up: [['G', 'G', 'G']], gal: { rail: 'wood', col: '#8a4a2a', roof: '#d2562f', lace: '#fff3da', d: 1.0, hold: [-13.40, -9.66, -8.44] }, folk: 3 }); cornice(x0, x1, H, t); parapet(x0, x1, H + 0.02, 'wall', c, t, 6);
    bricks(1, -13.05, 5.7, 0.62, 0.72); bricks(2, -8.55, 3.1, 0.45, 0.42); blot(1, -9.66, 1.4, 0.4, 0.9, c, 0.86);
    at(0, -2.2, 0, () => hut(-10.0, H, -1.6, 2.2, '#f6cf8a', t, '#2668b0')); garden(-13.2, -11.2, H + RAIL + 0.04, 4); airing(-13.1, -11.4, H, -1.5, 3); who('boy', 'stand', -8.9, H + 0.02, -0.75, 0.1, { hard: 2 });
  }

  // the kite shop, one storey high; on its roof the pigeon loft, and boys with their strings
  function kiteShop() {
    const x0 = -8.2, x1 = -3.6, c = '#ffd467', t = '#d8432c', H = GF, h = [-7.86, -4.72, 0.58, 2.46]; wall(x0, x1, 0, H, c, [h]); body(x0, x1, H, 6, c); skirt(x0, x1, 0.34, '#b8632c');
    shop(h, { d: 1.15, c: '#edbf7c', g: 0.34, a: '#1f6fb8', b: '#fff3d2', sign: 'ghuri', sw: 2.85, sx: 0.02, post: '#1f5f8a' }); for (let r = 0; r < 2; r++) for (let i = 0; i < 6; i++) hang(i * 2 + r * 3, -7.52 + i * 0.49, 1.98 - r * 0.62, 0.54, -1.12, (i % 3 - 1) * 0.10); for (let i = 0; i < 4; i++) hang(i + 1, -7.45 + i * 0.77, 2.16, 0.50, -0.10, (i % 2 ? 1 : -1) * 0.08);
    const th = ['#e8327a', '#ffc52a', '#2f8fd0', '#7a3fc0', '#ff7a1f', '#2fae5a', '#e2302c']; for (let i = 0; i < 7; i++) reel(-7.6 + i * 0.44, 0.70, -0.10, th[i], K.R(-0.4, 0.4)); T.box(-6.3, 0.58, -0.62, 2.9, 0.26, 0.34, '#a8622c', { d: 0.3 }); for (let i = 0; i < 9; i++) T.cyl(-7.6 + i * 0.32, 0.84, -0.62, 0.075, 0.075, 0.15, th[(i * 3) % 7], 9, { d: 0, g: 0.3 }); bulb(-6.3, 2.08, -0.5, 2.46);
    who('man', 'fold', -5.25, 0.34, -0.84, -0.25, { shirt: '#fff6e0', low: '#3a7fc8' }); hang(0, -4.18, 2.45, 0.66, 0.03, 0.1); hang(3, -4.15, 1.72, 0.60, 0.03, -0.12); meter(-3.86, 1.75); bricks(2, -4.15, 0.85, 0.62, 0.52); drip(-8.0, GF - 0.3, 0.4, 0.9, '#b8803a');
    cornice(x0, x1, H, t); parapet(x0, x1, H + 0.02, 'wall', c, t, 6);
    // the loft: a painted coop on legs, twice as tidy as the room its owner sleeps in
    const lx = -7.0, ly = H + 1.05, lz = -2.1, m = M0; for (const sx of [-1, 1]) for (const sz of [-1, 1]) T.bar(lx + sx * 0.78, H, lz + sz * 0.34, lx + sx * 0.78, ly, lz + sz * 0.34, 0.04, '#7a4a2a', 5, m); T.box(lx, ly, lz, 1.8, 1.12, 0.86, '#1f9fae', { d: 0.2 }); for (let r = 0; r < 2; r++) { T.box(lx, ly + 0.05 + r * 0.54, lz + 0.52, 1.86, 0.04, 0.24, '#ffd23e', m); for (let i = 0; i < 4; i++) { const x = lx - 0.66 + i * 0.44; face(x - 0.13, x + 0.13, ly + 0.10 + r * 0.54, ly + 0.34 + r * 0.54, lz + 0.445, '#2b1a2c', m); T.ball(x, ly + 0.34 + r * 0.54, lz + 0.44, 0.13, '#2b1a2c', m, 1, 0.8, 0.06, 10, 6); T.box(x + 0.22, ly + 0.05 + r * 0.54, lz + 0.44, 0.05, 0.48, 0.04, '#fff3d2', m); } }
    for (const s of [-1, 1]) T.quad([lx - 1.04, ly + 1.06, lz + s * 0.62], [lx + 1.04, ly + 1.06, lz + s * 0.62], [lx + 1.04, ly + 1.52, lz], [lx - 1.04, ly + 1.52, lz], s > 0 ? '#e2402c' : '#b8321f', { d: 0.2 }); for (const s of [-1, 1]) T.quad([lx + s * 0.9, ly + 1.10, lz + 0.42], [lx + s * 0.9, ly + 1.10, lz - 0.42], [lx + s * 0.9, ly + 1.48, lz], [lx + s * 0.9, ly + 1.48, lz], '#1f9fae', m);
    K.bamboo(T, [lx + 1.35, H, lz - 0.2], [lx + 1.42, H + 4.1, lz - 0.2], 0.035); for (const y of [3.0, 3.7]) T.bar(lx + 0.85, H + y, lz - 0.2, lx + 1.95, H + y, lz - 0.2, 0.022, '#a8622c', 5, m); K.cloth(T, lx + 1.66, H + 4.08, lz - 0.2, 0.42, 0.34, '#e2302c', null);
    DOVES = [[lx - 0.6, ly + 0.09, lz + 0.56, 0.3], [lx + 0.18, ly + 0.09, lz + 0.56, -0.4], [lx + 0.62, ly + 0.63, lz + 0.56, 0.2], [lx - 0.3, ly + 1.53, lz, 0], [lx + 0.25, ly + 1.53, lz, 2.6], [lx + 1.05, H + 3.72, lz - 0.2, 0.4], [lx + 1.75, H + 3.02, lz - 0.2, -0.5], [-4.6, H + RAIL + 0.03, -0.06, 0.2], [-4.32, H + RAIL + 0.03, -0.06, -0.8]].map(q => { const p = world(q[0], q[1], q[2]); return [p[0], p[1], p[2], q[3]]; });
    airing(-5.55, -3.95, H, -2.3, 3); garden(-6.1, -4.9, H + RAIL + 0.04, 2); aerial(-4.0, H, -4.4, 2.6);
    who('boy', 'stand', -5.35, H + 0.02, -0.95, -0.1, { hard: 2, shirt: '#ff7a1f' }); who('braids', 'stand', -4.55, H + 0.02, -0.80, -0.2);
  }

  // the big ochre house in the middle: pillars, a scalloped door, a crest on its gable. The score hangs beside the door
  const DEEP = 1.05;
  function mansion() {
    const x0 = -3.58, x1 = 3.58, c = '#f0a83c', t = '#fff4da', H = GF + FH, g = [-0.86, 0.86, 0, 3.24]; rowak(x0, x1, '#c9803c', [[-0.98, 0.98]], DEEP);
    inset(-DEEP, () => {
      wall(x0, x1, 0, H, c, [g]); body(x0, x1, H, 6, c); arch(g[0], g[1], 2.30, 3.24, 'foil', c, t, { y0: SIT, th: 0.45, r: 0.07 }); T.box(0, 0, -0.22, 1.72, SIT, 0.45, SLAB, { d: 0.5 }); inset(-0.45, () => { doors(0, SIT, 1.5, 1.78, '#1f6f8a', t, 0.75); face(-0.86, 0.86, 2.38, 3.24, 0.004, '#4a2a22', M0); K.fanlight(T, 0, 2.48, 0.01, 1.3, t); });
      for (const s of [-1, 1]) { pilaster(s * 1.24, SIT, 3.36, 0.30, t); pilaster(s * 3.36, SIT, 3.36, 0.30, t); lamp(s * 0.98 + s * 0.05, 2.02); }
      french(2.32, 0.98, 1.0, 1.42, { trim: t, shut: '#1f7f9a', hood: 1, open: [2.6, 2.7], curtain: '#7fb8a0' }); stuck('noball', 2.31, 3.02, 1.62, 0.0);
      floors({ x0, x1, t, shut: '#1f7f9a', pil: 1, up: [['F', 'G', 'G', 'F']], gal: { rail: 'iron2', d: 1.0, hold: [-1.24, 1.24] }, folk: 3 }); cornice(x0, x1, H, t, 1);
      parapet(x0, -1.86, H + 0.02, 'balus', c, t, 6); parapet(1.86, x1, H + 0.02, 'balus', c, t, 6); gable(0, H + 0.08, 3.3, 1.45, c, t); pic('crest', -0.72, H + 0.16, 0.72, H + 1.36, 0.035, lin(t), { d: 0 }); D.box(0, H, -5.9, 3.8, 0.7, 0.16, c, { d: 1 });
      for (const s of [-1, 1]) pic('swag', s * 2.68 - 0.6, H - 0.88, s * 2.68 + 0.6, H - 0.34, 0.022, lin(t)); bricks(1, 1.62, 4.05, 0.55, 0.66); bricks(3, -3.0, 1.18, 0.9, 0.42); bricks(2, 3.2, 1.3, 0.42, 0.55); blot(1, -2.0, 1.1, 1.1, 0.8, c, 1.16); drip(3.0, GF - 0.13, 0.9, 0.8, '#b8702c'); drip(-2.6, H - 0.34, 1.3, 1.0, '#c98232');
      hut(2.4, H, -3.0, 1.9, '#ffe2a0', t, '#2f3550'); potted([-3.09, -2.35], H + RAIL - 0.01, -0.09);
    });
    [[-3.22, 1], [-2.66, 0], [-1.98, 2], [-1.42, 7], [1.42, 4], [2.02, 6], [2.58, 8], [3.20, 5]].forEach(q => sit(q[1], q[0])); who('uncle', 'fold', 0.55, 0.4, -0.52, -0.25, { hard: 1.2, shirt: '#fdf8ea', low: '#3a7fc8' }); who('scarf', 'stand', -0.35, SIT, -1.15, 0.15);
  }

  // the slit between two houses, shut off by an iron gate; washing hangs across it, and at its far end somebody's lamp
  function slit() {
    const a = 3.62, b = 5.38, m = (a + b) / 2, c = '#e8c08a'; for (const x of [a + 0.13, b - 0.13]) { T.box(x, 0, -0.16, 0.26, 2.72, 0.32, c, { d: 0.9 }); T.box(x, 2.72, -0.16, 0.36, 0.12, 0.44, CREAM, { d: 0.3 }); urn(x, 2.84, -0.16, 0.7, CREAM); } T.box(m, 0, -0.16, b - a, 0.10, 0.36, SLAB, { d: 0.6 });
    for (let i = 0; i <= 10; i++) { const u = i / 10, x = lerp(a + 0.30, b - 0.30, u), y = 2.02 + 0.34 * Math.sin(PI * u); T.bar(x, 0.10, -0.12, x, y, -0.12, 0.018, IRON, 5, M0); T.ball(x, y + 0.04, -0.12, 0.035, '#ffc52a', M0, 1, 1.6, 1, 5, 4); } for (const y of [0.22, 1.12, 1.98]) T.box(m, y, -0.12, b - a - 0.5, 0.05, 0.05, IRON, M0); pic('iron2', a + 0.3, 1.16, b - 0.3, 1.98, -0.10, lin(IRON), { d: 0 });
    who('crop', 'stand', m - 0.3, 0.1, -0.62, 0.1);
    for (const q of [[4.6, -1.6, 3], [5.3, -3.6, 3], [3.9, -5.2, 3], [6.2, -8.0, 3]]) { cable([a - 0.1, q[0] + 0.05, q[1]], [b + 0.1, q[0] + 0.05, q[1]], 0.06, 0.010, '#fff0cd'); wash(a + 0.05, b - 0.05, q[0], q[1], q[2], 0.95); }
    bulb(m, 2.9, -2.4, 3.5); bulb(m, 2.9, -6.4, 3.6); D.box(m, 0, -20, 2.4, 7, 0.4, '#ffd98a', { d: 0.6 }); face(m - 0.5, m + 0.5, 0, 2.1, -19.78, '#ffb04a', { d: 0, g: 1.4, ink: 0 }); T.box(b - 0.35, 0, -2.0, 0.5, 0.5, 0.8, '#a8622c', { d: 0.4 }); K.basket(T, b - 0.35, 0.5, -2.0, 0.26, '#8fc43a');
  }

  // the spice merchant's narrow house, three storeys, with a fig tree that has found a crack to live in; the paan seller has the corner of it
  function spiceHouse() {
    const x0 = 5.42, x1 = 9.6, c = '#cf5f41', t = '#ffe9bf', H = GF + 2 * FH, h = [5.76, 8.12, 0.52, 2.46], q = [8.50, 9.36, 1.02, 2.20]; wall(x0, x1, 0, H, c, [h, q]); body(x0, x1, H, 6, c); skirt(x0, x1, 0.40, '#8a3a2a');
    shop(h, { d: 1.3, c: '#d99a4a', a: '#2f9a4a', b: '#ffe9a0', sign: 'mosla', sw: 2.55, post: '#6a2f1c' }); inset(-1.3, () => shelves(5.85, 8.05, 1.30, 0, 3, 1));
    const SP = ['#e0301e', '#ffb41e', '#8a5a2a', '#6f9a3a', '#c9682c', '#f3dfae', '#2f2434', '#e8632c']; for (let i = 0; i < 4; i++) { sack(6.05 + i * 0.58, 0.52, -0.22, 0.95, SP[i]); sack(6.22 + i * 0.54, 0.62, -0.72, 0.95, SP[i + 4]); } T.bar(7.9, 2.46, -0.35, 7.9, 1.95, -0.35, 0.008, '#4a4a5a', 3, M0); T.bar(7.62, 1.95, -0.35, 8.05, 1.95, -0.35, 0.014, '#d9a23a', 5, M0); for (const s of [7.64, 8.03]) { for (const e of [-0.08, 0.08]) T.bar(s, 1.95, -0.35, s + e, 1.66, -0.35, 0.005, '#4a4a5a', 3, M0); T.cyl(s, 1.64, -0.35, 0.06, 0.10, 0.03, '#d9a23a', 9, M0); }
    bulb(6.5, 2.05, -0.5, 2.46); who('man', 'fold', 7.2, 0.32, -1.02, 0.1, { shirt: '#f6f0dc', low: '#5a3a7a' });
    // the paan box: betel leaves in rows, brass, sweet packets on strings, a mirror so that he can see who is coming
    room(q[0], q[1], q[2], q[3], 0.8, '#1f8a5a', { g: 0.5 }); for (const s of [q[0] - 0.03, q[1] + 0.03]) T.box(s, 0.98, 0.04, 0.09, 1.30, 0.14, '#ffc52a', M0); T.box(8.93, 0.92, 0.05, 1.06, 0.10, 0.46, '#c23a2a', { d: 0.1 }); face(8.44, 9.42, 0.42, 0.90, 0.02, '#ffc52a', { d: 0.3 }); for (let i = 0; i < 3; i++) { const x = 8.60 + i * 0.33; T.quad([x - 0.13, 0.66, 0.03], [x, 0.48, 0.03], [x + 0.13, 0.66, 0.03], [x, 0.84, 0.03], i % 2 ? '#1f8a5a' : '#c23a2a', N0); }
    for (let i = 0; i < 5; i++) T.ball(8.62 + i * 0.07, 1.05 + i * 0.012, 0.12, 0.085, i % 2 ? '#4fae4a' : '#3f9a42', M0, 1.1, 0.22, 1.2, 8, 4); T.lathe(9.20, 1.02, 0.10, [[0.05, 0], [0.09, 0.04], [0.09, 0.10], [0.07, 0.13]], '#e8b23a', 10, M0); for (let i = 0; i < 6; i++) face(8.52 + i * 0.145, 8.63 + i * 0.145, 1.86, 2.18, 0.02, SWEET[i], { ink: 0, d: 0, g: 0.3 }); board('paan', 8.93, 2.42, 1.30, 0); who('uncle', 'fold', 8.93, 0.36, -0.44, 0.05, { shirt: '#ff8a2a' });
    floors({ x0, x1, t, shut: '#1f7f5e', up: [['b', 'F'], ['h', 'o']] }); cornice(x0, x1, H, t); parapet(x0, x1, H + 0.02, 'wall', c, t, 6); bricks(0, 7.55, 3.95, 0.9, 0.62); bricks(1, 9.18, 5.5, 0.66, 1.0); bricks(2, 5.72, 1.4, 0.30, 0.6); drip(6.4, GF + FH - 0.13, 1.1, 0.8, '#8f3f2c'); lean(8.3, 8.8, GF + 0.10, -0.12, 1);
    // roots first: they went down the wall looking for the drain
    const R0 = [9.12, 6.42, 0.05], bark = '#a07a56', o = { d: 0.4 }; for (const p of [[[9.12, 6.42, 0.05], [9.06, 5.9, 0.06], [9.20, 5.2, 0.05], [9.10, 4.4, 0.06], [9.24, 3.7, 0.05]], [[9.12, 6.42, 0.05], [8.90, 6.0, 0.05], [8.72, 5.5, 0.06], [8.80, 5.0, 0.04]], [[9.12, 6.42, 0.05], [9.36, 6.05, 0.05], [9.42, 5.3, 0.06], [9.36, 4.6, 0.04]], [[9.06, 5.9, 0.06], [8.95, 5.4, 0.05], [9.0, 4.8, 0.04]]]) T.tube(p, p.map((_, i) => lerp(0.052, 0.012, i / (p.length - 1))), bark, 6, o);
    const tip = [[9.30, 7.05, 0.75], [8.70, 7.15, 0.65], [9.65, 6.85, 0.55], [9.05, 7.45, 0.50]]; for (const p of tip) { T.tube([R0, [lerp(R0[0], p[0], 0.35), lerp(R0[1], p[1], 0.45) - 0.05, 0.42], p], [0.075, 0.05, 0.02], bark, 6, o); const w = world(...p); FL.blob(K.leaf, w, 0.46, 74, { kind: 'mango', s: 0.17, w: 0.55, sy: 0.80, sway: 0.10, under: 'spray', count: 4, out: 0.6, loose: 1 }, world(9.12, 6.6, 0.3)); }
  }

  // the biryani cook under his long balcony: three pots in red cloth, and people upstairs who cannot decide between the match and the plate
  function biryani() {
    const x0 = 9.6, x1 = 15.4, c = '#6fb6ea', t = '#fffaf0', H = GF + 2 * FH, h = [9.98, 13.72, 0.46, 2.46], ex = 14.66; wall(x0, x1, 0, H, c, [h, ENTRY(ex)]); body(x0, x1, H, 6, c); skirt(x0, x1, 0.36, '#3a6f9a', [ENTRY(ex)]);
    shop(h, { d: 1.7, c: '#f3c878', a: '#ffb21e', b: '#d8262e', sign: 'biri', sw: 3.9, post: '#8a2a1c' }); entry(ex, c, t, '#8a4a2a', 0.9, 0); for (let i = 0; i < 3; i++) degh(10.72 + i * 1.12, 0.46, -0.66, 0.92); T.cyl(13.45, 0.46, -0.35, 0.16, 0.16, 0.05, '#fffaf0', 12, M0); for (let i = 0; i < 7; i++) T.cyl(13.45, 0.51 + i * 0.03, -0.35, 0.15, 0.17, 0.025, i % 2 ? '#dfe8ee' : '#ffffff', 12, M0);
    T.bar(11.3, 1.15, -0.55, 11.62, 1.95, -0.95, 0.018, '#c9d3da', 5, M0); T.ball(11.24, 1.10, -0.50, 0.09, '#c9d3da', M0, 1, 0.5, 1, 8, 5); stuck('menu', 13.98 - 0.14, 1.62, 0.52, 0, 0.05); for (const x of [10.9, 12.6]) bulb(x, 2.10, -0.5, 2.46); inset(-1.7, () => shelves(10.1, 13.6, 1.55, 0, 2)); K.jali(T, 13.98 - 0.14, 0.55, 0.0, 0.34, 0.6, { trim: t });
    who('man', 'stand', 11.30, 0.32, -1.22, 0.1, { shirt: '#ffffff', low: '#c21f2e', hard: 1.5 }); who('uncle', 'fold', 12.55, 0.32, -1.32, -0.1, { shirt: '#ffe9a0' }); who('boy', 'stand', 13.30, 0.46, -1.05, 0.3); who('scarf', 'stand', 14.52, 0.36, -0.62, -0.1);
    floors({ x0, x1, t, shut: '#c8452c', pil: 1, up: [['G', 'G', 'G', 'G'], ['F', 'h', 'h', 'F']], gal: { rail: 'iron1', col: '#1f4f7a', hold: [9.82, 13.94, 15.16] }, folk: 4 }); cornice(x0, x1, H, t, 1); parapet(x0, x1, H + 0.02, 'balus', c, t, 6); for (let i = 0; i < 4; i++) pic('rose', 10.33 + i * 1.45 - 0.15 + 0.72, 5.62, 10.33 + i * 1.45 + 0.15 + 0.72, 5.92, 0.03, lin(t));
    bricks(3, 14.9, 3.28, 0.8, 0.26); blot(0, 9.8, 1.5, 0.3, 0.9, c, 1.2); drip(12.4, H - 0.34, 1.2, 0.5, '#4a8ab8'); hut(13.6, H, -2.9, 2.2, '#ffd9a0', t, '#2668b0'); airing(10.0, 12.2, H, -1.7, 4); potted([12.1, 12.85, 13.9, 14.5], H + RAIL - 0.01, -0.09); who('boy', 'stand', 14.2, H + 0.02, -0.8, -0.3, { hard: 2 }); who('curls', 'stand', 14.8, H + 0.02, -0.75, -0.1, { hard: 2 });
  }

  // a monkey on a parapet, its tail over the edge
  function monkey(x, y, z, a, s, eats) {
    at(x, z, a, () => {
      const f = '#b07a48', p = '#f0b48c', o = M0; T.push().scale(s); T.ball(0, 0.18, 0, 0.15, f, o, 1, 1.25, 0.95, 10, 8); T.ball(0, 0.20, 0.075, 0.10, '#ecd2aa', o, 0.9, 1.2, 0.7, 8, 6); T.ball(0, 0.45, 0.03, 0.118, f, o, 1, 1, 1, 10, 8); T.ball(0, 0.435, 0.095, 0.080, p, o, 1, 1.05, 0.7, 8, 6);
      for (const e of [-1, 1]) { T.ball(e * 0.118, 0.46, 0.02, 0.036, p, o, 0.6, 1, 1, 6, 5); T.ball(e * 0.033, 0.462, 0.148, 0.015, '#1c1424', o, 1, 1, 1, 5, 4); T.tube([[e * 0.08, 0.08, 0.02], [e * 0.17, 0.21, 0.14], [e * 0.12, 0.02, 0.19]], [0.06, 0.045, 0.035], f, 6, o); if (e < 0 || !eats) T.tube([[e * 0.12, 0.32, 0.02], [e * 0.21, 0.22, 0.10], [e * 0.15, 0.22, 0.17]], [0.042, 0.034, 0.03], f, 6, o); }
      if (eats) { T.tube([[0.12, 0.32, 0.02], [0.20, 0.26, 0.13], [0.07, 0.36, 0.20]], [0.042, 0.034, 0.03], f, 6, o); T.tube([[0.05, 0.33, 0.20], [0.06, 0.40, 0.205], [0.035, 0.46, 0.19]], [0.018, 0.024, 0.010], '#ffd23e', 6, o); }
      T.tube([[0.05, 0.05, -0.08], [0.24, 0.04, -0.02], [0.30, -0.04, 0.12], [0.28, -0.30, 0.15], [0.34, -0.50, 0.14], [0.44, -0.46, 0.14]], [0.032, 0.03, 0.028, 0.024, 0.02, 0.012], f, 6, { d: 0, wf: t => t * 0.05 }); T.pop();
    }, y);
  }

  // the barber and the tailor share a low pink house; the monkeys have the roof
  function barber() {
    const x0 = 15.4, x1 = 20.4, c = '#f7a8b8', t = '#fffaf0', H = GF, h = [15.76, 17.80, 0.40, 2.46], q = [18.32, 20.06, 0.40, 2.46], m = M0; wall(x0, x1, 0, H, c, [h, q]); body(x0, x1, H, 6, c); skirt(x0, x1, 0.34, '#b8506a');
    shop(h, { d: 1.35, c: '#bfe6ee', a: '#1f8fb8', b: '#ffffff', sign: 'salon', sw: 2.35, sill: '#fff3da', post: '#d8264e' }); shop(q, { d: 1.2, c: '#e8c0f0', a: '#7a3fb0', b: '#ffd98a', sign: 'tailor', sw: 2.02, post: '#5a2f7a' });
    // mirrors, bottles, a chair on a pedestal with a customer half done
    for (const x of [16.28, 17.24]) { T.box(x, 1.02, -1.30, 0.72, 0.98, 0.06, '#e8a63a', m); face(x - 0.30, x + 0.30, 1.08, 1.94, -1.262, '#8fd0e0', { ink: 0, d: 0, g: 0.5 }); T.quad([x - 0.22, 1.12, -1.255], [x - 0.06, 1.12, -1.255], [x + 0.20, 1.90, -1.255], [x + 0.04, 1.90, -1.255], '#dff4f6', N0); } T.box(16.78, 0.92, -1.18, 1.9, 0.05, 0.28, '#fffaf0', m); for (let i = 0; i < 9; i++) T.cyl(16.0 + i * 0.19, 0.97, -1.14, 0.028, 0.02, K.R(0.12, 0.2), SWEET[i % 8], 7, { d: 0, g: 0.3 });
    T.cyl(16.25, 0.40, -0.62, 0.20, 0.07, 0.24, '#aab4bc', 10, m); T.box(16.25, 0.64, -0.62, 0.54, 0.12, 0.50, '#d8262e', m); T.box(16.25, 0.76, -0.86, 0.54, 0.56, 0.10, '#d8262e', m); who('man', 'bench', 16.25, 0.70, -0.70, 0, { shirt: '#ffffff', exact: 1, hard: 2 }); who('man', 'fold', 17.05, 0.30, -0.85, -0.7, { shirt: '#1f8fb8' }); bulb(16.8, 2.08, -0.4, 2.46);
    // a sewing machine, shirts that will be ready on Thursday, chalk and tape
    T.box(18.85, 0.40, -0.42, 0.86, 0.62, 0.42, '#a8622c', { d: 0.3 }); T.box(18.85, 1.02, -0.42, 0.98, 0.05, 0.50, '#e0a35a', m); T.box(18.95, 1.07, -0.42, 0.36, 0.05, 0.15, '#2b2230', m); T.box(19.08, 1.12, -0.42, 0.09, 0.20, 0.11, '#2b2230', m); T.box(18.92, 1.28, -0.42, 0.36, 0.09, 0.10, '#2b2230', m); T.cyl(19.17, 1.18, -0.42, 0.075, 0.075, 0.03, '#ffc52a', 10, m); for (let i = 0; i < 5; i++) K.cloth(T, 18.55 + i * 0.32, 2.30, -1.08, 0.28, 0.66, ['#ffffff', '#2f8fd0', '#ffc52a', '#e2344e', '#2fae5a'][i]); T.bar(18.3, 2.32, -1.08, 20.05, 2.32, -1.08, 0.012, '#4a4a5a', 4, m); for (let i = 0; i < 6; i++) T.box(19.75, 0.40 + i * 0.12, -0.70, 0.46, 0.11, 0.40, SWEET[(i * 3) % 8], m);
    who('uncle', 'stand', 19.35, 0.30, -0.85, -0.2, { shirt: '#fff6e0', low: '#8a3f9a' }); bulb(19.2, 2.10, -0.4, 2.46); stuck('k3', 18.06, 1.72, 0.40, -0.04); meter(20.22, 1.7); bricks(2, 20.2, 0.95, 0.36, 0.6); bricks(3, 16.2, 3.27, 0.9, 0.24); cornice(x0, x1, H, t); parapet(x0, x1, H + 0.02, 'wall', c, t, 6); drip(18.06, 3.2, 0.6, 1.1, '#c96a80');
    monkey(16.6, H + RAIL + 0.03, -0.06, 0.35, 1.25, 1); monkey(17.45, H + RAIL + 0.03, -0.06, -0.5, 1.05, 0); garden(18.4, 20.0, H + RAIL + 0.04, 4); airing(18.2, 20.0, H, -2.6, 3); K.tank(T, 16.1, H, -3.6, 1.15, '#2668b0');
  }

  // what stands on the counter of a tea shop, in the hole of its wall round x
  function teas(x) {
    const m = M0, q = x - 0.6; T.box(x, 0.52, -0.16, 1.7, 0.36, 0.40, '#1f8f86', { d: 0.3 }); T.box(x, 0.88, -0.16, 1.8, 0.05, 0.48, '#e09a4c', m); T.cyl(q, 0.93, -0.18, 0.17, 0.14, 0.13, '#7a4a34', 12, m); T.ball(q, 1.05, -0.18, 0.10, '#ff8a2a', { g: 2.2, d: 0 }, 1, 0.3, 1);
    T.lathe(q, 1.07, -0.18, [[0.14, 0], [0.18, 0.05], [0.17, 0.15], [0.11, 0.23], [0.05, 0.27], [0, 0.29]], '#c9d3da', 14, m); T.tube([[q + 0.14, 1.15, -0.18], [q + 0.26, 1.22, -0.18], [q + 0.31, 1.32, -0.18]], [0.036, 0.026, 0.02], '#c9d3da', 7, m);
    for (let i = 0; i < 4; i++) { T.cyl(q + 0.52 + i * 0.27, 0.93, -0.20, 0.11, 0.11, 0.24, ['#ffa63e', '#ffe08a', '#c9682c', '#fff0b8'][i], 11, { d: 0, g: 0.2 }); T.cyl(q + 0.52 + i * 0.27, 1.17, -0.20, 0.115, 0.09, 0.05, ['#e2302c', '#2f7fd0', '#ffc52a'][i % 3], 11, m); }
    bulb(x + 0.3, 2.05, -0.3, 2.46); who('man', 'stand', x - 0.1, 0.30, -0.80, -0.1, { shirt: '#ffd23e' });
  }

  // ------------------------------------------------------------------ what has gathered on these houses since they were built
  // The side of a house that stands higher than its neighbour. s: 1 faces right, -1 left; inside, U(u) is the place u metres behind the front
  const flank = (x, s, f) => at(x, 0, s * PI / 2, () => f(u => s * u));
  // bougainvillea, more pink than green. p: its cushions, [x, y, z, r]; stem: the way it came up
  function bougain(p, stem) {
    const w = p.map(q => world(q[0], q[1], q[2])), t = [0, 1, 2].map(i => w.reduce((a, q) => a + q[i], 0) / w.length); t[1] -= 0.3;
    p.forEach((q, i) => { const r = q[3], n = Math.round(30 + r * r * 260); FL.blob(K.leaf, w[i], r, n, { kind: 'leaf', s: 0.15, w: 0.6, sy: 0.86, sway: 0.10, under: 'spray', count: 4, out: 0.6, loose: 1 }, t); FL.blob(K.leaf, [w[i][0], w[i][1] + 0.03, w[i][2]], r * 1.05, n, { kind: 'pink', s: 0.115, w: 0.86, sy: 0.88, sway: 0.12, core: 0, count: 5, out: 0.5, loose: 1 }, t); });
    if (stem) T.tube(stem, stem.map((_, i) => lerp(0.05, 0.018, i / (stem.length - 1))), '#8a6448', 6, { d: 0.4 });
  }
  // whatever the birds have planted on a ledge
  const weeds = (x, y, z) => { for (let i = 0; i < 3; i++) FL.sprig(K.leaf, world(x + K.R(-0.12, 0.12), y + 0.02, z), [K.R(-0.4, 0.4), 1, 0.5], [K.R(-0.3, 0.3), 0.7, 0.6], { s: 0.17, w: 0.42, kind: 'leaf', count: 6, droop: 0.05, out: 0.7 }, 0.08); };
  // a parrot that has heard every goal of the last eleven years and repeats them
  function cage(x, y, z, top) {
    const m = M0; T.bar(x, y + 0.42, z, x, top, z, 0.008, '#4a2a1e', 4, m); T.cyl(x, y - 0.03, z, 0.17, 0.17, 0.03, '#d9a23a', 12, m); const ring = []; for (let i = 0; i <= 12; i++) { const a = i / 12 * TAU; ring.push([x + Math.cos(a) * 0.166, y + 0.24, z + Math.sin(a) * 0.166]); } T.tube(ring, 0.008, '#e8b23a', 4, N0);
    for (let i = 0; i < 10; i++) { const a = i / 10 * TAU, c = Math.cos(a), s = Math.sin(a); T.tube([[x + c * 0.166, y, z + s * 0.166], [x + c * 0.166, y + 0.24, z + s * 0.166], [x + c * 0.11, y + 0.36, z + s * 0.11], [x, y + 0.42, z]], 0.007, '#e8b23a', 4, N0); }
    T.ball(x, y + 0.14, z, 0.055, '#3fb84a', m, 0.9, 1.4, 0.9, 8, 6); T.ball(x, y + 0.24, z + 0.01, 0.043, '#4fc858', m, 1, 1, 1, 8, 6); T.ball(x, y + 0.235, z + 0.052, 0.017, '#e2302c', m, 1, 1, 1.2, 6, 5); T.bar(x, y + 0.10, z - 0.03, x, y - 0.0, z - 0.09, 0.018, '#2f8a3a', 5, m);
  }
  function years() {
    // windows, pipes and painted advertisements on the side walls
    flank(-8.2, 1, U => { for (const u of [1.7, 4.3]) french(U(u), 4.45, 0.84, 1.34, { trim: '#fff6dc', shut: '#e2602c', hood: 1, open: u < 2 ? [2.4, 0] : 0, curtain: '#f6d9a0' }); blot(0, U(3.0), 6.1, 1.3, 0.8, '#3fb8a8', 0.88); drip(U(4.3), 4.36, 0.7, 0.6, '#2a7f78'); });
    flank(-3.58, -1, U => { for (const u of [2.7, 5.2]) french(U(u), 4.35, 0.84, 1.36, { trim: '#fff4da', shut: '#1f7f9a', hood: 1, open: u > 3 ? [0, 2.5] : 0, curtain: '#7fb8a0' }); blot(1, U(3.9), 5.4, 1.0, 1.2, '#f0a83c', 0.9); bricks(1, U(1.5), 4.55, 0.6, 0.7); });
    flank(-13.6, 1, U => { french(U(2.6), 7.18, 0.80, 1.26, { trim: '#fff3dc', shut: '#1f8f6a', hood: 1, open: [2.5, 2.4], curtain: '#d95f4c' }); blot(0, U(4.6), 8.2, 1.4, 1.0, '#ec8f86', 0.9); });
    flank(5.42, -1, U => { for (const y of [3.95, 6.7]) for (const u of [1.7, 4.4]) french(U(u), y, 0.84, 1.34, { trim: '#ffe9bf', shut: '#1f7f5e', hood: 1, open: u < 2 ? (y < 5 ? [2.5, 2.6] : [0, 2.4]) : 0, curtain: '#f0b84a' }); pipe(U(3.05), 0, 9.0, '#8a3a2a'); blot(1, U(0.7), 5.9, 1.0, 1.3, '#cf5f41', 1.12); bricks(0, U(3.7), 3.0, 0.9, 0.7); drip(U(1.7), 3.86, 0.8, 0.9, '#8f3f2c'); });
    flank(15.4, 1, U => { stuck('ad1', U(2.35), 5.36, 2.5, 0, 0.012); drip(U(4.6), 6.2, 1.0, 1.1, '#4a8ab8'); });
    // green in the corners, and small green where nobody has looked for years
    bougain([[-20.16, 3.25, 0.26, 0.30], [-20.02, 3.78, 0.30, 0.40], [-20.18, 4.42, 0.34, 0.42], [-19.98, 5.02, 0.26, 0.36], [-20.20, 5.55, 0.28, 0.30], [-19.72, 3.20, 0.24, 0.22]], [[-20.22, 0, 0.12], [-20.26, 1.1, 0.10], [-20.18, 2.2, 0.12], [-20.26, 3.2, 0.16], [-20.20, 4.3, 0.18], [-20.24, 5.4, 0.14]]);
    bougain([[-8.22, 7.16, -0.62, 0.40], [-8.02, 6.62, -0.52, 0.40], [-7.96, 6.04, -0.66, 0.32], [-8.08, 7.02, -1.32, 0.38], [-7.98, 5.56, -0.58, 0.22]]); bougain([[19.72, 4.36, 0.04, 0.32], [20.06, 4.20, 0.16, 0.40], [20.04, 3.66, 0.20, 0.30], [20.20, 3.22, 0.20, 0.22], [19.22, 4.46, 0.02, 0.24]]);
    for (const q of [[-18.6, 6.42, 0.16], [-14.1, 9.16, 0.2], [-12.2, 6.40, 0.2], [-6.9, 3.62, 0.2], [2.6, 6.4, -0.85], [-2.9, 3.62, -0.92], [7.35, 6.38, 0.14], [5.6, 9.14, 0.2], [12.1, 6.42, 0.22], [17.0, 3.62, 0.2]]) weeds(q[0], q[1], q[2]);
    // over the rails and between them: a gamcha, a sari, pots; the parrot; and a basket let down on a string, because the stairs are steep
    const over = (x, y, z, w, h, a, b) => K.cloth(T, x, y, z, w, h, a, b); over(-14.75, 4.50, 0.985, 0.62, 0.62, '#e2344e', '#fff3d2'); over(-19.35, 4.50, 0.985, 0.50, 0.48, '#ffc52a', null); over(10.55, 4.50, 0.985, 0.80, 0.66, '#7a3fc0', '#ffc52a'); over(-11.9, 4.50, 1.03, 0.56, 0.58, '#2f8fd0', '#fff3d2');
    for (const q of [[-19.9, 3.60, 0.66], [-17.0, 3.60, 0.70], [-13.0, 3.60, 0.70], [-1.52, 3.60, -0.40], [1.52, 3.60, -0.40], [10.1, 3.60, 0.70], [14.9, 3.60, 0.70]]) K.pot(q[0], q[1], q[2], 1.25, 'leaf', K.pick(['pink', 'bloom', 'sonalu'])); cage(-8.78, 5.02, 0.72, 5.92);
    T.bar(8.30, 4.44, 0.28, 8.30, 2.98, 0.36, 0.008, '#fff0cd', 4, M0); K.basket(T, 8.30, 2.86, 0.36, 0.15, '#ffc52a'); blot(0, 6.25, 5.2, 0.9, 1.0, '#cf5f41', 1.10); blot(1, 7.52, 8.0, 1.0, 1.2, '#cf5f41', 0.9); blot(1, -17.0, 7.6, 1.3, 1.2, '#ec8f86', 1.08);
  }

  // ------------------------------------------------------------------ things on wheels, and what stands about in the corners
  const ride = (x, z, a, o, sleeper) => { K.rickshaw(T, K.sig, x, z, a, o); if (sleeper) at(x, z, a, () => who(sleeper[0], 'bench', -0.52, 0.915, 0, PI / 2 + (sleeper[1] || 0), Object.assign({ exact: 1, hard: 2 }, sleeper[2]))); };
  // a tomtom, the horse carriage of the old town. Its shafts are on the ground: the horse has gone to eat
  function tomtom(x, z, a) {
    at(x, z, a, () => {
      const m = M0, red = '#d8262e', gold = '#ffc52a'; for (const s of [-1, 1]) { K.wheel(T, -0.80, 0.56, s * 0.66, 0.56); K.wheel(T, 0.92, 0.42, s * 0.62, 0.42); T.bar(-0.80, 0.56, s * 0.66, -0.80, 0.56, 0, 0.035, '#5a2a1c', 6, m); T.bar(0.92, 0.42, s * 0.62, 0.92, 0.42, 0, 0.035, '#5a2a1c', 6, m); }
      T.box(0, 0.74, 0, 2.3, 0.10, 1.12, '#7a2a1c', { d: 0.2 }); for (const s of [-1, 1]) { T.box(-0.30, 0.84, s * 0.54, 1.62, 0.40, 0.06, red, m); for (let i = 0; i < 4; i++) { const p = -0.94 + i * 0.42; face(p - 0.15, p + 0.15, 0.91, 1.17, s * 0.585, i % 2 ? '#1f8f86' : gold, M0); } T.box(-0.30, 1.24, s * 0.54, 1.70, 0.05, 0.10, gold, m); T.tube([[-1.14, 0.72, s * 0.62], [-0.80, 1.02 + 0.18, s * 0.70], [-0.44, 0.72, s * 0.62]], 0.03, gold, 6, m); }
      for (const p of [-0.92, 0.28]) T.box(p, 0.84, 0, 0.34, 0.30, 0.98, '#1f6fb8', m); for (const [p, q] of [[-1.08, 1], [-1.08, -1], [0.46, 1], [0.46, -1]]) T.lathe(p, 1.24, q * 0.50, [[0.03, 0], [0.045, 0.1], [0.025, 0.2], [0.025, 0.9], [0.045, 1.0]], gold, 7, m);
      T.sheet(10, 6, (u, v) => { const b = (v - 0.5) * 2; return [lerp(-1.32, 0.70, u), 2.24 + 0.30 * (1 - b * b) + 0.05 * Math.sin(u * PI), b * 0.70]; }, (u) => lin(Math.floor(u * 10) % 2 ? red : '#fff3d2'), m, true); for (const s of [-1, 1]) { T.bar(-1.32, 2.24, s * 0.70, 0.70, 2.24, s * 0.70, 0.03, gold, 6, m); for (let i = 0; i < 2; i++) pic('fringe', -1.30 + i * 0.99, 2.02, -0.31 + i * 0.99, 2.24, s * 0.715, lin(gold), M0); } urn(-0.31, 2.54, 0, 0.42, gold);
      T.box(0.98, 0.84, 0, 0.46, 0.44, 0.96, '#1f8f86', m); T.box(0.96, 1.28, 0, 0.44, 0.10, 0.96, red, m); for (const s of [-1, 1]) { T.tube([[1.10, 0.72, s * 0.36], [1.9, 0.52, s * 0.36], [2.9, 0.06, s * 0.30]], [0.04, 0.036, 0.03], '#8a5230', 6, m); T.lathe(1.16, 1.36, s * 0.46, [[0.05, 0], [0.08, 0.05], [0.09, 0.20], [0.03, 0.28], [0, 0.32]], gold, 8, m); T.ball(1.16, 1.48, s * 0.46, 0.065, '#ffe6a0', { d: 0, g: 4 }, 1, 1.2, 1, 7, 5); }
    });
  }
  // a flat van: three wheels and a deck, the town's lorry and the children's grandstand
  function van(x, z, a, f) { at(x, z, a, () => { const m = M0; for (const s of [-1, 1]) K.wheel(T, -0.62, 0.36, s * 0.58, 0.36); K.wheel(T, 1.50, 0.36, 0, 0.36); T.box(-0.45, 0.60, 0, 1.90, 0.08, 1.10, '#2f8f5a', { d: 0.2 }); for (let i = 0; i < 6; i++) T.box(-0.45, 0.68, -0.46 + i * 0.184, 1.94, 0.03, 0.16, i % 2 ? '#d99a52' : '#c98440', m); for (const s of [-1, 1]) T.bar(-0.62, 0.36, s * 0.58, -0.62, 0.62, s * 0.50, 0.03, '#1f5f3f', 5, m); T.bar(0.45, 0.62, 0, 1.10, 0.46, 0, 0.03, '#1f5f3f', 6, m); T.bar(1.10, 0.46, 0, 0.96, 0.98, 0, 0.024, '#1f5f3f', 6, m); T.bar(1.10, 0.46, 0, 1.36, 1.0, 0, 0.024, '#1f5f3f', 6, m); T.bar(0.96, 0.92, 0, 1.34, 0.94, 0, 0.02, '#1f5f3f', 5, m); T.bar(1.50, 0.36, 0, 1.34, 1.08, 0, 0.022, '#e6edf0', 6, m); T.tube([[1.16, 1.08, 0.27], [1.30, 1.13, 0.16], [1.34, 1.11, 0], [1.30, 1.13, -0.16], [1.16, 1.08, -0.27]], 0.016, '#e6edf0', 5, m); T.ball(0.94, 1.02, 0, 0.11, '#33222a', m, 1.3, 0.42, 0.85, 9, 6); if (f) f(); }); }
  // a hand cart on two wheels, piled high; load: what is on it
  function barrow(x, z, a, load) { at(x, z, a, () => { const m = M0; for (const s of [-1, 1]) { K.wheel(T, 0, 0.42, s * 0.62, 0.42); T.bar(-0.3, 0.62, s * 0.30, 1.9, 0.72, s * 0.30, 0.035, '#8a5230', 6, m); } T.bar(1.84, 0.72, -0.34, 1.84, 0.72, 0.34, 0.03, '#8a5230', 6, m); T.box(0, 0.60, 0, 1.9, 0.10, 1.06, '#c98440', { d: 0.2 }); for (const s of [-1, 1]) T.box(0, 0.70, s * 0.52, 1.9, 0.14, 0.05, '#a8622c', m); T.bar(-0.75, 0, 0, -0.75, 0.62, 0, 0.035, '#8a5230', 5, m); load.forEach((c, i) => K.basket(T, -0.62 + (i % 3) * 0.62, 0.70, -0.24 + ((i / 3) | 0) * 0.48, 0.28, c)); }); }

  // ------------------------------------------------------------------ left: the square runs out into the bazaar, narrower and narrower
  function bazaar() {
    at(-EX, 0, PI / 2, () => {                             // (from here +x is north)
      town({ x0: 2.5, x1: 9.55, c: '#f6bd4a', shut: '#8a3a2c', top: 'merlon', pil: 1, down: [['s', 1.5, { a: '#e2344e', b: '#ffd23e', c: '#e8a45c', post: '#1f5f8a' }, 1], ['d', 0.8, '#1f6f8a', 0.7, 1], ['s', 1.2, { a: '#1f8fb8', b: '#fff3d2', sign: 'tea', sw: 1.4, tea: 1 }]], up: [['G', 'G', 'G'], ['F', 'f', 'F']], gal: { rail: 'iron2' }, folk: 3 });
      town({ x0: -8.4, x1: -2.5, c: '#8fd6cc', t: '#fffaf0', shut: '#c8452c', top: 'balus', vine: 1, down: [['d', 0.8, '#8a3a2a', 0.8, -1], ['r', 1, '#ffb52a'], ['s', 1.3, { a: '#7a3fb0', b: '#fff3d2', c: '#f0c070', post: '#5a2f7a' }]], up: [['b', 'G', 'G']], gal: { rail: 'wood', col: '#a8562a', roof: '#d2562f' } });
      town({ x0: -14.8, x1: -8.44, c: '#f2a0a8', shut: '#1f6f8a', pil: 1, down: [['p', 1, '#7a5a34'], ['d', 0.8, '#1f7f5e', 0, 1], ['w', 1, 1]], up: [['F', 'h', 'F'], ['h', 'o', 'h']] });
      stuck('k1', -5.95, 2.95, 0.44, -0.04, 0.03); stuck('chalk1', -5.25, 1.2, 1.2, 0, 0.045); bricks(0, -9.0, 1.3, 0.9, 1.0); bricks(1, 3.1, 3.05, 0.9, 0.5); stuck('k2', -10.2, 1.8, 0.46, 0.05);
      for (const s of [-1, 1]) K.bamboo(T, [s * 2.36, 0, 0.35], [s * 2.36, 4.75, 0.35], 0.065); T.box(0, 3.52, 0.34, 4.86, 1.02, 0.09, '#5a1c14', M0); pic('bazar', -2.34, 3.58, 2.34, 4.48, 0.40, null, { d: 0, g: 0.6 }); for (let i = 0; i <= 10; i++) T.ball(-2.4 + i * 0.48, 4.62, 0.36, 0.06, i % 2 ? '#ffe6a0' : '#ff9a70', { g: 5, d: 0 }, 1, 1.2, 1, 6, 5);
    });
    const o = { trim: CREAM }, HOUSE = (s, q) => at(0, -s * q.z0, s > 0 ? 0 : PI, () => K.house(Object.assign({ z: 0, d: 6 }, q)));          // s: 1 on the right of whoever walks in, -1 on the left
    at(0, -2.5, 0, () => { K.shop(T, -22.5, 0, 2.4, o, { sign: 'sweets', a: '#ff8a2a', counter: '#b23a34' }); K.shop(T, -25.3, 0, 2.2, o, { sign: 'store', a: '#1f8fb8', counter: '#ffc52a' }); for (const x of [-22.1, -24.7]) K.windowAt(T, x, 4.4, 0, 0.9, 1.35, { col: '#f6bd4a', shut: '#8a3a2c' }); });
    at(0, 2.5, PI, () => { K.shop(T, 22.6, 0, 2.4, o, { sign: 'book', a: '#2ba35c', counter: '#c23a5a' }); K.shop(T, 25.4, 0, 2.2, o, { sign: 'salon', a: '#e8509a', counter: '#1f8f86' }); for (const x of [22.3, 25.0]) K.windowAt(T, x, 4.4, 0, 0.9, 1.35, { col: '#8fd6cc', shut: '#c8452c' }); });
    HOUSE(1, { z0: 2.3, x0: -33.3, x1: -26.6, n: 3, col: '#ffb3a0', plan: ['01', 'bw', 'wb'], shops: [{ sign: 'tailor', a: '#8a3fb0' }, { sign: 'pharmacy', a: '#1fae7a' }], tk: 0.3 }); HOUSE(-1, { z0: 2.3, x0: 26.6, x1: 33.3, n: 3, col: '#ffe08a', plan: ['01', 'wb', 'bw'], shops: [{ sign: 'store', a: '#e2344e' }, { sign: 'sweets', a: '#1f8fb8' }], shut: '#2f7a4a', rail: '#2f7a4a' });
    HOUSE(1, { z0: 1.95, x0: -40.5, x1: -33.4, n: 3, col: '#a8d8ea', plan: ['01', 'wb', 'ww'], shops: [{ sign: 'book', a: '#ff8a2a' }, { sign: 'salon', a: '#2ba35c' }], shut: '#c8452c', rail: '#c8452c' }); HOUSE(-1, { z0: 1.95, x0: 33.4, x1: 40.5, n: 4, col: '#f0b0c0', plan: ['01', 'bw', 'ww', 'ww'], shops: [{ sign: 'tailor', a: '#ffb21e' }, { sign: 'store', a: '#7a3fb0' }] });
    at(-41.1, 0, PI / 2, () => K.house({ x0: -4, x1: 4, z: 0, d: 6, n: 3, col: '#ffd58a', plan: ['0d1', 'wbw', 'aba'], shops: [{ sign: 'sweets', a: '#e2344e' }, { sign: 'store', a: '#1f8fb8' }], tk: 0.5 }));
    // cloth stretched from roof to roof, bulbs on wires, washing; whoever sells here does not see the sky before Friday
    [[-23.1, 2.0, '#e2344e', '#fff3d2'], [-26.4, 1.9, '#ffb21e', '#d8264e'], [-29.9, 2.1, '#1f8fb8', '#fff3d2'], [-33.9, 2.0, '#2ba35c', '#ffe06a'], [-37.5, 2.0, '#e8509a', '#fff3d2']].forEach((q, i) => { const w = i < 2 ? 2.4 : i < 3 ? 2.2 : 1.9; T.sheet(9, 3, (u, v) => [q[0] - v * q[1], 3.46 - Math.sin(u * PI) * 0.42 + 0.06 * Math.sin(v * 7), lerp(-w, w, u)], u => lin(Math.floor(u * 9.99) % 2 ? q[2] : q[3]), { d: 0, w: 0.05 }, true); });
    for (let k = 0; k < 4; k++) { const x = -21.7 - k * 3.2; K.wire(T, [x, 3.2, -2.2], [x, 3.2, 2.2], 0.32, 0.010); for (let i = 1; i < 7; i++) { const t = i / 7; T.ball(x, 3.12 - Math.sin(PI * t) * 0.32, lerp(-2.2, 2.2, t), 0.07, i % 2 ? '#ffe6a0' : '#ffb070', { g: 5, d: 0 }, 1, 1.25, 1, 6, 5); } }
    K.posters([-21.5, 5.6, -2.4], [-21.5, 5.5, 2.4], 0.30, 9); K.flags([-25.1, 5.9, -2.4], [-24.7, 6.0, 2.4], 0.4, 18); K.flags([-29.5, 6.6, -2.3], [-28.5, 6.5, 2.3], 0.4, 18);
    // between the net and the fronts: a tomtom without its horse, rickshaws waiting for a fare, and whoever would rather watch from here
    tomtom(-19.5, 7.9, PI / 2); ride(-19.45, -7.1, PI / 2, { hood: 'hood', frame: '#1f78e0', seat: '#ffb21e' }, ['uncle', 0.25, { shirt: '#fdf8ea', low: '#2f7fb0' }]); ride(-19.5, -4.75, PI / 2 - 0.1, { hood: 'hood2', frame: '#e2402c', seat: '#1f9f7a', up: false });
    at(-EX, 0, PI / 2, () => { who('uncle', 'fold', 2.75, 0, 1.3, -0.3); who('man', 'fold', -3.2, 0, 1.1, 0.3); who('boy', 'stand', -2.6, 0, 1.4, 0.2); }); for (const q of [[-23.1, -0.95, 1.3], [-25.4, 1.15, -1.4]]) who(['aunty', 'man', 'uncle', 'aunty', 'man'][Math.abs(q[0] | 0) % 5], 'stand', q[0], 0, q[1], q[2] > 0 ? PI : 0);
  }

  // ------------------------------------------------------------------ right: the Peacock Gate, and the quiet lane behind it
  function chhatri(x, y, z, s, c, t) { for (let i = 0; i < 6; i++) { const a = i / 6 * TAU + 0.3; T.bar(x + Math.cos(a) * 0.40 * s, y, z + Math.sin(a) * 0.40 * s, x + Math.cos(a) * 0.40 * s, y + 0.78 * s, z + Math.sin(a) * 0.40 * s, 0.045 * s, t, 6, { d: 0.2 }); } T.lathe(x, y, z, [[0.56 * s, 0], [0.56 * s, 0.07 * s], [0, 0.08 * s]], t, 12, { d: 0.2 }); T.lathe(x, y + 0.76 * s, z, [[0.50 * s, 0], [0.70 * s, 0.03 * s], [0.70 * s, 0.09 * s], [0.50 * s, 0.13 * s], [0.52 * s, 0.24 * s], [0.46 * s, 0.44 * s], [0.30 * s, 0.62 * s], [0.12 * s, 0.74 * s], [0.04 * s, 0.86 * s], [0.06 * s, 0.94 * s], [0, 1.08 * s]], c, 14, { d: 0.1 }); }
  function peacockGate() {
    const c = '#fbe9c0', t = '#fffaf0', b = '#2f8fb8', w = 3.52, H = 7.2, d = 1.9, h = [-1.9, 1.9, 0, 4.32]; wall(-w, w, 0, H, c, [h]); arch(h[0], h[1], 2.45, 4.32, 'foil', c, t, { th: d, r: 0.08, key: 0 }); at(0, -d, PI, () => wall(-w, w, 0, H, c, [h])); T.quad([-1.9, 4.32, -d], [1.9, 4.32, -d], [1.9, 4.32, 0], [-1.9, 4.32, 0], '#c9a87a', { ink: 0, d: 0.6 });
    for (const s of [-1, 1]) T.quad([s * w, 0, s * d / 2 - d / 2], [s * w, 0, -s * d / 2 - d / 2], [s * w, H, -s * d / 2 - d / 2], [s * w, H, s * d / 2 - d / 2], c, { d: 1 }); T.quad([-w, H, 0], [w, H, 0], [w, H, -d], [-w, H, -d], '#d2b594', { ink: 0, d: 0.6 });
    // broken china set in lime: a flowered band over the arch and up both sides of it, and the peacock himself
    for (let i = 0; i < 2; i++) pic('chini', -2.42 + i * 2.42, 4.40, i * 2.42, 4.62, 0.02, null, { d: 0.1 }); for (const s of [-1, 1]) at(s * 2.16, 0, 0, () => { for (const q of [A]) q.push().rz(PI / 2); pic('chini', 0.5, -0.11, 2.45, 0.11, 0.02, null, { d: 0.1 }); pic('chini', 2.45, -0.11, 4.40, 0.11, 0.02, null, { d: 0.1 }); A.pop(); });
    course(-w, w, 4.80, t); T.box(0, 4.98, 0.06, 2.10, 1.70, 0.12, b, { d: 0.1 }); T.box(0, 4.92, 0.09, 2.3, 0.08, 0.2, t, M0); T.box(0, 6.66, 0.09, 2.3, 0.08, 0.2, t, M0); pic('mayur', -0.98, 5.02, 0.98, 6.64, 0.135, null, { d: 0 }); board('gate', 0, 3.84 + 0.62, 1.42, 0.06, '#1f5f8a');
    for (const s of [-1, 1]) { french(s * 1.92, 4.98, 0.86, 1.30, { trim: t, shut: '#1f7f9a', fan: 1, rail: 'iron2', open: s > 0 ? [2.6, 2.4] : 0, curtain: '#f6d9a0' }); const x = s * (w - 0.42); T.lathe(x, 0, 0.02, [[0.50, 0], [0.50, 0.5], [0.42, 0.56], [0.40, 4.7], [0.40, 7.1]], '#f0c98c', 8, { d: 0.7 }); T.lathe(x, 0, 0.02, [[0.41, 4.68], [0.52, 4.78], [0.52, 4.92], [0.41, 5.0]], t, 8, { d: 0.3 }); T.lathe(x, 0, 0.02, [[0.41, 7.0], [0.54, 7.16], [0.54, 7.36]], t, 8, { d: 0.2 }); for (const y of [2.3, 3.5, 5.7]) T.lathe(x, y, 0.02, [[0.415, 0], [0.445, 0.02], [0.445, 0.13], [0.415, 0.15]], b, 8, { d: 0.2 }); T.lathe(x, 0.5, 0.02, [[0.51, 0], [0.51, 0.07], [0.43, 0.12]], t, 8, { d: 0.4 }); chhatri(s * (w - 0.42), 7.36, 0.02, 0.86, b, t); lamp(s * 2.62, 2.7); }
    cornice(-w + 0.9, w - 0.9, H, t); for (let i = 0; i < 3; i++) pic('merlon', -2.55 + i * 1.7, H + 0.10, -0.85 + i * 1.7, H + 0.48, 0.06, lin(t)); chhatri(0, H + 0.08, -0.95, 1.25, b, t); bricks(2, -2.46, 1.25, 0.34, 0.5); drip(2.72, 4.66, 0.8, 1.2, '#c9a878'); drip(-1.5, H - 0.32, 1.0, 0.6, '#c9a878'); drip(1.2, H - 0.32, 1.1, 0.5, '#c9a878'); for (let i = 0; i < 2; i++) pic('chini', -2.62 + i * 2.62, H - 0.60, i * 2.62, H - 0.36, 0.02, null, { d: 0.1 }); blot(0, -2.62, 3.6, 0.7, 1.1, c, 0.93); blot(1, 2.5, 2.1, 0.7, 1.0, c, 1.08); T.bar(0, 4.3, -0.9, 0, 3.5, -0.9, 0.012, '#3a2a2a', 4, M0); T.lathe(0, 3.08, -0.9, [[0.06, 0], [0.18, 0.08], [0.20, 0.34], [0.05, 0.44], [0, 0.46]], IRON, 8, M0); T.lathe(0, 3.10, -0.9, [[0.19, 0.08], [0.21, 0.30]], '#ffe6a0', 8, { d: 0, g: 5 });
    who('boy', 'stand', -2.5, 0, 0.75, 0.2); lean(1.75, 2.1, 5.0, -0.1, 1);
  }
  function gateSide() {
    at(EX, 0, -PI / 2, () => {                             // (from here +x is south)
      town({ x0: -9.55, x1: -3.56, d: 5, c: '#9ccbe6', shut: '#d2562f', vine: 1, down: [['d', 0.8, '#8a4a2a', 0.8, 1], ['s', 1.3, { a: '#e2344e', b: '#fff3d2', c: '#f0c070', post: '#1f5f8a' }, 1], ['p', 1, '#8a5a34']], up: [['h', 'G', 'G'], ['F', 'h', 'F']], gal: { rail: 'iron2' }, folk: 2 }); peacockGate();
      town({ x0: 3.56, x1: 9.0, d: 6, c: '#ff9a7a', shut: '#1f7f5e', top: 'balus', vine: 1, pil: 1, down: [['s', 1.4, { a: '#ffb21e', b: '#c8322c', c: '#e8a45c', post: '#8a3a22' }, 1], ['r', 1, '#4f8fae'], ['d', 0.8, '#1f6f8a', 0, -1]], up: [['G', 'G', 'G'], ['f', 'h', 'f']], gal: { rail: 'iron1' }, folk: 3 });
      town({ x0: 9.04, x1: 15.0, d: 6, c: '#f3d67a', shut: '#8a3a2c', down: [['w', 1, 1], ['d', 0.8, '#5a3a7a', 0.8, 1], ['r', 1.2, '#c98a2a']], up: [['o', 'b', 'h']] }); stuck('chalk1', 6.55, 1.2, 1.3, 0, 0.045); bricks(1, 9.4, 1.2, 0.5, 0.9); bougain([[3.72, 7.42, 0.10, 0.46], [4.00, 6.84, 0.24, 0.48], [3.80, 6.14, 0.28, 0.40], [4.14, 5.56, 0.24, 0.32], [3.74, 5.10, 0.26, 0.24], [4.55, 7.40, 0.06, 0.34]]); stuck('k1', 7.62, 1.9, 0.5, 0.05); drip(5.2, GF - 0.13, 1.1, 0.8, '#c8624a');
    });
    const HOUSE = (s, q) => at(0, -s * q.z0, s > 0 ? 0 : PI, () => K.house(Object.assign({ z: 0, d: 6 }, q))); HOUSE(1, { z0: 2.9, x0: 26.1, x1: 33.9, n: 2, col: '#ffe0a0', plan: ['wdw', 'aba'], shut: '#1f7f5e', roof: 'tin' }); HOUSE(-1, { z0: 2.9, x0: -33.9, x1: -27.1, n: 2, col: '#bfe0c8', plan: ['dw', 'bw'], shut: '#8a3a2c' });
    // the lane ends at a white garden wall; behind it another minaret, and crowns of old mango trees
    T.box(37.4, 0, 0, 0.3, 2.4, 13, '#fff6e2', { d: 0.6 }); minaret(41, -1.0, 12.5); D.lathe(44, 3.2, 3.4, DOME(2.6), '#fbfaf4', 18, { d: 0 });
    K.flags([22.7, 5.0, -2.8], [26.1, 5.2, 2.8], 0.5, 22); K.flags([30.5, 5.2, -2.8], [31.5, 5.2, 2.8], 0.5, 20);
    // the children's grandstand, a bicycle, a cart
    van(19.65, 5.9, -PI / 2 + 0.05, () => { for (const q of [[-1.15, 0], [-0.55, 1], [0.05, 2]]) who(SEAT[q[1]][0], 'ledge', q[0], 0.71, 0.50, 0, { exact: 1 }); who('scarf', 'stand', -0.9, 0.71, -0.1, 0.2); who('crop', 'stand', -0.2, 0.71, -0.15, -0.2); }); K.cycle(T, 19.9, -3.6, PI / 2 + 0.1, '#1f6fd0'); barrow(19.5, -6.2, PI / 2, ['#ffb52a', '#8fc43a', '#e8412c', '#c9dc5a', '#f07a22', '#6a3a8a']); who('man', 'fold', 19.6, 0, 8.7, -PI / 2); who('aunty', 'stand', 19.4, 0, -4.9, -PI / 2); who('boy', 'stand', 19.1, 0, 3.5, -PI / 2);
  }

  // ------------------------------------------------------------------ over the roofs: the star mosque, trees, the rest of the town
  const DOME = r => [[0.86, 0], [0.98, 0.14], [1.02, 0.32], [0.97, 0.55], [0.84, 0.77], [0.62, 0.96], [0.36, 1.10], [0.14, 1.19], [0.06, 1.30]].map(q => [q[0] * r, q[1] * r]);
  const minaret = (x, z, h) => { const p = [[0.80, 0], [0.70, 0.40 * h], [1.02, 0.42 * h], [1.02, 0.45 * h], [0.64, 0.455 * h], [0.58, 0.72 * h], [0.90, 0.74 * h], [0.90, 0.77 * h], [0.55, 0.775 * h], [0.55, 0.86 * h]]; D.lathe(x, 0, z, p, '#fbfaf4', 12, { d: 0.1 }); D.lathe(x, 0.86 * h, z, DOME(0.62), '#3f8fd8', 12, M0); D.bar(x, 0.86 * h + 0.75, z, x, h + 0.3, z, 0.05, '#ffc52a', 5, M0); for (const y of [0.45, 0.77]) for (let i = 0; i < 10; i++) { const a = i / 10 * TAU, r = y < 0.6 ? 0.98 : 0.86; D.bar(x + Math.cos(a) * r, y * h, z + Math.sin(a) * r, x + Math.cos(a) * r, y * h + 0.45, z + Math.sin(a) * r, 0.03, '#dfe8f0', 4, M0); } };
  // blue stars, each a flat piece laid on the curve of the dome
  function starry(x, y, z, r, rows) {
    const P = DOME(r); D.lathe(x, y, z, P, '#fdfcf6', 24, { d: 0 }); rows.forEach(([h, n, s], j) => { let i = 0; while (i < P.length - 2 && P[i + 1][1] < h * r) i++; const t = (h * r - P[i][1]) / (P[i + 1][1] - P[i][1]), R = lerp(P[i][0], P[i + 1][0], t), dr = P[i + 1][0] - P[i][0], dy = P[i + 1][1] - P[i][1], l = U.len(dr, dy);
      for (let k = 0; k < n; k++) { const a = (k + (j % 2) * 0.5) / n * TAU, ca = Math.cos(a), sa = Math.sin(a), up = [ca * dr / l, dy / l, sa * dr / l], side = [-sa, 0, ca], N = [ca * dy / l, -dr / l, sa * dy / l], c = [x + ca * R + N[0] * 0.05, y + h * r + N[1] * 0.05, z + sa * R + N[2] * 0.05], col = lin(j % 2 ? '#2f7fd0' : '#1f5fb4'), f = D.v(c[0], c[1], c[2], N[0], N[1], N[2], col, N0); for (let q = 0; q <= 10; q++) { const b = q / 10 * TAU + PI / 2, e = (q % 2 ? 0.42 : 1) * s * r, u = Math.cos(b) * e, v = Math.sin(b) * e; D.v(c[0] + side[0] * u + up[0] * v, c[1] + up[1] * v, c[2] + side[2] * u + up[2] * v, N[0], N[1], N[2], col, N0); if (q) D.tri(f, f + q, f + q + 1); } } });
    D.lathe(x, y + 1.24 * r, z, [[0.16 * r, 0], [0.07 * r, 0.05 * r], [0.10 * r, 0.12 * r], [0.03 * r, 0.20 * r], [0.05 * r, 0.27 * r], [0, 0.46 * r]], '#ffc52a', 9, M0);
  }
  function starMosque(x, z) {
    at(x, z, -0.16, () => {
      const c = '#fbfaf2', b = '#3f8fd8', y = 5.6, m = { d: 0.2 }; D.box(0, 0, -3.4, 14.4, y, 6.8, c, { d: 0.5 }); D.box(0, y, -3.4, 14.9, 0.28, 7.3, '#e6eef6', m); for (let i = 0; i < 9; i++) pic('merlon', -7.2 + i * 1.6, y + 0.24, -5.6 + i * 1.6, y + 0.72, 0.16, lin('#f4f8fc')); for (let i = 0; i < 5; i++) { const q = -5.6 + i * 2.8; face(q - 0.8, q + 0.8, 0.6, 3.8, 0.02, b, { d: 0, g: 0.6 }); D.ball(q, 3.8, 0.0, 0.8, b, { d: 0, g: 0.6 }, 1, 1.05, 0.05, 12, 8); D.box(q, 0.6, 0.06, 0.10, 3.9, 0.06, c, M0); }
      starry(0, y + 0.5, -3.4, 2.55, [[0.22, 14, 0.105], [0.50, 13, 0.10], [0.76, 10, 0.085], [0.97, 6, 0.065]]); D.lathe(0, y + 0.2, -3.4, [[2.36, 0], [2.36, 0.34]], '#dfeaf4', 24, m); for (const s of [-1, 1]) { starry(s * 4.6, y + 0.4, -3.4, 1.72, [[0.24, 11, 0.12], [0.56, 9, 0.11], [0.84, 6, 0.09]]); D.lathe(s * 4.6, y + 0.2, -3.4, [[1.58, 0], [1.58, 0.24]], '#dfeaf4', 20, m); D.lathe(s * 7.1, 0, -0.2, [[0.46, 0], [0.42, 6.6], [0.56, 6.7], [0.56, 6.95], [0.38, 7.0], [0.38, 7.5]], c, 10, m); D.lathe(s * 7.1, 7.5, -0.2, DOME(0.44), b, 12, M0); D.bar(s * 7.1, 8.0, -0.2, s * 7.1, 8.6, -0.2, 0.03, '#ffc52a', 4, M0); }
    });
  }
  const flat = (x, z, w, h, c, a, k) => at(x, z, a, () => { D.box(0, 0, -3, w, h, 6, c, { d: 0.5 }); const n = Math.floor(h / 3), m = Math.max(2, Math.round(w / 2)); for (let f = 0; f < n; f++) { for (let i = 0; i < m; i++) { const q = -w / 2 + (i + 0.5) * w / m; K.panel(D, q - 0.5, q + 0.5, f * 3 + 1.0, f * 3 + 2.3, 0.03, (i * 7 + f * 3 + k) % 5 < 2 ? '#7a4a34' : '#3f6a78', { g: (i + f + k) % 3 ? 0 : 2.5, d: 0 }); } D.box(0, f * 3 + 2.86, -3, w + 0.3, 0.16, 6.3, '#fff3da', M0); } D.box(0, h, -0.1, w + 0.2, 0.7, 0.2, c, M0); if (k % 2) K.tank(D, w * 0.2, h, -2.6, 1.5, k % 4 ? '#2668b0' : '#2f3550'); else { D.box(-w * 0.2, h, -3.2, 2.6, 2.3, 2.6, c, M0); } });
  const TOWN = ['#ffd9a8', '#bfe0e6', '#ffbfa0', '#d9e8b8', '#fff0c8', '#cfc6ec', '#f6c8d0'];
  function* roofs() {
    // the second row, looking over the shoulders of the first
    K.house({ x0: -30, x1: -22.5, z: -19.8, n: 4, col: '#ffd9a8', plan: ['www', 'aba', 'wbw', 'www'], tk: 0.4 }); yield; K.house({ x0: -21.5, x1: -14.4, z: -20.9, n: 4, col: '#bfe3d0', plan: ['ww', 'bw', 'wb', 'bw'], shut: '#8a3a2c', tk: 0.7 }); K.house({ x0: -13.4, x1: -6.8, z: -22.5, n: 2, col: '#ffc0a0', plan: ['ww', 'ab'], roof: 'tin', rise: 1.9 }); yield; K.house({ x0: -4.3, x1: 3.5, z: -22.9, d: 9, n: 3, col: '#a8d4ec', plan: ['www', 'wbw', 'aba'], tk: 0.72, shut: '#c8452c', rail: '#c8452c' }); at(-4.32, 0, -PI / 2, () => { stuck('ad1', -26.0, 6.7, 4.3, 0, 0.03); for (const y of [1.2, 4.2]) K.windowAt(D, -29.7, y, 0.02, 1.0, 1.35, { col: '#a8d4ec', shut: '#c8452c', leaves: 0 }); }); yield;
    K.house({ x0: 5.5, x1: 13.0, z: -19.7, d: 9, n: 3, col: '#ffe08a', plan: ['www', 'bwb', 'aba'], tk: 0.3, shut: '#2f7a4a', rail: '#2f7a4a' }); K.house({ x0: 35.4, x1: 42.6, z: -18.8, n: 2, col: '#f6b8a8', plan: ['www', 'bab'], roof: 'tin', red: '#3f8f72' });
    yield; starMosque(24.6, -20.6); minaret(16.4, -23.0, 12.6); yield;
    // green comes up between them wherever there is a courtyard
    FL.seed(1417); const mid = { s: 0.27, w: 0.5, sway: 0.2, under: 'spray', count: 4, out: 0.6, loose: 1 }, tree = (x, z, h, r, n, kind, o) => FL.grow(D, K.leafFar, Object.assign({ x, z, h, r, n, blobs: 7, w: 0.30, flat: 0.9, bark: '#6b4438', leaf: Object.assign({}, mid, { kind, sy: 0.78 }) }, o)), bl = (kind, s) => ({ kind, s, w: 0.66, sy: 0.62, sway: 0.26, core: 0, count: 4, out: 0.6, loose: 1 });
    yield* tree(-8.4, -17.9, 4.6, 3.2, 1300, 'mango'); yield* tree(-2.6, -18.7, 4.4, 2.9, 1100, 'rain'); yield* tree(15.6, -18.3, 4.0, 2.6, 900, 'leaf', { flat: 0.76, bloom: bl('bloom', 0.22), bloomK: 1.7 }); yield* tree(34.0, -15.9, 4.4, 3.4, 1300, 'mango'); yield* tree(-31.6, -16.9, 5.4, 3.6, 1200, 'rain'); FL.palm(D, K.leafFar, { x: 20.2, z: -17.9, h: 8.6, lean: 0.8, len: 2.8, fat: 1.4 }); FL.palm(D, K.leafFar, { x: -12.0, z: -19.3, h: 9.4, lean: -0.7, len: 2.8, fat: 1.4 }); FL.palm(D, K.leafFar, { x: 14.8, z: -23.8, h: 10.6, lean: 0.7, len: 3.0, fat: 1.5 });
    const big = { s: 0.46, w: 0.52, sway: 0.18, under: 'spray', count: 4, out: 0.6, loose: 1 }; for (const t of [[-40, -20, 5.4, 4.6, 'mango'], [-20, -30, 6.0, 5.0, 'rain'], [-7, -31, 6.2, 4.8, 'mango'], [8, -30, 6.0, 5.0, 'rain'], [22, -33, 6.4, 5.4, 'mango'], [41, -28, 6, 5.2, 'rain'], [43, -7, 5.4, 4.6, 'mango'], [43, 7, 5.6, 5.0, 'rain'], [-14, 30, 6, 5, 'mango'], [12, 31, 6, 5, 'rain']]) { (t[1] > 25 ? K.inFront : f => f(K))(k => FL.tree(k.far, k.leafFar, { x: t[0], z: t[1], h: t[2], r: t[3], n: 560, blobs: 5, w: 0.34, flat: 0.95, bark: '#6b4438', leaf: Object.assign({}, big, { kind: t[4], sy: 0.8 }) })); yield; }            // (the two in the south stand in front of the wide camera, and are there only for one that looks their way)
  }
  function* skyline() {
    for (let i = 0; i < 26; i++) { const x = -82 + i * 6.6 + K.R(-1, 1); flat(x, -35 - ((i * 7) % 4) * 6 - K.R(0, 3), K.R(5, 7.5), K.R(9, 15), K.pick(TOWN), 0, i); } for (let i = 0; i < 4; i++) for (const s of [-1, 1]) flat(s * (60 + ((i * 5) % 3) * 6), -26 + i * 6.6, K.R(5, 7), K.R(8, 14), K.pick(TOWN), -s * PI / 2, i + (s > 0 ? 3 : 0)); yield; K.inFront(k => { const far = K; use(k); for (let i = 0; i < 20; i++) flat(-66 + i * 7 + K.R(-1, 1), 38 + ((i * 7) % 3) * 6, K.R(5, 7.5), K.R(9, 15), K.pick(TOWN), PI, i); use(far); });      // the wide camera stands among these
    for (const q of [[-29, 9, 7, 9, 0.2], [-30.5, 16, 7, 12, 0.2], [28.5, 12, 7, 9.5, -0.2], [30.5, 21, 7, 11, -0.2], [38.5, -13, 6, 8, 0], [-38.5, 13, 7, 10, 0.3]]) flat(q[0], q[1], q[2], q[3], K.pick(TOWN), q[0] < 0 ? PI / 2 : -PI / 2, (q[3] * 2) | 0);
  }

  // ------------------------------------------------------------------ the near side. For the main camera its houses are cut off at the ankle; whoever looks the other way sees them whole
  // [x0, x1, wall, storeys, floor, how it is laid]
  const CUT = [[-20.4, -13.2, '#a8d8ea', 2, '#e2cda2', 2], [-13.16, -6.4, '#f3d67a', 3, '#5a9a88', 1], [-4.6, 1.8, '#f2a0a8', 2, '#b8483a', 0], [1.84, 7.4, '#8fd6cc', 3, '#dcc394', 2], [7.44, 12.8, '#ffe0a0', 1, '#5f86a0', 1], [12.84, 20.4, '#e98a5a', 3, '#d6b680', 2]];
  // old floors. 0: red oxide with a dark border and a flower in the middle, 1: chequered, 2: cream tiles with a small diamond at every corner
  function floor(a, b, z0, z1, y, c, kind) {
    const O = { ink: 0, d: 0.4 }, q = (x0, x1, w0, w1, col) => D.quad([x0, y, w1], [x1, y, w1], [x1, y, w0], [x0, y, w0], col, O), dk = lin(c, 0.78), w = b - a, h = z1 - z0;
    if (kind === 0) {
      for (const [e, k] of [[0.30, 0.13], [0.52, 0.04]]) { q(a + e, b - e, z0 + e, z0 + e + k, dk); q(a + e, b - e, z1 - e - k, z1 - e, dk); q(a + e, a + e + k, z0 + e + k, z1 - e - k, dk); q(b - e - k, b - e, z0 + e + k, z1 - e - k, dk); }
      const x = (a + b) / 2, z = z0 + 1.9, P = (t, r) => [x + Math.cos(t) * r, y, z - Math.sin(t) * r]; for (let i = 0; i < 12; i++) { const t = i / 12 * TAU, r = i % 2 ? 0.52 : 0.78; D.quad(P(t, 0.14), P(t - 0.17, r * 0.62), P(t, r), P(t + 0.17, r * 0.62), i % 2 ? '#e8c48a' : dk, O); }
    } else if (kind === 1) { const n = Math.round(w / 0.62), m = Math.round(h / 0.62); for (let i = 0; i < n; i++) for (let j = 0; j < m; j++) if ((i + j) % 2) q(a + w * i / n, a + w * (i + 1) / n, z0 + h * j / m, z0 + h * (j + 1) / m, lin(c, 1.16)); }
    else { const n = Math.round(w / 0.80), m = Math.round(h / 0.80); for (let i = 1; i < n; i++) q(a + w * i / n - 0.012, a + w * i / n + 0.012, z0, z1, dk); for (let j = 1; j < m; j++) q(a, b, z0 + h * j / m - 0.012, z0 + h * j / m + 0.012, dk); for (let i = 1; i < n; i++) for (let j = 1; j < m; j++) { const x = a + w * i / n, z = z0 + h * j / m, r = 0.12, e = y + 0.006; D.quad([x - r, e, z], [x, e, z + r], [x + r, e, z], [x, e, z - r], (i + j) % 2 ? '#a8503c' : '#4f7f78', O); } }
  }
  // school bags thrown down the moment the bell rang
  const bag = (x, z, r, c, e) => { T.push().move(x, 0.13, z).ry(r).rx(-0.2); T.box(0, 0, 0, 0.36, 0.40, 0.18, c, M0); T.box(0, 0.40, 0, 0.28, 0.07, 0.15, c, M0); T.box(0, 0.04, 0.115, 0.26, 0.20, 0.07, lin(c, 0.68), M0); T.box(0, 0.35, 0.095, 0.36, 0.03, 0.02, e, M0); T.tube([[-0.08, 0.45, 0], [0, 0.56, 0], [0.08, 0.45, 0]], 0.018, '#2f3550', 5, M0); T.pop(); };
  // a carrom board on a cane stool, the pieces as they were left
  function carrom(x, z, a) {
    at(x, z, a, () => {
      const m = M0; T.lathe(0, 0, 0, [[0.24, 0], [0.25, 0.04], [0.16, 0.15], [0.25, 0.27], [0.25, 0.30], [0, 0.30]], '#e0a85a', 12, m); T.box(0, 0.30, 0, 0.92, 0.07, 0.92, '#7a3a1c', m); T.quad([-0.38, 0.385, 0.38], [0.38, 0.385, 0.38], [0.38, 0.385, -0.38], [-0.38, 0.385, -0.38], '#f6d9a0', N0);
      for (const s of [-1, 1]) for (const e of [-1, 1]) T.cyl(s * 0.33, 0.386, e * 0.33, 0.05, 0.05, 0.006, '#2b1a1c', 10, N0); T.cyl(0, 0.386, 0, 0.10, 0.10, 0.006, '#d8452c', 14, N0); for (let i = 0; i < 13; i++) { const t = i * 2.4, r = 0.05 + 0.019 * i; T.cyl(Math.cos(t) * r, 0.392, Math.sin(t) * r, 0.026, 0.026, 0.016, i === 4 ? '#e2302c' : i % 2 ? '#2b2230' : '#fffaf0', 8, m); }
      for (const s of [-1, 1]) { T.box(s * 0.80, 0, K.R(-0.1, 0.1), 0.26, 0.15, 0.36, '#c98440', m); T.box(K.R(-0.1, 0.1), 0, s * 0.80, 0.36, 0.15, 0.26, '#c98440', m); }
    }, 0.12);
  }
  // a low bed with a quilt that somebody's aunt has stitched from old saris
  function chowki(x, z, a, c, e) { at(x, z, a, () => { const m = M0; T.box(0, 0.22, 0, 2.0, 0.08, 1.12, '#a8622c', { d: 0.3 }); for (const s of [-1, 1]) for (const k of [-1, 1]) T.box(s * 0.9, 0, k * 0.46, 0.10, 0.22, 0.10, '#7a4020', m); T.box(0.14, 0.30, 0, 1.72, 0.05, 1.14, c, m); for (let i = 0; i < 4; i++) for (let j = 0; j < 3; j++) { const p = -0.44 + i * 0.42, q = -0.36 + j * 0.36; T.quad([p - 0.13, 0.362, q], [p, 0.362, q + 0.12], [p + 0.13, 0.362, q], [p, 0.362, q - 0.12], (i + j) % 2 ? e : '#fff3d2', N0); } T.ball(-0.74, 0.38, 0, 0.17, '#fff3da', m, 0.95, 0.5, 2.1, 9, 6); }, 0.12); }
  // the hand pump at which half the lane washes its feet
  function pump(x, z, a) {
    at(x, z, a, () => {
      const g = '#2f8a5a', m = M0; T.cyl(0.15, 0, 0, 0.92, 0.92, 0.07, '#b5a596', 18, { d: 0.7 }); T.cyl(0, 0.07, 0, 0.075, 0.06, 0.42, g, 9, m); T.cyl(0, 0.49, 0, 0.10, 0.13, 0.36, g, 12, m); T.cyl(0, 0.85, 0, 0.155, 0.155, 0.04, g, 12, m); T.tube([[0.10, 0.60, 0], [0.27, 0.62, 0], [0.36, 0.50, 0]], [0.05, 0.046, 0.046], g, 8, m); T.bar(0, 0.89, 0, 0, 1.02, 0, 0.02, '#c9d3da', 5, m); T.tube([[0.12, 0.96, 0], [-0.10, 1.04, 0], [-0.50, 0.88, 0], [-0.72, 0.60, 0]], [0.032, 0.03, 0.024, 0.02], g, 6, m);
      T.lathe(0.40, 0.07, 0, [[0.13, 0], [0.17, 0.27], [0.155, 0.27], [0.15, 0.20], [0, 0.20]], '#e2402c', 12, m); T.cyl(0.40, 0.27, 0, 0.15, 0.15, 0.006, '#8fd0e0', 12, { d: 0, g: 0.2, ink: 0 });
    });
  }
  // a cat that sits and watches. c: its fur, d: its stripes
  function cat(x, y, z, a, c, d, s) {
    at(x, z, a, () => {
      const o = M0; T.push().scale(s || 1); T.ball(0, 0.15, 0, 0.13, c, o, 0.95, 1.25, 1.05, 11, 9); T.ball(0, 0.22, 0.05, 0.09, c, o, 0.95, 1.2, 0.9, 9, 7); T.ball(0, 0.385, 0.055, 0.095, c, o, 1.10, 0.95, 1, 11, 8); T.ball(0, 0.365, 0.13, 0.04, '#fff3e0', o, 1.2, 0.8, 0.7, 7, 5); T.ball(0, 0.376, 0.158, 0.011, '#e8807a', o, 1, 1, 1, 5, 4);
      for (const e of [-1, 1]) { T.lathe(e * 0.056, 0.445, 0.045, [[0.036, 0], [0, 0.080]], c, 4, o); T.ball(e * 0.038, 0.402, 0.137, 0.014, '#1c1424', o, 1, 1.2, 0.6, 6, 5); T.bar(e * 0.045, 0, 0.115, e * 0.04, 0.18, 0.085, 0.027, c, 6, o); T.ball(e * 0.085, 0.08, 0.015, 0.085, c, o, 0.7, 0.95, 1.2, 9, 7); T.ball(e * 0.045, 0.018, 0.135, 0.030, '#fff3e0', o, 1, 0.6, 1.3, 6, 5); }
      for (let i = 0; i < 3; i++) { const h = 0.14 + i * 0.065, k = Math.sqrt(Math.max(0, 1 - Math.pow((h - 0.15) / 0.1625, 2))), p = []; for (let j = 0; j <= 6; j++) { const t = -1.1 + j / 6 * 2.2; p.push([Math.sin(t) * (0.1235 * k + 0.002), h - Math.abs(t) * 0.02, -Math.cos(t) * (0.1365 * k + 0.002)]); } T.tube(p, [0.004, 0.012, 0.014, 0.016, 0.014, 0.012, 0.004], d, 5, N0); } for (const e of [-0.03, 0, 0.03]) T.bar(e, 0.465, 0.09, e * 1.4, 0.468, 0.02, 0.007, d, 4, N0);
      T.tube([[0, 0.05, -0.11], [0.10, 0.03, -0.17], [0.22, 0.03, -0.11], [0.26, 0.035, 0.02], [0.22, 0.05, 0.08]], [0.030, 0.029, 0.027, 0.024, 0.012], c, 7, { d: 0, wf: t => t * 0.02 }); T.pop();
    }, y);
  }
  const kolshi = (x, y, z, s, c) => T.lathe(x, y, z, [[0.10 * s, 0], [0.20 * s, 0.07 * s], [0.23 * s, 0.18 * s], [0.18 * s, 0.30 * s], [0.08 * s, 0.36 * s], [0.08 * s, 0.40 * s], [0.13 * s, 0.45 * s], [0.06 * s, 0.44 * s]], c || '#c9683a', 12, { d: 0.2 });
  // What stands about in these rooms keeps behind the place where the camera of a scene may go
  function ankles() {
    T.box(0, 0, (HW + NEAR) / 2 + 0.02, EX * 2, 0.17, NEAR - HW - 0.04, '#e9cda0', { d: 0.8 }); const Z0 = NEAR + 0.32, Z1 = NEAR + 6.2, zm = NEAR + 3.1, zw = NEAR + 0.13;
    for (const [a, b, c, n, f, k] of CUT) {
      T.box((a + b) / 2, 0, zm, b - a - 0.02, 0.12, 6.1, f, { d: 0.6 }); floor(a + 0.22, b - 0.22, Z0, Z1, 0.132, f, k);
      for (const x of [a + 0.11, b - 0.11]) { T.box(x, 0, zm, 0.22, 0.24, 6.1, c, { d: 0.8 }); D.box(x, 0.24, zm, 0.14, 0.012, 6.0, '#c4603a', N0); } const door = n % 2 ? a + 1.6 : b - 1.6; for (const [p, q] of [[a, door - 0.6], [door + 0.6, b]]) { T.box((p + q) / 2, 0, zw, q - p, 0.24, 0.22, c, { d: 0.8 }); D.box((p + q) / 2, 0.24, zw, q - p - 0.08, 0.012, 0.14, '#c4603a', N0); } T.box(door, 0, zw, 1.2, 0.19, 0.34, SLAB, { d: 0.4 });
    }
    T.box(0, 0, NEAR + 7.4, EX * 2, 0.05, 2.4, '#b98a70', { d: 1, ink: 0 });
    [[-11.2, '#7a3fc0', '#ffc52a'], [-10.7, '#ff7a1f', '#2f3550'], [-10.15, '#1f8fd0', '#ffe08a'], [4.1, '#e2344e', '#2f3550'], [4.65, '#1fae7a', '#ffe08a'], [15.4, '#ffb21e', '#7a3fc0'], [15.95, '#1f6fd0', '#ffe08a'], [-14.4, '#e2344e', '#fff3d2']].forEach((b, i) => bag(b[0], 11.3 + (i % 3) * 0.1, K.R(-0.5, 0.5) + (i % 2 ? PI : 0), b[1], b[2]));
    // sandals in pairs, water, a drum that is waiting for a goal, two cats who have come early
    for (let i = 0; i < 18; i++) T.push().move(-9.2 + ((i / 2) | 0) * 0.36 + (i > 9 ? 9.6 : 0) + (i % 2) * 0.12, 0.17, HW + 0.40 + K.R(-0.03, 0.03)).ry(K.R(-0.4, 0.4)).box(0, 0, 0, 0.085, 0.03, 0.22, K.pick(['#2f7fd0', '#e2344e', '#ffc52a', '#2f3550', '#1fae7a']), M0).pop(); for (const x of [-9.7, 5.2, 5.4, 14.9]) { T.cyl(x, 0.13, 11.4, 0.045, 0.045, 0.20, '#8fd0f0', 8, { d: 0, g: 0.1 }); T.cyl(x, 0.33, 11.4, 0.03, 0.03, 0.05, '#1f6fd0', 7, M0); }
    T.push().move(0.6, 0.34, 11.5).ry(0.3).rz(PI / 2); T.cyl(0, -0.30, 0, 0.19, 0.19, 0.60, '#c8322c', 14, M0); for (const s of [-1, 1]) T.cyl(0, s * 0.30 - 0.025, 0, 0.21, 0.21, 0.05, '#ffe9b8', 14, M0); for (let i = 0; i < 6; i++) { const t = i / 6 * TAU; T.bar(Math.cos(t) * 0.195, -0.28, Math.sin(t) * 0.195, Math.cos(t + 0.5) * 0.195, 0.28, Math.sin(t + 0.5) * 0.195, 0.008, '#ffe9b8', 4, M0); } T.pop();
    cat(-4.49, 0.25, 11.35, PI - 0.3, '#ff9f3a', '#c8641c', 1.15); cat(12.95, 0.25, 11.5, PI + 0.35, '#fff3e0', '#3a2f3f', 1.05);
    carrom(-9.3, 12.4, 0.25); chowki(-16.6, 12.3, 0.05, '#c8322c', '#ffc52a'); chowki(17.1, 12.4, -0.06, '#2f6fb8', '#ff9f5a'); pump(-5.62, 12.0, -0.5); at(0, 0, 0, () => { kolshi(-19.6, 0, 11.6, 1.0); kolshi(-19.1, 0, 11.75, 0.85, '#b8562e'); kolshi(0.95, 0, 12.3, 0.95); }, 0.12); T.box(-1.3, 0.12, 12.3, 1.5, 0.03, 1.1, '#e0b45a', M0); for (let i = 0; i < 5; i++) D.box(-1.85 + i * 0.28, 0.151, 12.3, 0.07, 0.006, 1.08, i % 2 ? '#c8322c' : '#2f7a4a', N0); for (const q of [[-1.0, 12.1], [-1.5, 12.45]]) { T.cyl(q[0], 0.155, q[1], 0.075, 0.085, 0.012, '#ffffff', 10, M0); T.cyl(q[0], 0.165, q[1], 0.045, 0.055, 0.06, '#fffaf0', 10, M0); }
    T.box(5.9, 0.12, 12.2, 0.90, 0.40, 0.52, '#2f7fb0', { d: 0.3 }); T.box(5.9, 0.52, 12.2, 0.94, 0.07, 0.56, '#3f97cc', M0); T.box(5.9, 0.42, 12.475, 0.10, 0.12, 0.03, '#ffc52a', M0); T.push().move(5.16, 0.13, 12.2).rz(-0.42).rx(0.12); T.box(0, 0, 0, 0.11, 0.52, 0.045, '#f0cf94', M0); T.bar(0, 0.52, 0, 0, 0.80, 0, 0.018, '#c8322c', 6, M0); T.pop();
    for (const q of [[8.2, 11.5, 'pink'], [8.75, 11.35, 'bloom'], [9.3, 11.55, null], [11.9, 11.4, 'sonalu'], [19.3, 11.5, 'pink'], [19.8, 11.7, 'bloom'], [12.35, 11.75, 'pink']]) K.pot(q[0], 0.12, q[1], 0.95, 'leaf', q[2]);
  }
  // their shade is there for everybody: nobody can see what throws it
  function shade() {
    const S = new E.Soup(); for (const [a, b, , n] of CUT) { const h = GF + FH * (n - 1) + RAIL; S.box((a + b) / 2, 0, NEAR + 3, b - a, h, 6.0, [0, 0, 0]); if (n > 1) S.box(a + (b - a) * 0.7, h - RAIL, NEAR + 2.3, 2.4, 2.3, 2.2, [0, 0, 0]); } S.box(-5.5, 2.6, NEAR + 0.5, 1.9, 0.10, 1.0, [0, 0, 0]);
    const m = new G.THREE.Mesh(S.geometry(), new G.THREE.MeshBasicMaterial({ colorWrite: false, depthWrite: false, side: G.THREE.DoubleSide })); m.castShadow = true; m.receiveShadow = false; m.frustumCulled = false; m.renderOrder = -9; K.root.add(m);
  }
  function fronts() {
    return K.inFront(function* (k) {
      const far = [K, T, D, A]; use(k); south = 1;
      yield* at(0, NEAR, PI, function* () {                // (in here +x is the left end of the pitch)
        const L = i => ({ x0: -CUT[i][1], x1: -CUT[i][0], c: CUT[i][2] });
        town(Object.assign(L(5), { shut: '#1f6f8a', t: '#ffe9bf', down: [['s', 1.4, { a: '#ffb21e', b: '#c8322c', sign: 'paan', sw: 1.8 }, 1, 3], ['p', 1, '#7a5a34'], ['d', 0.8, '#1f7f5e', 0, 1]], up: [['F', 'b', 'F'], ['h', 'o', 'h']], pil: 1 })); yield;
        town(Object.assign(L(4), { shut: '#8a3a2c', down: [['s', 1.5, { a: '#1f8fb8', sign: 'tailor', sw: 2.0 }], ['d', 0.8, '#8a3a2a', 0.8, -1], ['r', 1, '#c98a2a']], up: [] })); yield; town(Object.assign(L(3), { shut: '#c8452c', t: '#fffaf0', top: 'balus', vine: 1, down: [['d', 0.8, '#5a3a7a', 0, 1], ['r', 1.2, '#7a8f5a'], ['w', 1, 1]], up: [['G', 'G', 'G'], ['F', 'o', 'F']], pil: 1 })); yield;
        town(Object.assign(L(2), { shut: '#1f7f5e', down: [['w', 1, 1], ['d', 0.8, '#1f6f8a', 0.8, 1], ['s', 1.4, { a: '#e2344e', b: '#ffd23e', sign: 'tea', sw: 1.4, tea: 1 }]], up: [['G', 'G', 'h']], gal: { rail: 'wood', col: '#8a4a2a', roof: '#d2562f', hold: [-1.62, 0.12, 1.88] } })); yield; town(Object.assign(L(1), { shut: '#1f7f9a', top: 'balus', vine: 1, pil: 1, gal: { hold: [8.24, 9.02, 10.54, 11.32] }, down: [['r', 1.2, '#d98a3a'], ['d', 0.8, '#8a3a2a', 0.8, 1], ['r', 1.2, '#4f8fae']], up: [['F', 'G', 'G', 'F'], ['o', 'F', 'F', 'h']] })); yield;
        town(Object.assign(L(0), { shut: '#8a4a2a', t: '#fffaf0', down: [['p', 1, '#a8683a'], ['w', 1], ['d', 0.8, '#1f7f5e', 0, -1]], up: [['h', 'b', 'o']] }));
        stuck('cup', 15.3, 3.07, 3.4); stuck('film', -15.5, 1.75, 0.8, 0.02, 0.09); stuck('chalk2', -8.22, 1.15, 1.05, 0, 0.045); for (const q of [[15.18, 4.25, 0, 0.6, 0.8], [18.75, 3.02, 3, 0.7, 0.26], [-3.62, 2.9, 3, 0.7, 0.3], [-19.2, 3.0, 2, 0.4, 0.5]]) bricks(q[2], q[0], q[1], q[3], q[4]);
        yield;
        // green and washing, a bench for those who have seen better matches, a cat, pigeons
        for (const q of [[13.5, 'pink'], [12.86, null], [6.7, 'sonalu'], [4.35, 'bloom'], [-1.92, 'pink'], [-7.0, null], [-12.55, 'pink'], [-20.1, 'bloom']]) K.pot(q[0], 0.17, 0.20, 1.25, 'leaf', q[1]); const over = (x, w, h, a, b) => K.cloth(T, x, 4.50, 0.985, w, h, a, b); over(9.4, 0.62, 0.62, '#e2344e', '#fff3d2'); over(-3.2, 0.56, 0.58, '#ffc52a', '#d8264e'); over(-6.1, 0.70, 0.62, '#2f8fd0', '#fff3d2'); over(1.4, 0.5, 0.5, '#fff3d2', '#1f8fb8');
        for (const x of [3.35, -13.7]) { T.box(x, 0.50, 0.28, 1.15, 0.06, 0.30, '#d98a42', { d: 0.3 }); for (const e of [-0.45, 0.45]) T.box(x + e, 0.17, 0.28, 0.07, 0.33, 0.24, '#a8622c', M0); } who('uncle', 'bench', 3.05, 0.56, 0.26, 0.15, { exact: 1, shirt: '#fdf8ea', low: '#2f7fb0' }); who('man', 'bench', 3.68, 0.56, 0.26, -0.1, { exact: 1, shirt: '#ffc52a' }); who('uncle', 'bench', -13.7, 0.56, 0.26, 0.1, { exact: 1, low: '#c21f2e' }); cat(9.7, 0.17, 0.32, 0.2, '#fff3e0', '#e08a3a', 1.1);
        bougain([[6.55, 6.70, 0.10, 0.44], [6.78, 6.08, 0.26, 0.44], [6.48, 5.46, 0.26, 0.36], [6.86, 4.92, 0.24, 0.28], [7.35, 6.62, 0.08, 0.32]], [[6.50, 0.17, 0.12], [6.56, 1.8, 0.10], [6.50, 3.6, 0.14], [6.58, 5.2, 0.18]]); bougain([[-7.42, 4.30, 0.04, 0.32], [-7.70, 4.14, 0.16, 0.38], [-7.50, 3.66, 0.20, 0.28], [-8.4, 4.40, 0.02, 0.24]]); for (const q of [[17.2, 3.62], [0.4, 6.42], [-4.6, 6.40], [-15.8, 6.38]]) weeds(q[0], q[1], 0.18);
        yield; garden(-1.2, 1.4, GF + FH + RAIL + 0.04, 4); garden(-12.2, -10.4, GF + RAIL + 0.04, 4); garden(14.2, 16.2, GF + FH + RAIL + 0.04, 4); airing(-9.9, -8.0, GF, -1.4, 4); airing(2.2, 4.1, GF + FH, -1.5, 4); who('boy', 'stand', -11.4, GF + 0.02, -0.8, 0.1, { hard: 2 }); who('braids', 'stand', -10.7, GF + 0.02, -0.8, -0.1, { hard: 2 }); for (const q of [[17.6, GF + FH + 0.77, 0.4], [18.0, GF + FH + 0.77, 2.6], [-9.0, GF + 0.77, 0.6]]) { T.push().move(q[0], q[1], -0.06).ry(q[2]).scale(1.5); dove(T, null, 0); T.pop(); }
        // the gap between two of them, and who stands about in front
        T.box(5.5, 0, -0.2, 1.76, 2.5, 0.2, '#d9a06a', { d: 1 }); T.box(5.5, 2.5, -0.2, 1.8, 0.12, 0.34, CREAM, { d: 0.4 }); stuck('nopost', 5.5, 2.26, 1.6, 0.015, -0.085); stuck('k2', 4.98, 1.66, 0.5, -0.05, -0.08); stuck('k1', 5.52, 1.70, 0.5, 0.04, -0.08); stuck('k3', 6.05, 1.65, 0.5, -0.02, -0.08); [['boy', 'stand', 6.9], ['aunty', 'stand', -1.0], ['man', 'fold', 1.9], ['uncle', 'fold', -10.6], ['scarf', 'stand', 11.0], ['man', 'fold', 16.4], ['crop', 'stand', 5.7], ['bob', 'stand', 5.2]].forEach(q => who(q[0], q[1], q[2], 0.17, 0.22, 0, { hard: 1.3 }));
      });
      yield; for (const q of [[-23, 27, 7, 10], [-14, 25, 7, 13], [-5, 28, 7, 9], [5, 26, 7, 12], [14, 27, 7, 10], [23, 26, 7, 12]]) flat(q[0], q[1], q[2], q[3], K.pick(TOWN), PI, (q[3] + 1) | 0); south = 0; use(far[0]);
    });
  }

  // ------------------------------------------------------------------ nets at both ends, and whatever hangs over the lane
  // a low wall with bamboo posts and a net on it, so that a hard shot does not end up in somebody's biryani
  // The net is green nylon, so that the white one of the goal stands out in front of it
  const MOUTH = 2.03;                                                  // from the middle of the goal to where the wall ends
  // a bamboo post of the net: thicker at each joint
  function cane(x0, x1, h) { const P = [], r = [], c = [], n = 10; for (let i = 0; i <= n; i++) for (const [o, w, k] of i && i < n ? [[-0.02, 0.034, 1], [0, 0.043, 0.72], [0.02, 0.034, 1]] : [[0, 0.036, 1]]) { P.push([lerp(x0, x1, i / n), i / n * h + o, -0.04]); r.push(w); c.push(lin('#d9b56a', k)); } T.tube(P, r, c, 5, { d: 0.2 }); }
  function endNet(sd, N) {
    at(sd * HL, 0, -sd * PI / 2, () => {
      const h = 5.05, p = [-HW + 0.05, -7.2, -4.6, -MOUTH, MOUTH, 4.6, 7.2, HW - 0.05], n0 = p.length - 1; for (const x of p) cane(x, x + K.R(-0.05, 0.05), h + K.R(0.10, 0.30)); const dip = x => { for (let i = 0; i < n0; i++) if (x <= p[i + 1] + 1e-6) return Math.sin(PI * (x - p[i]) / (p[i + 1] - p[i])) * 0.12; return 0; }; N.push().move(sd * HL, 0, 0).ry(-sd * PI / 2);
      for (const s of [-1, 1]) { const m = s * (HW + MOUTH) / 2, w = HW - MOUTH; T.box(m, 0, -0.13, w, 0.46, 0.22, sd < 0 ? '#5fb0a4' : '#e8a45c', { d: 1 }); T.box(m, 0.46, -0.13, w + 0.05, 0.07, 0.28, SLAB, { d: 0.5 }); bricks(3, m - 1.9, 0.24, 1.1, 0.34, -0.005); bricks(3, m + 1.4, 0.22, 0.8, 0.30, -0.005); }
      for (const [a, b, y0] of [[-HW, -MOUTH, 0.50], [MOUTH, HW, 0.50], [-MOUTH, MOUTH, 2.02]]) { const n = Math.round((b - a) * 2.4), k = N.k; N.sheet(n, 3, (u, v) => { const x = lerp(a, b, u); return [x, lerp(y0, h - dip(x), v), Math.sin(u * 23 + v * 2) * 0.02]; }, [1, 1, 1], null); for (let i = k; i < N.k; i++) { N.t[i * 2] *= (b - a) / 0.24; N.t[i * 2 + 1] *= (h - y0) / 0.24; } const r = []; for (let i = 0; i <= n; i++) { const x = lerp(a, b, i / n); r.push([x, h - dip(x), 0]); } T.tube(r, 0.014, '#2f7a6a', 4, M0); if (y0 > 1) T.bar(a, y0, 0, b, y0, 0, 0.012, '#2f7a6a', 4, M0); } N.pop();
    });
  }
  function endNets() {
    const N = new E.Soup(), M = GG.set.netFine, Q = G.THREE; endNet(-1, N); endNet(1, N); const m = new Q.Mesh(N.geometry(), new Q.ShaderMaterial({ transparent: true, depthWrite: false, side: Q.DoubleSide, uniforms: Object.assign({}, M.uniforms, { al: { value: 0.40 } }), vertexShader: M.vertexShader.replace('vec3(0.95, 0.92, 0.80)', 'vec3(0.10, 0.36, 0.29)'), fragmentShader: M.fragmentShader }));
    m.renderOrder = 3; m.frustumCulled = false; K.root.add(m); G.mirrorHide.push(m);
  }
  // bulbs on a wire: grey glass by day, at night the light of the lane. a, b: its ends
  function bulbs(a, b, sag, n) {
    K.wire(T, a, b, sag, 0.010); const at = t => [lerp(a[0], b[0], t), lerp(a[1], b[1], t) - Math.sin(PI * t) * sag - 0.08, lerp(a[2], b[2], t)], m = Math.round(U.len(b[0] - a[0], b[1] - a[1], b[2] - a[2]) / 4.2);
    for (let i = 1; i < n; i++) { const p = at(i / n); D.ball(p[0], p[1], p[2], 0.075, i % 3 ? '#ffe6a0' : i % 2 ? '#ff9a70' : '#9fe0d0', { g: 5, d: 0, ink: 0 }, 1, 1.25, 1, 4, 3); K.light(T, p[0], p[1], p[2], { k: 0, halo: 0.34 }); }
    for (let i = 0; i < m; i++) { const p = at((i + 0.5) / m); K.light(T, p[0], p[1], p[2], { r: 7, k: 0.5, halo: 0 }); }
  }
  // paper flags that throw no shadow: across the lane it would be one more line on the pitch
  const FLAG = ['#ffb21e', '#e8322c', '#fff3d2', '#e8408a', '#2f7fd8', '#1fae5a', '#ff7a1f'];
  function bunting(a, b, sag, n) { const l = U.len(b[0] - a[0], b[2] - a[2]), ex = (b[0] - a[0]) / l * 0.13, ez = (b[2] - a[2]) / l * 0.13, P = t => [lerp(a[0], b[0], t), lerp(a[1], b[1], t) - Math.sin(PI * t) * sag, lerp(a[2], b[2], t)], p = []; for (let i = 0; i <= 24; i++) p.push(P(i / 24)); D.tube(p, 0.008, '#fff0cd', 3, M0); for (let i = 1; i < n; i++) { const q = P(i / n), c = lin(FLAG[i % 7]), w = Math.sin(PI * i / n) * 0.12, o = { ink: 0, d: 0, w }, k = D.k; D.v(q[0] - ex, q[1], q[2] - ez, -0.3, 0.2, 1, c, o); D.v(q[0] + ex, q[1] - 0.01, q[2] + ez, -0.3, 0.2, 1, c, o); D.v(q[0], q[1] - 0.34, q[2] + 0.02, -0.3, 0.2, 1, c, { ink: 0, d: 0, w: w + 0.13 }); D.tri(k, k + 2, k + 1); } }
  function overhead() {
    const P = [[-18.85, -9.25, 8.2], [4.5, -10.4, 8.8], [18.85, -9.25, 8.1]]; for (const p of P) K.pole(p[0], p[1], p[2]);
    for (let i = 0; i < 2; i++) { const a = P[i], b = P[i + 1]; for (const [y, s] of [[0.15, -0.7], [0.15, 0.45], [0.75, -0.7], [0.75, 0.45], [1.5, 0.1], [1.7, 0.1], [1.95, 0.12]]) K.wire(T, [a[0] + s, a[2] - y, a[1] + 0.1], [b[0] + s, b[2] - y, b[1] + 0.1], K.R(0.35, 1.1), K.R(0.012, 0.019)); }
    // every house has helped itself; nobody knows any more which wire is whose
    for (const q of [[1, 1.6, 6.25, -10.6], [1, 2.9, 5.6, -10.6], [1, 6.2, 6.1, -9.55], [1, 8.4, 7.0, -9.55], [1, 9.9, 5.95, -9.55], [1, 12.6, 6.2, -9.55], [1, -3.7, 4.3, -9.55], [0, -17.6, 6.1, -9.55], [0, -14.0, 6.0, -9.55], [0, -20.45, 5.9, -5.2], [2, 17.4, 4.2, -9.55], [2, 15.3, 6.1, -9.55], [2, 20.45, 5.6, -5.2], [2, 19.8, 3.4, -9.55]]) { const p = P[q[0]]; K.wire(T, [p[0], p[2] - 1.6 - K.R(0, 0.5), p[1] + 0.12], [q[1], q[2], q[3]], K.R(0.2, 0.6), 0.014); }
    for (const q of [[0, -17, 7.6, NEAR], [0, -12, 8.0, NEAR], [1, 1.5, 7.4, NEAR], [1, 6.8, 8.2, NEAR], [2, 17.5, 7.6, NEAR]]) { const p = P[q[0]]; for (let i = 0; i < 2; i++) K.wire(T, [p[0], p[2] - 0.4 - i * 0.5, p[1] + 0.1], [q[1] + i * 0.4, q[2] - i * 0.3, q[3]], K.R(0.4, 0.9), 0.015); }
    // paper flags for the cup, from the villa to the bakery, over the kite shop to the big house, and on to the cook; two strings go right across
    K.flags([-20.2, 6.15, ZF + 0.35], [-13.7, 6.05, ZF + 0.35], 0.42, 26); bunting([-8.3, 7.0, ZF + 0.12], [-2.0, 7.05, ZF - 0.6], 0.50, 26); bunting([1.9, 6.95, ZF - 0.6], [9.7, 6.35, ZF + 0.3], 0.60, 32); bunting([15.3, 6.2, ZF + 0.2], [20.45, 5.2, -7.6], 0.55, 24); bunting([-13.7, 6.45, ZF + 0.3], [-7.4, 8.9, NEAR], 0.9, 64); bunting([9.7, 6.6, ZF + 0.3], [3.0, 8.9, NEAR], 0.9, 62);
    { K.wire(T, [-3.5, 5.95, ZF + 0.1], [-8.3, 5.9, ZF + 0.1], 0.10, 0.010, '#fff0cd'); const y = 5.36, a = -7.9, b = -3.95; A.sheet(12, 2, (u, v) => [lerp(a, b, u), y + v * 0.44 - Math.sin(u * PI) * 0.10, ZF + 0.12 + Math.sin(u * 8) * 0.03], [1, 1, 1], (u, v) => ({ d: 0, w: 0.04 })); const r = UV('cup'), f = A.k - 39; for (let i = f; i < A.k; i++) { A.t[i * 2] = lerp(r[0], r[2], A.t[i * 2]); A.t[i * 2 + 1] = lerp(r[1], r[3], A.t[i * 2 + 1]); } for (const x of [a, b]) T.bar(x, y - 0.02, ZF + 0.10, x, 5.92, ZF + 0.10, 0.014, '#a8622c', 4, M0); }
    bunting([-19.4, 8.7, ZF + 0.3], [-14.0, 6.9, NEAR], 0.8, 60); bunting([9.2, 8.7, ZF + 0.2], [16.4, 8.9, NEAR], 1.0, 62);
    bulbs([-16.4, 6.3, ZF + 0.2], [-10.8, 8.9, NEAR], 1.2, 24); bulbs([8.7, 8.7, ZF + 0.2], [6.6, 8.9, NEAR], 1.3, 24); bulbs([15.6, 6.2, ZF + 0.2], [13.6, 8.9, NEAR], 1.1, 24); bulbs([-3.4, 6.0, ZF - 0.8], [3.4, 6.0, ZF - 0.8], 0.35, 20); for (const x of [-EX + 0.15, EX - 0.15]) bulbs([x, 5.0, -9.4], [x, 5.0, 9.4], 0.5, 26);
    // kites that did not make it home
    for (const k of [[-10.6, 6.75, -9.4, 2, 0.5], [2.9, 7.0, -10.0, 3, -0.4], [13.0, 6.75, -9.4, 1, 0.3], [17.6, 6.5, -9.3, 4, -0.5]]) { A.push().move(k[0], k[1], k[2]).rz(k[4]); pic('kite' + k[3], -0.30, -0.32, 0.30, 0.32, 0, null, { d: 0, w: 0.06 }); A.pop(); T.tube([[k[0], k[1] - 0.30, k[2]], [k[0] + 0.06, k[1] - 0.52, k[2]], [k[0] - 0.05, k[1] - 0.74, k[2]], [k[0] + 0.05, k[1] - 0.94, k[2]]], 0.010, '#e8327a', 4, { d: 0, wf: t => t * 0.2 }); }
  }

  // ------------------------------------------------------------------ pigeons: some sit about, the rest go round and round over the loft
  const dove = (S, c, open) => {
    const o = M0, k = c || '#9aa6ba'; S.ball(0, 0.075, 0, 0.065, k, o, 1.6, 1, 0.95, 7, 5); S.ball(0.085, 0.145, 0, 0.040, c ? k : '#5f6f8a', o, 1, 1.05, 1, 6, 5); S.ball(0.055, 0.115, 0, 0.045, c ? k : '#5f8a7a', o, 1, 1.1, 0.95, 6, 4); S.bar(0.12, 0.142, 0, 0.155, 0.132, 0, 0.010, '#ff9f6a', 4, o); S.box(-0.14, 0.066, 0, 0.12, 0.014, 0.07, c ? '#fffaf0' : '#5f6f8a', o);
    if (open) for (const s of [-1, 1]) S.sheet(3, 4, (u, v) => [0.07 - u * (0.15 - 0.05 * v) - v * v * 0.05, 0.10, s * (0.035 + v * 0.30)], c || '#c4cddc', (u, v) => ({ d: 0, w: v }), s < 0); else for (const s of [-1, 1]) { S.ball(-0.02, 0.085, s * 0.045, 0.045, c ? '#f4efe4' : '#c4cddc', o, 1.9, 0.9, 0.5, 6, 4); S.bar(0.01, 0.03, s * 0.02, 0.01, -0.005, s * 0.02, 0.006, '#e8604a', 4, o); }
  };
  let DOVES = [], FLOCK = null; const NF = 13;
  function pigeons() {
    DOVES.concat([[-0.9, 7.25, ZF - 1.1, 0.3], [2.9, 7.08, ZF - 1.14, 0.5], [3.2, 7.08, ZF - 1.14, 2.4], [-16.2, GF + 0.02, ZF + 0.02, 0.1], [10.9, 9.83, ZF - 0.08, 0.7], [11.3, 9.83, ZF - 0.08, 2.9]]).forEach((q, i) => { T.push().move(q[0], q[1], q[2]).ry(q[3] - PI / 2 + (i % 3) * 0.9).scale(1.5); dove(T, i % 3 === 1 ? '#fffaf0' : null, 0); T.pop(); });
    const Q = G.THREE, S = new E.Soup(); dove(S, null, 1); const g = S.geometry(), fl = new Q.InstancedBufferAttribute(new Float32Array(NF * 2), 2); g.setAttribute('aFl', fl); const m = new Q.InstancedMesh(g, E.streetMat({ mat: { side: Q.DoubleSide }, vert: 'attribute vec2 aFl;', move: '{ float w = ax.y; transformed.y += aFl.x * sin(aFl.y - w * 0.9) * w * 0.24 + (1.0 - aFl.x) * w * 0.05; }' }), NF);
    m.frustumCulled = false; m.castShadow = m.receiveShadow = false; m.instanceMatrix.setUsage(Q.DynamicDrawUsage); K.root.add(m); FLOCK = { m, fl, M: new Q.Matrix4(), q: new Q.Quaternion(), e: new Q.Euler(0, 0, 0, 'YXZ'), p: new Q.Vector3(), s: new Q.Vector3(1.7, 1.7, 1.7) };
  }
  function wheelRound(t) {
    const f = FLOCK; if (!f) return; for (let i = 0; i < NF; i++) {
      const a = t * 0.42 - i * 0.13 - (i % 3) * 0.05, r = 8.4 + Math.sin(i * 2.4) * 1.5 + Math.sin(t * 0.21 + i) * 0.5, glide = Math.sin(t * 0.5 + i * 0.35) > 0.25 ? 0.15 : 1; f.p.set(-4 + Math.cos(a) * r * 1.35, 10.6 + Math.sin(a * 2 + 1) * 0.9 + Math.sin(i * 1.7) * 0.55, -19.8 + Math.sin(a) * r * 0.62); f.e.set(0, Math.atan2(-Math.cos(a) * 0.62, -Math.sin(a) * 1.35), 0); f.q.setFromEuler(f.e); f.m.setMatrixAt(i, f.M.compose(f.p, f.q, f.s)); f.fl.setXY(i, glide, t * 15 + i * 1.3);
    }
    f.m.instanceMatrix.needsUpdate = f.fl.needsUpdate = true;
  }

  // ------------------------------------------------------------------ the crowd
  // people who walk up and down the two lanes for ever: [kind, x from, x to, z, pace, shirt, low]
  const WALK = [['aunty', -22.5, -39.5, 0.55, 0.95, 0, '#ff9328'], ['man', -38.5, -22, -0.35, 1.15, '#5fc48a', '#3a3a5c'], ['aunty', 36.5, 23.5, 0.6, 0.9, 0, '#12957e'], ['man', 24, 36.5, -0.55, 1.1, '#fff3da', '#8a5230']]; let PACE = [];
  function stroll(dt) { for (const w of PACE) { const a = w.t.I.iP, i = w.i * 4, d = w.b > w.a ? 1 : -1; a[i] += d * dt * w.v; if ((a[i] - w.b) * d > 0) { const q = w.a; w.a = w.b; w.b = q; a[i + 3] = d > 0 ? PI : 0; a[i + 2] = -a[i + 2]; } w.t.g.attributes.iP.needsUpdate = true; } }
  function* people(add, tools) {
    const by = {}; for (const p of CROWD) { const k = p.kind + ' ' + p.pose; (by[k] = by[k] || []).push(p); } for (const k in by) { const q = k.split(' '); add(q[0], q[1], by[k]); yield; }
    PACE = []; for (const k of ['aunty', 'man']) { const l = WALK.filter(w => w[0] === k), t = add(k, 'walk', l.map(w => Object.assign(tools.at(w[1], w[3], w[2] > w[1] ? 0 : PI, { exact: 1, hard: 2, s: sizeOf(k, 'walk'), low: w[6] }), w[5] ? { shirt: w[5] } : {})), { stir: 3, keep: 1 }); l.forEach((w, i) => PACE.push({ t, i, a: w[1], b: w[2], v: w[4] })); yield; }
    tools.kites([{ x: -13.5, y: 15.2, z: -38, hand: [-8.8, 7.85, -10.3], a: '#e8322c', b: '#ffd23e', p: 0 }, { x: 3.0, y: 17.6, z: -43, hand: [-5.25, 5.1, -10.5], a: '#2f9fe0', b: '#fff3da', p: 2 }, { x: 16.5, y: 15.6, z: -39, hand: [14.3, 10.55, -10.35], a: '#ffc52a', b: '#d8264e', p: 4 }, { x: 52, y: 17, z: -7, hand: [22, 10, 6], a: '#2fae5a', b: '#ff8a2a', p: 1 }, { x: -52, y: 18, z: 3, hand: [-22.5, 7.6, 5.5], a: '#e8327a', b: '#ffe06a', p: 3 }]);
    tools.perch([[-19.5, 7.95, -9.23], [-18.35, 7.95, -9.23], [3.8, 8.55, -10.38], [5.2, 8.55, -10.38], [4.1, 7.95, -10.38], [18.15, 7.85, -9.23], [19.55, 7.85, -9.23], [-18.0, 9.95, ZF - 0.1], [7.4, 9.82, ZF - 0.06], [20.0, GF + 0.79, ZF - 0.06], [-11.0, 7.10, ZF - 0.06], [0.0, 8.2, ZF - 1.13]]);
  }

  // ------------------------------------------------------------------ the picture on the choice card
  // Drawn for 300 x 170 and stretched to whatever is asked for
  function card(g, w, h) {
    g.save(); g.scale(w / 300, h / 170); g.lineJoin = g.lineCap = 'round'; const GLASS = ['#ff4b4b', '#ffc52a', '#2fb45a', '#3f8fe8', '#ff7ab8'], end = (c, l) => { if (c) { g.fillStyle = c; g.fill(); } if (l) { g.lineWidth = l; g.strokeStyle = INKY; g.stroke(); } };
    const box = (x, y, a, b, c, l) => { g.beginPath(); g.rect(x, y, a, b); end(c, l == null ? 1 : l); }, poly = (p, c, l) => { g.beginPath(); for (const q of p) g.lineTo(q[0], q[1]); g.closePath(); end(c, l == null ? 1 : l); }, disc = (x, y, r, c, l, a, b) => { g.beginPath(); g.arc(x, y, r, a || 0, b == null ? TAU : b); g.closePath(); end(c, l == null ? 1 : l); }, line = (p, c, l) => { g.beginPath(); for (const q of p) g.lineTo(q[0], q[1]); g.strokeStyle = c; g.lineWidth = l; g.stroke(); };
    // sky and a great cloud
    const s = g.createLinearGradient(0, 0, 0, 112); s.addColorStop(0, '#1b78dc'); s.addColorStop(1, '#a4e0f8'); g.fillStyle = s; g.fillRect(0, 0, 300, 170); for (const [c, dx, dy, k] of [['#e79a72', 2, 5, 1], ['#ffd9a4', 1, 2, 1], ['#fffaf0', 0, 0, 0.94]]) for (const q of [[84, 34, 13], [101, 23, 17], [122, 13, 16], [143, 20, 17], [163, 31, 14], [120, 34, 22]]) disc(q[0] + dx, q[1] + dy, q[2] * k, c, 0);
    // the parts of a house
    const fan = (x, y, r) => { for (let i = 0; i < 5; i++) { g.beginPath(); g.moveTo(x, y); g.arc(x, y, r, PI + i * PI / 5, PI + (i + 1) * PI / 5); g.closePath(); end(GLASS[i], 0); } g.beginPath(); g.arc(x, y, r + 0.8, PI, TAU); g.closePath(); g.lineWidth = 2.6; g.strokeStyle = '#fff8e6'; g.stroke(); g.beginPath(); g.arc(x, y, r + 2.2, PI, TAU); end(0, 0.8); };
    const wall = (a, b, top, c, t) => { box(a, top, b - a, 116 - top, c, 1.3); box(a - 1.5, top - 3, b - a + 3, 5, t); box(a, 76, b - a, 3, t, 0.8); }, win = (x, y, c, open) => { box(x - 5, y, 10, 17, open ? '#46232c' : c, 0.8); if (open) box(x - 5, y, 3, 17, '#ffd28a', 0); for (const d of [-1, 1]) { box(x + d * 7.5 - 2.5, y, 5, 17, c, 0.8); for (let i = 0; i < 4; i++) line([[x + d * 7.5 - 1.2, y + 3.4 + i * 3.6], [x + d * 7.5 + 1.2, y + 3.4 + i * 3.6]], 'rgba(20,16,40,.45)', 0.8); } fan(x, y - 0.5, 5); };
    const rail = (a, b, y, c) => { box(a - 1, y, b - a + 2, 3, '#fff8e6', 0.9); for (let x = a + 1.5; x < b; x += 3.1) line([[x, y - 0.5], [x, y - 8]], c, 1.3); line([[a, y - 8.5], [b, y - 8.5]], c, 2.2); }, face1 = (x, y, c, up) => { if (up) for (const d of [-1, 1]) line([[x + d * 3, y + 4.5], [x + d * 6, y - 4]], '#a5663c', 2.2); poly([[x - 4, y + 11], [x - 3.4, y + 3.4], [x + 3.4, y + 3.4], [x + 4, y + 11]], c, 0.8); disc(x, y, 3.9, '#a5663c', 0.8); disc(x, y - 0.8, 4, '#2a1a22', 0, PI * 0.96, TAU * 1.02); for (const d of [-1, 1]) disc(x + d * 1.5, y + 0.6, 0.55, INKY, 0); g.beginPath(); g.arc(x, y + 1.2, 1.5, 0.3, PI - 0.3); end(0, 0.7); };
    const shop = (a, b, c, d, back) => { box(a, 90, b - a, 23, back, 1); for (let i = 0; i < 2; i++) for (let x = a + 2.5; x < b - 4; x += 4.4) box(x, 96 + i * 7, 3.2, 4.4, GLASS[(x * 7 + i * 3 | 0) % 5], 0.5); const n = Math.round((b - a + 4) / 5), e = (b - a + 4) / n; for (let i = 0; i < n; i++) { const x = a - 2 + i * e; g.beginPath(); g.moveTo(x + 0.8, 82); g.lineTo(x + e, 82); g.lineTo(x + e, 89); g.arc(x + e / 2, 89, e / 2, 0, PI); g.closePath(); end(i % 2 ? d : c, 0.7); } };
    // four houses: rose with arches, ochre with a gable, brick red and tall, sky blue
    wall(-6, 66, 34, '#e98c9c', '#fff8e6'); for (const x of [10, 33, 56]) win(x, 54, '#1f8a5c', x !== 33); face1(21, 63, '#ffc52a', 1); face1(46, 64, '#3f8fe8'); rail(-6, 66, 76, '#14433c'); for (const x of [-1, 23, 47]) { g.beginPath(); g.moveTo(x, 114); g.lineTo(x, 95); g.arc(x + 9, 95, 9, PI, TAU); g.lineTo(x + 18, 114); g.closePath(); end('#8a4152', 2.8); g.lineWidth = 1.5; g.strokeStyle = '#fff8e6'; g.stroke(); }
    poly([[92, 41], [96, 33], [104, 31], [109, 23], [118, 20], [127, 23], [132, 31], [140, 33], [144, 41]], '#f6a62c', 1.2); disc(118, 32, 6, '#fff8e6'); disc(118, 32, 3.2, '#e2452c', 0); wall(66, 170, 41, '#f8b23a', '#fff8e6'); for (const x of [80, 105, 131, 156]) win(x, 57, '#1c7f98', x !== 131); face1(94, 65, '#e2344e'); face1(118, 64, '#8a4fd0', 1); face1(143, 65, '#2fb45a'); rail(88, 149, 76, '#14433c'); box(109, 95, 18, 19, '#1f6fa8'); line([[118, 95], [118, 114]], INKY, 0.9); fan(118, 94.5, 8.5); shop(71, 101, '#fff8e6', '#e2344e', '#6a3a2c'); shop(135, 165, '#fff8e6', '#2f7fd8', '#5a3a4c');
    wall(178, 236, 12, '#e0532f', '#fff8e6'); for (const x of [193, 221]) { box(x - 6, 21, 12, 20, '#1f8a5c'); line([[x, 21], [x, 41]], INKY, 0.8); for (let i = 0; i < 5; i++) line([[x - 4, 24.5 + i * 3.6], [x + 4, 24.5 + i * 3.6]], 'rgba(20,16,40,.4)', 0.9); box(x - 8, 17, 16, 3.4, '#fff8e6', 0.8); } box(178, 46, 58, 3, '#fff8e6', 0.8); win(193, 57, '#1f8a5c', 1); rail(184, 202, 76, '#14433c'); box(211, 52, 19, 21, '#a4562a'); poly([[208, 53], [220, 47.5], [233, 53]], '#c43a26', 0.9); for (let i = 0; i < 3; i++) for (let j = 0; j < 2; j++) poly([[214.4 + i * 6, 54.6 + j * 6], [217.2 + i * 6, 57.4 + j * 6], [214.4 + i * 6, 60.2 + j * 6], [211.6 + i * 6, 57.4 + j * 6]].map(q => [q[0] + 0.2, q[1]]), '#fff8e6', 0.5); shop(183, 231, '#ffe27a', '#1f9a52', '#5a2c24');
    wall(236, 308, 38, '#5cb2ee', '#fff8e6'); for (const x of [250, 272, 294]) win(x, 56, '#d8432c', x === 272); face1(261, 64, '#fffaf0', 1); face1(284, 65, '#ffc52a'); rail(238, 306, 76, '#1f4a80'); shop(241, 277, '#ffb21e', '#d8262e', '#4a3040'); box(283, 94, 15, 20, '#8a4a2a'); fan(290.5, 93.5, 7);
    // the paving, the shade of the houses in front, the lines, the ball
    box(-4, 114, 308, 60, '#cf7a4c', 1.4); for (let r = 0; r < 7; r++) { const y = 118 + r * 4 + r * r * 0.75, q = 5 + r * 1.5; for (let x = (r % 2) * q - 4, i = 0; x < 304; x += q * 2.1, i++) line([[x, y], [x + q, y + (i % 2 ? 1 : -1) * q * 0.42]], '#a9573a', 0.9); } g.lineWidth = 3; g.strokeStyle = '#ffeeb4'; g.beginPath(); g.ellipse(148, 137, 66, 13, 0, 0, TAU); g.moveTo(149, 115); g.lineTo(144, 170); g.stroke(); poly([[-4, 148], [92, 148], [104, 139], [186, 139], [204, 152], [304, 152], [304, 174], [-4, 174]], 'rgba(62,28,78,.46)', 0);
    g.beginPath(); g.ellipse(231, 146.5, 16, 3.8, 0, 0, TAU); end('rgba(52,20,60,.55)', 0); g.save(); g.beginPath(); g.arc(222, 134, 13, 0, TAU); end('#fffdf6', 0); g.clip(); disc(225, 141, 15, 'rgba(120,110,170,.0)', 0); const five = (x, y, r, a) => poly([0, 1, 2, 3, 4].map(i => [x + Math.cos(a + i * TAU / 5) * r, y + Math.sin(a + i * TAU / 5) * r]), INKY, 0); five(221, 133, 5, -PI / 2); for (let i = 0; i < 5; i++) { const a = -PI / 2 + i * TAU / 5; five(221 + Math.cos(a) * 13, 133 + Math.sin(a) * 13, 5, a + PI); line([[221 + Math.cos(a) * 5, 133 + Math.sin(a) * 5], [221 + Math.cos(a) * 9, 133 + Math.sin(a) * 9]], INKY, 1); } g.restore(); disc(222, 134, 13, 0, 1.8);
    // over the lane: wires, paper flags, and a kite
    const sag = (a, b, d, n) => Array.from({ length: n + 1 }, (_, i) => { const t = i / n; return [lerp(a[0], b[0], t), lerp(a[1], b[1], t) + d * 4 * t * (1 - t)]; }); line(sag([-4, 22], [178, 30], 5, 14), INKY, 1.1); line(sag([-4, 27], [178, 35], 6, 14), INKY, 1.1); line(sag([236, 22], [304, 26], 3, 8), INKY, 1.1);
    const F = sag([62, 37], [180, 44], 9, 13); line(F, '#fff8e6', 1.2); for (let i = 0; i < 13; i++) { const p = F[i], q = F[i + 1]; poly([[p[0] + 1, p[1]], [q[0] - 1, q[1]], [(p[0] + q[0]) / 2, (p[1] + q[1]) / 2 + 9]], ['#e2344e', '#fff8e6', '#ffc52a', '#2fb45a', '#3f8fe8', '#ff7a1f'][i % 6], 0.8); }
    line(sag([38, 14], [21, 34], -3, 8), '#ffffff', 0.9); g.save(); g.translate(40, 13); g.rotate(0.35); poly([[0, -11], [9, 0], [0, 11], [-9, 0]], '#ffc52a', 0); poly([[0, -11], [9, 0], [0, 0]], '#e2344e', 0); poly([[0, 11], [-9, 0], [0, 0]], '#e2344e', 0); poly([[0, -11], [9, 0], [0, 11], [-9, 0]], 0, 1.4); poly([[0, 11], [3, 16], [-3, 16]], '#3f8fe8', 1); g.restore();
    g.restore();
  }

  // ------------------------------------------------------------------ the field
  // How it is cut up, so that whatever is out of the picture costs nothing: the near side, both ends, the far side with the ground before it, and what looks over the roofs
  const { S_, W_, E_, N_, D_, cut } = GG.set.rows, cell = (x, z) => (z > NEAR - 0.2 ? S_ + cut(x, 22) : Math.abs(x) > EX - 0.05 && z > -11 ? (x < 0 ? W_ : E_) : (z > -17 ? N_ : D_) + cut(x, 15));
  const step = f => k => { use(k); return f(); };
  GG.fields.reg({
    id: 'goli', bn: 'পুরান ঢাকার গলি', en: 'Old Dhaka lane',
    seed: 1896, leafSeed: 41, near: 0, cell, size: { BOX_D: 4.6, PEN_D: 4.4, CENTER_R: 2.4 },
    terrain: {
      seed: 1896, spots: [[-12.5, -3.4, 1.5, 0.8], [-3.4, 4.2, 1.3, 0.7], [7.6, -4.4, 1.5, 0.8], [13.6, 2.4, 1.3, 0.8], [2.0, -1.2, 1.0, 0.6], [-17.6, 3.0, 1.1, 0.8]],
      dirt: (x, y) => 0.55 + 0.45 * U.fbm2(x * 0.3, y * 0.3), dust: ['#d2b09a', '#c49a84'], clod: ['#8a6a5c', '#6f5348'],
      feel: (S, wet) => { S.dirt = 0.5; S.mud = 0; S.slick = wet * 0.55; }
    },
    ground: {
      chalk: '#fff0c0', deep: '#6b5048', tread: 0.92, edge: 0.22,
      glsl: `
        // thin bricks laid herringbone. e: how far to the joint, id: which brick
        float bond(vec2 q, out vec2 id){ vec2 c = floor(q), f = q - c, e = min(f, 1.0 - f); float k = mod(c.x - c.y, 4.0); if (k < 0.5) { e.x = f.x; id = c; } else if (k < 1.5) { e.x = 1.0 - f.x; id = c - vec2(1.0, 0.0); } else if (k < 2.5) { e.y = 1.0 - f.y; id = c; } else { e.y = f.y; id = c + vec2(0.0, 1.0); } return min(e.x, e.y); }
        float h21(vec2 p){ return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453); }
        // the open drain along the foot of the far houses: a stone rim, a mossy side, a thread of water, a slab wherever somebody has to step over it
        vec3 drain(vec2 P, vec4 nB, vec4 nC, vec3 c){
          float z = P.y + 9.40 + (nB.r - 0.5) * 0.02, x = mod(P.x + 0.9, 2.55), sl = step(x, 1.04); vec3 st = mix(vec3(0.44, 0.33, 0.25), vec3(0.58, 0.46, 0.35), smoothstep(0.35, 0.65, nC.r));
          vec3 g = mix(vec3(0.17, 0.19, 0.11), vec3(0.055, 0.06, 0.07), smoothstep(-0.035, -0.015, z)); g = mix(g, vec3(0.30, 0.42, 0.46), smoothstep(0.014, 0.004, abs(z - 0.035 - 0.012 * sin(P.x * 5.0))) * 0.7); g = mix(st, g, smoothstep(0.118, 0.106, abs(z)));
          g *= mix(1.0, 0.45, smoothstep(0.03, 0.0, abs(fract(P.x / 0.64) - 0.5) * 0.64) * step(0.112, abs(z))); vec3 s = st * mix(0.94, 1.10, step(0.5, fract(P.x * 0.392 + 0.1))); s *= 1.0 - 0.6 * max(smoothstep(0.028, 0.010, x), smoothstep(1.012, 1.030, x)); s *= 1.0 - 0.45 * smoothstep(0.012, 0.003, abs(x - 0.52));
          return mix(mix(g, s, sl), vec3(0.13, 0.08, 0.07), smoothstep(0.165, 0.180, abs(z)));
        }
        // iron lids, worn bright by three generations of rickshaw wheels
        vec3 lids(vec2 P, vec3 c){
          vec2 d = P - vec2(-8.7, 2.9); vec2 e = P - vec2(12.6, 4.4); if (dot(e, e) < dot(d, d)) d = e; e = P - vec2(3.6, -4.5); if (dot(e, e) < dot(d, d)) d = e; e = P - vec2(-12.4, -7.4); if (dot(e, e) < dot(d, d)) d = e;
          float r = length(d); if (r > 0.42) return c; float w = fwidth(r) + 0.004; vec3 k = mix(vec3(0.150, 0.110, 0.110), vec3(0.270, 0.205, 0.185), smoothstep(-w, w, sin(d.x * 62.0) * sin(d.y * 62.0) - 0.1)); k = mix(k, vec3(0.31, 0.24, 0.21), smoothstep(w, 0.0, abs(r - 0.27) - 0.012)); k = mix(k, vec3(0.09, 0.06, 0.065), smoothstep(w, 0.0, abs(r - 0.325) - 0.006)); k = mix(k, vec3(0.42, 0.32, 0.26), smoothstep(0.335 - w, 0.335 + w, r));
          return mix(k, c, smoothstep(0.385 - w, 0.385 + w, r));
        }
        // after dark the open shops and doors throw their light over the bricks: x and half width of each, on the far side and on the near one
        float spill(float x, float d, vec2 o){ return smoothstep(o.y + 0.3 + d * 0.45, o.y * 0.35, abs(x - o.x)); }
        vec3 shops(vec2 P){
          float a = P.y + 9.4, b = 9.4 - P.y, m = spill(P.x, a, vec2(-11.5, 1.7)) * 1.2 + spill(P.x, a, vec2(-6.3, 1.6)) * 0.8 + spill(P.x, a, vec2(0.0, 0.7)) + spill(P.x, a, vec2(6.9, 1.3)) + spill(P.x, a, vec2(11.9, 1.9)) * 1.1 + spill(P.x, a, vec2(17.8, 2.1)) * 0.8;
          float n = spill(P.x, b, vec2(19.2, 1.2)) + spill(P.x, b, vec2(11.6, 1.2)) + spill(P.x, b, vec2(-3.6, 1.0)) + spill(P.x, b, vec2(4.6, 0.5)) * 0.5; return vec3(1.7, 0.95, 0.42) * (m * exp(-a * 0.42) + n * exp(-b * 0.42)) * uNight * step(abs(P.y), 9.9);
        }
        void soil(vec2 P, float D, float lot, float l, float soak, vec4 nA, vec4 nB, vec4 nC, vec4 sp, vec4 b1, vec4 b2, out vec3 col, out vec3 raw, out float hard){
          vec2 q = (P + (nB.rg - 0.5) * 0.04) * 6.2, id; float e = bond(q, id), fw = max(fwidth(q.x), fwidth(q.y)), near = 1.0 - smoothstep(0.30, 0.95, fw), r = h21(id);
          float wear = nA.r * 0.55 + b1.r * 0.45;
          vec3 c = mix(vec3(0.340, 0.150, 0.095), vec3(0.470, 0.225, 0.145), smoothstep(0.36, 0.52, wear)); c = mix(c, vec3(0.590, 0.330, 0.225), smoothstep(0.60, 0.72, wear) * 0.75);
          c *= 1.0 + (step(0.70, r) * 0.20 - step(r, 0.24) * 0.20) * near; c = mix(c, vec3(0.170, 0.085, 0.075), (1.0 - smoothstep(0.045, 0.115, e)) * near * 0.62);
          // grey where the pipes were laid and where bricks went missing
          float tr = abs(P.x - 5.6 - P.y * 0.10 + (nB.r - 0.5) * 0.12) - 0.27, pg = nA.g * 0.72 + nB.g * 0.30, pt = smoothstep(0.700, 0.725, pg), cem = max(smoothstep(0.02, -0.02, tr) * 0.80, pt); vec3 cm = mix(vec3(0.370, 0.270, 0.225), vec3(0.460, 0.350, 0.290), smoothstep(0.40, 0.60, b1.r * 0.6 + nC.g * 0.4)); c = mix(c, cm, cem * 0.78);
          c = mix(c, vec3(0.20, 0.13, 0.12), max(smoothstep(0.035, 0.0, abs(tr)) * step(abs(tr), 0.05), smoothstep(0.012, 0.0, abs(pg - 0.710))) * 0.40);
          c = mix(c, drain(P, nB, nC, c), step(abs(P.x), 20.5) * step(abs(P.y + 9.40), 0.19)); c = lids(P, c);
          raw = c * mix(1.0, 0.58, soak); col = painted(raw, l) + (uNight > 0.01 ? raw * shops(P) * 0.65 : vec3(0.0)); hard = 1.0;
        }`
    },
    art: () => SHEET || (SHEET = paint()),
    build: [function* () { CROWD = []; DOVES = []; nLean = 0; K.horizon(); yield; K.goals({ band: '#1f6fc0' }); yield; ankles(); yield; shade(); }, () => NORTH(villa), () => NORTH(() => { bakery(); kiteShop(); }), () => { NORTH(() => { mansion(); slit(); }); K.blackboard(-2.30, ZF - DEEP + 0.06, 0, 1.62); },
      () => NORTH(() => { spiceHouse(); biryani(); }), () => NORTH(barber), () => NORTH(years), bazaar, gateSide, roofs, skyline, fronts, function* () { endNets(); yield; overhead(); yield; pigeons(); }].map(step),
    people, loose: ['#ff6a3a', '#ffd23e', '#4aa0e8', '#8fb04a', '#e8d8b0', '#d8508a'],
    drop: () => { T = D = A = null; },
    enter: () => { GG.set.twig = 0; },                      // the leaves in the corner of the picture belong to the tree at the para
    update: dt => { stroll(dt); wheelRound(GG.render.t); }, card
  });
})();
