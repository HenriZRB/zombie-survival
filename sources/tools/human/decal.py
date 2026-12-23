# Taches de sang : gouttes projetées, éclaboussures, coulures, flaques. Un canal : épaisseur.
import numpy as np, cv2, ctypes, sys
sys.path.insert(0, '/home/claude/hum'); from bake import noise
Z = 1024; yy, xx = np.mgrid[0:Z, 0:Z].astype(np.float32) / Z * 2 - 1
def nz(f, sd, o=4): return noise(np.stack([xx, yy, np.zeros_like(xx)], -1), f, sd, o)
sm = lambda a, b, x: (lambda t: t * t * (3 - 2 * t))(np.clip((x - a) / (b - a), 0, 1))
def drop(T, R, x, y, r, ang=0., el=1., tail=0., rough=.12):
    m = int(np.ceil((r * el * (1 + tail) + r) * Z * .75)) + 3; cx, cy = (x + 1) * Z / 2, (y + 1) * Z / 2; x0, x1, y0, y1 = int(max(0, cx - m)), int(min(Z, cx + m)), int(max(0, cy - m)), int(min(Z, cy + m))
    if x1 <= x0 or y1 <= y0: return
    u, v = xx[y0:y1, x0:x1] - x, yy[y0:y1, x0:x1] - y; c, s = np.cos(ang), np.sin(ang); a, b = u * c + v * s, -u * s + v * c; k = np.where(a > 0, el * (1 + tail), el); w = 1 - tail * .75 * np.clip(a / (r * el * (1 + tail) + 1e-6), 0, 1); th = np.arctan2(b, a); p = R.uniform(0, 6.28, 5); e = 1 + rough * (np.sin(th * 5 + p[0]) * .4 + np.sin(th * 9 + p[1]) * .35 + np.sin(th * 14 + p[2]) * .25 + np.sin(th * 23 + p[3]) * .2); d = np.sqrt((a / (r * k)) ** 2 + (b / (r * np.maximum(w, .1))) ** 2) / e; px = 2. / Z / r; q = sm(1 + px, 1 - max(px, .10), d) * (.55 + .45 * np.sqrt(np.clip(1 - d * d, 0, 1))); T[y0:y1, x0:x1] = np.maximum(T[y0:y1, x0:x1], q)
def spray(sd):   # gerbe partie de la gauche
    R = np.random.RandomState(sd); T = np.zeros((Z, Z), np.float32); ox = -1.0
    for i in range(R.randint(300, 420)):
        a = R.normal(0, .30); d = np.clip(R.gamma(3.2, .24), .1, 1.9); x, y = ox + np.cos(a) * d, np.sin(a) * d; r = np.clip(np.exp(R.normal(-4.55, .62)), .004, .055) * (1.15 - .35 * d); drop(T, R, x, y, r, a, 1.2 + 1.6 * R.rand() * d, R.uniform(.2, 1.3), .10)
    for i in range(7): a = R.normal(0, .20); d = R.uniform(.25, .95); drop(T, R, ox + np.cos(a) * d, np.sin(a) * d, R.uniform(.05, .105), a, R.uniform(1.2, 2.1), R.uniform(.2, .8), .26)
    n = nz(5, sd * 1.7); core = sm(.34, .20, np.hypot((xx + .52) * .62, yy * 1.25) + (n - .5) * .55); T = np.maximum(T, core * (.72 + .28 * nz(9, sd))); return T
def splash(sd):  # chute à plat, couronne de gouttes
    R = np.random.RandomState(sd); T = np.zeros((Z, Z), np.float32); n = nz(3.2, sd * 2.3); th = np.arctan2(yy, xx); k = R.randint(9, 15); ph = R.uniform(0, 6.28, 4); sp = np.maximum(0, np.sin(th * k + ph[0]) * .5 + np.sin(th * (k + 5) + ph[1]) * .35 + np.sin(th * 3 + ph[2]) * .3); r0 = .30 + .16 * sp ** 2 + (n - .5) * .34; d = np.hypot(xx, yy); T = sm(.02, -.03, d - r0) * (.70 + .30 * nz(7, sd))
    for i in range(R.randint(60, 110)): a = R.uniform(0, 6.28); d = np.clip(R.normal(.60, .17), .36, .97); r = np.clip(np.exp(R.normal(-4.1, .55)), .005, .05); drop(T, R, np.cos(a) * d, np.sin(a) * d, r, a, R.uniform(1., 1.9), R.uniform(0, .7), .12)
    return T
