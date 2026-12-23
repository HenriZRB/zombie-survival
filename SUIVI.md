# Suivi du RPG zombie

Dernière mise à jour : 23 décembre 2026, version 18.

- Jeu en ligne : https://henrizrb.github.io/zombie-survival/
- Dépôt : HenriZRB/zombie-survival. `index.html` est le jeu complet, `sources/` contient le code et ce fichier.
- Le numéro de version se lit dans la pause, à côté de « Paused ».

## État par phase du document

| Phase | État | Écarts avec le document |
|---|---|---|
| 1. Monde et rendu | Fait | Fluidité jamais mesurée sur un vrai iPhone ni sur la RTX 5070 |
| 2. Rotfield (Saint-Aubin) et 25 cabanes | Fait | Départ sur la place de Rotfield, sur demande, et non dans une cabane |
| 3. Gallowtide (Port-Sable), Ashforge (Les Fourneaux) | Fait | |
| 4. Wraithpeak (Val-Noir), Camp Cerberus (Camp Delta) | Fait | |
| 5. Dreadhaven (Belrive), 5 lieux isolés, carte | Fait | |
| 6. Fouille et survie | Fait | Coffres à la place de la fouille des meubles. Sac de 100, 200 ou 300 au lieu de 24 cases |
| 7. Armes | Fait | 15 armes au lieu de 11 |
| 8. Zombies et ragdolls | Fait | Ils entrent par les portes, jamais par les fenêtres |
| 9. Barricades et finition | Fait | Mesures sur iPhone et PC à faire |

## Ce qui a été ajouté en plus, sur demande

- Animaux (chiens, chats, cerfs, biches, sangliers, lapins, corbeaux), certains infectés. On peut adopter un chien.
- Tags, la monnaie : coffres, bêtes, zombies, arbres, nuits survécues.
- Shop : carte des maisons explorées, prix, achat. Une maison achetée se nettoie, se meuble, se peint et se surélève.
- Mode construction (murs, sols, toits, escaliers, meubles, décoration) avec les matériaux trouvés.
- Craft : camp, soins, munitions, équipement, défenses.
- Hache, arbres à abattre, viande à cuire.
- 38 voitures à conduire, avec dégâts et réparation.
- Mini-carte avec plan intérieur des maisons et étages.
- Caméra libre à deux doigts, jusqu'à la première personne.
- Défenses rares : baliste, canon, tourelle laser, mines.
- Largage militaire : un avion lâche une caisse sous parachute, signalée par une fumée orange.
- Cartes au trésor.
- Lune rouge : la nuit du jour 2, puis une nuit sur trois. Les morts viennent en nombre, la récompense de l'aube est plus forte.

## Versions

