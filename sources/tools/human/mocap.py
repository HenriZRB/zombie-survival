# Lecture des captures de mouvement CMU (BVH) : positions et rotations monde par image, en mètres, axes Y haut.
import numpy as np, re, sys
SC = 0.0564                                   # unités CMU -> mètres (0.0254 / 0.45)
def rot(ax, a):
    c, s = np.cos(a), np.sin(a); o, i = np.zeros_like(a), np.ones_like(a)
    if ax == 'X': m = [[i, o, o], [o, c, -s], [o, s, c]]
    elif ax == 'Y': m = [[c, o, s], [o, i, o], [-s, o, c]]
    else: m = [[c, -s, o], [s, c, o], [o, o, i]]
    return np.stack([np.stack(r, -1) for r in m], -2)
def load(path, fps=30):
    L = open(path).read().split('\n'); names, par, off, ch, st = [], [], [], [], []; i = 0
    while not L[i].startswith('MOTION'):
        t = L[i].split()
        if t and t[0] in ('ROOT', 'JOINT'): names.append(t[1]); par.append(st[-1] if st else -1); off.append(None); ch.append([]); cur = len(names) - 1
        elif t and t[0] == 'End': names.append(names[-1] + '_end'); par.append(st[-1]); off.append(None); ch.append([]); cur = len(names) - 1
        elif t and t[0] == '{': st.append(cur)
        elif t and t[0] == '}': st.pop()
        elif t and t[0] == 'OFFSET': off[cur] = [float(x) for x in t[1:4]]
        elif t and t[0] == 'CHANNELS': ch[cur] = t[2:]
        i += 1
    n = int(L[i + 1].split()[-1]); dt = float(L[i + 2].split()[-1]); D = np.array([[float(x) for x in l.split()] for l in L[i + 3:i + 3 + n]]); step = max(1, round((1 / fps) / dt)); D = D[1:][::step]
    off = np.array(off) * SC; F = len(D); W = [None] * len(names); P = [None] * len(names); k = 0
    for j, nm in enumerate(names):
        t = np.tile(off[j], (F, 1)); R = np.tile(np.eye(3), (F, 1, 1))
        for c in ch[j]:
            v = D[:, k]; k += 1
            if c.endswith('position'): t[:, 'XYZ'.index(c[0])] = v * SC if j == 0 else off[j][0]
            else: R = R @ rot(c[0], np.radians(v))
        p = par[j]
        if p < 0: P[j], W[j] = t, R
        else: P[j] = P[p] + (W[p] @ t[..., None])[..., 0]; W[j] = W[p] @ R
    return dict(names=names, par=par, off=off, P=np.stack(P, 1), W=np.stack(W, 1), fps=1 / (dt * step), I={n: q for q, n in enumerate(names)})
