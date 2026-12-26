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
  var AUTO = root.dataset.shop === 'auto', wish = {}, quick = '', multi = [], order = '', brand = '', cars = [], draft = [], page = 1, per = 10, view = 'home', rem = {}, mynum = {}, ach = {}, cmds = [], asked = {};
  /* « Ouvrir dans un nouvel onglet » : boutique-auto.html?p=<pièce> montre la fiche seule, sur toute la page. */
  var one = AUTO ? (new URLSearchParams(location.search).get('p') || '') : '';
  var products = [], cat = CATS[0].id, cart = {}, db = null, veh = {}, onlyCompat = false, loaded = false, fam = '', shown = 48;
  var $ = function (id) { return document.getElementById(id); };
  var esc = function (s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); };
  var money = function (n) { return Math.round(n || 0).toLocaleString('fr-FR').replace(/ | /g, ' '); };
  var unit = function (u) { var x = UNITS[u] || UNITS.piece; return FR ? x[0] : x[1]; };
  var price = function (p) { return p.promo > 0 && p.promo < p.price ? p.promo : p.price; };
  var pname = function (p) { return FR || !p.nameEn ? p.name : p.nameEn; };
  /* Photo d'une pièce : seulement la photo de sa fiche (champ photo). Les petites photos (img/pieces, champ thumb) sont retirées
     depuis le 26/12/2026 (demande du propriétaire) : une pièce sans photo montre le dessin gris, rien d'autre. */
  var pic = function (p) { return p.photo || ''; };
  var picRank = function (p) { return p.photo ? 1 : 0; };
  var weighed = function (p) { return (p.cat === 'agro' || p.cat === 'legumes' || p.cat === 'cereales' || p.cat === 'tilapia') && p.unit === 'kg'; };
  var catOf = function (id) { return CATS.filter(function (c) { return c.id === id; })[0] || {}; };
  var store = { get: function (k, d) { try { return JSON.parse(localStorage.getItem(k)) || d; } catch (e) { return d; } }, set: function (k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) {} } };
  cart = store.get('suns_cart' + SHOPK, {}); wish = store.get('suns_souhaits', {}); if (AUTO) { rem = store.get('suns_remarques', {}); mynum = store.get('suns_numeros', {}); ach = store.get('suns_achats', {}); cmds = store.get('suns_commandes', []); asked = store.get('suns_questions', {}); per = +store.get('suns_par', 10) || 10; } veh = store.get('suns_bmw', {}); onlyCompat = !!veh.only; if (AUTO) { veh = {}; onlyCompat = false; }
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
      var rf = compact(p.ref), alt = compact(p.oeAlt), fr = AUTO ? compact(fno(p)) : '';
      if (rf === dg) return 9;
      if (AUTO && (fr === dg || p.ean === dg)) return 8;
      if (rf.slice(-dg.length) === dg || rf.replace(/[a-z]+$/, '').slice(-dg.length) === dg) return 7;
      if (fr && fr.slice(-dg.length) === dg) return 6; /* la fin de la référence FREY, comme celle de la référence BMW */
      if (dg.length >= 6 && alt.indexOf(dg) >= 0) return 5;
      if (dg.length >= 4 && rf.indexOf(dg) >= 0) return 4;
      if (AUTO && ((dg.length >= 4 && fr.indexOf(dg) >= 0) || (dg.length >= 5 && String(p.ean || '').indexOf(dg) >= 0))) return 3;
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
    var text = [p.name, p.nameEn, p.ref, p.refFrey, p.oeAlt, p.engines, p.desc, p.family, (p.models || []).join(' ')].join(' ');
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
    /* Le plus conforme à ce qui est écrit d'abord (comme dans le logiciel) : le nom exact, le nom qui commence par ce texte, le texte dans le nom, les mots dans le nom, puis le reste (rayon, description, véhicules). « moteur » montre donc d'abord les moteurs, avant les pièces du rayon Moteur. */
    var nq = norm(q).replace(/\s+/g, ' ').trim(), nn = norm(p.name).replace(/\s+/g, ' ').trim();
    if (nq) { if (nn === nq) s += 0.9; else if (nn.indexOf(nq) === 0) s += 0.8; else if (nn.indexOf(nq) > 0) s += 0.6; else if (toks.every(function (t) { return nn.indexOf(t) >= 0; })) s += 0.5; }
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
  if (!AUTO) {
    $('q').oninput = function () { shown = 48; render(); };
    $('sf').onsubmit = function (e) { e.preventDefault(); $('q').blur(); render(); };
  }
  var h0 = location.hash.slice(1);
  if (CATS.some(function (c) { return c.id === h0; })) cat = h0;

  function drawVehicle() {
    if (AUTO) return;
    if (cat !== 'bmw') { $('veh').innerHTML = ''; return; }
    var years = []; for (var y = new Date().getFullYear(); y >= 1990; y--) years.push(y);
    $('veh').innerHTML = '<div class="vehbox"><b>🚗 ' + T('Mon véhicule BMW', 'My BMW') + '</b>' +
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
      if (AUTO) { var fo = document.querySelector('.fx-fi'), on = fo && fo.querySelector('.fx-tabs .on'), pf = fo && byId(fo.dataset.fi); if (pf && on && on.dataset.tab === 'car' && !fo.querySelector('.fx-tp input:focus')) fo.querySelector('.fx-tp').innerHTML = tabCars(pf); }
      $('shopNotice').innerHTML = S.notice ? '<div class="note">' + esc(S.notice) + '</div>' : '';
      render();
    }, function () {});
    db.collection('products').where('visible', '==', true).onSnapshot(function (qs) {
      loaded = true;
      products = qs.docs.map(function (d) { var p = d.data(); p.id = d.id; return p; });
      /* En stock d'abord, puis les pièces avec une photo, puis celles avec une petite photo, puis par nom. */
      products.sort(function (a, b) { return (b.inStock !== false) - (a.inStock !== false) || picRank(b) - picRank(a) || String(a.name).localeCompare(String(b.name)); });
      for (var id in cart) if (!products.some(function (p) { return p.id === id; })) delete cart[id];
      save(); if (AUTO && one) { drawOne(); return; }
      render(); if (!AUTO || $('sheet').hidden) openFromHash();
    }, function () { $('list').innerHTML = '<p class="muted">' + T('Impossible de charger les produits. Vérifiez la connexion.', 'Could not load products. Check your connection.') + '</p>'; });
  }
  function waButtons() {
    return '<div class="cta">' + CATS.map(function (c) { var n = S.wa[c.id]; return n ? '<a class="btn small" href="https://wa.me/' + n + '">' + c.ico + ' ' + esc(FR ? c.fr : c.en) + '</a>' : ''; }).join('') + (S.wa.repair ? '<a class="btn small" href="https://wa.me/' + S.wa.repair + '">🔧 ' + T('Réparation BMW', 'BMW repair') + '</a>' : '') + '</div>';
  }

  // ---------- Liste ----------
  function render() {
    [].forEach.call($('tabs').children, function (b) { var on = b.dataset.c === cat; b.classList.toggle('on', on); b.setAttribute('aria-selected', on); });
    var dv = cat === 'transport';
    $('devis').hidden = !dv; $('sf').hidden = dv; $('list').hidden = dv; if (!AUTO) $('qinfo').textContent = '';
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
    pair: '<svg viewBox="0 0 24 24" width="16" height="16" aria-hidden="true"><path d="M4 4h11v11H4zM9 15v5h11V9h-5" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"/></svg>',
    pen: '<svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true"><path d="M20 12v8H4V4h8M10 14l1-4 8.500-8 2.500 2.500-8 8.500z" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"/></svg>',
    cal: '<svg viewBox="0 0 24 24" width="16" height="16" aria-hidden="true"><path d="M5 3h14v18H5zM8 8h8M8 12h4M15 13v3l2 1" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg>',
    clip: '<svg viewBox="0 0 24 24" width="16" height="16" aria-hidden="true"><path d="M5 5h14v16H5zM9 3h6v4H9zM8 11h1M12 11h4M8 16h1M12 16h4" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg>',
    ship: '<svg viewBox="0 0 24 24" width="16" height="16" aria-hidden="true"><path d="M3 14h18l-3 6H6zM6 14V9h12v5M10 9V5h4v4" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"/></svg>',
    house: '<svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true"><path d="M4 20V10l8-6 8 6v10h-5v-6H9v6z" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linejoin="round"/></svg>'
  };
  function radio(k, v, label, n, on) { return '<label class="fx-r' + (on ? ' on' : '') + '"><input type="radio" name="fx-' + k + '" data-k="' + k + '" value="' + esc(v) + '"' + (on ? ' checked' : '') + '><span>' + esc(label) + '</span><i>' + n + '</i></label>'; }
  function modelsTxt(p) { var m = (p.models || []).join(' ').replace(/\bFOR\b/gi, ' ').replace(/\s+/g, ' ').trim(); return m || codesP(p).join(' '); }
  /* Numéros de remplacement : seulement les vrais numéros (7 à 11 caractères), sans la référence de la pièce ni les codes du fournisseur. */
  /* Deux références par pièce (Cheikh, 26/12/2026) : la référence d'origine BMW (ref) et la référence FREY (refFrey, sinon freyPic) ; on trouve la pièce en écrivant l'une ou l'autre.
     Une pièce qui a les deux ne montre plus les autres références (numéros de remplacement) ; elles restent cherchées. */
  function fno(p) { return String((p && (p.refFrey || p.freyPic)) || '').trim(); }
  function altTxt(p) { var me = compact(p.ref); return String(p.oeAlt || '').split(/\s+/).filter(function (x, i, l) { return /^\d{4}[0-9A-Z]{3,7}$/i.test(x) && me.indexOf(compact(x)) !== 0 && l.indexOf(x) === i; }).slice(0, 6).join(', '); }
  function stockN(p) { return typeof p.qty === 'number' ? Math.max(0, Math.round(p.qty)) : null; }
  function byId(id) { return products.filter(function (x) { return x.id === id; })[0]; }
  function byRef(r) { var k = compact(r); return k ? products.filter(function (x) { return compact(x.ref) === k; })[0] : null; }
  /* Photos d'une fiche : la petite photo de la liste (freySmall) n'est pas dans la galerie ; les autres s'y montrent dans l'ordre. */
  function gal(p) {
    var L = p.photos && p.photos.length ? p.photos : (pic(p) ? [pic(p)] : []);
    if (p.freySmall && L.length > 1) L = L.filter(function (u) { return u !== p.freySmall; }); else if (p.freyPic && L.length > 1) L = L.slice(1);
    return L;
  }
  function big(p) { return gal(p)[0] || pic(p); }
  function day(t) { return t ? new Date(t).toLocaleDateString(FR ? 'fr-FR' : 'en-GB', { timeZone: 'Africa/Dakar', day: '2-digit', month: '2-digit', year: 'numeric' }) : '–'; }
  function pcs(n) { return n + ' ' + (n > 1 ? T('pièces', 'pcs') : T('pièce', 'pc')); }
  /* Le texte cherché est montré en rouge dans les numéros, comme sur le site du fournisseur. */
  function hl(t) {
    t = String(t); var qs = [$('q').value.trim()].concat(multi).filter(function (x) { return compact(x).length > 2; });
    for (var i = 0; i < qs.length; i++) { var k = norm(t).indexOf(norm(qs[i])); if (k >= 0) return esc(t.slice(0, k)) + '<mark>' + esc(t.slice(k, k + qs[i].length)) + '</mark>' + esc(t.slice(k + qs[i].length)); }
    return esc(t);
  }
  function fxQty(p, n) {
    return '<div class="fx-q"><span>' + T('Qté :', 'Qty:') + '</span><div><button type="button" data-a="-" data-id="' + p.id + '" aria-label="' + T('Un de moins', 'One less') + '"' + (n ? '' : ' disabled') + '>−</button><input data-q="' + p.id + '" inputmode="numeric" autocomplete="off" maxlength="5" value="' + n + '" aria-label="' + T('Quantité', 'Quantity') + '"><button type="button" data-a="+" data-id="' + p.id + '" aria-label="' + T('Un de plus', 'One more') + '">+</button></div></div>';
  }
  function pairs(p) {
    return String(p.pair || '').split(/\s+/).filter(Boolean).map(function (r) { var o = byRef(r); return o && o.id !== p.id ? '<a href="#p=' + encodeURIComponent(o.id) + '" data-pair="' + o.id + '">' + esc(r) + '</a>' : '<b>' + esc(r) + '</b>'; }).join(', ');
  }
  /* Moteurs, marque et état (le propriétaire, 26/12/2026) : les moteurs de la fiche, sinon les codes moteur écrits dans le nom (N55, B48…) ;
     « Neuf adaptable » et « Neuf d'origine » ne s'écrivent plus : seulement la marque de la pièce (case « Marque de la pièce » du logiciel) ; une pièce d'occasion reste dite. */
  var ENG_RX = /\b(?:N1[2-468]|N2[06]|N4[0235-7]|N5[1-57]|N6[23]|N7[34]|B3[678]|B4[678]|B5[78]|M47|M5[247]|M62|S5[458]|S6[235]|S85)(?=[A-Z]?\d{0,2}[A-Z]?\b)/g;
  function engTxt(p) {
    var e = String(p.engines || '').trim(); if (e) return e;
    if (p.cat !== 'bmw') return '';
    var o = []; (String(p.name || '').toUpperCase().match(ENG_RX) || []).forEach(function (c) { if (o.indexOf(c) < 0) o.push(c); }); return o.join(' ');
  }
  function marque(p) { /* seulement la marque BMW (le propriétaire, 26/12/2026) : aucune autre marque ne s'écrit sur la boutique */ var m = String(p.partBrand || '').replace(/\(?\s*(?:neu(?:f|ve)s?\s+)?(?:d['’]\s*)?origine\s*\)?/ig, ' ').replace(/\(?\s*(?:neu(?:f|ve)s?\s+)?adaptables?\s*\)?/ig, ' ').replace(/\bneu(?:f|ve)s?\b/ig, ' ').replace(/\s+/g, ' ').trim(); return /^bmw$/i.test(m) ? 'BMW' : ''; }
  function etat(p) { return p.cond === 'occasion' && COND && COND.occasion ? COND.occasion[FR ? 0 : 1] : ''; }
  /* La marque de la VOITURE (BMW, MINI), pour une pièce dont la fiche ne dit pas que la pièce elle-même est de marque BMW. Écrite « Marque : BMW » depuis la v35 (avant : « Pour », puis « Marque du véhicule »), avec la phrase MQ_NOTE qui dit au client ce que le mot veut dire.
     D'après les voitures de la pièce (BMW, MINI), sinon une référence BMW de 11 chiffres.
     Pour toutes les pièces de la boutique (le propriétaire, 26/12/2026 : « pour toutes les pièces qui sont sur le site », v34) : la boutique est celle d'un spécialiste BMW, donc une pièce dont la fiche ne dit pas la voiture (« DEMARREUR », « CAPOT MOTEUR ») est dite pour BMW aussi.
     Rien seulement pour : une autre marque de voiture écrite dans le nom (AUTRE_RX), et ce qui n'est pas une pièce d'une voiture (PASAUTO_RX : huiles et liquides, ampoules, piles et batteries, porte-clés, parfums, pneu, services). */
  var AUTRE_RX = /\b(?:TOYOTA|MERCEDES|BENZ|PEUGEOT|RENAULT|CITROEN|HYUNDAI|KIA|NISSAN|FORD|VOLKSWAGEN|VW|AUDI|HONDA|MAZDA|MITSUBISHI|SUZUKI|OPEL|FIAT|DACIA|LEXUS|JEEP|CHEVROLET|ISUZU|VOLVO|PORSCHE|SKODA|LAND ROVER|RANGE ROVER)\b/;
  var PASAUTO_RX = /^(?:HUILE|BARDAHL|MOTOREX|GLACIOL|LIQUI|BIDON|GAZOIL|ESSENCE|DEGRIPPANT|SILICONE|COLLE\b|LUCAS|LAVE[- ]GLACE|STOP FUITE|AMPOULE|LED\b|BATTERIE|PARFUM|PNEUS?\b|LAVAGE|ASSUR|TOLERIE|GRAISSE\b|ADDITIF|NETTOYANT|PORTE?[- ]?A?[- ]?CLE|MOTOCU)|\b(?:BARDAHL|MOTOREX|ABRO|ALLOY|LEATHER|ALUM|CHAIN|CHAINC)\b/;
  function pour(p) {
    if (!p || p.cat !== 'bmw' || marque(p)) return '';
    var b = []; try { carRows(p).forEach(function (x) { var k = String(x[0] || '').toUpperCase(); if ((k === 'BMW' || k === 'MINI') && b.indexOf(k) < 0) b.push(k); }); } catch (e) {}
    if (b.length) return b.sort().join(', ');
    if (/^\d{11}(?!\d)/.test(compact(p.ref))) return 'BMW';
    var t = [p.name].concat(p.models || []).join(' ').toUpperCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').trim();
    return AUTRE_RX.test(t) || PASAUTO_RX.test(t) ? '' : 'BMW';
  }
  /* « Marque : BMW » sur toutes les pièces auto (le propriétaire, 26/12/2026 : « seulement Marque, pas Marque du véhicule ou autre », v35). Ici « Marque » veut dire la marque de la VOITURE.
     Cette phrase le dit au client, une fois en haut de la liste et une fois dans la fiche d'une pièce : sans elle, il croirait qu'une pièce adaptable est fabriquée par BMW. Ne jamais l'enlever tant que la ligne s'appelle « Marque » tout court. */
  function MQ_NOTE(small) {
    return '<p class="fx-mqn" style="' + (small ? 'margin:0 0 5px;font-size:13px;color:#555' : 'margin:0;padding:12px 0;border-bottom:1px solid var(--l);font-size:14px;line-height:1.45;color:#333') + '">' +
      (small ? T('« Marque » = la marque de la voiture.', '“Make” = the make of the car.') : T('<b>« Marque »</b> = la marque de la voiture. Nous vendons des pièces d\'origine et des pièces adaptables.', '<b>“Make”</b> = the make of the car. We sell genuine and aftermarket parts.')) + '</p>';
  }
  function fxInfos(p, all) {
    var m = modelsTxt(p), alt = fno(p) ? '' : altTxt(p), a = ach[p.id] || {}, pr = pairs(p);
    /* Le numéro FREY ne s'écrit plus sur la boutique (le propriétaire, 26/12/2026) : « Marque : BMW » quand la fiche le dit, puis « Référence : » (la référence BMW). On trouve encore la pièce en écrivant le numéro FREY. */
    var mq = marque(p) || pour(p);
    return (mq ? '<p>' + T('Marque : ', 'Make: ') + '<b>' + esc(mq) + '</b></p>' : '') + (all && mq ? MQ_NOTE(1) : '') + (p.ref ? '<p>' + T('Référence : ', 'Reference: ') + '<b>' + hl(p.ref) + '</b></p>' : '') +
      (p.ean ? '<p>EAN : <b>' + hl(p.ean) + '</b></p>' : '') +
      (alt ? '<p' + (all ? '' : ' class="g"') + '>' + T('Numéro de remplacement : ', 'Replacement number: ') + (all ? '<b>' + hl(alt) + '</b>' : hl(alt)) + '</p>' : '') +
      (pr ? '<p class="ic">' + IC.pair + '<span>' + T('Va avec (l\'autre côté) : ', 'Paired with: ') + pr + '</span></p>' : '') +
      (m ? '<p class="' + (all ? '' : 'g ') + 'ic">' + IC.car + '<span>' + T('Modèles compatibles : ', 'Applicable models: ') + (all ? '<b>' + esc(m) + '</b>' : esc(m)) + '</span></p>' : '') +
      (engTxt(p) ? '<p class="ic">' + IC.eng + '<span>' + T('Moteurs : ', 'Engines: ') + esc(engTxt(p)) + '</span></p>' : '') +
      (etat(p) ? '<p class="ic">' + IC.shield + '<span>' + T('État : ', 'Condition: ') + '<b>' + etat(p) + '</b></span></p>' : '') +
      (p.warranty ? '<p class="ic">' + IC.shield + '<span>' + T('Garantie : ', 'Warranty: ') + esc(p.warranty) + '</span></p>' : '') +
      (all && p.family ? '<p>' + T('Rayon : ', 'Section: ') + '<b>' + esc(p.family) + '</b></p>' : '') +
      (all ? '<p class="fx-mine">' + T('Votre numéro : ', 'Your number: ') + '<b>' + esc(mynum[p.id] || '') + '</b><button type="button" data-mine="' + p.id + '" aria-label="' + T('Écrire votre propre numéro pour cette pièce', 'Write your own number for this part') + '">' + IC.pen + '</button></p>' : '') +
      '<p class="ic">' + IC.cal + '<span>' + T('Dernière commande : ', 'Last order time: ') + day(a.t) + '</span></p>' +
      '<p class="fx-n2"><span class="ic">' + IC.clip + '<span>' + T('Dernière quantité commandée : ', 'Last order quantity: ') + pcs(a.q || 0) + '</span></span><span class="ic">' + IC.ship + '<span>' + T('Dernière quantité livrée : ', 'Last shipped quantity: ') + pcs(a.s || 0) + '</span></span></p>';
  }
  function wishBtn(p) { return '<button type="button" class="fx-w' + (wish[p.id] ? ' on' : '') + '" data-w="' + p.id + '">' + IC.heart + '<span>' + (wish[p.id] ? T('Dans mes souhaits', 'In my wish list') : T('Ajouter aux souhaits', 'Add to wish list')) + '</span></button>'; }
  function stockB(p) { var out = p.inStock === false, q = stockN(p); return '<p class="fx-st' + (out ? ' no' : '') + '" title="' + T('En stock', 'In stock') + '">' + IC.house + '<b>' + (out ? 0 : q === null ? '✓' : q) + '</b></p>'; }
  function prix(p) { var pr = price(p); return (pr !== p.price ? '<s>' + money(p.price) + '</s> ' : '') + '<b>' + money(pr) + ' F CFA</b>'; }
  function orderB(p) { return '<a class="fx-n" target="_blank" rel="noopener" href="' + notifyLink(p) + '">' + T('Commander sur WhatsApp', 'Order on WhatsApp') + '</a>'; }
  function fxRight(p, n) {
    return wishBtn(p) + stockB(p) + '<p class="fx-p">' + T('Prix unitaire : ', 'Unit price: ') + prix(p) + '</p>' + (p.inStock === false ? orderB(p) : fxQty(p, n));
  }
  function moq() { return T('Minimum : 1 pièce', 'MOQ: 1 pc'); }
  function noPic(b) { return '<div class="fx-no' + (b ? ' big' : '') + '">' + IC.car + '<small>' + T('Photo bientôt', 'Photo soon') + '</small></div>'; }
  function fxRow(p) {
    var im = pic(p);
    return '<article class="fx-row" data-open="' + p.id + '"><div class="fx-im"' + (im ? ' data-lp="' + esc(big(p)) + '"' : '') + '>' + (im ? '<img src="' + im + '" alt="' + esc(pname(p)) + '" loading="lazy" decoding="async" width="180" height="180">' : noPic()) + '<span>' + moq() + '</span></div>' +
      '<div class="fx-tx"><h3>' + esc(pname(p)) + '</h3>' + fxInfos(p) + '</div><div class="fx-rt">' + fxRight(p, cart[p.id] || 0) + '</div></article>';
  }
  var VIDE = '<svg class="fx-box" viewBox="0 0 160 120" width="150" height="112" aria-hidden="true"><path d="M30 52h72v52H30z" fill="#eceef3"/><path d="M102 52l26-10v50l-26 12z" fill="#dfe2ea"/><path d="M30 52L14 66l16 4zM102 52l14 16 24-14-12-12z" fill="#f1f2f6"/><path d="M36 40l22-30 44 14-6 28H42z" fill="#e6e8ef"/><path d="M58 10l44 14-8 10-44-14z" fill="#f4f5f8"/></svg>';

  /* ---------- Modèles de voiture : marque, puis une ou plusieurs voitures à cocher ---------- */
  function carList(br) {
    var n = {}, out = []; products.forEach(function (p) { (p._c = p._c || codesP(p)).forEach(function (c) { n[c] = (n[c] || 0) + 1; }); });
    Object.keys(window.BMW ? window.BMW.MODELS : {}).forEach(function (m) { if ((m === 'Mini') !== (br === 'MINI')) return; window.BMW.MODELS[m].forEach(function (x) { if (n[x[0]]) out.push([x[0], (FR ? m : m.replace('Série', 'Series')) + ' (' + x[0] + ')', n[x[0]]]); }); });
    return out;
  }
  function carName(c) { var l = carList('BMW').concat(carList('MINI')).filter(function (x) { return x[0] === c; })[0]; return l ? l[1] : c; }
  function carTxt() { return cars.length ? brand + ' ' + cars.map(carName).join(', ') : ''; }
  function drawCars(n) {
    var box = $('veh'), L = brand ? carList(brand) : [], old = box.querySelector('.fx-cl'), y = old ? old.scrollTop : 0, f = $('fxCq') ? $('fxCq').value : '';
    if (box.contains(document.activeElement) && document.activeElement.id === 'fxCq') return;
    box.innerHTML = (cars.length ? '<p class="fx-res">' + money(n) + ' ' + (n > 1 ? T('résultats pour', 'results for') : T('résultat pour', 'result for')) + ' <b>« ' + esc(carTxt()) + ' »</b></p>' : '') +
      '<b class="fx-t">' + T('Recherche par modèle de voiture', 'Search by car model') + '</b><div class="fx-cb"><em>' + T('Marque', 'Brand') + '</em>' + ['BMW', 'MINI'].map(function (b) { return '<label class="fx-r' + (brand === b ? ' on' : '') + '"><input type="radio" name="fx-br" data-br="' + b + '"' + (brand === b ? ' checked' : '') + '><span>' + b + '</span></label>'; }).join('') + '</div>' +
      (brand ? '<div class="fx-cb"><em>' + T('Modèle', 'Model') + '</em><input id="fxCq" type="search" autocomplete="off" placeholder="' + T('Chercher un modèle…', 'Search model…') + '" value="' + esc(f) + '">' + (draft.length ? '<div class="fx-chips in">' + draft.map(function (c) { return '<button type="button" data-cx="' + c + '">' + esc(carName(c)) + ' ×</button>'; }).join('') + '</div>' : '') +
        '<div class="fx-cl">' + L.map(function (x) { var on = draft.indexOf(x[0]) >= 0; return '<label class="fx-r' + (on ? ' on' : '') + '" data-n="' + esc(norm(x[1])) + '"><input type="checkbox" data-car="' + x[0] + '"' + (on ? ' checked' : '') + '><span>' + esc(x[1]) + '</span><i>' + x[2] + '</i></label>'; }).join('') + '</div></div>' : '') +
      '<button type="button" class="fx-cgo" id="fxCgo"' + (draft.length || cars.length ? '' : ' disabled') + '>' + T('Rechercher', 'Search') + '</button>';
    var nl = box.querySelector('.fx-cl'); if (nl) nl.scrollTop = y; if (f) carFilter(f);
  }
  function carFilter(f) { var k = norm(f).replace(/\s+/g, ' ').trim(); [].forEach.call(document.querySelectorAll('.fx-cl .fx-r'), function (r) { r.hidden = !!k && r.dataset.n.indexOf(k) < 0; }); }

  /* ---------- Accueil : nouveautés et meilleures ventes ---------- */
  function hCard(p, dt) {
    var im = pic(p), m = modelsTxt(p);
    return '<a class="fx-hc" href="#p=' + encodeURIComponent(p.id) + '" data-pair="' + p.id + '">' + (im ? '<img src="' + im + '" alt="" loading="lazy" width="150" height="150">' : noPic()) + '<b>' + esc(pname(p)) + '</b>' + (p.ref ? '<span>' + T('Référence : ', 'Reference: ') + '<i>' + esc(p.ref) + '</i></span>' : '') + (m ? '<span class="m">' + T('Modèles : ', 'Models: ') + esc(m) + '</span>' : '') + (dt && p.createdAt ? '<span>' + T('Ajoutée le ', 'Added on ') + day(p.createdAt) + '</span>' : '') + '<em>' + money(price(p)) + ' F CFA</em></a>';
  }
  function drawHome() {
    var ok = products.filter(function (p) { return p.cat === 'bmw' && p.inStock !== false && pic(p); });
    var neu = ok.slice().sort(function (a, b) { return (b.createdAt || 0) - (a.createdAt || 0); }).slice(0, 20), top = ok.filter(function (p) { return p.top > 0; }).sort(function (a, b) { return a.top - b.top; }).slice(0, 20);
    var sec = function (t, k, L, dt) { return L.length ? '<section class="fx-hs"><div><h2>' + t + '</h2><button type="button" data-nav="' + k + '">' + T('Afficher tout', 'View all') + ' ›</button></div><div class="fx-hr"><button type="button" class="fx-ar l" data-ar="-1" aria-label="' + T('Avant', 'Previous') + '">‹</button><div class="fx-hl">' + L.map(function (p) { return hCard(p, dt); }).join('') + '</div><button type="button" class="fx-ar r" data-ar="1" aria-label="' + T('Suivant', 'Next') + '">›</button></div></section>' : ''; };
    $('fxHome').innerHTML = '<div class="fx-ban"><div><img src="img/saloum-automobile.png" alt="Saloum Automobile"><h1>' + T('Pièces auto, spécialiste BMW', 'Car parts, BMW specialist') + '</h1><p>' + T('Pièces d\'origine et adaptables. Cherchez par référence, par nom ou par modèle de voiture.', 'Genuine and aftermarket parts. Search by number, name or car model.') + '</p><button type="button" data-nav="all">' + T('Voir toutes les pièces', 'See all parts') + ' (' + money(products.filter(function (p) { return p.cat === 'bmw'; }).length) + ')</button></div></div>' +
      sec(T('Nouveautés', 'New arrivals'), 'new', neu, true) + sec(T('Meilleures ventes', 'Best sellers'), 'top', top);
  }
  function drawMenus() {
    var mk = function (st) { var c = {}; products.forEach(function (p) { if (p.cat === 'bmw' && p.family && (!st || p.inStock !== false)) c[p.family] = (c[p.family] || 0) + 1; }); return Object.keys(c).sort(function (a, b) { return a.localeCompare(b, 'fr'); }).map(function (k) { return '<a href="#" data-fam="' + esc(k) + '" data-st="' + (st ? 1 : '') + '">' + esc(k) + '<i>' + c[k] + '</i></a>'; }).join(''); };
    $('fxM1').innerHTML = mk(0); $('fxM2').innerHTML = mk(1);
  }
  function setView(v, push) {
    if (v === view) return; view = v; document.body.classList.toggle('fx-home', v === 'home');
    if (push) history.pushState({ v: v }, '', v === 'home' ? location.pathname : '#bmw');
  }

  function pager(n) {
    var P = Math.max(1, Math.ceil(n / per)), b = [], i; if (page > P) page = P;
    for (i = 1; i <= P; i++) if (i === 1 || i === P || Math.abs(i - page) <= 1 || (page < 4 && i < 5) || (page > P - 3 && i > P - 4)) b.push(i); else if (b[b.length - 1] !== 0) b.push(0);
    return '<div class="fx-pg"><span>' + T('Total ', 'Total ') + '<b>' + money(n) + '</b></span><label><select id="fxPer" aria-label="' + T('Pièces par page', 'Parts per page') + '">' + [10, 20, 50, 100].map(function (x) { return '<option' + (x === per ? ' selected' : '') + '>' + x + '</option>'; }).join('') + '</select> ' + T('par page', '/ page') + '</label>' +
      '<div><button type="button" data-pg="' + (page - 1) + '"' + (page < 2 ? ' disabled' : '') + ' aria-label="' + T('Page d\'avant', 'Previous page') + '">‹</button>' + b.map(function (x) { return x ? '<button type="button" data-pg="' + x + '"' + (x === page ? ' class="on"' : '') + '>' + x + '</button>' : '<span>…</span>'; }).join('') + '<button type="button" data-pg="' + (page + 1) + '"' + (page >= P ? ' disabled' : '') + ' aria-label="' + T('Page suivante', 'Next page') + '">›</button></div></div>';
  }
  function renderAuto(l, q) {
    var lost = [], X = function (k, t) { return '<button type="button" data-chx="' + k + '">' + esc(t) + ' ×</button>'; };
    if (cars.length) l = l.filter(function (x) { return (x.p._c = x.p._c || codesP(x.p)).some(function (c) { return cars.indexOf(c) >= 0; }); });
    if (multi.length) {
      var hits = {};
      l = l.map(function (x) { var best = -1, bs = 0; multi.forEach(function (w, i) { var s = score(x.p, w); if (s > 0) hits[i] = 1; if (s > bs) { bs = s; best = i; } }); x.m = best; x.s = bs; return x; }).filter(function (x) { return x.m >= 0; });
      lost = multi.filter(function (w, i) { return !hits[i]; });
    }
    drawCars(l.length); drawMenus(); drawHome();
    var st = { '': function () { return true; }, stock: function (p) { return p.inStock !== false; }, cmd: function (p) { return p.inStock === false; }, cart: function (p) { return !!cart[p.id]; }, nocart: function (p) { return !cart[p.id]; }, wish: function (p) { return !!wish[p.id]; } };
    var N = {}, lab = { '': T('Tout', 'All'), stock: T('En stock', 'In stock'), cmd: T('Pas en stock', 'Not in stock'), cart: T('Dans le panier', 'In the cart'), nocart: T('Pas dans le panier', 'Not in the cart'), wish: T('Mes souhaits', 'My wish list') };
    Object.keys(st).forEach(function (k) { N[k] = l.filter(function (x) { return st[k](x.p); }).length; });
    $('fxQuick').innerHTML = '<b class="fx-t">' + T('Filtre rapide', 'Quick filter') + '</b>' + Object.keys(st).map(function (k) { return radio('q', k, lab[k], N[k], quick === k); }).join('');
    l = l.filter(function (x) { return st[quick](x.p); });
    if (order === 'top') l = l.filter(function (x) { return x.p.top > 0; });
    l.sort(function (a, b) { return order === 'new' ? (b.p.createdAt || 0) - (a.p.createdAt || 0) : order === 'top' ? a.p.top - b.p.top : multi.length ? (a.m - b.m) || (b.s - a.s) : b.s - a.s; });
    $('fxChips').innerHTML = (cars.length ? X('car', T('Modèle : ', 'Model: ') + carTxt()) : '') + (q ? X('q', q) : '') + multi.map(function (w, i) { return X('m' + i, w); }).join('') + (fam ? X('fam', fam) : '') + (quick ? X('quick', lab[quick]) : '') + (order ? X('order', order === 'new' ? T('Nouveautés', 'New arrivals') : T('Meilleures ventes', 'Best sellers')) : '');
    $('qinfo').hidden = !lost.length;
    $('qinfo').innerHTML = lost.length ? '<p class="fx-lost">' + T('Pas trouvé : ', 'Not found: ') + '<b>' + esc(lost.join(', ')) + '</b> <a target="_blank" rel="noopener" href="https://wa.me/' + S.wa.bmw + '?text=' + encodeURIComponent(T('Bonjour, je cherche ces pièces : ', 'Hello, I am looking for these parts: ') + lost.join(', ')) + '">' + T('Demander sur WhatsApp', 'Ask on WhatsApp') + '</a></p>' : '';
    var pg = pager(l.length);
    $('list').innerHTML = l.length ? MQ_NOTE() + l.slice((page - 1) * per, page * per).map(function (x) { return fxRow(x.p); }).join('') + pg :
      '<div class="fx-vide">' + VIDE + '<p>' + (quick === 'wish' ? T('Pas encore de pièce dans vos souhaits : touchez le cœur d\'une pièce.', 'No part in your wish list yet: tap the heart on a part.') : quick === 'cart' ? T('Votre panier est vide.', 'Your cart is empty.') : T('Aucune pièce ne correspond. Demandez-nous directement :', 'No part matches. Ask us directly:')) + '</p>' + (quick === 'wish' || quick === 'cart' ? '' : '<a class="fx-n" target="_blank" rel="noopener" href="https://wa.me/' + S.wa.bmw + '?text=' + encodeURIComponent(T('Bonjour, je cherche : ', 'Hello, I am looking for: ') + (q || multi.join(', ')) + (cars.length ? ' (' + carTxt() + ')' : '')) + '">WhatsApp</a>') + '</div>';
    var nav = view === 'home' ? 'home' : quick === 'stock' ? 'stock' : quick === 'wish' ? 'wish' : 'all';
    [].forEach.call(document.querySelectorAll('.fx-nav [data-nav]'), function (a) { a.classList.toggle('on', a.dataset.nav === nav); });
    updateCart();
  }

  /* ---------- Fiche d'une pièce : photos, numéros, quantité, remarque, onglets Modèle et Questions ---------- */
  var FUEL = { petrol: 'Essence', diesel: 'Diesel', electric: 'Électrique', 'petrol/electric': 'Essence et électrique', 'diesel/electro': 'Diesel et électrique', 'petrol/ethanol': 'Essence et éthanol', 'petrol/ethanol/electric': 'Essence, éthanol et électrique', 'petrol/compressed natural gas (cng)': 'Essence et gaz naturel', cng: 'Gaz naturel', 'petrol/liquified petroleum gas (lpg)': 'Essence et GPL', lpg: 'GPL', ethanol: 'Éthanol' }, DRV = { 'rear-wheel drive': 'Arrière', 'front-wheel drive': 'Avant', 'all-wheel drive': '4 roues motrices' }, BODY = { saloon: 'Berline', estate: 'Break', hatchback: 'Compacte', coupe: 'Coupé', convertible: 'Cabriolet', mpv: 'Monospace', 'closed off-road vehicle': 'SUV', suv: 'SUV', 'box body/mpv': 'Fourgonnette', van: 'Fourgon', 'estate van': 'Break utilitaire', 'suv van': 'SUV utilitaire', 'hatchback van': 'Compacte utilitaire', 'open off-road vehicle': 'SUV ouvert', pickup: 'Pick-up', targa: 'Targa' };
  /* Voitures de la table « Modèle » : une seule liste pour toutes les pièces (settings/shop, champ cars), chaque pièce garde ses numéros de ligne (p.cars). */
  var DIC = null;
  function carDict() {
    if (DIC || !S.cars || !S.cars.t) return DIC || [];
    DIC = S.cars.t.split('\n').map(function (r) { var x = r.split('|'), k = S.cars.s[+x[0]].split('|'); return [k[0], k[1], x[1], x[2], x[3], x[4], x[5], x[6], x[7], x[8], x[9], S.cars.f[+x[10]], x[11], S.cars.d[+x[12]], k[2]]; });
    return DIC;
  }
  function carRows(p) {
    var D = carDict(), tr = function (o, v) { return FR && v ? o[String(v).toLowerCase()] || v : v; };
    var r = String(p.cars || '').split(' ').filter(Boolean).map(function (i) { return D[parseInt(i, 36)]; }).filter(Boolean).map(function (x) { x = x.slice(); x[11] = tr(FUEL, x[11]); x[13] = tr(DRV, x[13]); x[14] = tr(BODY, x[14]); return x; });
    /* Rangées : BMW d'abord, puis MINI, puis les autres ; série, modèle, année (les voitures ajoutées plus tard à la liste restent à leur place). */
    var bk = function (x) { return x[0] === 'BMW' ? 0 : x[0] === 'MINI' ? 1 : 2; }, cmp = function (a, b) { return String(a).localeCompare(String(b), undefined, { numeric: true }); };
    r.sort(function (a, b) { return bk(a) - bk(b) || cmp(a[0], b[0]) || cmp(a[1], b[1]) || cmp(a[2], b[2]) || (+a[3] || 0) - (+b[3] || 0) || (+a[4] || 0) - (+b[4] || 0); });
    if (r.length || !window.BMW) return r;
    codesP(p).forEach(function (c) { window.BMW.modelsOf(c).forEach(function (m) { var y = window.BMW.MODELS[m].filter(function (z) { return z[0] === c; })[0]; r.push([m === 'Mini' ? 'MINI' : 'BMW', (FR ? m : m.replace('Série', 'Series')) + ' (' + c + ')', '', y[1], '', y[2] > 2090 ? '' : y[2], '', engTxt(p), '', '', '', '', '', '', '']); }); });
    return r;
  }
  function tabCars(p) {
    var r = carRows(p); if (!r.length) return '<div class="fx-vide">' + VIDE + '<p>' + T('Aucune donnée de modèle', 'No model data') + '</p></div>';
    var H = FR ? ['Marque', 'Série', 'Modèle', 'Année de début', 'Mois de début', 'Année de fin', 'Mois de fin', 'Moteur', 'kW', 'ch', 'Cylindrée', 'Carburant', 'Cylindres', 'Roues motrices', 'Carrosserie'] : ['Make', 'Series', 'Model', 'Year from', 'Month from', 'Year to', 'Month to', 'Engine', 'KW', 'HP', 'Displacement', 'Fuel', 'Cylinders', 'Drive', 'Body'];
    var use = H.map(function (h, i) { return r.some(function (x) { return x[i]; }); }), fl = { 0: 1, 1: 1, 2: 1, 7: 1 };
    var tr = function (f) { return '<tr>' + H.map(f).filter(function (x, i) { return use[i]; }).join('') + '</tr>'; };
    return '<div class="fx-tw"><table><thead>' + tr(function (h) { return '<th>' + h + '</th>'; }) + tr(function (h, i) { return '<td>' + (fl[i] ? '<input data-cf="' + i + '" autocomplete="off" aria-label="' + h + '">' : '') + '</td>'; }) + '</thead><tbody>' + r.map(function (x) { return '<tr data-r="' + esc([0, 1, 2, 7].map(function (i) { return i + ':' + norm(x[i]); }).join('|')) + '">' + x.filter(function (v, i) { return use[i]; }).map(function (v) { return '<td>' + esc(v) + '</td>'; }).join('') + '</tr>'; }).join('') + '</tbody></table></div>' + (p.carsx ? '<p class="fx-cx2">' + T('Va aussi sur d\'autres marques : ', 'Also fits other makes: ') + esc(p.carsx) + '</p>' : '');
  }
  function tabAsk(p, form) {
    var L = asked[p.id] || [];
    return (L.length ? '<ul class="fx-qs">' + L.map(function (x) { return '<li><b>' + esc(x.q) + '</b><span>' + T('Envoyée sur WhatsApp le ', 'Sent on WhatsApp on ') + day(x.t) + '</span></li>'; }).join('') + '</ul>' : form ? '' : '<p class="fx-q0">' + T('Aucune question pour l\'instant', 'No questions yet') + '</p>') +
      (form ? '<form class="fx-qf" data-ask="' + p.id + '"><b>' + T('Poser une question', 'Ask a question') + '</b><textarea rows="4" maxlength="500" placeholder="' + T('Écrivez votre question ou votre remarque sur cette pièce', 'Write your question or comment about this part') + '"></textarea><div><button type="button" data-tab="ask">' + T('Annuler', 'Cancel') + '</button><button type="submit" class="r">' + T('Envoyer sur WhatsApp', 'Send on WhatsApp') + '</button></div></form>' : '<div class="fx-qb"><button type="button" class="fx-n" data-askf="' + p.id + '">' + T('Poser une question', 'Ask a question') + '</button></div>');
  }
  function pLink(p) { return window.SITE_URL + '/' + (FR ? 'boutique-auto.html' : 'shop-auto.html') + '?p=' + encodeURIComponent(p.id); }
  function fiche(p, one) {
    var ph = gal(p);
    var share = pname(p) + ' – ' + money(price(p)) + ' F CFA\n' + pLink(p), ask = T('Bonjour, cette pièce est-elle compatible avec ma BMW ', 'Hello, does this part fit my BMW ') + (carTxt() || '…') + ' ?\n' + pname(p) + (p.ref ? ' (' + p.ref + ')' : '') + '\n' + pLink(p);
    var bar = one ? '' : '<a class="fx-nt" target="_blank" rel="noopener" href="?p=' + encodeURIComponent(p.id) + '">' + T('Ouvrir dans un nouvel onglet', 'Open in new tab') + '</a><button type="button" class="fx-x" data-close aria-label="' + T('Fermer', 'Close') + '">✕</button>';
    return '<div class="fx-fi" data-fi="' + p.id + '">' + (bar ? '<div class="fx-bar">' + bar + '</div>' : '') + '<div class="fx-d"><div class="fx-dg">' +
      (ph.length ? '<div class="fx-big" data-lp="' + esc(ph[0]) + '" data-z><img src="' + esc(ph[0]) + '" alt="' + esc(pname(p)) + '"></div>' : noPic(1)) + '<span class="fx-moq">' + moq() + '</span>' +
      (ph.length ? '<div class="fx-th">' + ph.map(function (u, i) { return '<button type="button" data-g="' + esc(u) + '" class="' + (i ? '' : 'on') + '" aria-label="Photo ' + (i + 1) + '"><img src="' + esc(u) + '" alt=""><i>' + (i + 1) + '</i></button>'; }).join('') + '</div>' : '') + '</div>' +
      '<div class="fx-dt"><div class="fx-dh"><h3>' + esc(pname(p)) + '</h3><div>' + bar + '</div></div>' +
      '<div class="fx-tx">' + fxInfos(p, true) + (p.desc ? '<p class="g">' + esc(p.desc).replace(/\n/g, '<br>') + '</p>' : '') + '</div><p class="fx-dp">' + prix(p) + '</p>' +
      '<div class="fx-db"><div><div class="fx-sw">' + stockB(p) + wishBtn(p) + '</div><div class="fx-dq">' + (p.inStock === false ? orderB(p) : fxQty(p, cart[p.id] || 0)) + '</div></div><label>' + T('Remarque :', 'Remark:') + '<textarea data-rem="' + p.id + '" rows="2" maxlength="120" placeholder="' + T('Écrivez votre remarque', 'Please enter your remark') + '">' + esc(rem[p.id] || '') + '</textarea></label></div>' +
      '<div class="fx-dl"><button type="button" class="fx-l" data-nav="cart">' + T('Voir mon panier', 'See my cart') + '</button><a class="fx-l" target="_blank" rel="noopener" href="https://wa.me/' + S.wa.bmw + '?text=' + encodeURIComponent(ask) + '">' + T('Vérifier la compatibilité sur WhatsApp', 'Check fit on WhatsApp') + '</a><a class="fx-l" target="_blank" rel="noopener" href="https://wa.me/?text=' + encodeURIComponent(share) + '">' + T('Partager cette pièce', 'Share this part') + '</a></div></div></div>' +
      '<div class="fx-tabs" role="tablist"><button type="button" role="tab" data-tab="car" class="on">' + T('Modèle', 'Model') + '</button><button type="button" role="tab" data-tab="ask">' + T('Questions', 'Questions') + '</button></div><div class="fx-tp">' + tabCars(p) + '</div></div>';
  }
  function drawOne() {
    var p = byId(one), box = $('fxOne'); if (!p) { box.innerHTML = '<div class="fx-vide">' + VIDE + '<p>' + T('Cette pièce n\'est plus dans la boutique.', 'This part is no longer in the shop.') + '</p><a class="fx-n" href="' + location.pathname + '#bmw">' + T('Voir toutes les pièces', 'See all parts') + '</a></div>'; return; }
    if (box.dataset.ok) { updateCart(); return; } box.dataset.ok = 1; box.innerHTML = fiche(p, true); document.title = pname(p) + ' · Saloum Automobile'; drawMenus(); updateCart(); lastShip(p);
  }
  function openAuto(p, back) {
    /* Un pas d'historique par fiche ouverte : le Retour du téléphone la ferme. Arrivé par un lien direct (#p=…), pas de pas en plus. */
    var hs = history.state || {}, here = location.hash === '#p=' + encodeURIComponent(p.id);
    if (!back) { if (hs.p || (here && !hs.v)) history.replaceState({ v: view, p: p.id, first: hs.first || (here && !hs.p) }, '', '#p=' + encodeURIComponent(p.id)); else history.pushState({ v: view, p: p.id }, '', '#p=' + encodeURIComponent(p.id)); }
    sheet(fiche(p), 'fx-dr'); $('sheetIn').onclick = null; lastShip(p);
  }
  /* Dernière quantité livrée : lue dans le suivi de la dernière commande faite sur cet appareil. */
  function lastShip(p) {
    var a = ach[p.id]; if (!a || !a.no || a.s || !db) return;
    db.collection('track').doc(a.no).get().then(function (d) { if (d.exists && /^(livree|payee)$/.test(d.data().status)) { a.s = a.q; store.set('suns_achats', ach); var f = document.querySelector('.fx-fi[data-fi="' + p.id + '"] .fx-tx'); if (f) f.innerHTML = fxInfos(p, true); } }).catch(function () {});
  }
  /* « Mes commandes » : celles faites sur cet appareil, avec leur état ; « Ajouter au panier » reprend les mêmes pièces. */
  function openOrders() {
    var ET = { nouvelle: T('Reçue', 'Received'), confirmee: T('Confirmée', 'Confirmed'), prete: T('Prête', 'Ready'), livree: T('Livrée', 'Delivered'), payee: T('Payée', 'Paid'), annulee: T('Annulée', 'Cancelled') };
    sheet('<div class="shead"><h3>' + T('Mes commandes', 'My orders') + '</h3><button class="x" data-close aria-label="' + T('Fermer', 'Close') + '">✕</button></div>' + (cmds.length ? cmds.map(function (o, i) {
      return '<div class="fx-o"><div class="h"><span>' + T('Commande n° ', 'Order no. ') + '<a href="' + T('suivi.html', 'track.html') + '#' + esc(o.no) + '">' + esc(o.no) + '</a></span><small>' + day(o.t) + '</small></div><div class="b"><p>' + T('Pièces : ', 'SKU: ') + o.i.length + '<br>' + T('Quantité commandée : ', 'Order quantity: ') + o.i.reduce(function (a, x) { return a + x.n; }, 0) + '</p><p><b>' + T('Montant : ', 'Amount: ') + money(o.m) + ' F CFA</b></p><p data-et="' + esc(o.no) + '">…</p><button type="button" class="fx-n" data-re="' + i + '">' + T('Ajouter au panier', 'Add to cart') + '</button></div></div>';
    }).join('') : '<div class="fx-vide">' + VIDE + '<p>' + T('Pas encore de commande faite sur cet appareil.', 'No order made on this device yet.') + '</p><a class="fx-n" href="' + T('suivi.html', 'track.html') + '">' + T('Suivre une commande avec son numéro', 'Track an order by number') + '</a></div>'));
    $('sheetIn').onclick = function (e) { var b = e.target.closest('[data-re]'); if (!b) return; var k = 0; cmds[+b.dataset.re].i.forEach(function (x) { var p = byId(x.id); if (p && p.inStock !== false) { bump(x.id, x.n); k++; } }); render(); flash(k ? T('Ajouté au panier', 'Added to cart') : T('Ces pièces ne sont plus en stock', 'These parts are out of stock')); if (k) openCart(); };
    if (db) cmds.forEach(function (o) { db.collection('track').doc(o.no).get().then(function (d) { var c = document.querySelector('[data-et="' + o.no + '"]'); if (c) c.textContent = d.exists ? ET[d.data().status] || d.data().status : '–'; }).catch(function () {}); });
  }
  /* Une commande envoyée : gardée sur l'appareil pour « Dernière commande » et « Mes commandes ». */
  function keepOrders(done) {
    done.forEach(function (o) { cmds.unshift({ no: o.no, t: o.createdAt, m: o.total, i: o.items.map(function (x) { return { id: x.pid, n: x.qty }; }) }); o.items.forEach(function (x) { ach[x.pid] = { t: o.createdAt, q: x.qty, no: o.no }; delete rem[x.pid]; }); });
    cmds = cmds.slice(0, 50); store.set('suns_commandes', cmds); store.set('suns_achats', ach); store.set('suns_remarques', rem);
  }
  /* Remarques et numéros du client, écrits pièce par pièce : ajoutés à la remarque de la commande. */
  function remTxt(l) { return l.map(function (x) { var a = [mynum[x.p.id] ? T('votre n° ', 'your no. ') + mynum[x.p.id] : '', rem[x.p.id] || ''].filter(Boolean).join(', '); return a ? (x.p.ref || pname(x.p)) + ' : ' + a : ''; }).filter(Boolean).join(' | '); }

  if (AUTO) (function () {
    var side = $('fxSide'), fb = $('fxFiltre'), sug = $('fxSug');
    var top = function () { if (window.scrollY > 10) window.scrollTo(0, 0); };
    var shut = function () { side.classList.remove('open'); fb.setAttribute('aria-expanded', 'false'); };
    var go = function () { page = 1; setView('list', true); render(); };
    var setN = function (id, n) { bump(id, n - (cart[id] || 0)); };
    var paint = function (id) { [].forEach.call(document.querySelectorAll('[data-q="' + id + '"]'), function (i) { var n = cart[id] || 0; i.value = n; i.previousElementSibling.disabled = !n; }); updateCart(); };
    var zero = function () { $('q').value = ''; multi = []; $('fxTxt').value = ''; fam = ''; quick = ''; order = ''; cars = []; draft = []; };
    fb.onclick = function () { fb.setAttribute('aria-expanded', side.classList.toggle('open')); };
    $('fxMulti').onsubmit = function (e) { e.preventDefault(); multi = $('fxTxt').value.split(/[\n,;]+/).map(function (x) { return x.trim(); }).filter(Boolean).slice(0, 60); $('fxTxt').blur(); shut(); go(); top(); };
    $('fxReset').onclick = function () { $('fxTxt').value = ''; multi = []; page = 1; render(); };
    /* Propositions pendant qu'on écrit */
    $('q').oninput = function () {
      page = 1; order = ''; var v = this.value.trim(); if (v) setView('list', true); render();
      var l = v.length > 1 ? products.map(function (p) { return { p: p, s: score(p, v) }; }).filter(function (x) { return x.s > 0; }).sort(function (a, b) { return b.s - a.s; }).slice(0, 8) : [];
      sug.innerHTML = l.map(function (x) { return '<button type="button" data-sg="' + x.p.id + '">' + (x.p.ref ? hl(x.p.ref) + ' - ' : '') + esc(pname(x.p)) + '</button>'; }).join(''); sug.hidden = !l.length;
    };
    $('sf').onsubmit = function (e) { e.preventDefault(); $('q').blur(); sug.hidden = true; go(); top(); };
    sug.onclick = function (e) { var b = e.target.closest('[data-sg]'); if (!b) return; var p = byId(b.dataset.sg); $('q').value = p.ref || pname(p); sug.hidden = true; go(); top(); };
    side.addEventListener('change', function (e) {
      var d = e.target.dataset || {};
      if (d.br) { if (brand !== d.br) { brand = d.br; draft = []; } drawCars(0); return; }
      if (d.car) { var k = draft.indexOf(d.car); if (k < 0) draft.push(d.car); else draft.splice(k, 1); drawCars(0); return; }
      if (!d.k) return; if (d.k === 'q') quick = e.target.value; else fam = e.target.value; shut(); go(); top();
    });
    side.addEventListener('input', function (e) { if (e.target.id === 'fxCq') carFilter(e.target.value); });
    side.addEventListener('click', function (e) { var x = e.target.closest('[data-cx]'); if (x) { draft = draft.filter(function (c) { return c !== x.dataset.cx; }); drawCars(0); return; } if (e.target.id === 'fxCgo') { cars = draft.slice(); shut(); go(); top(); } });
    $('fxChips').onclick = function (e) {
      var b = e.target.closest('[data-chx]'); if (!b) return; var k = b.dataset.chx;
      if (k === 'car') { cars = []; draft = []; } else if (k === 'q') $('q').value = ''; else if (k === 'fam') fam = ''; else if (k === 'quick') quick = ''; else if (k === 'order') order = ''; else { multi.splice(+k.slice(1), 1); $('fxTxt').value = multi.join('\n'); }
      page = 1; render();
    };
    $('list').onclick = function (e) {
      var g = e.target.closest('[data-pg]'); if (g) { page = +g.dataset.pg; render(); top(); return; }
      if (e.target.closest('a,.fx-q,.fx-w,.fx-pg')) return;
      var c = e.target.closest('[data-open]'); if (c) openProduct(c.dataset.open);
    };
    document.addEventListener('click', function (e) {
      var t = e.target, n = t.closest('[data-nav]'), w = t.closest('[data-w]'), a = t.closest('button[data-a]'), f = t.closest('[data-fam]'), pr = t.closest('[data-pair]'), g = t.closest('[data-g]'), tb = t.closest('[data-tab]'), ar = t.closest('[data-ar]'), mi = t.closest('[data-mine]'), af = t.closest('[data-askf]'), z = t.closest('[data-z]');
      if (!t.closest('.fx-sb')) sug.hidden = true;
      if (n) {
        e.preventDefault(); var k = n.dataset.nav; if (k === 'cart') { openCart(); return; } if (k === 'orders') { openOrders(); return; }
        if (one) { location.href = location.pathname + (k === 'home' ? '' : '#bmw'); return; }
        zero(); if (k === 'stock' || k === 'wish') quick = k; if (k === 'new' || k === 'top') order = k; page = 1; setView(k === 'home' ? 'home' : 'list', true); render(); window.scrollTo(0, 0); return;
      }
      if (f) { e.preventDefault(); zero(); fam = f.dataset.fam; quick = f.dataset.st ? 'stock' : ''; var mn = f.parentNode; mn.classList.add('off'); setTimeout(function () { mn.classList.remove('off'); }, 400); go(); top(); return; }
      if (w) { e.stopPropagation(); var id = w.dataset.w; if (wish[id]) delete wish[id]; else wish[id] = 1; store.set('suns_souhaits', wish); [].forEach.call(document.querySelectorAll('[data-w="' + id + '"]'), function (b) { b.classList.toggle('on', !!wish[id]); b.querySelector('span').textContent = wish[id] ? T('Dans mes souhaits', 'In my wish list') : T('Ajouter aux souhaits', 'Add to wish list'); }); if (quick === 'wish' && !t.closest('.fx-fi')) render(); return; }
      if (a) { bump(a.dataset.id, a.dataset.a === '+' ? 1 : -1); paint(a.dataset.id); return; }
      if (pr) { e.preventDefault(); e.stopPropagation(); var p2 = byId(pr.dataset.pair); if (p2) openAuto(p2); return; }
      if (g) { var B = g.closest('.fx-dg').querySelector('.fx-big'); B.dataset.lp = g.dataset.g; B.querySelector('img').src = g.dataset.g; [].forEach.call(g.parentNode.children, function (x) { x.classList.toggle('on', x === g); }); return; }
      if (ar) { var L = ar.parentNode.querySelector('.fx-hl'); L.scrollBy({ left: +ar.dataset.ar * L.clientWidth * .8, behavior: 'smooth' }); return; }
      var fi = t.closest('.fx-fi'), cur = fi && byId(fi.dataset.fi);
      if (tb && cur) { [].forEach.call(fi.querySelectorAll('.fx-tabs [data-tab]'), function (x) { x.classList.toggle('on', x.dataset.tab === tb.dataset.tab); }); fi.querySelector('.fx-tp').innerHTML = tb.dataset.tab === 'car' ? tabCars(cur) : tabAsk(cur); return; }
      if (af && cur) { fi.querySelector('.fx-tp').innerHTML = tabAsk(cur, 1); fi.querySelector('.fx-qf textarea').focus(); return; }
      if (mi && cur) { var P = mi.parentNode; P.innerHTML = T('Votre numéro : ', 'Your number: ') + '<input maxlength="30" data-num="' + cur.id + '" value="' + esc(mynum[cur.id] || '') + '"><button type="button" class="ok">' + T('Garder', 'Save') + '</button>'; P.querySelector('input').focus(); return; }
      if (z) { var V = document.createElement('div'); V.className = 'fx-v'; V.innerHTML = '<img src="' + esc(z.dataset.lp) + '" alt=""><button type="button" aria-label="' + T('Fermer', 'Close') + '">✕</button>'; V.onclick = function () { V.remove(); }; document.body.appendChild(V); $('fxLp').hidden = true; }
    }, true);
    document.addEventListener('change', function (e) {
      var d = e.target.dataset || {};
      if (d.q) { setN(d.q, Math.max(0, parseInt(String(e.target.value).replace(/\D/g, ''), 10) || 0)); paint(d.q); }
      if (d.rem) { if (e.target.value.trim()) rem[d.rem] = e.target.value.trim(); else delete rem[d.rem]; store.set('suns_remarques', rem); }
      if (d.num) { if (e.target.value.trim()) mynum[d.num] = e.target.value.trim(); else delete mynum[d.num]; store.set('suns_numeros', mynum); var F = e.target.closest('.fx-tx'), p = byId(d.num); setTimeout(function () { F.innerHTML = fxInfos(p, true); }, 0); }
      if (e.target.id === 'fxPer') { per = +e.target.value; page = 1; store.set('suns_par', per); render(); top(); }
    });
    document.addEventListener('input', function (e) {
      if (!e.target.dataset || e.target.dataset.cf === undefined) return; var T0 = e.target.closest('table'), F = [].map.call(T0.querySelectorAll('[data-cf]'), function (i) { return [i.dataset.cf, norm(i.value).trim()]; }).filter(function (x) { return x[1]; });
      [].forEach.call(T0.tBodies[0].rows, function (r) { var v = {}; r.dataset.r.split('|').forEach(function (x) { v[x[0]] = x.slice(2); }); r.hidden = !F.every(function (f) { return v[f[0]].indexOf(f[1]) >= 0; }); });
    });
    document.addEventListener('focusin', function (e) { if (e.target.dataset && e.target.dataset.q) e.target.select(); });
    document.addEventListener('keydown', function (e) {
      if (e.key === 'Enter' && e.target.dataset && (e.target.dataset.q || e.target.dataset.num)) { e.preventDefault(); e.target.blur(); }
      if (e.key === 'Escape') { var V = document.querySelector('.fx-v'); if (V) V.remove(); else if (!$('sheet').hidden) close(); sug.hidden = true; }
    });
    document.addEventListener('submit', function (e) {
      var i = e.target.dataset && e.target.dataset.ask; if (!i) return; e.preventDefault(); var p = byId(i), q = e.target.querySelector('textarea').value.trim(); if (q.length < 3) { e.target.querySelector('textarea').focus(); return; }
      (asked[i] = asked[i] || []).unshift({ q: q, t: Date.now() }); store.set('suns_questions', asked);
      window.open('https://wa.me/' + S.wa.bmw + '?text=' + encodeURIComponent(q + '\n\n' + pname(p) + (p.ref ? ' (' + p.ref + ')' : '') + '\n' + pLink(p)), '_blank', 'noopener'); e.target.parentNode.innerHTML = tabAsk(p);
    });
    /* Loupe : la souris sur une photo montre le détail en grand, à côté. */
    var lp = $('fxLp'), len = $('fxLen');
    if (window.matchMedia && matchMedia('(hover:hover) and (pointer:fine)').matches) document.addEventListener('mousemove', function (e) {
      var b = e.target.closest && e.target.closest('[data-lp]'); if (!b || document.querySelector('.fx-v')) { lp.hidden = len.hidden = true; return; }
      var r = b.getBoundingClientRect(), w = r.width, s = b.dataset.z === undefined ? 320 : Math.min(468, window.innerHeight - 24), h = w / 2, x = Math.max(0, Math.min(w - h, e.clientX - r.left - h / 2)), y = Math.max(0, Math.min(w - h, e.clientY - r.top - h / 2));
      if (e.clientY - r.top > w) { lp.hidden = len.hidden = true; return; }
      len.style.cssText = 'left:' + (r.left + x) + 'px;top:' + (r.top + y) + 'px;width:' + h + 'px;height:' + h + 'px';
      lp.style.cssText = 'left:' + (r.right + 12) + 'px;top:' + Math.max(8, Math.min(r.top, window.innerHeight - s - 8)) + 'px;width:' + s + 'px;height:' + s + 'px;background-image:url("' + b.dataset.lp + '");background-size:' + 2 * s + 'px;background-position:-' + x / h * s + 'px -' + y / h * s + 'px'; lp.hidden = len.hidden = false;
    });
    window.addEventListener('scroll', function () { lp.hidden = len.hidden = true; }, true);
    /* Le Retour du téléphone ferme la fiche, puis revient à la page d'avant. */
    window.addEventListener('popstate', function () {
      var s = history.state || {}, m = location.hash.match(/^#p=(.+)$/), p = m && byId(decodeURIComponent(m[1])); var V = document.querySelector('.fx-v'); if (V) V.remove();
      if (p) { openAuto(p, true); return; } hide(); var v = s.v || (location.hash.length > 1 ? 'list' : 'home'); if (v !== view) { setView(v); page = 1; render(); }
    });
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
    var msg = (crop(p) ? T('Bonjour, je voudrais commander ce produit de votre récolte. Quand pouvez-vous me le livrer ?', 'Hello, I would like to order this product from your harvest. When can you deliver it?') : T('Bonjour, la pièce suivante est en rupture sur votre site. Pouvez-vous me prévenir quand elle revient, ou me la commander ?', 'Hello, this part is out of stock on your website. Can you tell me when it is back, or order it for me?')) + '\n' + pname(p) + (p.ref ? ' (' + p.ref + ')' : '') + (veh.model ? '\n' + T('Mon véhicule : BMW ', 'My car: BMW ') + veh.model + ' ' + (veh.year || '') : AUTO && cars.length ? '\n' + T('Mon véhicule : ', 'My car: ') + carTxt() : '') + (AUTO && rem[p.id] ? '\n' + T('Remarque : ', 'Remark: ') + rem[p.id] : '') + '\n' + (AUTO ? pLink(p) : window.SITE_URL + '/' + (FR ? 'boutique.html' : 'shop.html') + '#p=' + encodeURIComponent(p.id));
    return 'https://wa.me/' + (S.wa[p.cat] || S.wa.bmw) + '?text=' + encodeURIComponent(msg);
  }
  function card(p, c) {
    var n = cart[p.id] || 0, out = p.inStock === false, pr = price(p);
    return '<div class="pcard' + (out ? ' out' : '') + '" data-open="' + p.id + '">' +
      (pic(p) ? '<img src="' + pic(p) + '" alt="' + esc(pname(p)) + '" loading="lazy" decoding="async" width="300" height="300">' : '<div class="noimg">' + (catOf(p.cat).ico || '') + '</div>') +
      (pr !== p.price ? '<span class="promo">-' + Math.round(100 - pr * 100 / p.price) + ' %</span>' : '') +
      '<div class="pbody">' + badge(c) + '<h3>' + esc(pname(p)) + '</h3>' +
      (p.ref ? '<p class="ref">' + esc(p.ref) + '</p>' : '') +
      (marque(p) || etat(p) ? '<p class="ref">' + esc([marque(p), etat(p)].filter(Boolean).join(' · ')) + '</p>' : '') +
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
  if (!AUTO) $('list').onclick = function (e) {
    if (e.target.id === 'more') { shown += 48; render(); return; }
    if (e.target.closest('a')) return;
    var b = e.target.closest('button[data-a]');
    if (b) { bump(b.dataset.id, b.dataset.a === '+' ? 1 : -1); render(); return; }
    var c = e.target.closest('[data-open]'); if (c) openProduct(c.dataset.open);
  };

  // ---------- Panneau ----------
  /* Fenêtre ouverte : la page derrière reste en place quand on fait défiler. */
  var __lockY = 0, __locks = 0;
  function lockScroll() { if (__locks++) return; __lockY = window.scrollY; var b = document.body.style; b.position = 'fixed'; b.top = -__lockY + 'px'; b.left = '0'; b.right = '0'; b.width = '100%'; b.overflow = 'hidden'; }
  function unlockScroll() { if (!__locks || --__locks) return; var b = document.body.style; b.position = b.top = b.left = b.right = b.width = b.overflow = ''; window.scrollTo(0, __lockY); }
  function sheet(html, cls) { $('sheet').className = 'sheet' + (cls ? ' ' + cls : ''); $('sheetIn').innerHTML = html; if ($('sheet').hidden) lockScroll(); $('sheet').hidden = false; $('sheetIn').scrollTop = 0; }
  function hide() { if (!$('sheet').hidden) unlockScroll(); $('sheet').hidden = true; if ($('fxLp')) $('fxLp').hidden = $('fxLen').hidden = true; }
  function close() { hide(); if (AUTO) { var hs = history.state || {}; if (hs.p && !hs.first) history.back(); else if (/^#p=/.test(location.hash)) history.replaceState({ v: view }, '', view === 'home' ? location.pathname : '#bmw'); return; } if (/^#p=/.test(location.hash)) history.replaceState(null, '', '#' + cat); }
  $('sheet').onclick = function (e) { if (e.target.id === 'sheet' || e.target.closest('[data-close]')) close(); };
  document.addEventListener('keydown', function (e) { if (e.key === 'Escape' && !$('sheet').hidden) close(); });

  // ---------- Fiche produit ----------
  function openFromHash() { var m = location.hash.match(/^#p=(.+)$/); if (m) openProduct(decodeURIComponent(m[1])); }
  function openProduct(id) {
    var p = products.filter(function (x) { return x.id === id; })[0]; if (!p) return;
    if (AUTO) { openAuto(p); return; }
    cat = p.cat; history.replaceState(null, '', '#p=' + encodeURIComponent(id));
    var photos = (p.photos && p.photos.length ? p.photos : (pic(p) ? [pic(p)] : [])), pr = price(p), c = p.cat === 'bmw' ? compatible(p) : null;
    var link = window.SITE_URL + '/' + (FR ? 'boutique.html' : 'shop.html') + '#p=' + encodeURIComponent(id);
    var share = pname(p) + ' – ' + money(pr) + ' F / ' + unit(p.unit) + '\n' + link;
    var ask = T('Bonjour, cette pièce est-elle compatible avec ma BMW ', 'Hello, does this part fit my BMW ') + (veh.model ? veh.model + ' ' + (veh.year || '') : '…') + ' ?\n' + pname(p) + (p.ref ? ' (' + p.ref + ')' : '') + '\n' + link;
    sheet('<div class="shead"><h3>' + esc(pname(p)) + '</h3><button class="x" data-close aria-label="' + T('Fermer', 'Close') + '">✕</button></div>' +
      (photos.length ? '<img id="gMain" class="gmain" src="' + photos[0] + '" alt="' + esc(pname(p)) + '">' + (photos.length > 1 ? '<div class="thumbs">' + photos.map(function (ph, i) { return '<img src="' + ph + '" data-g="' + i + '" class="' + (i ? '' : 'on') + '" alt="' + T('Photo ', 'Photo ') + (i + 1) + '">'; }).join('') + '</div>' : '') : '') +
      badge(c) +
      '<p class="price big">' + (pr !== p.price ? '<s>' + money(p.price) + '</s> ' : '') + money(pr) + ' F <span>/ ' + unit(p.unit) + '</span></p>' +
      (weighed(p) ? '<p class="note small">⚖️ ' + T('Prix au kilo : le poids réel est pesé à la préparation. Nous vous appelons si le total change.', 'Price per kilo: the real weight is measured when packing. We call you if the total changes.') + '</p>' : '') +
      '<table class="tbl spec">' +
      (marque(p) || pour(p) ? '<tr><td>' + T('Marque', 'Make') + '</td><td>' + esc(marque(p) || pour(p)) + '</td></tr>' : '') +
      (p.ref ? '<tr><td>' + T('Référence', 'Reference') + '</td><td>' + esc(p.ref) + '</td></tr>' : '') +
      (p.cat === 'bmw' ? '<tr><td>' + T('Compatibilité', 'Fits') + '</td><td>' + (p.models && p.models.length ? esc(p.models.join(', ')) : (function () { var cs = window.BMW ? window.BMW.codesIn(p.name) : []; if (!cs.length) return T('Demandez-nous sur WhatsApp', 'Ask us on WhatsApp'); var ms = []; cs.forEach(function (c) { window.BMW.modelsOf(c).forEach(function (m) { if (ms.indexOf(m) < 0) ms.push(m); }); }); return esc(ms.join(', ') + ' (' + cs.join(', ') + ')'); })()) + (p.yearFrom || p.yearTo ? ' · ' + (p.yearFrom || '…') + '–' + (p.yearTo || '…') : '') + '</td></tr>' : '') +
      (engTxt(p) ? '<tr><td>' + T('Moteurs', 'Engines') + '</td><td>' + esc(engTxt(p)) + '</td></tr>' : '') +
      (etat(p) ? '<tr><td>' + T('État', 'Condition') + '</td><td>' + etat(p) + '</td></tr>' : '') +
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
      if (b) { bump(p.id, b.dataset.a === '+' ? 1 : -1); $('pq').innerHTML = qtyCtl(p, cart[p.id] || 0); render(); }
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
      if (AUTO) return '<div class="fx-c"><i>' + (i + 1) + '</i>' + (pic(x.p) ? '<img src="' + pic(x.p) + '" alt="" width="84" height="84">' : '<div class="fx-no">' + IC.car + '</div>') + '<div class="fx-ct"><b>' + esc(pname(x.p)) + '</b>' + (x.p.ref ? '<span>' + T('Référence : ', 'Reference: ') + '<b>' + esc(x.p.ref) + '</b></span>' : '') + (mynum[x.p.id] ? '<span>' + T('Votre numéro : ', 'Your number: ') + '<b>' + esc(mynum[x.p.id]) + '</b></span>' : '') + '<input class="fx-ri" data-rem="' + x.p.id + '" maxlength="120" placeholder="' + T('Remarque', 'Remark') + '" aria-label="' + T('Remarque', 'Remark') + '" value="' + esc(rem[x.p.id] || '') + '"></div><div class="fx-cm">' + esc(modelsTxt(x.p)) + '</div><div class="fx-cp">' + money(price(x.p)) + ' F</div>' +
        '<div class="fx-q"><div><button type="button" data-c="-" data-id="' + x.p.id + '" aria-label="−">−</button><input data-cq="' + x.p.id + '" inputmode="numeric" maxlength="5" value="' + x.n + '" aria-label="' + T('Quantité', 'Quantity') + '"><button type="button" data-c="+" data-id="' + x.p.id + '" aria-label="+">+</button></div></div><div class="fx-cs">' + money(s) + ' F</div><button type="button" class="fx-cx" data-c="x" data-id="' + x.p.id + '">' + T('Retirer', 'Remove') + '</button></div>';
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
    if (AUTO) [].forEach.call(document.querySelectorAll('[data-cq]'), function (i) { i.onchange = function () { var id = i.dataset.cq; bump(id, Math.max(0, parseInt(i.value.replace(/\D/g, ''), 10) || 0) - (cart[id] || 0)); render(); openCart(); }; });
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
    var nt = $('cNote').value.trim(), rt = AUTO ? remTxt(l) : ''; if (rt) nt = (nt ? nt + '\n' : '') + T('Remarques : ', 'Remarks: ') + rt;
    if (rt && nt.length > 500) return fail(T('Vos remarques sont trop longues : raccourcissez-les un peu.', 'Your remarks are too long: please shorten them.'), 'cNote');
    store.set('suns_me', { name: name, phone: phone, addr: addr });
    var pay = document.querySelector('input[name=pay]:checked').value, day = days[+$('cDay').value], slot = $('cSlot').value;
    var groups = {}; l.forEach(function (x) { (groups[x.p.cat] = groups[x.p.cat] || []).push(x); });
    var done = [], btn = document.querySelector('#cf button[type=submit]');
    btn.disabled = true; btn.innerHTML = '<span class="spin"></span> ' + T('Envoi en cours…', 'Sending…');
    var slow = setTimeout(function () { $('cErr').textContent = T('La connexion est lente, patientez…', 'Slow connection, please wait…'); }, 8000);
    var jobs = Object.keys(groups).map(function (k, i) {
      var items = groups[k].map(function (x) { return { pid: x.p.id, name: x.p.name, ref: x.p.ref || '', unit: x.p.unit || 'piece', qty: x.n, price: price(x.p) }; });
      var s = items.reduce(function (a, it) { return a + it.qty * it.price; }, 0), f = i === 0 ? (z.fee || 0) : 0;
      var o = { no: orderNo(), type: 'commande', cat: k, items: items, subtotal: s, fee: f, total: s + f, zone: z.name, address: pick ? '' : addr.slice(0, 200), note: nt.slice(0, 500), pay: pay, date: iso(day), slot: slot, accept: true, name: name.slice(0, 80), phone: phone.slice(0, 25), lang: L, status: 'nouvelle', createdAt: Date.now() };
      return saveOrder(o).then(function () { done.push(o); });
    });
    Promise.all(jobs).then(function () { clearTimeout(slow); if (AUTO) keepOrders(done); cart = {}; save(); render(); thanks(done); })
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
  if (AUTO) { if (location.hash.length > 1) view = 'list'; document.body.classList.toggle('fx-home', view === 'home' && !one); document.body.classList.toggle('fx-one', !!one); }
  render();
  boot();
})();
