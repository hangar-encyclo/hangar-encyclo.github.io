# Maquettes 3D procédurales — format des fichiers `specs/<id>.json`

Objectif : chaque avion doit être reconnaissable au premier coup d'œil, de toutes les vues, comme une maquette fidèle. Il faut des proportions réelles et des formes caractéristiques exactes : voilure, fuselage, entrées d'air, dérives, tuyères, verrière, détails distinctifs.

Le moteur est `tools/plane3d.js (copie identique au moteur intégré dans index.html)` (three.js r128). Ne le modifie pas. S'il te manque une fonction, dis-le dans ton rapport.

## Rendu de contrôle

```
(pas d’outil de rendu fourni : vérifie la maquette en ouvrant index.html avec Playwright, dossier de l’avion, vue 3D)
```

L'image `out/<id>.png` montre 6 vues : 3/4 avant, dessus (nez en haut), profil (nez à gauche), face, 3/4 arrière, dessous. Regarde-la avec l'outil Read après chaque modification. Itère jusqu'à ce que l'avion soit fidèle sur toutes les vues, en comparant mentalement à des vues 3 faces réelles.

## Repère et unités

- Unités : mètres.
- x : du nez (x = 0) vers la queue.
- y : vers le haut. L'axe du fuselage est vers y = 0.
- z : latéral ; +z = côté gauche du pilote (bâbord).
- Les éléments avec un `z` non nul sont dupliqués en miroir automatiquement : décris seulement le côté +z.

## Champs

- `L` : longueur hors tout (m). `H` : hauteur hors tout, train sorti, du sol au sommet de la dérive (m).
  - Le sol est calculé ainsi : sommet de dérive − H.
  - L'envergure résulte des ailes et des éventuels missiles de bout d'aile : elle doit correspondre à la valeur réelle.
- `color` (peinture principale, "#rrggbb"), `color2` (arceaux de verrière et parties secondaires), `glass` (teinte de la verrière).
- `fus` : sections du fuselage, du nez à l'arrière, sous la forme `[x, w, yt, yb, yc, nu, nl]`.
  - `w` = demi-largeur ; `yt` = altitude du dessus ; `yb` = altitude du dessous ; `yc` = altitude de la largeur maximale (ligne de chine) ; `nu` et `nl` = exposants des moitiés haute et basse.
  - Exposant 2 = ellipse ; 3 à 6 = section carrée arrondie ; 1,2 à 1,6 = losange à arête vive (chines des avions furtifs).
  - L'interpolation est lisse : mets assez de sections pour bien suivre le galbe réel. Pour un nez pointu, première section `[0,0,0,0,0,2,2]`.
- `bodies` : corps secondaires (nacelles moteur, conduits d'entrée d'air, carénages, LERX épais, poutres), au même format de sections dans `st`, plus :
  - `z`, `y` : décalage du corps, miroir automatique si `z` ≠ 0 ;
  - `open: true` : bouche d'entrée d'air noire à l'avant ;
  - `shear: [x0, x1, ky, kz]` : incline la face avant. Les points avancent ou reculent de `ky·(y − yc)` + `kz·|z|`, puis l'effet s'estompe jusqu'à x1. Exemples : face d'entrée oblique, prise caret, menton.
  - `cap: true` : ferme l'arrière ;
  - `mat: "skin2"` : deuxième couleur.
- `wings` : surfaces portantes horizontales (ailes, plans canard, stabilisateurs, LEVCON), au format `{"secs":[[z, xBA, xBF, y], …], "t": épaisseur relative}`.
  - Sections du pied vers le saumon, z croissant. Le pied doit être enterré dans le fuselage.
  - `y` par section permet le dièdre ou l'anhédral.
  - Un 5e nombre optionnel donne l'épaisseur locale.
- `fins` : dérives, au format `{"y": base, "z": position latérale, "cant": inclinaison vers l'extérieur en degrés, "secs":[[s, xBA, xBF], …], "t": …}`, avec s = hauteur le long de la dérive depuis la base.
- `canopy` : verrière.
  - `st` : sections au même format que `fus`, en forme de bulle dont la moitié basse est cachée dans le fuselage.
  - `frames: [x, …]` : arceaux.
- `nozzles` : tuyères.
  - Rondes : `{"x": début, "y", "z", "r": rayon, "len", "exit": rapport du rayon de sortie}`.
  - 2D (plates) : ajouter `"flat": true, "w", "h"`.
- `stores` : missiles ou nacelles de bout d'aile, au format `{"x","y","z","len","r","fins":true|false,"nose": longueur du cône / r,"mat":"white"|"skin"|"dark"}`.
- `probe` : perche de ravitaillement, au format `{"x","y","z","len"}`. `balls` : boules optroniques / IRST, au format `[{"x","y","z","r"}]`.
- `gear` : train d'atterrissage, au format `{"xn": x du train avant, "xm": x du train principal, "track": voie, "rn": rayon roue avant, "rm": rayon roue principale}`.

## Règles

- Dimensions réelles : longueur, envergure et hauteur se trouvent dans les sources de la fiche. Utilise aussi ta connaissance des flèches de bord d'attaque, des cordes, de la position des éléments et des surfaces alaires réelles.
- Ne télécharge et ne copie aucun modèle 3D ni aucune image. Tout est construit à partir de dimensions et de descriptions publiques.
- Couleur : la peinture réelle et typique de cette version.
- Le fichier doit rester du JSON valide.
- Ton rapport final tient en 6 lignes : ce qui rend l'avion reconnaissable dans ta maquette, et les limites restantes du moteur.
