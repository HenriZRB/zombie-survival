# Les morts : corps, habits, plaies, sang, crasse. Un appel = un personnage complet, prêt à emballer.
import sys, time; sys.path.insert(0, '/home/claude/hum'); from bake import *
C.occl.argtypes = [ctypes.c_int, fp, ctypes.c_int, ip, ctypes.c_int, fp, fp, ctypes.c_int, fp, ctypes.c_float, fp]
S = lambda a, b, x: (lambda t: t * t * (3 - 2 * t))(np.clip((x - a) / (b - a), 0, 1)); mix = lambda a, b, t: a + (b - a) * (t[..., None] if np.ndim(t) == a.ndim - 1 and np.ndim(t) else t); rgb = lambda *c: np.array(c, np.float32)
def sph(n):
    i = np.arange(n) + .5; f = np.arccos(1 - 2 * i / n); t = np.pi * (1 + 5 ** .5) * i; return np.stack([np.cos(t) * np.sin(f), np.cos(f), np.sin(t) * np.sin(f)], 1).astype(np.float32)
def ao_at(m, p, n, nd_=160, bias=.006):
    o = np.zeros(len(p), np.float32); d = sph(nd_); C.occl(len(m['P']), np.ascontiguousarray(m['P'], np.float32), len(m['T']), np.ascontiguousarray(m['T'], np.int32), len(p), np.ascontiguousarray(p, np.float32), np.ascontiguousarray(n, np.float32), nd_, np.ascontiguousarray(d), bias, o); return o
def skin_part(P, B, W, tex, hide, y0=-9, only=None):
    """peau : les faces couvertes par les habits sont retirées"""
    h = np.zeros(nv, bool)
    for a, b in hide: h[a:b + 1] = True
    P2 = B(P, W); T = tris(QUADS); v = RMAP[T]; k = ~h[v].all(1); 
    if only is not None: k &= only(P2, v)
    return P2, T[k]
def brows(tex, name, P, op=1.):
    """sourcils peints directement sur la peau"""
    d = json.load(open(D + f'proxies/eyebrows/{name}.json')); t = img(D + f'proxies/eyebrows/{name}.webp', True); f = np.array(d['fit'], float); inv = {}
    for i, v in enumerate(RMAP): inv.setdefault(v, i)
    i = f[:, :3].astype(int); w = f[:, 3:6]; uv = sum(w[:, k:k + 1] * RUV[[inv.get(v, 0) for v in i[:, k]]] for k in range(3)); mp = np.array(d['map']); q = np.array(d['quads']).reshape(-1, 4); T = tris(q); h, wd = tex.shape[:2]; px = uv[mp] * [wd, h]; px[:, 1] = h - px[:, 1]; st = np.array(d['uv'], float).reshape(-1, 2) * [t.shape[1], t.shape[0]]; st[:, 1] = t.shape[0] - st[:, 1]
    A = np.zeros((h * wd, 2), np.float32); M = np.zeros(h * wd, np.int32); C.raster(wd, h, len(T), np.ascontiguousarray(px[T].reshape(-1), np.float32), np.ascontiguousarray(st[T].reshape(-1), np.float32), 2, A.reshape(-1), M); M = M.reshape(h, wd) > 0; A = A.reshape(h, wd, 2); s = cv2.remap(cv2.GaussianBlur(t, (0, 0), 1.2), A[..., 0], A[..., 1], cv2.INTER_LINEAR).astype(np.float32); a = s[..., 3:] / 255 * op * M[..., None]; return (tex * (1 - a) + s[..., :3] * a).astype(np.uint8)
