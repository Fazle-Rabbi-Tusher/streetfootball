// The montage of a shot. A shot at goal is cut together like a film: his eyes, the boots, the goalkeeper behind the net, the strike, the ball on its way,
// the glove, the net, the joy. VIEWS has all the places a camera can be; they are dealt out like cards, so no two shots are filmed the same way.
// What has to be pressed is never cut up: from PRESS seconds before the beat of a shooter, and from SAVE before that of a goalkeeper, the picture stays.
// It belongs to the director (director.mjs), who asks for it in every picture of a shot, and it only looks at the match.
import {X,Z,clamp} from './match.mjs'
import {left,mark,showy} from './duel.mjs'
import {shot as strikeOf,foot as footOf,spun} from './moves-shots.mjs'
import {SAVES} from './moves-saves.mjs'
const {abs,sign,hypot,exp,min,max,atan,PI,floor}=Math
const ease=(a,b,v)=>{const k=clamp((v-a)/(b-a),0,1);return k*k*(3-2*k)},mix=(a,b,k)=>a+(b-a)*k
const dice=seed=>()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296)
/** Seconds: how long the picture is still before the beat of a shooter and of a goalkeeper, how long the strike is seen from near, when the glove comes into it, the shortest cut. */
export const PRESS=1.55,SAVE=1.4,HIT=.24,GLOVE=.44,LEAST=.3
// How high a lens has to see to show somebody from head to foot, as the angle for a distance.
const tele=(far,high)=>clamp(2*atan(high/2/far)*180/PI,11,60)
/**
 * The views. see(q,c) puts the camera there: c.shoot(from x,y,z, to x,y,z, angle, roll, softness). part: which part of the montage it is for:
 * near: so much nearer than where it looks is what it is sharp for: a face is that much before the middle of a head.
 *   trick  a move that he shows first (openings.mjs)
 *   open   before the press: who shoots, and at whom        press  behind the own shooter, until he has pressed        save   the own goalkeeper, until it is decided
 *   hit    the strike from near                             fly    the ball on its way                                  glove  the goalkeeper of the other side
 *   net    a goal: the ball in the net                      joy    a goal: who is glad of it                            held   no goal
 *   take, land: the film of the best goals (reel.mjs), the strike and then the way into the net. They know what a replay knows:
 *   again  the replay (replay.mjs): the whole shot in one piece. There q.t is the clock of the scene, q.f how far the ball is on its way (0 to 1), q.k how far the replay is
 * me: 0 for the own shooter only, 1 for the own goalkeeper only. air: true for a strike high in the air only, false on the ground only. often: how many cards of it there are.
 * fits(q): whether it is any good here. deep: it stands behind the net, where the camera may not go otherwise. hide: nobody but these is in the picture.
 *
 * What q knows: a,d the shooter and the goalkeeper, ha,hd the middles of their heads, b the ball, m where glove and ball meet, p where the ball is struck {x,y,z};
 * s the way of the shot along the pitch (1 or -1), gx the goal line; and as flat directions of length 1: ux,uz from the shooter to the goal, nx,nz across it to the open
 * side of the pitch, fx,fz where the shooter looks, vx,vz where the ball flies, wx,wz across that. edge: the side of the goal that the ball goes to, top: that on which the goalkeeper has his head when he flies there. far: from the shooter to the goal line. age: seconds since the cut,
 * ex,ez: the way from there to where a ball comes from that he strikes in the air. push: from 0 to 1 with it, go: from 0 to 1 until the beat. high: he strikes it up in the air, flat: and lies in the air there, front: on which side (1: that of n) one sees his face then, seat: he slides on the ground, back: with his back to the goal, hop: a ball that he has put up himself. flip: 1 or -1, by chance. wide: how much further away a narrow picture has to be seen from, close: the same for a face.
 */
