/* Heure du site : toujours l'heure exacte de Dakar, même si l'appareil du client a une mauvaise heure ou un mauvais fuseau.
   L'écart avec l'heure du serveur est mesuré et gardé ; dates et heures sont comptées à l'heure de Dakar (GMT). */
(function () {
  if (typeof Reflect === 'undefined' || !window.Intl || window.SU_CLOCK) return;
  var RD = Date, P = RD.prototype, off = 0;
  try { off = +localStorage.getItem('su_skew') || 0; } catch (e) {}
  var LOCAL_ISO = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}(:\d{2}(\.\d+)?)?$/;
  function SD() {
    var a = [].slice.call(arguments);
    if (!new.target) return new SD().toString();
    if (!a.length) return Reflect.construct(RD, [RD.now() + off], new.target);
    if (a.length >= 2) return Reflect.construct(RD, [RD.UTC.apply(null, a)], new.target);
    if (typeof a[0] === 'string' && LOCAL_ISO.test(a[0])) return Reflect.construct(RD, [a[0] + 'Z'], new.target);
    return Reflect.construct(RD, a, new.target);
  }
  SD.prototype = P; SD.UTC = RD.UTC; SD.parse = function (x) { return typeof x === 'string' && LOCAL_ISO.test(x) ? RD.parse(x + 'Z') : RD.parse(x); };
  SD.now = function () { return RD.now() + off; };
  ['FullYear', 'Month', 'Date', 'Day', 'Hours', 'Minutes', 'Seconds', 'Milliseconds'].forEach(function (k) {
    P['get' + k] = P['getUTC' + k]; if (k !== 'Day') P['set' + k] = P['setUTC' + k];
  });
  P.getTimezoneOffset = function () { return 0; };
  var DZ = 'Africa/Dakar', withZ = function (o) { o = Object.assign({}, o || {}); if (!o.timeZone) o.timeZone = DZ; return o; };
  var tls = P.toLocaleString, tld = P.toLocaleDateString, tlt = P.toLocaleTimeString;
  P.toLocaleString = function (l, o) { return tls.call(this, l, withZ(o)); };
  P.toLocaleDateString = function (l, o) { return tld.call(this, l, withZ(o)); };
  P.toLocaleTimeString = function (l, o) { return tlt.call(this, l, withZ(o)); };
  var DTF = Intl.DateTimeFormat, NDTF = function (l, o) { return new DTF(l, withZ(o)); };
  NDTF.prototype = DTF.prototype; NDTF.supportedLocalesOf = DTF.supportedLocalesOf; Intl.DateTimeFormat = NDTF;
  window.Date = SD;
  window.SU_CLOCK = { real: RD, get: function () { return off; } };
  var t0 = RD.now();
  fetch('robots.txt?c=' + t0, { method: 'HEAD', cache: 'no-store' }).then(function (r) {
    var h = r.headers.get('date'), srv = h ? RD.parse(h) : 0; if (!srv) return;
    var skew = Math.round(srv + 500 - (t0 + (RD.now() - t0) / 2));
    off = Math.abs(skew) >= 60000 ? skew : 0;
    try { if (off) localStorage.setItem('su_skew', String(off)); else localStorage.removeItem('su_skew'); } catch (e) {}
  }).catch(function () {});
})();
/* Boutique SUNS : réglages de base.
   FIREBASE : à remplir avec la configuration du projet Firebase de la boutique (Console Firebase › Paramètres du projet › Vos applications › Web). */
window.SHOP_FIREBASE = {
  apiKey: "AIzaSyAiVwXpq3lVcwR36p1A0by5IwN2EDN10fE",
  authDomain: "suns-boutique.firebaseapp.com",
  projectId: "suns-boutique",
  storageBucket: "suns-boutique.firebasestorage.app",
  messagingSenderId: "1041500654801",
  appId: "1:1041500654801:web:331cb809ff4d645cd349f0"
};
/* Exemple :
window.SHOP_FIREBASE = {
  apiKey: "…", authDomain: "….firebaseapp.com", projectId: "…",
  storageBucket: "….appspot.com", messagingSenderId: "…", appId: "…"
};
*/
window.SHOP_OWNER = "sunsgroupesarl@gmail.com";
window.SHOP_DEFAULTS = {
  wa: { bmw: "221779483690", agro: "221775929199", agro2: "221777281699", legumes: "221775929199", cereales: "221775929199", tilapia: "221775929199", transport: "221779483690", repair: "221775374030", repair2: "221779483690" },
  wave: "+221 77 948 36 90",
  zones: [
    { name: "Retrait sur place", fee: 0 },
    { name: "Dakar", fee: 1000 },
    { name: "Banlieue (Pikine, Guédiawaye, Rufisque…)", fee: 1500 },
    { name: "Régions (prix confirmé par téléphone)", fee: 0 }
  ],
  notice: "",
  slots: ["Matin (9h – 13h)", "Après-midi (15h – 19h)"],
  cutoff: 12,        // heure limite pour être livré le jour même
  daysAhead: 4,      // jours proposés au client
  closedDays: [0],   // 0 = dimanche (jours sans livraison)
  minOrder: 0        // montant minimum (0 = pas de minimum)
};
window.SHOP_CATS = [
  { id: "bmw", fr: "Pièces auto", en: "Car parts", ico: "🚗" },
  { id: "agro", fr: "Fruits", en: "Fruit", ico: "🍊" },
  { id: "legumes", fr: "Légumes", en: "Vegetables", ico: "🥬" },
  { id: "cereales", fr: "Céréales", en: "Cereals", ico: "🌽" },
  { id: "tilapia", fr: "Poissons", en: "Fish", ico: "🐟" },
  { id: "transport", fr: "Transport et services", en: "Transport & services", ico: "🚚" }
];
/* Mêmes unités que le logiciel (SU_UNITS) : un plant de pépinière se vend par plant ou par ligne (un rang de plants). Une unité absente d'ici s'écrirait « pièce ». */
window.SHOP_UNITS = { piece: ["pièce", "piece"], plant: ["plant", "plant"], ligne: ["ligne", "row"], kg: ["kg", "kg"], tonne: ["tonne", "tonne"], sac: ["sac", "bag"], carton: ["carton", "box"], caisse: ["caisse", "crate"], lot: ["lot", "lot"], litre: ["litre", "litre"] };
window.BMW_MODELS = ["Série 1", "Série 2", "Série 3", "Série 4", "Série 5", "Série 6", "Série 7", "Série 8", "X1", "X2", "X3", "X4", "X5", "X6", "X7", "Z3", "Z4", "i3", "i4", "iX", "Mini"];
window.PART_COND = { origine: ["Neuf d'origine BMW", "New genuine BMW"], adaptable: ["Neuf adaptable", "New aftermarket"], occasion: ["Occasion contrôlée", "Used, inspected"] };
window.SITE_URL = "https://saloumuniversservices-groupe.com";
