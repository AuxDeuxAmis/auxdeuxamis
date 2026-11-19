// =====================================================
// Script principal du site - Brasserie Aux Deux Amis
// - Burger + panneau mobile (avec scroll-lock iOS)
// - Sous-menu "À propos" animé (height)
// - Header show/hide au scroll
// - Bouton d'appel sticky
// =====================================================

document.addEventListener('DOMContentLoaded', function() {
  const trigger  = document.querySelector('.mobile-menu-trigger');
  const panel    = document.querySelector('.mobile-panel');
  const header   = document.querySelector('.site-header');
  const yearSpan = document.getElementById('current-year');

  // Année dynamique dans le footer
  if (yearSpan) yearSpan.textContent = new Date().getFullYear();

  // ===== Scroll-lock helpers (iOS/Safari safe) =====
  const lockScroll = () => {
    const y = window.scrollY || document.documentElement.scrollTop;
    document.body.dataset.scrollY = String(y);

    // Empêche les scroll-behavior smooth de faire remonter la page
    const prevBehavior = document.documentElement.style.scrollBehavior;
    document.documentElement.style.scrollBehavior = 'auto';

    // Fige le body à la position actuelle
    document.body.classList.add('no-scroll');
    document.body.style.position = 'fixed';
    document.body.style.top = `-${y}px`;
    document.body.style.left = '0';
    document.body.style.right = '0';
    document.body.style.width = '100%';

    document.body.dataset.prevScrollBehavior = prevBehavior || '';
  };

  const unlockScroll = () => {
    const y = parseInt(document.body.dataset.scrollY || '0', 10) || 0;

    document.body.classList.remove('no-scroll');
    document.body.style.position = '';
    document.body.style.top = '';
    document.body.style.left = '';
    document.body.style.right = '';
    document.body.style.width = '';

    // Restaure la position exacte
    window.scrollTo(0, y);

    const prev = document.body.dataset.prevScrollBehavior || '';
    document.documentElement.style.scrollBehavior = prev;
    delete document.body.dataset.prevScrollBehavior;
    delete document.body.dataset.scrollY;
  };

// ===== Burger toggle + scroll-lock =====
if (trigger && panel) {
  // Un seul handler réutilisable → permet de removeEventListener proprement
  const stopScrollChaining = (e) => e.stopPropagation();

  trigger.addEventListener('click', function() {
    const opening = !panel.classList.contains('is-active');
    this.classList.toggle('is-active');
    panel.classList.toggle('is-active');

    if (opening) {
      lockScroll();

      // ✅ Le scroll reste bien DANS le panneau
      panel.addEventListener('wheel', stopScrollChaining, { passive: true });
      panel.addEventListener('touchmove', stopScrollChaining, { passive: true });

      // ✅ Focus clavier (et iOS) sur le panneau pour capturer le scroll
      if (!panel.hasAttribute('tabindex')) panel.setAttribute('tabindex', '-1');
      panel.focus({ preventScroll: true });
    } else {
      // On nettoie pour éviter l’empilement des listeners à chaque ouverture
      panel.removeEventListener('wheel', stopScrollChaining);
      panel.removeEventListener('touchmove', stopScrollChaining);

      unlockScroll();
    }
  });
}


  // ===== Header show/hide au scroll =====
  let lastScroll = 0;
  window.addEventListener('scroll', function() {
    const currentScroll = window.pageYOffset;

    if (currentScroll <= 0) {
      header.classList.remove('is-scrolled', 'is-hidden');
    }

    if (currentScroll > lastScroll && currentScroll > 100) {
      // Scroll down
      header.classList.add('is-hidden', 'is-scrolled');
    }

    if (currentScroll < lastScroll) {
      // Scroll up
      header.classList.remove('is-hidden');
      header.classList.add('is-scrolled');
    }

    lastScroll = currentScroll;
  });

  // ===== Bouton d’appel sticky =====
  const callButton = document.querySelector('.sticky-call-button');
  if (callButton) {
    setTimeout(() => callButton.classList.add('visible'), 1500);
    setInterval(() => {
      callButton.classList.add('ringing');
      setTimeout(() => callButton.classList.remove('ringing'), 1000);
    }, 5000);
  }

  // ===== Sous-menu "À propos" (accordion height) =====
  const aproposTrigger = document.querySelector('#apropos-trigger');
  const aproposPanel   = document.querySelector('#apropos-submenu');

  if (aproposTrigger && aproposPanel) {
    const setHeight = (el, open) => {
      if (open) {
        el.hidden = false;
        const h = el.scrollHeight;
        el.style.height = '0px';
        requestAnimationFrame(() => { el.style.height = h + 'px'; });
        el.addEventListener('transitionend', () => { el.style.height = ''; }, { once: true });
      } else {
        const h = el.scrollHeight;
        el.style.height = h + 'px';
        requestAnimationFrame(() => { el.style.height = '0px'; });
        el.addEventListener('transitionend', () => { el.hidden = true; el.style.height = ''; }, { once: true });
      }
    };

    aproposTrigger.addEventListener('click', () => {
      const isOpen = aproposTrigger.getAttribute('aria-expanded') === 'true';
      aproposTrigger.setAttribute('aria-expanded', String(!isOpen));
      setHeight(aproposPanel, !isOpen);
    });

    aproposTrigger.addEventListener('keydown', (e) => {
      if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        aproposTrigger.click();
      }
    });
  }
});