export const VIEWS=[
  // ---- The move before the shot. The camera goes along with him, and up with the ball
  {name:'stage',part:'trick',often:3,see(q,c){const l=(3.05-.3*q.push)*min(1.5,q.wide),up=max(0,q.b.y-1);c.shoot(mix(q.a.x,q.b.x,.4)+q.nx*l+q.ux*.5,.72,mix(q.a.z,q.b.z,.4)+q.nz*l+q.uz*.5,mix(q.a.x,q.b.x,.4),.74+up*.4,mix(q.a.z,q.b.z,.4),41+up*7,-.03,.24)}},
  {name:'toes',part:'trick',often:2,see(q,c){const l=1.75*q.close,up=max(0,q.b.y-.3);c.shoot(mix(q.a.x,q.b.x,.5)+q.nx*l+q.ux*.55,.26,mix(q.a.z,q.b.z,.5)+q.nz*l+q.uz*.55,mix(q.a.x,q.b.x,.5),.42+up*.62,mix(q.a.z,q.b.z,.5),47+up*6,-.06,.24)}},
  // He comes at the lens.
  {name:'against',part:'trick',often:2,see(q,c){const f=(3.5-.35*q.push)*min(1.4,q.wide),l=.95*q.flip,up=max(0,q.b.y-1);c.shoot(q.a.x+q.ux*f+q.nx*l,.46,q.a.z+q.uz*f+q.nz*l,q.a.x+q.ux*.2,.72+up*.42,q.a.z+q.uz*.2,41+up*7,.06*q.flip,.2)}},
  {name:'over',part:'trick',often:2,fits:q=>!q.u.pre.up,see(q,c){const y=(4.1-.6*q.push)*min(1.25,q.wide);c.shoot(q.a.x-q.ux*.9+q.nx*1.9,y,q.a.z-q.uz*.9+q.nz*1.9,q.a.x+q.ux*.12,.62,q.a.z+q.uz*.12,44,.12*q.flip,.1)}},
  // From behind him, low: the ball goes up into the sky over his head, and beyond it is the goal.
  {name:'skyward',part:'trick',often:2,fits:q=>!!q.u.pre.up,see(q,c){const f=2.7*min(1.5,q.wide),up=max(0,q.b.y-1);c.shoot(q.a.x-q.ux*f+q.nx*1.3,.55,q.a.z-q.uz*f+q.nz*1.3,q.a.x+q.ux*.5,1.05+up*.46,q.a.z+q.uz*.5,51+up*6,-.05*q.flip,.1)}},
  // ---- Before the press
  {name:'eyes',part:'open',often:2,only:true,see(q,c){const f=(1.36-.22*q.push)*q.close,y=q.ha.y-.05;c.shoot(q.ha.x+q.fx*f+q.fz*.42*q.flip,y+.03,q.ha.z+q.fz*f-q.fx*.42*q.flip,q.ha.x,y,q.ha.z,30,.05*q.flip,.34,.14)}},
  {name:'stare',part:'open',only:true,fits:q=>!q.u.low,see(q,c){const f=(1.42-.2*q.push)*q.close,y=q.hd.y-.07;c.shoot(q.hd.x-q.s*f,y,q.hd.z+.4*q.flip,q.hd.x,y-.02,q.hd.z,31,-.05*q.flip,.34,.14)}},
  // Eye to eye: both faces at once, one over the other, the own one below. They drift past each other. side: where in the picture the face is.
  {name:'duel',part:'open',often:2,air:false,fits:q=>q.pairs,see(q,c){
    const f=1.7,k=mix(.38,.24,q.push)*min(1,q.span/2.6)*q.flip,l=k+.14*q.flip
    const A={x:q.ha.x+q.fx*f+q.fz*l,y:q.ha.y-.03,z:q.ha.z+q.fz*f-q.fx*l,tx:q.ha.x+q.fz*k,ty:q.ha.y-.05,tz:q.ha.z-q.fx*k,roll:.03*q.flip,side:-q.flip},B={x:q.hd.x-q.s*f,y:q.hd.y-.03,z:q.hd.z-q.s*l,tx:q.hd.x,ty:q.hd.y-.05,tz:q.hd.z-q.s*k,roll:.03*q.flip,side:q.flip}
    c.both(q.me?A:B,q.me?B:A,2*atan(max(.23,.33/q.span)*mix(1.06,.95,q.push)/f)*180/PI,.2,.16)}},
  {name:'gloves',part:'open',often:2,fits:q=>!q.u.low,see(q,c){const f=(2.05-.25*q.push)*q.close;c.shoot(q.d.x-q.s*f,q.hd.y-.5,q.d.z+.6*q.flip,q.d.x,q.hd.y-.33,q.d.z,38,.03*q.flip,.3,.2)}},
  {name:'boots',part:'open',often:2,air:false,fits:q=>!q.hop,see(q,c){const l=(1.4-.12*q.push)*q.close;c.shoot(q.b.x+q.ux*.95+q.nx*l,.3,q.b.z+q.uz*.95+q.nz*l,q.b.x-q.ux*.2,.27,q.b.z-q.uz*.2,34,-.04,.34)}},
  {name:'heels',part:'open',air:false,see(q,c){const f=2.15*q.close,x=q.a.x-q.ux*f+q.nx*.95,z=q.a.z-q.uz*f+q.nz*.95;c.shoot(x,.4,z,q.a.x+q.ux*1.6,.86-.05*q.push,q.a.z+q.uz*1.6,52,.05,.14)}},
  {name:'dolly',part:'open',see(q,c){const l=(3.1-.35*q.push)*q.wide;c.shoot(q.a.x+q.nx*l+q.ux*1.2,.78,q.a.z+q.nz*l+q.uz*1.2,q.a.x+q.ux*.3,.95,q.a.z+q.uz*.3,35,-.02,.32)}},
  {name:'bird',part:'open',see(q,c){const y=5.4-1.3*q.push;c.shoot(q.a.x-q.ux*1.5+q.nx*.5,y*min(1.3,q.wide),q.a.z-q.uz*1.5+q.nz*.5,q.a.x+q.ux*1.15,.2,q.a.z+q.uz*1.15,44,.16*q.flip,.1)}},
  {name:'shoulder',part:'open',often:2,fits:q=>q.far>4&&!q.u.low,see(q,c){beyond(q,c,q.d.x+q.s*(1.15-.1*q.push),.6,q.hd.y-.02,2.5)}},
  // From inside the goal, and from the only free place among those who sit behind it: through the net.
  {name:'net',part:'open',fits:q=>q.far>4.5&&!q.u.low,see(q,c){beyond(q,c,q.gx+q.s*.92,.68,.78,2.7-.35*q.push)}},
  // A second shot: from the goal line, close to the ground, where the goalkeeper struggles to his feet. The ball is up in the air, and somebody comes running.
  {name:'scramble',part:'open',often:4,fits:q=>q.u.rebound>0,see(q,c){const o=q.o;o.e??=sign(q.d.z-q.p.z)||q.flip;const k=ease(.7,1.4,q.hd.y);c.shoot(q.d.x+q.s*mix(1.15,1.4,k)*q.close,mix(.5,1.5,k),q.d.z+o.e*mix(.75,.85,k),mix(q.b.x,q.a.x,.45),mix(1.35,1.1,k),mix(q.b.z,q.a.z,.45),54,.07*o.e*(1-k),.1)}},
  // Up to a ball that falls to him: past his shoulder, and from the ball itself, down to his face.
  {name:'sky',part:'open',often:2,air:true,see(q,c){const f=2.15*q.close;c.shoot(q.p.x-q.ex*f-q.ez*.7*q.flip,.4,q.p.z-q.ez*f+q.ex*.7*q.flip,mix(q.p.x,q.b.x,.42),mix(1.25,q.b.y,.5),mix(q.p.z,q.b.z,.42),56,.08*q.flip,.12)}},
  {name:'drop',part:'open',often:3,air:true,see(q,c){const f=1.25*q.close;c.shoot(q.b.x+q.ex*f-q.ez*.62*q.flip,q.b.y+.4,q.b.z+q.ez*f+q.ex*.62*q.flip,mix(q.b.x,q.ha.x,.72),mix(q.b.y,q.ha.y,.72),mix(q.b.z,q.ha.z,.72),clamp(tele(hypot(q.b.x-q.ha.x,q.b.z-q.ha.z)+f,2.2),32,52),.1*q.flip,.16)}},
  // ---- The press: behind the own shooter, the goal before him
  {name:'behind',part:'press',me:0,often:2,air:false,see(q,c){
    // It comes down from above when nothing was seen before it.
    const back=mix(3.5,2.8,q.go)*q.wide,high=q.first?2.6*exp(-q.age*4.5):0;c.shoot(q.a.x-q.ux*(back+high)+q.nx*1.2,mix(1.45,1.08,q.go)+high,q.a.z-q.uz*(back+high)+q.nz*1.2,q.a.x+q.ux*2.6,.75-.3*q.low,q.a.z+q.uz*2.6,41,-.03,.13)}},
  {name:'low',part:'press',me:0,air:false,see(q,c){const back=mix(3,2.35,q.go)*q.wide;c.shoot(q.a.x-q.ux*back+q.nx*1.15,mix(.5,.36,q.go),q.a.z-q.uz*back+q.nz*1.15,q.a.x+q.ux*3,1.02-.42*q.low,q.a.z+q.uz*3,46,-.05,.1)}},
  {name:'quarter',part:'press',me:0,air:false,see(q,c){const back=mix(2.4,1.95,q.go)*q.wide,l=mix(2.9,2.4,q.go)*q.wide;c.shoot(q.a.x-q.ux*back+q.nx*l,mix(1.3,.85,q.go),q.a.z-q.uz*back+q.nz*l,q.a.x+q.ux*(2-.7*q.low)*min(1,1.4/q.wide),.82-.4*q.low,q.a.z+q.uz*(2-.7*q.low)*min(1,1.4/q.wide),42,-.04,.12)}},
  // Up in the air: half from behind, so that the whole leap is seen and the goal beyond it. To the side of somebody who throws himself into it.
  {name:'leap',part:'press',me:0,air:true,often:2,see(q,c){const back=mix(4.3,3.5,q.go)*q.wide,k=q.flat?ease(.25,.8,q.go):0,n=mix(.8,.995,k),u=mix(.6,-.1,k);c.shoot(q.a.x+(q.nx*n-q.ux*u)*back,mix(.95,.6,q.go),q.a.z+(q.nz*n-q.uz*u)*back,q.a.x+q.ux*.45,mix(1.05,1.25,q.go),q.a.z+q.uz*.45,40,-.06*q.go,.12)}},
  {name:'under',part:'press',me:0,air:true,fits:q=>!q.flat,see(q,c){const back=mix(3.6,2.9,q.go)*q.wide;c.shoot(q.a.x-q.ux*back+q.nx*1.1,mix(.75,.6,q.go),q.a.z-q.uz*back+q.nz*1.1,q.a.x+q.ux*1.2,mix(1.1,1.42,q.go),q.a.z+q.uz*1.2,47,-.07,.08)}},
  // The other one winds up, from the front, from below.
  {name:'windup',part:'open',me:1,often:2,fits:q=>!q.seat,see(q,c){const f=mix(4.1,3.5,q.push)*q.wide,l=1.4*q.flip;c.shoot(q.a.x+q.ux*f+q.nx*l,.5,q.a.z+q.uz*f+q.nz*l,q.a.x,q.high?1.15:.95,q.a.z,q.high?41:36,.06*q.flip,.3)}},
  // ---- The strike
  {name:'boot',part:'hit',air:false,often:2,fits:q=>!q.hop,see(q,c){const k=.3,l=1.32*q.close;c.shoot(q.p.x+q.ux*.4+q.nx*l,.36,q.p.z+q.uz*.4+q.nz*l,mix(q.p.x,q.b.x,k)-q.ux*.06,mix(.3,q.b.y,k),mix(q.p.z,q.b.z,k)-q.uz*.06,40,-.09,.26)}},
  // The ball comes straight at the lens.
  {name:'face',part:'hit',air:false,often:2,fits:q=>!q.back&&!q.seat,see(q,c){const f=1.55*q.close;c.shoot(q.p.x+q.ux*f+q.nx*.75*q.flip,.74,q.p.z+q.uz*f+q.nz*.75*q.flip,q.p.x-q.ux*.6,.9,q.p.z-q.uz*.6,56,.08*q.flip,.16)}},
  {name:'grass',part:'hit',air:false,see(q,c){const f=2.4*q.close;c.shoot(q.p.x-q.ux*f+q.nx*1.15,.36+.3*q.low,q.p.z-q.uz*f+q.nz*1.15,q.p.x+q.ux*.9,.95-.4*q.low,q.p.z+q.uz*.9,54,.1,.12)}},
  // From where the ball goes. With his back to the goal he comes at the lens head first.
  {name:'overhead',part:'hit',air:true,often:2,see(q,c){const f=(q.back?2.15:1.85)*q.close;const l=.95*(q.flat?q.front:1);c.shoot(q.p.x+q.ux*f+q.nx*l,max(.62,q.p.y-.8),q.p.z+q.uz*f+q.nz*l,q.p.x-q.ux*.25,q.p.y-(q.back&&q.flat?.42:.2),q.p.z-q.uz*.25,54,.1,.18)}},
  {name:'high',part:'hit',air:true,see(q,c){const l=2.5*q.close;c.shoot(q.p.x+q.nx*l+q.ux*.5,max(.5,q.p.y-.7),q.p.z+q.nz*l+q.uz*.5,q.p.x-q.ux*.3,q.p.y-.35,q.p.z-q.uz*.3,46,-.09,.22)}},
  // ---- The ball on its way
  {name:'tail',part:'fly',often:2,rides:true,see(q,c){const f=1.75*q.close;c.shoot(q.b.x-q.vx*f+q.wx*.5,q.b.y+.34,q.b.z-q.vz*f+q.wz*.5,q.b.x+q.vx*2,q.b.y+.12,q.b.z+q.vz*2,53,.04*q.flip,.1)}},
  {name:'nose',part:'fly',often:2,rides:true,fits:q=>!q.man,see(q,c){const f=1.5*q.close;c.shoot(q.b.x+q.vx*f+q.wx*.36,q.b.y+.1,q.b.z+q.vz*f+q.wz*.36,q.b.x-q.vx,q.b.y+.06,q.b.z-q.vz,53,-.07*q.flip,.12)}},
  {name:'beside',part:'fly',rides:true,see(q,c){const f=1.3*q.close,k=q.wide>1.6?.03:.28;c.shoot(q.b.x+q.vx*.6+q.wx*f,q.b.y+.06,q.b.z+q.vz*.6+q.wz*f,q.b.x+q.vx*k,q.b.y,q.b.z+q.vz*k,40,-.05,.34)}},
  {name:'glance',part:'fly',often:2,fits:q=>q.far>3.5,see(q,c){const o=q.o;o.z??=q.d.z-(sign(q.m.z-q.d.z)||1)*.75;c.shoot(q.gx+q.s*.3,q.hd.y-.06,o.z,q.b.x,q.b.y+.05,q.b.z,36-5*q.push,.04*q.flip,.14)}},
  // Over the head of whoever has struck it: how it bends on its way, and the goal it is on its way to.
  {name:'bend',part:'fly',often:2,fits:q=>q.far>5&&abs(strikeOf(q.u).ball.curve||0)>.15,see(q,c){
    const o=q.o,x=q.m.x-q.p.x,z=q.m.z-q.p.z,l=hypot(x,z)||1,f=mix(1.7,.9,q.push)*q.close;c.pan(o,mix(q.b.x,q.m.x,.4),mix(q.b.y,.7,.4),mix(q.b.z,q.m.z,.4),q.dt,12)
    c.shoot(q.p.x-x/l*f,2.9,q.p.z-z/l*f,o.x,o.y,o.z,q.wide>1?42:35,.05*q.flip,.08)}},
  // From the grass: it flies past over the lens.
  {name:'past',part:'fly',fits:q=>q.far>5,see(q,c){const x=mix(q.p.x,q.m.x,.56),z=mix(q.p.z,q.m.z,.56);c.shoot(x+q.wx*.8,.24,z+q.wz*.8,q.b.x,q.b.y,q.b.z,54,.08*q.flip,.1)}},
  {name:'bar',part:'fly',fits:q=>q.far>4,see(q,c){c.shoot(q.gx+q.s*.35,2.5,-.55*(sign(q.m.z)||1),mix(q.b.x,q.d.x,.35),q.b.y*.6+.2,mix(q.b.z,q.d.z,.35),50,.05*q.flip,.1)}},
  // ---- The glove of the other goalkeeper
  {name:'chase',part:'glove',often:2,see(q,c){const k=q.grow,back=mix(4.4,3.7,k)*q.wide,m=q.m;c.shoot(m.x-q.s*back,mix(.95,.75,k),mix(m.z,0,.35)+q.top*.7,m.x,mix(.8,m.y,.45),mix(m.z,q.d.z,.45),37,.04*q.edge*q.s,.26)}},
  {name:'tips',part:'glove',often:2,see(q,c){const m=q.m,l=mix(2,1.75,q.grow)*q.close;c.shoot(m.x-q.s*1.05,m.y+.08,m.z+q.edge*l,m.x,mix(m.y,.8,.25),m.z-q.edge*.35,46,.06*q.edge*q.s,.26)}},
  // From behind the net, through it: his leap from one side to the other. And from beside the post that he flies to, his hands first.
  {name:'inside',part:'glove',often:2,deep:true,see(q,c){const m=q.m;c.shoot(q.gx+q.s*1.95,.86,mix(q.d.z,m.z,.35),mix(m.x,q.d.x,.5),mix(.85,m.y,.5),mix(m.z,q.d.z,.4),52-4*q.push,-.04*q.edge*q.s,.12)}},
  {name:'post',part:'glove',see(q,c){const m=q.m;c.shoot(q.gx-q.s*.95,.36,(q.top===q.edge?m.z:q.d.z)+q.top*2.35*q.close,m.x,mix(.8,m.y,.5),mix(m.z,q.d.z,.5),48,.05*q.top*q.s,.2)}},
  // ---- The own goalkeeper: his face, the gloves and the ball that comes in between
  {name:'front',part:'save',me:1,often:2,see(q,c){
    const m=q.m,g=q.grow,x=q.gx-q.s*mix(3.1,2.6,g)*q.wide,z=(q.top===q.edge?m.z:q.d.z)+q.top*mix(2,1.6,g);let ax=x,az=z
    // While he stands it keeps further away from him, so that his head is in the picture. Down to the ground with him, when it is over.
    const need=mix(2.4,3.35,ease(1.1,1.75,q.hd.y+.2))*q.wide,o=q.o;o.need=o.need?o.need+(need-o.need)*(1-exp(-q.dt*6)):need
    const dx=ax-q.d.x,dz=az-q.d.z,l=hypot(dx,dz)||1,back=max(0,o.need/l-1);ax+=dx*back;az+=dz*back
    const down=q.done>0?ease(.04,.42,q.done):0,held=max(q.u.win?.42:.62,q.hd.y-.78)
    c.shoot(ax,mix(.92,.7,g),az,mix(mix(m.x,q.d.x,.5),q.d.x,down*.7),mix(mix(.85,m.y,.45),held,down),mix(mix(m.z,q.d.z,.45),q.d.z,down*(q.u.win?.85:.4)),43,.05*q.top*q.s,.26)}},
  // From inside the goal, behind his back: he sees what comes at him. An upright picture is too narrow for it.
  {name:'back',part:'save',me:1,often:2,fits:q=>q.wide<1.6,see(q,c){
    const o=q.o,m=q.m;o.z??=q.d.z-(sign(m.z-q.d.z)||1)*.62;const k=ease(.35,1,q.go),look=q.done>0?m:q.b
    c.shoot(q.gx+q.s*.5,1.32,mix(o.z,m.z*.35,k*.5),mix(look.x,m.x,.35+.65*k),mix(mix(look.y,m.y,.3+.7*k),.8,.2),mix(look.z,m.z,.35+.4*k),62,.02,.1)}},
  // From the side where his head is: his hands come at the lens first. Not when he uses his foot: one would look at the top of his head.
  {name:'wing',part:'save',me:1,fits:q=>q.top===q.edge,see(q,c){
    const m=q.m,g=q.grow,l=mix(3.3,2.85,g)*q.wide,down=q.done>0?ease(.04,.42,q.done):0
    c.shoot(q.gx-q.s*1.35,mix(1.1,.8,g),(q.top===q.edge?m.z:q.d.z)+q.top*l,mix(mix(m.x,q.d.x,.5),q.d.x,down*.7),mix(mix(.9,m.y,.4),max(.5,q.hd.y-.75),down),mix(mix(m.z,q.d.z,.55),q.d.z,down*(q.u.win?.9:.3)),44,-.04*q.top*q.s,.24)}},
  // ---- It is in
  // The goalkeeper comes along with it: from behind the net, he flies at the lens with his back first, and from the side, low, all of his way.
  // The other cameras would only see his legs then.
  {name:'plunge',part:'net',often:5,deep:true,fits:q=>!!q.d.carried,see(q,c){const k=ease(-.5,.4,(q.d.x-q.gx)*q.s);c.shoot(q.gx+q.s*2.32,.8,q.d.z+.95*q.flip,mix(q.gx-q.s*.5,q.d.x,.5+.5*k),mix(.86,q.hd.y-.4,k),q.d.z,56,.05*q.flip,.12)}},
  {name:'carried',part:'net',often:5,fits:q=>!!q.d.carried,see(q,c){const e=q.o.e??=q.flip;c.shoot(q.gx-q.s*1.15,.5,q.d.z-2.35*e*q.close,mix(q.gx+q.s*.35,q.d.x,.7),.8,q.d.z,50,-.06*e*q.s,.14)}},
  {name:'corner',part:'net',often:2,fits:q=>!q.d.carried,see(q,c){const e=q.edge;c.shoot(q.gx+q.s*.24,1.5,-1.28*e,mix(q.gx+q.s*.5,q.b.x,.75),mix(.6,q.b.y,.7),mix(q.m.z*1.1,q.b.z,.7),56,.05*e*q.s,.14)}},
  // Behind the ball, right into the net with it.
  {name:'into',part:'net',often:2,fits:q=>!q.d.carried,see(q,c){const m=q.m,e=q.edge;c.shoot(m.x-q.s*(1.95-.35*q.push),max(1,m.y+.32),m.z-.26*e,mix(q.gx+q.s*.6,q.b.x,.8),mix(.7,q.b.y,.8),mix(m.z*1.1,q.b.z,.8),50,-.05*e*q.s,.14)}},
  {name:'out',part:'net',often:2,deep:true,fits:q=>!q.d.carried,see(q,c){c.shoot(q.gx+q.s*1.92,.86,SEAT,mix(q.gx,q.b.x,.4),mix(.85,q.b.y,.4),mix(q.m.z*.8,q.b.z,.5),50,.04*q.flip,.14)}},
  {name:'aside',part:'net',fits:q=>!q.d.carried,see(q,c){const e=q.o.e??=sign(q.b.z)||q.edge;c.shoot(q.gx-q.s*1.6,1.5,-2.5*e,mix(q.gx+q.s*.5,q.b.x,.5),.74,mix(q.b.z,q.d.z,.3),48,.05*e,.16)}},
  {name:'joy',part:'joy',often:3,only:true,see(q,c){
    // Whoever sits on the ground after a leap is seen from the side and a little from above.
    const o=q.o;o.low??=ease(1.5,1.05,q.ha.y);const f=mix(2.5,2.05,q.push)*q.close*(1-.42*o.low),l=mix(.7,1.65,o.low)*q.flip
    c.shoot(q.ha.x+q.jx*f+q.jz*l,q.ha.y-.38+.72*o.low,q.ha.z+q.jz*f-q.jx*l,q.ha.x,q.ha.y-.24+.12*o.low,q.ha.z,37-4*o.low,.05*q.flip,.3,.12)}},
  // r: how far to the side, so that no post comes in between.
  {name:'dizzy',part:'joy',me:0,often:6,fits:q=>!!q.d.carried,see(q,c){const f=2.3*q.close,e=q.o.e??=(sign(q.hd.z-q.d.z)||1)*(abs(q.d.z)<.3?q.flip:-sign(q.d.z)*(sign(q.hd.z-q.d.z)||1));const r=min(1.29,max(.55,(1.4-e*q.d.z)/max(.6,(q.d.x-q.gx)*q.s))),u=1/hypot(1,r);c.shoot(q.d.x-q.s*f*u,mix(1.05,.92,q.push),q.d.z+f*r*u*e,q.d.x-q.s*.1,max(.48,q.hd.y-.26),q.d.z,38,.05*e*q.s,.26)}},
  {name:'beaten',part:'joy',me:0,see(q,c){const f=2.5*q.close;c.shoot(q.d.x-q.s*f,.62,q.d.z+.9*q.flip,q.d.x,max(.5,q.hd.y-.35),q.d.z,38,.04*q.flip,.3)}},
  {name:'crowd',part:'joy',often:2,me:0,deep:true,fits:q=>!!q.fan,see(q,c){const f=q.fan,l=3.6-.3*q.push;c.shoot(f.x+f.dx*l+f.dz*.5*q.flip,f.y+1.15,f.z+f.dz*l-f.dx*.5*q.flip,f.x,f.y+1.28,f.z,42,.05*q.flip,.16)}},
  // ---- Once more, as on television: one long look, and the camera goes along with the ball
  // On rails along the open side.
  {name:'rail',part:'again',often:2,fits:q=>q.wide<1.6,see(q,c){
    const o=q.o,k=mix(.1,.86,ease(-.1,1,q.f)),l=(4.7-.5*q.k)*q.wide,x=mix(q.p.x,q.gx,k),z=mix(q.p.z,q.m.z*.6,k),tx=mix(mix(q.a.x,q.b.x,.6),q.b.x,ease(0,.3,q.f)),tz=mix(q.b.z,q.a.z,.3*(1-q.k))
    c.pan(o,tx,mix(.95,.85,q.k)+max(0,q.b.y-1.2)*.4,tz,q.dt,11);c.shoot(x+q.nx*l,mix(1.35,.8,q.k),z+q.nz*l,o.x,o.y,o.z,41,-.02,.22)}},
  // Low over the grass, close to it.
  {name:'grazer',part:'again',often:2,fits:q=>q.wide<1.6,see(q,c){
    const o=q.o,k=mix(.02,.8,ease(-.05,1,q.f)),l=mix(2.7,3.6,ease(0,.6,q.f))*q.wide,x=mix(q.p.x,q.gx,k)+q.ux*.6,z=mix(q.p.z,q.m.z*.6,k)+q.uz*.6
    c.pan(o,mix(q.a.x,q.b.x,.5+.5*ease(0,.25,q.f)),mix(.98,.8,ease(0,.4,q.f)),mix(q.a.z,q.b.z,.5+.5*ease(0,.25,q.f)),q.dt,12);c.shoot(x+q.nx*l,mix(.34,.78,ease(.1,.75,q.f)),z+q.nz*l,o.x,o.y,o.z,50,-.05,.16)}},
  // From a crane behind him: it sails after the ball and looks down into the net.
  {name:'crane',part:'again',often:2,see(q,c){
    const o=q.o,k=ease(-.1,1.1,q.f),back=mix(4,3.3,k)*q.wide,x=mix(q.p.x,q.m.x,k)-q.ux*back+q.nx*mix(1.6,.5,k),z=mix(q.p.z,q.m.z*.7,k)-q.uz*back+q.nz*mix(1.6,.5,k)
    c.pan(o,mix(q.b.x+q.ux*1.2,q.b.x,k),mix(.8,.7,k),mix(q.b.z,q.m.z,k*.5),q.dt,10);c.shoot(x,mix(2,2.75,k),z,o.x,o.y,o.z,46,.03,.1)}},
  // From inside the goal: the ball comes at the lens and goes by it into the net.
  {name:'keeper',part:'again',fits:q=>q.far>4.5,see(q,c){
    const o=q.o,k=ease(.1,.95,q.f);c.pan(o,mix(q.a.x,mix(q.b.x,q.m.x,.5),k),mix(1,.9,k),mix(q.a.z,mix(q.b.z,q.d.z,.4),k),q.dt,13)
    c.shoot(q.gx+q.s*.86,mix(1.2,1.5,k),-1.4*q.edge,o.x,o.y,o.z,mix(tele(max(3,q.far),3.4),57,ease(.05,.85,q.f)),-.04*q.edge*q.s,.12)}},
  // ---- The film of the best goals (reel.mjs). First the strike
  // Low before him: he sends it at the lens and past it.
  {name:'lens',part:'take',often:2,fits:q=>!q.seat,see(q,c){const o=q.o,f=mix(2.75,2.15,ease(-.55,.15,q.f))*q.close;o.e??=q.flat?q.front:q.flip;c.shoot(q.p.x+q.ux*f+q.nx*.9*o.e,.74,q.p.z+q.uz*f+q.nz*.9*o.e,mix(q.p.x,q.a.x,.6),mix(1.02,q.p.y,.4),mix(q.p.z,q.a.z,.6),46,-.07*o.e,.14)}},
  // Along with him, from the open side.
  {name:'flank',part:'take',often:2,see(q,c){const o=q.o,l=2.75*q.close,x=mix(q.p.x,q.a.x,.7),z=mix(q.p.z,q.a.z,.7);const f=q.wide>1.6?-.12:.35;c.pan(o,x+q.ux*f,mix(.85,q.p.y,.4),z+q.uz*f,q.dt,12);c.shoot(o.x+q.nx*l,mix(.95,.6,ease(-.5,.1,q.f)),o.z+q.nz*l,o.x,o.y,o.z,42,-.04,.24)}},
  // At his heels, and before him the goal.
  {name:'heel',part:'take',fits:q=>!q.flat,see(q,c){const l=mix(3,2.5,ease(-.5,.1,q.f))*q.close,e=q.o.e??=q.flip;c.shoot(q.p.x-q.ux*l+q.nx*.9*e,1.1,q.p.z-q.uz*l+q.nz*.9*e,q.p.x+q.ux*2.2,mix(.95,q.p.y,.25),q.p.z+q.uz*2.2,46,.05*e,.1)}},
  // Beside the ball, on the ground. Or, when he strikes it out of the air, beside him and a little lower.
  {name:'sole',part:'take',often:2,fits:q=>!q.hop,see(q,c){const e=q.o.e??=q.flat?q.front:q.flip,up=q.p.y>.6,l=(up?2.1:1.35)*q.close;c.shoot(q.p.x+q.nx*l*e+q.ux*(up?.7:.15),up?max(.55,q.p.y-.85):.3,q.p.z+q.nz*l*e+q.uz*(up?.7:.15),mix(q.p.x,q.a.x,.25),up?q.p.y:.3,mix(q.p.z,q.a.z,.25),up?56:44,.1*e,.2)}},
  // ---- Then its way into the net
  // After it, until the goal is there.
  {name:'ride',part:'land',often:2,see(q,c){
    const o=q.o,l=hypot(q.m.x-q.p.x,q.m.z-q.p.z)||1,vx=(q.m.x-q.p.x)/l,vz=(q.m.z-q.p.z)/l,far=min((q.b.x-q.p.x)*q.s-2.1,(q.gx-q.p.x)*q.s-2.5)/(abs(vx)||1)
    c.pan(o,q.b.x+q.s*.9,mix(q.b.y,.85,.4),q.b.z,q.dt,13);c.shoot(q.p.x+vx*far-vz*.45*q.flip,mix(.8,q.b.y+.4,.5),q.p.z+vz*far+vx*.45*q.flip,o.x,o.y,o.z,52,.06*q.flip,.1)}},
  // From inside the goal: it comes in at the lens.
  {name:'bag',part:'land',often:2,see(q,c){const o=q.o;c.pan(o,mix(q.b.x,q.d.x,.3),mix(q.b.y,.85,.4),mix(q.b.z,q.d.z,.35),q.dt,15);c.shoot(q.gx+q.s*.6,1.5,-1.35*q.edge,o.x,o.y,o.z,60,-.05*q.edge*q.s,.12)}},
  // Beside the post, close to the ground.
  {name:'stake',part:'land',often:2,see(q,c){const o=q.o;c.pan(o,mix(q.b.x,q.gx-q.s*.4,.5),mix(q.b.y,.75,.5),mix(q.b.z,q.d.z,.4),q.dt,13);c.shoot(q.gx-q.s*1.7,.5,2.9*q.edge*q.close,o.x,o.y,o.z,50,-.06*q.edge*q.s,.16)}},
  // Down from above, over the goalkeeper.
  {name:'loft',part:'land',see(q,c){const o=q.o,k=ease(.15,1.3,q.f);c.pan(o,mix(q.b.x,q.gx,.4),.6,mix(q.b.z,q.d.z,.4),q.dt,12);c.shoot(q.gx-q.s*mix(4.4,3.3,k)*q.close,mix(3.2,2.3,k),1.7*q.edge,o.x,o.y,o.z,46,.05*q.flip,.1)}},
  // ---- It is not: he has it in his arms, or it bounces away
  {name:'held',part:'held',see(q,c){
    const m=q.m,down=ease(.04,.45,q.done),l=2.9*q.wide;c.shoot(q.gx-q.s*2.6*q.wide,mix(.85,.62,down),q.d.z+q.top*mix(1.3,1.7,q.push),mix(m.x,q.d.x,.5+.4*down),mix(mix(m.y,.85,.5),max(.46,q.hd.y-.8),down),mix(mix(m.z,q.d.z,.5),q.d.z,down),42,.04*q.top*q.s,.26)}},
  // It is not over: the face of whoever sees the ball come up, and it falls to him.
  {name:'loose',part:'held',often:0,only:true,see(q,c){
    const p=q.n||q.a,o=q.o,f=(1.62-.25*q.push)*q.close;c.head(p.i,p,o.h||=point());if(o.x===undefined){const x=q.b.x-p.x,z=q.b.z-p.z,l=hypot(x,z)||1;o.x=x/l;o.z=z/l}
    c.shoot(o.h.x+o.x*f-o.z*.5*q.flip,o.h.y-.24,o.h.z+o.z*f+o.x*.5*q.flip,o.h.x,o.h.y-.04,o.h.z,36,.06*q.flip,.34,.14)}},
  // Somebody was in the way.
  {name:'blocked',part:'held',see(q,c){const o=q.o,g=q.man||q.d;o.x??=q.b.x;o.z??=q.b.z;c.shoot(o.x-q.ux*2.6+q.nx*1.9*q.close,.55,o.z-q.uz*2.6+q.nz*1.9*q.close,mix(g.x,q.b.x,.4),mix(.45,q.b.y,.5),mix(g.z,q.b.z,.4),44,.05,.2)}}
]
// Behind both goals people sit on a log. There is a gap between them at this z, on every pitch.
const SEAT=-1.7
export const BY=Object.fromEntries(VIEWS.map(v=>[v.part+' '+v.name,v]))
// Looks past somebody at the shooter: the camera is on the line x=at behind the goalkeeper, far enough to one side that he covers only the edge of the picture.
// room: how far beside him the line of sight passes. high: how many metres of the shooter the picture shows, from top to bottom.
function beyond(q,c,at,room,y,high){
  const o=q.o,d=q.d,a=q.a,k=(d.x-at)/((a.x-at)||1e-3)
  if(o.side===undefined){const z=n=>(d.z+n*room-a.z*k)/(1-k);o.side=abs(z(1))<abs(z(-1))-.1?1:abs(z(-1))<abs(z(1))-.1?-1:q.flip}
  const z=clamp((d.z+o.side*room-a.z*k)/(1-k),-2.6,2.6),far=hypot(a.x-at,a.z-z);c.shoot(at,y,z,a.x,1,a.z,tele(far,high*(q.high?1.35:1))*min(1.5,q.wide),.02*o.side,.12)
}
// The cards of one kind of view, shuffled. A card that does not fit goes back under the pack.
class Pack{
  constructor(part,roll){this.part=part;this.roll=roll;this.cards=[];this.last=''}
  fill(){const l=VIEWS.filter(v=>v.part===this.part).flatMap(v=>Array(v.often??1).fill(v)),r=this.roll;for(let i=l.length-1;i>0;i--){const j=floor(r()*(i+1));[l[i],l[j]]=[l[j],l[i]]}return l}
  /** The next card that is allowed, not the same as the last one if there is another. */
  draw(may){
    for(let turn=0;turn<2;turn++){
      if(this.cards.length<3)this.cards.push(...this.fill())
      let i=this.cards.findIndex(v=>v.name!==this.last&&may(v));if(i<0&&turn)i=this.cards.findIndex(may)
      if(i>=0){const [v]=this.cards.splice(i,1);this.last=v.name;return v}
      this.cards.push(...this.fill())
    }
    return null
  }
}
const point=()=>({x:0,y:0,z:0})
// What kind of a strike it is, as the views ask for it.
const form=u=>{const s=strikeOf(u),high=!!u.leap&&s.leap>0;return {high,flat:high&&!!s.floor,seat:!high&&s.floor==='seat',back:!!s.back,hop:!!s.hop}}
export class Montage{
  constructor(director){
    this.director=director;this.roll=dice(Date.now()%1e6);this.packs={}
    this.q={ha:point(),hd:point(),m:point(),p:point(),o:{}}
    // For tools: {part: name} or a list of names, the first one that is found for a part is taken.
    this.want=null;this.gone=new Set()
  }
  /** A new shot begins. */
  open(u){this.u=u;this.view=null;this.part='';this.n=0;this.cuts=0;this.since=0;this.hitAt=0;this.done=!!u.sure&&u.t>u.beat[0]+.1}
  /** The next card for a part. */
  deal(part){
    const q=this.q,me=q.me,may=v=>(v.me===undefined||v.me===me)&&(v.air===undefined||v.air===q.high)&&(!v.fits||v.fits(q))&&this.roomFor(v)
    const asked=this.want&&VIEWS.find(v=>v.part===part&&[].concat(this.want).includes(v.name)&&(v.me===undefined||v.me===me));if(asked)return asked
    return (this.packs[part]||=new Pack(part,()=>this.roll())).draw(may)||VIEWS.find(v=>v.part===part&&(v.me===undefined||v.me===me)&&(v.air===undefined||v.air===q.high))
  }
  // Whether the camera would stand where it can: tried out before the cut.
  roomFor(v){
    if(v.deep||v.rides||['net','again','take','land'].includes(v.part))return true
    const q=this.q,c=this.trial||={director:this.director,pan(o,x,y,z){o.x=x;o.y=y;o.z=z},shoot(x,y,z,tx,ty,tz){this.x=x;this.z=z;this.tx=tx;this.tz=tz},both(a){this.shoot(a.x,a.y,a.z,a.tx,a.ty,a.tz)}},keep={o:q.o,age:q.age,push:q.push,grow:q.grow};Object.assign(q,{o:{},age:0,push:0,grow:0});v.see(q,c);Object.assign(q,keep)
    const D=this.director;return D.outside(c.x,c.z)<.45&&(abs(c.x)>X||D.behind(c.x,c.z,c.tx,c.tz)<.3)
  }
  /** The replay. r: {replay, u: the scene it was, first: whether it begins now}. see: the shape of the picture. */
  again(r,dt,see){
    const q=this.q,D=this.director,R=r.replay,g=R.rigs,u=r.u,[a,d]=[g[u.a],g[u.d]];if(r.first){
      r.first=false;this.u=u;this.part='';q.flip=this.roll()<.5?-1:1
      // Of a goal that lies further back the places of the last scene say nothing.
      if(u.at){q.s=sign(u.at.x)||1;q.gx=q.s*X;Object.assign(q.m,u.at);q.edge=sign(q.m.z)||1;q.p.x=u.pb.x1;q.p.z=u.pb.z1;q.p.y=u.leap?u.y1:.14}
    }
    // The film cuts as soon as the ball is on its way.
    const part=!r.film?'again':R.t<u.beat[0]+.17?'take':'land';if(part!==this.part){this.part=part;this.view=null;q.o={};this.gone.clear()}
    Object.assign(q,form(u),{u,a,d,b:R.b,dt,wide:see<1?1.12/see:max(1,1.5/see),t:R.t,k:clamp(R.age/R.seconds,0,1),f:(R.t-u.beat[0])/(u.beat[1]-u.beat[0]||1),man:null});q.close=min(1.32,q.wide)
    if(!this.view){const x=q.gx-q.p.x,z=q.m.z*.5-q.p.z,l=hypot(x,z)||1,n=sign(x)||1;q.ux=x/l;q.uz=z/l;q.nx=-q.uz*n;q.nz=q.ux*n;q.front=-footOf(u)*n;q.far=abs(q.gx-q.p.x);this.view=this.deal(part);D.tell('cut',part)}
    this.view.see(q,this);const p=D.at,m=D.room;p.x=clamp(p.x,-m.x,m.x);p.z=clamp(p.z,-m.far,m.near);p.y=max(.2,p.y);D.over()
  }
  // Somebody pans the camera: it follows, a little late.
  pan(o,x,y,z,dt,quick){const k=o.x===undefined?1:1-exp(-dt*quick);o.x=mix(o.x??x,x,k);o.y=mix(o.y??y,y,k);o.z=mix(o.z??z,z,k)}
  /** Which part it is now, and how long that part is in seconds. The parts follow from the clock of the scene, so on both sides of an online match too. */
  now(u,me){
    if(showy(u))return 'trick'
    // Somebody is in a hurry: no more cuts until it is decided.
    if(u.hurry&&u.done<0&&this.view)return this.part
    if(u.done>=0){const t=u.t-u.done;if(u.done&&t<.1&&this.view)return this.part;return u.out==='goal'?t<.62?'net':'joy':'held'}
    if(me){
      if(!u.struck)return 'open'
      if(!u.sure||u.t-u.beat[0]<HIT)return 'hit'
      return left(u,1)>SAVE+LEAST*(this.part==='fly'?0:1)?'fly':'save'
    }
    // With no time for a proper cut before it, it begins with the press.
    if(!u.struck)return left(u,0)-PRESS>(this.part==='open'?0:LEAST)&&!(u.pre&&this.part!=='open')?'open':'press'
    if(!u.sure||u.block)return 'press'
    if(!this.hitAt)this.hitAt=u.t
    if(u.t-this.hitAt<HIT&&left(u,1)>GLOVE*.6)return 'hit'
    return left(u,1)>GLOVE+(this.part==='fly'?0:LEAST)||this.part==='fly'&&this.since<LEAST?'fly':'glove'
  }
  /** One picture. Returns whether it is a cut. */
  frame(u,game,a,d,me,wide,dt){
    const q=this.q,D=this.director,s=a.dir,b=game.b,calm=D.calm;if(this.u?.id!==u.id)this.open(u);this.u=u
    const [y0,,y1]=D.bands();Object.assign(q,{u,a,d,b,me,s,dt,wide,pairs:!!D.stage?.pair&&!D.stage.plain&&!calm,span:(D.camera?.aspect||1.6)/max(.1,(y1-y0)/2),close:min(1.32,wide),gx:s*X,man:u.man>=0?game.players[u.man]:null,n:u.again?game.players[u.again.p]:null,...form(u),done:u.done>0?u.t-u.done:0,go:clamp((u.t-(u.pre?u.pre.to:u.from))/((me&&u.struck?u.beat[1]:u.beat[0])-(u.pre?u.pre.to:u.from)||1),0,1.2)})
    let ux=q.gx-a.x,uz=-a.z*.8;const l=hypot(ux,uz)||1;q.ux=ux/=l;q.uz=uz/=l;q.far=abs(q.gx-a.x);const n=sign(ux)||1;q.nx=-uz*n;q.nz=ux*n;q.front=-footOf(u)*n
    const face=hypot(u.nx,u.nz)||0;q.fx=face?u.nx/face:ux;q.fz=face?u.nz/face:uz
    // Some shots leave him looking another way when they are over.
    if(!u.sure){q.jx=q.fx;q.jz=q.fz}else if(!this.done){const t=Math.atan2(q.fx,q.fz)+(u.pb&&strikeOf(u).turn?spun(strikeOf(u),9)*footOf(u):0);q.jx=Math.sin(t);q.jz=Math.cos(t)}
    q.low=+q.seat
    if(u.at)Object.assign(q.m,u.at);else{q.m.x=q.gx-s*.5;q.m.y=.9;q.m.z=(u.side||0)*1.1}q.edge=sign(q.m.z)||1;q.top=SAVES.get(u.save)?.by==='foot'?-q.edge:q.edge
    if(!u.struck||!this.p){const w=u.pb;q.p.x=w?w.x1:b.x;q.p.z=w?w.z1:b.z;q.p.y=u.leap?u.y1:.14}
    const v=hypot(b.vx,b.vz);if(u.struck&&v>2&&u.done<0){q.vx=b.vx/v;q.vz=b.vz/v}else if(!u.struck||q.vx===undefined){q.vx=ux;q.vz=uz}const w=sign(q.vx)||1;q.wx=-q.vz*w;q.wz=q.vx*w
    // Where a ball comes from that he strikes on its way.
    if(!u.struck){const x=(u.pb?u.pb.x:b.x)-q.p.x,z=(u.pb?u.pb.z:b.z)-q.p.z,l=hypot(x,z)||1;q.ex=x/l;q.ez=z/l}
    this.head(u.a,a,q.ha);this.head(u.d,d,q.hd)
    // The strike. How well the computer has struck his is not told.
    if(u.struck&&u.sure&&!this.done){this.done=true;if(u.done<0)D.impact(u.human[0]?{perfect:2,good:1}[mark(u,0)]||0:1,q.p.x,q.p.y,q.p.z)}
    // What comes now.
    const part=this.now(u,me),since=this.since;let cut=false
    if(part!==this.part){cut=true;this.lay(part,u)}
    else if(this.n+1<this.lengths.length&&this.since>=this.lengths[this.n]&&(!u.hurry||part==='held')){this.n++;cut=true}
    if(calm&&cut&&this.view&&part!=='trick'&&!['press','glove','save','net','held'].includes(part))cut=false,this.lengths=[9],this.n=0,this.since=since
    if(cut){
      q.first=!this.cuts;q.flip=this.roll()<.5?-1:1;q.fan=this.nearest(q);const next=calm&&part==='trick'?BY['trick stage']:calm&&!this.view&&part==='open'?BY[me?'open windup':q.high?'press leap':'press behind']:this.deal(part)
      // The own goalkeeper stays in the picture when it is over, and what is about to be pressed is not cut into two.
      if(part==='held'&&me||!next)cut=!this.view;if(part==='held'&&this.n&&u.again){this.view=BY['held loose'];cut=true}else if(u.block&&part==='held'){this.view=BY['held blocked'];cut=true}else if(cut)this.view=next
      if(cut){this.since=0;this.cuts++;q.o={};this.t0=u.t;this.gone.clear()}
    }
    this.part=part;q.age=this.since;q.push=1-exp(-this.since*1.7);q.grow=clamp((u.t-(this.t0||0))/1.1,0,1.4);this.since+=dt
    this.view.see(q,this);if(this.view.rides&&!calm)D.lines=max(D.lines,.5)
    return cut
  }
  // How many cuts a part gets, and how long each of them is.
  lay(part,u){
    const T=part==='trick'?u.pre.to-u.t:part==='open'?q0(u,this.q.me):part==='fly'?left(u,1)-(this.q.me?SAVE:GLOVE):part==='joy'?9:9
    const n=part==='held'&&u.again?0:part==='trick'?clamp(floor(T/.52),1,3):part==='open'||part==='fly'?clamp(floor(T/(part==='fly'?.4:.46)),1,3):1;this.n=0;this.since=0;this.lengths=n?Array(n).fill(T/n):[.36,9]
  }
  /** The middle of somebody's head. Without pictures (tests) it is where it is when he stands. */
  head(i,p,out){const D=this.director;if(D.head)D.head(i,out);else{out.x=p.x;out.y=1.62;out.z=p.z}}
  // Somebody who watches from near this goal, and not alone: {x,y,z} and the way from there to the pitch. The goal does not stand in between.
  nearest(q){
    const all=this.director.fans;if(!all?.length)return null;let best=null,least=Infinity
    for(const f of all){
      const side=abs(f.z)>Z,far=hypot(f.x-q.gx,f.z*.6);if(far>13||f.y>.6||!side&&abs(f.z)<4||side&&f.z>0||f.z<-Z-2.4)continue
      const c=far*.35+4*this.roll()-min(4,all.filter(o=>o!==f&&hypot(o.x-f.x,o.z-f.z)<1.7).length)*1.5;if(c<least){least=c;best=f}
    }
    if(!best)return null;const side=abs(best.z)>Z;return {x:best.x,y:best.y||0,z:best.z,dx:side?0:-sign(best.x),dz:side?-sign(best.z):0}
  }
  /** Whether somebody would only be in the way of this view: large before the lens, or before what it is about. Until the next cut he is left out, then nobody pops up. c: the lens, to: where it looks. */
  hides(p,i,c,to){
    const v=this.view,q=this.q,u=this.u,x=p.x-c.x,z=p.z-c.z,near=hypot(x,z);if(!v)return false
    if(i===u.a||i===u.d||i===u.man){
      // Those whom it is about stay, but nobody right before the lens who is not meant.
      const who=i===u.a?'a':i===u.d?'d':'m';return near<(v.part==='joy'&&v.name==='crowd'?2.4:.55)&&!v.see.close?.includes(who)
    }
    const gone=this.gone;if(gone.has(i))return true
    if(this.director.two)return this.director.two.some(e=>hypot(p.x-e.x,p.z-e.z)<1.5)
    const dx=to.x-c.x,dz=to.z-c.z,far=hypot(dx,dz)||1,k=(x*dx+z*dz)/(far*far),off=hypot(x-dx*k,z-dz*k);let hide=near<2.1||k>-.1&&k<1.04&&off<(k<.72?.4+k*far*.5:.5+k*.6)
    // The lens flies along with the ball: nobody stands on its way.
    if(v.rides&&!hide){const w=q.m,ex=w.x-c.x,ez=w.z-c.z,l=ex*ex+ez*ez||1,n=clamp((x*ex+z*ez)/l,0,1);hide=hypot(x-ex*n,z-ez*n)<1.7}
    if(hide)gone.add(i);return hide
  }
  /** Two faces instead of one picture: the upper and the lower one, each {x,y,z,tx,ty,tz,roll,side}. */
  both(a,b,fov,soft,near){this.shoot(a.x,a.y,a.z,a.tx,a.ty,a.tz,fov,0,soft,near);this.director.two=[a,b]}
  shoot(x,y,z,tx,ty,tz,fov,roll=0,soft=.3,near=0){const D=this.director;D.at.set(x,y,z);D.to.set(tx,ty,tz);D.fov=fov;D.roll=roll;D.soft=soft;D.sharpAt=hypot(x-tx,y-ty,z-tz)-near}
}
// Seconds until the press of the shooter becomes the thing to see, or until the other one strikes.
const q0=(u,me)=>me?max(.05,left(u,0)):left(u,0)-PRESS
