# Corps MakeHuman (CC0) : morphologie, habits posés dessus, puis mise dans la pose de repos du squelette du jeu.
import numpy as np, json, os
from scipy.interpolate import PchipInterpolator
D = '/tmp/net/g/HumanGenWeb/data/'
mi = json.load(open(D + 'mesh.json')); buf = open(D + 'mesh.bin', 'rb').read(); nv, nr, nq = mi['vertexCount'], mi['renderCount'], mi['quadCornerCount']
o = 0
def tk(t, n):
    global o; a = np.frombuffer(buf, t, n, o); o += n * 4; return a
BASE = tk('<f4', nv * 3).reshape(-1, 3).astype(np.float64); RMAP = tk('<u4', nr).astype(int); RUV = tk('<f4', nr * 2).reshape(-1, 2).astype(np.float64); QUADS = tk('<u4', nq).reshape(-1, 4).astype(int)
META = json.load(open(D + 'targets.json')); DET = {it['name']: it for v in META['sections'].values() for it in v}
RIG = json.load(open(D + 'rigs/game_engine.json'))['bones']; rb = np.frombuffer(open(D + 'rigs/game_engine.bin', 'rb').read(), np.uint8).reshape(-1, 8); RI = {b['name']: i for i, b in enumerate(RIG)}
W0 = np.zeros((nv, len(RIG))); 
for k in range(4): np.add.at(W0, (np.arange(nv), rb[:, k]), rb[:, 4 + k] / 255.)
W0 /= W0.sum(1, keepdims=True)
J = json.load(open('/home/claude/hum/bones.json')); BONES, BI = J['BONES'], J['BI']; BP = np.array([b[2] for b in BONES], float)
_t = {}
def target(n):
    if n not in _t:
        p = D + 'targets/' + n + '.bin'
        if not os.path.exists(p): _t[n] = None
        else: b = open(p, 'rb').read(); c = int(np.frombuffer(b, '<u4', 1)[0]); _t[n] = (np.frombuffer(b, '<u2', c, 4).astype(int), np.frombuffer(b, '<i2', c * 3, 4 + 2 * c).reshape(-1, 3) / 1000.)
    return _t[n]
MAC = ['gender', 'age', 'muscle', 'weight', 'height', 'proportions', 'cupsize', 'firmness']
def interp(n, v):
    r = []
    for p in META['macro'][n]['parts']:
        if p['lowest'] < v < p['highest']:
            t = (v - p['lowest']) / (p['highest'] - p['lowest'])
            if p.get('low'): r.append((p['low'], 1 - t))
            if p.get('high'): r.append((p['high'], t))
    return r
def stack(m, race):
    c = {k: interp(k, m[k]) for k in MAC}; out = []; s = sum(race.values())
    for r, rw in race.items():
        for a, aw in c['age']:
            for g, gw in c['gender']: out.append((f'macrodetails/{r}-{g}-{a}', rw / s * gw * aw))
    for g, gw in c['gender']:
        for a, aw in c['age']:
            for mu, mw in c['muscle']:
                for w, ww in c['weight']:
                    b, bw = f'{g}-{a}-{mu}-{w}', gw * aw * mw * ww; out.append((f'macrodetails/universal-{b}', bw))
                    for h, hw in c['height']: out.append((f'macrodetails/height/{b}-{h}', bw * hw))
                    for p, pw in c['proportions']: out.append((f'macrodetails/proportions/{b}-{p}', bw * pw))
                    if g == 'female':
                        for cu, cw in c['cupsize']:
                            for f, fw in c['firmness']:
                                if not (cu == 'averagecup' and f == 'averagefirmness'): out.append((f'breast/{b}-{cu}-{f}', aw * mw * ww * cw * fw))
    return out
def morph(macro, race, details={}, expr={}):
    m = {k: .5 for k in MAC}; m.update(macro); S = stack(m, race)
    for n, v in details.items():
        it = DET[n]
        for t in (it['pos'] if v > 0 else it['neg']): S.append((t, abs(v)))
    s = sum(race.values())
    for u, v in expr.items():
        for r, rw in race.items(): S.append((f'expression/units/{r}/{u}', v * rw / s))
    P = BASE.copy()
    for n, w in S:
        if w > .002:
            t = target(n)
            if t: np.add.at(P, t[0], t[1] * w)
    return P
