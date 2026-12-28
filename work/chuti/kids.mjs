// Chuti: how a body is posed. For the people who watch, poses are worked out once and baked (K.bake): hips, spine and head as they are
// told, knees and elbows from where feet and hands have to be, and no joint further than a body can go. Whoever plays is moved
// by the rig of our own match (kid.mjs), which borrows the shoulders and sleeves from here.
import { GG } from './gg.mjs';
(function () {
  const U = GG.U, G = GG.gfx, Y = GG.body, BN = Y.B, D = Y.D, PI = Math.PI;
  const K = GG.kids = { growAt: () => 1 };                // growAt: how much larger than life things are drawn at some depth (wfx.mjs asks)
  const S1 = U.smooth, L = U.lerp, CL = U.clamp, sin = Math.sin, cos = Math.cos;

  // ------------------------------------------------------------------ a pose is 51 numbers
  // h hips: x y z yaw pitch roll | s spine: yaw pitch roll | n head: yaw pitch roll
  // a arms [right, left]: swing, out, elbow, twist, hand target weight, x y z
  // f feet [right, left]: x y z pitch yaw roll planted | b whole body: pitch roll yaw pivot x y z | k knees out, shoulders up
  const NP = 51;
  function Pose() {
    const v = new Float32Array(NP), s = (a, b) => v.subarray(a, b);
    return { v, h: s(0, 6), s: s(6, 9), n: s(9, 12), a: [s(12, 20), s(20, 28)], f: [s(28, 35), s(35, 42)], b: s(42, 49), k: s(49, 51) };
  }
  const T = Pose();                                       // the pose being worked out
  // Poses for onlookers and portraits were drawn on a kid with shorter legs. Lift the hips by what the legs have grown, and with them
  // any hand that rests on the body; feet stay where they were told to be. T.fix: these hands hold on to something in the world.
  const RISE = 0.115;
  function grow() {
    const r = RISE * S1((T.h[1] - 0.20) / 0.30); T.h[1] += r;
    if (!T.fix) for (const a of T.a) if (a[4] > 0) a[6] += r * S1((a[6] - 0.10) / 0.50);
    T.fix = 0;
  }
  const set = (a, b, c, d, e, f, g, h, i) => { a[0] = b; if (c === undefined) return; a[1] = c; if (d === undefined) return; a[2] = d; if (e === undefined) return; a[3] = e; if (f === undefined) return; a[4] = f; if (g === undefined) return; a[5] = g; if (h === undefined) return; a[6] = h; if (i !== undefined) a[7] = i; };

  // ------------------------------------------------------------------ rotations are 9 numbers: the three body axes in turn
  const M9 = () => new Float64Array(9), V3 = () => new Float64Array(3);
  const cross = (o, i, a, j, b, k) => { const x = a[j + 1] * b[k + 2] - a[j + 2] * b[k + 1], y = a[j + 2] * b[k] - a[j] * b[k + 2], z = a[j] * b[k + 1] - a[j + 1] * b[k]; o[i] = x; o[i + 1] = y; o[i + 2] = z; };
  const mul = (o, a, b) => { const a0 = a[0], a1 = a[1], a2 = a[2], a3 = a[3], a4 = a[4], a5 = a[5], a6 = a[6], a7 = a[7], a8 = a[8]; for (let c = 0; c < 9; c += 3) { const x = b[c], y = b[c + 1], z = b[c + 2]; o[c] = a0 * x + a3 * y + a6 * z; o[c + 1] = a1 * x + a4 * y + a7 * z; o[c + 2] = a2 * x + a5 * y + a8 * z; } return o; };      // (o may be a or b)
  const vec = (o, R, x, y, z, p) => { o[0] = p[0] + R[0] * x + R[3] * y + R[6] * z; o[1] = p[1] + R[1] * x + R[4] * y + R[7] * z; o[2] = p[2] + R[2] * x + R[5] * y + R[8] * z; return o; };
  // yaw left, then lean forward, then lean to the right
  function ypr(o, w, p, r) {
    const cw = cos(w), sw = sin(w), cp = cos(p), sp = sin(p), cr = cos(r), sr = sin(r);      // Ry(w) * Rz(-p) * Rx(r)
    o[0] = cw * cp; o[1] = -sp; o[2] = -sw * cp;
    const ax = sp * cr, ay = cp * cr, az = sr, bx = -sp * sr, by = -cp * sr, bz = cr;
    o[3] = cw * ax + sw * az; o[4] = ay; o[5] = -sw * ax + cw * az; o[6] = cw * bx + sw * bz; o[7] = by; o[8] = -sw * bx + cw * bz; return o;
  }
  // and back again: the three angles of a rotation
  const EU = V3();
  function angles(o) { EU[1] = Math.asin(CL(-o[1], -1, 1)); EU[0] = Math.atan2(-o[2], o[0]); EU[2] = Math.atan2(-o[7], o[4]); return EU; }

  // ------------------------------------------------------------------ legs
  // Where the front (fr) and the outside (sd) of a leg point when it has only swung from the hip and not turned: u is the way it hangs, seen from the pelvis.
  const fr = V3(), sd = V3();
  function neutral(ux, uy, uz) { const k = 1 / Math.max(0.15, 1 - uy); fr[0] = -uy + uz * uz * k; fr[1] = ux; fr[2] = -ux * uz * k; sd[0] = -uz * ux * k; sd[1] = uz; sd[2] = -uy + ux * ux * k; }

  // ------------------------------------------------------------------ standing
  const TALL = 0.746;                                     // height of the hips
  function stand(t, seed) {
    const br = sin(t * 2.1 + seed * 9), sw = sin(t * 0.55 + seed * 20), w = sw * (1.5 - 0.5 * sw * sw), e = seed > 0.5 ? 0.025 : -0.025;      // w: which leg carries him
    T.v.fill(0);
    set(T.h, 0, TALL, w * 0.024, 0.05 * w, 0.02, -0.08 * w); set(T.s, -0.06 * w, 0.045 - br * 0.012, 0.09 * w);
    set(T.a[0], 0.05 + br * 0.015, 0.13, 0.32, -0.22); set(T.a[1], 0.03 - br * 0.015, 0.13, 0.38, -0.22);
    set(T.f[0], 0.02 + e, D.ankle, 0.098, 0, -0.17, 0, 1); set(T.f[1], 0.02 - e, D.ankle, -0.098, 0, 0.17, 0, 1); T.b[3] = 0.7;
  }

  // ------------------------------------------------------------------ from the pose to every bone
  function norm(R) {                                      // tidy a blended rotation
    let l = U.len(R[3], R[4], R[5]) || 1; R[3] /= l; R[4] /= l; R[5] /= l; let d = R[0] * R[3] + R[1] * R[4] + R[2] * R[5]; R[0] -= d * R[3]; R[1] -= d * R[4]; R[2] -= d * R[5]; l = U.len(R[0], R[1], R[2]) || 1; R[0] /= l; R[1] /= l; R[2] /= l; cross(R, 6, R, 0, R, 3); return R;
  }
  const RB = []; const TB = []; for (let i = 0; i < BN.N; i++) { RB.push(M9()); TB.push(V3()); }
  const q1 = M9(), q2 = M9(), RBody = M9(), hipJ = V3(), d1 = V3(), d2 = V3(), hg = V3(), el = V3(), tg = V3(), pv = V3(), at = V3(), f1 = V3(), f2 = V3(), fh = V3(), aim3 = V3();

  // two bones from joint S to target, bending toward pole; leaves directions d1, d2, hinge hg and middle joint el
  function solve(S, Tg, l1, l2, px, py, pz) {
    let x = Tg[0] - S[0], y = Tg[1] - S[1], z = Tg[2] - S[2], d = U.len(x, y, z) || 1e-6; const mx = (l1 + l2) * 0.9985, mn = Math.abs(l1 - l2) + 0.05; x /= d; y /= d; z /= d; d = CL(d, mn, mx);
    const a = (l1 * l1 - l2 * l2 + d * d) / (2 * d), h = Math.sqrt(Math.max(0, l1 * l1 - a * a)), k = px * x + py * y + pz * z; let ux = px - x * k, uy = py - y * k, uz = pz - z * k; const ul = U.len(ux, uy, uz) || 1e-6; ux /= ul; uy /= ul; uz /= ul;
    el[0] = S[0] + x * a + ux * h; el[1] = S[1] + y * a + uy * h; el[2] = S[2] + z * a + uz * h;
    d1[0] = (el[0] - S[0]) / l1; d1[1] = (el[1] - S[1]) / l1; d1[2] = (el[2] - S[2]) / l1; const ex = S[0] + x * d, ey = S[1] + y * d, ez = S[2] + z * d; d2[0] = (ex - el[0]) / l2; d2[1] = (ey - el[1]) / l2; d2[2] = (ez - el[2]) / l2; tg[0] = ex; tg[1] = ey; tg[2] = ez;
    pv[0] = ux; pv[1] = uy; pv[2] = uz; cross(hg, 0, pv, 0, d1, 0); const hl = U.len(hg[0], hg[1], hg[2]) || 1; hg[0] /= hl; hg[1] /= hl; hg[2] /= hl;
  }
  // rotation whose -y runs along d with hinge axis h (times sg)
  function frame(R, d, h, sg) { R[3] = -d[0]; R[4] = -d[1]; R[5] = -d[2]; R[6] = h[0] * sg; R[7] = h[1] * sg; R[8] = h[2] * sg; cross(R, 0, R, 3, R, 6); }

  // The sleeve goes where the upper arm goes but does not twist with it; the shoulder of the shirt goes half the way.
  function sling(R, Ch, d, m, half) {
    const c = cos(D.armA), s = sin(D.armA) * m; let x = Ch[0] * d[0] + Ch[1] * d[1] + Ch[2] * d[2], y = Ch[3] * d[0] + Ch[4] * d[1] + Ch[5] * d[2], z = Ch[6] * d[0] + Ch[7] * d[1] + Ch[8] * d[2];
    if (half) { y -= c; z += s; const l = U.len(x, y, z) || 1; x /= l; y /= l; z /= l; }
    const vx = -c * z - s * y, vy = s * x, vz = c * x, w = -c * y + s * z, k = 1 / (1 + Math.max(w, -0.9));      // the shortest turn from hanging at rest to there
    q1[0] = w + vx * vx * k; q1[1] = vz + vy * vx * k; q1[2] = -vy + vz * vx * k; q1[3] = -x; q1[4] = -y; q1[5] = -z; norm(q1); mul(R, Ch, q1);
  }
  // How far a point of an arm (chest space, z to its own side, r thick) is inside the loose shirt
  function inCloth(x, y, z, r, fat) {
    const d = 0.17 - y, g = Math.max(0, d - 0.32), w = 1 + fat * (0.045 + 0.105 * Math.exp(-Math.pow((0.34 - d) / 0.15, 2))), q = 1 - Math.pow((x - 0.002) / ((0.119 + 0.127 * g) * w + r), 2);
    return q > 0 ? Math.max(0, Math.sqrt(q) * ((0.168 + 0.1125 * g) * w + r) - z) * S1((z + 0.04) / 0.10) * S1((d - 0.10) / 0.08) * S1((0.55 - d) / 0.05) : 0;
  }
  function bones(k, P) { trunk(P); armBones(k, P, 0); armBones(k, P, 1); legBones(P, 0); legBones(P, 1); hanging(k); }
  function trunk(P) {
    const h = P.h, s = P.s, H = RB[BN.hips], N = RB[BN.neck], Hd = RB[BN.head];
    ypr(H, h[3], h[4], h[5]); TB[BN.hips][0] = h[0]; TB[BN.hips][1] = h[1]; TB[BN.hips][2] = h[2];
    ypr(q1, s[0] * 0.45, s[1] * 0.5, s[2] * 0.5); mul(RB[BN.spine], H, q1); vec(TB[BN.spine], H, 0, 0.135, 0, TB[BN.hips]);
    ypr(q1, s[0] * 0.55, s[1] * 0.5, s[2] * 0.5); mul(RB[BN.chest], RB[BN.spine], q1); vec(TB[BN.chest], RB[BN.spine], -0.004, 0.13, 0, TB[BN.spine]);
    const Ch = RB[BN.chest], ct = TB[BN.chest];
    ypr(Hd, P.n[0], P.n[1], P.n[2]); for (let i = 0; i < 9; i++) N[i] = Ch[i] * 0.55 + Hd[i] * 0.45; norm(N);
    vec(TB[BN.neck], Ch, 0, 0.145, 0, ct); vec(TB[BN.head], N, 0.004, 0.06, 0, TB[BN.neck]);
  }
  function armBones(k, P, i) {
      const Ch = RB[BN.chest], ct = TB[BN.chest], m = i ? -1 : 1, a = P.a[i], ar = i ? BN.armL : BN.armR, up = S1((a[0] * cos(a[1]) + Math.max(0, a[1]) - 0.9) / 1.4);
      vec(TB[ar], Ch, D.shX - 0.004 * (1 - up), D.shY - 0.93 + 0.038 * up + P.k[1], m * (D.shZ - 0.022 * up), ct);
      // forward kinematics in chest space: swing about z, then out about x
      const x0 = sin(a[0]), y0 = -cos(a[0]), ce = cos(a[2]), se = sin(a[2]), fat = k.fat || 0; let ou = a[1], tw = a[3], dx, dy, dz, gx, gy, gz, ex, ey, ez;
      for (let j = 0; ; j++) {
        const co = cos(ou), so = sin(ou) * m, hx = -x0 * so, hy = -y0 * so, c = cos(tw), n = sin(tw) * m; dx = x0 * co; dy = y0 * co; dz = so;
        gx = hx * c + (dy * co - dz * hy) * n; gy = hy * c + (dz * hx - dx * co) * n; gz = co * c + (dx * hy - dy * hx) * n;
        ex = dx * ce + (gy * dz - gz * dy) * se; ey = dy * ce + (gz * dx - gx * dz) * se; ez = dz * ce + (gx * dy - gy * dx) * se;
        if (j > 3 || a[4] > 0.9) break;
        // the shirt hangs wide: elbow and forearm go round it, not through it
        const Ex = D.shX + dx * D.upper, Ey = D.shY - 0.93 + dy * D.upper, Ez = D.shZ + dz * m * D.upper, F1 = D.fore * 0.5, F2 = D.fore + 0.05, pe = inCloth(Ex, Ey, Ez, 0.036, fat), pm = inCloth(Ex + ex * F1, Ey + ey * F1, Ez + ez * m * F1, 0.034, fat) - pe, pw = inCloth(Ex + ex * F2, Ey + ey * F2, Ez + ez * m * F2, 0.026, fat) - pe, t = Math.max(0, pm / F1, pw / F2), s = S1((se - 0.25) / 0.5);
        if (pe < 0.002 && t < 0.008) break; ou += (pe / D.upper + t * (0.25 + 0.35 * (1 - s))) * co; tw += t * s * 0.8 / Math.max(se, 0.3);
      }
      vec(d1, Ch, dx, dy, dz, ZERO); vec(d2, Ch, ex, ey, ez, ZERO); vec(hg, Ch, gx, gy, gz, ZERO);
      const W = a[4];
      if (W > 0.001) {                                    // the hand has somewhere to be
        f1.set(d1); f2.set(d2); fh.set(hg); aim3[0] = a[5]; aim3[1] = a[6]; aim3[2] = a[7]; const X = -0.55, Yy = -0.35, Z = m * 0.75; solve(TB[ar], aim3, D.upper, D.fore, Ch[0] * X + Ch[3] * Yy + Ch[6] * Z, Ch[1] * X + Ch[4] * Yy + Ch[7] * Z, Ch[2] * X + Ch[5] * Yy + Ch[8] * Z);
        if (W < 0.999) { for (let j = 0; j < 3; j++) { d1[j] = L(f1[j], d1[j], W); d2[j] = L(f2[j], d2[j], W); hg[j] = L(fh[j], hg[j], W); } nrm(d1); nrm(d2); const q = hg[0] * d1[0] + hg[1] * d1[1] + hg[2] * d1[2]; hg[0] -= q * d1[0]; hg[1] -= q * d1[1]; hg[2] -= q * d1[2]; nrm(hg); }
      }
      frame(RB[ar], d1, hg, 1); const R2 = RB[ar + 1]; const q = hg[0] * d2[0] + hg[1] * d2[1] + hg[2] * d2[2]; hg[0] -= q * d2[0]; hg[1] -= q * d2[1]; hg[2] -= q * d2[2]; nrm(hg); frame(R2, d2, hg, 1); RB[ar + 2].set(R2);
      for (let j = 0; j < 3; j++) { TB[ar + 1][j] = TB[ar][j] + d1[j] * D.upper; TB[ar + 2][j] = TB[ar + 1][j] + d2[j] * D.fore; }
      const sl = BN.slvR + i, de = BN.delR + i; sling(RB[sl], Ch, d1, m, false); sling(RB[de], Ch, d1, m, true); TB[sl].set(TB[ar]); vec(TB[de], Ch, D.shX - 0.004, D.shY - 0.93, m * D.shZ, ct); for (let j = 0; j < 3; j++) TB[de][j] = (TB[de][j] + TB[ar][j]) / 2;
  }
  function legBones(P, i) {
      const h = P.h, H = RB[BN.hips], m = i ? -1 : 1, f = P.f[i], th = i ? BN.thighL : BN.thighR, Rs = RB[th + 1], Rf = RB[th + 2]; vec(hipJ, H, 0, 0, m * D.hipZ, TB[BN.hips]); at[0] = f[0]; at[1] = f[1]; at[2] = f[2];
      // the knee points where the front of the thigh points when the leg swings there; a foot turned out takes most of the leg with it
      const x = at[0] - hipJ[0], y = at[1] - hipJ[1], z = at[2] - hipJ[2], l = U.len(x, y, z) || 1e-6; neutral((H[0] * x + H[1] * y + H[2] * z) / l, (H[3] * x + H[4] * y + H[5] * z) / l, (H[6] * x + H[7] * y + H[8] * z) / l);
      const t = CL(-0.75 * m * (f[4] - h[3]) + P.k[0], -0.6, 0.9), c = cos(t), q = sin(t) * m, a = fr[0] * c + sd[0] * q, b = fr[1] * c + sd[1] * q, e = fr[2] * c + sd[2] * q;
      solve(hipJ, at, D.thigh, D.shin, H[0] * a + H[3] * b + H[6] * e, H[1] * a + H[4] * b + H[7] * e, H[2] * a + H[5] * b + H[8] * e); frame(RB[th], d1, hg, -1); frame(Rs, d2, hg, -1);
      // the foot lies as the ground wants it, or as it hangs from the shin, but never further round than an ankle goes
      ypr(Rf, f[4], -f[3], f[5]);
      for (let r = 0; r < 9; r += 3) for (let o = 0; o < 3; o++) q2[r + o] = Rs[o * 3] * Rf[r] + Rs[o * 3 + 1] * Rf[r + 1] + Rs[o * 3 + 2] * Rf[r + 2];
      const g = angles(q2), g0 = CL(g[0], -0.38, 0.38), g1 = CL(g[1], -0.49, 0.96), g2 = CL(g[2], -0.43, 0.43); if (g0 !== g[0] || g1 !== g[1] || g2 !== g[2]) { ypr(q1, g0, g1, g2); mul(Rf, Rs, q1); }
      TB[th].set(hipJ); TB[th + 1].set(el); TB[th + 2].set(tg);
      const bu = BN.butR + i, B2 = RB[bu]; for (let r = 0; r < 9; r++) B2[r] = H[r] + RB[th][r]; norm(B2); TB[bu].set(hipJ);
  }
  // braids hang
  function hanging(k) {
    const Hd = RB[BN.head];
    for (let i = 0; i < 2; i++) { const b = BN.tailR + i, o = k.hang[i], a = k.tail[i]; vec(TB[b], Hd, a[0] * D.head, a[1] * D.head, a[2] * D.head, TB[BN.head]); ypr(RB[b], 0, o.a, o.b); }
  }
  const ZERO = [0, 0, 0];
  const nrm = v => { const l = U.len(v[0], v[1], v[2]) || 1; v[0] /= l; v[1] /= l; v[2] /= l; };

  const headed = i => i === BN.head || i === BN.tailR || i === BN.tailL;
  // ------------------------------------------------------------------ the rest pose
  let inv = null;
  function binds() {
    const M4 = G.THREE.Matrix4, at = (x, y, z) => new M4().makeTranslation(-x, -y, -z), a = D.armA; inv = new Array(BN.N);
    const hy = D.hipY; inv[BN.hips] = at(0, hy, 0); inv[BN.spine] = at(0, 0.80, 0); inv[BN.chest] = at(-0.004, 0.93, 0); inv[BN.neck] = at(-0.004, 1.075, 0); inv[BN.head] = at(0, 1.135, 0);
    for (const m of [1, -1]) {
      const b = m > 0 ? BN.armR : BN.armL, t = [0, -cos(a), sin(a) * m]; for (let i = 0; i < 3; i++) { const l = i === 0 ? 0 : i === 1 ? D.upper : D.upper + D.fore, y = [0, cos(a), -sin(a) * m], z = [0, sin(a) * m, cos(a)]; inv[b + i] = new M4().set(1, 0, 0, D.shX, 0, y[1], z[1], D.shY + t[1] * l, 0, y[2], z[2], D.shZ * m + t[2] * l, 0, 0, 0, 1).invert(); }
      const j = m > 0 ? 0 : 1; inv[BN.delR + j] = inv[BN.slvR + j] = inv[b]; inv[BN.butR + j] = at(0, hy, m * D.hipZ);
      const h = m > 0 ? BN.thighR : BN.thighL; inv[h] = at(0, hy, m * D.hipZ); inv[h + 1] = at(0, hy - D.thigh, m * D.hipZ); inv[h + 2] = at(0, hy - D.thigh - D.shin, m * D.hipZ);
    }
  }
  // the rest pose, with the braids where this head has them
  function rest(look) { if (!inv) binds(); const r = inv.slice(); for (const m of [1, -1]) { const q = Y.tail(m, look); r[m > 0 ? BN.tailR : BN.tailL] = new G.THREE.Matrix4().makeTranslation(-q[0], -q[1], -q[2]); } return r; }
  const tails = look => [1, -1].map(s => { const t = Y.tail(s, look); return [t[0], t[1] - 1.135, t[2]]; });

  // A still pose for the crowd, worked out once: where every corner of a body ends up, and the pivot of its head.
  K.bake = function (S, fill, look) {
    const inv = rest(look);
    const k = { hang: [{ a: 0.12, b: 0.10 }, { a: 0.12, b: -0.10 }], tail: tails(look) }, M4 = G.THREE.Matrix4, m = new M4(), mats = [], b = T.b, R = RBody;
    stand(0, 0.2); T.h[1] -= RISE; T.fix = 0; fill(T, set); grow(); bones(k, T); ypr(R, b[2], b[0], b[1]);
    for (let i = 0; i < BN.N; i++) { const t = TB[i], x = t[0], y = t[1] - b[3], z = t[2]; mul(q1, R, RB[i]); if (headed(i)) for (let j = 0; j < 9; j++) q1[j] *= D.head; m.set(q1[0], q1[3], q1[6], b[4] + R[0] * x + R[3] * y + R[6] * z, q1[1], q1[4], q1[7], b[3] + b[5] + R[1] * x + R[4] * y + R[7] * z, q1[2], q1[5], q1[8], b[6] + R[2] * x + R[5] * y + R[8] * z, 0, 0, 0, 1); mats.push({ e: m.clone().multiply(inv[i]).elements, t: [m.elements[12], m.elements[13], m.elements[14]] }); }
    const p = new Float32Array(S.k * 3), n = new Float32Array(S.k * 3);
    for (let v = 0; v < S.k; v++) {
      const x = S.p[v * 3], y = S.p[v * 3 + 1], z = S.p[v * 3 + 2], a = S.n[v * 3], c = S.n[v * 3 + 1], d = S.n[v * 3 + 2]; let nx = 0, ny = 0, nz = 0;
      for (let j = 0; j < 4; j++) { const w = S.sw[v * 4 + j]; if (!w) continue; const e = mats[S.si[v * 4 + j]].e; p[v * 3] += w * (e[0] * x + e[4] * y + e[8] * z + e[12]); p[v * 3 + 1] += w * (e[1] * x + e[5] * y + e[9] * z + e[13]); p[v * 3 + 2] += w * (e[2] * x + e[6] * y + e[10] * z + e[14]); nx += w * (e[0] * a + e[4] * c + e[8] * d); ny += w * (e[1] * a + e[5] * c + e[9] * d); nz += w * (e[2] * a + e[6] * c + e[10] * d); }
      const l = U.len(nx, ny, nz) || 1; n[v * 3] = nx / l; n[v * 3 + 1] = ny / l; n[v * 3 + 2] = nz / l;
    }
    return { p, n, head: mats[BN.head].t };
  };

  Object.assign(K, { rest, norm, mul, vec, sling, inCloth });
})();
