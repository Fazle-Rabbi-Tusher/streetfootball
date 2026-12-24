// Chuti: the lot itself. Field geometry, the terrain model (bare dirt, grass, mud, puddles) and the numbers of the weather.
import { GG } from './gg.mjs';
(function () {
  const U = GG.U;

  // ---------------------------------------------------------------- field geometry (metres)
  // x runs along the lot (goals at x = -HL and +HL), y runs away from the camera, z is up.
  const F = GG.F = {
    HL: 24, HW: 13.4,            // half length / half width of the pitch, to the middle of the chalk lines
    WX: 25, WY: 14.5,            // ... and of the walled ground it lies on: behind the lines there is room to throw in and to run up for a corner
    GW: 5.2, GH: 2.1, GD: 1.7,   // goal mouth width, height, net depth
    POST_R: 0.07,
    WALL_N: 1.7, WALL_S: 1.3, WALL_E: 1.6,       // far brick wall, near bamboo fence with an old fishing net, end walls
    STALL_X0: 3.4, STALL_X1: 7.8,   // the tea stall fills a gap in the far wall
    BALL_R: 0.11,
    BOX_D: 6.5,                  // radius of the keeper's chalk "D"
    PEN_D: 5.5,                  // chalk penalty spot, metres from the goal line
    CENTER_R: 3.4
  };
  // Those are the measurements of the para's own lot. A match can also be played elsewhere (fields.js): F.use changes the
  // numbers and tells every module that keeps a copy of them.
  const LOT = Object.assign({}, F), ears = [];
  F.on = fn => { ears.push(fn); fn(F); };
  // (a field gives its walls as WX and WY and its lines as HL and HW, see fields.js)
  F.use = size => { Object.assign(F, LOT, size); for (const f of ears) f(F); };

  // ---------------------------------------------------------------- terrain
  const T = GG.terrain = {
    EX: 29.5, EY: 18,                    // half extents of the mapped area
    CS: 0.5,                             // dirt-map cell size
    wet: 0,                              // 0 = bone dry, 1 = soaked
    puddles: [], stamps: [], fresh: 0,   // marks waiting to be pressed into the ground, and a counter that wipes them
    dirt: null, cols: 0, rows: 0,
    S: { water: 0, mud: 0, dirt: 0, slick: 0 }
  };

  const SPOTS = [
    [-17.5, -4.6, 2.7, 1.65], [16.2, 5.6, 2.9, 1.75], [-3.4, 7.2, 2.5, 1.55], [7.6, -8.8, 2.8, 1.7],
    [-11.6, 9.8, 2.1, 1.3], [20.4, -7.2, 2.0, 1.35], [1.4, 3.3, 1.8, 1.1], [-8.2, -10.4, 2.2, 1.35], [10.4, 11.2, 2.0, 1.25]
  ];
  const SHAPE_N = 20;

  function dirtFormula(x, y) {
    const HL = F.WX, HW = F.WY;
    if (Math.abs(x) > HL || Math.abs(y) > HW) return 0.7;
    const n = U.fbm2(x * 0.15 + 3.1, y * 0.15 - 1.7);
    let d = U.smooth((n - 0.42) / 0.27) * 0.74;
    for (let s = -1; s <= 1; s += 2) {
      const gx = s * (F.HL - 1.2);
      d += Math.exp(-(Math.pow((x - gx) / 5.2, 2) + Math.pow(y / 4.2, 2))) * 1.15;
    }
    d += Math.exp(-(Math.pow(x / 4.6, 2) + Math.pow(y / 3.7, 2))) * 0.8;
    d += Math.exp(-Math.pow(y / 3.6, 2)) * 0.2;
    const edge = Math.min(HL - Math.abs(x), HW - Math.abs(y));
    const inMouth = Math.abs(y) < F.GW / 2 + 1.2;
    if (!inMouth || HW - Math.abs(y) < 1.8) d -= U.clamp01(1 - edge / 1.9) * 0.55;
    return U.clamp01(d);
  }

  // What a field is made of. seed, spots: where its hollows are. dirt(x, y): how bare it is, 0 grass .. 1 earth. feel(S, wet): what lies on
  // top where grass and clay do not (S.mud, S.slick, S.dirt). exact: the hollows lie exactly there, not only about there.
  // dust, clod: what flies up from it, dry and wet.
  const PARA = { seed: 20261223, spots: SPOTS, dirt: dirtFormula, feel: null, dust: null, clod: null };
  T.g = PARA;
  T.use = function (g) { T.g = Object.assign({}, PARA, g); T.init(); };

  T.dirtAt = function (x, y) {
    const gx = (x + T.EX) / T.CS, gy = (y + T.EY) / T.CS;
    const ix = Math.floor(gx), iy = Math.floor(gy);
    if (ix < 0 || iy < 0 || ix >= T.cols - 1 || iy >= T.rows - 1) return 0.5;
    const fx = gx - ix, fy = gy - iy, i = iy * T.cols + ix;
    const a = T.dirt[i], b = T.dirt[i + 1], c = T.dirt[i + T.cols], d = T.dirt[i + T.cols + 1];
    return (a + (b - a) * fx) * (1 - fy) + (c + (d - c) * fx) * fy;
  };

  // Water depth 0..1 at a point, from the analytic puddle blobs.
  T.waterAt = function (x, y) {
    let w = 0;
    const ps = T.puddles;
    for (let i = 0; i < ps.length; i++) {
      const p = ps[i];
      if (p.level < 0.03) continue;
      const dx = x - p.x, dy = y - p.y;
      if (dx * dx + dy * dy > p.r2max) continue;
      const lx = (dx * p.c + dy * p.s) / p.rx, ly = (-dx * p.s + dy * p.c) / p.ry;
      const rho = U.len(lx, ly);
      let a = Math.atan2(ly, lx) / U.TAU; if (a < 0) a += 1;
      const fi = a * SHAPE_N, i0 = Math.floor(fi) % SHAPE_N, i1 = (i0 + 1) % SHAPE_N;
      const m = p.shape[i0] + (p.shape[i1] - p.shape[i0]) * (fi - Math.floor(fi));
      const q = rho / ((0.35 + 0.65 * Math.sqrt(p.level)) * m);
      if (q < 1) { const v = p.level * (1 - q * q); if (v > w) w = v; }
    }
    return w;
  };

  // What lies on the ground at a point. Result is left in T.S (no allocation).
  T.sample = function (x, y) {
    const S = T.S, d = T.dirtAt(x, y), wet = T.wet;
    S.dirt = d; S.mud = d * wet; S.slick = (1 - d) * wet; S.water = T.waterAt(x, y);
    if (T.g.feel) T.g.feel(S, wet);
    return S;
  };

  // How much puddle water would have to rise for a point to go under: 0 at the deepest spot, 1 at the rim
  // of a full puddle. The second value is which puddle it belongs to.
  T.basin = function (x, y, out) {
    let e = 9, id = 0;
    for (let i = 0; i < T.puddles.length; i++) {
      const p = T.puddles[i], dx = x - p.x, dy = y - p.y;
      const lx = (dx * p.c + dy * p.s) / p.rx, ly = (-dx * p.s + dy * p.c) / p.ry;
      let a = Math.atan2(ly, lx) / U.TAU; if (a < 0) a += 1;
      const fi = a * SHAPE_N, i0 = Math.floor(fi) % SHAPE_N, i1 = (i0 + 1) % SHAPE_N;
      const q = U.len(lx, ly) / (p.shape[i0] + (p.shape[i1] - p.shape[i0]) * (fi - Math.floor(fi)));
      if (q < e) { e = q; id = i; }
    }
    out[0] = e; out[1] = id; return out;
  };

  T.init = function (seed) {
    const rng = U.mulberry(seed || T.g.seed);
    T.cols = Math.round((T.EX * 2) / T.CS) + 1;
    T.rows = Math.round((T.EY * 2) / T.CS) + 1;
    T.dirt = new Float32Array(T.cols * T.rows);
    for (let j = 0; j < T.rows; j++) for (let i = 0; i < T.cols; i++) T.dirt[j * T.cols + i] = T.g.dirt(-T.EX + i * T.CS, -T.EY + j * T.CS);
    T.puddles = T.g.spots.map((s, k) => {
      const at = T.g.exact ? 0 : 1, rot = (rng() - 0.5) * 1.2 * at, shape = new Float32Array(SHAPE_N);
      for (let i = 0; i < SHAPE_N; i++) shape[i] = 0.82 + 0.3 * U.noise1(i * 0.9 + k * 13.7) + (rng() - 0.5) * 0.06;
      const rx = s[2] * (1.05 + (rng() * 0.2 - 0.15) * at), ry = s[3] * (1.05 + (rng() * 0.2 - 0.15) * at);
      return {
        x: s[0] + (rng() - 0.5) * 0.9 * at, y: s[1] + (rng() - 0.5) * 0.8 * at, rx, ry, rot,
        c: Math.cos(rot), s: Math.sin(rot), cap: 0.62 + rng() * 0.38, level: 0, shape,
        r2max: Math.pow(Math.max(rx, ry) * 1.25, 2), ph: rng() * 10
      };
    });
    T.wet = 0; T.stamps.length = 0; T.fresh++;
  };

  T.setWet = function (wet, puddleFrac) {
    T.wet = wet;
    for (const p of T.puddles) p.level = p.cap * puddleFrac;
  };

  // Marks pressed into the ground and kept for the rest of the match: slides and footprints.
  function stamp(k, x0, y0, x1, y1, w, a) { const q = T.stamps; if (q.length < 160) q.push({ k, x0, y0, x1, y1, w, a }); }
  T.addSkid = function (x0, y0, x1, y1, width, alpha) { stamp(0, x0, y0, x1, y1, width, alpha); };
  T.addPrint = function (x, y, a, side, alpha) { const c = Math.cos(a) * 0.11, s = Math.sin(a) * 0.11; stamp(2, x - c, y - s, x + c, y + s, 0.1 * side, alpha); };
  T.clearDecals = function () { T.stamps.length = 0; T.fresh++; };

  // ---------------------------------------------------------------- weather
  // Set by pitch.mjs before every frame. t: how long it has been watched, tod: how far the afternoon has come, 0..1, dark: night, 0..1,
  // rain and cloud 0..1, wx, wy: the wind, speed: how strong that is.
  GG.weather = { t: 0, tod: 0, dark: 0, rain: 0, cloud: 0, wx: 0, wy: 0, speed: 0 };
})();
