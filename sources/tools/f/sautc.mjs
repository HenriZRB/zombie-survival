const S = `const g = __rz; g.fauna.max = 0; g.input.mode('tel'); window.PAD = window.PAD || { x: 0, y: 0, run: false }; if (!window.__pp) { window.__pp = g.input.poll.bind(g.input); g.input.poll = () => Object.assign(__pp(), { x: PAD.x, y: PAD.y, run: PAD.run, aim: !!PAD.aim, fire: false }); }`;
export const init = new Function(S + `; g.body.place(-958, 905); g.cam.yaw = 0; g.body.yaw = Math.PI; g.cam.first = true; g.actor.anim.first = true; g.sim(20); PAD.y = 1; PAD.run = true; g.sim(200); g.jumpQ = true; return [g.body.speed, g.err];`);
export const step = new Function('i', S + `; `);
