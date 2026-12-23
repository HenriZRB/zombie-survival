import sys; from paint import *
import pickle
def save(name, L, seed=1, size=1024):
    m = build(L, size, seed); a, x = finish(m, L, seed); cv2.imwrite(f'out/{name}_a.png', a[..., [2, 1, 0, 3]]); cv2.imwrite(f'out/{name}_x.png', x[..., [2, 1, 0]]); np.savez(f'out/{name}.npz', P=m['P'], N=m['N'], U=m['U'], T=m['T'], ix=m['ix'], w=m['w'], S=m['S'], part=m['part'], eyes=np.array(m['eyes']), mouth=np.array(m['mouth'])); print(name, len(m['P']), len(m['T']), 'ech', round(m['g'], 3), round(m['M'].mean(), 3)); return m
