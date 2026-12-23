// Sauvegarde locale versionnée, protégée : le jeu tourne même si le stockage est refusé.
import { VERSION } from '../config.js';
const KEY = 'rpg-zombie.partie', OPT = 'rpg-zombie.options'; let mem = {};
const get = k => { try { const v = localStorage.getItem(k); if (v !== null) return v; } catch { /* stockage refusé */ } return mem[k] ?? null; };
const set = (k, v) => { mem[k] = v; try { localStorage.setItem(k, v); return true; } catch { return false; } };
const num = (v, d, a, b) => typeof v === 'number' && Number.isFinite(v) ? Math.min(b, Math.max(a, v)) : d;

// remet d'aplomb une sauvegarde de n'importe quelle version connue
export function migrate(s) { if (!s || typeof s !== 'object' || !(s.v >= 1)) return null; if (s.v > VERSION || s.v < 3) return null; const p = s.p || {}; return { v: VERSION, town: s.town ? 1 : 0, seed: num(s.seed, 1, 0, 4294967295), day: num(s.day, 1, 1, 1e6), hour: num(s.hour, 8, 0, 24), p: { x: num(p.x, -1180, -1512, 1512), y: num(p.y, 0, -20, 400), z: num(p.z, 1150, -1512, 1512), yaw: num(p.yaw, 0, -10, 10) }, cam: { yaw: num(s.cam?.yaw, 0, -10, 10), pitch: num(s.cam?.pitch, 0.1, -1.2, 1.2) }, bag: s.bag && typeof s.bag === 'object' ? s.bag : null, life: s.life && typeof s.life === 'object' ? s.life : null, pal: s.pal && typeof s.pal === 'object' ? s.pal : null, seen: Array.isArray(s.seen) ? s.seen.filter(x => typeof x === 'string').slice(0, 200) : [], world: s.world && typeof s.world === 'object' ? s.world : {} }; }
export const loadGame = () => { try { return migrate(JSON.parse(get(KEY))); } catch { return null; } };
export const saveGame = s => set(KEY, JSON.stringify({ ...s, v: VERSION }));
export const clearGame = () => { delete mem[KEY]; try { localStorage.removeItem(KEY); } catch { /* rien */ } };
export const loadOptions = () => { try { const o = JSON.parse(get(OPT)) || {}; return { quality: ['auto', 'tel', 'hd', 'moyen', 'ultra'].includes(o.quality) ? o.quality : 'auto', sens: num(o.sens, 1, 0.2, 3), shake: o.shake !== false, lens: o.lens !== false, vol: num(o.vol, 0.8, 0, 1), view: num(o.view, 4.2, 0, 16) }; } catch { return { quality: 'auto', sens: 1, shake: true, lens: true, vol: 0.8, view: 4.2 }; } };
export const saveOptions = o => set(OPT, JSON.stringify(o));

const sum = t => { let h = 2166136261; for (let i = 0; i < t.length; i++) h = Math.imul(h ^ t.charCodeAt(i), 16777619); return (h >>> 0).toString(36); };
export function exportText(s) { const t = JSON.stringify({ ...s, v: VERSION }), b = btoa(unescape(encodeURIComponent(t))); return `RPGZ1.${sum(b)}.${b}`; }
export function importText(t) { const m = String(t).replace(/\s+/g, '').match(/RPGZ1\.([a-z0-9]+)\.([A-Za-z0-9+/=]+)/); if (!m) return { error: 'This text is not an exported game.' }; if (sum(m[2]) !== m[1]) return { error: 'The text is incomplete: copy all of it.' }; try { const s = migrate(JSON.parse(decodeURIComponent(escape(atob(m[2]))))); return s ? { save: s } : { error: 'This game comes from a newer version.' }; } catch { return { error: 'The text is damaged.' }; } }
