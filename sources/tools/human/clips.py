# Mouvements réels (CMU, Quaternius) posés sur le squelette du jeu, découpés en boucles, puis comprimés.
import numpy as np, json, sys
sys.path.insert(0, '/home/claude/hum'); from mocap import load
from scipy.spatial.transform import Rotation as Ro
from scipy.ndimage import gaussian_filter1d as gf
J = json.load(open('/home/claude/hum/bones.json')); BONES, BI = J['BONES'], J['BI']; BP = np.array([b[2] for b in BONES], float); PAR = [b[1] for b in BONES]
K = ['hips', 'spine', 'chest', 'neck', 'head'] + [n + s for s in 'LR' for n in ('clav', 'arm', 'fore', 'hand')] + [n + s for s in 'LR' for n in ('thigh', 'shin', 'foot', 'toe')]
KP = {'spine': 'hips', 'chest': 'spine', 'neck': 'chest', 'head': 'neck'}
for s in 'LR': KP.update({'clav' + s: 'chest', 'arm' + s: 'clav' + s, 'fore' + s: 'arm' + s, 'hand' + s: 'fore' + s, 'thigh' + s: 'hips', 'shin' + s: 'thigh' + s, 'foot' + s: 'shin' + s, 'toe' + s: 'foot' + s})
B = lambda n: BP[BI[n]]
def rotab(a, b):
    a = a / np.linalg.norm(a); b = b / np.linalg.norm(b); v = np.cross(a, b); c = a @ b; k = np.array([[0, -v[2], v[1]], [v[2], 0, -v[0]], [-v[1], v[0], 0]]); return np.eye(3) + k + k @ k / (1 + c)
CMU = dict(hips=('Hips', None), spine=('Spine', None), chest=('Spine1', None), neck=('Neck1', None), head=('Head', None)); UAL = dict(hips=('pelvis', None), spine=('spine_01', None), chest=('spine_03', None), neck=('neck_01', None), head=('Head', None))
for s, S, l in (('L', 'Left', 'l'), ('R', 'Right', 'r')):
    CMU.update({'clav' + s: (S + 'Shoulder', S + 'Arm'), 'arm' + s: (S + 'Arm', S + 'ForeArm'), 'fore' + s: (S + 'ForeArm', S + 'Hand'), 'hand' + s: (S + 'Hand', S + 'FingerBase'), 'thigh' + s: (S + 'UpLeg', S + 'Leg'), 'shin' + s: (S + 'Leg', S + 'Foot'), 'foot' + s: (S + 'Foot', S + 'ToeBase'), 'toe' + s: (S + 'ToeBase', None)})
    UAL.update({'clav' + s: ('clavicle_' + l, 'upperarm_' + l), 'arm' + s: ('upperarm_' + l, 'lowerarm_' + l), 'fore' + s: ('lowerarm_' + l, 'hand_' + l), 'hand' + s: ('hand_' + l, 'middle_01_' + l), 'thigh' + s: ('thigh_' + l, 'calf_' + l), 'shin' + s: ('calf_' + l, 'foot_' + l), 'foot' + s: ('foot_' + l, 'ball_' + l), 'toe' + s: ('ball_' + l, None)})
CH = {}
for s in 'LR': CH.update({'clav' + s: 'arm' + s, 'arm' + s: 'fore' + s, 'fore' + s: 'hand' + s, 'thigh' + s: 'shin' + s, 'shin' + s: 'foot' + s, 'foot' + s: 'toe' + s})
AD = np.array(J['AD'])
def retarget(P, W, idx, mp, P0, W0):
    """P : positions monde (F, n, 3) ; W : rotations monde ; P0 W0 : pose de repos de la source -> rotations monde du jeu"""
    out = {}
    for b in K:
        s, c = mp[b]; i = idx[s]; A = np.eye(3)
        if c and c in idx:
            d0 = P0[idx[c]] - P0[i]; my = B(CH[b]) - B(b) if b in CH else AD * [1 if b.endswith('L') else -1, 1, 1]
            if np.linalg.norm(d0) < 1e-4: d0 = P0[i] - P0[idx[mp['fore' + b[-1]][0]]]
            if b.startswith('foot'): d0 = d0 * [1, 0, 1]; my = my * [1, 0, 1]   # le pied reste à plat
            if b.startswith('clav'): A = np.eye(3)
            else: A = rotab(my, d0)
        out[b] = W[:, i] @ W0[i].T @ A
    return out
SO = {'foot': [np.array([0, -.088, -.050]), np.array([.012, -.088, .124])], 'toe': [np.array([.004, -.028, .057])]}
def fk(R, F):
    p = {'hips': np.zeros((F, 3))}
    for b in K[1:]: q = KP[b]; p[b] = p[q] + (R[q] @ (B(b) - B(q)))
    return p
def sole(R, p):
    r = []
    for s, x in (('L', 1), ('R', -1)):
        for n, v in SO.items():
            for o in v: r.append((p[n + s] + R[n + s] @ (o * [x, 1, 1]))[:, 1])
    return np.min(r, 0)
