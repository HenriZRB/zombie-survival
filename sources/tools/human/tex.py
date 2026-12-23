import sys, numpy as np
from PIL import Image
D = '/home/claude/rpgz/src/assets/'
for n in sys.argv[1:]:
    a = Image.open(f'/home/claude/hum/out/{n}_a.png'); q = np.array(a); a = a if q[..., 3].min() < 255 else a.convert('RGB'); a.save(D + f't-{n}.webp', 'WEBP', quality=78, method=6, alpha_quality=50); x = np.array(Image.open(f'/home/claude/hum/out/{n}_x.png').convert('RGB')); Image.fromarray(np.concatenate([x[..., 0], x[..., 1], x[..., 2]], 0)).convert('RGB').save(D + f'n-{n}.webp', 'WEBP', quality=66, method=6)
