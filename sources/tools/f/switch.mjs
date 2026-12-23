export const init = () => { const g = __rz; g.fauna.max = 0; g.hour = 11; for (const k of ['pompe']) g.gain([k, 1], true); g.sim(30); g.cbt.select(0); return g.cbt.v?.id; };
