globalThis.document = undefined;
const t0 = performance.now(); const m = await import('/home/claude/rpgz/src/models/soldier.js'); const t1 = performance.now();
for (const d of [0, 1]) { const a = performance.now(), g = m.buildCharacter(d), b = g.userData.bags; let bad = 0; const p = g.attributes.position.array; for (const v of p) if (!Number.isFinite(v)) bad++; g.computeBoundingBox(); console.log('detail', d, 'ms', (performance.now() - a).toFixed(0), 'tris', b.map(q => q.map(x => x.index.count / 3)), 'sommets', p.length / 3, 'invalides', bad, JSON.stringify(g.boundingBox)); }
