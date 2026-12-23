// Doigts et souris réunis en un seul flux. On écoute les évènements tactiles et ceux de la souris, pas les « Pointer Events » :
// sur iPhone ce sont les plus sûrs avec plusieurs doigts, et chaque bouton de souris est vu, même si un autre est déjà enfoncé.
// Un abonné qui s'empare d'un appui renvoie une fonction (type, p) appelée pour ce doigt jusqu'à ce qu'il se lève.
const each = (l, f) => { for (let i = 0; i < (l ? l.length : 0); i++) f(l[i]); };
export class Pointers {
  constructor() {
    this.live = new Map(); this.subs = []; this.seen = new WeakSet(); this.lastTouch = -1e9; this.shift = 0; this.count = 0;
    const O = { passive: false, capture: true }, W = window, start = e => this.start(e), move = e => this.move(e), end = e => this.stop(e, false), out = e => this.stop(e, true); this.h = { move, end, out };
    W.addEventListener('touchstart', start, O); W.addEventListener('touchmove', move, O); W.addEventListener('touchend', end, O); W.addEventListener('touchcancel', out, O);
    const old = () => performance.now() - this.lastTouch < 900; // souris simulée après un toucher : ignorée
    W.addEventListener('mousedown', e => { if (old()) return; if (this.open({ id: 'm' + e.button, x: e.clientX, y: e.clientY, target: e.target, kind: 'pc', button: e.button, e })) e.preventDefault(); }, O);
    W.addEventListener('mousemove', e => { if (old()) return; for (const p of this.live.values()) if (p.kind === 'pc') this.feed(p, e.clientX, e.clientY, e); }, O);
    W.addEventListener('mouseup', e => { if (!old()) this.close('m' + e.button, false, e.clientX, e.clientY, e); }, O);
    W.addEventListener('blur', () => this.clear()); document.addEventListener('visibilitychange', () => { if (document.hidden) this.clear(); });
    const fix = () => { this.settle(); for (const t of [60, 250, 600, 1200]) setTimeout(() => this.settle(), t); }; for (const [t, k] of [[W, 'resize'], [W, 'orientationchange'], [W, 'pageshow'], [W, 'scroll'], [W.visualViewport, 'resize'], [W.visualViewport, 'scroll']]) t?.addEventListener(k, k === 'scroll' ? () => this.settle() : fix, { passive: true }); setInterval(() => this.settle(), 400);
  }
  // Défaut d'iOS : après une rotation, l'appli de l'écran d'accueil garde la page décalée de la hauteur de la barre d'état (-59 à -62 px).
  // L'image est en place mais les touchers tombent plus haut. On remet la page à zéro, et on corrige l'appui en cours.
  off() { return Math.min(0, window.scrollY || 0, window.visualViewport?.offsetTop || 0); }
  settle() { const y = window.scrollY || 0, x = window.scrollX || 0, o = this.off(); if (o < 0 || ((x || y) && !/^(TEXTAREA|INPUT)$/.test(document.activeElement?.tagName || ''))) { if (o < 0) this.shift = o; window.scrollTo(0, 0); } }
  on(f) { this.subs.push(f); }
  open(p) { p.x0 = p.px = p.x; p.y0 = p.py = p.y; p.t0 = performance.now(); if (this.live.has(p.id)) this.close(p.id, true); for (const s of this.subs) { const f = s(p); if (f) { p.f = f; this.live.set(p.id, p); return true; } } return false; }
  feed(p, x, y, e) { p.px = p.x; p.py = p.y; p.x = x; p.y = y; p.e = e; p.f('move', p); }
  close(id, cancel, x, y, e) { const p = this.live.get(id); if (!p) return; this.live.delete(id); if (p.el) for (const [t, f] of [['touchmove', this.h.move], ['touchend', this.h.end], ['touchcancel', this.h.out]]) p.el.removeEventListener(t, f); if (x !== undefined) { p.x = x; p.y = y; } p.cancel = cancel; p.e = e; p.f('up', p); }
  start(e) {
    if (this.seen.has(e)) return; this.seen.add(e); this.lastTouch = performance.now(); this.count++; this.tidy(e); let used = false; const o = this.off();
    each(e.changedTouches, t => { const y = t.clientY - o, p = { id: 't' + t.identifier, x: t.clientX, y, target: (o && document.elementFromPoint(t.clientX, y)) || t.target, kind: 'tel', button: 0, e }; if (!this.open(p)) return; used = true; const el = p.el = t.target; /* si la page retire l'élément touché, la suite n'arrive plus qu'à lui */ el.addEventListener('touchmove', this.h.move, { passive: false }); el.addEventListener('touchend', this.h.end, { passive: false }); el.addEventListener('touchcancel', this.h.out, { passive: false }); });
    if (o) this.settle(); if (used && e.cancelable) e.preventDefault();
  }
  move(e) { if (this.seen.has(e)) return; this.seen.add(e); this.lastTouch = performance.now(); let used = false; const o = this.off(); each(e.changedTouches, t => { const p = this.live.get('t' + t.identifier); if (p) { this.feed(p, t.clientX, t.clientY - o, e); used = true; } }); if (used && e.cancelable) e.preventDefault(); }
  stop(e, cancel) { if (this.seen.has(e)) return; this.seen.add(e); this.lastTouch = performance.now(); let used = false; const o = this.off(); each(e.changedTouches, t => { if (this.live.has('t' + t.identifier)) { used = true; this.close('t' + t.identifier, cancel, t.clientX, t.clientY - o, e); } }); this.tidy(e); if (used && e.cancelable) e.preventDefault(); }
  // un doigt que l'écran ne signale plus est forcément levé : rien ne reste coincé
  tidy(e) { const on = new Set(); each(e.touches, t => on.add('t' + t.identifier)); for (const p of [...this.live.values()]) if (p.kind === 'tel' && !on.has(p.id)) this.close(p.id, true); }
  clear() { for (const id of [...this.live.keys()]) this.close(id, true); }
}