| Version | Contenu |
|---|---|
| 6 | Rotfield, ville de départ, maisons où l'on entre |
| 7 | Bras et armes corrigés, plus de fumée noire, graphismes HD sur téléphone |
| 8 | Caméra à deux doigts, première personne, balistique, impacts, vitres |
| 9 | Animaux, Tags, sac de 100, 200 ou 300, butin refait, hache et arbres |
| 10 | Mini-carte avec plan des maisons, Shop, achat et nettoyage, Craft, construction |
| 11 | Voitures à conduire |
| 12 | Cinq autres villes : 99 bâtiments et 4 tours (le message du commit dit 82, c'est une erreur) |
| 13 | Zombies la nuit, barricades de porte, lampe torche |
| 14 | 25 cabanes et 5 lieux isolés |
| 15 | Défenses à poser, largage, faim, zombies dans la galerie |
| 16 | Nuits de lune rouge, sons équilibrés, peinture des étages ajoutés corrigée |
| 17 | Poids des armes, balles et sang refaits, gestes de soin, viande lancée au chien, portière et moteur physique Rapier, coffres à casser, cuivre |
| 18 | Zombies refaits sur de vrais corps humains (13 corps, vraies démarches enregistrées), chutes physiques dans Rapier, membres arrachés, sang simulé, apparition à plus de 62 m, enchaînement au couteau |

## Ressources libres utilisées

| Ressource | Usage | Licence |
|---|---|---|
| three.js r170 | Rendu 3D | MIT |
| Rapier 0.19.3 | Voiture, corps qui tombent | Apache 2.0 |
| MakeHuman | Corps, visages, peaux, cheveux, habits | CC0 |
| CMU Motion Capture Database | Démarches des zombies | Usage libre, citation demandée |
| Universal Animation Library 1 et 2 (Quaternius) | Attaques, attente, se relever, course | CC0 |

Les outils qui préparent ces fichiers sont dans `sources/tools/human/`.

## Décisions prises

- **Langue** : tout le jeu est en anglais. Les noms de lieux sont inventés.
- **Personnage** : un soldat (treillis, gilet, casque, cagoule, gants). Direction visuelle proche de Bodycam. L'effet se coupe dans Pause, Camera look, Clean.
- **Vitesses** : 1,9 / 4,3 / 6,9 m/s. On n'avance que tant que le doigt pousse le joystick. Pas de glissade, sur demande.
- **Emplacements d'armes** : 4, puis 5 avec le Ranger Rucksack.
- **Sac** : 100 au départ, 200 avec le Patrol Pack, 300 avec le Ranger Rucksack. Munitions, Tags et matériaux ne comptent pas.
- **Take All** : prend les 5 objets les plus importants. Les munitions viennent toutes seules.
- **Zombies** : aucun entre 6 h et 21 h. Toast à 20 h 21. Ils naissent hors de la vue. Récompense à l'aube.
- **Mort** : l'équipement reste au sol à l'endroit de la mort. Tags et matériaux sont gardés. Retour à la maison principale.
- **Faim** : de 100 à 0 en 40 minutes, plus vite en courant. À zéro, la vie descend jusqu'à 8 mais la faim ne tue pas.
- **Qualité** : `hd` choisi seul sur les iPhone récents, `tel` sinon, `moyen` et `ultra` sur PC. Si le jeu est fermé de force par le téléphone, il redémarre en `tel`.
- **Sauvegarde** : toutes les 10 s, à la pause et à la fermeture, avec Export et Import en texte.
- **Matières, modèles, sons** : tout est calculé au chargement. Rien n'est téléchargé.
- **Moteur physique** : Rapier 0.19.3 (Apache 2.0), inclus dans le fichier, pour la voiture conduite. Les voitures garées gardent l'ancien calcul, plus léger.
- **Économie** : environ 1 000 Tags dans les 10 premiers coffres, pour une première maison à 900 Tags ou moins.

## Erreur corrigée à retenir

Le bras gauche étiré, l'arme qui disparaissait et la fumée noire avaient une seule cause : une variable `fw` déclarée deux fois dans le même calcul, qui donnait des valeurs invalides. Ce n'était pas un défaut de Safari, comme cela avait été écrit au début. La règle ESLint `no-use-before-define` bloque maintenant ce type d'erreur à l'assemblage.

## Limites connues

- Fluidité, chaleur et mémoire non mesurées sur un vrai iPhone : l'environnement de test n'a pas de carte graphique.
- Sons créés par le code, jamais écoutés par une oreille humaine pendant les essais.
- Conduite et recul réglés par calcul et par images, pas avec un pouce sur un écran.
- Mémoire graphique mesurée en HD : 440 Mo au plus, stable en passant d'une ville à l'autre.
- Les zombies ne passent pas par les fenêtres.
- Pendant la pose d'une tourelle, l'aperçu ne montre que son pied.

## Reprendre le travail

- `npm install`, puis `node build.mjs` : crée `dist/index.html`.
- Augmenter `BUILD` dans `src/config.js` à chaque mise en ligne.
- `tools/phone.mjs` prend des images à la taille d'un iPhone 16 : `Q=hd node tools/phone.mjs <nom> tools/s/<scénario>.mjs 393`.
- `tools/fuzz.mjs` joue au hasard et signale les fautes : `N=50 SEED=1 node tools/fuzz.mjs <fichier>`, où N compte des tranches de 2 000 images.
- `tools/mem.mjs` mesure la mémoire graphique en faisant le tour des villes, `tools/son2.mjs` le niveau de chaque son, `tools/saves.mjs` la reprise d'anciennes parties.
- `tools/touch2.mjs`, `touch3.mjs`, `touch4.mjs` jouent avec de vrais contacts de doigts. `tools/auto.mjs` vérifie le démarrage.

## Prochaine tâche

Attendre les retours d'une vraie partie sur iPhone, puis régler la fluidité et les sensations.
