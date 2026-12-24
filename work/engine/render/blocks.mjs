// Painted alphabet blocks. The train carries the score on them: the number large, and small in the corner the same in the other script.
import * as THREE from 'three';
import { Geo, KIND } from './geo.mjs';
import { patch } from './materials.mjs';
import { canvas, rounded, tex } from './textures.mjs';
import { rng } from '../core/math.mjs';

const COLS = 6, ROWS = 6, CELL = 160, MOST = 16, BN = '০১২৩৪৫৬৭৮৯', INKS = ['#0b7a4a', '#cf2a2a'], DASH = 2 * MOST;
let face = null; const shapes = new Map();
function atlas() {
  if (face) return face; const [c, g] = canvas(COLS * CELL, ROWS * CELL), r = rng(31), S = CELL, bangla = document.documentElement.lang === 'bn';
  for (let i = 0; i <= DASH; i++) {
    const n = i % MOST, ink = i === DASH ? '#2e2230' : INKS[Math.floor(i / MOST)], own = [...String(n)].map((d) => BN[d]).join(''); g.save(); g.translate((i % COLS) * S, Math.floor(i / COLS) * S); g.beginPath(); g.rect(0, 0, S, S); g.clip(); g.fillStyle = '#e4b87c'; g.fillRect(0, 0, S, S); for (let k = 0; k < 26; k++) { g.strokeStyle = `rgba(150,96,46,${0.08 + r() * 0.16})`; g.lineWidth = 1 + r() * 3; const yy = r() * S; g.beginPath(); g.moveTo(0, yy); g.bezierCurveTo(S * 0.3, yy + r() * 10 - 5, S * 0.7, yy + r() * 10 - 5, S, yy + r() * 8 - 4); g.stroke(); }
    const rr = (m, q, col) => { g.fillStyle = col; g.beginPath(); rounded(g, m, m, S - 2 * m, S - 2 * m, q); g.fill(); }; rr(9, 18, ink); rr(21, 11, '#f8eacb'); g.fillStyle = ink; g.textAlign = 'center'; g.textBaseline = 'alphabetic';
    const put = (ch, font, x, y, h) => { g.font = font; const m = g.measureText(ch), k = Math.min(h / (m.actualBoundingBoxAscent + m.actualBoundingBoxDescent), (h * 1.08) / m.width); g.save(); g.translate(x, y); g.scale(k, k); g.fillText(ch, 0, (m.actualBoundingBoxAscent - m.actualBoundingBoxDescent) / 2); g.restore(); };
    const latin = '100px Anton', hind = '700 100px Hind'; if (i === DASH) g.fillRect(S * 0.3, S * 0.44, S * 0.4, S * 0.12); else { put(bangla ? own : String(n), bangla ? hind : latin, S * 0.5, S * 0.5, S * 0.56); put(bangla ? String(n) : own, bangla ? latin : hind, S * 0.79, S * 0.785, S * 0.13); }
    for (let k = 0; k < 16; k++) { g.fillStyle = r() < 0.5 ? 'rgba(248,234,203,.55)' : 'rgba(214,166,104,.7)'; g.beginPath(); g.ellipse(r() * S, r() * S, 1 + r() * 4, 0.8 + r() * 2, r() * 3, 0, 7); g.fill(); } g.restore();
  }
  return (face = patch(new THREE.MeshStandardMaterial({ map: tex(c), roughness: 0.5 }), {}, 'plain'));
}
/** A cube of half-size s with a number of team 0 or 1 on every side, or a dash between the two. */
export function scoreBlock(team, n, s = 0.46) {
  const i = team === null ? DASH : team * MOST + Math.min(n, MOST - 1), u = (i % COLS) / COLS, v = 1 - (Math.floor(i / COLS) + 1) / ROWS; let g = shapes.get(i);
  if (!g) { const b = new Geo(); b.box(2 * s, 2 * s, 2 * s, { bevel: s * 0.12, kind: KIND.wood, buv: 0.018 }); g = b.finish(false); g.deleteAttribute('color'); const a = g.attributes.uv; for (let k = 0; k < a.count; k++) a.setXY(k, u + (a.getX(k) * 0.97 + 0.015) / COLS, v + (a.getY(k) * 0.97 + 0.015) / ROWS); shapes.set(i, g); }
  const m = new THREE.Mesh(g, atlas()); m.castShadow = m.receiveShadow = true; return m;
}
/** The table is cleared away with everything on it: draw them anew next time. */
export const forget = () => { face = null; shapes.clear(); };
