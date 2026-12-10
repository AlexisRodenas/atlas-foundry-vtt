/**
 * Le cadre commun à toutes les fenêtres du système, posé une fois, à leur premier affichage.
 * - Les bulles d'aide prennent l'allure de l'écran.
 * - La poignée du coin garde la souris dès le clic : Foundry ne la prend qu'au premier mouvement dans la fenêtre,
 *   et un geste rapide vers l'extérieur n'agrandissait donc rien.
 */
export function poserCadre(element) {
  if ( !element ) return;
  if ( element.classList.contains("minitel") ) element.dataset.tooltipClass = "atlas-bulle";
  element.querySelector(".window-resize-handle")?.addEventListener("pointerdown", event => {
    event.currentTarget.setPointerCapture(event.pointerId);
  });
}
