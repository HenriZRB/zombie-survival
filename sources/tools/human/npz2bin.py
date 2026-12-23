import numpy as np, sys, json
for n in sys.argv[1:]:
    z = np.load(f'/home/claude/hum/out/{n}.npz'); h = {}; b = bytearray()
    for k, t in (('P', 'f4'), ('N', 'f4'), ('U', 'f4'), ('T', 'u4'), ('ix', 'f4'), ('w', 'f4'), ('S', 'f4'), ('part', 'f4'), ('eyes', 'f4'), ('mouth', 'f4')): a = z[k].astype('<' + t).ravel(); h[k] = [len(b), len(a), t]; b += a.tobytes()
    open(f'/home/claude/hum/out/{n}.bin', 'wb').write(b); json.dump(h, open(f'/home/claude/hum/out/{n}.json', 'w'))