// =====================================================
// POPUP - Nouvelles cartes midi & soir (ADA) - Automne 2026
// - Réutilise les classes .ada-closure-* et .ada-newmenu-* (styles.css)
// - Affichage du 06/10/2026 au 31/10/2026 inclus
// - Non affichée sur les pages de EXCLUDED_PATHS
// - Fermeture (croix, Échap, clic hors popup) ou clic CTA
//   => plus de réaffichage jusqu'au 01/11/2026 (localStorage)
// =====================================================

document.addEventListener('DOMContentLoaded', function() {
  // Nouvelle clé : les visiteurs qui avaient fermé la popup "midi"
  // verront quand même celle-ci une fois
  const STORAGE_KEY = 'ada_newmenus_2026_automne_midi_soir_dismissed_until';
  const SHOW_DELAY_MS = 1200;

  // Fenêtre d'affichage (heure locale du navigateur)
  // du 06/10/2026 00:00 au 31/10/2026 23:59:59 (inclus)
  const START = new Date(2026, 9, 6, 0, 0, 0);
  const END   = new Date(2026, 9, 31, 23, 59, 59);

  // Après fermeture, plus de réaffichage jusqu'au 01/11/2026 00:00
  const DISMISS_UNTIL = new Date(2026, 10, 1, 0, 0, 0);

  // Pages où la popup ne s'affiche pas (le visiteur est déjà sur une carte)
  const EXCLUDED_PATHS = ['/restaurant-lattes', '/bar-lattes/tapas'];

  function now(){ return new Date(); }
  function isInWindow(d){ return d >= START && d <= END; }

  function isExcludedPage(){
    const path = window.location.pathname.replace(/\/+$/, '') || '/';
    return EXCLUDED_PATHS.indexOf(path) !== -1;
  }

  function getDismissedUntil(){
    try{
      const raw = localStorage.getItem(STORAGE_KEY);
      if(!raw) return null;
      const ts = Number(raw);
      if(!Number.isFinite(ts)) return null;
      return new Date(ts);
    } catch(e){
      return null;
    }
  }

  function setDismissedUntil(dateObj){
    try{
      localStorage.setItem(STORAGE_KEY, String(dateObj.getTime()));
    } catch(e){
      // ignore (mode privé / storage bloqué)
    }
  }

  function lockScroll(){
    const y = window.scrollY || document.documentElement.scrollTop;
    document.body.dataset.adaNewmenuScrollY = String(y);
    document.body.style.position = 'fixed';
    document.body.style.top = `-${y}px`;
    document.body.style.left = '0';
    document.body.style.right = '0';
    document.body.style.width = '100%';
  }

  function unlockScroll(){
    const y = parseInt(document.body.dataset.adaNewmenuScrollY || '0', 10) || 0;
    document.body.style.position = '';
    document.body.style.top = '';
    document.body.style.left = '';
    document.body.style.right = '';
    document.body.style.width = '';
    delete document.body.dataset.adaNewmenuScrollY;
    window.scrollTo(0, y);
  }

   function buildPopup(){
    const overlay = document.createElement('div');
    overlay.className = 'ada-closure-overlay ada-newmenu-overlay';
    overlay.setAttribute('role', 'dialog');
    overlay.setAttribute('aria-modal', 'true');
    overlay.setAttribute('aria-labelledby', 'ada-newmenu-title');

  overlay.innerHTML = `
      <div class="ada-closure-modal ada-newmenu-modal" role="document">
        <div class="ada-closure-header ada-newmenu-header">
          <button class="ada-closure-close" type="button" aria-label="Fermer"></button>
          <div class="ada-closure-badge">
            <svg class="ada-newmenu-leaf" viewBox="0 0 24 24" aria-hidden="true" focusable="false">
              <path d="M5 21c0-9 5-15 16-17-1 11-7 16-16 17zm0 0c3-4 6-7 10-10" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>
            </svg>
            Nouveau
          </div>
          <div class="ada-closure-title" id="ada-newmenu-title">Les cartes d'automne sont arrivées !</div>
        </div>

        <div class="ada-newmenu-choices">
          <a class="ada-newmenu-choice ada-newmenu-choice--midi" href="/restaurant-lattes#carte" data-ada-newmenu-cta>
            <span class="ada-newmenu-choice-when">Le midi</span>
            <span class="ada-newmenu-choice-what">Cette saison, la star de la carte du midi, c'est le Champignon ! Par le Chef Olivier.</span>
            <span class="ada-newmenu-choice-cta">Voir la carte</span>
          </a>
          <a class="ada-newmenu-choice ada-newmenu-choice--soir" href="/bar-lattes/tapas#carte" data-ada-newmenu-cta>
            <span class="ada-newmenu-choice-when">Le soir</span>
            <span class="ada-newmenu-choice-what">15 nouvelles créations tapas qui sentent bon l'automne ! Par le Chef Julio.</span>
            <span class="ada-newmenu-choice-cta">Voir la carte</span>
          </a>
        </div>
      </div>
    `;

    return overlay;
  }

  function closePopup(overlay){
    overlay.classList.add('ada-closure-closing');
    setTimeout(() => { overlay.remove(); }, 230);
    unlockScroll();
  }

  function openPopup(){
    // Évite doublons (et chevauchement avec une autre popup ADA)
    if (document.querySelector('.ada-closure-overlay')) return;

    const overlay = buildPopup();
    document.body.appendChild(overlay);
    lockScroll();

    function onKey(e){
      if(e.key === 'Escape') dismiss();
    }

    function dismiss(){
      setDismissedUntil(DISMISS_UNTIL);
      document.removeEventListener('keydown', onKey);
      closePopup(overlay);
    }

    const xBtn = overlay.querySelector('.ada-closure-close');
    if(xBtn){
      xBtn.addEventListener('click', dismiss);
      xBtn.focus({ preventScroll: true });
    }

    // Clic sur un CTA : on mémorise, puis la navigation suit son cours
    overlay.querySelectorAll('[data-ada-newmenu-cta]').forEach((btn) => {
      btn.addEventListener('click', () => {
        setDismissedUntil(DISMISS_UNTIL);
        document.removeEventListener('keydown', onKey);
        unlockScroll();
      });
    });

    // Clic hors modal
    overlay.addEventListener('click', (e) => {
      if(e.target === overlay) dismiss();
    });

    // ESC
    document.addEventListener('keydown', onKey);
  }

  function init(){
    const d = now();
    if(isExcludedPage()) return;
    if(!isInWindow(d)) return;

    const dismissedUntil = getDismissedUntil();
    if(dismissedUntil && d < dismissedUntil) return;

    setTimeout(() => {
      const d2 = now();
      const dismissedUntil2 = getDismissedUntil();
      if(!isInWindow(d2)) return;
      if(dismissedUntil2 && d2 < dismissedUntil2) return;
      openPopup();
    }, SHOW_DELAY_MS);
  }

  init();
});

