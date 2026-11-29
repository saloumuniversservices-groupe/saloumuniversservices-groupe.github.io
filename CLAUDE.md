# Site public et boutiques Saloum Univers Services Groupe

Site vitrine et boutiques en ligne (Saloum Automobile : pièces BMW ; Agro : fruits, légumes, tilapias),
suivi de commande, pages légales. Publié par GitHub Pages sur https://saloumuniversservices-groupe.com
(fichier `CNAME`, `.nojekyll` : les fichiers sont servis tels quels).

## Langue
- Répondre à l'utilisateur en français. Commentaires du code et messages de commit en français.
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

## Pas de build, pas de tests
- HTML, CSS et JavaScript à la main, sans framework, sans npm et sans étape de build. Ce qui est sur `main` est en ligne.
- Contrôle minimum avant commit : `for f in js/*.js; do node --check "$f"; done`
- Pour voir le site : `python3 -m http.server 8000` puis http://localhost:8000. Les boutiques lisent la vraie base Firestore (projet `suns-boutique`).

## Numéros de version des fichiers (cache)
Les pages chargent les fichiers avec un numéro : `style.css?v=16`, `js/shop.js?v=17`, `js/config.js?v=6`, `js/spin.js?v=2`, `js/track.js?v=2`, `js/bmw.js?v=1`.
Quand vous modifiez l'un de ces fichiers, augmentez son numéro **dans toutes les pages qui le chargent**
(`grep -l 'shop.js?v=' *.html`), sinon les visiteurs gardent l'ancienne version.

## Organisation
- Les pages HTML sont écrites sur une seule ligne (minifiées à la main). Gardez ce format.
- `boutique-*.html` et `shop-*.html` ne contiennent qu'un `<div id="shop" data-lang data-cats data-shop>`. Toute la boutique est dans `js/shop.js`.
- `js/config.js` : Firebase, catégories, unités et réglages par défaut de la boutique (`window.SHOP_*`).
- `js/bmw.js` : liste des modèles BMW (compatibilité des pièces). `js/track.js` : suivi de commande.
- `js/spin.js` existe à l'identique dans le dépôt `gestion`. Une correction se recopie dans l'autre.
- `admin.html` ne sert plus : il redirige vers le logiciel de gestion (https://gestion.saloumuniversservices-groupe.com).
- `sitemap.xml` et `robots.txt` : à mettre à jour quand une page publique est ajoutée.

## Règles Firestore (`firestore.rules`)
- Ce fichier protège **toute** la base `suns-boutique` : le site, les boutiques **et** le logiciel de gestion (dépôt `gestion`).
  La plupart des changements de ce fichier viennent de nouvelles fonctions du logiciel de gestion.
- Il n'y a ni `firebase.json` ni déploiement automatique : modifier le fichier ne change rien en ligne.
  Après chaque modification, dites à l'utilisateur de copier le fichier dans la console Firebase (Firestore › Règles › Publier).
- Les propriétaires (dans `isOwner()`) doivent être les mêmes que `SU_OWNERS` dans `gestion/js/config.js`.
- Rôles : `direction` (avec `perms`), `vendeur`, `ouvrier`, `atelier`, `magasinier`, `comptable`, `agro`.
  Le personnel reçoit le strict minimum de droits. Le journal et les mouvements de stock ne sont jamais effacés.
- Les commandes venant du site sont validées par `validOrder()` (liste fermée de champs). Un nouveau champ dans le formulaire de commande doit y être ajouté.

## Messages de commit
Courts, en français, préfixés par la zone : `Boutique : …`, `Règles : …`, `Site : …`.

## Sécurité
Le dépôt est public et tout est publié en ligne : n'y mettez aucun secret. La clé `apiKey` Firebase est publique par nature.
