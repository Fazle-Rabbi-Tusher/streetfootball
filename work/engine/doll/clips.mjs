// Hand-keyed moves for a right-footed player (mirrored for the left). Times in seconds, `hit` = the moment of contact.
//   foot   the kicking foot is brought to the ball at `hit`     plant   the other leg is not the clip's: it stands on the ground
//   air    a jump that is highest at `hit` (with a contact)     lie     he goes to ground: the hips stay where he fell until he is up
//   hold   stays in the last pose until something else starts   A clip without leg channels leaves the legs to the gait.
import { C, NC, mirrorPose } from './skeleton.mjs';

const K = (t, o) => [t, o];
const DEF = {
  // The four kicks from the ground. The other leg stays with the gait: it is planted beside the ball (see Animator.stand).
  pass: { foot: 1, dur: 0.44, hit: 0.13, plant: 1, keys: [
    K(0, { yaw: -0.1, lRf: -0.3, lRo: 0.05, kR: 0.7, lRt: 0.5, fR: 0.1, sy: -0.16, aLo: 0.5, aLf: 0.35, aRo: 0.4, aRf: -0.35, eL: 0.6, eR: 0.8, sp: 0.12, pitch: 0.03, roll: 0 }), K(0.06, { yaw: -0.2, lRf: -0.58, lRo: 0.12, kR: 1.0, lRt: 0.95, fR: -0.1, sy: -0.22, aLf: 0.55, aRf: -0.5 }),
    K(0.13, { yaw: 0.02, lRf: 0.26, lRo: 0.08, kR: 0.3, lRt: 1.2, fR: -0.12, sy: 0.08, aLo: 0.75, aLf: -0.05, aRo: 0.5, aRf: 0.2, sp: 0.2, pitch: 0.02, roll: 0.07 }), K(0.22, { yaw: 0.2, lRf: 0.82, lRo: 0.02, kR: 0.16, lRt: 1.0, sy: 0.14, aLf: -0.45, aRf: 0.55, sp: 0.16, pitch: -0.04, roll: 0.05 }),
    K(0.44, { yaw: 0.04, lRf: 0.35, lRo: 0, kR: 0.5, lRt: 0.2, fR: 0.1, sy: 0, aLo: 0.35, aRo: 0.35, aLf: 0, aRf: 0.1, sp: 0.1, pitch: 0.02, roll: 0 })] },
  drive: { foot: 1, dur: 0.66, hit: 0.2, plant: 1, keys: [
    K(0, { yaw: -0.2, lRf: -0.35, kR: 0.9, fR: 0.5, sp: 0.08, sy: -0.2, pitch: 0.04, roll: 0.02, aLf: 0.4, aLo: 0.9, eL: 0.4, aRf: -0.4, aRo: 0.45, eR: 0.6 }), K(0.11, { yaw: -0.5, lRf: -1.0, lRo: 0.14, kR: 1.85, fR: 0.75, pitch: -0.02, roll: 0.16, sp: 0.1, sy: -0.42, aLf: 0.9, aLo: 1.4, eL: 0.25, aRf: -1.0, aRo: 0.6, eR: 0.4 }),
    K(0.16, { yaw: -0.2, lRf: -0.25, lRo: 0.1, kR: 1.6, pitch: -0.04, sp: 0.24, sy: -0.2, aLf: 0.6, aRf: -0.4 }), K(0.2, { yaw: 0.05, lRf: 0.3, lRo: 0.05, kR: 0.36, fR: 0.85, pitch: -0.08, roll: 0.2, sp: 0.34, sy: 0.1, aLf: 0.15, aLo: 1.3, aRf: 0.35, aRo: 0.7 }),
    K(0.3, { yaw: 0.5, lRf: 1.62, lRo: -0.08, kR: 0.08, fR: 0.5, pitch: -0.24, roll: 0.12, sp: 0.44, sy: 0.16, aLf: -0.75, aLo: 1.05, aRf: 1.15, aRo: 0.55 }), K(0.42, { yaw: 0.46, lRf: 1.25, kR: 0.7, fR: 0.25, pitch: -0.1, roll: 0.04, sp: 0.3, sy: 0.05, aLf: -0.55, aLo: 0.8, aRf: 0.75 }),
    K(0.66, { yaw: 0.05, lRf: 0.4, lRo: 0, kR: 0.65, fR: 0.1, pitch: 0.03, roll: 0, sp: 0.12, sy: 0, aLf: 0, aRf: 0.1, aLo: 0.35, aRo: 0.35, eL: 0.5, eR: 0.6 })] },
  // leaning back, the toes go under the ball and lift it: arms wide, chest open, the leg stays long
  chip: { foot: 1, dur: 0.6, hit: 0.17, plant: 1, keys: [
    K(0, { yaw: -0.12, lRf: -0.4, kR: 0.9, fR: 0.2, sp: 0.14, pitch: 0.02, aLo: 0.8, aRo: 0.6, aLf: 0.4, aRf: -0.4, eL: 0.4, eR: 0.5, hp: 0.1 }), K(0.09, { yaw: -0.24, lRf: -0.72, kR: 1.35, fR: 0.2, pitch: -0.05, sp: 0.12, aLo: 1.2, aRo: 0.9, aLf: 0.55, aRf: -0.6 }), K(0.17, { yaw: 0, lRf: 0.4, kR: 0.3, fR: 0, pitch: -0.2, sp: 0.1, aLo: 1.35, aRo: 1.1, aLf: 0.3, aRf: 0.2 }),
    K(0.3, { yaw: 0.16, lRf: 1.4, kR: 0.3, fR: -0.35, pitch: -0.36, sp: -0.04, hp: -0.28, aLo: 1.55, aRo: 1.4, aLf: 0.1, aRf: 0.5, eL: 0.15, eR: 0.2 }), K(0.42, { lRf: 1.1, kR: 0.7, pitch: -0.2, sp: 0.02, hp: -0.3, aLo: 1.2, aRo: 1.1 }), K(0.6, { yaw: 0, lRf: 0.3, kR: 0.5, fR: 0, pitch: 0.02, sp: 0.1, hp: 0, aLo: 0.35, aRo: 0.35, aLf: 0, aRf: 0.1, eL: 0.4, eR: 0.5 })] },
  // hardly any swing: the toes hook under the ball and the knee comes up with it
  flick: { foot: 1, dur: 0.46, hit: 0.09, plant: 1, keys: [
    K(0, { lRf: 0.05, kR: 0.5, fR: 0.1, sp: 0.2, hp: 0.25, aLo: 0.6, aRo: 0.6, aLf: 0.2, aRf: 0, eL: 0.9, eR: 0.9, pitch: 0.05 }), K(0.09, { lRf: 0.4, kR: 0.4, fR: 0.1, sp: 0.24, hp: 0.3, aLo: 0.9, aRo: 0.85 }), K(0.2, { lRf: 1.25, kR: 1.15, fR: -0.45, pitch: -0.1, sp: 0.08, hp: -0.1, aLo: 1.2, aRo: 1.15, aLf: 0.15, aRf: 0.2, eL: 0.6, eR: 0.6 }), K(0.3, { lRf: 1.0, kR: 1.2, fR: -0.3, hp: -0.25 }), K(0.46, { lRf: 0.25, kR: 0.5, fR: 0, pitch: 0.02, sp: 0.1, hp: -0.1, aLo: 0.4, aRo: 0.4, aLf: 0, aRf: 0, eL: 0.5, eR: 0.5 })] },
  // leaning away from the ball, the leg comes round level with the hip
  volley: { foot: 1, dur: 0.72, hit: 0.24, plant: 1, keys: [
    K(0, { roll: 0.05, yaw: -0.2, pitch: 0, lRf: -0.2, lRo: 0.2, lRt: 0, kR: 0.8, fR: 0.3, sy: -0.1, aLo: 0.7, aLf: 0.2, aRo: 0.6, aRf: -0.2, eL: 0.5, eR: 0.6 }), K(0.14, { roll: 0.36, yaw: -0.6, pitch: -0.02, lRf: 0.05, lRo: 0.8, lRt: 0.1, kR: 1.85, fR: 0.6, sy: -0.35, aLo: 1.35, aLf: 0.5, aRo: 1.0, aRf: -0.6, eL: 0.25, eR: 0.35 }),
    K(0.24, { roll: 0.62, yaw: 0.05, pitch: -0.12, lRf: 0.85, lRo: 0.72, lRt: 0, kR: 0.18, fR: 0.7, sy: 0.2, aLo: 1.5, aLf: -0.1, aRo: 1.2, aRf: 0.2, sr: -0.12, hr: -0.35 }), K(0.35, { roll: 0.5, yaw: 0.85, pitch: -0.12, lRf: 1.3, lRo: 0.3, kR: 0.4, sy: 0.35, aLf: -0.7, aLo: 1.2, aRf: 0.8, aRo: 0.9, sr: -0.05, hr: -0.2 }),
    K(0.5, { roll: 0.15, yaw: 0.6, pitch: 0.02, lRf: 0.8, lRo: 0.1, kR: 0.8, fR: 0.2, sy: 0.1, aLf: -0.3, aRf: 0.5 }), K(0.72, { roll: 0, yaw: 0.1, pitch: 0.03, lRf: 0.25, lRo: 0.03, kR: 0.5, fR: 0, sy: 0, sr: 0, hr: 0, aLo: 0.4, aRo: 0.4, aLf: 0, aRf: 0, eL: 0.5, eR: 0.5 })] },
  // down, up with the back like a bow, and the forehead through the ball at the top of the jump
  header: { dur: 0.78, hit: 0.3, air: 1, keys: [
    K(0, { py: -0.03, sp: 0.12, pitch: 0.06, aLf: 0.1, aRf: 0.1, aLo: 0.4, aRo: 0.4, eL: 0.7, eR: 0.7 }), K(0.12, { py: -0.17, sp: 0.3, pitch: 0.16, aLf: -0.8, aRf: -0.8, aLo: 0.45, aRo: 0.45, eL: 0.5, eR: 0.5, lLf: 0.35, lRf: 0.35, kL: 0.7, kR: 0.7, fL: 0.3, fR: 0.3 }), K(0.215, { py: 0, sp: -0.4, pitch: -0.04, aLf: 0.95, aRf: 0.95, aLo: 0.8, aRo: 0.8, eL: 1.0, eR: 1.0, lLf: -0.3, lRf: -0.2, kL: 0.95, kR: 0.7, fL: 0.7, fR: 0.7 }),
    K(0.3, { py: 0, sp: 0.42, pitch: 0.14, aLf: -0.55, aRf: -0.55, aLo: 0.75, aRo: 0.75, eL: 1.1, eR: 1.1, lLf: 0.2, lRf: 0.32, kL: 0.5, kR: 0.5, fL: 0.6, fR: 0.6 }), K(0.4, { py: -0.04, sp: 0.55, pitch: 0.16, lLf: 0.24, lRf: 0.3, kL: 0.45, kR: 0.5, fL: 0.4, fR: 0.4, aLf: -0.2, aRf: -0.2 }), K(0.5, { py: -0.13, sp: 0.36, pitch: 0.12, lLf: 0.4, lRf: 0.4, kL: 0.8, kR: 0.8, aLf: 0.3, aRf: 0.3, aLo: 0.6, aRo: 0.6 }),
    K(0.78, { py: -0.02, sp: 0.1, pitch: 0.03, aLf: 0, aRf: 0, aLo: 0.3, aRo: 0.3, eL: 0.4, eR: 0.4, lLf: 0.1, lRf: 0.1, kL: 0.25, kR: 0.25, fL: 0, fR: 0 })] },
  // back to goal: the free knee goes up first, he lies back in the air, the other leg whips over him; arms break the fall; up again
  overhead: { foot: 1, dur: 1.64, hit: 0.44, air: 1, lie: 1, keys: [
    K(0, { py: -0.02, sp: 0.08, pitch: 0, roll: 0, yaw: 0, lLf: 0.2, lRf: 0.1, kL: 0.4, kR: 0.4, aLf: 0, aRf: 0, aLo: 0.4, aRo: 0.4, eL: 0.5, eR: 0.5, hp: -0.3 }), K(0.14, { py: -0.17, sp: 0.25, pitch: -0.06, lLf: 0.5, kL: 0.9, lRf: 0.4, kR: 0.8, aLf: -0.9, aRf: -0.9, hp: -0.5, fL: 0.1, fR: 0.1 }), K(0.25, { py: 0, sp: -0.06, pitch: -0.5, lLf: 1.5, kL: 1.1, lRf: -0.35, kR: 0.35, fR: 0.7, fL: 0.4, aLf: 1.1, aRf: 1.1, aLo: 0.9, aRo: 0.9, hp: -0.4 }),
    K(0.35, { py: -0.02, pitch: -1.12, lLf: 1.75, kL: 0.7, lRf: 0.1, kR: 1.55, aLf: 0.5, aRf: 0.5, aLo: 1.4, aRo: 1.4, sp: 0.12, hp: 0 }), K(0.44, { py: -0.1, pitch: -1.6, lLf: 0.75, kL: 1.2, lRf: 0.88, kR: 0.12, fR: 0.7, aLf: -0.1, aRf: -0.1, aLo: 1.5, aRo: 1.5, eL: 0.3, eR: 0.3, sp: 0.26, hp: 0.4 }), K(0.56, { py: -0.4, pitch: -1.78, lLf: 0.45, kL: 1.4, lRf: 1.85, kR: 0.35, sp: 0.36, hp: 0.55, aLf: -0.5, aRf: -0.5, aLo: 1.2, aRo: 1.2, fL: 0.4 }),
    K(0.8, { py: -0.565, pitch: -1.5, lLf: 0.75, kL: 1.3, lRf: 1.3, kR: 0.7, fR: 0.3, sp: 0.2, hp: 0.5, aLf: -0.35, aRf: -0.35, aLo: 1.05, aRo: 1.05, eL: 0.15, eR: 0.15 }), K(1.0, { py: -0.57, pitch: -1.4, roll: 0, lLf: 1.0, kL: 1.6, lRf: 1.0, kR: 1.1, fL: 0, fR: 0.1, sp: 0.3, hp: 0.4, aLf: -0.5, aRf: -0.4 }), K(1.22, { py: -0.5, pitch: -0.55, roll: 0.12, lLf: 1.35, kL: 1.75, lRf: 1.15, kR: 1.6, sp: 0.5, hp: 0.15, aLf: -1.0, aLo: 0.5, aRf: 0.5, aRo: 0.4, eR: 0.8 }),
    K(1.42, { py: -0.33, pitch: 0.28, roll: 0.05, lLf: 1.5, kL: 1.95, lRf: 0.7, kR: 1.95, fR: 0.5, sp: 0.5, hp: 0, aLf: 0.4, aLo: 0.5, aRf: 0.6, aRo: 0.5, eL: 0.6 }), K(1.64, { py: -0.04, pitch: 0.08, roll: 0, lLf: 0.25, kL: 0.45, lRf: 0.05, kR: 0.35, fR: 0.1, sp: 0.16, aLf: 0, aRf: 0, aLo: 0.35, aRo: 0.35, eL: 0.5, eR: 0.5 })] },
  // to ground on the hip, the leading leg long, a hand behind him; then a foot under him and up (match.mjs: SLIDE, SLIDE_RUN)
  slide: { dur: 1.3, hit: 0.2, lie: 1, keys: [
    K(0, { py: -0.1, pz: 0, pitch: -0.1, lRf: 0.5, kR: 0.8, lLf: -0.2, kL: 0.9, fL: 0.5, sp: 0.2, aLf: -0.3, aLo: 0.6, aRf: 0.5, aRo: 0.7 }), K(0.08, { py: -0.32, pz: 0.08, pitch: -0.42, roll: 0.25, lRf: 0.85, kR: 0.55, lLf: 0.55, lLo: 0.5, lLt: 0.6, kL: 1.8, sp: 0.3, aLf: -0.7 }), K(0.19, { py: -0.54, pz: 0.2, pitch: -0.62, roll: 0.45, lRf: 0.9, kR: 0.05, fR: -0.25, lLf: 1.28, lLo: 0.9, lLt: 0.9, kL: 2.2, sp: 0.42, sr: -0.35, hp: 0.2, hr: -0.15, aLf: -1.0, aLo: 0.65, eL: 0.2, aRf: 0.35, aRo: 1.25, eR: 0.4 }),
    K(0.46, { py: -0.555, pz: 0.22, pitch: -0.66, roll: 0.47, lRf: 0.92, kR: 0.08, fR: -0.2, lLf: 1.32, lLo: 0.9, lLt: 0.9, kL: 2.2, sp: 0.46, sr: -0.35, aLf: -1.05, aLo: 0.7, aRf: 0.2, aRo: 1.35 }), K(0.66, { py: -0.53, pz: 0.14, pitch: -0.5, roll: 0.42, lRf: 0.95, kR: 0.75, fR: -0.1, lLf: 1.15, lLo: 0.75, lLt: 0.7, kL: 2.2, sp: 0.55, sr: -0.25, hp: 0.1, hr: -0.1, aLf: -0.9, aLo: 0.6, eL: 0.1, aRf: 0.6, aRo: 0.8, eR: 0.6 }),
    K(0.88, { py: -0.36, pz: 0.05, pitch: 0.2, roll: 0.1, lRf: 1.45, kR: 1.75, fR: 0, lLf: 0.3, lLo: 0.15, lLt: 0, kL: 1.95, fL: 0.6, sp: 0.5, sr: 0, hp: -0.1, hr: 0, aLf: 0.3, aLo: 0.4, eL: 0.2, aRf: 0.9, aRo: 0.3, eR: 0.5 }), K(1.08, { py: -0.16, pz: 0, pitch: 0.24, roll: 0, lRf: 0.95, kR: 1.05, lLf: -0.1, lLo: 0, kL: 0.9, fL: 0.6, sp: 0.34, aLf: 0.2, aRf: -0.1 }), K(1.3, { py: -0.03, pitch: 0.08, lRf: 0.2, kR: 0.4, lLf: 0.05, kL: 0.35, fL: 0, sp: 0.14, hp: 0, aLf: 0, aLo: 0.35, eL: 0.5, aRf: 0, aRo: 0.35, eR: 0.5 })] },
  // a long low step in, the leg out to the ball
  poke: { dur: 0.46, hit: 0.1, plant: 1, foot: 1, keys: [
    K(0, { lRf: 0.2, kR: 0.7, py: -0.07, sp: 0.18, pitch: 0.06, aLo: 0.6, aRo: 0.6, aLf: 0.2, aRf: -0.2 }), K(0.1, { lRf: 1.0, kR: 0.12, fR: 0, py: -0.17, pitch: -0.02, sp: 0.3, yaw: 0.2, sy: -0.15, aLo: 1.15, aRo: 0.8, aLf: 0.5, aRf: -0.7, eL: 0.4, eR: 0.5 }), K(0.22, { lRf: 0.95, kR: 0.18, py: -0.17, sp: 0.32, yaw: 0.22 }), K(0.46, { lRf: 0.3, kR: 0.5, py: -0.04, pitch: 0.04, sp: 0.14, yaw: 0, sy: 0, aLo: 0.35, aRo: 0.35, aLf: 0, aRf: 0 })] },
  // the sole drags the ball across him, the weight thrown the way it goes (match.mjs: ROLL)
  drag: { dur: 0.42, hit: 0.06, keys: [
    K(0, { py: -0.08, roll: 0.1, sp: 0.2, aLo: 0.7, aRo: 0.7, aLf: 0.1, aRf: 0.1, hp: 0.2 }), K(0.1, { py: -0.13, roll: 0.3, yaw: 0.14, sy: -0.35, sp: 0.26, sr: -0.2, aLo: 1.0, aRo: 1.2, aLf: 0.3, aRf: -0.3, eL: 0.5, eR: 0.4, hp: 0.25 }), K(0.28, { py: -0.1, roll: 0.22, yaw: 0.1, sy: -0.2, sr: -0.16 }), K(0.42, { py: -0.05, roll: 0, yaw: 0, sy: 0, sr: 0, sp: 0.12, aLo: 0.4, aRo: 0.4, aLf: 0, aRf: 0, eL: 0.6, eR: 0.6, hp: 0 })] },
  // a step over the ball with the shoulder dropped that way, then off the other way (match.mjs: FEINT)
  stepover: { dur: 0.46, hit: 0.14, keys: [
    K(0, { py: -0.05, sp: 0.18, aLo: 0.6, aRo: 0.6, lRf: 0.3, lRo: -0.1, kR: 0.8, lLf: -0.05, kL: 0.4 }), K(0.08, { py: -0.09, lRf: 0.95, lRo: -0.05, kR: 0.9, fR: 0.2, lLf: -0.1, kL: 0.45, roll: -0.12, sr: -0.1 }), K(0.17, { py: -0.17, roll: -0.36, yaw: -0.2, sr: -0.22, hr: 0.2, sy: -0.15, sp: 0.26, lRf: 0.6, lRo: 0.75, kR: 0.65, fR: 0, lLf: 0.05, lLo: 0.1, kL: 0.8, fL: 0.4, aLo: 1.3, aRo: 0.5, aLf: 0.3, aRf: -0.2 }),
    K(0.29, { py: -0.12, roll: 0.22, yaw: 0.25, sr: 0.1, hr: -0.1, sy: 0.2, pitch: 0.2, lRf: -0.35, lRo: 0.5, kR: 0.5, fR: 0.7, lLf: 0.9, lLo: 0.2, kL: 1.2, fL: 0, aLo: 0.7, aRo: 1.0, aLf: -0.6, aRf: 0.6, eL: 1.0, eR: 1.0 }), K(0.46, { py: -0.06, roll: 0, yaw: 0, sr: 0, hr: 0, sy: 0, sp: 0.16, pitch: 0.14, lRf: -0.3, lRo: 0, kR: 0.9, fR: 0.6, lLf: 0.4, lLo: 0, kL: 0.4, aLo: 0.35, aRo: 0.35, aLf: -0.4, aRf: 0.5, eL: 1.3, eR: 1.3 })] },
  // robbed: the shoulders are knocked back and he catches himself; the legs keep stepping
  robbed: { dur: 0.42, keys: [K(0, { sp: 0.1, aLo: 0.5, aRo: 0.5 }), K(0.1, { sp: -0.12, pitch: -0.1, sy: 0.4, sr: 0.12, hp: 0.15, aLo: 1.2, aRo: 0.9, aLf: 0.5, aRf: -0.3, eL: 0.4, eR: 0.5, py: -0.07 }), K(0.42, { sp: 0.14, pitch: 0.05, sy: 0, sr: 0, hp: 0, aLo: 0.35, aRo: 0.35, aLf: 0, aRf: 0, py: -0.03 })] },
  // wrong-footed: he lunges after a ball that is gone, windmills and gets a hand to the ground; the legs keep stepping
  wrongfoot: { dur: 0.95, keys: [K(0, { py: -0.06, sp: 0.2, aLo: 0.6, aRo: 0.6 }), K(0.14, { py: -0.17, pitch: 0.3, roll: 0.36, sp: 0.4, sy: 0.4, sr: 0.16, hp: -0.3, aLf: 0.6, aLo: 0.9, eL: 0.3, aRf: -0.4, aRo: 1.9, eR: 0.3 }), K(0.34, { py: -0.25, pitch: 0.52, roll: 0.3, sp: 0.62, sy: 0.2, sr: 0.16, hp: -0.55, aLf: 1.15, aLo: 0.45, eL: 0.1, aRf: -0.9, aRo: 1.3, eR: 0.4 }),
    K(0.55, { py: -0.16, pitch: 0.3, roll: -0.1, sp: 0.4, sy: -0.2, sr: -0.06, hp: -0.3, aLf: 0.2, aLo: 1.2, eL: 0.5, aRf: 0.5, aRo: 0.9 }), K(0.95, { py: -0.03, pitch: 0.06, roll: 0, sp: 0.14, sy: 0, sr: 0, hp: 0, aLf: 0, aRf: 0, aLo: 0.35, aRo: 0.35, eL: 0.5, eR: 0.5 })] },
  // tripped: over the leg in front of him, down onto hands and a knee, and straight up again
  tripped: { dur: 1.0, lie: 1, keys: [K(0, { py: -0.05, pitch: 0.15, lLf: 0.3, kL: 0.5, lRf: -0.3, kR: 0.8, fR: 0.4, sp: 0.1, aLf: 0.4, aRf: 0.4, aLo: 0.7, aRo: 0.7 }), K(0.13, { py: -0.14, pitch: 0.7, roll: 0.1, lLf: -0.1, kL: 0.8, fL: 0.7, lRf: -0.45, kR: 1.0, fR: 0.8, sp: 0.1, hp: -0.4, aLf: 1.5, aRf: 1.6, aLo: 0.5, aRo: 0.55, eL: 0.5, eR: 0.4 }), K(0.28, { py: -0.37, pitch: 1.12, roll: 0.08, lLf: 0.75, kL: 1.5, fL: 0.7, lRf: 0.15, kR: 1.0, fR: 0.7, sp: 0.05, hp: -0.6, aLf: 1.45, aRf: 1.5, aLo: 0.25, aRo: 0.3, eL: 0.35, eR: 0.35 }),
    K(0.42, { py: -0.43, pitch: 1.12, lLf: 0.95, kL: 1.85, lRf: 0.45, kR: 1.4, eL: 0.6, eR: 0.6, hp: -0.55 }), K(0.62, { py: -0.33, pitch: 0.68, roll: 0, lLf: 1.55, kL: 1.85, fL: 0, lRf: 0.2, kR: 1.6, fR: 0.7, sp: 0.35, hp: -0.4, aLf: 0.9, aRf: 0.8, eL: 0.4, eR: 0.5 }), K(0.8, { py: -0.15, pitch: 0.3, lLf: 0.8, kL: 0.95, lRf: -0.2, kR: 0.9, sp: 0.3, hp: -0.1, aLf: 0.2, aRf: 0.3 }), K(1.0, { py: -0.03, pitch: 0.08, lLf: 0.15, kL: 0.35, lRf: 0, kR: 0.35, fR: 0, sp: 0.14, hp: 0, aLf: 0, aRf: 0, aLo: 0.35, aRo: 0.35, eL: 0.5, eR: 0.5 })] },
  // an arm up for the ball, waved once; the legs go on with what they do
  call: { dur: 1.0, keys: [K(0, { aRf: 0.5, aRo: 0.5, eR: 0.8 }), K(0.16, { aRf: 2.7, aRo: 0.4, eR: 0.12, hp: -0.1, sr: -0.08 }), K(0.32, { aRf: 2.55, aRo: 0.75, eR: 0.35 }), K(0.48, { aRf: 2.75, aRo: 0.3, eR: 0.12 }), K(0.64, { aRf: 2.55, aRo: 0.7, eR: 0.35 }), K(0.78, { aRf: 2.5, aRo: 0.45, eR: 0.3, sr: -0.06 }), K(1.0, { aRf: 0.3, aRo: 0.3, eR: 0.6, hp: 0, sr: 0 })] },
};

