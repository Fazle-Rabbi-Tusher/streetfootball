// Goal celebrations. `time` is how long each one lasts, in seconds, and `label` is the button text.
// match.mjs sets p.cel to one of these keys on the player who celebrates and counts p.celT up from 0
// (seconds since it began); player.mjs draws the pose from those two fields alone.
export const CELEBRATIONS={
  twerk:{label:'Twerk',time:3.2},
  knee:{label:'Knee slide',time:2.8},
  siu:{label:'Siuu',time:2.6}
}
