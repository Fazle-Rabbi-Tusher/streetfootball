// Turns motion into poses. Three layers: the gait (from the real speed), a clip over it (a kick, a fall, a cheer), and
// contacts (feet that stay where they were put down, a boot or a forehead that really meets the ball).
// Every foot is a small thing of its own: it stands at a fixed spot of the ground until its turn comes, then swings to where the
// body will be when it lands. So nothing slides, whatever the speed, the direction or the slow motion.
import { C, DIM, NC, P, Rig } from './skeleton.mjs';
import { CLIPS, sample } from './clips.mjs';
import { BALL as FOOTBALL, PHY, SIZE } from '../config.mjs';
import { TAU, clamp, damp, lerp, smooth, wrapPi } from '../core/math.mjs';

const pose = new Float32Array(NC), out = { x: 0, y: 0, z: 0 }, TMP = new Rig(), LEG = 0.6895, SOLE = DIM.ankle - 0.003, TOE = 0.135, HEEL = -0.055, UNIT = DIM.scale, BALL = FOOTBALL.r / SIZE, G = PHY.g / SIZE;
const WHOLE = [C.pitch, C.yaw, C.roll], LEGS = ['l#f', 'l#o', 'l#t', 'k#', 'f#'].map((n) => ['L', 'R'].map((s) => C[n.replace('#', s)])), LEFT = LEGS.map((a) => a[0]), RIGHT = LEGS.map((a) => a[1]);
// Standing still, walking, jogging, running, sprinting. Metres and metres per second. A jog takes steps of a metre, a sprint of 1.6 m.
//   len, duty      metres in one stride (two steps), and the part of it a foot is on the ground: over a half is a walk
//   ahead          how far in front of the hips a foot lands at most
//   lift, trail    height of the swinging foot, and how far its toes point down behind him
//   heel           toes up as it lands
//   hips, bob      height of the hips, and their bounce (in the unit of the clips, see DIM.scale): a walker is highest over his foot (+), a runner lowest (-)
//   lean, chest    pitch of the hips and of the chest over them
//   yaw, wind      turn of the hips, and of the shoulders against them
//   arm, back      swing of the upper arm, and its middle position
//   elbow, pump    bend of the elbow, and how much more in front
//   out, wide      arms and feet away from the body
//   sway           the hips over the standing foot
const KEYS = ['v', 'len', 'duty', 'ahead', 'lift', 'trail', 'heel', 'hips', 'bob', 'lean', 'chest', 'yaw', 'wind', 'arm', 'back', 'elbow', 'pump', 'out', 'wide', 'sway'];
const GAITS = [
  [0, 0.8, 0.66, 0.22, 0.05, 0.35, -0.1, -0.007, 0, 0.0, 0.02, 0.03, 0.05, 0.08, 0.02, 0.24, 0.02, 0.13, 0.085, 0.02],
  [1.4, 1.26, 0.61, 0.29, 0.055, 0.8, -0.32, -0.028, 0.013, 0.015, 0.05, 0.11, 0.16, 0.44, 0, 0.32, 0.16, 0.14, 0.065, 0.022],
  [3, 1.94, 0.385, 0.27, 0.21, 1.1, -0.1, -0.055, -0.03, 0.07, 0.12, 0.14, 0.3, 0.7, 0.07, 1.3, 0.24, 0.22, 0.055, 0.013],
  [5, 2.6, 0.305, 0.28, 0.33, 1.3, -0.04, -0.06, -0.034, 0.16, 0.16, 0.18, 0.4, 1.02, 0.1, 1.55, 0.36, 0.25, 0.045, 0.009],
  [7, 3.24, 0.25, 0.28, 0.42, 1.4, 0.02, -0.065, -0.031, 0.27, 0.2, 0.23, 0.48, 1.34, 0.13, 1.62, 0.44, 0.24, 0.035, 0.006],
  [9, 3.7, 0.225, 0.28, 0.46, 1.45, 0.02, -0.065, -0.03, 0.33, 0.22, 0.25, 0.5, 1.46, 0.15, 1.65, 0.44, 0.24, 0.035, 0.005]];
function gait(v, g) { let i = 0; while (i < GAITS.length - 2 && v > GAITS[i + 1][0]) i++; const a = GAITS[i], b = GAITS[i + 1], u = clamp((v - a[0]) / (b[0] - a[0])); for (let k = 1; k < KEYS.length; k++) g[KEYS[k]] = lerp(a[k], b[k], u); return g; }

// How a boot meets the ball, seen along the way the ball goes: [forward, up, outward] on the side of that foot.
//   toe, lace   where the toe points and where the instep looks    n   from the boot to the middle of the ball
//   at          which part of the foot touches: metres from the ankle towards the toe
const TOUCH = {
  laces: { toe: [0.36, -0.9, 0.24], lace: [0.92, 0.39, 0], n: [0.95, 0.3, 0], at: 0.045 },
  inside: { toe: [0.2, -0.02, 0.98], lace: [0, 1, 0], n: [1, 0.02, 0], at: 0.05 },
  scoop: { toe: [0.97, -0.2, 0.1], lace: [0.2, 0.98, 0], n: [0.9, 0.42, 0], at: 0.125 },
  poke: { toe: [0.86, -0.42, -0.28], lace: [0.42, 0.9, 0], n: [0.99, 0.1, 0], at: 0.125 },
  side: { toe: [0.3, -0.2, 0.93], lace: [0.95, 0.1, -0.3], n: [0.97, 0.22, 0], at: 0.05 },
  over: { toe: [-0.45, 0.88, 0.1], lace: [0.88, 0.46, 0], n: [0.9, 0.43, 0], at: 0.05 },
  sole: { toe: [0.96, -0.1, 0.2], lace: [0.1, 0.99, 0], n: [0, -1, 0], at: 0.075 },
};
// Square up toe and instep once.
for (const k in TOUCH) { const t = TOUCH[k], n = (a) => { const l = Math.hypot(...a); return a.map((x) => x / l); }; t.toe = n(t.toe); const d = t.toe[0] * t.lace[0] + t.toe[1] * t.lace[1] + t.toe[2] * t.lace[2]; t.lace = n(t.lace.map((x, i) => x - d * t.toe[i])); t.n = n(t.n); }
const KIND = { pass: 'inside', drive: 'laces', volley: 'side', overhead: 'over', chip: 'scoop', flick: 'scoop' };
const FOOT = 0.042, HEADN = [0.62, 0.785], HEADR = DIM.headR, HEADY = DIM.headY, REACH = 0.34, FREE = 0.2, RISE = 0.17, TIP = 1.1;

