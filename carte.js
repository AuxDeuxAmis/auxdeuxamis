document.addEventListener('DOMContentLoaded', function() {
  const menuButtons = document.querySelectorAll('.menu-button');
  
  menuButtons.forEach((button, index) => {
    // Animation initiale plus subtile
    button.style.opacity = 0;
    button.style.transform = 'translateX(-10px)'; // Réduit le déplacement
    
    // Animation plus rapide
    button.style.transition = 'opacity 0.3s ease, transform 0.3s ease';
    button.style.transitionDelay = `${index * 0.1}s`; // Réduit le délai
    
    // Déclenche l'animation immédiatement
    setTimeout(() => {
      button.style.opacity = 1;
      button.style.transform = 'translateX(0)';
    }, 100);
  });
});

// =====================================================
// Boutons événementiels datés (ex : Menu de Noël)
// <a ... data-ada-until="2026-12-24"> : masqué automatiquement
// après la date indiquée (incluse), heure locale du navigateur
// =====================================================
document.addEventListener('DOMContentLoaded', function() {
  const now = new Date();
  document.querySelectorAll('[data-ada-until]').forEach(function(el) {
    const parts = (el.getAttribute('data-ada-until') || '').split('-').map(Number);
    if (parts.length !== 3 || parts.some(function(n) { return !Number.isFinite(n); })) return;
    const until = new Date(parts[0], parts[1] - 1, parts[2], 23, 59, 59);
    if (now > until) el.remove();
  });
});
