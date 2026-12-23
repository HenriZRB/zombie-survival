# Corps réalistes, mouvements et sang

Ces outils fabriquent les fichiers de `src/assets/`. Le jeu ne les exécute jamais.

- Corps, peaux, cheveux, habits : MakeHuman (CC0), données converties par NastyFFM/HumanGenWeb.
- Mouvements : CMU Graphics Lab Motion Capture Database (BVH de una-dinosauria/cmu-mocap) et Universal Animation Library 1 et 2 de Quaternius (CC0).
- `looks.py` décrit chaque corps, `paint.py` peint la peau, les plaies et le sang, `pack.mjs` simplifie (meshoptimizer, MIT) et emballe.
- `mkclips.py` découpe les boucles de marche.
- `sph.c` simule la gerbe de sang, `decal.py` dessine les taches.
