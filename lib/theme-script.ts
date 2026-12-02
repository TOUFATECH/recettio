/** Script de thème clair/sombre, injecté dans <head> par app/layout.tsx (voir devdep). */
export const THEME_SCRIPT = `
/* Thème clair/sombre — à placer dans <head>, AVANT les feuilles de style (évite le flash). */
(function () {
  var DEFAUT = 'clair'; /* Recettio : fond sable par défaut, comme la maquette validée */
  var CLE = 'theme', racine = document.documentElement;
  var media = window.matchMedia ? window.matchMedia('(prefers-color-scheme: dark)') : null;
  function lire() { try { return localStorage.getItem(CLE); } catch (e) { return null; } }
  function ecrire(v) { try { localStorage.setItem(CLE, v); } catch (e) {} }
  function initial() {
    var choix = lire();
    if (choix === 'clair' || choix === 'sombre') return choix;
    if (DEFAUT !== 'systeme') return DEFAUT;
    return media && media.matches ? 'sombre' : 'clair';
  }
  function appliquer(t) {
    racine.setAttribute('data-theme', t);
    var b = document.querySelectorAll('[data-theme-toggle]');
    for (var i = 0; i < b.length; i++) b[i].setAttribute('aria-pressed', t === 'sombre' ? 'true' : 'false');
  }
  appliquer(initial());
  document.addEventListener('DOMContentLoaded', function () { appliquer(racine.getAttribute('data-theme')); });
  if (media && media.addEventListener) {
    media.addEventListener('change', function (e) { if (!lire() && DEFAUT === 'systeme') appliquer(e.matches ? 'sombre' : 'clair'); });
  }
  document.addEventListener('click', function (e) {
    var b = e.target.closest && e.target.closest('[data-theme-toggle]');
    if (!b) return;
    var t = racine.getAttribute('data-theme') === 'sombre' ? 'clair' : 'sombre';
    ecrire(t); appliquer(t);
  });
})();
`;
