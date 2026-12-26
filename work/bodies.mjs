// Who is on the pitch. A body is what is drawn over an actor's rig:
//   body.mesh                      put into the scene; its joints are in metres on the pitch
//   body.update(rig,dt,ball)       follows the rig of the actor; hair and clothes swing. ball: {x,y,z}
//   body.rise                      {x,y,z}: how much higher the head is than the rig says, because he or she is taller
//   body.express(mood,dt,x,y)      the face: calm, focus, effort, happy, shout, sad, ouch, proud, cheeky, dizzy; x,y: where he looks, -1 to 1
//   body.night(k)                  0 day, 1 night
//   body.dispose()
// `who` says whom to build: {team:0|1,keeper,i,name,number}. The name decides who it is (cast.mjs).
import {Kid} from './kids.mjs'

// table.mjs still names the kind of body it wants; the kids play on every pitch.
export const KID=0
export const makeBody=who=>new Kid(who)