/** Compile each clip into per-channel curves (Catmull-Rom through the keys that mention the channel). */
function compile(name, d, mirror) {
  const ch = new Map(); for (const [t, o] of d.keys) for (const k in o) { const i = C[k]; if (i === undefined) throw new Error(`${name}: ${k}`); if (!ch.has(i)) ch.set(i, []); ch.get(i).push([t, o[k]]); }
  const curves = []; for (const [i, pts] of ch) { let c = i, s = 1; if (mirror) { const p = new Float32Array(NC); p[i] = 1; const m = mirrorPose(p); c = m.findIndex((v) => v !== 0); s = m[c]; } curves.push({ c, t: pts.map((p) => p[0]), v: pts.map((p) => p[1] * s) }); }
  const legs = curves.some((q) => ['lLf', 'lRf', 'kL', 'kR'].some((n) => C[n] === q.c)); return { name, dur: d.dur, hit: d.hit ?? 0, foot: d.foot, plant: d.plant, air: d.air, lie: d.lie, hold: d.hold, legs, curves, mirror };
}
export const CLIPS = {};
/** More moves, written like the ones above: addClips({ name: { dur, hit, foot, plant, air, hold, keys } }). A name may be used once. */
export function addClips(defs) { for (const [n, d] of Object.entries(defs)) { if (CLIPS[n]) throw new Error('clip exists: ' + n); CLIPS[n] = [compile(n, d, false), compile(n, d, true)]; } }
addClips(DEF);

export function sample(clip, t, out, w = 1) {
  for (const { c, t: T, v } of clip.curves) {
    const n = T.length; let x; if (t <= T[0]) x = v[0]; else if (t >= T[n - 1]) x = v[n - 1];
    else { let i = 0; while (T[i + 1] < t) i++; const h = T[i + 1] - T[i], u = (t - T[i]) / h, m = (k) => (k <= 0 || k >= n - 1 ? 0 : (v[k + 1] - v[k]) * (v[k] - v[k - 1]) <= 0 ? 0 : (v[k + 1] - v[k - 1]) / (T[k + 1] - T[k - 1])), u2 = u * u, u3 = u2 * u; x = v[i] * (2 * u3 - 3 * u2 + 1) + m(i) * h * (u3 - 2 * u2 + u) + v[i + 1] * (3 * u2 - 2 * u3) + m(i + 1) * h * (u3 - u2); }
    out[c] += (x - out[c]) * w;
  }
}
