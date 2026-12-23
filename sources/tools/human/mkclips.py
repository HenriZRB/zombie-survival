from clips import *
C = [loop_cmu('zombie', '120_22', 2.0, 5.0), loop_cmu('bras', '104_41', 2.0, 5.0), loop_cmu('momie', '91_05', 2.0, 4.5), loop_cmu('boite', '77_19', 1.4, 4.0), loop_cmu('boite2', '77_22', 1.4, 4.0), loop_cmu('traine', '91_25', 2.0, 5.0), loop_cmu('jambe', '91_24', 2.0, 5.0), loop_cmu('ivre', '137_16', 1.6, 4.5, a=.30, b=.95, vmin=.45), loop_cmu('vieux', '137_33', 1.6, 4.5), loop_cmu('penche', '136_01', 1.6, 4.0), loop_cmu('ventre', '91_26', 2.0, 4.5), loop_cmu('trebuche', '104_13', 1.0, 3.0, air=True, maxturn=25), loop_cmu('folle', '104_16', .7, 2.2, air=True, maxturn=25), loop_cmu('course', '104_37', .5, 1.0, air=True, maxturn=25), loop_cmu('attend', '137_15', 2.5, 6.0, still=True), loop_cmu('attend2', '137_32', 2.5, 6.0, still=True)]
C += [clip_ual('zidle', 'Zombie_Idle_Loop', True), clip_ual('zwalk', 'Zombie_Walk_Fwd_Loop', True), clip_ual('griffe', 'Zombie_Scratch'), clip_ual('crochet', 'Melee_Hook'), clip_ual('leve', 'LayToIdle'), clip_ual('recule', 'Hit_Knockback'), clip_ual('sprint', 'Sprint_Loop', True, air=True), clip_ual('trot', 'Jog_Fwd_Loop', True, air=True), clip_ual('mort1', 'Death01')]
view(C, '/tmp/net/c1.jpg'); import pickle, zlib; pickle.dump(C, open('/home/claude/hum/clips.pkl', 'wb'))

# vitesse des marches sur place : recul du pied posé
for c in C:
    if c['loop'] and c['v'] == 0 and c['name'] in ('zwalk', 'sprint', 'trot'):
        q = c['q']; R = {}; p = {'hips': c['hips']}
        for k, b in enumerate(K): m = Ro.from_quat(q[:, k]).as_matrix(); R[b] = m if b == 'hips' else R[KP[b]] @ m
        for b in K[1:]: p[b] = p[KP[b]] + R[KP[b]] @ (B(b) - B(KP[b]))
        vs = []
        for s in 'LR': y = p['toe' + s][:, 1]; g = y < y.min() + .03; dz = np.gradient(p['toe' + s][:, 2]) * c['fps']; vs += list(-dz[g & (dz < 0)])
        c['v'] = round(float(np.median(vs)), 3); print(c['name'], c['v'])
# fichier : entête JSON puis hanches et rotations sur 16 bits, en différences
out = bytearray(); H = []
for c in C:
    st = 1 if c['name'] in ('griffe', 'crochet', 'folle', 'course', 'sprint', 'trot', 'recule', 'leve', 'trebuche', 'mort1') else 1
    h = np.round(c['hips'] * 8192).astype(np.int32); q = np.round(c['q'] * 32767).astype(np.int32); a = np.concatenate([h, q.reshape(len(q), -1)], 1); d = np.diff(a, axis=0, prepend=0); d = ((d + 32768) & 65535) - 32768; z = ((d << 1) ^ (d >> 31)) & 65535; z = z.T.astype(np.uint16); H.append([c['name'], c['n'], c['fps'], c['v'], c['loop']]); out += (z & 255).astype(np.uint8).tobytes() + (z >> 8).astype(np.uint8).tobytes()
hd = json.dumps(dict(K=K, C=H)).encode(); co = zlib.compressobj(9, zlib.DEFLATED, -15); b = np.uint32(len(hd)).tobytes() + hd + bytes(out); z = co.compress(b) + co.flush(); open('/home/claude/rpgz/src/assets/clips.bin', 'wb').write(z); print('mouvements', len(b) // 1024, '->', len(z) // 1024, 'Ko')
