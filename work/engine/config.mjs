// Settings of the engine that came from Woodwork. The pitch, the goals and the ball are those of our own match (physics.mjs).
// The bones are those of a boy of 1.56 m; SIZE is how much larger he stands on our pitch: 1.75 m, the height match.mjs was made for (see actor.mjs).
export const SIZE = 1.12;
export const FIELD = { hx: 18.2, hz: 9.38, boardH: 0.62, nearH: 0.2, boardT: 0.08, circle: 2.8, boxD: 4.6 };
/** Stands, props and practice set-ups were first measured on a 25.2 x 15.6 m pitch. This is how much further out the lines are now. */
export const OUT = { x: FIELD.hx - 12.6, z: FIELD.hz - 7.8 };
export const GOAL = { hw: 1.9, h: 1.9, depth: 1.32, topDepth: 0.85, post: 0.066 };

/** The ball, and how fast things fall. */
export const BALL = { r: 0.137 };
export const PHY = { g: 9.81 };
