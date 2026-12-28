// Chuti: particles (dust, water, mud, grass, petals, fire) and ground ripples.
// Everything lives in world metres; wfx.mjs draws it.
import { GG } from './gg.mjs';
(function () {
  const U = GG.U, T = GG.terrain, W = GG.weather;
  const MAXP = 560;
  const FX = GG.fx = { parts: [], rings: [], t: 0 };

  function add(type, x, y, z, vx, vy, vz, life, size, col, g) {
    const P = FX.parts;
    let p;
    if (P.length >= MAXP) p = P[(Math.random() * P.length) | 0]; else { p = {}; P.push(p); }
    p.type = type; p.x = x; p.y = y; p.z = z; p.vx = vx; p.vy = vy; p.vz = vz;
    p.life = life; p.max = life; p.size = size; p.col = col; p.g = g;
    p.rot = Math.random() * 6.28; p.vr = U.rand(-7, 7);
    return p;
  }
  FX.add = add;

  FX.reset = function () { FX.parts.length = 0; FX.rings.length = 0; };

  FX.ring = function (x, y, r0, r1, life, col, w) {
    if (FX.rings.length > 90) FX.rings.shift();
    FX.rings.push({ x, y, r0, r1, life, max: life, col: col || '#eaf6ff', w: w || 0.035 });
  };

  const DUST = ['#d9c08c', '#c9ad78', '#e6d2a4'];
  const DROP = ['#eaf6ff', '#cfe6f2', '#ffffff'];
  const MUD = ['#5a4028', '#4a3320', '#6b4a2e'];
  const GRASS = ['#6a9a3d', '#4f8236', '#8cb84e'];
  const PETAL = ['#ffc21a', '#f28a1e', '#e2452c', '#e6397a', '#ffe08a'];

  FX.dust = function (x, y, n, pow) {
    for (let i = 0; i < n; i++) {
      const a = Math.random() * U.TAU, s = U.rand(0.3, 1.5) * pow;
      add('dust', x + U.rand(-0.15, 0.15), y + U.rand(-0.15, 0.15), 0.08, Math.cos(a) * s, Math.sin(a) * s * 0.6, U.rand(0.3, 1.1) * pow, U.rand(0.45, 0.95), U.rand(0.12, 0.23) * (0.8 + 0.3 * pow), U.pick(T.g.dust || DUST), -0.3);
    }
  };
  FX.drops = function (x, y, n, pow, dx, dy) {
    for (let i = 0; i < n; i++) {
      const a = Math.random() * U.TAU, s = U.rand(0.5, 2.6) * pow;
      add('drop', x + U.rand(-0.1, 0.1), y + U.rand(-0.1, 0.1), 0.06, Math.cos(a) * s + (dx || 0) * U.rand(0.5, 2.4), Math.sin(a) * s + (dy || 0) * U.rand(0.5, 2.4), U.rand(1.6, 4.4) * pow, U.rand(0.45, 0.9), U.rand(0.03, 0.065), U.pick(DROP), 9.8);
    }
  };
  FX.mud = function (x, y, n, pow, dx, dy) {
    for (let i = 0; i < n; i++) {
      const a = Math.random() * U.TAU, s = U.rand(0.4, 2.0) * pow;
      add('mud', x, y, 0.06, Math.cos(a) * s + (dx || 0) * U.rand(0.5, 2.2), Math.sin(a) * s + (dy || 0) * U.rand(0.5, 2.2), U.rand(1.4, 3.6) * pow, U.rand(0.5, 0.9), U.rand(0.04, 0.085), U.pick(T.g.clod || MUD), 9.8);
    }
  };
  FX.grass = function (x, y, n, pow) {
    for (let i = 0; i < n; i++) {
      const a = Math.random() * U.TAU, s = U.rand(0.4, 1.8) * pow;
      add('grass', x, y, 0.05, Math.cos(a) * s, Math.sin(a) * s, U.rand(1.2, 3.2) * pow, U.rand(0.4, 0.8), U.rand(0.05, 0.09), U.pick(GRASS), 9.8);
    }
  };
  FX.petals = function (x, y, z, n, spread) {
    for (let i = 0; i < n; i++) {
      const a = Math.random() * U.TAU, s = U.rand(0.5, 4.5) * spread;
      add('petal', x + U.rand(-0.5, 0.5), y + U.rand(-0.5, 0.5), z + U.rand(0, 1.2), Math.cos(a) * s, Math.sin(a) * s, U.rand(2.5, 7), U.rand(1.6, 3.2), U.rand(0.07, 0.13), U.pick(PETAL), 3.2);
    }
  };
  FX.sparks = function (x, y, z, n, col) {
    for (let i = 0; i < n; i++) {
      const a = Math.random() * U.TAU, s = U.rand(1.5, 6);
      add('spark', x, y, z, Math.cos(a) * s, Math.sin(a) * s * 0.6, U.rand(-1, 5), U.rand(0.2, 0.5), U.rand(0.03, 0.06), col || '#fff3d6', 6);
    }
  };
  FX.fire = function (x, y, z, n) {
    for (let i = 0; i < n; i++) add('fire', x + U.rand(-0.08, 0.08), y + U.rand(-0.08, 0.08), z + U.rand(-0.06, 0.06), U.rand(-0.5, 0.5), U.rand(-0.4, 0.4), U.rand(0.2, 1.4), U.rand(0.25, 0.55), U.rand(0.16, 0.3), '#ffc21a', -1.2);
  };
  FX.stars = function (x, y, z, n, col) {
    for (let i = 0; i < n; i++) {
      const a = Math.random() * U.TAU, s = U.rand(1, 3.4), vx = Math.cos(a) * s, vy = Math.sin(a) * s * 0.5, vz = U.rand(1, 4), t = U.rand(0.06, 0.16);      // already a little on their way, so that they never sit on top of each other
      add('star', x + vx * t, y + vy * t, z + vz * t, vx, vy, vz, U.rand(0.5, 0.9), U.rand(0.05, 0.095), col || '#ffc21a', 4);
    }
  };

  // What the ground throws up at (x, y): spray from a puddle, clods from mud, dust from dry dirt.
  FX.ground = function (x, y, pow, dx, dy) {
    const S = T.sample(x, y);
    if (S.water > 0.1) {
      FX.drops(x, y, Math.round(5 + 9 * pow), 0.7 + pow * 0.6, dx, dy);
      FX.ring(x, y, 0.1, 0.5 + pow * 0.8, 0.7, '#eaf6ff', 0.04);
      return 'water';
    }
    if (S.mud > 0.3) { FX.mud(x, y, Math.round(3 + 6 * pow), 0.6 + pow * 0.5, dx, dy); return 'mud'; }
    if (S.slick > 0.3) { FX.drops(x, y, Math.round(2 + 4 * pow), 0.5 + pow * 0.3, dx, dy); return 'wet'; }
    if (S.dirt > 0.45) { FX.dust(x, y, Math.round(2 + 4 * pow), 0.6 + pow * 0.5); return 'dirt'; }
    if (pow > 0.6) FX.grass(x, y, Math.round(2 + 3 * pow), 0.7);
    return 'grass';
  };

  FX.update = function (dt) {
    FX.t += dt;
    const P = FX.parts;
    for (let i = P.length - 1; i >= 0; i--) {
      const p = P[i];
      p.life -= dt;
      if (p.life <= 0) { P[i] = P[P.length - 1]; P.pop(); continue; }
      p.vz -= p.g * dt;
      if (p.type === 'dust' || p.type === 'fire') {
        const k = Math.exp(-2.6 * dt); p.vx *= k; p.vy *= k; p.vz *= k;
        p.vx += W.wx * 0.5 * dt; p.vy += W.wy * 0.5 * dt;
      } else if (p.type === 'petal') {
        const k = Math.exp(-1.4 * dt); p.vx = p.vx * k + W.wx * 0.9 * dt; p.vy = p.vy * k + W.wy * 0.9 * dt;
        if (p.vz < -1.1) p.vz = -1.1;
        p.vx += Math.sin(FX.t * 5 + p.rot) * 1.6 * dt;
        p.rot += p.vr * dt;
      } else p.rot += p.vr * dt;
      p.x += p.vx * dt; p.y += p.vy * dt; p.z += p.vz * dt;
      if (p.z < 0) {
        if (p.type === 'drop' || p.type === 'mud' || p.type === 'spark' || p.type === 'grass' || p.type === 'star') { P[i] = P[P.length - 1]; P.pop(); continue; }
        p.z = 0; p.vz = 0; p.vx *= 0.5; p.vy *= 0.5;
        if (p.type === 'petal') { p.vr = 0; if (p.life > 1.2) p.life = 1.2; }
      }
    }
    const Rg = FX.rings;
    for (let i = Rg.length - 1; i >= 0; i--) { Rg[i].life -= dt; if (Rg[i].life <= 0) Rg.splice(i, 1); }
  };
})();
