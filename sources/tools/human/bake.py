# Assemblage d'un personnage : parties, tri des faces cachées, mise en page des textures (atlas), cuisson.
import numpy as np, ctypes, cv2, json, os, sys
from scipy import ndimage as nd
from rectpack import newPacker, PackingMode, MaxRectsBssf
sys.path.insert(0, '/home/claude/hum'); from human import *
C = ctypes.CDLL('/home/claude/hum/ras.so'); fp = np.ctypeslib.ndpointer(np.float32, flags='C'); ip = np.ctypeslib.ndpointer(np.int32, flags='C')
C.raster.argtypes = [ctypes.c_int] * 3 + [fp, fp, ctypes.c_int, fp, ip]; C.noise.argtypes = [ctypes.c_int, fp] + [ctypes.c_float] * 4 + [ctypes.c_int] * 2 + [fp]
def noise(p, f, sd, oct=4, mode=0):
    q = np.ascontiguousarray(p.reshape(-1, 3), np.float32); o = np.zeros(len(q), np.float32); f = (f, f, f) if np.isscalar(f) else f; C.noise(len(q), q, *f, sd, oct, mode, o); return o.reshape(p.shape[:-1])
def tris(Q): return np.concatenate([Q[:, [0, 1, 2]], Q[:, [0, 2, 3]]], 1).reshape(-1, 3)
def img(p, a=False):
    m = cv2.imread(p, cv2.IMREAD_UNCHANGED); 
    if m.ndim == 2: m = cv2.cvtColor(m, cv2.COLOR_GRAY2BGR)
    if m.shape[2] == 4: al = m[..., 3:]; m = m[..., :3]
    else: al = np.full(m.shape[:2] + (1,), 255, np.uint8)
    return np.dstack([m[..., ::-1], al]) if a else m[..., ::-1].copy()
class Part:
    def __init__(s, P, W, uv, T, tex, nrm=None, slot=0, den=450, name=''): s.P, s.W, s.uv, s.T, s.tex, s.nrm, s.slot, s.den, s.name = P, W, uv, T, tex, nrm, slot, den, name
    def keep(s, f): s.T = s.T[f]; return s
def normals(P, T, weld=True):
    k = np.round(P * 20000).astype(np.int64); _, inv = np.unique(k, axis=0, return_inverse=True); inv = inv.ravel(); fn = np.cross(P[T[:, 1]] - P[T[:, 0]], P[T[:, 2]] - P[T[:, 0]]); N = np.zeros((inv.max() + 1, 3))
    for j in range(3): np.add.at(N, inv[T[:, j]], fn)
    N = N[inv]; return N / (np.linalg.norm(N, axis=1, keepdims=True) + 1e-12)
def charts(T, n):
    p = np.arange(n)
    def f(a):
        while p[a] != a: p[a] = p[p[a]]; a = p[a]
        return a
    for a, b, c in T:
        a, b, c = f(a), f(b), f(c); p[b] = a; p[f(c)] = a
    r = np.array([f(t[0]) for t in T]); _, q = np.unique(r, return_inverse=True); return q
