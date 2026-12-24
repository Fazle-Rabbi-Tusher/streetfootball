// Chuti: who the kids are. Team colours, and the look of every player and onlooker: face, skin, hair,
// clothes, shoes, number and name. body.mjs turns one of these into a 3D kid.
import { GG } from './gg.mjs';
(function () {
  const C = GG.chars = {};
  // Shobuj play in green, Lal in red and white stripes; their keepers in yellow and in purple.
  const KITS = [
    { kit: 'shobuj', shirt: '#0c8a4c', trim: '#fff1d2', shorts: '#fffaf0', side: '#0c8a4c', sock: '#fff1d2', num: '#fff1d2', neck: 'school', badge: true },
    { kit: 'lal', shirt: '#ea2723', trim: '#fff4de', shorts: '#2b3568', side: '#fff4de', sock: '#ea2723', num: '#ffffff', neck: 'polo', band: true, jersey: true },
    { kit: 'keeper', shirt: '#ffa800', trim: '#17407a', shorts: '#17407a', side: '#ffa800', sock: '#ffa800', num: '#17407a', neck: 'crew', jersey: true, glove: '#e2462f' },
    { kit: 'keeper', shirt: '#8246cc', trim: '#ffd23e', shorts: '#2e2350', side: '#ffd23e', sock: '#8246cc', num: '#ffd23e', neck: 'crew', jersey: true, glove: '#17a390' }
  ];
  const SKINS = ['#d69b6b', '#bd7e50', '#a3683f', '#e0ad7e', '#8f5a3a', '#c98b5a'];
  // Hair: 0 messy mop, 1 side part, 2 cropped, 3 two braids, 4 curls, 5 bob, 6 scarf, 7 spikes over a headband, 8 ponytail, 9 cap,
  // 11 centre part, 12 quiff, 13 undercut, 14 long fringe, 15 short spikes, 16 bowl cut, 17 long curls, 18 shaved,
  // 19 slicked back, 21 brush cut
  //
  // The eight on the pitch: three in green, three in red, the keeper of the green and of the red.
  // f  face: [width, length, jaw, cheeks, chin, squareness]      e  eyes: [half width, half height, outer corner (below zero: up), droop of the lid, brown (0 dark .. 3 amber), apart]
  // b  brows: [thickness, arch, slant, length]                    n  nose: [height, width, length]    m  mouth at rest (see body.mjs)    ear size
  // fat  build: -1 lean .. 1 round
  // x  marks: gap, plaster, mole, dimple, freckle, tache, slit, tabiz, cord, band, watch
  const KIDS = [
    { h: 0, hc: '#3d2219', s: '#c98b5a', f: [0.97, 1.02, -0.05, 0.05, 0.1, 0], e: [25, 22.5, -3, 0, 2, 1], b: [10, 0.7, 1, 1], n: [1.0, 0.95, 1.0], m: 2, ear: 1.1, x: ['plaster', 'cord'], shoe: ['kedz', '#e8412c', 'short'], fat: -0.2 },
    { h: 16, specs: 1, hc: '#211619', s: '#e0ad7e', f: [1.04, 0.97, 0.02, 0.6, -0.1, 0], e: [24.5, 24, 1, 0, 1, 1], b: [8, 0.5, -1, 0.9], n: [0.75, 0.95, 0.82], m: 0, ear: 1.05, x: ['dimple'], shoe: ['kedz', '#2f7fe0', 'long'], fat: 0.3 },
    { h: 4, hc: '#211619', s: '#8f5a3a', f: [1.03, 0.98, 0.04, 0.5, 0, 0.05], e: [24.5, 21.5, 0, 0.15, 1, 1.02], b: [10.5, 0.7, -1, 0.95], n: [0.9, 1.2, 0.9], m: 1, ear: 1, x: ['gap', 'tabiz'], shoe: ['bare'] },
    { h: 15, gam: 1, hc: '#2b1a18', s: '#e0ad7e', f: [0.98, 1.00, 0.04, 0.2, 0.15, 0.05], e: [24, 20.5, -5, 0, 2, 1], b: [11.5, 0.2, 5, 1], n: [0.95, 1.0, 0.95], m: 4, ear: 1.1, x: ['nose plaster', 'band'], shoe: ['kedz', '#4a332c', 'long'] },
    { h: 21, hc: '#2b1a18', s: '#ae7045', f: [1.06, 1.00, 0.20, 0.25, 0.1, 0.5], e: [21.5, 19.5, 0, 0, 0, 1.06], b: [13.5, 0.1, 2, 1], n: [1.0, 1.3, 0.95], m: 0, ear: 1.4, x: ['slit'], shoe: ['kedz', '#ffb914', 'short'], fat: 0.6 },
    { h: 17, hc: '#54301c', s: '#a16541', f: [0.94, 1.06, -0.10, 0, 0.2, 0], e: [25.5, 21, -3, 0.2, 3, 1], b: [9, 0.8, 0, 1], n: [1.1, 0.85, 1.05], m: 2, ear: 1, x: ['freckle', 'watch'], shoe: ['sandal', '#5a3a26', '#ffc21c'], fat: -0.5 },
    { h: 9, back: 1, hc: '#2b1a18', s: '#bd7e50', f: [1.07, 0.98, 0.10, 0.95, 0.0, 0.10], e: [23, 21, 1, 0.1, 1, 1], b: [12.5, 0.2, -1, 1], n: [0.9, 1.25, 0.9], m: 1, ear: 1.05, x: ['gap', 'dimple'], shoe: ['kedz', '#e8412c', 'long'], fat: 0.9 },
    { h: 7, tall: 1, hc: '#211619', s: '#d69b6b', f: [0.95, 1.08, 0.04, 0, 0.2, 0.1], e: [23.5, 19.5, -2, 0.1, 0, 1], b: [11, 0.3, 1, 1.05], n: [1.15, 1.0, 1.1], m: 3, ear: 1.05, x: ['mole'], shoe: ['kedz', '#17a390', 'long'], fat: -0.4 }
  ];
  const NUM = [2, 6, 10, 2, 6, 10, 1, 1];

  // Everything body.mjs has to know about one of the eight.
  C.makeLook = function (i) {
    const w = KIDS[i], gk = i > 5, k = KITS[gk ? i - 4 : i < 3 ? 0 : 1], x = w.x, has = n => x.indexOf(n) >= 0, sh = w.shoe;
    return {
      kit: k.kit, seed: ((i * 37 + 11) % 97) / 97 + 0.003, skin: w.s, hair: w.h, fat: w.fat || 0, hairCol: w.hc, capCol: k.trim, capBack: !!w.back, gamcha: !!w.gam, tall: !!w.tall, specs: !!w.specs,
      face: { w: w.f[0], len: w.f[1], jaw: w.f[2], cheek: w.f[3], chin: w.f[4], box: w.f[5], nose: w.n, ear: w.ear }, eyes: { w: w.e[0], h: w.e[1], tilt: w.e[2], droop: w.e[3], iris: w.e[4], apart: w.e[5] }, brow: w.b, mouth: w.m,
      gap: has('gap'), dimple: has('dimple'), freckle: has('freckle'), slit: has('slit'), tabiz: has('tabiz'), cord: has('cord'), wrist: has('band') ? 'band' : has('watch') ? 'watch' : '',
      plaster: has('plaster') ? 1 : has('nose plaster') ? 2 : 0, mole: has('mole') ? 1 : 0, tache: has('tache') ? 1 : 0,
      shirt: k.shirt, trim: k.trim, shorts: k.shorts, sideCol: k.side, numCol: k.num, neck: k.neck, band: !!k.band, badge: !!k.badge, jersey: !!k.jersey, collar: k.trim, stripe: true,
      pants: 'short', longSleeve: gk, gloves: gk, gloveCol: k.glove, cuff: true,
      shoe: sh[0], shoeCol: sh[1], strapCol: sh[0] === 'sandal' ? sh[2] : '#2f7fe0', sock: sh[2] === 'long' ? 'long' : 'short', sockCol: k.sock,
      num: NUM[i], size: 1, adult: false
    };
  };
  // Onlookers: tea-stall regulars, little brothers, the girls from the roof.
  C.makeSpectator = function (i, adult) {
    const h = GG.U.hash, shirts = ['#3f9be0', '#f0607a', '#5fc48a', '#ff9d1e', '#fff3da', '#d8357f', '#58b8ea', '#e2432c', '#ffcf3a', '#5a70d8', '#9a56c8', '#1fa08c'], low = ['#34489a', '#8a5230', '#2a8a80', '#3a3a5c', '#a06a3a', '#a83c5c'], hair = adult ? [1, 2, 0, 6, 1, 2][i % 6] : [0, 3, 1, 5, 4, 2, 6][i % 7];
    return {
      kit: 'crowd', seed: h(i * 1.7) * 0.9 + 0.05, skin: SKINS[(i * 5 + 1) % 6], hair, hairCol: adult && i % 5 === 0 ? '#8f8a92' : '#2b1a18', shirt: shirts[(i * 7) % 12], trim: '#f2ecdf', shorts: low[(i * 5) % 6], band: false, badge: false, jersey: i % 2 === 0, collar: shirts[(i * 7) % 12], stripe: false, cuff: false,
      pants: adult || hair === 6 ? 'long' : 'capri', longSleeve: hair === 6 || (adult && i % 3 === 0), gloves: false, shoe: 'sandal', shoeCol: '#5a3a26', strapCol: '#2f7fe0', ribbon: '#f0322c', fabric: shirts[(i * 5 + 3) % 12], clip: '#ffc21a', num: null, size: adult ? 1.13 : 0.92, adult: !!adult, tache: adult && hair !== 6 && i % 2 === 0
    };
  };
})();
