(function () {
  var root = document.getElementById('shop'); if (!root) return;
  var L = root.dataset.lang === 'en' ? 'en' : 'fr', FR = L === 'fr';
  var T = function (fr, en) { return FR ? fr : en; };
  var CATS = window.SHOP_CATS, UNITS = window.SHOP_UNITS, MODELS = window.BMW_MODELS, COND = window.PART_COND;
  var S = JSON.parse(JSON.stringify(window.SHOP_DEFAULTS));
  var ONLY = (root.dataset.cats || '').split(',').filter(Boolean);
  if (ONLY.length) CATS = CATS.filter(function (c) { return ONLY.indexOf(c.id) >= 0; });
  var SHOPK = root.dataset.shop ? '_' + root.dataset.shop : '';
  /* Boutique Saloum Automobile : affichage en lignes (grande photo, références, modèles, prix, quantité), filtres à gauche (demande du propriétaire, 26/12/2026). */
  var AUTO = root.dataset.shop === 'auto', wish = {}, quick = '', multi = [];
  var products = [], cat = CATS[0].id, cart = {}, db = null, veh = {}, onlyCompat = false, loaded = false, fam = '', shown = 48;
  var $ = function (id) { return document.getElementById(id); };
  var esc = function (s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); };
  var money = function (n) { return Math.round(n || 0).toLocaleString('fr-FR').replace(/ | /g, ' '); };
  var unit = function (u) { var x = UNITS[u] || UNITS.piece; return FR ? x[0] : x[1]; };
  var price = function (p) { return p.promo > 0 && p.promo < p.price ? p.promo : p.price; };
  var pname = function (p) { return FR || !p.nameEn ? p.name : p.nameEn; };
  /* Petites photos (boutique auto) : une pièce sans photo montre la petite photo de sa fiche (champ thumb du logiciel),
     nettoyée et gardée dans img/pieces/<numéro>.jpg (aucun signe du fournisseur, notre logo). PIECES = les numéros disponibles. */
  var PIECES = ' 9 13 24 55 60 65 66 79 91 97 108 110 116 131 146 151 159 168 186 194 197 205 215 216 218 219 222 224 238 251 252 291 301 320 326 334 355 358 359 360 377 379 392 394 395 396 398 400 428 433 435 442 450 456 457 495 515 540 554 576 577 583 593 649 657 661 671 673 678 682 690 702 703 704 713 724 741 742 746 754 782 795 817 818 820 822 834 835 853 858 870 893 906 909 910 927 933 970 975 982 983 1001 1002 1007 1014 1017 1018 1050 1054 1057 1069 1086 1103 1114 1118 1133 1134 1154 1161 1178 1183 1186 1190 1197 1198 1199 1207 1227 1228 1229 1230 1235 1239 1249 1256 1263 1273 1290 1293 1297 1314 1328 1333 1361 1369 1374 1381 1387 1396 1404 1427 1436 1437 1443 1450 1456 1482 1483 1485 1487 1489 1516 1518 1525 1532 1556 1562 1583 1585 1604 1629 1634 1659 1665 1671 1677 1688 1692 1701 1709 1713 1714 1716 1720 1722 1732 1738 1746 1752 1753 1795 1801 1818 1821 1829 1837 1850 1856 1863 1883 1885 1886 1889 1891 1892 1898 1901 1912 1922 1924 1930 1934 1935 1940 1943 1947 1954 1959 1961 1962 1971 1990 1997 2000 2002 2004 2008 2026 2031 2041 2058 2074 2081 2088 2090 2116 2120 2125 2151 2164 2165 2168 2177 2187 2188 2207 2212 2215 2216 2263 2294 2307 2309 2313 2314 2329 2331 2333 2344 2357 2359 2361 2363 2376 2396 2406 2426 2433 2439 2450 2454 2459 2465 2467 2469 2489 2499 2504 2524 2544 2552 2555 2572 2573 2575 2580 2593 2594 2598 2602 2604 2606 2611 2613 2621 2623 2625 2632 2636 2637 2650 2667 2697 2715 2722 2723 2734 2736 2750 2751 2762 2767 2773 2785 2792 2797 2800 2802 2810 2828 2829 2838 2842 2844 2853 2854 2873 2881 2893 2894 2914 2917 2926 2950 2968 2969 2976 2979 2985 2986 2991 3002 3004 3010 3011 3022 3024 3031 3032 3035 3038 3039 3041 3049 3058 3062 3066 3069 3074 3090 3103 3109 3127 3128 3131 3134 3142 3148 3179 3192 3197 3204 3206 3214 3218 3223 3241 3248 3254 3264 3270 3277 3296 3306 3307 3332 3340 3342 3348 3349 3358 3361 3362 3371 3372 3373 3374 3375 3378 3379 3380 3381 3384 3385 3396 3397 3398 3404 3424 3425 3429 3475 3491 3493 3496 3517 3520 3532 3537 3542 3546 3550 3553 3569 3578 3591 3594 3607 3615 3617 3622 3630 3632 3639 3653 3658 3673 3677 3690 3699 3706 3709 3732 3735 3752 3756 3758 3792 3802 3805 3819 3821 3841 3848 3849 3851 3860 3865 3876 3884 3888 3915 3917 3920 3922 3940 3965 3973 3975 3976 3992 3995 4001 4006 4007 4010 4022 4025 4029 4033 4042 4043 4047 4049 4054 4084 4095 4096 4111 4118 4119 4139 4140 4155 4156 4159 4169 4178 4179 4181 4182 4186 4198 4201 4212 4219 4222 4223 4231 4237 4239 4243 4252 4266 4267 4268 4276 4280 4284 4302 4304 4305 4309 4311 4313 4317 4334 4336 4341 4351 4353 4355 4357 4367 4373 4382 4388 4393 4398 4409 4413 4417 4450 4454 4464 4472 4476 4478 4499 4507 4518 4519 4525 4526 4542 4544 4546 4548 4551 4556 4569 4574 4580 4586 4604 4608 4610 4611 4614 4619 4622 4623 4626 4632 4635 4638 4643 4647 4654 4655 4657 4658 4659 4660 4662 4665 4667 4670 4671 4674 4678 4680 4682 4684 4685 4687 4690 4694 4697 4700 4704 4706 4708 4709 4711 4714 4728 4730 4733 4734 4735 4736 4738 4742 4744 4745 4749 4754 4755 4757 4760 4762 4764 4765 4768 4774 4787 4819 4855 4862 4875 4881 4891 4892 4905 4914 4932 4935 4938 4940 4955 4956 4966 4971 4980 4982 4990 4994 5017 5047 5050 5051 5069 5126 5132 5133 5135 5136 5141 5148 5153 5162 5177 5179 5180 5186 5206 5208 5211 5212 5264 5266 5268 5282 5288 5293 5305 5310 5319 5358 5360 5365 5395 5397 5406 5410 5413 5414 5418 5426 5438 5440 5441 5442 5443 5450 5456 5458 5464 5465 5477 5506 5507 5520 5528 5538 5546 5564 5565 5568 5570 5572 5575 5579 5584 5588 5614 5615 5620 5621 5624 5630 5631 5632 5640 5658 5683 5684 5686 5687 5688 5690 5693 5710 5714 5715 5720 5727 5732 5734 5735 5737 5739 5741 5742 5749 5756 5759 5760 5761 5763 5767 5779 5799 5806 5811 5815 5817 5822 5823 5824 5826 5827 5828 5830 5832 5833 5834 5836 5837 5838 5839 5843 5862 5865 5869 5877 5880 5881 5883 5884 5894 5895 5898 5905 5910 5913 5916 5921 5928 5938 5940 5941 5943 5944 5945 5947 5949 5953 5954 5960 5968 5970 5980 5991 5994 6013 6030 6040 6046 6050 6058 6154 6160 6177 6186 6197 6226 6227 6228 6229 6230 6231 6232 6233 6234 6235 6236 6239 6240 6242 6250 6253 6261 6266 6272 6278 6398 6446 6461 6504 6506 6530 6571 6572 6576 6579 6584 6591 6596 6680 6681 6682 6686 6720 6726 6729 6732 6745 6750 6798 6801 6802 6855 6881 6899 6912 6922 6926 6928 6930 6931 6961 6998 7012 7013 7016 7020 7056 7075 7107 7143 7144 7160 7176 7185 7237 7252 7258 7278 7304 7312 7316 7320 7322 7327 7329 7353 7392 7393 7410 7411 7427 7456 7473 7482 7506 7510 7513 7522 7527 7561 7573 7593 7605 7613 7616 7617 7618 7619 7621 7640 7648 7653 ';
  var mini = function (p) { var m = /frey-img\/(\d+)\.jpg/.exec(p.thumb || ''); return m && PIECES.indexOf(' ' + m[1] + ' ') >= 0 ? 'img/pieces/' + m[1] + '.jpg' : ''; };
  var pic = function (p) { return p.photo || mini(p); };
  var picRank = function (p) { return p.photo ? 2 : (mini(p) ? 1 : 0); };
  var weighed = function (p) { return (p.cat === 'agro' || p.cat === 'legumes' || p.cat === 'cereales' || p.cat === 'tilapia') && p.unit === 'kg'; };
  var catOf = function (id) { return CATS.filter(function (c) { return c.id === id; })[0] || {}; };
  var store = { get: function (k, d) { try { return JSON.parse(localStorage.getItem(k)) || d; } catch (e) { return d; } }, set: function (k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) {} } };
  cart = store.get('suns_cart' + SHOPK, {}); wish = store.get('suns_souhaits', {}); veh = store.get('suns_bmw', {}); onlyCompat = !!veh.only;
  var save = function () { store.set('suns_cart' + SHOPK, cart); };

  // ---------- Recherche tolérante (accents, espaces dans les références, petites fautes) ----------
  var norm = function (s) { return String(s || '').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, ''); };
  var compact = function (s) { return norm(s).replace(/[^a-z0-9]/g, ''); };
  function lev1(a, b) { // distance de Levenshtein ≤ 1 ?
    if (Math.abs(a.length - b.length) > 1) return false;
    var i = 0, j = 0, e = 0;
    while (i < a.length && j < b.length) {
      if (a[i] === b[j]) { i++; j++; continue; }
      if (++e > 1) return false;
      if (a.length > b.length) i++; else if (b.length > a.length) j++; else { i++; j++; }
    }
    return e + (a.length - i) + (b.length - j) <= 1;
  }
  /* Recherche par véhicule : « X5 » trouve les pièces écrites G05, F15, E70… ; un code châssis trouve aussi ses modèles. */
  function score(p, q) {
    if (!q) return 1;
    var B = window.BMW;
    /* Des chiffres : la référence exacte d'abord, puis celles qui finissent par ces chiffres, puis les numéros de remplacement. */
    var dg = String(q).replace(/[\s.\-]/g, '');
    if (p.cat === 'bmw' && /^\d{3,}$/.test(dg)) {
      var rf = compact(p.ref), alt = compact(p.oeAlt);
      if (rf === dg) return 9;
      if (rf.slice(-dg.length) === dg || rf.replace(/[a-z]+$/, '').slice(-dg.length) === dg) return 7;
      if (dg.length >= 6 && alt.indexOf(dg) >= 0) return 5;
      if (dg.length >= 4 && rf.indexOf(dg) >= 0) return 4;
    }
    if (B && p.cat === 'bmw') {
      var mq = B.modelIn(q);
      if (mq) {
        var codes = B.codesOf(mq.model), inName = B.codesIn([p.name, p.ref, p.desc].concat(p.models || []).join(' '));
        var hit = inName.some(function (c) { return codes.indexOf(c) >= 0; }) || (p.models || []).indexOf(mq.model) >= 0 || norm(p.name).indexOf(norm(q)) >= 0;
        if (!hit) return 0;
        return mq.rest ? score(p, mq.rest) && 2 : 2;
      }
    }
    var text = [p.name, p.nameEn, p.ref, p.oeAlt, p.engines, p.desc, p.family, (p.models || []).join(' ')].join(' ');
    var qc = compact(q);
    if (qc.length >= 5 && compact(p.ref).indexOf(qc) >= 0) return 3;
    var hay = norm(text), words = hay.split(/[^a-z0-9]+/);
    var toks = norm(q).split(/\s+/).filter(Boolean), s = 2;
    for (var i = 0; i < toks.length; i++) {
      var t = toks[i];
      if (hay.indexOf(t) >= 0) continue;
      if (t.length >= 4 && words.some(function (w) { return lev1(w, t) || (w.length > 4 && lev1(w.slice(0, t.length), t)); })) { s = 1; continue; }
      return 0;
    }
    return s;
  }
  /* Codes châssis d'une pièce : ceux du nom et ceux de la liste des véhicules (« F25 », « X3 G01 X4 G02 »…). */
  function codesP(p) { return window.BMW ? window.BMW.codesIn([p.name, p.ref].concat(p.models || []).join(' ')) : []; }
  function compatible(p) {
    if (!veh.model) return null;
    var y = +veh.year, inP = codesP(p), named = (p.models || []).indexOf(veh.model) >= 0;
    if (!inP.length && !(p.models || []).length) return 'all';
    var mine = window.BMW ? window.BMW.codesOf(veh.model, veh.year) : [];
    if (!named && !inP.some(function (c) { return mine.indexOf(c) >= 0; })) return false;
    if (y && ((p.yearFrom && y < p.yearFrom) || (p.yearTo && y > p.yearTo))) return false;
    return true;
  }

  // ---------- Rayons ----------
  if (CATS.length < 2) $('tabs').hidden = true;
  $('tabs').innerHTML = CATS.map(function (c) { return '<button role="tab" data-c="' + c.id + '">' + c.ico + ' ' + esc(FR ? c.fr : c.en) + '</button>'; }).join('');
  $('tabs').onclick = function (e) { var b = e.target.closest('button'); if (!b) return; cat = b.dataset.c; history.replaceState(null, '', '#' + cat); render(); };
  $('q').oninput = function () { shown = 48; render(); };
  $('sf').onsubmit = function (e) { e.preventDefault(); $('q').blur(); render(); };
  var h0 = location.hash.slice(1);
  if (CATS.some(function (c) { return c.id === h0; })) cat = h0;

  function drawVehicle() {
    if (cat !== 'bmw') { $('veh').innerHTML = ''; return; }
    if (AUTO && $('veh').contains(document.activeElement)) return;
    var years = []; for (var y = new Date().getFullYear(); y >= 1990; y--) years.push(y);
    $('veh').innerHTML = '<div class="vehbox"><b>' + (AUTO ? T('Recherche par modèle de voiture', 'Search by car model') : '🚗 ' + T('Mon véhicule BMW', 'My BMW')) + '</b>' +
      '<div class="row"><select id="vModel" aria-label="' + T('Modèle', 'Model') + '"><option value="">' + T('Modèle…', 'Model…') + '</option>' + MODELS.map(function (m) { return '<option' + (m === veh.model ? ' selected' : '') + '>' + m + '</option>'; }).join('') + '</select>' +
      '<select id="vYear" aria-label="' + T('Année', 'Year') + '"><option value="">' + T('Année…', 'Year…') + '</option>' + years.map(function (y) { return '<option' + (String(y) === String(veh.year) ? ' selected' : '') + '>' + y + '</option>'; }).join('') + '</select></div>' +
      (veh.model ? '<label class="rad small"><input type="checkbox" id="vOnly"' + (onlyCompat ? ' checked' : '') + '> ' + T('Afficher seulement les pièces compatibles', 'Show compatible parts only') + '</label>' : '<p class="small muted">' + T('Choisissez votre modèle pour voir les pièces compatibles. Vous pouvez aussi chercher par référence d\'origine (OEM).', 'Pick your model to see compatible parts. You can also search by original part number (OEM).') + '</p>') + '</div>';
    var up = function () { shown = 48; document.activeElement && document.activeElement.blur(); veh = { model: $('vModel').value, year: $('vYear').value, only: onlyCompat }; store.set('suns_bmw', veh); render(); };
    $('vModel').onchange = up; $('vYear').onchange = up;
    if ($('vOnly')) $('vOnly').onchange = function () { onlyCompat = this.checked; veh.only = onlyCompat; store.set('suns_bmw', veh); render(); };
  }

  // ---------- Données ----------
  function boot() {
    if (!window.SHOP_FIREBASE || !window.firebase) {
      $('list').innerHTML = '<div class="card"><h3>' + T('Boutique bientôt ouverte', 'Shop opening soon') + '</h3><p>' + T('En attendant, commandez par WhatsApp ou par téléphone.', 'Meanwhile, order by WhatsApp or phone.') + '</p>' + waButtons() + '</div>';
      render(); return;
    }
    firebase.initializeApp(window.SHOP_FIREBASE);
    db = firebase.firestore();
    db.collection('settings').doc('shop').onSnapshot(function (d) {
      if (d.exists) { var v = d.data(); for (var k in v) S[k] = v[k]; if (S.wa && !S.wa.cereales) S.wa.cereales = S.wa.legumes || S.wa.agro; /* céréales : même numéro que les légumes tant qu'il n'est pas réglé */ }
      $('shopNotice').innerHTML = S.notice ? '<div class="note">' + esc(S.notice) + '</div>' : '';
      render();
    }, function () {});
    db.collection('products').where('visible', '==', true).onSnapshot(function (qs) {
      loaded = true;
      products = qs.docs.map(function (d) { var p = d.data(); p.id = d.id; return p; });
      /* En stock d'abord, puis les pièces avec une photo, puis celles avec une petite photo, puis par nom. */
      products.sort(function (a, b) { return (b.inStock !== false) - (a.inStock !== false) || picRank(b) - picRank(a) || String(a.name).localeCompare(String(b.name)); });
      for (var id in cart) if (!products.some(function (p) { return p.id === id; })) delete cart[id];
      save(); render(); openFromHash();
    }, function () { $('list').innerHTML = '<p class="muted">' + T('Impossible de charger les produits. Vérifiez la connexion.', 'Could not load products. Check your connection.') + '</p>'; });
  }
  function waButtons() {
    return '<div class="cta">' + CATS.map(function (c) { var n = S.wa[c.id]; return n ? '<a class="btn small" href="https://wa.me/' + n + '">' + c.ico + ' ' + esc(FR ? c.fr : c.en) + '</a>' : ''; }).join('') + (S.wa.repair ? '<a class="btn small" href="https://wa.me/' + S.wa.repair + '">🔧 ' + T('Réparation BMW', 'BMW repair') + '</a>' : '') + '</div>';
  }

  // ---------- Liste ----------
  function render() {
    [].forEach.call($('tabs').children, function (b) { var on = b.dataset.c === cat; b.classList.toggle('on', on); b.setAttribute('aria-selected', on); });
    var dv = cat === 'transport';
    $('devis').hidden = !dv; $('sf').hidden = dv; $('list').hidden = dv; $('qinfo').textContent = '';
    drawVehicle();
    if (dv) { renderDevis(); updateCart(); return; }
    if (!db) { updateCart(); return; }
    if (!loaded) return;
    var q = $('q').value.trim();
    // Rayons (familles) de la boutique, rangés par ordre alphabétique
    var fl = $('fam');
    if (!fl && !AUTO) { fl = document.createElement('div'); fl.id = 'fam'; fl.className = 'chips'; $('qinfo').parentNode.insertBefore(fl, $('qinfo')); fl.onclick = function (e) { var b = e.target.closest('[data-f]'); if (!b) return; fam = b.dataset.f; shown = 48; render(); }; }
    var fc = {}; products.forEach(function (p) { if (p.cat === cat && p.family) fc[p.family] = (fc[p.family] || 0) + 1; });
    var fk = Object.keys(fc).sort(function (x, y) { return x.localeCompare(y, 'fr'); });
    if (fam && !fc[fam]) fam = '';
    fl.hidden = fk.length < 2;
    if (AUTO) fl.innerHTML = '<b class="fx-t">' + T('Rayons', 'Sections') + '</b>' + radio('f', '', T('Tous les rayons', 'All sections'), products.filter(function (p) { return p.cat === cat; }).length, !fam) + fk.map(function (k) { return radio('f', k, k, fc[k], fam === k); }).join('');
    else fl.innerHTML = '<button type="button" data-f=""' + (fam ? '' : ' class="on"') + '>' + T('Tous les rayons', 'All sections') + '</button>' + fk.map(function (k) { return '<button type="button" data-f="' + esc(k) + '"' + (fam === k ? ' class="on"' : '') + '>' + esc(k) + ' <span class="small">' + fc[k] + '</span></button>'; }).join('');
    var l = products.filter(function (p) { return p.cat === cat && (!fam || p.family === fam); }).map(function (p) { return { p: p, s: score(p, q), c: cat === 'bmw' ? compatible(p) : null }; })
      .filter(function (x) { return x.s > 0 && !(onlyCompat && veh.model && x.c === false); });
    if (AUTO) { renderAuto(l, q); return; }
    l.sort(function (a, b) { return (b.s - a.s) || ((b.c === true) - (a.c === true)) || ((b.c === 'all') - (a.c === 'all')); });
    if (q) { var mq0 = cat === 'bmw' && window.BMW && window.BMW.modelIn(q); $('qinfo').textContent = l.length + ' ' + T('résultat(s) pour', 'result(s) for') + ' « ' + q + ' »' + (mq0 && window.BMW.label(mq0.model) ? ' · BMW ' + mq0.model + ' = ' + window.BMW.label(mq0.model) : ''); }
    if (!q && !fam && l.length > shown) $('qinfo').textContent = l.length + ' ' + T('produits', 'products');
    $('list').innerHTML = l.length ? l.slice(0, shown).map(function (x) { return card(x.p, x.c); }).join('') + (l.length > shown ? '<div style="grid-column:1/-1;text-align:center"><button type="button" class="btn ghost dark" id="more">' + T('Voir plus de produits', 'See more products') + ' (' + (l.length - shown) + ')</button></div>' : '') :
      '<div class="card"><p>' + (q ? T('Aucun produit ne correspond à « ', 'No product matches “') + esc(q) + T(' ». ', '”. ') : T('Pas encore de produit dans ce rayon. ', 'No product here yet. ')) +
      T('Demandez-nous directement :', 'Ask us directly:') + '</p><a class="btn small" target="_blank" rel="noopener" href="https://wa.me/' + (S.wa[cat] || S.wa.bmw) + '?text=' + encodeURIComponent(T('Bonjour, je cherche : ', 'Hello, I am looking for: ') + q + (cat === 'bmw' && veh.model ? ' (' + veh.model + ' ' + (veh.year || '') + ')' : '')) + '">💬 WhatsApp</a></div>';
    updateCart();
  }
  // ---------- Affichage en lignes de la boutique Saloum Automobile (26/12/2026) ----------
  var IC = {
    heart: '<svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true"><path d="M12 20.5S3.5 15.6 3.5 9.4A4.6 4.6 0 0 1 12 7a4.6 4.6 0 0 1 8.5 2.400c0 6.2-8.5 11.1-8.5 11.100z" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"/></svg>',
    car: '<svg viewBox="0 0 24 24" width="16" height="16" aria-hidden="true"><path d="M4 17v2M20 17v2M3 17h18v-5l-2-5.500A2 2 0 0 0 17.1 5H6.900A2 2 0 0 0 5 6.500L3 12zM3 12h18M7 14.500h.01M17 14.500h.01" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg>',
    eng: '<svg viewBox="0 0 24 24" width="16" height="16" aria-hidden="true"><path d="M7 9V6h7M10.5 6v3M5 9h9l3 3h2v7h-4l-1.5 1.500H8L5 17.500zM5 11H3v5h2M19 13h2v5h-2" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg>',
    shield: '<svg viewBox="0 0 24 24" width="16" height="16" aria-hidden="true"><path d="M12 3l7.5 3v5.500c0 4.7-3.2 7.9-7.5 9.5-4.3-1.6-7.5-4.8-7.5-9.500V6zM9 12l2 2 4-4" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg>',
    house: '<svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true"><path d="M4 20V10l8-6 8 6v10h-5v-6H9v6z" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linejoin="round"/></svg>'
  };
  function radio(k, v, label, n, on) { return '<label class="fx-r"><input type="radio" name="fx-' + k + '" data-k="' + k + '" value="' + esc(v) + '"' + (on ? ' checked' : '') + '><span>' + esc(label) + '</span><i>' + n + '</i></label>'; }
  function modelsTxt(p) { var m = (p.models || []).join(' ').replace(/\bFOR\b/gi, ' ').replace(/\s+/g, ' ').trim(); return m || codesP(p).join(' '); }
  /* Numéros de remplacement : seulement les vrais numéros (7 à 11 caractères), sans la référence de la pièce ni les codes du fournisseur. */
  function altTxt(p) { var me = compact(p.ref); return String(p.oeAlt || '').split(/\s+/).filter(function (x, i, l) { return /^\d{4}[0-9A-Z]{3,7}$/i.test(x) && me.indexOf(compact(x)) !== 0 && l.indexOf(x) === i; }).slice(0, 6).join(', '); }
  function stockN(p) { return typeof p.qty === 'number' ? Math.max(0, Math.round(p.qty)) : null; }
  function fxQty(p, n) { return '<div class="fx-q"><span>' + T('Qté :', 'Qty:') + '</span><div><button type="button" data-a="-" data-id="' + p.id + '" aria-label="' + T('Un de moins', 'One less') + '"' + (n ? '' : ' disabled') + '>−</button><b>' + n + '</b><button type="button" data-a="+" data-id="' + p.id + '" aria-label="' + T('Un de plus', 'One more') + '">+</button></div></div>'; }
  function fxInfos(p, all) {
    var m = modelsTxt(p), alt = altTxt(p);
    return (p.ref ? '<p>' + T('Référence OE : ', 'OE number: ') + '<b>' + esc(p.ref) + '</b></p>' : '') +
      (alt ? '<p class="g">' + T('Numéro de remplacement : ', 'Replacement number: ') + esc(alt) + '</p>' : '') +
      (m ? '<p class="g ic">' + IC.car + '<span>' + T('Modèles compatibles : ', 'Fits models: ') + esc(m) + '</span></p>' : '') +
      (p.engines ? '<p class="ic">' + IC.eng + '<span>' + T('Moteurs : ', 'Engines: ') + esc(String(p.engines)) + '</span></p>' : '') +
      (p.warranty ? '<p class="ic">' + IC.shield + '<span>' + T('Garantie : ', 'Warranty: ') + esc(p.warranty) + '</span></p>' : '') +
      (all && p.family ? '<p class="g">' + T('Rayon : ', 'Section: ') + esc(p.family) + '</p>' : '');
  }
  function fxRight(p, n) {
    var out = p.inStock === false, pr = price(p), q = stockN(p);
    return '<button type="button" class="fx-w' + (wish[p.id] ? ' on' : '') + '" data-w="' + p.id + '">' + IC.heart + '<span>' + (wish[p.id] ? T('Dans mes souhaits', 'In my wish list') : T('Ajouter aux souhaits', 'Add to wish list')) + '</span></button>' +
      '<p class="fx-st' + (out ? ' no' : '') + '" title="' + T('Stock', 'Stock') + '">' + IC.house + '<span>' + T('Stock :', 'Stock:') + '</span><b>' + (out ? 0 : q === null ? '✓' : q) + '</b></p>' +
      '<p class="fx-p">' + T('Prix unitaire : ', 'Unit price: ') + (pr !== p.price ? '<s>' + money(p.price) + '</s> ' : '') + '<b>' + money(pr) + ' F</b></p>' +
      (out ? '<a class="fx-n" target="_blank" rel="noopener" href="' + notifyLink(p) + '">' + T('Commander sur WhatsApp', 'Order on WhatsApp') + '</a>' : fxQty(p, n));
  }
  function fxRow(p, c) {
    var out = p.inStock === false, im = pic(p), bar = p.cond && COND[p.cond] ? COND[p.cond][FR ? 0 : 1] : (out ? T('Sur commande', 'To order') : T('En stock', 'In stock'));
    return '<article class="fx-row" data-open="' + p.id + '"><div class="fx-im">' + (im ? '<img src="' + im + '" alt="' + esc(pname(p)) + '" loading="lazy" decoding="async" width="180" height="180">' : '<div class="fx-no">' + IC.car + '<small>' + T('Photo bientôt', 'Photo soon') + '</small></div>') + '<span>' + bar + '</span></div>' +
      '<div class="fx-tx"><h3>' + esc(pname(p)) + '</h3>' + badge(c) + fxInfos(p) + '</div><div class="fx-rt">' + fxRight(p, cart[p.id] || 0) + '</div></article>';
  }
  function renderAuto(l, q) {
    var lost = [];
    if (multi.length) {
      var hits = {};
      l = l.map(function (x) { var best = -1, bs = 0; multi.forEach(function (w, i) { var s = score(x.p, w); if (s > 0) hits[i] = 1; if (s > bs) { bs = s; best = i; } }); x.m = best; x.s = bs; return x; }).filter(function (x) { return x.m >= 0; });
      lost = multi.filter(function (w, i) { return !hits[i]; });
    }
    var st = { '': function () { return true; }, stock: function (p) { return p.inStock !== false; }, cmd: function (p) { return p.inStock === false; }, cart: function (p) { return !!cart[p.id]; }, wish: function (p) { return !!wish[p.id]; } };
    var N = {}; Object.keys(st).forEach(function (k) { N[k] = l.filter(function (x) { return st[k](x.p); }).length; });
    $('fxQuick').innerHTML = '<b class="fx-t">' + T('Filtre rapide', 'Quick filter') + '</b>' + radio('q', '', T('Tout', 'All'), N[''], !quick) + radio('q', 'stock', T('En stock', 'In stock'), N.stock, quick === 'stock') + radio('q', 'cmd', T('Sur commande', 'To order'), N.cmd, quick === 'cmd') + radio('q', 'cart', T('Dans le panier', 'In the cart'), N.cart, quick === 'cart') + radio('q', 'wish', T('Mes souhaits', 'My wish list'), N.wish, quick === 'wish');
    l = l.filter(function (x) { return st[quick](x.p); });
    l.sort(function (a, b) { return multi.length ? (a.m - b.m) || (b.s - a.s) : (b.s - a.s) || ((b.c === true) - (a.c === true)) || ((b.c === 'all') - (a.c === 'all')); });
    var what = [q ? '« ' + q + ' »' : '', multi.length ? multi.length + T(' recherches', ' searches') : '', veh.model && onlyCompat ? 'BMW ' + veh.model + (veh.year ? ' ' + veh.year : '') : '', fam, { stock: T('en stock', 'in stock'), cmd: T('sur commande', 'to order'), cart: T('dans le panier', 'in the cart'), wish: T('mes souhaits', 'my wish list') }[quick] || ''].filter(Boolean);
    $('qinfo').innerHTML = '<b>' + T('Total', 'Total') + ' (' + money(l.length) + ')</b>' + (what.length ? '<span>' + esc(what.join(' · ')) + '</span><button type="button" id="fxAll">' + T('Tout afficher', 'Show all') + '</button>' : '') +
      (lost.length ? '<p class="fx-lost">' + T('Pas trouvé : ', 'Not found: ') + '<b>' + esc(lost.join(', ')) + '</b> <a target="_blank" rel="noopener" href="https://wa.me/' + S.wa.bmw + '?text=' + encodeURIComponent(T('Bonjour, je cherche ces pièces : ', 'Hello, I am looking for these parts: ') + lost.join(', ')) + '">' + T('Demander sur WhatsApp', 'Ask on WhatsApp') + '</a></p>' : '');
    $('list').innerHTML = l.length ? l.slice(0, shown).map(function (x) { return fxRow(x.p, x.c); }).join('') + (l.length > shown ? '<div class="fx-more"><button type="button" id="more">' + T('Voir plus de pièces', 'See more parts') + ' (' + money(l.length - shown) + ')</button></div>' : '') :
      '<div class="fx-vide"><p>' + (quick === 'wish' ? T('Pas encore de pièce dans vos souhaits : touchez le cœur d\'une pièce.', 'No part in your wish list yet: tap the heart on a part.') : quick === 'cart' ? T('Votre panier est vide.', 'Your cart is empty.') : T('Aucune pièce ne correspond. Demandez-nous directement :', 'No part matches. Ask us directly:')) + '</p>' + (quick === 'wish' || quick === 'cart' ? '' : '<a class="fx-n" target="_blank" rel="noopener" href="https://wa.me/' + S.wa.bmw + '?text=' + encodeURIComponent(T('Bonjour, je cherche : ', 'Hello, I am looking for: ') + (q || multi.join(', ')) + (veh.model ? ' (' + veh.model + ' ' + (veh.year || '') + ')' : '')) + '">WhatsApp</a>') + '</div>';
    [].forEach.call(document.querySelectorAll('[data-nav]'), function (a) { a.classList.toggle('on', a.dataset.nav === (quick || 'all')); });
    updateCart();
  }
  if (AUTO) (function () {
    var side = $('fxSide'), fb = $('fxFiltre');
    var top = function () { var y = root.getBoundingClientRect().top + window.scrollY - 140; if (window.scrollY > y) window.scrollTo(0, Math.max(0, y)); };
    var shut = function () { side.classList.remove('open'); fb.setAttribute('aria-expanded', 'false'); };
    fb.onclick = function () { fb.setAttribute('aria-expanded', side.classList.toggle('open')); };
    $('fxMulti').onsubmit = function (e) { e.preventDefault(); multi = $('fxTxt').value.split(/[\n,;]+/).map(function (x) { return x.trim(); }).filter(Boolean).slice(0, 60); shown = 48; $('fxTxt').blur(); shut(); render(); top(); };
    $('fxReset').onclick = function () { $('fxTxt').value = ''; multi = []; shown = 48; render(); };
    side.addEventListener('change', function (e) { var k = e.target.dataset && e.target.dataset.k; if (!k) return; if (k === 'q') quick = e.target.value; else fam = e.target.value; shown = 48; shut(); render(); top(); });
    $('qinfo').onclick = function (e) { if (e.target.id !== 'fxAll') return; $('q').value = ''; $('fxTxt').value = ''; multi = []; quick = ''; fam = ''; onlyCompat = false; veh.only = false; store.set('suns_bmw', veh); shown = 48; render(); };
    document.addEventListener('click', function (e) {
      var n = e.target.closest('[data-nav]'), w = e.target.closest('[data-w]');
      if (n) { e.preventDefault(); if (n.dataset.nav === 'cart') { openCart(); return; } quick = n.dataset.nav === 'all' ? '' : n.dataset.nav; if (!quick) { $('q').value = ''; multi = []; $('fxTxt').value = ''; fam = ''; } shown = 48; render(); top(); return; }
      if (w) { e.stopPropagation(); var id = w.dataset.w; if (wish[id]) delete wish[id]; else wish[id] = 1; store.set('suns_souhaits', wish); if (quick === 'wish') render(); else [].forEach.call(document.querySelectorAll('[data-w="' + id + '"]'), function (b) { b.classList.toggle('on', !!wish[id]); b.querySelector('span').textContent = wish[id] ? T('Dans mes souhaits', 'In my wish list') : T('Ajouter aux souhaits', 'Add to wish list'); }); }
    }, true);
    var up = $('fxUp'); up.onclick = function () { window.scrollTo({ top: 0, behavior: 'smooth' }); };
    window.addEventListener('scroll', function () { up.hidden = window.scrollY < 700; }, { passive: true });
  })();
  function badge(c) {
    if (c === true) return '<span class="tag ok">✓ ' + T('Compatible', 'Fits') + ' ' + esc(veh.model) + '</span>';
    if (c === 'all') return '';
    if (c === false) return '<span class="tag no">' + T('Autre modèle', 'Other model') + '</span>';
    return '';
  }
  function qtyCtl(p, n) {
    return n ? '<div class="qty"><button data-a="-" data-id="' + p.id + '" aria-label="−">−</button><b>' + n + '</b><button data-a="+" data-id="' + p.id + '" aria-label="+">+</button></div>'
      : '<button class="btn add" data-a="+" data-id="' + p.id + '">' + T('Ajouter au panier', 'Add to cart') + '</button>';
  }
  /* Rupture : le client demande à être prévenu sur WhatsApp, avec le nom et la référence de la pièce. */
  /* Notre production (own) n'est jamais « en rupture » : elle est « en récolte », et le client la commande sur WhatsApp (demande du propriétaire, 16/12/2026). */
  function crop(p) { return !!p.own && p.inStock === false; }
  function notifyLink(p) {
    var msg = (crop(p) ? T('Bonjour, je voudrais commander ce produit de votre récolte. Quand pouvez-vous me le livrer ?', 'Hello, I would like to order this product from your harvest. When can you deliver it?') : T('Bonjour, la pièce suivante est en rupture sur votre site. Pouvez-vous me prévenir quand elle revient, ou me la commander ?', 'Hello, this part is out of stock on your website. Can you tell me when it is back, or order it for me?')) + '\n' + pname(p) + (p.ref ? ' (' + p.ref + ')' : '') + (veh.model ? '\n' + T('Mon véhicule : BMW ', 'My car: BMW ') + veh.model + ' ' + (veh.year || '') : '') + '\n' + window.SITE_URL + '/' + (FR ? 'boutique.html' : 'shop.html') + '#p=' + encodeURIComponent(p.id);
    return 'https://wa.me/' + (S.wa[p.cat] || S.wa.bmw) + '?text=' + encodeURIComponent(msg);
  }
  function card(p, c) {
    var n = cart[p.id] || 0, out = p.inStock === false, pr = price(p);
    return '<div class="pcard' + (out ? ' out' : '') + '" data-open="' + p.id + '">' +
      (pic(p) ? '<img src="' + pic(p) + '" alt="' + esc(pname(p)) + '" loading="lazy" decoding="async" width="300" height="300">' : '<div class="noimg">' + (catOf(p.cat).ico || '') + '</div>') +
      (pr !== p.price ? '<span class="promo">-' + Math.round(100 - pr * 100 / p.price) + ' %</span>' : '') +
      '<div class="pbody">' + badge(c) + '<h3>' + esc(pname(p)) + '</h3>' +
      (p.ref ? '<p class="ref">' + esc(p.ref) + '</p>' : '') +
      (p.cond && COND[p.cond] ? '<p class="ref">' + COND[p.cond][FR ? 0 : 1] + '</p>' : '') +
      '<p class="price">' + (pr !== p.price ? '<s>' + money(p.price) + '</s> ' : '') + money(pr) + ' F <span>/ ' + unit(p.unit) + '</span></p>' +
      (out ? '<p class="oos' + (crop(p) ? ' crop' : '') + '">' + (crop(p) ? T('En récolte · disponible sur commande', 'Being harvested · available to order') : T('En rupture · disponible sur commande', 'Out of stock · available to order')) + '</p><a class="btn small notify" target="_blank" rel="noopener" href="' + notifyLink(p) + '">💬 ' + (crop(p) ? T('Commander sur WhatsApp', 'Order on WhatsApp') : T('Me prévenir sur WhatsApp', 'Notify me on WhatsApp')) + '</a>' : qtyCtl(p, n)) +
      '</div></div>';
  }
  /* Le panier ne peut pas dépasser le stock disponible : le client voit tout de suite la quantité maximale. */
  function bump(id, d) {
    var p = products.filter(function (x) { return x.id === id; })[0], max = p && typeof p.qty === 'number' && p.unit !== 'kg' ? p.qty : null, n = Math.max(0, (cart[id] || 0) + d);
    if (d > 0 && max !== null && n > max) { flash(T('Il ne reste que ', 'Only ') + max + T(' en stock pour cette pièce.', ' left in stock for this part.')); n = max; }
    cart[id] = n; if (!cart[id]) delete cart[id]; save();
  }
  function flash(msg) { var t = document.getElementById('suFlash'); if (!t) { t = document.createElement('div'); t.id = 'suFlash'; t.setAttribute('role', 'status'); t.style.cssText = 'position:fixed;left:50%;bottom:24px;transform:translateX(-50%);background:#1a1a1a;color:#fff;padding:10px 16px;border-radius:10px;z-index:9999;font-size:14px;max-width:90vw;text-align:center'; document.body.appendChild(t); } t.textContent = msg; t.hidden = false; clearTimeout(t._h); t._h = setTimeout(function () { t.hidden = true; }, 2600); }
  $('list').onclick = function (e) {
    if (e.target.id === 'more') { shown += 48; render(); return; }
    if (e.target.closest('a')) return;
    var b = e.target.closest('button[data-a]');
    if (b) { bump(b.dataset.id, b.dataset.a === '+' ? 1 : -1); if (AUTO && quick !== 'cart') { var pp = products.filter(function (x) { return x.id === b.dataset.id; })[0]; b.closest('.fx-q').outerHTML = fxQty(pp, cart[pp.id] || 0); updateCart(); } else render(); return; }
    if (e.target.closest('[data-w]')) return;
    var c = e.target.closest('[data-open]'); if (c) openProduct(c.dataset.open);
  };

  // ---------- Panneau ----------
  /* Fenêtre ouverte : la page derrière reste en place quand on fait défiler. */
  var __lockY = 0, __locks = 0;
  function lockScroll() { if (__locks++) return; __lockY = window.scrollY; var b = document.body.style; b.position = 'fixed'; b.top = -__lockY + 'px'; b.left = '0'; b.right = '0'; b.width = '100%'; b.overflow = 'hidden'; }
  function unlockScroll() { if (!__locks || --__locks) return; var b = document.body.style; b.position = b.top = b.left = b.right = b.width = b.overflow = ''; window.scrollTo(0, __lockY); }
  function sheet(html) { $('sheetIn').innerHTML = html; if ($('sheet').hidden) lockScroll(); $('sheet').hidden = false; $('sheetIn').scrollTop = 0; }
  function close() { if (!$('sheet').hidden) unlockScroll(); $('sheet').hidden = true; if (/^#p=/.test(location.hash)) history.replaceState(null, '', '#' + cat); }
  $('sheet').onclick = function (e) { if (e.target.id === 'sheet' || e.target.closest('[data-close]')) close(); };
  document.addEventListener('keydown', function (e) { if (e.key === 'Escape' && !$('sheet').hidden) close(); });

  // ---------- Fiche produit ----------
  function openFromHash() { var m = location.hash.match(/^#p=(.+)$/); if (m) openProduct(decodeURIComponent(m[1])); }
  function openProduct(id) {
    var p = products.filter(function (x) { return x.id === id; })[0]; if (!p) return;
    cat = p.cat; history.replaceState(null, '', '#p=' + encodeURIComponent(id));
    /* Photo du fournisseur : la 1re est la petite de la liste, les suivantes sont les grandes. */
    var phs = p.freyPic && p.photos && p.photos.length > 1 ? p.photos.slice(1) : p.photos;
    var photos = (phs && phs.length ? phs : (pic(p) ? [pic(p)] : [])), pr = price(p), c = p.cat === 'bmw' ? compatible(p) : null;
    var link = window.SITE_URL + '/' + (FR ? 'boutique.html' : 'shop.html') + '#p=' + encodeURIComponent(id);
    var share = pname(p) + ' – ' + money(pr) + ' F / ' + unit(p.unit) + '\n' + link;
    var ask = T('Bonjour, cette pièce est-elle compatible avec ma BMW ', 'Hello, does this part fit my BMW ') + (veh.model ? veh.model + ' ' + (veh.year || '') : '…') + ' ?\n' + pname(p) + (p.ref ? ' (' + p.ref + ')' : '') + '\n' + link;
    if (AUTO) {
      sheet('<div class="shead"><h3>' + esc(pname(p)) + '</h3><button class="x" data-close aria-label="' + T('Fermer', 'Close') + '">✕</button></div><div class="fx-d"><div class="fx-dg">' +
        (photos.length ? '<img id="gMain" class="gmain" src="' + photos[0] + '" alt="' + esc(pname(p)) + '">' + (photos.length > 1 ? '<div class="thumbs">' + photos.map(function (ph, i) { return '<img src="' + ph + '" data-g="' + i + '" class="' + (i ? '' : 'on') + '" alt="Photo ' + (i + 1) + '">'; }).join('') + '</div>' : '') : '<div class="fx-no big">' + IC.car + '<small>' + T('Photo bientôt', 'Photo soon') + '</small></div>') +
        '</div><div class="fx-dt">' + badge(c) + '<div class="fx-tx">' + fxInfos(p, true) + (p.cond && COND[p.cond] ? '<p>' + T('État : ', 'Condition: ') + '<b>' + COND[p.cond][FR ? 0 : 1] + '</b></p>' : '') + (p.desc ? '<p class="g">' + esc(p.desc).replace(/\n/g, '<br>') + '</p>' : '') + '</div>' +
        '<div class="fx-rt" id="pq">' + fxRight(p, cart[p.id] || 0) + '</div>' +
        (p.inStock === false ? '' : '<button type="button" class="fx-go" data-nav="cart">' + T('Voir mon panier', 'See my cart') + '</button>') +
        '<a class="fx-l" target="_blank" rel="noopener" href="https://wa.me/' + S.wa.bmw + '?text=' + encodeURIComponent(ask) + '">' + T('Vérifier la compatibilité sur WhatsApp', 'Check fit on WhatsApp') + '</a>' +
        '<a class="fx-l" target="_blank" rel="noopener" href="https://wa.me/?text=' + encodeURIComponent(share) + '">' + T('Partager cette pièce', 'Share this part') + '</a></div></div>');
    } else sheet('<div class="shead"><h3>' + esc(pname(p)) + '</h3><button class="x" data-close aria-label="' + T('Fermer', 'Close') + '">✕</button></div>' +
      (photos.length ? '<img id="gMain" class="gmain" src="' + photos[0] + '" alt="' + esc(pname(p)) + '">' + (photos.length > 1 ? '<div class="thumbs">' + photos.map(function (ph, i) { return '<img src="' + ph + '" data-g="' + i + '" class="' + (i ? '' : 'on') + '" alt="' + T('Photo ', 'Photo ') + (i + 1) + '">'; }).join('') + '</div>' : '') : '') +
      badge(c) +
      '<p class="price big">' + (pr !== p.price ? '<s>' + money(p.price) + '</s> ' : '') + money(pr) + ' F <span>/ ' + unit(p.unit) + '</span></p>' +
      (weighed(p) ? '<p class="note small">⚖️ ' + T('Prix au kilo : le poids réel est pesé à la préparation. Nous vous appelons si le total change.', 'Price per kilo: the real weight is measured when packing. We call you if the total changes.') + '</p>' : '') +
      '<table class="tbl spec">' +
      (p.ref ? '<tr><td>' + T('Référence(s) OEM', 'OEM number(s)') + '</td><td>' + esc(p.ref) + '</td></tr>' : '') +
      (p.cat === 'bmw' ? '<tr><td>' + T('Compatibilité', 'Fits') + '</td><td>' + (p.models && p.models.length ? esc(p.models.join(', ')) : (function () { var cs = window.BMW ? window.BMW.codesIn(p.name) : []; if (!cs.length) return T('Demandez-nous sur WhatsApp', 'Ask us on WhatsApp'); var ms = []; cs.forEach(function (c) { window.BMW.modelsOf(c).forEach(function (m) { if (ms.indexOf(m) < 0) ms.push(m); }); }); return esc(ms.join(', ') + ' (' + cs.join(', ') + ')'); })()) + (p.yearFrom || p.yearTo ? ' · ' + (p.yearFrom || '…') + '–' + (p.yearTo || '…') : '') + '</td></tr>' : '') +
      (p.cond && COND[p.cond] ? '<tr><td>' + T('État', 'Condition') + '</td><td>' + COND[p.cond][FR ? 0 : 1] + '</td></tr>' : '') +
      (p.warranty ? '<tr><td>' + T('Garantie', 'Warranty') + '</td><td>' + esc(p.warranty) + '</td></tr>' : '') +
      '<tr><td>' + T('Disponibilité', 'Availability') + '</td><td>' + (crop(p) ? '<span class="cropt">' + T('En récolte, disponible sur commande', 'Being harvested, available to order') + '</span>' : p.inStock === false ? T('En rupture de stock, disponible sur commande', 'Out of stock, available to order') : '✓ ' + T('En stock', 'In stock')) + '</td></tr></table>' +
      (p.desc ? '<p>' + esc(p.desc).replace(/\n/g, '<br>') + '</p>' : '') +
      (p.inStock === false ? '<div class="note">' + (crop(p) ? T('Ce produit vient de notre récolte. Écrivez-nous sur WhatsApp : nous vous le préparons et vous disons quand il est prêt.', 'This product comes from our harvest. Message us on WhatsApp: we prepare it for you and tell you when it is ready.') : T('Cette pièce est en rupture pour le moment. Écrivez-nous : nous vous prévenons dès son retour, ou nous la commandons pour vous.', 'This part is out of stock for now. Message us: we tell you when it is back, or we order it for you.')) + '</div><a class="btn wide notify" target="_blank" rel="noopener" href="' + notifyLink(p) + '">💬 ' + (crop(p) ? T('Commander sur WhatsApp', 'Order on WhatsApp') : T('Me prévenir sur WhatsApp', 'Notify me on WhatsApp')) + '</a>' : '<div id="pq">' + qtyCtl(p, cart[p.id] || 0) + '</div>') +
      (p.cat === 'bmw' ? '<a class="btn ghost dark wide" target="_blank" rel="noopener" href="https://wa.me/' + S.wa.bmw + '?text=' + encodeURIComponent(ask) + '">💬 ' + T('Vérifier la compatibilité sur WhatsApp', 'Check fit on WhatsApp') + '</a>' : '') +
      '<a class="btn ghost dark wide" target="_blank" rel="noopener" href="https://wa.me/?text=' + encodeURIComponent(share) + '">↗ ' + T('Partager ce produit', 'Share this product') + '</a>');
    $('sheetIn').onclick = function (e) {
      var g = e.target.closest('[data-g]');
      if (g) { $('gMain').src = photos[+g.dataset.g]; [].forEach.call(document.querySelectorAll('.thumbs img'), function (t) { t.classList.toggle('on', t === g); }); return; }
      var b = e.target.closest('#pq button[data-a]');
      if (b) { bump(p.id, b.dataset.a === '+' ? 1 : -1); $('pq').innerHTML = AUTO ? fxRight(p, cart[p.id] || 0) : qtyCtl(p, cart[p.id] || 0); render(); }
    };
  }

  // ---------- Panier ----------
  function lines() {
    return Object.keys(cart).map(function (id) { var p = products.filter(function (x) { return x.id === id; })[0]; return p ? { p: p, n: cart[id] } : null; }).filter(Boolean);
  }
  function updateCart() {
    var l = lines(), n = 0, t = 0;
    l.forEach(function (x) { n += x.n; t += x.n * price(x.p); });
    $('cartBtn').hidden = !n; $('cartN').textContent = n; $('cartT').textContent = money(t);
    if ($('fxCn')) { $('fxCn').textContent = n; $('fxCt').textContent = money(t) + ' F'; }
  }
  $('cartBtn').onclick = openCart;

  var DAY = 86400000;
  function deliveryDays() {
    var now = new Date(), out = [], d = new Date(now.getFullYear(), now.getMonth(), now.getDate());
    if (now.getHours() >= (S.cutoff || 12)) d = new Date(d.getTime() + DAY);
    while (out.length < (S.daysAhead || 4)) {
      if ((S.closedDays || []).indexOf(d.getDay()) < 0) out.push(new Date(d));
      d = new Date(d.getTime() + DAY);
    }
    return out;
  }
  function dayLabel(d) {
    var t = new Date(); t.setHours(0, 0, 0, 0);
    var diff = Math.round((d - t) / DAY);
    var name = d.toLocaleDateString(FR ? 'fr-FR' : 'en-GB', { weekday: 'long', day: 'numeric', month: 'long' });
    return (diff === 0 ? T('Aujourd\'hui', 'Today') + ' · ' : diff === 1 ? T('Demain', 'Tomorrow') + ' · ' : '') + name;
  }
  function countdown() {
    var now = new Date(), cut = new Date(now); cut.setHours(S.cutoff || 12, 0, 0, 0);
    if (now >= cut || (S.closedDays || []).indexOf(now.getDay()) >= 0) return '';
    var m = Math.round((cut - now) / 60000), h = Math.floor(m / 60);
    return '⏱ ' + T('Commandez dans ', 'Order within ') + (h ? h + ' h ' : '') + (m % 60) + ' min ' + T('pour être livré aujourd\'hui.', 'for delivery today.');
  }
  function isPickup(z) { return z && /^retrait|^pickup/i.test(norm(z.name)); }

  function openCart() {
    var l = lines();
    if (!l.length && AUTO) { sheet('<div class="shead"><h3>' + T('Mon panier', 'My cart') + '</h3><button class="x" data-close aria-label="' + T('Fermer', 'Close') + '">✕</button></div><p class="fx-vide">' + T('Votre panier est vide. Touchez + sur une pièce pour l\'ajouter.', 'Your cart is empty. Tap + on a part to add it.') + '</p>'); return; }
    if (!l.length) { close(); return; }
    var sub = 0, wgh = false;
    var rows = l.map(function (x, i) {
      var s = x.n * price(x.p); sub += s; if (weighed(x.p)) wgh = true;
      if (AUTO) return '<div class="fx-c"><i>' + (i + 1) + '</i>' + (pic(x.p) ? '<img src="' + pic(x.p) + '" alt="" width="84" height="84">' : '<div class="fx-no">' + IC.car + '</div>') + '<div class="fx-ct"><b>' + esc(pname(x.p)) + '</b>' + (x.p.ref ? '<span>' + T('Référence OE : ', 'OE number: ') + '<b>' + esc(x.p.ref) + '</b></span>' : '') + '</div><div class="fx-cm">' + esc(modelsTxt(x.p)) + '</div><div class="fx-cp">' + money(price(x.p)) + ' F</div>' +
        '<div class="fx-q"><div><button type="button" data-c="-" data-id="' + x.p.id + '" aria-label="−">−</button><b>' + x.n + '</b><button type="button" data-c="+" data-id="' + x.p.id + '" aria-label="+">+</button></div></div><div class="fx-cs">' + money(s) + ' F</div><button type="button" class="fx-cx" data-c="x" data-id="' + x.p.id + '">' + T('Retirer', 'Remove') + '</button></div>';
      return '<div class="cline"><div><b>' + esc(pname(x.p)) + '</b><br><small>' + money(price(x.p)) + ' F / ' + unit(x.p.unit) + '</small></div>' +
        '<div class="qty sm"><button data-c="-" data-id="' + x.p.id + '" aria-label="−">−</button><b>' + x.n + '</b><button data-c="+" data-id="' + x.p.id + '" aria-label="+">+</button></div>' +
        '<div class="r"><b>' + money(s) + ' F</b><br><button class="link" data-c="x" data-id="' + x.p.id + '">' + T('Retirer', 'Remove') + '</button></div></div>';
    }).join('');
    var days = deliveryDays(), cd = countdown(), min = +S.minOrder || 0;
    var req = ' <span class="req">*</span>', opt = ' <span class="opt">(' + T('facultatif', 'optional') + ')</span>';
    sheet('<div class="shead"><h3>' + T('Mon panier', 'My cart') + '</h3><button class="x" data-close aria-label="' + T('Fermer', 'Close') + '">✕</button></div>' + (AUTO ? '<div class="fx-c fx-ch"><i>N°</i><span>Image</span><span>' + T('Pièce', 'Part') + '</span><span>' + T('Modèles compatibles', 'Fits models') + '</span><span>' + T('Prix unitaire', 'Unit price') + '</span><span>' + T('Qté', 'Qty') + '</span><span>' + T('Sous-total', 'Subtotal') + '</span><span></span></div>' : '') + rows +
      '<div class="cline tot0"><span>' + T('Sous-total', 'Subtotal') + '</span><b>' + money(sub) + ' F</b></div>' +
      (wgh ? '<p class="note small">⚖️ ' + T('Les produits au kilo sont pesés à la préparation : nous vous appelons si le total change.', 'Items sold by the kilo are weighed when packing: we call you if the total changes.') + '</p>' : '') +
      (min && sub < min ? '<p class="note small">' + T('Montant minimum de commande : ', 'Minimum order: ') + money(min) + ' F</p>' : '') +
      '<form id="cf" class="form" novalidate><h4>' + T('Livraison', 'Delivery') + '</h4>' +
      '<label>' + T('Livraison ou retrait', 'Delivery or pickup') + req + '<select id="cZone">' + (S.zones || []).map(function (z, i) { return '<option value="' + i + '">' + esc(z.name) + (z.fee ? ' · ' + money(z.fee) + ' F' : '') + '</option>'; }).join('') + '</select></label>' +
      '<div class="row"><label>' + T('Jour', 'Day') + req + '<select id="cDay">' + days.map(function (d, i) { return '<option value="' + i + '">' + dayLabel(d) + '</option>'; }).join('') + '</select></label>' +
      '<label>' + T('Moment', 'Time') + req + '<select id="cSlot">' + (S.slots || []).map(function (s) { return '<option>' + esc(s) + '</option>'; }).join('') + '</select></label></div>' +
      (cd ? '<p class="small cd">' + cd + '</p>' : '') +
      '<label id="addrL">' + T('Adresse ou quartier', 'Address or area') + req + '<input id="cAddr" autocomplete="street-address" placeholder="' + T('Ex. Guédiawaye, près de la mairie', 'e.g. Guédiawaye, near the town hall') + '"></label>' +
      '<h4>' + T('Vos coordonnées', 'Your details') + '</h4>' +
      '<label>' + T('Votre nom', 'Your name') + req + '<input id="cName" autocomplete="name"></label>' +
      '<label>' + T('Téléphone (WhatsApp)', 'Phone (WhatsApp)') + req + '<input id="cPhone" type="tel" inputmode="tel" autocomplete="tel" placeholder="77 123 45 67"><small class="hint">' + T('Pour vous appeler et confirmer avant la livraison.', 'So we can call you to confirm before delivery.') + '</small></label>' +
      '<label>' + T('Remarque', 'Note') + opt + '<textarea id="cNote" rows="2"></textarea></label>' +
      '<fieldset><legend>' + T('Paiement', 'Payment') + req + '</legend>' + payChoices() + '</fieldset>' +
      '<label class="rad small"><input type="checkbox" id="cOk"> <span>' + T('J\'accepte les ', 'I accept the ') + '<a href="' + T('cgv.html', 'terms.html') + '" target="_blank">' + T('conditions de vente', 'terms of sale') + '</a>' + req + '</span></label>' +
      '<p id="cErr" class="err" role="alert"></p><p id="cTot" class="tot"></p><button class="btn wide" type="submit">' + T('Commander et payer', 'Order and pay') + '</button>' +
      '<p class="muted small center">🔒 ' + T('Aucun compte à créer. Après l\'envoi, vous payez avec Wave ou Orange Money depuis votre téléphone.', 'No account needed. After sending, you pay with Wave or Orange Money from your phone.') + '</p></form>');
    var tot = function () { var z = (S.zones || [])[$('cZone').value] || { fee: 0 }; $('addrL').hidden = isPickup(z); $('cTot').textContent = T('Total', 'Total') + ' : ' + money(sub + (z.fee || 0)) + ' F'; };
    $('cZone').onchange = tot; tot();
    var last = store.get('suns_me', {});
    if (last.name) $('cName').value = last.name; if (last.phone) $('cPhone').value = last.phone; if (last.addr) $('cAddr').value = last.addr;
    $('sheetIn').onclick = function (e) {
      var b = e.target.closest('[data-c]'); if (!b) return;
      if (b.dataset.c === 'x') { delete cart[b.dataset.id]; save(); } else bump(b.dataset.id, b.dataset.c === '+' ? 1 : -1);
      render(); openCart();
    };
    $('cf').onsubmit = function (e) { e.preventDefault(); submitCart(l, sub, days); };
  }

  /* Paiement simple : Wave ou Orange Money seulement, réglés par le gérant dans Paramètres du logiciel. */
  function payCfg() {
    var P = S.pay || {}, w = P.wave || {}, o = P.om || {};
    var c = { wave: w.on !== false, om: o.on !== false, w: w, o: o, wnum: w.number || S.wave || '77 948 36 90', notify: String(P.notifyWa || w.number || S.wave || '77 948 36 90') };
    if (!c.wave && !c.om) c.wave = true;
    return c;
  }
  function waNum(n) { var d = String(n || '').replace(/\D/g, ''); return d.length === 9 ? '221' + d : d; }
  /* Ouvre l'application Wave ou Max it. Android : lien « intent » vers l'appli (sinon Play Store). iPhone : App Store, qui propose « Ouvrir ». */
  var APPS = { wave: { pkg: 'com.wave.personal', ios: 'https://apps.apple.com/sn/app/id1523884528' }, om: { pkg: 'com.orange.myorange.osn', ios: 'https://apps.apple.com/sn/app/id1039327980' } };
  function appUrl(om) {
    var a = APPS[om ? 'om' : 'wave'], ua = navigator.userAgent || '';
    if (/android/i.test(ua)) return 'intent:#Intent;action=android.intent.action.MAIN;category=android.intent.category.LAUNCHER;package=' + a.pkg + ';S.browser_fallback_url=' + encodeURIComponent('https://play.google.com/store/apps/details?id=' + a.pkg) + ';end';
    if (/iphone|ipad|ipod/i.test(ua)) return a.ios;
    return 'https://play.google.com/store/apps/details?id=' + a.pkg;
  }
  document.addEventListener('click', function (e) {
    var b = e.target.closest && e.target.closest('a.paygo[data-num]'); if (!b) return;
    try { if (navigator.clipboard) navigator.clipboard.writeText(b.dataset.num); } catch (x) {}
  });
  function payChoices() {
    var c = payCfg(), out = [], first = true;
    var opt = function (v, logo, label) { var h = '<label class="paypick ' + v + '"><input type="radio" name="pay" value="' + v + '"' + (first ? ' checked' : '') + '><span class="pp-logo">' + logo + '</span><span>' + label + '</span></label>'; first = false; return h; };
    if (c.wave) out.push(opt('wave', 'Wave', 'Wave'));
    if (c.om) out.push(opt('om', 'OM', 'Orange Money'));
    return '<div class="paypicks">' + out.join('') + '</div>';
  }
  function paidMsg(o) {
    return T('Bonjour, j\'ai payé ma commande ', 'Hello, I have paid my order ') + o.no + '\n' +
      T('Montant : ', 'Amount: ') + money(o.total) + ' F · ' + (o.pay === 'om' ? 'Orange Money' : 'Wave') + '\n' +
      (o.items || []).map(function (it) { return '• ' + it.qty + ' ' + unit(it.unit) + ' ' + it.name + (it.ref ? ' (' + it.ref + ')' : ''); }).join('\n') + '\n' +
      o.name + ' · ' + o.phone + (o.zone ? '\n' + o.zone : '') + (o.address ? ' · ' + o.address : '');
  }
  function payBox(o) {
    var c = payCfg(), amt = money(o.total) + ' F', om = o.pay === 'om';
    var num = om ? (c.o.number || c.wnum) : c.wnum, app = om ? 'Orange Money' : 'Wave';
    var row = function (lab, val, copy) { return '<div class="payrow"><span class="small muted">' + lab + '</span><b>' + esc(val) + '</b><button type="button" class="btn small ghost dark" data-copy="' + esc(copy) + '">' + T('Copier', 'Copy') + '</button></div>'; };
    var steps = om ? T('Appuyez sur « Ouvrir Max it » : le numéro est copié. Dans Max it, choisissez « Transfert », collez le numéro, mettez le montant, puis votre code secret.', 'Tap “Open Max it”: the number is copied. In Max it, choose “Transfer”, paste the number, enter the amount, then your PIN.')
      : T('Appuyez sur « Ouvrir Wave » : le numéro est copié. Dans Wave, appuyez sur « Envoyer », collez le numéro, mettez le montant, puis confirmez.', 'Tap “Open Wave”: the number is copied. In Wave, tap “Send”, paste the number, enter the amount, then confirm.');
    if (!om && c.w.mode === 'auto') return '<div class="paybox"><p class="small muted">' + T('Montant à payer', 'Amount to pay') + '</p><p class="payamt">' + amt + '</p>' +
      '<button type="button" class="btn wide paygo wave" data-wavepay="' + esc(o.no) + '">' + T('Payer ', 'Pay ') + amt + T(' avec Wave', ' with Wave') + '</button>' +
      '<p class="small muted center">' + T('Wave s\'ouvre avec le montant déjà rempli : confirmez seulement avec votre code. Le paiement est vérifié automatiquement.', 'Wave opens with the amount filled in: just confirm with your PIN. Payment is checked automatically.') + '</p>' +
      '<div class="wavefall" hidden>' + simple() + '</div></div>';
    return '<div class="paybox">' + simple() + '</div>';
    function simple() { return '<p class="small muted">' + T('Envoyez par ', 'Send by ') + app + '</p><p class="payamt">' + amt + '</p>' +
      row(T('Numéro ', 'Number ') + app, num, String(num).replace(/\s/g, '')) + row(T('Montant', 'Amount'), amt, o.total) +
      '<p class="small"><b>1.</b> ' + steps + '</p>' +
      '<a class="btn wide paygo ' + (om ? 'om' : 'wave') + '" href="' + appUrl(om) + '" data-num="' + esc(String(num).replace(/\s/g, '')) + '">' + T('Ouvrir ', 'Open ') + (om ? 'Max it' : 'Wave') + '</a>' +
      (om ? '<p class="small muted center">' + T('Pas d\'application ? ', 'No app? ') + '<a href="tel:%23144%23">' + T('Composez #144#', 'Dial #144#') + '</a></p>' : '') +
      '<p class="small"><b>2.</b> ' + T('Après l\'envoi, prévenez-nous avec votre numéro de commande ', 'After sending, let us know with your order number ') + '<b>' + esc(o.no) + '</b> :</p>' +
      '<a class="btn wide paid" target="_blank" rel="noopener" href="https://wa.me/' + waNum(c.notify) + '?text=' + encodeURIComponent(paidMsg(o)) + '">✅ ' + T('J\'ai payé', 'I have paid') + '</a>'; }
  }
  /* Wave automatique (quand le gérant a branché Wave Business) : le relais crée le paiement avec le montant de la commande. */
  var RELAY = 'https://saloum-envoi.mbow72816.workers.dev';
  document.addEventListener('click', function (e) {
    var w = e.target.closest && e.target.closest('[data-wavepay]'); if (!w) return;
    var lab = w.textContent; w.disabled = true; w.textContent = T('Ouverture de Wave…', 'Opening Wave…');
    fetch(RELAY + '/pay/wave/order', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ no: w.dataset.wavepay }) })
      .then(function (r) { return r.json().then(function (j) { if (!r.ok || !(j.url || j.paid)) throw j; return j; }); })
      .then(function (j) { if (j.paid) { w.textContent = '✅ ' + T('Déjà payé', 'Already paid'); return; } location.href = j.url; })
      .catch(function () { w.disabled = false; w.textContent = lab; w.hidden = true; var f = w.parentNode.querySelector('.wavefall'); if (f) f.hidden = false; });
  });
  function orderNo() {
    var d = new Date(), p = function (n) { return ('0' + n).slice(-2); }, r = '', c = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
    for (var i = 0; i < 4; i++) r += c[Math.floor(Math.random() * c.length)];
    return 'C' + String(d.getFullYear()).slice(2) + p(d.getMonth() + 1) + p(d.getDate()) + '-' + r;
  }
  function fail(msg, field) { $('cErr').textContent = msg; if (field) { $(field).focus(); $(field).classList.add('bad'); } return null; }
  function iso(d) { return d.getFullYear() + '-' + ('0' + (d.getMonth() + 1)).slice(-2) + '-' + ('0' + d.getDate()).slice(-2); }

  function submitCart(l, sub, days) {
    [].forEach.call(document.querySelectorAll('#cf .bad'), function (x) { x.classList.remove('bad'); });
    var z = (S.zones || [])[+$('cZone').value] || { name: '', fee: 0 }, pick = isPickup(z);
    var name = $('cName').value.trim(), phone = $('cPhone').value.trim(), addr = $('cAddr').value.trim();
    if (+S.minOrder && sub < +S.minOrder) return fail(T('Le montant minimum de commande est de ', 'Minimum order is ') + money(S.minOrder) + ' F.');
    if (!pick && addr.length < 3) return fail(T('Indiquez votre adresse ou votre quartier.', 'Enter your address or area.'), 'cAddr');
    if (name.length < 2) return fail(T('Indiquez votre nom.', 'Enter your name.'), 'cName');
    if (phone.replace(/\D/g, '').length < 7) return fail(T('Indiquez un numéro de téléphone valide, par exemple 77 123 45 67.', 'Enter a valid phone number, e.g. 77 123 45 67.'), 'cPhone');
    if (!$('cOk').checked) return fail(T('Cochez la case pour accepter les conditions de vente.', 'Tick the box to accept the terms of sale.'), 'cOk');
    store.set('suns_me', { name: name, phone: phone, addr: addr });
    var pay = document.querySelector('input[name=pay]:checked').value, day = days[+$('cDay').value], slot = $('cSlot').value;
    var groups = {}; l.forEach(function (x) { (groups[x.p.cat] = groups[x.p.cat] || []).push(x); });
    var done = [], btn = document.querySelector('#cf button[type=submit]');
    btn.disabled = true; btn.innerHTML = '<span class="spin"></span> ' + T('Envoi en cours…', 'Sending…');
    var slow = setTimeout(function () { $('cErr').textContent = T('La connexion est lente, patientez…', 'Slow connection, please wait…'); }, 8000);
    var jobs = Object.keys(groups).map(function (k, i) {
      var items = groups[k].map(function (x) { return { pid: x.p.id, name: x.p.name, ref: x.p.ref || '', unit: x.p.unit || 'piece', qty: x.n, price: price(x.p) }; });
      var s = items.reduce(function (a, it) { return a + it.qty * it.price; }, 0), f = i === 0 ? (z.fee || 0) : 0;
      var o = { no: orderNo(), type: 'commande', cat: k, items: items, subtotal: s, fee: f, total: s + f, zone: z.name, address: pick ? '' : addr.slice(0, 200), note: $('cNote').value.trim().slice(0, 500), pay: pay, date: iso(day), slot: slot, accept: true, name: name.slice(0, 80), phone: phone.slice(0, 25), lang: L, status: 'nouvelle', createdAt: Date.now() };
      return saveOrder(o).then(function () { done.push(o); });
    });
    Promise.all(jobs).then(function () { clearTimeout(slow); cart = {}; save(); render(); thanks(done); })
      .catch(function () { clearTimeout(slow); btn.disabled = false; btn.textContent = T('Commander et payer', 'Order and pay'); fail(T('La commande n\'a pas pu être envoyée. Vérifiez la connexion et réessayez.', 'The order could not be sent. Check your connection and try again.')); });
  }
  function saveOrder(o) {
    var b = db.batch();
    b.set(db.collection('orders').doc(), o);
    b.set(db.collection('track').doc(o.no), { status: 'nouvelle', type: o.type, cat: o.cat, total: o.total, date: o.date || '', slot: o.slot || '', zone: o.zone || '', ph4: String(o.phone).replace(/\D/g, '').slice(-4), createdAt: o.createdAt });
    return b.commit();
  }

  function waText(o) {
    var t = (o.type === 'devis' ? T('Demande de devis ', 'Quote request ') : T('Commande ', 'Order ')) + o.no + '\n';
    (o.items || []).forEach(function (it) { t += '• ' + it.qty + ' ' + unit(it.unit) + ' ' + it.name + (it.ref ? ' (' + it.ref + ')' : '') + ' : ' + money(it.qty * it.price) + ' F\n'; });
    if (o.type === 'devis') t += o.service + '\n' + o.details + '\n';
    else t += T('Total', 'Total') + ' : ' + money(o.total) + ' F · ' + (o.pay === 'om' ? 'Orange Money' : 'Wave') + '\n' + (o.date ? o.date + ' · ' + o.slot + '\n' : '');
    return t + o.name + ' · ' + o.phone + (o.zone ? '\n' + o.zone : '') + (o.address ? ' · ' + o.address : '');
  }
  document.addEventListener('click', function (e) {
    var b = e.target.closest && e.target.closest('[data-copy]'); if (!b) return;
    var v = b.dataset.copy, ok = function () { b.textContent = T('Copié ✓', 'Copied ✓'); };
    if (navigator.clipboard) navigator.clipboard.writeText(v).then(ok, ok); else ok();
  });
  function thanks(list) {
    var tr = T('suivi.html', 'track.html');
    sheet('<div class="shead"><h3>✅ ' + T('Merci, c\'est envoyé !', 'Thank you, it\'s sent!') + '</h3><button class="x" data-close aria-label="' + T('Fermer', 'Close') + '">✕</button></div>' +
      '<p>' + T('Votre commande est enregistrée. Il reste 2 étapes : payer, puis appuyer sur « J\'ai payé ».', 'Your order is saved. Two steps left: pay, then tap “I have paid”.') + '</p>' +
      list.map(function (o) {
        var c = catOf(o.cat), wa = (o.type === 'devis' && /BMW/.test(o.service) && S.wa.repair) || S.wa[o.cat] || S.wa.bmw;
        return '<div class="card mini"><p class="small muted">' + c.ico + ' ' + esc(FR ? c.fr : c.en) + '</p><p class="ono">N° ' + o.no + '</p>' +
          (o.total ? '<p><b>' + money(o.total) + ' F</b>' + (o.date ? ' · ' + esc(o.date) + ', ' + esc(o.slot) : '') + '</p>' : '') +
          (o.total ? payBox(o) : '') +
          (o.total ? '' : '<a class="btn wide" target="_blank" rel="noopener" href="https://wa.me/' + wa + '?text=' + encodeURIComponent(waText(o)) + '">💬 ' + T('Envoyer aussi sur WhatsApp', 'Also send on WhatsApp') + '</a>') +
          '<a class="btn ghost dark wide" href="' + tr + '#' + o.no + '">📦 ' + T('Suivre cette commande', 'Track this order') + '</a></div>';
      }).join(''));
  }

  // ---------- Devis ----------
  function renderDevis() {
    if ($('devis').dataset.ok) return; $('devis').dataset.ok = 1;
    var svc = FR ? ['Transport de marchandises', 'Location de véhicule', 'Réparation / entretien BMW', 'Transit et logistique', 'Autre'] : ['Goods transport', 'Vehicle rental', 'BMW repair / service', 'Freight forwarding', 'Other'];
    var me = store.get('suns_me', {});
    $('devis').innerHTML = '<div class="card"><h3>' + T('Demander un devis', 'Request a quote') + '</h3><p class="muted">' + T('Décrivez votre besoin : nous vous répondons avec un prix, sans engagement.', 'Describe what you need: we reply with a price, no commitment.') + '</p>' +
      '<form id="df" class="form" novalidate><label>' + T('Service', 'Service') + '<select id="dSvc">' + svc.map(function (s) { return '<option>' + s + '</option>'; }).join('') + '</select></label>' +
      '<label>' + T('Détails : trajet, date, marchandise, modèle et année de la BMW…', 'Details: route, date, goods, BMW model and year…') + '<textarea id="dDet" rows="4"></textarea></label>' +
      '<label>' + T('Votre nom', 'Your name') + '<input id="dName" autocomplete="name" value="' + esc(me.name) + '"></label>' +
      '<label>' + T('Téléphone (WhatsApp)', 'Phone (WhatsApp)') + '<input id="dPhone" type="tel" autocomplete="tel" value="' + esc(me.phone) + '"><small class="hint">' + T('Pour vous envoyer le devis.', 'To send you the quote.') + '</small></label>' +
      '<p id="dErr" class="err" role="alert"></p><button class="btn wide" type="submit">' + T('Envoyer la demande', 'Send request') + '</button></form></div>';
    $('df').onsubmit = function (e) {
      e.preventDefault();
      var det = $('dDet').value.trim(), name = $('dName').value.trim(), phone = $('dPhone').value.trim();
      if (det.length < 5) { $('dErr').textContent = T('Décrivez votre besoin.', 'Describe your need.'); return; }
      if (name.length < 2 || phone.replace(/\D/g, '').length < 7) { $('dErr').textContent = T('Indiquez votre nom et un téléphone valide.', 'Enter your name and a valid phone.'); return; }
      store.set('suns_me', { name: name, phone: phone, addr: (store.get('suns_me', {}).addr || '') });
      var svcName = $('dSvc').value, k = /BMW/.test(svcName) ? 'bmw' : 'transport';
      var o = { no: orderNo(), type: 'devis', cat: k, items: [], subtotal: 0, fee: 0, total: 0, zone: '', address: '', note: '', pay: '', service: svcName, details: det.slice(0, 1000), accept: true, name: name.slice(0, 80), phone: phone.slice(0, 25), lang: L, status: 'nouvelle', createdAt: Date.now() };
      if (!db) { thanks([o]); return; }
      var b = document.querySelector('#df button'); b.disabled = true;
      saveOrder(o).then(function () { $('dDet').value = ''; b.disabled = false; thanks([o]); })
        .catch(function () { b.disabled = false; $('dErr').textContent = T('Envoi impossible. Réessayez.', 'Could not send. Try again.'); });
    };
  }
  render();
  boot();
})();
