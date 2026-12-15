// =============================================
// Global Utilities — Les Cinq Frères
// =============================================

// Annee du copyright toujours a jour (footer de toutes les pages)
document.addEventListener('DOMContentLoaded', function() {
  document.querySelectorAll('#copyright-year').forEach(function(el) {
    el.textContent = new Date().getFullYear();
  });
});

// Bouton flottant unique (WhatsApp) + bouton retour en haut — toutes les pages
// qui n'ont pas encore leur propre .wa-fab (nouveau design, phase 4/5). Une fois
// toutes les pages migrées vers le nouveau design, ce bloc pourra être retiré.
document.addEventListener('DOMContentLoaded', function() {
  if (document.querySelector('.wa-fab')) return;
  const css = `
    #fabWa{position:fixed;bottom:24px;right:24px;width:52px;height:52px;border-radius:50%;background:#25D366;display:flex;align-items:center;justify-content:center;text-decoration:none;box-shadow:0 4px 14px rgba(0,0,0,.25);z-index:800;transition:transform .22s,box-shadow .22s;}
    #fabWa:hover{transform:translateY(-3px) scale(1.06);box-shadow:0 8px 22px rgba(0,0,0,.3);}
    #backToTop{position:fixed;bottom:88px;right:28px;width:44px;height:44px;background:var(--navy-dark,#1B4E7A);color:#fff;border:none;border-radius:50%;font-size:1.1rem;cursor:pointer;box-shadow:0 4px 14px rgba(27,78,122,.3);z-index:799;opacity:0;pointer-events:none;transition:opacity .3s,transform .3s;}
    #backToTop.visible{opacity:1;pointer-events:auto;}
    #backToTop:hover{transform:translateY(-3px);background:var(--teal-dark,#1A99A3);}
    @media(max-width:480px){ #fabWa{width:48px;height:48px;bottom:18px;right:18px;} #backToTop{width:40px;height:40px;bottom:78px;right:22px;} }
  `;
  const style = document.createElement('style');
  style.textContent = css;
  document.head.appendChild(style);

  const wa = document.createElement('a');
  wa.id = 'fabWa';
  wa.href = 'https://wa.me/21626068664';
  wa.target = '_blank';
  wa.rel = 'noopener';
  wa.title = 'WhatsApp';
  wa.innerHTML = '<svg width="24" height="24" viewBox="0 0 24 24" fill="#fff"><path d="M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51-.173-.008-.371-.01-.57-.01-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347m-5.421 7.403h-.004a9.87 9.87 0 01-5.031-1.378l-.361-.214-3.741.982.998-3.648-.235-.374a9.86 9.86 0 01-1.51-5.26c.001-5.45 4.436-9.884 9.888-9.884 2.64 0 5.122 1.03 6.988 2.898a9.825 9.825 0 012.893 6.994c-.003 5.45-4.437 9.884-9.885 9.884m8.413-18.297A11.815 11.815 0 0012.05 0C5.495 0 .16 5.335.157 11.892c0 2.096.547 4.142 1.588 5.945L.057 24l6.305-1.654a11.882 11.882 0 005.683 1.448h.005c6.554 0 11.89-5.335 11.893-11.893a11.821 11.821 0 00-3.48-8.413z"/></svg>';
  document.body.appendChild(wa);

  const top = document.createElement('button');
  top.id = 'backToTop';
  top.type = 'button';
  top.title = 'Retour en haut';
  top.textContent = '↑';
  top.addEventListener('click', function() {
    window.scrollTo({ top: 0, behavior: 'smooth' });
  });
  document.body.appendChild(top);

  window.addEventListener('scroll', function() {
    top.classList.toggle('visible', window.scrollY > 350);
  }, { passive: true });
});

function _svgIcon(inner, size = 18) {
  return `<svg width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${inner}</svg>`;
}
const EYE_SVG     = _svgIcon('<path d="M2.062 12.348a1 1 0 0 1 0-.696 10.75 10.75 0 0 1 19.876 0 1 1 0 0 1 0 .696 10.75 10.75 0 0 1-19.876 0"/><circle cx="12" cy="12" r="3"/>');
const EYE_OFF_SVG = _svgIcon('<path d="M10.733 5.076a10.744 10.744 0 0 1 11.205 6.575 1 1 0 0 1 0 .696 10.747 10.747 0 0 1-1.444 2.49"/><path d="M14.084 14.158a3 3 0 0 1-4.242-4.242"/><path d="M17.479 17.499a10.75 10.75 0 0 1-15.417-5.151 1 1 0 0 1 0-.696 10.75 10.75 0 0 1 4.446-5.143"/><path d="m2 2 20 20"/>');

// Toggle password visibility
function togglePass(inputId, btn) {
  const input = document.getElementById(inputId);
  if (input.type === 'password') {
    input.type = 'text';
    btn.innerHTML = EYE_OFF_SVG;
  } else {
    input.type = 'password';
    btn.innerHTML = EYE_SVG;
  }
}

// Password strength checker
function checkStrength(val) {
  const bars = [document.getElementById('s1'), document.getElementById('s2'),
                document.getElementById('s3'), document.getElementById('s4')];
  const label = document.getElementById('strengthLabel');
  if (!bars[0]) return;

  const colors = { 1: '#E53E3E', 2: '#DD6B20', 3: '#D69E2E', 4: '#38A169' };
  const labels = { 0: 'Entrez un mot de passe', 1: 'Très faible', 2: 'Faible', 3: 'Moyen', 4: 'Fort' };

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

  const icons = {
    success: _svgIcon('<path d="M21.801 10A10 10 0 1 1 17 3.335"/><path d="m9 11 3 3L22 4"/>'),
    error:   _svgIcon('<circle cx="12" cy="12" r="10"/><path d="m15 9-6 6M9 9l6 6"/>'),
    info:    _svgIcon('<circle cx="12" cy="12" r="10"/><path d="M12 16v-4M12 8h.01"/>'),
    warning: _svgIcon('<path d="m21.73 18-8-14a2 2 0 0 0-3.48 0l-8 14A2 2 0 0 0 4 21h16a2 2 0 0 0 1.73-3"/><path d="M12 9v4M12 17h.01"/>'),
  };
  const toast = document.createElement('div');
  toast.className = `toast ${type}`;
  toast.innerHTML = `
    <span class="t-icon">${icons[type] || icons.info}</span>
    <div class="t-text">
      <strong>${title}</strong>
      ${message ? `<span>${message}</span>` : ''}
    </div>
    <span class="t-close" onclick="this.closest('.toast').remove()">${_svgIcon('<path d="M18 6 6 18M6 6l12 12"/>', 14)}</span>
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
