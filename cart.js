/* ================================================================
   SYSTÈME PANIER GLOBAL — Les Cinq Frères
   Fonctionne sur toutes les pages du site.
   Panneau latéral (drawer) : maquette/panneau-panier.html (v11),
   classes .cdo/.cd/.cd__… définies dans styles.css.
   ================================================================ */

function _cartSvg(inner, size) {
  return `<svg class="lcf-icon" width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${inner}</svg>`;
}
const CART_ICON_SVG   = (size=18) => _cartSvg('<circle cx="8" cy="21" r="1"/><circle cx="19" cy="21" r="1"/><path d="M2.05 2.05h2l2.66 12.42a2 2 0 0 0 2 1.58h9.78a2 2 0 0 0 1.95-1.57l1.65-7.43H5.12"/>', size);
const TRUCK_ICON_SVG  = (size=18) => _cartSvg('<path d="M14 18V6a2 2 0 0 0-2-2H4a2 2 0 0 0-2 2v11a1 1 0 0 0 1 1h2"/><path d="M15 18H9"/><path d="M19 18h2a1 1 0 0 0 1-1v-3.65a1 1 0 0 0-.22-.624l-3.48-4.35A1 1 0 0 0 17.52 8H14"/><circle cx="17" cy="18" r="2"/><circle cx="7" cy="18" r="2"/>', size);
const CLOSE_ICON_SVG  = (size=18) => _cartSvg('<path d="M18 6 6 18M6 6l12 12"/>', size);
const DEL_ICON_SVG    = (size=16) => `<svg class="lcf-icon" style="transform:rotate(45deg)" width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 12h14M12 5v14"/></svg>`;
const ARROW_ICON_SVG  = (size=18) => _cartSvg('<path d="M5 12h14"/><path d="m12 5 7 7-7 7"/>', size);
const BACK_ICON_SVG   = (size=16) => `<svg class="lcf-icon" style="transform:rotate(180deg)" width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 12h14"/><path d="m12 5 7 7-7 7"/></svg>`;
const CASH_ICON_SVG   = (size=16) => _cartSvg('<rect width="20" height="12" x="2" y="6" rx="2"/><circle cx="12" cy="12" r="2"/><path d="M6 12h.01M18 12h.01"/>', size);
const SAVE_ICON_SVG   = (size=16) => _cartSvg('<path d="M19 5 5 19"/><circle cx="6.5" cy="6.5" r="2.5"/><circle cx="17.5" cy="17.5" r="2.5"/>', size);
const IMGPH_ICON_SVG  = (size=28) => _cartSvg('<rect width="18" height="18" x="3" y="3" rx="2" ry="2"/><circle cx="9" cy="9" r="2"/><path d="m21 15-3.086-3.086a2 2 0 0 0-2.828 0L6 21"/>', size);

/* Affiche la variante sans le prix (déjà affiché séparément sous forme de prix unitaire) :
   "Gold — 12 cm — 45 DT" -> "Gold — 12 cm". */
function _variantLabel(variant) {
  return String(variant || '').replace(/\s*[-–—]\s*[\d.,]+(?:\s*[-–—]\s*[\d.,]+)?\s*(DT|TND)\s*$/i, '');
}

/* Recalcule price/priceNum/tierLabel d'une ligne panier à partir de sa quantité,
   en utilisant les infos de prix pro mises en cache sur la ligne à l'ajout
   (basePriceNum + tiers). Ne fait rien pour les articles sans paliers. */
function _recomputeCartItemPrice(item) {
  if (!item || !item.tiers || typeof PricingTiers === 'undefined') return;
  const res = PricingTiers.computeTierUnitPrice(item.basePriceNum || item.priceNum, item.tiers, item.qty, item.variant);
  item.priceNum  = res.unitPrice;
  item.price     = (typeof formatDT === 'function') ? formatDT(res.unitPrice) : (res.unitPrice + ' DT');
  item.tierLabel = res.label || '';
}

