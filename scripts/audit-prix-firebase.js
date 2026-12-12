/* ================================================================
   AUDIT DES PRIX — Firebase (admin_products, price_overrides, home_showcase)
   ================================================================
   Ne modifie RIEN. Lecture seule : affiche la liste des prix qui ne
   respectent pas le format du site ("12,500 DT", virgule + 3 décimales).

   COMMENT L'UTILISER :
   1. Ouvre dashboard.html dans le navigateur, connecte-toi en admin.
   2. Ouvre les outils développeur (F12) → onglet "Console".
   3. Colle tout ce fichier dans la console et appuie sur Entrée.
   4. Lis le ou les tableaux qui s'affichent : chaque ligne montre
      l'article, le champ en cause et sa valeur actuelle.
   5. Corrige chaque article trouvé via le bouton "Modifier" du
      dashboard (section "Gestion des Articles" ou "Gestion des Prix").
      Ce script n'écrit jamais dans Firestore.
   ================================================================ */
(async function auditPrix() {
  // Formats acceptés : "12,500 DT", "12,500 DT/m", "12,500 DT / pièce",
  // "À partir de 12,500 DT", "Sur devis", "En arrivage", ou une fourchette
  // "190 – 195 DT" (approximatif, volontairement sans décimales).
  const OK_RE = /^(À partir de\s)?\d[\d\s]*,\d{3}\s?DT(\s?\/\s?\S.*)?$/i;
  const RANGE_RE = /^\d+\s?[–-]\s?\d+\s?DT$/i;
  const FREE_RE = /^(Sur devis|En arrivage|Grille de prix)$/i;

  function isOk(str) {
    if (str == null || str === '') return true;
    const s = String(str).trim();
    return OK_RE.test(s) || RANGE_RE.test(s) || FREE_RE.test(s);
  }

  function flagIssues(str) {
    const s = String(str);
    const issues = [];
    if (/TND/i.test(s)) issues.push('utilise "TND" au lieu de "DT"');
    if (/\d\.\d/.test(s)) issues.push('utilise un point au lieu de la virgule');
    if (/^\s*\d+(,\d+)?\s*DT/i.test(s) && !OK_RE.test(s) && !RANGE_RE.test(s)) issues.push('décimales manquantes ou mal formées (attendu: X,XXX DT)');
    if (!issues.length) issues.push('format inattendu');
    return issues.join(' ; ');
  }

  const rows = [];

  // 1. admin_products
  const adminProducts = await db.collection('admin_products').get();
  adminProducts.forEach(doc => {
    const d = doc.data();
    if (!isOk(d.price)) {
      rows.push({ collection:'admin_products', id:doc.id, nom:d.name||'(sans nom)', champ:'price', valeur:d.price, probleme:flagIssues(d.price) });
    }
    (d.variants||[]).forEach((v,i) => {
      if (!isOk(v)) {
        rows.push({ collection:'admin_products', id:doc.id, nom:d.name||'(sans nom)', champ:'variants['+i+']', valeur:v, probleme:flagIssues(v) });
      }
    });
  });

  // 2. price_overrides (prix numérique — on vérifie juste que c'est bien un number)
  const overrides = await db.collection('price_overrides').get();
  overrides.forEach(doc => {
    const d = doc.data();
    if (typeof d.prix !== 'number' || isNaN(d.prix)) {
      rows.push({ collection:'price_overrides', id:doc.id, nom:d.group||d.label||'(?)', champ:'prix', valeur:d.prix, probleme:'devrait être un nombre' });
    }
  });

  // 3. home_showcase (bannière promo accueil)
  const showcase = await db.collection('home_showcase').get();
  showcase.forEach(doc => {
    const d = doc.data();
    if (d.price != null && !isOk(d.price)) {
      rows.push({ collection:'home_showcase', id:doc.id, nom:d.name||'(sans nom)', champ:'price', valeur:d.price, probleme:flagIssues(d.price) });
    }
  });

  if (!rows.length) {
    console.log('%c✅ Aucun prix mal formaté trouvé dans admin_products / price_overrides / home_showcase.', 'color:green;font-weight:bold');
  } else {
    console.log(`%c⚠ ${rows.length} prix à corriger :`, 'color:#b45309;font-weight:bold');
    console.table(rows);
  }
  return rows;
})();
