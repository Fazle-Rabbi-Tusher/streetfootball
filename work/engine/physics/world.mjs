// What the ball meets at the edge of the pitch: the ruler boards, and two goals whose nets are cloth and whose posts shake.
// The flight of the ball itself is worked out by the match (physics.mjs); here it only pushes the cloth about.
import { FIELD, GOAL } from '../config.mjs';
import { Net } from './net.mjs';

/** The ruler boards: two long sides, and two short ones beside each goal. The corners are square, like the pitch itself in the rules. */
function makeBoards() {
  const { hx, hz, boardH, nearH, boardT: ht } = FIELD, gz = GOAL.hw + 0.12, L = [];
  const seg = (ax, az, bx, bz, h = boardH) => { const dx = bx - ax, dz = bz - az, l = Math.hypot(dx, dz), ux = dx / l, uz = dz / l, nx = -uz, nz = ux, mx = (ax + bx) / 2, mz = (az + bz) / 2, o = nx * mx + nz * mz > 0 ? 1 : -1; L.push({ cx: mx + nx * ht * o, cz: mz + nz * ht * o, ux, uz, hl: l / 2, ht, h, nx: -nx * o, nz: -nz * o }); };
  for (const s of [-1, 1]) {
    // The one on the side of the camera is lower, so that it never hides the ball.
    seg(-hx, s * hz, hx, s * hz, s > 0 ? nearH : boardH);
    for (const g of [-1, 1]) seg(g * hx, s * hz, g * hx, s * gz);
  }
  return L;
}
export const BOARDS = makeBoards();

/** One goal. follow() lets the ball of the match, {x,y,z}, push the net; knock() makes the frame shake. */
export class Goal {
  constructor(side, x = FIELD.hx * side) { this.side = side; this.net = new Net(x, side); this.shake = 0; this.was = { x: 0, y: 0, z: 0 }; this.ball = { pos: { x: 0, y: 0, z: 0 }, vel: { x: 0, y: 0, z: 0 }, w: { x: 0, y: 0, z: 0 }, r: 0.137, m: 2 }; }
  /** About 240 steps a second. The ball is moved along its own way and is never pushed back by the cloth. */
  follow(b, dt) {
    const w = this.was, q = this.ball, dx = b.x - w.x, dy = b.y - w.y, dz = b.z - w.z, far = dx * dx + dy * dy + dz * dz > 9;
    // In slow motion the time is saved up: in steps that are too small the lightest push would fling the cords about.
    this.time = Math.min(0.05, (this.time || 0) + Math.max(0, dt)); if (!far && this.time < 1 / 480) return; dt = this.time; this.time = 0; w.x = b.x; w.y = b.y; w.z = b.z;
    if (far) { this.net.reset(); return; }      // put back for the kick-off, or the picture has jumped to another moment
    this.shake *= Math.exp(-7 * dt);
    const n = Math.min(12, Math.max(1, Math.ceil(dt * 240 - 1e-3))), h = Math.min(dt, 0.05) / n;
    for (let i = 1; i <= n; i++) { const k = i / n - 1; q.pos.x = b.x + dx * k; q.pos.y = b.y + dy * k; q.pos.z = b.z + dz * k; q.vel.x = q.vel.y = q.vel.z = 0; this.net.step(h, q); }
  }
  /** v = how hard the woodwork was struck, in m/s. The cloth hangs from the frame, so it trembles too. */
  knock(v) { this.shake = Math.min(1, this.shake + v / 16); const N = this.net; for (let i = 0; i < N.n; i++) if (!N.pin[i]) N.v[i * 3] += (((i * 7919) % 13) / 6 - 1) * this.shake * 1.6; N.awake = Math.max(N.awake, 1.2); }
  reset() { this.shake = 0; this.net.reset(); }
}
export class World { constructor() { this.goals = [new Goal(-1), new Goal(1)]; } }
