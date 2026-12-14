// =============================================
// Global Utilities — Les Cinq Frères
// =============================================

// Annee du copyright toujours a jour (footer de toutes les pages)
document.addEventListener('DOMContentLoaded', function() {
  document.querySelectorAll('#copyright-year').forEach(function(el) {
    el.textContent = new Date().getFullYear();
  });
});

// Bouton flottant Visite Virtuelle 360° — page principale uniquement
document.addEventListener('DOMContentLoaded', function() {
const _p = window.location.pathname;
const _isHome = _p === '/' || _p === '/index.html' || _p.endsWith('/index.html');
if (!_isHome) return;
(function() {
  const css = `
    #fab360{position:fixed !important;bottom:90px !important;left:50% !important;transform:translateX(-50%) !important;z-index:9999 !important;text-decoration:none !important;display:block !important;visibility:visible !important;opacity:1 !important;animation:float360 3s ease-in-out infinite !important;}
    #fab360-inner{display:flex !important;align-items:center;gap:10px;background:linear-gradient(135deg,#0f2d4a,#1A99A3);color:#fff;padding:13px 22px;border-radius:50px;font-family:'Poppins',sans-serif;font-size:.88rem;font-weight:700;box-shadow:0 6px 24px rgba(43,190,200,.5);position:relative;transition:transform .2s;white-space:nowrap;}
    #fab360-inner::before{content:'';position:absolute;inset:-3px;border-radius:50px;background:linear-gradient(135deg,#2BBEC8,#fff,#1A99A3);z-index:-1;animation:borderSpin 3s linear infinite;opacity:.6}
    #fab360:hover #fab360-inner{transform:scale(1.06)}
    #fab360.fab360-hidden{opacity:0 !important;pointer-events:none !important;transform:translateX(-50%) translateY(20px) !important;animation:none !important;transition:opacity .25s ease,transform .25s ease;}
    @keyframes float360{0%,100%{transform:translateX(-50%) translateY(0)}50%{transform:translateX(-50%) translateY(-8px)}}
    @keyframes borderSpin{0%{transform:rotate(0deg)}100%{transform:rotate(360deg)}}
  `;
  const style = document.createElement('style');
  style.textContent = css;
  document.head.appendChild(style);

  const btn = document.createElement('a');
  btn.href = 'https://maps.app.goo.gl/TuoCRxmvoeTPbegA9';
  btn.target = '_blank';
  btn.rel = 'noopener';
  btn.id = 'fab360';
  btn.title = 'Visite Virtuelle 360°';
  btn.innerHTML = '<div id="fab360-inner"><span style="font-size:1.3rem">🔭</span><span>Visite <strong>360°</strong></span></div>';
  document.body.appendChild(btn);

  // Masque le bouton flottant quand la banniere promo (ou une autre zone
  // sensible) est a l'ecran, pour eviter qu'il ne chevauche son contenu.
  const avoidSelectors = ['#homePromoSection', '#homeNouveautesSection'];
  function updateFabVisibility() {
    const vh = window.innerHeight;
    const fabTop = vh - 170; // zone occupee par le bouton flottant (bottom:90px + marge)
    const overlaps = avoidSelectors.some(sel => {
      const el = document.querySelector(sel);
      if (!el) return false;
      const r = el.getBoundingClientRect();
      return r.bottom > fabTop && r.top < vh;
    });
    btn.classList.toggle('fab360-hidden', overlaps);
  }
  window.addEventListener('scroll', updateFabVisibility, { passive: true });
  window.addEventListener('resize', updateFabVisibility);
  setInterval(updateFabVisibility, 400);
  updateFabVisibility();
})();
});

// Toggle password visibility
function togglePass(inputId, btn) {
  const input = document.getElementById(inputId);
  if (input.type === 'password') {
    input.type = 'text';
    btn.textContent = '🙈';
  } else {
    input.type = 'password';
    btn.textContent = '👁️';
  }
}

// Password strength checker
function checkStrength(val) {
  const bars = [document.getElementById('s1'), document.getElementById('s2'),
                document.getElementById('s3'), document.getElementById('s4')];
  const label = document.getElementById('strengthLabel');
  if (!bars[0]) return;

  const colors = { 1: '#E53E3E', 2: '#DD6B20', 3: '#D69E2E', 4: '#38A169' };
  const labels = { 0: 'Entrez un mot de passe', 1: 'Très faible', 2: 'Faible', 3: 'Moyen', 4: 'Fort ✅' };

  let score = 0;
  if (val.length >= 8)  score++;
  if (/[A-Z]/.test(val)) score++;
  if (/[0-9]/.test(val)) score++;
  if (/[^A-Za-z0-9]/.test(val)) score++;

  bars.forEach((b, i) => {
    b.style.background = i < score ? colors[score] : 'var(--gray-200)';
  });
  label.textContent = labels[score] || labels[0];
  label.style.color = colors[score] || 'var(--gray-600)';
}

// Toast notification system
function showToast(type, title, message, duration = 4000) {
  const container = document.getElementById('toastContainer');
  if (!container) return;

  const icons = { success: '✅', error: '❌', info: 'ℹ️', warning: '⚠️' };
  const toast = document.createElement('div');
  toast.className = `toast ${type}`;
  toast.innerHTML = `
    <span class="t-icon">${icons[type] || 'ℹ️'}</span>
    <div class="t-text">
      <strong>${title}</strong>
      ${message ? `<span>${message}</span>` : ''}
    </div>
    <span class="t-close" onclick="this.closest('.toast').remove()">✕</span>
  `;
  container.appendChild(toast);
  setTimeout(() => { if (toast.parentNode) toast.remove(); }, duration);
}

// Smooth scroll for anchor links
document.addEventListener('DOMContentLoaded', () => {
  document.querySelectorAll('a[href^="#"]').forEach(a => {
    a.addEventListener('click', e => {
      const target = document.querySelector(a.getAttribute('href'));
      if (target) {
        e.preventDefault();
        target.scrollIntoView({ behavior: 'smooth', block: 'start' });
      }
    });
  });

  // Animate elements on scroll
  const observer = new IntersectionObserver(entries => {
    entries.forEach(entry => {
      if (entry.isIntersecting) {
        entry.target.style.opacity = '1';
        entry.target.style.transform = 'translateY(0)';
      }
    });
  }, { threshold: 0.1 });

  document.querySelectorAll('.product-card, .why-card, .feature-item, .stat-card').forEach(el => {
    el.style.opacity = '0';
    el.style.transform = 'translateY(20px)';
    el.style.transition = 'opacity .5s ease, transform .5s ease';
    observer.observe(el);
  });
});