def proxy(kind, name, P):
    d = json.load(open(D + (f'proxies/{kind}/{name}.json' if kind else 'eye.json'))); f = np.array(d['fit'], float); s = np.ones(3)
    for ax, (a, b, r) in d['scale'].items(): k = 'xyz'.index(ax); s[k] = abs(P[a, k] - P[b, k]) / r
    i = f[:, :3].astype(int); w = f[:, 3:6]; q = (P[i] * w[..., None]).sum(1) + f[:, 6:9] * s; W = (W0[i] * w[..., None]).sum(1); W = np.clip(W, 0, None); W /= W.sum(1, keepdims=True); mp = np.array(d['map']); h = np.array(d.get('hide') or [], int).reshape(-1, 2)
    return dict(P=q[mp], W=W[mp], uv=np.array(d['uv'], float).reshape(-1, 2), Q=np.array(d['quads']).reshape(-1, 4), hide=h, src=mp, fit=f, map=mp)
def joints(P): 
    r = []; I = {}
    for i, b in enumerate(RIG): p = P[b['head']].mean(0) if b['head'] else (r[I[b['parent']]] if b['parent'] else np.zeros(3)); r.append(p); I[b['name']] = i
    return np.array(r)
def rotab(a, b):
    a = a / np.linalg.norm(a); b = b / np.linalg.norm(b); v = np.cross(a, b); c = a @ b; k = np.array([[0, -v[2], v[1]], [v[2], 0, -v[0]], [-v[1], v[0], 0]]); return np.eye(3) + k + k @ k / (1 + c)