LOGO = {'male_casualsuit04': [(.45, .08, .67, .35)], 'male_casualsuit02': [(.46, .05, .66, .27)], 'female_casualsuit01': [(.70, .09, .89, .31)], 'female_casualsuit02': [(.70, .09, .89, .31)], 'male_casualsuit06': [(.38, .05, .70, .27), (.16, .07, .34, .21), (.71, .12, .79, .22)]}
def build(L, size=1024, seed=1):
    t0 = time.time(); P = morph(L['macro'], L['race'], L.get('det', {}), L.get('expr', {})); B = Bind(P, L.get('dx', 0.)); cl = lambda n: img(D + f'proxies/clothes/{n}.webp', True); parts = []; hide = []; dh = L.get('den', {})
    def nolog(n, t):   # efface le logo imprimé sur le torse
        z = LOGO.get(n)
        if not z: return t
        t = t.copy(); H_, W_ = t.shape[:2]
        for (x0, y0, x1, y1) in z:
            a = t[int(y0 * H_):int(y1 * H_), int(x0 * W_):int(x1 * W_), :3]; f = cv2.resize(a, (256, 256), interpolation=cv2.INTER_AREA); e = np.concatenate([f[:6].reshape(-1, 3), f[-6:].reshape(-1, 3), f[:, :6].reshape(-1, 3), f[:, -6:].reshape(-1, 3)]).astype(np.float32); md = np.median(e, 0); k = (np.abs(f.astype(np.float32) - md).max(-1) > 16).astype(np.uint8); k = cv2.dilate(k, np.ones((9, 9))); g = cv2.inpaint(f, k, 5, cv2.INPAINT_TELEA); k = cv2.resize(cv2.GaussianBlur(k.astype(np.float32), (0, 0), 1.5), a.shape[1::-1])[..., None]; a[:] = (a * (1 - k) + cv2.resize(g, a.shape[1::-1], interpolation=cv2.INTER_CUBIC) * k).astype(np.uint8)
        return t
    for c in L['wear']:   # habits
        n = c['n']; q = proxy('clothes', n, P); T = tris(q['Q']); P2 = B(q['P'], q['W']); tx = nolog(n, cl(n)); np_ = D + f'proxies/clothes/{n}_normal.webp'; nm = img(np_) if os.path.exists(np_) else None; ch = charts(T, len(P2)); cy = P2[T].mean(1)[:, 1]; k = np.ones(len(T), bool); hd = q['hide']
        if 'part' in c:   # haut ou bas seulement : tri par îlot de texture, selon la hauteur
            up = np.zeros(ch.max() + 1); lo_ = np.zeros(ch.max() + 1)
            for i in range(ch.max() + 1): y = P2[T[ch == i]][..., 1]; up[i], lo_[i] = y.max(), y.min()
            cut = c.get('cut', 1.13); is_top = up > cut; k = is_top[ch] if c['part'] == 'top' else ~is_top[ch]; by = B(P, W0)[:, 1]; hs = np.zeros(nv, bool)
            for a, b in hd: hs[a:b + 1] = True
            hs &= (by > c.get('yc', .98)) if c['part'] == 'top' else (by < c.get('yc', .98)); i = np.where(hs)[0]; hd = np.stack([i, i], 1)
        if 'drop' in c: k &= ~c['drop'](P2[T].mean(1), ch)
        hide += [tuple(h) for h in hd]
        if 'grow' in c: P2 = P2 + normals(P2, T) * c['grow']
        sl = c['slot']; T2 = T[k]; W2 = B.weights(P2, q['W']); s_top = c.get('two')
        if s_top is not None:   # une seule pièce de texture, haut et bas teintés à part
            up = np.zeros(ch.max() + 1); 
            for i in range(ch.max() + 1): up[i] = P2[T[ch == i]][..., 1].max()
            tp = (up > s_top)[ch][k]; parts.append(Part(P2, W2, q['uv'], T2[tp], tx, nm, 2, c.get('den', 450), n)); parts.append(Part(P2, W2, q['uv'], T2[~tp], tx, nm, 3, c.get('den', 450), n))
        else: parts.append(Part(P2, W2, q['uv'], T2, tx, nm, sl, c.get('den', 450), n))
    tex = img(D + f"skins/{L['skin']}.jpg"); 
    if L.get('brow'): tex = brows(tex, L['brow'], P, L.get('browop', .9))
    P2, Tk = skin_part(P, B, W0, tex, hide, only=L.get('only')); W2 = B.weights(P2, W0); PR = P2[RMAP]; WR_ = (W2[0][RMAP], W2[1][RMAP]); hy = 1.50
    def den(T, p): y = p.P[T][..., 1].mean(); x = np.abs(p.P[T][..., 0]).mean(); return 980 if y > 1.52 else 760 if x > .48 else 520
    # le visage et le crâne à part du reste du corps : plus de détail
    c = PR[Tk].mean(1)
    if L.get('coiffe'): Tk = Tk[c[:, 1] < L['coiffe'] - .05 * S(.05, -.06, c[:, 2]) + .012]; c = PR[Tk].mean(1)
    face = c[:, 1] > 1.545; parts.append(Part(PR, WR_, RUV, Tk[~face], tex, None, 0, lambda T, p: 760 if np.abs(p.P[T][..., 0]).mean() > .46 else 500, 'corps')); parts.append(Part(PR, WR_, RUV, Tk[face], tex, None, 0, lambda T, p: 1050 if p.P[T][..., 2].mean() > -.02 else 900, 'tete'))
    e = proxy(None, None, P); eP = B(e['P'], e['W']); et = img(D + f"textures/eye_{L.get('eye', 'ice')}.png"); parts.append(Part(eP, B.weights(eP, e['W']), e['uv'], tris(e['Q']), et, None, 6, 900, 'yeux')); eyes = [eP[eP[:, 0] * s > 0].mean(0) for s in (1, -1)]
    tt = proxy('teeth', L.get('teeth', 'teeth_shape01'), P); tP = B(tt['P'], tt['W']); parts.append(Part(tP, B.weights(tP, tt['W']), tt['uv'], tris(tt['Q']), img(D + f"proxies/teeth/{L.get('teeth', 'teeth_shape01')}.webp"), None, 6, 620, 'dents')); f = tP[:, 2] > np.percentile(tP[:, 2], 85); mouth = tP[f].mean(0) + [0, 0, .012]
    if L.get('hair'):
        h = proxy('hair', L['hair'], P); hP = B(h['P'], h['W']); hw = B.weights(hP, h['W']); hT = tris(h['Q']); hT = hT[hP[hT].mean(1)[:, 1] < (L.get('coiffe', 9) + .01)]; parts.append(Part(hP, hw, h['uv'], hT, img(D + f"proxies/hair/{L['hair']}.webp", True), None, 1, L.get('hden', 520), 'cheveux'))
    for x in L.get('extra', []): parts.append(x(P, B))
    # coordonnées propres à chaque îlot : on sépare les îlots cousus par une coupe
    pp = []
    for p in parts:
        if len(p.T): pp.append(p)
    for p in pp: p.W = np.concatenate([p.W[0].astype(float), p.W[1]], 1)
    m = assemble(pp, size); m['ix'], m['w'] = m['W'][:, :4].astype(int), m['W'][:, 4:]; m['names'] = [p.name for p in pp]; m['eyes'], m['mouth'] = eyes, mouth; m['t'] = time.time() - t0; return m

