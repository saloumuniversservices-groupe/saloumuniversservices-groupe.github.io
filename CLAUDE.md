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
- **Petites photos des pièces** (demande du propriétaire, 14/12/2026 : « je ne vois pas les photos en ligne », choix « petites photos + photos d'abord ») :
  une pièce sans photo montre la petite photo de sa fiche (champ `thumb` du logiciel, `data/frey-img/<n>.jpg` du dépôt `gestion`), refaite pour le site dans
  `img/pieces/<n>.jpg` (480 × 480, fond blanc, la pièce au milieu et peu agrandie pour ne pas être floue, **aucun signe du fournisseur**, notre logo Saloum Automobile).
  Dans `js/shop.js` : `PIECES` (les 924 numéros disponibles ; 16 ajoutés le 20/12/2026 : 7 pièces dont la petite photo était arrivée après le 14/12, 9 qui l’ont reçue d’après leur référence, route `/wa/setup/vignettes` du relais), `mini()`, `pic()`, `picRank()`. Une vraie photo sur la fiche (`photo`) remplace toujours la petite.
  Ordre de la liste : en stock d'abord, puis les pièces avec une vraie photo, puis celles avec une petite photo, puis par nom.
  Pour en ajouter : `outils/petites-photos.py` du dépôt `gestion` (il écarte les boîtes, sachets et mots du fournisseur), puis ajouter les numéros à `PIECES` et augmenter `shop.js?v=`.
- **Boutique Saloum Automobile : pièces en lignes, comme le site de FREY** (demande du propriétaire, 26/12/2026 : « copier exactement le même style d'affichage et d'informations sur notre site, mais avec les noms que Mandiaye utilise », « l'affichage, seulement la boutique ») :
  `boutique-auto.html` et `shop-auto.html` (`body.brand-auto.fx`) : en-tête blanc collé en haut (notre logo, grande recherche rouge, panier avec le nombre et le montant, puis Toutes les pièces, Pièces en stock, Mes souhaits, Suivre ma commande, Devis réparation) ;
  filtres à gauche (plusieurs références à la fois, modèle de voiture, filtre rapide, rayons ; sur téléphone derrière « Filtrer les pièces ») ; une ligne par pièce (`fxRow()` de `js/shop.js`) : photo avec l'état dessous, nom de Mandiaye, référence OE, numéros de remplacement (`altTxt()`),
  modèles, moteurs, garantie, souhaits, stock, prix en rouge, quantité − / +. Panier en tableau. Tout est derrière `AUTO` (`data-shop="auto"`) et les styles `.fx-*` : la boutique Agro ne change pas. Le nom et le numéro du fournisseur ne sont jamais écrits par le site.
  Souhaits gardés sur l'appareil (`suns_souhaits`). Recherche par chiffres : la référence exacte, puis celles qui finissent par ces chiffres, puis les numéros de remplacement.
  **Photos de FREY telles quelles, logo FREY compris** (même jour : « sans modifier les images de FREY ni son logo », FREY a donné son accord) : champ `freyPic` de la fiche ; `photo` = la petite (liste), `photos[1]` = la grande (fenêtre). Elles remplacent, pour ces pièces, les photos nettoyées du 14/12/2026 (gardées dans `photosOld`). Les autres pièces gardent la petite photo avec notre logo.
  Corrigé en même temps : choisir un modèle (« X3 ») disait « Autre modèle » pour les pièces dont la liste des véhicules est écrite en codes (F25, G01…) ; `compatible()` lit maintenant les codes (`codesP()`).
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
