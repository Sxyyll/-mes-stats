// Revient en haut de la page (changement de page ou d'année dans le récap).
export function scrollToTop() {
  (document.scrollingElement || document.documentElement).scrollTop = 0;
}