def forme(nom, slot, bones, den=420, sh=(0, 0, 0), sc=1.):
    """pièce rigide ou souple faite d'une forme du jeu ; dépliage par faces dominantes"""
    def mk(P, B):
        j = json.load(open(f'/home/claude/hum/shape_{nom}.json')); V = np.array(j['P']).reshape(-1, 3) * sc + np.array(sh); T = np.array(j['T']).reshape(-1, 3); fn = np.cross(V[T[:, 1]] - V[T[:, 0]], V[T[:, 2]] - V[T[:, 0]]); ax = np.abs(fn).argmax(1); sg = (fn[np.arange(len(T)), ax] > 0).astype(int); g = ax * 2 + sg; PP, TT, UV = [], [], []; b = 0
        for q in range(6):
            t = T[g == q]
            if not len(t): continue
            vs, iv = np.unique(t, return_inverse=True); p = V[vs]; a = q // 2; uv = p[:, [2, 1]] if a == 0 else p[:, [0, 2]] if a == 1 else p[:, [0, 1]]; PP.append(p); UV.append((uv - [-.5, .4]) / 2.0); TT.append(iv.reshape(-1, 3) + b); b += len(vs)
        P2 = np.concatenate(PP); T2 = np.concatenate(TT); n = len(P2); ix = np.zeros((n, 4), int); w = np.zeros((n, 4)); y = P2[:, 1]
        if bones == 'tete': ix[:, 0] = BI['head']; w[:, 0] = 1
        else: a, b2 = sm(1.00, 1.13, y), sm(1.13, 1.32, y); ix[:, 0], ix[:, 1], ix[:, 2] = BI['chest'], BI['spine'], BI['hips']; w[:, 0], w[:, 1], w[:, 2] = a * b2, a * (1 - b2), 1 - a
        return Part(P2, (ix, w), np.concatenate(UV), T2, np.full((512, 512, 3), 150, np.uint8), None, slot, den, nom)
    return mk