export class Animator {
  constructor() {
    this.rig = new Rig(); this.phase = Math.random(); this.t = Math.random() * 9; this.act = null; this.g = gait(0, {}); this.v = 0; this.lean = 0; this.bank = 0; this.lead = 0; this.turn = 0; this.lookYaw = 0; this.lookPitch = 0; this.ready = 0;
    this.run = 0; this.hands = null; this.handW = 0; this.handAt = { x: 0, y: 0, z: 0, r: 0 }; this.planned = [0, 0];
    this.last = new Float32Array(NC); this.off = new Float32Array(NC); this.offT = 1; this.offDur = 1; this.cut = 0; this.lw = [0, 0]; this.ox = 0; this.oz = 0; this.svx = 0; this.svz = 0; this.charge = 0; this.push = 0; this.crouch = 0; this.up = false; this.sink = 0; this.rate = 0; this.fwd = 1; this.side = 0; this.legs = false; this.kx = 0; this.kz = 0; this.wasYaw = 0;
    // A foot: on the ground at x,z or in the air on the way from fx,fy,fz, u of the way done. tilt: pitch of the sole.
    this.feet = [0, 1].map(() => ({ x: 0, z: 0, yaw: 0, on: true, u: 0, fx: 0, fy: 0, fz: 0, ft: 0, fyaw: 0, y: DIM.ankle, tilt: 0, goal: false, gx: 0, gz: 0, ax: 0, az: 0, at: 0, rx: 0, rz: 0, lx: 0, lz: 0, wx: 0, wz: 0, aimed: false, early: false }));
    this.tap = { i: 0, tc: 9, gx: 0, gz: 0, w: 0, on: 0, free: true, x: 0, y: 0, z: 0, dx: 0, dz: 1, kind: TOUCH.poke }; this.fresh = true;
  }
  /** Forget where he was: the next pose stands on its own (a kick-off, a jump across the pitch). */
  reset() { this.fresh = true; this.act = null; this.cut = 0; this.offT = 1; this.hands = null; this.handW = 0; this.ox = this.oz = 0; this.lw[0] = this.lw[1] = 0; this.legs = false; this.tap.w = 0; }
  /** o: {mirror, rate, at (seconds to start from), blend (seconds to get there from the pose before), target: () => ball position,
   *  contact: {x,y,z,tc} where the ball will be met and in how many seconds (kept up to date by the caller until `hit`), dir: [x,z] the way the ball goes, loop} */
  play(name, o = {}) {
    const c = CLIPS[name][o.mirror ? 1 : 0]; this.act = { c, name, t: o.at || 0, rate: o.rate || 1, target: o.target || null, contact: o.contact || null, dir: o.dir || null, loop: o.loop || false, scrub: undefined, h: 0, rx: 0, ry: 0, rz: 0, touch: TOUCH[KIND[name]] || TOUCH.laces, cx: 0, cy: 0, cz: 0, set: false };
    this.cut = o.blend || 0.13; if (o.contact) this.measure(this.act); return c;
  }
  stop() { if (this.act) { this.act = null; this.cut = 0.18; } }
  get playing() { return this.act ? this.act.name : null; }
  /** Where the kicking ankle (or the head) is at the moment of contact when the clip is left alone, seen from the root at yaw 0. */
  measure(A) {
    pose.fill(0); sample(A.c, A.c.hit, pose); TMP.solve(pose, 0, 0, 0, 0); const p = TMP.p;
    if (A.name === 'header') { TMP.point(P.head, 0, HEADY, 0, out); A.rx = out.x; A.ry = out.y; A.rz = out.z; } else { const f = (A.c.mirror ? P.ftL : P.ftR) * 3; A.rx = p[f]; A.ry = p[f + 1]; A.rz = p[f + 2]; }
  }
  /** Where an ankle has to be for this boot (sg 1 left, -1 right) to touch a ball at x,y,z that goes along dx,dz. */
  ankle(T, sg, x, y, z, dx, dz) {
    const r = BALL + FOOT, f = -T.n[0] * r - T.toe[0] * T.at + T.lace[0] * 0.034, u = -T.n[1] * r - T.toe[1] * T.at + T.lace[1] * 0.034, o = (-T.n[2] * r - T.toe[2] * T.at + T.lace[2] * 0.034) * sg;
    out.x = x + dx * f + dz * o; out.y = y + u; out.z = z + dz * f - dx * o; return out;
  }
  aim(i, T, sg, dx, dz, w) { const a = T.toe, l = T.lace, ao = a[2] * sg, lo = l[2] * sg; this.rig.face(i, dx * a[0] + dz * ao, a[1], dz * a[0] - dx * ao, dx * l[0] + dz * lo, l[1], dz * l[0] - dx * lo, w); }
  /** s: {x,y,z,yaw,vx,vz,look:{x,y,z}|null,ready, touch:{tc,left,x,y,z,dx,dz,kind}|null (the next touch of the ball on the run),
   *  load (0..1 a kick is being held, loadLeft), push (-1..1 a shoulder against somebody on his left or right), shield 0..1,
   *  walk (true: the legs run by themselves under the move that plays, false: they are the move's; left out: as the move has it)} */
  update(dt, s) {
    this.t += dt; const { g, feet } = this, fx = Math.sin(s.yaw), fz = Math.cos(s.yaw);
    if (this.fresh) { this.svx = s.vx; this.svz = s.vz; this.v = Math.hypot(s.vx, s.vz); this.wasYaw = s.yaw; this.lean = this.bank = this.lead = this.turn = this.push = this.charge = this.shield = 0; }
    // What changes his run: the speed now against the speed a moment ago.
    const ax = (s.vx - this.svx) * 12, az = (s.vz - this.svz) * 12, k12 = 1 - Math.exp(-12 * dt); this.svx += (s.vx - this.svx) * k12; this.svz += (s.vz - this.svz) * k12;
    const v = Math.hypot(s.vx, s.vz), vf = s.vx * fx + s.vz * fz, vl = s.vx * fz - s.vz * fx, af = ax * fx + az * fz, al = ax * fz - az * fx, hard = smooth(9, 32, Math.hypot(ax, az));
    this.v = damp(this.v, v, 13, dt); gait(this.v, g); const run = this.run = damp(this.run, smooth(0.1, 0.9, v), 14, dt), fast = smooth(2, 6, this.v), rd = this.ready = damp(this.ready, s.ready || 0, 9, dt), fwd = this.fwd = this.fresh ? (v > 0.1 ? vf / v : 1) : damp(this.fwd, v > 0.1 ? vf / v : 1, 14, dt), side = this.side = this.fresh ? 0 : damp(this.side, v > 0.1 ? vl / v : 0, 14, dt), aside = Math.abs(side) * run;
    // Sideways and backwards take shorter, quicker steps.
    const odd = run * smooth(0.8, 0.2, fwd); g.len = lerp(g.len, 0.6 + 0.27 * this.v, odd); g.duty = lerp(g.duty, Math.max(g.duty, 0.48), odd); g.lift = lerp(g.lift, Math.min(g.lift, 0.14), odd); g.ahead = lerp(g.ahead, 0.26, odd); g.wide += 0.03 * aside; g.trail *= 1 - 0.45 * odd; g.lean *= 1 - 0.6 * odd;
    if (this.fresh) { this.run = smooth(0.1, 0.9, v); }
    const yawRate = wrapPi(s.yaw - this.wasYaw) / dt; this.wasYaw = s.yaw; this.turn = damp(this.turn, clamp(yawRate, -8, 8), 14, dt);
    this.lean = damp(this.lean, clamp(af / G * 0.17, -0.34, 0.36), 13, dt); this.bank = damp(this.bank, clamp(al / G * 0.21, -0.5, 0.5), 13, dt); this.lead = damp(this.lead, clamp(this.turn * 0.09, -0.5, 0.5), 16, dt); this.crouch = damp(this.crouch, hard, 14, dt);
    this.charge = damp(this.charge, s.load || 0, 13, dt); this.push = damp(this.push, s.push || 0, 9, dt); this.shield = damp(this.shield, s.shield || 0, 10, dt);
    const A = this.advance(dt, s, v); this.stepOn(dt, s, v, hard, A);
    // ---- the body over the feet
    const p = pose; p.fill(0); const ph = this.phase * TAU, cs = Math.cos(ph + 0.35 * fast), mid = Math.cos(2 * (ph - g.duty * Math.PI)), breathe = Math.sin(this.t * 2.1), still = 1 - run, shift = Math.sin(this.t * 0.83) * still * (1 - rd), hd = clamp(fwd * 1.6, -1, 1), ch = this.charge, chs = s.loadLeft ? 1 : -1;
    p[C.py] = lerp(-0.007 + breathe * 0.002 - Math.abs(shift) * 0.006, g.hips, run) + g.bob * mid * run - rd * 0.075 - this.crouch * 0.055 - ch * 0.03 - this.sink / UNIT;
    p[C.px] = Math.cos(ph - g.duty * Math.PI) * g.sway * run + shift * 0.034;
    p[C.pitch] = g.lean * run * hd + this.lean + rd * 0.1 + Math.abs(this.push) * 0.04; p[C.roll] = this.bank + 0.05 * side * fast * run - Math.cos(ph - g.duty * Math.PI) * 0.045 * run - shift * 0.05 + this.push * 0.2;
    const twist = clamp(side, -0.9, 0.9) * 0.5 * run * clamp((fwd + 0.2) * 4, -1, 1);
    p[C.yaw] = -cs * g.yaw * run * hd + twist + shift * 0.08; p[C.sy] = cs * (g.yaw + g.wind) * run * hd - twist * 0.75 + this.lead + this.push * 0.25;
    p[C.sp] = g.chest * run + 0.03 * still + breathe * 0.012 + rd * 0.24 + this.lean * 0.45 + this.crouch * 0.1; p[C.sr] = -this.bank * 0.3 + shift * 0.07 - p[C.roll] * 0.35 * run + this.push * 0.1;
    const sw = g.arm * run * hd, eb = lerp(0.3, g.elbow, run); p[C.aLf] = -cs * sw + g.back + rd * 0.55; p[C.aRf] = cs * sw + g.back + rd * 0.55; p[C.eL] = eb - cs * g.pump * run + rd * 0.6; p[C.eR] = eb + cs * g.pump * run + rd * 0.6; p[C.aLt] = p[C.aRt] = 0.12 + 0.24 * fast * run;
    p[C.aLo] = p[C.aRo] = g.out + rd * 0.38 + breathe * 0.01 + this.crouch * 0.4 + 0.22 * aside; p[C.aLo] += Math.max(0, this.bank) * 0.9 + Math.max(0, this.push) * 0.55 + this.shield * 0.35; p[C.aRo] += Math.max(0, -this.bank) * 0.9 + Math.max(0, -this.push) * 0.55 + this.shield * 0.35;
    if (ch > 0.01) { p[C.sy] -= chs * -0.34 * ch; p[C.sp] += 0.06 * ch; const far = chs > 0 ? 'R' : 'L', near = chs > 0 ? 'L' : 'R'; p[C['a' + far + 'o']] += 0.75 * ch; p[C['a' + far + 'f']] += 0.4 * ch; p[C['a' + near + 'f']] -= 0.55 * ch; p[C['a' + near + 'o']] += 0.25 * ch; p[C['e' + far]] = lerp(p[C['e' + far]], 0.35, ch); }
    this.watch(dt, s, p, cs * run);
    if (A) sample(A.c, Math.min(A.t, A.c.dur), p);
    // One move into the next: what is left of the pose before fades out, so nothing jumps whenever a move starts.
    if (this.fresh) { this.cut = 0; this.offT = 1; }
    if (this.cut) { for (let i = 0; i < NC; i++) this.off[i] = this.last[i] - p[i]; for (const i of WHOLE) this.off[i] = wrapPi(this.off[i]); // after a somersault he stands as he stood before, not one turn further
      for (let i = 0; i < 2; i++) if (this.lw[i] < 0.02) for (const c of LEGS) this.off[c[i]] = 0; this.offT = 0; this.offDur = this.cut; this.cut = 0; }
    if (this.offT < this.offDur) { this.offT += this.tick; const w = 1 - smooth(0, this.offDur, this.offT); for (let i = 0; i < NC; i++) p[i] += this.off[i] * w; }
    this.last.set(p);
    // ---- where the hips go: to the ball for a kick, up for a jump
    const air = this.up = this.place(dt, s, A, p), yaw = s.yaw, R = this.rig.solve(p, s.x + this.ox, s.y, s.z + this.oz, yaw);
    if (A && A.name === 'header' && A.contact) this.nod(A, R, s);
    this.ground0 = s.y; this.stand(dt, s, A, R, yaw, air || s.grounded === false, rd);
    if (A) this.strike(A, R, s); this.dab(dt, s, R);
    this.hold(dt, R, yaw, fx, fz); this.floor(R, s.y); this.settle(R, s, A, air); this.fresh = false; return R;
  }
  /** Runs the clock of the clip, and says which leg belongs to it and which one stays with the feet on the ground. */
  advance(dt, s, v) {
    let A = this.act; this.tick = dt; if (A && A.scrub === undefined) { A.t += dt * A.rate; if (A.t >= A.c.dur) { if (A.loop) A.t -= A.c.dur; else if (!A.c.hold) { this.act = A = null; this.cut = 0.2; } } } else if (A) { if (A.held !== undefined) this.tick = Math.max(dt, A.scrub - A.held); A.held = A.t = A.scrub; } // a move on the clock of a duel also blends by that clock
    // After a kick on the run he runs on as soon as the leg has swung through: the rest of the move is for the arms and the body.
    // When a move takes the legs over from the run, it does so softly.
    if (A && s.walk === false && A.free) A.soft = 0.16;
    if (A) A.free = s.walk !== undefined ? s.walk : A.free || !!A.c.plant && A.t > A.c.hit + (A.c.dur - A.c.hit) * 0.36 && v > 1.2;
    const legs = !!A && A.c.legs && !A.free; if (this.legs && !legs) this.loose(s, v); this.legs = legs;
    const kick = A && (A.c.mirror ? 0 : 1); for (let i = 0; i < 2; i++) { const want = legs && !(A.c.plant && i !== kick) && (!A.c.air || !A.contact || this.up || A.c.lie && A.t > A.c.hit) ? 1 : 0; this.lw[i] = this.fresh ? want : clamp(this.lw[i] + (want ? this.tick : -this.tick) / (want ? A.soft || 0.07 : 0.15)); }
    return A;
  }
  /** The legs are his own again: their clock goes on from where the move has left the feet. */
  loose(s, v) {
    if (v < 0.4 || this.fresh) return; const { g } = this, [l, r] = this.feet, ahead = (f) => (f.x - s.x) * s.vx + (f.z - s.z) * s.vz; let i, q;
    if (l.on && r.on) { i = ahead(l) < ahead(r) ? 0 : 1; q = g.duty; } else if (l.on || r.on) { i = l.on ? 1 : 0; q = (1 + g.duty) / 2; } else { i = ahead(l) > ahead(r) ? 0 : 1; q = 0.88; }
    this.phase = (q + (i ? 0.5 : 0)) % 1; this.idle = false;
  }
  /** Runs the clock of the feet. */
  stepOn(dt, s, v, hard, A) {
    const { g, feet, tap } = this; let rate = v / g.len; this.busy = false;
    if (v < 0.5) for (let i = 0; i < 2; i++) if (!feet[i].on || this.lost(feet[i], i, s) > 0.1) this.busy = true;
    if (this.busy) rate = Math.max(rate, 2.1);
    if (v > 0.35) rate = Math.max(rate, 2.5 * hard);
    // Setting off from a stand: the foot that is further behind goes first.
    if (this.idle && (this.busy || v > 0.12)) { this.idle = false; const b = [0, 1].map((i) => v > 0.12 ? -(feet[i].x * s.vx + feet[i].z * s.vz) : this.lost(feet[i], i, s)); this.phase = (g.duty + (b[0] >= b[1] ? 0 : 0.5)) % 1; this.cut ||= 0.15; } // the arms swing by the same clock: let them fade over
    if (this.lw[0] + this.lw[1] < 0.5 && !this.busy && v < 0.12 && feet[0].on && feet[1].on) { this.idle = true; rate = 0; }
    // The next touch of the ball: hurry or wait a little, so that the right foot is on its way through just then.
    if (tap.tc < 0.5 && v > 0.8 && rate > 0) { const q = (this.phase + (tap.i ? 0.5 : 0)) % 1, miss = wrapPi((0.92 - q - tap.tc * rate) * TAU) / TAU; rate *= clamp(1 + miss / Math.max(0.1, tap.tc * rate) * 0.9, 0.68, 1.5); }
    // During a kick the kicking foot is in the air until the clip is over.
    if (A && A.c.plant && A.c.legs && !A.free) { const i = A.c.mirror ? 0 : 1, left = (A.c.dur - A.t) / A.rate, q = (this.phase + (i ? 0.5 : 0)) % 1; if (A.t < A.c.hit) { this.phase = (g.duty + 0.12 + (i ? 0.5 : 0)) % 1; rate = 0; } else rate = Math.max(0, 0.9 - q) / Math.max(dt, left); }
    this.rate = rate; this.phase = (this.phase + rate * dt) % 1;
  }
  /** Where a foot would like to stand. */
  home(i, s, g) { const sg = i ? -1 : 1, w = sg * (0.02 + g.wide + this.ready * 0.06), c = Math.cos(s.yaw), n = Math.sin(s.yaw), a = sg * -0.025 - (this.charge > 0.05 && (s.loadLeft ? 0 : 1) === i ? this.charge * 0.2 : 0); out.x = s.x + this.ox + c * w + n * a; out.z = s.z + this.oz - n * w + c * a; return out; }
  lost(f, i, s) { const h = this.home(i, s, this.g); return Math.hypot(f.x - h.x, f.z - h.z) + Math.max(0, Math.abs(wrapPi(f.yaw - s.yaw)) - 0.4) * 0.3; }
  /** The shift of the hips against the place the match gives him, and the height of a jump. Returns whether he is in the air. */
  place(dt, s, A, p) {
    const c = A && A.contact, hit = A ? A.c.hit : 0; let gx = 0, gz = 0, soft = 5;
    if (c && (A.t < hit || !A.set)) {
      const tc = Math.max(c.tc, 0), T = A.touch, d = A.dir || FACE(s.yaw), sg = A.c.mirror ? 1 : -1, cy = Math.cos(s.yaw), sy = Math.sin(s.yaw);
      if (A.name === 'header') { const r = BALL + HEADR - 0.01; out.x = c.x - d[0] * HEADN[0] * r; out.y = c.y - HEADN[1] * r; out.z = c.z - d[1] * HEADN[0] * r; } else this.ankle(T, sg, c.x, c.y, c.z, d[0], d[1]);
      A.set = true; A.cx = c.x; A.cy = c.y; A.cz = c.z; A.h = out.y - A.ry; let wx = out.x - (A.rx * cy + A.rz * sy) - s.x - s.vx * tc; let wz = out.z - (-A.rx * sy + A.rz * cy) - s.z - s.vz * tc; const l = Math.hypot(wx, wz), m = clamp(l - (A.name === 'header' ? 0 : FREE), 0, REACH) / (l || 1), k = Math.min(1, dt / Math.max(tc, dt));
      this.ox += (wx * m - this.ox) * k; this.oz += (wz * m - this.oz) * k; this.kx = s.x + s.vx * tc + wx * m; this.kz = s.z + s.vz * tc + wz * m;
    } else {
      if (A && A.c.lie) soft = A.t > A.c.dur - 0.45 ? 4 : 0;
      else if (A && A.c.plant && c && !A.free) { const f = this.feet[A.c.mirror ? 1 : 0]; soft = 5; if (f.on) { gx = clamp(f.x - s.x, -0.32, 0.32); gz = clamp(f.z - s.z, -0.32, 0.32); } } // up over the standing foot
      else if (this.tap.tc < 0.3) { const t = this.tap; gx = t.gx; gz = t.gz; soft = clamp(2 / Math.max(t.tc, 0.02), 8, 30); }
      if (soft) { this.ox = damp(this.ox, gx, soft, dt); this.oz = damp(this.oz, gz, soft, dt); }
    }
    // A real jump: up from the crouch, highest at the ball, and down again at the pace things fall.
    if (!A || !A.c.air || !c) return false;
    const lie = A.c.lie, h = clamp(A.h, lie ? -0.32 : -0.2, 0.5), t = (A.t - hit) / A.rate;
    // Falling back for an overhead kick he is highest before the ball is there, and has left the ground whatever its height.
    const y = lie ? h + 0.5 * G * (RISE * RISE - (t + RISE) * (t + RISE)) : h - 0.5 * G * t * t; if (h <= 0.02 && !lie) { p[C.py] += h / UNIT * smooth(-0.2, 0, t) * (1 - smooth(0.05, 0.3, t)); return false; }
    if (y <= p[C.py] * UNIT) return false; if (lie) { const k = smooth(-0.3, -0.18, t); p[C.py] = lerp(p[C.py], y / UNIT, k); return k > 0.4; } p[C.py] = y / UNIT; return y > 0 || t > 0;
  }
  /** The forehead goes the last few centimetres to the ball. */
  nod(A, R, s) {
    const w = smooth(-0.09, 0, A.t - A.c.hit) * (1 - smooth(0.02, 0.14, A.t - A.c.hit)); if (w <= 0) return; const d = A.dir || FACE(s.yaw), r = BALL + HEADR - 0.01; R.point(P.head, 0, HEADY, 0, out);
    const x = clamp(A.cx - d[0] * HEADN[0] * r - out.x, -0.2, 0.2) * w, y = clamp(A.cy - HEADN[1] * r - out.y, -0.2, 0.2) * w, z = clamp(A.cz - d[1] * HEADN[0] * r - out.z, -0.2, 0.2) * w; for (let i = 0; i < 45; i += 3) { R.p[i] += x; R.p[i + 1] += y; R.p[i + 2] += z; }
  }
  /** Both feet: planted ones stay, the others swing to where they will be needed. */
  stand(dt, s, A, R, yaw, air, rd) {
    const { g, feet } = this, rate = this.rate, v = Math.hypot(s.vx, s.vz), fx = Math.sin(yaw), fz = Math.cos(yaw), slow = this.busy || this.idle, kick = A && A.c.plant && !A.free ? (A.c.mirror ? 0 : 1) : -1, rx = s.x + this.ox, rz = s.z + this.oz, fast = smooth(2, 6, this.v); let sink = 0;
    const pace = Math.max(kick < 0 ? rate : v / g.len, 0.6); // the clock of the feet waits during a kick, the plan for the landing goes on
    for (let i = 0; i < 2; i++) {
      const f = feet[i], sg = i ? -1 : 1, th = i ? P.thR : P.thL, q = (this.phase + (i ? 0.5 : 0)) % 1, own = 1 - this.lw[i], t3 = th * 3, plant = i !== kick && kick >= 0 && A.contact && A.t < A.c.hit;
      if (this.fresh) { const h = this.home(i, s, g); f.x = h.x; f.z = h.z; f.yaw = yaw + sg * 0.14; f.on = true; f.tilt = 0; f.y = DIM.ankle; }
      if (own <= 0.001) continue;
      if (air) { // in the air the legs hang from the hips
        R.ik(th, rx + f.rx, Math.max(f.y, R.p[1] - 0.72), rz + f.rz, fx, 0.12, fz, own); R.foot(th + 2, yaw, 0.55, own); f.lx = f.rx; f.lz = f.rz; f.fx = R.p[t3 + 6]; f.fy = R.p[t3 + 7]; f.fz = R.p[t3 + 8]; f.ft = 0.55; f.on = false; f.u = 0.3; continue;
      }
      // Beside the ball for a kick: at once, if he does not stand well already.
      if (plant) { const w = sg * 0.12, px = this.kx + fz * w + fx * 0.2, pz = this.kz - fx * w + fz * 0.2; if (f.on && !f.goal && Math.hypot(px - f.x, pz - f.z) > 0.13) this.lift(f); if (!f.on) { f.goal = true; f.gx = px; f.gz = pz; } }
      else if (f.on) { if (q < g.duty) f.early = false; const due = q >= g.duty && q < 0.96 && !f.early, held = kick >= 0 && A.t < A.c.hit + 0.08 || this.tap.tc < 0.12 && this.tap.i !== i && v < 3; if (due && !held && (!slow || this.busy && this.lost(f, i, s) > 0.035)) this.lift(f); }
      if (f.on && this.tap.i === i && this.tap.tc < 0.1 && v > 0.3) this.lift(f);
      let x, y, z, tilt;
      if (!f.on) {
        const left = q >= g.duty * 0.9 ? 1 - q : 1 - g.duty; let T = f.goal ? Math.max(0.001, (A && A.contact ? A.contact.tc : 0) - 0.02) : (1 - f.u) * (1 - g.duty) / pace;
        f.u = Math.min(1, f.u + (f.goal ? (1 - f.u) * Math.min(1, dt / T) : Math.min(dt / 0.13, q >= g.duty * 0.9 && rate > 0.01 ? (1 - f.u) * Math.min(1, rate * dt / Math.max(left, 0.001)) : Math.max(rate, 0.6) / (1 - g.duty) * dt))); // one that left late lands late
        if (!f.goal) T = (1 - f.u) * (1 - g.duty) / pace;
        let tx, tz, ty = yaw + sg * lerp(0.14, 0.03, fast);
        if (f.goal) { tx = f.gx; tz = f.gz; } else {
          // He lands ahead of the hips by half of what he covers on that foot; braking further ahead, pushing off further back, in a turn on the outside.
          const h = this.home(i, s, g), half = v > 0.05 ? Math.min(g.ahead, g.len * g.duty * 0.5) / v : 0; let lx = s.vx * half - (s.vx - this.svx) * 0.11, lz = s.vz * half - (s.vz - this.svz) * 0.11; const m = Math.hypot(lx, lz); if (m > 0.43) { lx *= 0.43 / m; lz *= 0.43 / m; } const go = Math.min(T, 0.4); 
          // Where he will put it moves smoothly when he changes his mind.
          lx += h.x - rx; lz += h.z - rz; if (f.aimed) { lx = f.wx = damp(f.wx, lx, 24, dt); lz = f.wz = damp(f.wz, lz, 24, dt); } else { f.wx = lx; f.wz = lz; f.aimed = true; }
          tx = rx + s.vx * go + lx; tz = rz + s.vz * go + lz;
          if (Math.abs(this.turn) > 0.5) ty += clamp(this.turn * go, -0.5, 0.5);
        }
        const u = f.u, e = u * u * (3 - 2 * u), hump = Math.sin(Math.PI * Math.pow(u, 0.78)), far = smooth(0.05, 0.4, Math.hypot(tx - f.fx, tz - f.fz)), heel = v > 0.4 && !f.goal ? g.heel : 0;
        x = lerp(f.fx, tx, e); z = lerp(f.fz, tz, e);
        // At speed the foot travels with the hips, not over the ground.
        if (!f.goal) { const k = 0.7 * smooth(1.5, 4, v), go = Math.min(T, 0.4); x = lerp(x, rx + lerp(f.lx, tx - rx - s.vx * go, e), k); z = lerp(z, rz + lerp(f.lz, tz - rz - s.vz * go, e), k); }
        tilt = u < 0.25 ? lerp(f.ft, g.trail, smooth(0, 0.25, u)) : lerp(g.trail, heel, smooth(0.25, 0.92, u)); tilt *= lerp(0.35, 1, far);
        const end = SOLE * Math.cos(heel) + Math.abs(heel) * 0.05; y = lerp(f.fy, end + 0.003, e) + Math.max(f.goal ? 0.07 : 0, g.lift) * hump * lerp(0.4, 1, far);
        f.yaw = f.fyaw + wrapPi(ty - f.fyaw) * e;
        if (u > 0.75) { const dx = x - R.p[t3], dz = z - R.p[t3 + 2]; sink = Math.max(sink, (R.p[t3 + 1] - s.y - y - Math.sqrt(Math.max(0.09, LEG * LEG - dx * dx - dz * dz))) * smooth(0.75, 0.95, u)); }
        if (u >= 1) { f.on = true; f.goal = f.aimed = false; f.x = tx; f.z = tz; f.yaw = ty; f.tilt = heel; }
      }
      if (f.on) {
        // Heel first, flat, then up onto the toes: as far as the plan says, or as far as the leg needs to still reach the ground.
        const u = q / g.duty, roll = slow || q > g.duty + 0.05 ? 0 : smooth(0.62, 1.05, u) * lerp(0.5, 0.7, fast) * this.run; f.tilt = f.tilt < 0 ? Math.min(0, f.tilt + dt * 5) : f.tilt; let a = f.tilt < 0 ? f.tilt : Math.max(roll, f.tilt - dt * 9), n = 0; f.tilt = a;
        const sx = Math.sin(f.yaw), sz = Math.cos(f.yaw);
        const front = (f.x - R.p[t3]) * s.vx + (f.z - R.p[t3 + 2]) * s.vz > 0;
        // How far the ankle is beyond the leg's reach with the heel raised by k. Raising helps up to TIP, on the tip of the toes; after that he has to let go.
        const miss = (k) => { const zp = k < 0 ? HEEL : TOE, on = zp - zp * Math.cos(k) + SOLE * Math.sin(k); y = SOLE * Math.cos(k) + zp * Math.sin(k) + 0.003; x = f.x + sx * on; z = f.z + sz * on; return Math.hypot(x - R.p[t3], s.y + y - R.p[t3 + 1], z - R.p[t3 + 2]) - LEG; };
        if (miss(a) > 0) {
          if (front) { const dx = x - R.p[t3], dz = z - R.p[t3 + 2]; sink = Math.max(sink, R.p[t3 + 1] - s.y - y - Math.sqrt(Math.max(0.09, LEG * LEG - dx * dx - dz * dz))); }
          if (!front || a > 0) { let lo = Math.max(a, 0), hi = Math.max(lo, TIP); if (miss(hi) > 0) { miss(a); this.over = true; } else { for (let n = 0; n < 7; n++) { const m = (lo + hi) / 2; if (miss(m) > 0) lo = m; else hi = m; } a = hi; miss(a); } }
        }
        tilt = a; if (a > f.tilt) f.tilt = a;
        // Too far behind to stay down any longer.
        if (this.over) { this.over = false; f.fx = x; f.fy = y; f.fz = z; f.ft = a; f.fyaw = f.yaw; f.on = false; f.u = 0; f.goal = false; f.lx = x - rx; f.lz = z - rz; }
      }
      f.y = y; f.ax = x; f.az = z; f.at = tilt; f.rx = x - rx; f.rz = z - rz;
      R.ik(th, x, s.y + y, z, fx + fz * sg * 0.12, 0.12, fz - fx * sg * 0.12, own); R.foot(th + 2, f.yaw, tilt, own);
    }
    // A leg that is too short for a long step brings the hips down.
    this.sink = damp(this.sink, clamp(this.sink + sink - (sink ? 0 : 0.02), 0, 0.18), sink ? 40 : 14, dt);
  }
  lift(f) { f.early = f.aimed = false; f.fx = f.ax; f.fz = f.az; f.fy = f.y; f.ft = f.at; f.fyaw = f.yaw; f.on = false; f.u = 0; f.goal = false; f.lx = f.rx; f.lz = f.rz; }
  /** Take a foot over from where the clip has it. */
  keep(f, R, th, yaw) { const i = (th + 2) * 3; f.fx = f.ax = f.x = R.p[i]; f.fy = f.y = Math.max(DIM.ankle, R.p[i + 1] - (this.ground0 || 0)); f.fz = f.az = f.z = R.p[i + 2]; R.point(th + 2, 0, 0, 1, out); const dx = out.x - R.p[i], dy = out.y - R.p[i + 1], dz = out.z - R.p[i + 2]; f.ft = f.at = clamp(-Math.asin(clamp(dy, -1, 1)), -0.4, 1.4); f.yaw = f.fyaw = Math.abs(dy) > 0.95 ? yaw : Math.atan2(dx, dz); f.goal = false; }
  /** Legs that belong to a clip hand their feet back where they are when it is over. */
  settle(R, s, A, air) { for (let i = 0; i < 2; i++) if (this.lw[i] >= 1) { const f = this.feet[i], th = i ? P.thR : P.thL; this.keep(f, R, th, s.yaw); f.rx = f.lx = f.x - s.x - this.ox; f.rz = f.lz = f.z - s.z - this.oz; const low = f.y < 0.1 && !air; f.on = low; f.u = low ? 0 : 0.45; f.tilt = low ? Math.max(0, f.ft) : 0; } }
  /** The kicking boot meets the ball. */
  strike(A, R, s) {
    const c = A.c, i = c.mirror ? 0 : 1; if (!c.foot || !A.contact && !A.target) return; const t = (A.t - c.hit) / A.rate, w = smooth(A.name === 'poke' ? -0.1 : -0.075, -0.004, t) * (1 - smooth(0.004, 0.1, t)); if (w <= 0) return;
    if (!A.contact && t < 0) { const b = A.target(); A.cx = b.x; A.cy = b.y; A.cz = b.z; }
    const d = A.dir || FACE(s.yaw), sg = i ? -1 : 1, th = i ? P.thR : P.thL; this.ankle(A.touch, sg, A.cx, A.cy, A.cz, d[0], d[1]); const over = A.name === 'overhead', high = A.name === 'volley';
    R.ik(th, out.x, over ? out.y : Math.max(DIM.ankle, out.y), out.z, over ? -d[0] : d[0] + (high ? sg * d[1] * 0.8 : 0), over ? 0.6 : 0.3, over ? -d[1] : d[1] - (high ? sg * d[0] * 0.8 : 0), w); this.aim(th + 2, A.touch, sg, d[0], d[1], w);
  }
  /** A touch on the run, a trap or the sole on top of the ball: the foot goes to it and lets go again without breaking stride. */
  dab(dt, s, R) {
    // tc, i, gx, gz: the next touch; w, on, x...: the one going on.
    const T = this.tap, n = s.touch, soon = n && n.tc < (n.soon || 0.11) && !(this.act && this.act.c.legs && !this.act.free); T.tc = 9; T.gx = T.gz = 0; let free = false;
    if (n) {
      T.tc = n.tc; T.i = n.left ? 0 : 1;
      // How far the hips have to come along for the leg to be long enough.
      const sg = n.left ? 1 : -1, a = this.ankle(TOUCH[n.kind || 'poke'], sg, n.x, n.y, n.z, n.dx, n.dz), t = Math.min(n.tc, 0.5), dx = a.x - s.x - s.vx * t - Math.cos(s.yaw) * sg * 0.09, dz = a.z - s.z - s.vz * t + Math.sin(s.yaw) * sg * 0.09, l = Math.hypot(dx, dz), k = clamp(l - 0.45, 0, 0.34) / (l || 1); T.gx = dx * k; T.gz = dz * k;
    }
    if (soon && (T.w < 0.3 || T.on === T.i)) { T.on = T.i; T.free = false; T.x = n.x; T.y = n.y; T.z = n.z; T.dx = n.dx; T.dz = n.dz; T.kind = TOUCH[n.kind || 'poke']; T.w = Math.max(T.w, Math.min(n.tc < 0.01 ? 1 : 1 - n.tc / (n.soon || 0.11), T.w + dt * 60)); } // a touch without warning: there in one picture at full speed, in several in slow motion
    else if (T.w > 0) { free = T.w > 0.3 && !T.free; T.w = Math.max(0, T.w - dt / 0.075); T.free = true; }
    const w = T.w * T.w * (3 - 2 * T.w); if (w <= 0.001) return;
    const i = T.on, sg = i ? -1 : 1, th = i ? P.thR : P.thL, a = this.ankle(T.kind, sg, T.x, T.y, T.z, T.dx, T.dz);
    R.ik(th, a.x, Math.max(DIM.ankle, a.y), a.z, Math.sin(s.yaw), 0.25, Math.cos(s.yaw), w); this.aim(th + 2, T.kind, sg, T.dx, T.dz, w);
    // The step ends with the touch: the foot goes straight down from there. Until then its own step goes on underneath.
    const f = this.feet[i]; if (this.lw[i] > 0.5) return;
    if (free) { this.keep(f, R, th, s.yaw); f.y = DIM.ankle; f.on = f.early = true; f.tilt = f.ft = f.at = 0; } else if (!T.free && f.on) { this.keep(f, R, th, s.yaw); f.lx = f.x - s.x - this.ox; f.lz = f.z - s.z - this.oz; f.on = false; f.u = 0; }
  }
  /** Eyes and neck first, then a little of the chest. The head stays steady over a moving body. */
  watch(dt, s, p, cs) {
    let ly = 0, lp = 0; if (s.look) { const dx = s.look.x - s.x, dz = s.look.z - s.z, a = wrapPi(Math.atan2(dx, dz) - s.yaw); ly = clamp(a, -1.35, 1.35); lp = clamp(-Math.atan2(s.look.y - (s.y + 1.4), Math.max(0.5, Math.hypot(dx, dz))), -0.75, 0.55); if (Math.abs(a) > 2.3) ly *= 0.25; if (s.glance !== undefined) { ly = lerp(ly, s.gaze || 0, s.glance); lp *= 1 - s.glance; } }
    this.lookYaw = this.fresh ? ly : damp(this.lookYaw, ly, 10, dt); this.lookPitch = this.fresh ? lp : damp(this.lookPitch, lp, 10, dt);
    p[C.sy] += this.lookYaw * 0.2; p[C.hy] = clamp(this.lookYaw - p[C.yaw] - p[C.sy], -1.25, 1.25); p[C.hp] = this.lookPitch * 0.8 - (p[C.pitch] + p[C.sp]) * 0.8; p[C.hr] = -(p[C.roll] + p[C.sr]) * 0.75;
  }
  /** The lowest point under a foot. */
  sole(R, k) { let low = 9; for (const z of ENDS) { R.point(SOLES[k], 0, -SOLE, z, out); low = Math.min(low, out.y); } return low; }
  /** Both hands on the ball. */
  hold(dt, R, yaw, fx, fz) {
    if (!this.hands && this.handW < 0.01) return; this.handW = damp(this.handW, this.hands ? 1 : 0, 18, dt); if (this.hands) Object.assign(this.handAt, this.hands); const h = this.handAt, r = h.r || 0.1, cx = Math.cos(yaw), cz = -Math.sin(yaw);
    for (let k = 0; k < 2; k++) { const sg = k ? -1 : 1; R.ik(k ? P.uaR : P.uaL, h.x + cx * sg * r, h.y - 0.02, h.z + cz * sg * r, -fx * 0.5 + cx * sg * 0.5, -0.7, -fz * 0.5 + cz * sg * 0.5, this.handW, -1); }
  }
  /** Nothing goes through the ground. */
  floor(R, y) {
    const p = R.p, f = Math.max(0, y > 0.02 ? 0 : y), plan = this.planned, seat = smooth(0.34, 0.2, p[1] - f); let lo = p[1] - 0.1;
    // A leg that a plan puts in its place (footwork.mjs) does not lift him, wherever the pose has it. Nor do the legs of somebody who sits or lies there.
    for (let k = 0; k < 2; k++) { const low = Math.min(p[(k ? P.shR : P.shL) * 3 + 1] - 0.048, this.sole(R, k)); lo = Math.min(lo, low < f ? lerp(low, f, Math.max(plan[k], seat)) : low); }
    R.point(P.head, 0, HEADY, 0, out); lo = Math.min(lo, out.y - HEADR); for (const h of BACK) { R.point(P.chest, 0, h, 0, out); lo = Math.min(lo, out.y - 0.115); } if (lo < f) for (let i = 1; i < 45; i += 3) p[i] += f - lo;
    // They bend: the knee goes up, and the foot rests on the ground.
    for (let k = 0; k < 2; k++) {
      const w = seat > 0 ? 1 - plan[k] : 0, th = k ? P.thR : P.thL, a = (th + 2) * 3, up = w > 0 ? f - this.sole(R, k) : 0; plan[k] = 0;
      if (up > 0.001) { R.point(th, 0, 0, 1, out); R.ik(th, p[a], p[a + 1] + up, p[a + 2], out.x - p[th * 3], out.y - p[th * 3 + 1], out.z - p[th * 3 + 2], w); }
    }
    // An arm does not lift him: it bends.
    for (let k = 0; k < 2; k++) { const u = k ? P.uaR : P.uaL, h = (u + 2) * 3, e = (u + 1) * 3 + 1; if (p[h + 1] < f + 0.045 || p[e] < f + 0.045) { R.point(P.chest, k ? -1 : 1, 0.6, -0.6, out); R.ik(u, p[h], Math.max(p[h + 1], f + 0.045), p[h + 2], out.x - p[3], Math.max(0.5, out.y - p[4]), out.z - p[5], 1, -1); } }
  }
}
const SOLES = [P.ftL, P.ftR], ENDS = [HEEL, TOE], BACK = [0.06, 0.22], face = [0, 1], FACE = (yaw) => { face[0] = Math.sin(yaw); face[1] = Math.cos(yaw); return face; };
