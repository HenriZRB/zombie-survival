// Entrées : tactile (un doigt = un pointeur), clavier et souris. L'interface bascule selon ce qu'on touche.
import { CAMERA } from '../config.js';

const LOOK = new Set(['fire', 'jump', 'aim', 'b:place', 'b:turn']);
export class Input {
  constructor(root, ui, onMode, ptr) {
    this.root = root; this.ui = ui; this.onMode = onMode; this.ptr = ptr; this.keys = new Set(); this.jumpQ = 0; this.fire = false; this.fireQ = 0; this.aim = false; this.lookX = 0; this.lookY = 0; this.joy = null; this.btn = new Map(); this.sens = 1; this.enabled = false; this.locked = false; this.actions = {}; this.slow = 1; this.note = 'none yet'; this.looks = new Map(); this.pinch = 0; this.zoomQ = 1;
    const o = { passive: false }, on = (t, e, f) => { t.addEventListener(e, f, o); (this.off || (this.off = [])).push(() => t.removeEventListener(e, f, o)); };
    ptr.on(p => this.claim(p)); on(window, 'mousemove', e => { if (this.enabled && this.locked) this.look(e.movementX, e.movementY, CAMERA.mouseSpeed); }); on(window, 'blur', () => this.reset());
    on(window, 'keydown', e => this.key(e, true)); on(window, 'keyup', e => this.key(e, false)); on(root, 'wheel', e => { if (!this.enabled || this.free(e)) return; if (e.ctrlKey || e.altKey) this.zoomQ *= Math.exp(Math.max(-60, Math.min(60, e.deltaY)) * 0.006); else this.actions.wheel?.(Math.sign(e.deltaY)); });
    for (const t of ['contextmenu', 'selectstart', 'dragstart', 'gesturestart', 'gesturechange', 'dblclick']) on(document, t, e => { if (!this.free(e)) e.preventDefault(); });
    on(document, 'touchmove', e => { if (!this.free(e) && e.cancelable) e.preventDefault(); }); on(document, 'wheel', e => { if (e.ctrlKey || !this.free(e)) e.preventDefault(); });
    on(document, 'pointerlockchange', () => { const l = document.pointerLockElement === root; if (this.locked && !l && this.enabled && !this.leaving) this.actions.pause?.(); this.locked = l; this.leaving = false; if (!l) { this.fire = false; } });
  }
  free(e) { return e.target?.closest?.('.scroll,textarea,input'); }
  mode(m) { if (this.cur !== m) { this.cur = m; this.reset(); this.onMode(m); } }
  reset() { this.keys.clear(); this.joy = null; for (const b of this.btn.values()) b.el.classList.remove('on'); this.btn.clear(); this.fire = false; this.fireQ = 0; this.aim = false; this.looks.clear(); this.pinch = 0; this.ui.joystick(null); }
  lock() { if (this.locked || !this.root.requestPointerLock) return; try { const p = this.root.requestPointerLock(); p?.catch?.(() => { this.noLock = true; }); } catch { this.noLock = true; } }
  unlock() { if (this.locked) { this.leaving = true; try { document.exitPointerLock(); } catch { /* rien */ } } }

