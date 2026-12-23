export default [
  () => { const g = __rz; g.T.step(40); g.T.draw(3); return { p: [g.p.x, g.p.y, g.p.z], tris: g.pipe.r.info.render.triangles, calls: g.pipe.r.info.render.calls }; },
  () => { const g = __rz; g.T.joy(0, 1.3); g.T.step(70); g.T.draw(2); return { v: g.body.speed, sprint: g.body.sprint }; },
  () => { const g = __rz; g.T.joy(0.8, 0.1); g.T.step(50); g.T.draw(2); return { v: g.body.speed }; },
  () => { const g = __rz; g.T.joy(0, 0); g.input.aim = true; g.cbt.select(0); g.T.step(70); g.T.draw(2); return { ads: g.cbt.ads, id: g.cbt.v.id }; },
  () => { const g = __rz; g.input.fire = true; g.T.step(13); g.input.fire = false; g.T.draw(1); return { m: g.cbt.slot.m }; },
  () => { const g = __rz; g.input.aim = false; g.cbt.reload(); g.T.step(70); g.T.draw(2); return { rel: !!g.hand.rel }; },
];
