/* ================================================================
   PRIX PRO & COLISAGE — Les Cinq Frères
   Logique partagée (sans dépendance à catalogue-data.js) pour calculer
   le prix selon la quantité (paliers dégressifs) et le colisage.
   Utilisé par catalogue.html (fenêtre produit), dashboard.html (onglet
   "Prix pro & colisage"), cart.js et panier.html.

   Firestore : collection `product_pricing`, un document par produit
   (id = code produit, ex. "PM001"). Lecture publique, écriture admin.
   {
     colisage: { unite, parColis, minimum, multipleObligatoire } | null,
     paliersActifs: boolean,
     mode: 'prix',
     paliers: [ {min}, {min,prix:nombre}, ... ]   // prix unique par palier, toutes variantes confondues
   }

   Formats hérités, encore lus pour l'affichage (plus jamais écrits depuis le
   tableau de bord) : mode "pourcentage" ({min,pct}) et prix par coloris
   ({min, prix:{Coloris:nombre}}).
   ================================================================ */

/* Trie les paliers par quantité croissante (copie, ne mute pas l'original). */
function sortedTiers(pricing) {
  if (!pricing || !Array.isArray(pricing.paliers)) return [];
  return [...pricing.paliers].sort((a, b) => (a.min || 0) - (b.min || 0));
}

/* Le palier applicable pour une quantité donnée (le dernier dont min <= qty), ou null. */
function getActiveTier(pricing, qty) {
  if (!pricing || !pricing.paliersActifs) return null;
  const tiers = sortedTiers(pricing);
  if (!tiers.length) return null;
  let active = null;
  tiers.forEach(t => { if (qty >= (t.min || 0)) active = t; });
  return active || tiers[0];
}

/* Isole le nom du coloris dans une étiquette de variante "Gold — 12cm — 7,500 DT" -> "Gold". */
function tierColorKey(variantLabel) {
  if (!variantLabel) return null;
  return String(variantLabel).split(' — ')[0].trim();
}

/* Prix fixe d'un palier : nombre direct (format actuel) ou objet par coloris (ancien format). */
function tierFixedPrice(tier, variantLabel) {
  if (tier.prix == null) return null;
  if (typeof tier.prix === 'object') {
    const colorKey = tierColorKey(variantLabel);
    return (colorKey && tier.prix[colorKey] != null) ? tier.prix[colorKey] : null;
  }
  return tier.prix;
}

/* Calcule le prix unitaire réellement appliqué pour une quantité + variante données.
   Retourne { unitPrice, pct, label, isDiscounted } — basePriceNum reste la référence
   si aucun palier ne s'applique (produit sans product_pricing, ou palier de base). */
function computeTierUnitPrice(basePriceNum, pricing, qty, variantLabel) {
  const none = { unitPrice: basePriceNum, pct: 0, label: '', isDiscounted: false };
  if (!pricing || !pricing.paliersActifs) return none;
  const tiers = sortedTiers(pricing);
  if (!tiers.length) return none;
  const active = getActiveTier(pricing, qty);
  if (!active) return none;
  const isBaseline = tiers[0] === active;

  if (pricing.mode === 'prix') {
    const fixedPrice = tierFixedPrice(active, variantLabel);
    if (fixedPrice == null) return none;
    const discounted = fixedPrice < basePriceNum;
    return {
      unitPrice: fixedPrice, pct: 0,
      label: (!isBaseline && discounted) ? `Prix pro — palier ${active.min}+` : '',
      isDiscounted: !isBaseline && discounted,
    };
  }

  // mode "pourcentage"
  const pct = active.pct || 0;
  const unitPrice = basePriceNum * (1 - pct / 100);
  return {
    unitPrice, pct,
    label: (!isBaseline && pct > 0) ? `Prix pro -${pct} %` : '',
    isDiscounted: !isBaseline && pct > 0,
  };
}

/* Construit la table complète des paliers pour l'affichage (fenêtre produit / aperçu dashboard).
   Chaque ligne : { min, max, label, pct, unitPrice, isActive } pour une quantité de référence qty. */
function buildTierTable(basePriceNum, pricing, qty, variantLabel) {
  if (!pricing || !pricing.paliersActifs) return [];
  const tiers = sortedTiers(pricing);
  if (!tiers.length) return [];
  const active = getActiveTier(pricing, qty || 1);
  return tiers.map((t, i) => {
    const next = tiers[i + 1];
    const max = next ? (next.min - 1) : null;
    let unitPrice = basePriceNum, pct = 0;
    if (pricing.mode === 'prix') {
      const fixed = tierFixedPrice(t, variantLabel);
      unitPrice = fixed != null ? fixed : basePriceNum;
    } else {
      pct = t.pct || 0;
      unitPrice = basePriceNum * (1 - pct / 100);
    }
    const label = max != null ? `${t.min} à ${max} pièces` : `${t.min} pièces et plus`;
    return { min: t.min, max, label, pct, unitPrice, isActive: t === active };
  });
}

/* ---------- Colisage ---------- */

/* Arrondit une quantité pour respecter le minimum et le multiple obligatoire du colisage. */
function clampQtyToColisage(qty, colisage) {
  let q = Math.max(1, parseInt(qty) || 1);
  if (!colisage) return q;
  if (colisage.minimum) q = Math.max(colisage.minimum, q);
  if (colisage.multipleObligatoire && colisage.parColis > 1) {
    q = Math.ceil(q / colisage.parColis) * colisage.parColis;
  }
  return q;
}

/* Le pas +/- à utiliser sur les boutons quantité. */
function colisageStep(colisage) {
  return (colisage && colisage.multipleObligatoire && colisage.parColis > 1) ? colisage.parColis : 1;
}

/* Texte affiché sous le prix, ex. "Vendu par lot de 4 pièces · minimum 4". */
function colisageLabel(colisage) {
  if (!colisage || !colisage.parColis || colisage.parColis <= 1) {
    return (colisage && colisage.minimum > 1) ? `Minimum de commande : ${colisage.minimum} ${colisage.unite || 'pièce'}${colisage.minimum > 1 ? 's' : ''}` : '';
  }
  const unite = colisage.unite || 'pièce';
  const parts = [`Vendu par lot de ${colisage.parColis} ${unite}${colisage.parColis > 1 ? 's' : ''}`];
  if (colisage.minimum > 1) parts.push(`minimum ${colisage.minimum}`);
  return parts.join(' · ');
}

/* ---------- Firestore ---------- */

/* Charge tous les réglages prix pro / colisage -> {productId: pricingDoc} */
function loadAllProductPricing(db) {
  if (typeof db === 'undefined' || !db) return Promise.resolve({});
  return db.collection('product_pricing').get().then(snap => {
    const map = {};
    snap.forEach(doc => { map[doc.id] = doc.data(); });
    return map;
  }).catch(() => ({}));
}

function saveProductPricing(db, productId, data) {
  const payload = Object.assign({}, data, { majPar: 'admin', majLe: Date.now() });
  if (typeof firebase !== 'undefined' && firebase.firestore && firebase.firestore.FieldValue) {
    payload.majLe = firebase.firestore.FieldValue.serverTimestamp();
  }
  return db.collection('product_pricing').doc(productId).set(payload);
}

function deleteProductPricing(db, productId) {
  return db.collection('product_pricing').doc(productId).delete();
}

if (typeof window !== 'undefined') {
  window.PricingTiers = {
    getActiveTier, tierColorKey, computeTierUnitPrice, buildTierTable,
    clampQtyToColisage, colisageStep, colisageLabel,
    loadAllProductPricing, saveProductPricing, deleteProductPricing,
  };
}
