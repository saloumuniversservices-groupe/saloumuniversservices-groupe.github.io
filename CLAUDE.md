# Site public et boutiques Saloum Univers Services Groupe

Site vitrine et boutiques en ligne (Saloum Automobile : pièces BMW ; Agro : fruits, légumes, tilapias),
suivi de commande, pages légales. Publié par GitHub Pages sur https://saloumuniversservices-groupe.com
(fichier `CNAME`, `.nojekyll` : les fichiers sont servis tels quels).

## Langue
- Répondre à l'utilisateur en français simple. Commentaires du code et messages de commit en français.
- Le site existe en **deux langues**. Chaque page française a sa page anglaise, et une modification se fait dans les deux :

  | Français | Anglais |
  |---|---|
  | `index.html` | `en.html` |
  | `boutique.html` | `shop.html` |
  | `boutique-auto.html` | `shop-auto.html` |
  | `boutique-agro.html` | `shop-agro.html` |
  | `suivi.html` | `track.html` |
  | `cgv.html` | `terms.html` |
  | `confidentialite.html` | `privacy.html` |
  | `suppression-compte.html` | `delete-account.html` |

  Dans `js/shop.js`, les textes passent par `T('français', 'english')`. La langue vient de `data-lang` sur `#shop`.

## Pas de build
- HTML, CSS et JavaScript à la main, sans framework, sans npm et sans étape de build. Ce qui est sur `main` est en ligne.
- Contrôle minimum avant commit : `for f in js/*.js; do node --check "$f" || exit 1; done`
- Pour voir le site : `python3 -m http.server 8000` puis http://localhost:8000. Les boutiques lisent la vraie base Firestore (projet `suns-boutique`).

## Numéros de version des fichiers (cache)
Les pages chargent les fichiers avec un numéro (`style.css?v=…`, `js/shop.js?v=…`, `js/config.js?v=…`, `js/track.js?v=…`, `js/bmw.js?v=…`).
Quand vous modifiez l'un de ces fichiers, augmentez son numéro **dans toutes les pages qui le chargent**
(`grep -l 'shop.js?v=' *.html`), sinon les visiteurs gardent l'ancienne version.