def drips(sd):   # quelques gouttes tombées
    R = np.random.RandomState(sd); T = np.zeros((Z, Z), np.float32)
    for i in range(R.randint(7, 13)):
        x, y = R.normal(0, .36, 2); r = R.uniform(.035, .13); drop(T, R, x, y, r, 0, 1, 0, .10)
        for j in range(R.randint(3, 12)): a = R.uniform(0, 6.28); d = r * R.uniform(1.25, 2.4); drop(T, R, x + np.cos(a) * d, y + np.sin(a) * d, r * R.uniform(.05, .16), a, R.uniform(1, 2), .5, .05)
    return T
def wall(sd):    # sur un mur : gerbe puis coulures (bas de l'image = bas du mur)
    R = np.random.RandomState(sd); T = np.zeros((Z, Z), np.float32); cy = -.42
    for i in range(R.randint(170, 260)): a = R.uniform(0, 6.28); d = np.abs(R.normal(0, .36)); x, y = np.cos(a) * d * 1.15, cy + np.sin(a) * d * .85; r = np.clip(np.exp(R.normal(-4.25, .62)), .004, .06); drop(T, R, x, y, r, a, R.uniform(1, 1.9), R.uniform(0, .9), .12)
    n = nz(4, sd * 3.1); core = sm(.03, -.05, np.hypot(xx, (yy - cy) * 1.15) - .20 - (n - .5) * .55); T = np.maximum(T, core * (.72 + .28 * nz(8, sd)))
    for i in range(R.randint(9, 15)):
        x0 = R.normal(0, .22); y0 = cy + R.uniform(-.05, .16); L = R.gamma(2.2, .26); w = R.uniform(.007, .021); wob = R.uniform(0, 6.28); X = x0 + .012 * np.sin(yy * 9 + wob) + .006 * np.sin(yy * 23 + wob * 2); u = (yy - y0) / L; q = sm(w * 1.15, w * .55, np.abs(xx - X)) * (u > 0) * (u < 1) * (.62 + .2 * u); T = np.maximum(T, q); drop(T, R, x0 + .012 * np.sin((y0 + L) * 9 + wob), min(.95, y0 + L), w * 1.75, 1.57, 1.35, 0, .05)
    return T
def pool(sd):    # flaque : la valeur baisse doucement vers le bord, la flaque grandit en abaissant le seuil
    R = np.random.RandomState(sd); n = nz(1.7, sd * 1.9, 3); m = nz(4.2, sd * 3.3, 3); d = np.hypot(xx * R.uniform(.88, 1.12), yy) + (n - .5) * .62 + (m - .5) * .16; return np.clip(1.06 - d * 1.02, 0, 1) * sm(1.0, .93, np.maximum(np.abs(xx), np.abs(yy)))
L = [spray(1), spray(2), spray(3), spray(4), splash(5), splash(6), splash(7), splash(8), drips(9), drips(10), drips(11), wall(12), wall(13), wall(14), pool(15), pool(16)]; S = 256; A = np.zeros((4 * S, 4 * S), np.float32)
for i, t in enumerate(L): A[(i // 4) * S:(i // 4 + 1) * S, (i % 4) * S:(i % 4 + 1) * S] = cv2.resize(t.astype(np.float32), (S, S), interpolation=cv2.INTER_AREA)
np.save('decal.npy', A); cv2.imwrite('/tmp/net/dc.jpg', (np.stack([(.62 * (1 - A) + A * .05), (.62 * (1 - A) + A * .05), (.62 * (1 - A) + A * (.55 - .3 * A))], -1) * 255).clip(0, 255).astype(np.uint8))
from PIL import Image
g = []
for f in ('g1', 'g2'): d = open(f + '.bin', 'rb').read(); W, H = np.frombuffer(d, '<i4', 2); a = np.frombuffer(d, '<f4', W * H * 2, 8).reshape(2, H, W); g += [a[0], a[1] * 1.3]
G = np.vstack(g); D = '/home/claude/rpgz/src/assets/'; Image.fromarray((np.clip(G, 0, 1) * 255).astype(np.uint8)).convert('RGB').save(D + 'x-gerbe.webp', 'WEBP', quality=62, method=6); Image.fromarray((A.clip(0, 1) * 255).astype(np.uint8)).convert('RGB').save(D + 'x-taches.webp', 'WEBP', quality=72, method=6); import os; print(G.shape, os.path.getsize(D + 'x-gerbe.webp') // 1024, os.path.getsize(D + 'x-taches.webp') // 1024)
