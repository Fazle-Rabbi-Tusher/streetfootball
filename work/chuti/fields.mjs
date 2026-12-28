// Chuti: where the match is played. Every field brings its measurements, its ground, its scenery and its crowd in a file
// of its own (the para's are in ground.mjs, set.mjs and life.mjs), and is only built the first time somebody goes there.
import { GG } from './gg.mjs';
(function () {
  const F = GG.F, T = GG.terrain;
  const FD = GG.fields = { list: {}, cur: null, ours: null };

  // def: { id, size: { … see GG.F }, terrain: { … see GG.terrain.use }, ground: { … see soilMat and grass in ground.mjs },
  //   build: f(kit) or [f, f, …], art: () => canvas, people: f(add, tools), update(dt): whatever moves,
  //   shade: how much of the big trees' shade falls on it (0..1), loose: six colours for what the wind carries, near: see S.steps in set.mjs, seed }
  FD.reg = function (def) { return (FD.list[def.id] = Object.assign({ shade: 0, size: {} }, def)); };
  // the gap in the para's far wall is where the tea stall stands; no other field has it
  FD.reg(Object.assign({ id: 'para', shade: 1, size: { STALL_X0: 3.4, STALL_X1: 7.8 } }, GG.set.para, { soil: () => GG.ground.makePara(), crowdOf: d => GG.life.makePara(d) }));

  // Its measurements and its ground come into force. However large it was made in Chuti, the lines and the goals are those of our match (FD.ours, see pitch.mjs).
  function measure(d) { F.use(Object.assign({ STALL_X0: 99, STALL_X1: 99 }, d.size, FD.ours)); T.use(d.terrain || {}); }
  FD.use = function (d) { FD.cur = d; measure(d); show(d); };
  function show(d) { GG.ground.use(d._ground); GG.set.use(d.scenery); GG.life.use(d.crowd); GG.wfx.scraps(d.loose); GG.gfx.uni.uGoboP.value.w = d.shade; if (d.enter) d.enter(); rest(d); }
  // A phone has little room: the streets nobody plays in leave the graphics chip. They come back by themselves as soon as they are drawn again.
  function rest(d) {
    if (!GG.gfx.held) return;
    for (const id in FD.list) { const q = FD.list[id]; if (q === d || !q.ready) continue; for (const c of [q.scenery, q.crowd]) c.root.traverse(o => { if (o.geometry) o.geometry.dispose(); }); if (q.scenery.map) q.scenery.map.dispose(); }
  }
  FD.rest = () => rest(null);

  // What there is to do to go to a field, a list of jobs (pieces.mjs). The first visit has to build it.
  FD.steps = function (id) {
    const d = FD.list[id]; if (d.ready) return [() => FD.use(d)];
    return [function* () { FD.cur = d; measure(d); d._ground = yield* d.soil ? d.soil() : GG.ground.make(d); }].concat(GG.set.steps(d), [
      () => { GG.gfx.scene.add(d.scenery.root); return d.crowdOf ? d.crowdOf(d) : GG.life.make(d); },
      () => { show(d); d.ready = true; }]);
  };
})();