const Cart = {

  /* ---------- Lecture / Écriture ---------- */
  get() {
    const items = JSON.parse(localStorage.getItem('5f_cart') || '[]');
    return items.map(item => {
      // Prix à confirmer → forcer priceNum à 0
      if (item.price && /confirmer|devis|appel|–|rouleau/i.test(item.price)) {
        item.priceNum = 0;
        return item;
      }
      // Migration: re-parse priceNum depuis format tunisien "14,000 DT" → 14
      if (item.price && /\d,\d{3}/.test(item.price)) {
        item.priceNum = parseFloat(item.price.replace(/[^\d,]/g,'').replace(',','.')) || item.priceNum;
      }
      return item;
    });
  },
  save(items) {
    localStorage.setItem('5f_cart', JSON.stringify(items));
    Cart.updateBadges();
    Cart.renderDrawerItems();
  },

  /* ---------- Actions ---------- */
  add(product) {
    // product = { productId, catId, name, variant, price, priceNum, qty, note, icon, img,
    //             basePriceNum, oldPriceNum, tiers, colisage, tierLabel }
    const items = Cart.get();
    // Si même produit + même variante → incrémenter
    const existing = items.find(i => i.productId === product.productId && i.variant === product.variant);
    if (existing) {
      existing.qty += (product.qty || 1);
      if (product.tiers)            existing.tiers        = product.tiers;
      if (product.colisage)         existing.colisage      = product.colisage;
      if (product.basePriceNum)     existing.basePriceNum  = product.basePriceNum;
      if (product.img)              existing.img           = product.img;
      if (product.oldPriceNum != null) existing.oldPriceNum = product.oldPriceNum;
      _recomputeCartItemPrice(existing);
    } else {
      const item = {
        cartId:        'C' + Date.now() + Math.random().toString(36).slice(2,5),
        productId:     product.productId,
        code:          product.code         || product.productId || '',
        catId:         product.catId,
        name:          product.name,
        variant:       product.variant      || '',
        price:         product.price        || 'Sur devis',
        priceNum:      product.priceNum     || 0,
        basePriceNum:  product.basePriceNum != null ? product.basePriceNum : (product.priceNum || 0),
        oldPriceNum:   product.oldPriceNum  || 0,
        tiers:         product.tiers        || null,
        colisage:      product.colisage     || null,
        tierLabel:     product.tierLabel    || '',
        qty:           product.qty          || 1,
        note:          product.note         || '',
        icon:          product.icon         || '',
        img:           product.img          || '',
        addedAt:       new Date().toLocaleDateString('fr-FR'),
      };
      _recomputeCartItemPrice(item);
      items.push(item);
    }
    Cart.save(items);
    Cart.showAddFeedback(product.name, product.variant);
  },

  remove(cartId) {
    const items = Cart.get().filter(i => i.cartId !== cartId);
    Cart.save(items);
  },

  updateQty(cartId, qty) {
    const items = Cart.get();
    const item = items.find(i => i.cartId === cartId);
    if (item) {
      item.qty = (typeof PricingTiers !== 'undefined')
        ? PricingTiers.clampQtyToColisage(qty, item.colisage)
        : Math.max(1, qty);
      _recomputeCartItemPrice(item);
    }
    Cart.save(items);
  },

  /* Pas +/- à utiliser sur les boutons quantité d'une ligne (colisage ou 1 par défaut). */
  qtyStep(item) {
    return (typeof PricingTiers !== 'undefined') ? PricingTiers.colisageStep(item.colisage) : 1;
  },

  /* Quantité minimale autorisée pour une ligne (colisage ou 1 par défaut). */
  qtyMin(item) {
    return (item.colisage && item.colisage.minimum) ? item.colisage.minimum : 1;
  },

  clear() {
    localStorage.removeItem('5f_cart');
    Cart.updateBadges();
    Cart.renderDrawerItems();
  },

  /* Vider le panier depuis le panneau, avec confirmation. */
  confirmClear() {
    if (!Cart.get().length) return;
    if (confirm('Vider le panier ? Tous les articles seront retirés.')) Cart.clear();
  },

  count() {
    return Cart.get().reduce((sum, i) => sum + i.qty, 0);
  },

  /* ---------- Badge counter sur tous les boutons panier ---------- */
  updateBadges() {
    const items = Cart.get();
    const n = items.reduce((sum, i) => sum + i.qty, 0);
    document.querySelectorAll('.cart-badge').forEach(el => {
      el.textContent = n;
      el.style.display = n > 0 ? 'flex' : 'none';
    });
    const lines = items.length;
    const label = lines === 0
      ? '0 article'
      : `${lines} article${lines > 1 ? 's' : ''} · ${n} pièce${n > 1 ? 's' : ''}`;
    document.querySelectorAll('.cart-count-text').forEach(el => {
      el.textContent = label;
    });
  },

  /* ---------- Feedback ajout ---------- */
  showAddFeedback(name, variant) {
    // Toast
    if (typeof showToast === 'function') {
      showToast('success', 'Ajouté au panier !', (variant ? _variantLabel(variant) + ' — ' : '') + name);
    }
    // Anime le bouton panier
    document.querySelectorAll('.cart-trigger-btn').forEach(btn => {
      btn.classList.add('cart-bump');
      setTimeout(() => btn.classList.remove('cart-bump'), 400);
    });
    // Ouvre le drawer automatiquement
    setTimeout(() => Cart.openDrawer(), 300);
  },

  /* ================================================================
     DRAWER (panneau latéral) — maquette/panneau-panier.html
     ================================================================ */
  injectDrawer() {
    if (document.getElementById('cartDrawer')) return;
    const div = document.createElement('div');
    div.innerHTML = `
      <div class="cdo" id="cartOverlay" onclick="Cart.closeDrawer()"></div>
      <aside class="cd" id="cartDrawer" role="dialog" aria-modal="true" aria-labelledby="cdTitle">
        <header class="cd__head">
          <span class="cd__hic">${CART_ICON_SVG(20)}</span>
          <div><h2 id="cdTitle">Mon panier</h2><span class="cart-count-text">0 article</span></div>
          <button class="cd__close" aria-label="Fermer" onclick="Cart.closeDrawer()">${CLOSE_ICON_SVG(20)}</button>
        </header>
        <div id="cdBody" style="flex:1;display:flex;flex-direction:column;min-height:0"></div>
      </aside>`;
    document.body.appendChild(div);
    document.addEventListener('keydown', e => {
      if (e.key === 'Escape') Cart.closeDrawer();
    });
    Cart.renderDrawerItems();
  },

  openDrawer() {
    document.getElementById('cartDrawer').classList.add('open');
    document.getElementById('cartOverlay').classList.add('open');
    Cart.renderDrawerItems();
  },

  closeDrawer() {
    document.getElementById('cartDrawer').classList.remove('open');
    document.getElementById('cartOverlay').classList.remove('open');
  },

  renderDrawerItems() {
    const items = Cart.get();
    const body  = document.getElementById('cdBody');
    if (!body) return;

    Cart.updateBadges();

    if (!items.length) {
      body.innerHTML = `
        <div class="cd__emptybox">
          <span class="cd__emptyic">${CART_ICON_SVG(34)}</span>
          <b>Votre panier est vide</b>
          <p>Parcourez le catalogue et ajoutez vos articles en un clic.</p>
          <a class="lcf-btn lcf-btn--primary" href="catalogue.html">Voir le catalogue</a>
        </div>`;
      return;
    }

    let totalSavings = 0;

    const linesHTML = items.map(item => {
      const step    = Cart.qtyStep(item);
      const minQty  = Cart.qtyMin(item);
      const hasPromo = item.oldPriceNum > 0 && item.oldPriceNum > item.priceNum;
      const refPrice = hasPromo ? item.oldPriceNum : (item.tierLabel ? item.basePriceNum : 0);
      if (refPrice > item.priceNum) totalSavings += (refPrice - item.priceNum) * item.qty;

      let unitHTML;
      if (hasPromo) {
        const pct = Math.round((1 - item.priceNum / item.oldPriceNum) * 100);
        unitHTML = `<s>${formatDT(item.oldPriceNum)}</s>${formatDT(item.priceNum)} / pièce <span class="cd__tag cd__tag--promo">Promo -${pct} %</span>`;
      } else if (item.tierLabel) {
        unitHTML = `${formatDT(item.priceNum)} / pièce <span class="cd__tag cd__tag--pro">${item.tierLabel}</span>`;
      } else {
        unitHTML = item.priceNum > 0 ? `${formatDT(item.priceNum)} / pièce` : (item.price || 'Sur devis');
      }

      const lineTotalNum = item.priceNum * item.qty;
      const totalHTML = item.priceNum > 0
        ? `${formatNum(lineTotalNum)} <small>DT</small>`
        : (item.price || 'Sur devis');

      const imgHTML = item.img
        ? `<img src="${item.img}" alt="">`
        : `<span style="color:var(--gray-300,#cbd5e0);display:flex">${IMGPH_ICON_SVG(28)}</span>`;

      return `<div class="cd__line" id="drawer-item-${item.cartId}">
  <div class="cd__img">${imgHTML}</div>
  <div class="cd__info">
    <div class="cd__top"><b class="cd__name">${item.name}</b>${item.code ? `<span class="cd__code">${item.code}</span>` : ''}</div>
    ${item.variant ? `<span class="cd__var">${_variantLabel(item.variant)}</span>` : ''}
    <span class="cd__unit">${unitHTML}</span>
    <div class="cd__row">
      <div class="cd__qty">
        <button aria-label="Moins" ${item.qty <= minQty ? 'disabled' : ''} onclick="Cart.updateQty('${item.cartId}', ${item.qty - step})">−</button>
        <input value="${item.qty}" aria-label="Quantité" inputmode="numeric" onchange="Cart.updateQty('${item.cartId}', parseInt(this.value)||${minQty})">
        <button aria-label="Plus" onclick="Cart.updateQty('${item.cartId}', ${item.qty + step})">+</button>
      </div>
      <b class="cd__total">${totalHTML}</b>
    </div>
  </div>
  <button class="cd__del" aria-label="Retirer ${item.name}" onclick="Cart.remove('${item.cartId}')">${DEL_ICON_SVG(16)}</button>
</div>`;
    }).join('');

    const GROS_CATS = ['mousse-matelas', 'mousse-tabka', 'ressort'];
    const grosArticle  = items.some(i => GROS_CATS.includes(i.catId));
    const LIVRAISON    = grosArticle ? 0 : parseFloat(localStorage.getItem('5f_livraison_fee') || '9');
    const subTotal     = items.reduce((s, i) => s + (i.priceNum * i.qty), 0);
    const total        = (!grosArticle && subTotal > 0) ? subTotal + LIVRAISON : 0;
    const livraisonStr = grosArticle ? 'Sur devis' : formatDT(LIVRAISON);

    const saveBannerHTML = totalSavings > 0
      ? `<div class="cd__save">${SAVE_ICON_SVG(16)}<span>Vous économisez <b>${formatDT(totalSavings)}</b> grâce aux prix pro et aux promos</span></div>`
      : '';

    body.innerHTML = `
      ${saveBannerHTML}
      <div class="cd__list">${linesHTML}</div>
      <footer class="cd__foot">
        <div class="cd__sum">
          <div><span>Sous-total</span><b>${subTotal > 0 ? formatDT(subTotal) : 'Sur devis'}</b></div>
          <div><span>${TRUCK_ICON_SVG(16)} Livraison</span><b class="cd__ship">${livraisonStr}</b></div>
          <div class="cd__grand"><span>Total TTC</span><b>${(!grosArticle && total > 0) ? `${formatNum(total)} <small>DT</small>` : 'Sur devis'}</b></div>
        </div>
        <a class="lcf-btn lcf-btn--primary cd__go" href="panier.html">Commander ${ARROW_ICON_SVG(18)}</a>
        <div class="cd__links">
          <button class="cd__cont" onclick="Cart.closeDrawer()">${BACK_ICON_SVG(16)} Continuer mes achats</button>
          <button class="cd__empty" onclick="Cart.confirmClear()">Vider le panier</button>
        </div>
        <p class="cd__pay">${CASH_ICON_SVG(16)} Paiement en espèces à la livraison</p>
      </footer>`;
  },

  /* ================================================================
     BOUTON FLOTTANT (injecté dans la navbar)
     ================================================================ */
  injectCartBtn() {
    // Cat-nav (catalogue.html) : design "cnav" dédié, inséré après la recherche, avant "Mes commandes"
    const cnavTarget = document.querySelector('.cat-nav-right');
    if (cnavTarget && !cnavTarget.querySelector('.cart-trigger-btn')) {
      const a = document.createElement('a');
      a.href = '#';
      a.className = 'cart-trigger-btn cnav__btn cnav__btn--icon';
      a.setAttribute('title', 'Mon panier');
      a.setAttribute('aria-label', 'Mon panier');
      a.onclick = (e) => { e.preventDefault(); Cart.openDrawer(); };
      a.innerHTML = `${CART_ICON_SVG(20)}<b class="cart-badge cnav__badge" style="display:none">0</b>`;
      const search = cnavTarget.querySelector('.cnav__search, .desktop-search-wrap');
      if (search && search.nextSibling) search.parentNode.insertBefore(a, search.nextSibling);
      else cnavTarget.prepend(a);
    }

    // Autres pages (accueil, panier, dashboard…) : bouton flottant générique
    const targets = [
      document.querySelector('.nav-cta'),
      document.querySelector('.topbar-right'),
    ];
    targets.forEach(target => {
      if (!target || target.querySelector('.cart-trigger-btn')) return;
      const btn = document.createElement('button');
      btn.className = 'cart-trigger-btn';
      btn.onclick = () => Cart.openDrawer();
      btn.setAttribute('title', 'Mon panier');
      btn.style.cssText = 'position:relative;width:40px;height:40px;background:linear-gradient(135deg,var(--teal),var(--navy-light));border:none;border-radius:10px;cursor:pointer;display:flex;align-items:center;justify-content:center;flex-shrink:0;transition:.3s;color:#fff';
      btn.innerHTML = `${CART_ICON_SVG(18)}<span class="cart-badge" style="display:none;position:absolute;top:-6px;right:-6px;background:#E53E3E;color:#fff;font-size:.62rem;font-weight:800;width:18px;height:18px;border-radius:50%;align-items:center;justify-content:center;border:2px solid #fff;font-family:'Poppins',sans-serif">0</span>`;
      target.prepend(btn);
    });
    Cart.updateBadges();
  },

  /* ---------- Init ---------- */
  init() {
    Cart.injectDrawer();
    Cart.injectCartBtn();
    Cart.updateBadges();
  }
};

/* ---- Style bump animation ---- */
const cartStyle = document.createElement('style');
cartStyle.textContent = `
  @keyframes cartBump { 0%,100%{transform:scale(1)} 50%{transform:scale(1.25)} }
  .cart-bump { animation: cartBump .4s ease !important; }
  .cart-trigger-btn:hover { transform:scale(1.05); box-shadow:0 4px 16px rgba(43,190,200,.4); }
`;
document.head.appendChild(cartStyle);

/* ---- Auto-init au chargement ---- */
document.addEventListener('DOMContentLoaded', () => Cart.init());