def grounded(R, src_y, leg, air=False):
    """hauteur du bassin : la semelle la plus basse touche le sol, sauf quand la source a les deux pieds en l'air"""
    F = len(src_y); p = fk(R, F); h = -sole(R, p); fl = np.zeros(F)
    if air: g = np.percentile(src_y, 6); fl = np.clip(src_y - g - .015, 0, None) * leg
    return gf(h + fl, 1.0, mode='nearest'), p
def cmu(c, fps=30):
    m = load(f'/home/claude/hum/bvh/{c}.bvh', fps); I = m['I']; P0 = np.zeros((len(m['names']), 3))
    for j, p in enumerate(m['par']): P0[j] = (P0[p] if p >= 0 else 0) + m['off'][j]
    P0[0] = 0; W0 = np.tile(np.eye(3), (len(P0), 1, 1)); R = retarget(m['P'], m['W'], I, CMU, P0, W0); L = np.linalg.norm(m['off'][I['LeftLeg']]) + np.linalg.norm(m['off'][I['LeftFoot']]); sc = .847 / L; ft = np.min([m['P'][:, I[n], 1] - d for n, d in (('LeftToeBase', 0), ('RightToeBase', 0), ('LeftFoot', .055), ('RightFoot', .055))], 0); return R, m['P'][:, 0] * sc, ft, sc, m['fps']
UJ = None
def ual(n):
    global UJ
    if UJ is None: UJ = json.load(open('/home/claude/hum/ual.json'))
    a = UJ[n]; I = {q: i for i, q in enumerate(a['names'])}; C = np.array([[1, 0, 0], [0, 0, 1], [0, -1, 0]], float); g = lambda f: (np.array(f['P']).reshape(-1, 3) @ C.T, C @ Ro.from_quat(np.array(f['Q']).reshape(-1, 4)).as_matrix() @ C.T); P0, W0 = g(a['bind']); Z = [g(f) for f in a['frames']]; P = np.stack([z[0] for z in Z]); W = np.stack([z[1] for z in Z]); R = retarget(P, W, I, UAL, P0, W0); ft = np.min([P[:, I[q], 1] - d for q, d in (('ball_l', .015), ('ball_r', .015), ('foot_l', .10), ('foot_r', .10))], 0); return R, P[:, I['pelvis']], ft, .847 / (np.linalg.norm(P0[I['thigh_l']] - P0[I['calf_l']]) + np.linalg.norm(P0[I['calf_l']] - P0[I['foot_l']])), 30
def local(R): return {b: (R[b] if b == 'hips' else np.transpose(R[KP[b]], (0, 2, 1)) @ R[b]) for b in K}
Ry = lambda a: np.stack([np.stack([np.cos(a), 0 * a, np.sin(a)], -1), np.stack([0 * a, 0 * a + 1, 0 * a], -1), np.stack([-np.sin(a), 0 * a, np.cos(a)], -1)], -2)
def turn(R, a): return {b: Ry(a) @ v for b, v in R.items()}
def slerp(a, b, w): q = Ro.from_matrix(a); d = q.inv() * Ro.from_matrix(b); return (q * Ro.from_rotvec(d.as_rotvec() * w[:, None])).as_matrix()
def pack(name, R, hp, fps, v, loop):
    L = local(R); q = np.stack([Ro.from_matrix(L[b]).as_quat() for b in K], 1); 
    for k in range(len(K)):
        for i in range(1, len(q)):
            if q[i, k] @ q[i - 1, k] < 0: q[i, k] *= -1
    return dict(name=name, fps=fps, n=len(q), v=round(float(v), 4), loop=int(loop), hips=hp, q=q)