  press(k, v) { if (k === 'fire') { this.fire = v; if (v) this.fireQ = 1; } else if (!v) return; else if (k === 'jump') this.jumpQ = 1; else if (k === 'c:gas' || k === 'c:brake' || k === 'c:hand') return; else if (k === 'aim') this.aim = !this.aim; else this.actions.tap?.(k); }
  // bouton sous le doigt, d'après sa place réelle à l'écran, avec une marge : aucun autre élément ne peut le masquer
  hit(x, y) { const u = this.ui.hud?.u || 1; let best = null, bd = 1e9; for (const el of this.root.querySelectorAll('.hud [data-k]')) { if (el.classList.contains('act') && !el.classList.contains('vu')) continue; const r = el.getBoundingClientRect(); if (!r.width || !r.height) continue; const cx = r.left + r.width / 2, cy = r.top + r.height / 2, d = Math.hypot(Math.max(Math.abs(x - cx) - r.width / 2, 0), Math.max(Math.abs(y - cy) - r.height / 2, 0)); if (d > (el.classList.contains('rb') ? 12 : el.dataset.k === 'reload' ? 16 : 5) * u) continue; const s = d * 3 + Math.hypot(x - cx, y - cy) * 0.25; if (s < bd) { bd = s; best = el; } } return best; }
  claim(p) {
    const T = p.target; if (T?.closest?.('button,input,textarea,.voile,.test,.gal,.inv,.carte,.tourne')) return null;
    if (p.kind === 'pc') {
      this.mode('pc'); if (!this.enabled) return null; const el = this.locked ? null : this.hit(p.x, p.y), k = el?.dataset.k; if (k && p.button === 0) return this.button(p, k, el);
      if (!this.locked && !this.noLock) { this.lock(); if (this.root.requestPointerLock) return () => {}; } if (p.button === 2) { this.aim = true; return t => { if (t === 'up') this.aim = false; }; } if (p.button !== 0) return () => {}; this.fire = true; this.fireQ = 1; return (t, q) => { if (t === 'up') this.fire = false; else if (!this.locked) this.look(q.x - q.px, q.y - q.py, CAMERA.mouseSpeed * 1.6); };
    }
    this.mode('tel'); this.note = `${Math.round(p.x)}, ${Math.round(p.y)}`; if (!this.enabled) return () => {}; const W = innerWidth, H = innerHeight, el = this.hit(p.x, p.y); if (el) { this.note += ' ' + el.dataset.k; return this.button(p, el.dataset.k, el); }
    if (!this.joy && p.x < W * (W > H ? 0.42 : 0.5) && p.y > H * 0.22) { const R = this.ui.joyR, j = this.joy = { x0: Math.max(R * 1.05, p.x), y0: Math.min(H - R * 1.05, p.y), x: p.x, y: p.y, p, t0: p.t0 }; this.note += ' joystick'; this.ui.joystick(j, 0, 0); return (t, q) => { if (j.look) return this.lookBy(t, q); if (this.joy !== j) return; if (t === 'up') { this.joy = null; this.ui.joystick(null); } else { j.x = q.x; j.y = q.y; } }; }
    this.note += ' look'; this.looks.set(p.id, p); this.pinch = 0; return (t, q) => this.lookBy(t, q);
  }
  // un doigt tourne la vue ; deux doigts qui s'écartent ou se rapprochent règlent la distance de la caméra
  lookBy(t, q) {
    const L = this.looks; if (t === 'up') { L.delete(q.id); this.pinch = 0; return; } if (!this.enabled) return; const j = this.joy;
    // une main de chaque côté : les deux doigts se posent ensemble et partent en sens opposés, c'est un pincement et non le joystick
    if (j && L.size === 1 && Math.abs(q.t0 - j.t0) < 260 && performance.now() - Math.max(q.t0, j.t0) < 420) { const a = j.p, ax = a.x - a.x0, ay = a.y - a.y0, bx = q.x - q.x0, by = q.y - q.y0, la = Math.hypot(ax, ay), lb = Math.hypot(bx, by); if (la > 12 && lb > 12 && (ax * bx + ay * by) / (la * lb) < -0.6 && Math.abs(Math.hypot(a.x - q.x, a.y - q.y) - Math.hypot(a.x0 - q.x0, a.y0 - q.y0)) > 0.7 * (la + lb)) { j.look = true; this.joy = null; this.ui.joystick(null); L.set(a.id, a); this.pinch = 0; } }
    if (L.size < 2) { this.turn(q); return; } const [a, b] = [...L.values()], d = Math.max(24, Math.hypot(a.x - b.x, a.y - b.y)); if (this.pinch > 0) this.zoomQ *= this.pinch / d; this.pinch = d;
  }
  button(p, k, el) { const b = { k, el }; this.btn.set(p.id, b); el.classList.add('on'); const t0 = performance.now(); this.press(k, true); return (t, q) => { if (t === 'move') { if (LOOK.has(k) && this.enabled) this.turn(q); return; } if (this.btn.get(p.id) === b) { this.btn.delete(p.id); this.press(k, false); } setTimeout(() => { if (![...this.btn.values()].some(c => c.el === el)) el.classList.remove('on'); }, Math.max(0, 110 - (performance.now() - t0))); }; }
  turn(q) { const k = 844 / Math.max(innerWidth, innerHeight); this.look((q.x - q.px) * k, (q.y - q.py) * k, CAMERA.touchSpeed); }
  look(dx, dy, s) { this.lookX += dx * s * this.sens * this.slow; this.lookY += dy * s * this.sens * this.slow; }
  key(e, d) {
    if (this.free(e)) return; const c = e.code; if (d && !e.repeat && !e.metaKey && !e.ctrlKey) this.mode('pc');
    const L = e.key.length === 1 ? e.key.toLowerCase() : e.key, D = /^Digit[1-5]$/.test(c) ? c.slice(5) : L; if (d && !e.repeat && !e.ctrlKey && !e.metaKey && this.actions[D] && this.actions[D]() !== false) { e.preventDefault(); return; }
    if (d && !e.repeat && e.key === 'Escape') { e.preventDefault(); this.actions.pause?.(); return; }
    if (['KeyW', 'KeyA', 'KeyS', 'KeyD', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'ShiftLeft', 'ShiftRight', 'Space'].includes(c)) { if (this.enabled) e.preventDefault(); if (d) { if (c === 'Space' && !e.repeat) this.jumpQ = 1; this.keys.add(c); } else this.keys.delete(c); }
  }
  // direction voulue dans le repère de l'écran : x à droite, y vers l'avant
  poll() {
    const K = this.keys, h = (a, b) => K.has(a) || K.has(b); let x = 0, y = 0, run = false;
    if (this.joy) { // on n'avance que tant que le doigt est posé ; pousser au-delà de l'anneau fait courir
      const j = this.joy, R = this.ui.joyR; let dx = j.x - j.x0, dy = j.y - j.y0, l = Math.hypot(dx, dy); if (l > R * 1.7) { const k = (l - R * 1.7) / l; j.x0 += dx * k; j.y0 += dy * k; dx = j.x - j.x0; dy = j.y - j.y0; l = R * 1.7; } const m = Math.min(1, l / R), dead = 0.14; if (m > dead) { const s = (m - dead) / (1 - dead); x = dx / l * s; y = -dy / l * s; run = l > R * 1.26; } this.ui.joystick(j, dx / R, dy / R, run); }
    else { x = (h('KeyD', 'ArrowRight') ? 1 : 0) - (h('KeyA', 'ArrowLeft') ? 1 : 0); y = (h('KeyW', 'ArrowUp') ? 1 : 0) - (h('KeyS', 'ArrowDown') ? 1 : 0); const l = Math.hypot(x, y); if (l > 1) { x /= l; y /= l; } run = h('ShiftLeft', 'ShiftRight') && l > 0; }
    let held = K.has('Space'); const pd = this.pd || (this.pd = { gas: false, brake: false, hand: false }); pd.gas = pd.brake = false; pd.hand = held; for (const b of this.btn.values()) if (b.k === 'jump') held = true; else if (b.k[0] === 'c' && b.k[1] === ':') pd[b.k.slice(2)] = true; const o = { x, y, run, held, jump: this.jumpQ > 0, fire: this.fire, tap: this.fireQ > 0, aim: this.aim, lx: this.lookX, ly: this.lookY, zoom: this.zoomQ, pedals: pd }; this.zoomQ = 1; this.jumpQ = this.fireQ = 0; this.lookX = this.lookY = 0; return o;
  }
  dispose() { for (const f of this.off) f(); }
}