// =====================================================
// BARRE D'ANNONCE - Menu de Noël 2026 (ADA)
// - Bandeau fin injecté en haut du header fixe, sur toutes les pages
// - Affichage du START au END inclus, puis disparaît tout seul
// - Non affiché sur la page Noël elle-même (EXCLUDED_PATHS)
// - Croix de fermeture => masqué jusqu'à END (localStorage)
// =====================================================

document.addEventListener('DOMContentLoaded', function() {
  const STORAGE_KEY = 'ada_promobar_noel_2026_dismissed_until';
  const NOEL_URL = '/restaurant-lattes/noel';

  // Fenêtre d'affichage (heure locale du navigateur)
  const START = new Date(2026, 10, 19, 0, 0, 0);   // 19/11/2026 00:00
  const END   = new Date(2026, 11, 24, 23, 59, 59); // 24/12/2026 23:59:59

  const EXCLUDED_PATHS = [NOEL_URL];

  const header = document.querySelector('.site-header');
  if (!header) return;

  const d = new Date();
  if (d < START || d > END) return;

  const path = window.location.pathname.replace(/\/+$/, '') || '/';
  if (EXCLUDED_PATHS.indexOf(path) !== -1) return;

  try {
    const until = Number(localStorage.getItem(STORAGE_KEY));
    if (Number.isFinite(until) && until > 0 && d.getTime() < until) return;
  } catch (e) {
    // storage bloqué : on affiche quand même
  }

  const bar = document.createElement('div');
  bar.className = 'ada-promobar';
  bar.setAttribute('role', 'region');
  bar.setAttribute('aria-label', 'Annonce menu de Noël');
  bar.innerHTML = `
    <a class="ada-promobar-link" href="${NOEL_URL}">
      <i class="fas fa-gifts" aria-hidden="true"></i>
      <span class="ada-promobar-text">
        <strong>Menu de Noël à 36,90€</strong><span class="ada-promobar-long"> le midi, sur réservation</span>
      </span>
      <span class="ada-promobar-cta">Découvrir<i class="fas fa-arrow-right" aria-hidden="true"></i></span>
    </a>
    <button class="ada-promobar-close" type="button" aria-label="Fermer l'annonce"></button>
  `;

  header.insertBefore(bar, header.firstChild);
  document.body.classList.add('ada-has-promobar');

  bar.querySelector('.ada-promobar-close').addEventListener('click', function() {
    try { localStorage.setItem(STORAGE_KEY, String(END.getTime())); } catch (e) {}
    bar.remove();
    document.body.classList.remove('ada-has-promobar');
  });
});
