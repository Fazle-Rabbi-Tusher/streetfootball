// The Chuti look. Everything in this folder except stage.mjs, pitch.mjs and this file is the picture of ছুটি (Chuti), the
// other street football game of the same author. There its files are plain scripts that share one object on the page. Here
// they are modules that share this one.
//
// Chuti draws whatever its own match tells it. Of that match only the few things the picture asks for are left, below:
// pitch.mjs fills them in from ours before every frame. Mind the axes: here x runs along the pitch, y AWAY from the camera
// and z up (so x, y, z of Chuti is x, -z, y of ours); its meshes stand in the same space as ours.
export const GG = {
  match: { state: 'idle', t: 0, teams: [], players: [], cheer: 0, excite: 0, net: [0, 0], goalTeam: null, me: { on: false, x: 0, y: 0, has: false } },
  ball: { x: 0, y: 0, z: 0.137, vx: 0, vy: 0, vz: 0, speed: 0, owner: null, inNet: 0, held: false, fire: 0, mud: 0, land: { x: 0, y: 0, t: 0, ok: false }, rot: [1, 0, 0, 0, 1, 0, 0, 0, 1] },
  render: { t: 0, f: 0 },
  cam: { mode: 'play', lx: 0, lz: 0, focus: 12 }
};