## Organisation
- Les pages HTML sont écrites sur une seule ligne (minifiées à la main). Gardez ce format.
- `boutique-*.html` et `shop-*.html` ne contiennent qu'un `<div id="shop" data-lang data-cats data-shop>`. Toute la boutique est dans `js/shop.js`.
- `js/config.js` : Firebase, catégories, unités et réglages par défaut de la boutique (`window.SHOP_*`).
- `js/bmw.js` : liste des modèles BMW (compatibilité des pièces). `js/track.js` : suivi de commande.
- Vue 360° retirée (décision du propriétaire, 08/12/2026) : `js/spin.js` n'existe plus, les boutiques montrent seulement les photos (gardées chez Cloudflare, medias.saloumuniversservices-groupe.com).
- **Plus de petites photos** (demande du propriétaire, 26/12/2026 : « ajouter toutes les photos qui ont leurs produits dans le logiciel et supprimer toutes les petites photos, sans toucher aux noms et aux références », `shop.js?v=26`) :
  le dossier `img/pieces/` (924 petites photos refaites le 14/12/2026) est retiré, avec `PIECES` et `mini()` de `js/shop.js`. `pic(p)` rend seulement `p.photo` ; une pièce sans photo montre le dessin gris. Ne pas remettre de petite photo (champ `thumb`) sur la boutique.
  Ordre de la liste : en stock d'abord, puis les pièces avec une photo, puis par nom. Les photos viennent des fiches : celles du fournisseur, telles quelles (`photo` = la petite de 200 px pour la liste, `photos` = la galerie), ou nos propres photos.
  Table « Modèle » : `carRows()` range les voitures (BMW, MINI, puis les autres ; série, modèle, année), car la liste commune `settings/shop.cars` reçoit les nouvelles voitures à la fin (les numéros de ligne déjà donnés ne changent jamais).
  **Fait le 26/12/2026** (depuis le compte de Mandiaye, d'après tout le catalogue du site freymall.com, 15 565 pièces) : en plus des 544 pièces de son panier, **533 fiches** (245 visibles) qui ont la même référence chez le fournisseur ont reçu ses photos (`photo`, `photos`, `freySmall`, `freyPic`, `ean`, `cars`, `carsx`, `pair`, `oeAlt`, `engines` ; `updatedBy` « Photos FREY (26/12/2026) ») : 1 928 photos, 346 fiches avec 3 photos ou plus, 187 avec 2. `settings/shop.cars` : 2 696 voitures (216 séries). Jamais le nom, la référence, le prix ni le stock. Mises de côté, sans photo : 12 pièces (8 dont le fournisseur n'a que l'image « pas de photo », 4 autres dont la référence donne chez lui une autre pièce : kit de réparation, autre voiture). Environ 1 500 fiches n'existent pas chez lui : il faut nos propres photos.
- **Boutique Saloum Automobile : pièces en lignes, comme le site de FREY** (demande du propriétaire, 26/12/2026 : « copier exactement le même style d'affichage et d'informations sur notre site, mais avec les noms que Mandiaye utilise », « l'affichage, seulement la boutique ») :
  `boutique-auto.html` et `shop-auto.html` (`body.brand-auto.fx`) : en-tête blanc collé en haut (notre logo, grande recherche rouge, panier avec le nombre et le montant, puis Toutes les pièces, Pièces en stock, Mes souhaits, Suivre ma commande, Devis réparation) ;
  filtres à gauche (plusieurs références à la fois, modèle de voiture, filtre rapide, rayons ; sur téléphone derrière « Filtrer les pièces ») ; une ligne par pièce (`fxRow()` de `js/shop.js`) : photo avec l'état dessous, nom de Mandiaye, référence OE, numéros de remplacement (`altTxt()`),
  modèles, moteurs, garantie, souhaits, stock, prix en rouge, quantité − / +. Panier en tableau. Tout est derrière `AUTO` (`data-shop="auto"`) et les styles `.fx-*` : la boutique Agro ne change pas. Jusqu'à la v24, le numéro du fournisseur n'était pas écrit ; depuis la v25 il l'est (« N° FREY »), voir l'entrée suivante.
  Souhaits gardés sur l'appareil (`suns_souhaits`). Recherche par chiffres : la référence exacte, puis celles qui finissent par ces chiffres, puis les numéros de remplacement.
  **Deux références par pièce, la référence d'origine BMW et la référence FREY** (Cheikh, 26/12/2026 : « tous les produits doivent avoir deux références, celle de FREY et celle de BMW, sans exception, on retire les autres », « ça doit avoir deux cases et on doit les trouver en tapant n'importe laquelle des deux, comme dans le site de FREY ») : la fiche a `ref` (référence d'origine BMW) et **`refFrey`** (référence FREY, une vraie case du logiciel, « Modifier le produit ») ; `fno(p)` de `js/shop.js` = `refFrey`, sinon `freyPic` (qui reste la marque « cette fiche a les photos du fournisseur », ne pas l'enlever). La boutique montre « N° FREY » et « Référence OE » ; on trouve la pièce en écrivant l'une ou l'autre, en entier ou seulement la fin (`score()` : référence BMW exacte 9, référence FREY ou EAN exact 8, fin de la référence BMW 7, fin de la référence FREY 6). **Une pièce qui a les deux ne montre plus les autres références** (« Numéro de remplacement », `oeAlt`) ; rien n'est effacé, et un ancien numéro écrit dans la recherche trouve encore la pièce. Une pièce sans référence FREY ne change pas. Fait le même jour dans la base, depuis le compte de Mandiaye : `refFrey` sur 1 207 fiches (570 visibles) ; la référence BMW de 49 fiches complétée d'après celle que FREY utilise (l'ancienne gardée dans `refOld` et `aka`, la marque de Mandiaye à la fin gardée : F, B, C, -BMW, BOG…) ; 25 fiches ont gardé la leur, car la nouvelle était déjà celle d'une autre fiche. `shop.js?v=27`.
  **Pièces créées sans prix : cachées, puis en ligne toutes seules** (le propriétaire, 26/12/2026 : « on peut cacher les sans prix », « une fois qu'un prix y est mis, elles doivent s'afficher automatiquement sur la boutique », « même pièce, référence différente, prix différent : c'est la qualité, on adopte le même système ») : 853 fiches du panier du fournisseur ont été créées dans la base ce jour-là (`from: 'panier'`, `visible: false`, prix 0, stock 0, `ref` et `refFrey` remplies, photos du fournisseur), et 423 fiches du catalogue étaient déjà cachées sans prix : toutes portent **`autoVis: true`**. Rien n'est à faire dans la boutique : elle montre toujours seulement `visible == true` ; c'est le logiciel (appareil du gérant) qui écrit `visible: true` dès que la fiche a un prix de vente (voir le CLAUDE.md du logiciel, v1015). La pièce arrive alors dans la boutique toute seule, « en rupture » tant que le stock n'est pas entré. **Une même pièce peut exister en plusieurs qualités**, comme chez le fournisseur : même numéro BMW avec une lettre à la fin (« 17118482623 » et « 17118482623 B »), numéro FREY et prix différents : ce sont deux fiches, donc deux lignes dans la boutique ; ne pas les réunir à l'affichage.
  **Photos de FREY telles quelles, logo FREY compris** (même jour : « sans modifier les images de FREY ni son logo », FREY a donné son accord) : champ `freyPic` de la fiche ; `photo` = la petite (liste), `photos[1]` = la grande (fenêtre). Elles remplacent, pour ces pièces, les photos nettoyées du 14/12/2026 (gardées dans `photosOld`). Les autres pièces gardent la petite photo avec notre logo.
  Corrigé en même temps : choisir un modèle (« X3 ») disait « Autre modèle » pour les pièces dont la liste des véhicules est écrite en codes (F25, G01…) ; `compatible()` lit maintenant les codes (`codesP()`).
- **Boutique Saloum Automobile : elle marche comme le site de FREY, sans rien laisser** (le propriétaire, 26/12/2026, photo de la fiche « Coolant Hose » de freymall.com : « ça doit marcher exactement comme ça, sans rien laisser, comme sur FREY », « il faut bien regarder comment fonctionne le site FREY » ; `shop.js?v=25`, `style.css?v=20`). Tout est derrière `AUTO` et les styles `.fx-*` ; la boutique Agro ne change pas.
  **En haut** : Accueil, Toutes les pièces ▾ et Pièces en stock ▾ (au survol, les rayons avec leur nombre : `drawMenus()`), Mes souhaits, Commandes ▾ (Mes commandes, Suivre une commande, Devis réparation) ; la recherche propose des pièces pendant qu'on écrit (`#fxSug`, « référence - nom ») et le texte cherché est en rouge dans les numéros (`hl()`).
  **Accueil** (`body.fx-home`, `drawHome()`) : bandeau, « Nouveautés » (les plus récentes, `createdAt`) et « Meilleures ventes » (champ `top` de la fiche : 1 = la plus vendue ; la rangée ne se montre que si des pièces l'ont), avec « Afficher tout ». La liste est une autre vue (`setView()`, un pas d'historique : le Retour revient à l'accueil).
  **Liste** : pastilles des filtres en haut avec × (`#fxChips`), une ligne par pièce : photo (la souris dessus montre le détail en grand à côté, `#fxLp`), « Minimum : 1 pièce », nom de Mandiaye, **N° FREY** (`freyPic`), référence OE, **EAN** (`ean`), numéros de remplacement, « Va avec (l'autre côté) » (`pair`, lien si la pièce est chez nous), modèles, moteurs, état, garantie, Dernière commande, Dernière quantité commandée, Dernière quantité livrée, souhaits, stock, prix en « F CFA », quantité qu'on peut **écrire** (case entre − et +). En bas : « Total N », 10 / 20 / 50 / 100 par page (gardé sur l'appareil, `suns_par`) et les numéros de page (`pager()`), à la place de « Voir plus ».
  **Filtres** : plusieurs références, **modèle de voiture** (marque BMW ou MINI, puis une ou plusieurs voitures à cocher avec leur nombre de pièces, recherche d'un modèle, touche « Rechercher » : `carList()`, `drawCars()`, `cars`), filtre rapide (Tout, En stock, Pas en stock, Dans le panier, Pas dans le panier, Mes souhaits), rayons.
  **Fiche d'une pièce** (`fiche()`, `openAuto()`) : panneau à droite sur toute la hauteur (`.sheet.fx-dr`), fermé par ✕, un clic à côté, Échap ou le Retour ; « Ouvrir dans un nouvel onglet » = `boutique-auto.html?p=<id>` (la fiche seule sur la page, `one`, `drawOne()`). Grande photo (loupe à la souris, plein écran au toucher), petites photos numérotées dessous (`gal()` : toutes les photos de la fiche sauf la petite de la liste, `freySmall`), tous les numéros, « Votre numéro » (le client écrit son propre numéro pour la pièce, crayon), prix, stock, souhaits, quantité, **Remarque** ; puis deux onglets : **« Modèle »** = la table des voitures (marque, série, modèle, année et mois de début et de fin, moteur, kW, ch, cylindrée, carburant, cylindres, roues motrices, carrosserie), avec une case de filtre sous Marque, Série, Modèle et Moteur ; **« Questions »** = « Poser une question » (elle part sur WhatsApp avec le nom, la référence et le lien de la pièce ; gardée sur l'appareil).
  **Données** (écrites le 26/12/2026 depuis le compte de Mandiaye, d'après les fiches de freymall.com des 544 pièces de son panier) : sur chaque fiche `products` : `ean`, `pair` (références OE de la pièce de l'autre côté), `cars` (numéros de ligne, en base 36, dans la liste des voitures), `carsx` (autres marques que BMW, MINI, Alpina et Rolls-Royce, écrites en une ligne), `freySmall` (adresse de la petite photo de la liste), et `photos` = [petite, grande, puis les autres photos de FREY, telles quelles]. La liste des voitures est une seule fois dans `settings/shop`, champ **`cars`** { t (une ligne par voiture : série|modèle|année|mois|année|mois|moteur|kW|ch|cm³|carburant|cylindres|roues), s (marque|série|carrosserie), f, d } : `carDict()` la lit ; une pièce sans `cars` montre les modèles de ses codes (F15, F16…). Paramètres du logiciel enregistre `settings/shop` avec « merge » : `cars` reste.
  **Sans compte client** (FREY en a un, pas nous) : gardé sur l'appareil seulement (`localStorage`) : souhaits `suns_souhaits`, remarques `suns_remarques`, « Votre numéro » `suns_numeros`, questions `suns_questions`, commandes faites `suns_commandes` et dernière commande de chaque pièce `suns_achats` (« Dernière quantité livrée » est lue dans le suivi `track` de la commande). Les remarques et « Votre numéro » partent dans la remarque de la commande (`remTxt()`, 500 caractères au plus) ; « Mes commandes » › « Ajouter au panier » reprend les mêmes pièces.
  Fait le 26/12/2026 : 544 fiches (322 visibles) ; 539 avec EAN, 495 avec la table des voitures (2 635 voitures dans `settings/shop.cars`), 173 avec la pièce de l'autre côté, 2 185 photos en tout (437 fiches ont 3 photos ou plus). « Meilleures ventes » : champ `top` (1 à 20, `topAt`) calculé ce jour-là d'après les 546 ventes du logiciel (pièces visibles, en stock, avec une photo) ; il ne se refait pas tout seul : à recalculer de temps en temps, ou à faire écrire par le logiciel.
  Pas fait : « Stock entrant » et « Date d'arrivée estimée » (pas de donnée publique), vidéos, prix par quantité.
- `admin.html` ne sert plus : il redirige vers le logiciel de gestion (https://gestion.saloumuniversservices-groupe.com).
- `sitemap.xml` et `robots.txt` : à mettre à jour quand une page publique est ajoutée.

## Règles Firestore
- Les règles protègent **toute** la base `suns-boutique` : le site, les boutiques **et** le logiciel de gestion (dépôt `gestion`).
- **Elles se modifient uniquement dans la console Firebase** (Firestore › Règles › Publier), qui garde l'historique des versions.
  Il n'y a plus de copie dans ce dépôt : il est public et tout y est publié en ligne.
- Les propriétaires (dans `isOwner()`) doivent être les mêmes que `SU_OWNERS` dans `gestion/js/config.js`.
- Rôles : `direction` (avec `perms`), `vendeur`, `ouvrier`, `atelier`, `magasinier`, `comptable`, `agro`.
  Le personnel reçoit le strict minimum de droits. Le journal et les mouvements de stock ne sont jamais effacés.
- Les commandes venant du site sont validées par `validOrder()` (liste fermée de champs). Un nouveau champ dans le formulaire de commande doit y être ajouté.

## Messages de commit
Courts, en français, préfixés par la zone : `Boutique : …`, `Règles : …`, `Site : …`.

## Sécurité
Le dépôt est public et tout est publié en ligne : n'y mettez aucun secret. La clé `apiKey` Firebase est publique par nature
(elle est limitée aux adresses de l'entreprise).