sm = lambda a, b, x: (lambda t: t * t * (3 - 2 * t))(np.clip((x - a) / (b - a), 0, 1))
class Bind:
    """passe un corps (décimètres, pose MakeHuman) dans la pose de repos du jeu ; dx : épaules plus étroites"""
    def __init__(s, P, dx=0.):
        s.dx = dx; G = joints(P); g = lambda n: G[RI[n]]; s.G = G; B = lambda n: BP[BI[n]] + np.array([-dx if n in ('armL', 'foreL', 'handL') or n[:2] in ('f0', 'f1', 'f2', 'f3', 'th') and n.endswith('L') and not n.startswith('thigh') else 0, 0, 0]); s.B = B; hip, arm, nk, hd = g('thigh_l'), g('upperarm_l'), g('neck_01'), g('head'); top = P[:nv][:, 1].max()
        body = P[RMAP]; top = body[:, 1].max(); s.k = k = (B('armL')[1] - B('thighL')[1]) / (arm[1] - hip[1]); hs = s.hs = 0.1015 if False else k
        ys = [hip[1] - 3, hip[1], arm[1], arm[1] + 1, top + 1]; H = [B('thighL')[1] - 3 * k, B('thighL')[1], B('armL')[1], B('armL')[1] + k, B('armL')[1] + (top + 1 - arm[1]) * k]
        s.fy = PchipInterpolator(ys, H, extrapolate=True); at = (nk + hd) / 2; zs = [hip[1] - 3, hip[1], arm[1], nk[1] + .25, at[1] + .1, top + 1]; dz = -0.010 - at[2] * k; s.fz = PchipInterpolator(zs, [B('thighL')[2] - hip[2] * k, B('thighL')[2] - hip[2] * k, B('armL')[2] - arm[2] * k, -0.020 - nk[2] * k, dz, dz], extrapolate=True); kx = [hip[1] - 3, hip[1], arm[1], (arm[1] + at[1]) / 2, top + 1]; s.fx = PchipInterpolator(kx, [B('thighL')[0] / hip[0], B('thighL')[0] / hip[0], B('armL')[0] / arm[0], hs, hs], extrapolate=True)
        s.T = {}
        def bone(n, a, b, A, C, roll=None):
            d0, d1 = b - a, C - A; l0, l1 = np.linalg.norm(d0), np.linalg.norm(d1); u = d0 / l0; R = rotab(d0, d1); St = np.eye(3) * k + np.outer(u, u) * (l1 / l0 - k); s.T[n] = (a, A, R @ St)
        for sd, x in (('l', 1), ('r', -1)):
            N = sd.upper(); m = np.array([x, 1, 1]); c = lambda n: g(n + '_' + sd); b = lambda n: B(n + 'L') * m
            bone('upperarm_' + sd, c('upperarm'), c('lowerarm'), b('arm'), b('fore')); bone('lowerarm_' + sd, c('lowerarm'), c('hand'), b('fore'), b('hand'))
            h0, h1 = c('hand'), b('hand'); d1 = c('middle_01'); ad = np.array([J['AD'][0] * x, J['AD'][1], 0]); bone('hand_' + sd, h0, d1, h1, h1 + ad * J['FING'][1][1])
            # la paume garde son orientation : l'axe index -> auriculaire reste sur Z
            a, A, M = s.T['hand_' + sd]; ac = c('index_01') - c('pinky_01'); q = M @ ac; ad2 = ad / np.linalg.norm(ad); q -= ad2 * (q @ ad2); q /= np.linalg.norm(q); zz = np.array([0, 0, 1.]); an = np.arctan2(np.cross(q, zz) @ ad2, q @ zz); Kx = np.array([[0, -ad2[2], ad2[1]], [ad2[2], 0, -ad2[0]], [-ad2[1], ad2[0], 0]]); Rr = np.eye(3) + np.sin(an) * Kx + (1 - np.cos(an)) * Kx @ Kx; s.T['hand_' + sd] = (a, A, Rr @ M); s.roll = getattr(s, 'roll', {}); s.roll[sd] = (an, ad2)
            for i, f in enumerate(('index', 'middle', 'ring', 'pinky')):
                p = [c(f'{f}_0{j}') for j in (1, 2, 3)]; e = p[2] + (p[2] - p[1]) * .85; L0 = [np.linalg.norm(p[1] - p[0]), np.linalg.norm(p[2] - p[1]), np.linalg.norm(e - p[2])]; a0, b0 = b(f'f{i}a'), b(f'f{i}b'); l = np.linalg.norm(b0 - a0); en = a0 + ad * J['FING'][i][2]; t = L0[1] / (L0[1] + L0[2]); m2 = b0 + (en - b0) * t
                for n, u, v, U, V in ((f + '_01', p[0], p[1], a0, b0), (f + '_02', p[1], p[2], b0, m2), (f + '_03', p[2], e, m2, en)): bone(n + '_' + sd, u, v, U, V); a, A, M = s.T[n + '_' + sd]; s.T[n + '_' + sd] = (a, A, Rr @ M)
            p = [c(f'thumb_0{j}') for j in (1, 2, 3)]; e = p[2] + (p[2] - p[1]) * .85; ta, tb = b('tha'), b('thb'); td = tb - ta; td /= np.linalg.norm(td); base = h1 + (s.T['hand_' + sd][2] @ (p[0] - h0)) 
            q0 = [base, ta + (tb - ta) * .35, tb, tb + td * np.linalg.norm(e - p[2]) * k]; 
            for j, n in enumerate(('thumb_01', 'thumb_02', 'thumb_03')): bone(n + '_' + sd, p[j], [p[1], p[2], e][j], q0[j], q0[j + 1]); a, A, M = s.T[n + '_' + sd]; s.T[n + '_' + sd] = (a, A, M)
            bone('thigh_' + sd, c('thigh'), c('calf'), b('thigh'), b('shin')); bone('calf_' + sd, c('calf'), c('foot'), b('shin'), b('foot')); bone('foot_' + sd, c('foot'), c('ball'), b('foot'), b('toe')); a, A, M = s.T['foot_' + sd]
            # le pied reste à plat : même orientation que l'original, seulement tourné vers l'avant
            d0, d1 = c('ball') - c('foot'), b('toe') - b('foot'); y0 = np.arctan2(d0[0], d0[2]); y1 = np.arctan2(d1[0], d1[2]); R = lambda t: np.array([[np.cos(t), 0, np.sin(t)], [0, 1, 0], [-np.sin(t), 0, np.cos(t)]]); fl = np.hypot(d1[0], d1[2]) / (np.hypot(d0[0], d0[2])); St = R(y1) @ np.diag([k * 1.0, k, fl]) @ R(-y0); s.T['foot_' + sd] = (a, A, St); s.T['ball_' + sd] = (c('ball'), A + St @ (c('ball') - a), St); 
        lo = min(P[RMAP][:, 1]); f = s.T['foot_l']; s.sole = f[1][1] + (lo - f[0][1]) * k
    def torso(s, p): y = p[:, 1]; return np.stack([p[:, 0] * s.fx(y), s.fy(y), p[:, 2] * s.k + s.fz(y)], 1)
    def __call__(s, P, W):
        out = np.zeros_like(P); t = s.torso(P); lim = np.zeros(len(P))
        for n, (a, A, M) in s.T.items():
            i = RI.get(n)
            if i is None: continue
            w = W[:, i]; q = w > 0
            if q.any(): out[q] += w[q, None] * (A + (P[q] - a) @ M.T); lim[q] += w[q]
        return out + t * (1 - lim)[:, None]
    def weights(s, P2, W):
        """poids sur les os du jeu : tronc réparti selon la hauteur, demi-rotation au genou et à la hanche"""
        n = len(P2); w = np.zeros((n, len(BONES))); y = P2[:, 1]; g = lambda b: W[:, RI[b]]; tr = sum(W[:, RI[b]] for b in RI if b in ('Root', 'pelvis', 'spine_01', 'spine_02', 'spine_03')); a, b = sm(1.00, 1.13, y), sm(1.13, 1.32, y); w[:, BI['hips']] += tr * (1 - a); w[:, BI['spine']] += tr * a * (1 - b); w[:, BI['chest']] += tr * a * b; w[:, BI['neck']] += g('neck_01'); w[:, BI['head']] += g('head')
        for sd in 'lr':
            N = sd.upper(); w[:, BI['clav' + N]] += g('clavicle_' + sd); w[:, BI['arm' + N]] += g('upperarm_' + sd); w[:, BI['fore' + N]] += g('lowerarm_' + sd); w[:, BI['hand' + N]] += g('hand_' + sd)
            for i, f in enumerate(('index', 'middle', 'ring', 'pinky')): w[:, BI[f'f{i}a{N}']] += g(f'{f}_01_{sd}'); w[:, BI[f'f{i}b{N}']] += g(f'{f}_02_{sd}') + g(f'{f}_03_{sd}')
            w[:, BI['tha' + N]] += g('thumb_01_' + sd) * .6 + g('thumb_02_' + sd); w[:, BI['hand' + N]] += g('thumb_01_' + sd) * .4; w[:, BI['thb' + N]] += g('thumb_03_' + sd); th, ca = g('thigh_' + sd).copy(), g('calf_' + sd).copy(); m = 2 * np.minimum(th, ca); w[:, BI['knee' + N]] += m; th -= m / 2; ca -= m / 2; hp = w[:, BI['hips']]; side = P2[:, 0] * (1 if sd == 'l' else -1) > 0; m = 2 * np.minimum(th, hp) * (side | (th > .5)); w[:, BI['hip' + N]] += m; w[:, BI['hips']] -= m / 2; th -= m / 2; w[:, BI['thigh' + N]] += th; w[:, BI['shin' + N]] += ca; w[:, BI['foot' + N]] += g('foot_' + sd); w[:, BI['toe' + N]] += g('ball_' + sd)
        w = np.clip(w, 0, None); ix = np.argsort(-w, 1)[:, :4]; v = np.take_along_axis(w, ix, 1); v /= v.sum(1, keepdims=True); return ix, v