def loop_cmu(name, c, lo, hi, a=0., b=1., air=False, maxturn=14, still=False, vmin=.12):
    """meilleure boucle entre lo et hi secondes : poses et vitesses proches aux deux bouts, trajet droit"""
    R, root, ft, sc, fps = cmu(c); F = len(root); h, p = grounded(R, ft, sc, air); feat = np.concatenate([p[k] * w for k, w in (('footL', 1.6), ('footR', 1.6), ('shinL', 1), ('shinR', 1), ('handL', .8), ('handR', .8), ('foreL', .6), ('foreR', .6), ('head', 1), ('chest', 1))], 1); lat = p['thighL'] - p['thighR']; yaw = np.unwrap(np.arctan2(lat[:, 0], lat[:, 2]) - np.pi / 2); ys = gf(yaw, fps * .45); 
    def al(i): 
        q = feat[i].reshape(-1, 3) @ Ry(np.array([-ys[i]]))[0].T; v = (feat[min(F - 1, i + 1)] - feat[i - 1]).reshape(-1, 3) @ Ry(np.array([-ys[i]]))[0].T * fps * .5; return np.concatenate([q.ravel(), v.ravel() * .16])
    BL = 7; i0, i1 = max(BL + 1, int(F * a)), min(F - 2, int(F * b)); X = {i: al(i) for i in range(i0, i1)}; best = (1e9,)
    for i in range(i0, i1, 2):
        for j in range(i + int(lo * fps), min(i1, i + int(hi * fps)), 1):
            ch = root[j] - root[i]; ch = ch[[0, 2]]; T = (j - i) / fps; dt = abs(np.degrees(ys[j] - ys[i])); 
            if not still:
                if np.linalg.norm(ch) < vmin * T or dt > maxturn: continue
                pa = np.linalg.norm(np.diff(gf(root[i:j + 1][:, [0, 2]], 6, axis=0), axis=0), axis=1).sum(); 
                if np.linalg.norm(ch) < .90 * pa: continue
            d = np.linalg.norm(X[i] - X[j]) + dt * .006 - .010 * T
            if d < best[0]: best = (d, i, j)
    d, i, j = best; n = j - i; ch = root[j] - root[i]; T = n / fps; dy = ys[j] - ys[i]; k = np.arange(n) / n; al_ = lambda s, t: (np.arange(s, t))
    if still: base = np.mean(ys[i:j]); v = 0.
    else: base = np.arctan2(ch[0], ch[2]); v = np.hypot(ch[0], ch[2]) / T
    corr = -(base + dy * (k - .5)); r2 = turn({b: q[i:j] for b, q in R.items()}, corr); pr = {b: q[i - BL:i] for b, q in R.items()}; pr = turn(pr, -(base + dy * (np.arange(-BL, 0) / n - .5) )); w = (np.arange(BL) + 1) / (BL + 1); w = w * w * (3 - 2 * w)
    for b in K: r2[b][-BL:] = slerp(r2[b][-BL:], pr[b], w)
    rel = root[i - BL:j] - root[i] - np.outer(np.arange(-BL, n) / n, ch * [1, 0, 1]); rel[:, 1] = 0; rel = (Ry(np.array([-base])) @ rel[..., None])[..., 0]; rl = rel[BL:].copy(); rl[-BL:] = rl[-BL:] * (1 - w[:, None]) + rel[:BL] * w[:, None]; rl[:, 0] -= rl[:, 0].mean(); rl[:, 2] -= rl[:, 2].mean(); hh = h[i:j].copy(); hh[-BL:] = hh[-BL:] * (1 - w) + h[i - BL:i] * w; rl[:, 1] = hh; print(f'{name:12s} {c} {i/fps:.1f}-{j/fps:.1f}s  T {T:.2f}  v {v:.2f} m/s  ecart {d:.3f}'); return pack(name, r2, rl, fps, v, True)
def clip_ual(name, n, loop=False, v=0., a=0., b=1., air=False, inplace=True):
    R, root, ft, sc, fps = ual(n); F = len(root); s, e = int(F * a), max(int(F * b), 1); h, p = grounded(R, ft, sc, air); r = root[s:e] * sc; r = r - r[0] * [1, 0, 1] if not loop else r - r.mean(0) * [1, 0, 1]; r[:, 1] = h[s:e]; print(f'{name:12s} {n} {e-s} images'); return pack(name, {b: q[s:e] for b, q in R.items()}, r, fps, v, loop)
def view(cl, path, cols=12):
    import cv2; W, H = 118, 185; rows = []
    for c in cl:
        im = np.full((H, W * cols, 3), 245, np.uint8); idx = np.linspace(0, c['n'] - 1, cols).astype(int); q = c['q'][idx]; R = {}; p = {'hips': c['hips'][idx]}
        for k, b in enumerate(K): m = Ro.from_quat(q[:, k]).as_matrix(); R[b] = m if b == 'hips' else R[KP[b]] @ m
        for b in K[1:]: p[b] = p[KP[b]] + R[KP[b]] @ (B(b) - B(KP[b]))
        for s in 'LR': p['tip' + s] = p['toe' + s] + R['toe' + s] @ np.array([0, -.02, .06]); p['fin' + s] = p['hand' + s] + R['hand' + s] @ (AD * [1 if s == 'L' else -1, 1, 1] * .15)
        p['top'] = p['head'] + R['head'] @ np.array([0, .2, 0]); E = [(KP[b], b) for b in K[1:]] + [('head', 'top')] + [(a + s, b + s) for s in 'LR' for a, b in (('toe', 'tip'), ('hand', 'fin'))]; a = np.radians(35); ax = np.array([np.sin(a), 0, np.cos(a)])
        for f in range(cols):
            cv2.line(im, (W * f, H - 10), (W * f + W, H - 10), (190, 190, 190), 1)
            for u, v in E: x0, x1 = p[u][f] @ ax * 88 + W * f + W / 2, p[v][f] @ ax * 88 + W * f + W / 2; col = (200, 60, 30) if v.endswith('L') else (30, 40, 210) if v.endswith('R') else (40, 40, 40); cv2.line(im, (int(x0), int(H - 10 - p[u][f][1] * 88)), (int(x1), int(H - 10 - p[v][f][1] * 88)), col, 2, cv2.LINE_AA)
        cv2.putText(im, f"{c['name']} {c['n']/c['fps']:.2f}s {c['v']:.2f}m/s", (4, 13), cv2.FONT_HERSHEY_SIMPLEX, .42, (0, 120, 0), 1, cv2.LINE_AA); rows.append(im)
    cv2.imwrite(path, np.vstack(rows), [1, 84])
