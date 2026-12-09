/**
 * Le thème de l'écran Minitel : un réglage propre à chaque joueur.
 * La classe atlas-theme-… est posée sur <body> (cartes du chat) et sur chaque fenêtre du système
 * (fiche d'agent, fenêtre de jet), pour suivre aussi une fenêtre détachée.
 */
export const THEMES = {
  couleurs: "ATLAS.Theme.couleurs",
  agence: "ATLAS.Theme.agence",
  gris: "ATLAS.Theme.gris"
};

export const themeActuel = () => {
  const t = game.settings.get("atlas", "theme");
  return t in THEMES ? t : "couleurs";
};

export const classeTheme = (theme = themeActuel()) => `atlas-theme-${theme}`;

/** Poser la classe du thème sur un élément, en retirant les autres. */
export function poserTheme(element, theme = themeActuel()) {
  for ( const t of Object.keys(THEMES) ) element?.classList.toggle(classeTheme(t), t === theme);
}

/** Appliquer le thème partout : la page, puis les fenêtres ouvertes du système. */
function appliquerTheme(theme) {
  poserTheme(document.body, theme);
  for ( const app of foundry.applications.instances.values() ) {
    if ( app.element?.classList.contains("atlas") ) poserTheme(app.element, theme);
  }
}

export function enregistrerTheme() {
  game.settings.register("atlas", "theme", {
    name: "ATLAS.Theme.nom",
    hint: "ATLAS.Theme.aide",
    scope: "client",
    config: true,
    type: String,
    choices: THEMES,
    default: "couleurs",
    onChange: appliquerTheme
  });
  appliquerTheme(themeActuel());
}

/** Passer au thème suivant (le bouton de la fiche). */
export function themeSuivant() {
  const liste = Object.keys(THEMES);
  return game.settings.set("atlas", "theme", liste[(liste.indexOf(themeActuel()) + 1) % liste.length]);
}