def assemble(parts, size=1024, ss=2, pad=3):
    """atlas : renvoie sommets, triangles et images d'attributs"""
    ch = []
    for pi, p in enumerate(parts):
        h, w = p.tex.shape[:2]; q = charts(p.T, len(p.P)); px = p.uv * [w, h]; px[:, 1] = h - px[:, 1]
        for c in range(q.max() + 1):
            T = p.T[q == c]; a, b, d = p.P[T[:, 0]], p.P[T[:, 1]], p.P[T[:, 2]]; A3 = np.linalg.norm(np.cross(b - a, d - a), axis=1).sum() / 2; u = px[T]; A2 = np.abs((u[:, 1, 0] - u[:, 0, 0]) * (u[:, 2, 1] - u[:, 0, 1]) - (u[:, 1, 1] - u[:, 0, 1]) * (u[:, 2, 0] - u[:, 0, 0])).sum() / 2; lo, hi = u.reshape(-1, 2).min(0), u.reshape(-1, 2).max(0)
            den = p.den(T, p) if callable(p.den) else p.den; ch.append(dict(p=pi, T=T, lo=lo, hi=hi, s=den * np.sqrt(A3 / max(A2, 1e-6)), px=px, A=A3))
    lo, hi = .3, 3.
    def tryp(g):
        pk = newPacker(rotation=True, pack_algo=MaxRectsBssf, sort_algo=lambda r: sorted(r, key=lambda t: -max(t[0], t[1]))); pk.add_bin(size, size)
        for i, c in enumerate(ch): wh = np.ceil((c['hi'] - c['lo']) * c['s'] * g) + 2 * pad; pk.add_rect(int(max(wh[0], 4)), int(max(wh[1], 4)), i)
        pk.pack(); return pk if len(pk) and len(pk[0]) == len(ch) else None
    best = None
    for _ in range(9):
        g = (lo * hi) ** .5; r = tryp(g)
        if r: best, bg, lo = r, g, g
        else: hi = g
    V = {}; VP, VW, VU, VS, FT, AT, UT = [], [], [], [], [], [], []; rot = {}
    for r in best[0]:
        c = ch[r.rid]; p = parts[c['p']]; s = c['s'] * bg; wh = np.ceil((c['hi'] - c['lo']) * s) + 2 * pad; R = int(max(wh[0], 4)) != r.width and int(max(wh[1], 4)) == r.width; vs = np.unique(c['T']); q = (c['px'][vs] - c['lo']) * s + pad
        if R: q = np.stack([wh[1] - q[:, 1], q[:, 0]], 1)
        q = q + [r.x, r.y]; m = np.full(len(p.P), -1); base = sum(map(len, VP)); m[vs] = base + np.arange(len(vs)); VP.append(p.P[vs]); VW.append(p.W[vs]); VU.append(q); VS.append(np.stack([np.full(len(vs), p.slot), np.full(len(vs), c['p']), np.full(len(vs), int(R))], 1)); FT.append(m[c['T']]); AT.append(c['px'][vs])
    P, W, U, S, T, SU = map(np.concatenate, (VP, VW, VU, VS, FT, AT)); N = np.zeros_like(P); s0 = 0
    # normales lissées à travers les coutures, partie par partie
    for pi in range(len(parts)): k = S[T[:, 0], 1] == pi; 
    for pi in range(len(parts)):
        k = S[:, 1] == pi; idx = np.where(k)[0]; m = np.full(len(P), -1); m[idx] = np.arange(len(idx)); t = m[T[S[T[:, 0], 1] == pi]]; N[idx] = normals(P[idx], t)
    Z = size * ss; at = np.concatenate([P, N, SU, S], 1).astype(np.float32); k = at.shape[1]; A = np.zeros((Z * Z, k), np.float32); M = np.zeros(Z * Z, np.int32); C.raster(Z, Z, len(T), np.ascontiguousarray((U[T] * ss).reshape(-1), np.float32), np.ascontiguousarray(at[T].reshape(-1), np.float32), k, A.ravel(), M) if False else None
    Ar = np.ascontiguousarray(A); C.raster(Z, Z, len(T), np.ascontiguousarray((U[T] * ss).reshape(-1), np.float32), np.ascontiguousarray(at[T].reshape(-1), np.float32), k, Ar.reshape(-1), M); A = Ar.reshape(Z, Z, k); M = M.reshape(Z, Z) > 0
    ii = nd.distance_transform_edt(~M, return_indices=True, return_distances=False); A = A[ii[0], ii[1]]
    part = np.round(A[..., 9]).astype(int); R = A[..., 10] > .5; col = np.zeros((Z, Z, 4), np.float32); nr = np.zeros((Z, Z, 2), np.float32)
    for pi, p in enumerate(parts):
        k = part == pi
        if not k.any(): continue
        ys, xs = np.where(k); y0, y1, x0, x1 = ys.min(), ys.max() + 1, xs.min(), xs.max() + 1
        def smp(t):
            s = min(c['s'] for c in ch if c['p'] == pi) * bg * ss; l = 0; t = t.astype(np.uint8)
            while s < .55: t = cv2.pyrDown(t); s *= 2; l += 1
            m = A[y0:y1, x0:x1, 6:8] / 2 ** l - .5; return cv2.remap(t, m[..., 0].astype(np.float32), m[..., 1].astype(np.float32), cv2.INTER_LINEAR, borderMode=cv2.BORDER_REPLICATE)
        t = p.tex if p.tex.shape[2] == 4 else np.dstack([p.tex, np.full(p.tex.shape[:2], 255, np.uint8)]); q = smp(t).astype(np.float32) / 255; kk = k[y0:y1, x0:x1]; col[y0:y1, x0:x1][kk] = q[kk]
        if p.nrm is not None: n = p.nrm if p.nrm.shape[:2] == p.tex.shape[:2] else cv2.resize(p.nrm, p.tex.shape[1::-1]); q = smp(n).astype(np.float32) / 127.5 - 1; nr[y0:y1, x0:x1][kk] = q[..., :2][kk]
    nr2 = nr.copy(); nr2[R] = np.stack([nr[R][:, 1], -nr[R][:, 0]], 1)   # quart de tour de l'îlot
    return dict(P=P, W=W, U=U / size, N=N, S=S[:, 0].astype(int), part=S[:, 1].astype(int), T=T, A=A, M=M, col=col, nrm=nr2, pid=part, size=size, ss=ss, g=bg)
def down(a, M, ss):
    m = M.astype(np.float32); z = a.shape[0] // ss; f = lambda q: cv2.resize(q, (z, z), interpolation=cv2.INTER_AREA); w = f(m); r = f(a * (m[..., None] if a.ndim == 3 else m)); w2 = w[..., None] if a.ndim == 3 else w; full = f(a); return np.where(w2 > .02, r / np.maximum(w2, 1e-4), full)
