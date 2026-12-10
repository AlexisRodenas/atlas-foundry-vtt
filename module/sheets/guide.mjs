import { chercher, extrait } from "../recherche.mjs";
import { poserTheme, themeSuivant } from "../theme.mjs";
import { poserCadre } from "./cadre.mjs";

const { ApplicationV2, HandlebarsApplicationMixin } = foundry.applications.api;
const loc = k => game.i18n.localize(k);
const fmt = (k, d) => game.i18n.format(k, d);

/** La page du mode d'emploi de chaque onglet : GUIDE s'ouvre sur celui qu'on regarde. */
const PAGES_ONGLETS = {
  agent: "fiche-onglet-1-agent", talents: "fiche-onglet-2-talents", combat: "fiche-onglet-3-combat", corps: "fiche-onglet-4-corps",
  sac: "fiche-onglet-5-sac", dossier: "fiche-onglet-6-dossier", modules: "fiche-onglet-7-modules"
};
/** Les pages réservées au MJ. */
const PAGES_MJ = ["fiche-pour-le-mj", "regles-monstres-et-entites"];

let charge = null;

/** Le guide : ses livres, ses pages, et chaque page découpée en blocs pour la recherche. */
async function chargerGuide() {
  if ( !charge ) {
    charge = foundry.utils.fetchJsonWithTimeout("systems/atlas/catalogue/guide-fr.json").then(guide => {
      const livres = guide.livres.map(l => ({ ...l, sections: l.sections.filter(s => game.user.isGM || !PAGES_MJ.includes(s.cle)) }));
      const pages = livres.flatMap(l => l.sections.map(s => ({ ...s, livre: l.nom })));
      const blocs = [];
      for ( const p of pages ) {
        const el = document.createElement("div");
        el.innerHTML = p.html;
        blocs.push({ page: p.cle, livre: p.livre, titre: p.titre, texte: p.titre, n: -1, entete: true });
        blocsDe(el).forEach((b, n) => blocs.push({
          page: p.cle, livre: p.livre, titre: p.titre, n, entete: /^H\d$/.test(b.tagName),
          texte: texteDuBloc(b)
        }));
      }
      return { livres, pages: new Map(pages.map(p => [p.cle, p])), ordre: pages.map(p => p.cle), blocs, regles: guide.regles };
    }).catch(err => {
      charge = null;
      throw err;
    });
  }
  return charge;
}

/** Les blocs d'une page, dans l'ordre : paragraphes, titres, lignes de liste et de tableau. */
const blocsDe = el => [...el.querySelectorAll("p, h3, h4, h5, h6, li, tr")];

/** Le texte d'un bloc : les cellules d'une ligne de tableau séparées, une ligne de liste sans ses sous-listes. */
function texteDuBloc(b) {
  if ( b.tagName === "TR" ) return [...b.cells].map(c => c.textContent).join(" · ");
  if ( b.tagName !== "LI" ) return b.textContent;
  const seul = b.cloneNode(true);
  for ( const l of seul.querySelectorAll("ul, ol") ) l.remove();
  return seul.textContent;
}

/**
 * La touche GUIDE : le mode d'emploi de la fiche, les règles et les modules, avec un sommaire et un moteur de recherche.
 * Un numéro de règle (R42) mène à sa règle.
 */
export default class GuideApp extends HandlebarsApplicationMixin(ApplicationV2) {
  static DEFAULT_OPTIONS = {
    id: "atlas-guide",
    classes: ["atlas", "minitel", "atlas-guide"],
    position: { width: 940, height: 760 },
    window: { title: "ATLAS.Guide.Titre", icon: "fa-solid fa-book", resizable: true },
    actions: {
      page: GuideApp.#allerPage,
      effacer: GuideApp.#effacer,
      tourner: GuideApp.#tourner,
      theme: () => themeSuivant()
    }
  };

  static PARTS = {
    guide: { template: "systems/atlas/templates/guide.hbs" }
  };

  /** La page montrée. */
  #page = "fiche-lire-la-fiche";

  /** Ouvrir le guide sur une page, sur l'onglet d'une fiche (« onglet-combat ») ou sur une règle (« R42 »). */
  static async ouvrir(ou = null) {
    const app = foundry.applications.instances.get("atlas-guide") ?? new GuideApp();
    await app.render({ force: true });
    if ( ou ) await app.aller(ou);
    return app;
  }

  _initializeApplicationOptions(options) {
    options = super._initializeApplicationOptions(options);
    const p = options.position;
    p.height = Math.min(p.height, window.innerHeight - 40);
    p.width = Math.min(p.width, window.innerWidth - 40);
    return options;
  }

  async _prepareContext(options) {
    const context = await super._prepareContext(options);
    const guide = await chargerGuide();
    return Object.assign(context, { livres: guide.livres });
  }

  _getHeaderControls() {
    const controls = super._getHeaderControls();
    controls.unshift({ icon: "fa-solid fa-palette", label: "ATLAS.Theme.changer", action: "theme" });
    return controls;
  }

  async _onFirstRender(context, options) {
    await super._onFirstRender(context, options);
    poserCadre(this.element);
    this.element.addEventListener("click", event => {
      const r = event.target.closest("[data-regle]");
      if ( r ) { event.preventDefault(); this.aller(r.dataset.regle); }
    });
    // Les flèches et Pg↑ Pg↓ restent dans le guide : la carte ne bouge pas
    this.element.addEventListener("keydown", event => {
      if ( event.key === "Escape" && this.#champ?.value ) { event.preventDefault(); event.stopPropagation(); this.#vider(); }
      else if ( ["ArrowUp", "ArrowDown", "PageUp", "PageDown"].includes(event.key) ) event.stopPropagation();
    });
  }

  async _onRender(context, options) {
    await super._onRender(context, options);
    poserTheme(this.element);
    this.#champ?.addEventListener("input", foundry.utils.debounce(() => this.#chercher(), 120));
    await this.aller(this.#page);
    this.#champ?.focus();
  }

  get #champ() { return this.element?.querySelector('input[name="recherche"]'); }
  get #contenu() { return this.element?.querySelector(".guide-page"); }

  /**
   * Montrer une page, et au besoin un bloc de cette page.
   * @param {string} ou        La clé d'une page, « onglet-… » ou « R42 »
   * @param {number} [bloc]    Le bloc à montrer
   */
  async aller(ou, bloc = -1) {
    const guide = await chargerGuide();
    const regle = /^R\d+$/.test(ou) ? ou : null;
    const cle = regle ? guide.regles[regle] : ou.startsWith("onglet-") ? PAGES_ONGLETS[ou.slice(7)] : ou;
    const page = guide.pages.get(cle);
    const zone = this.#contenu;
    if ( !page || !zone ) return;
    this.#page = cle;
    const i = guide.ordre.indexOf(cle);
    const nom = j => guide.pages.get(guide.ordre[j])?.titre ?? "";
    zone.innerHTML = `<p class="etiquette">${page.livre}</p><h2>${page.titre}</h2>${page.html}
      <nav class="suite">${i > 0 ? `<button type="button" data-action="tourner" data-pas="-1">◄ ${nom(i - 1)}</button>` : "<span></span>"}
      ${i < guide.ordre.length - 1 ? `<button type="button" data-action="tourner" data-pas="1">${nom(i + 1)} ►</button>` : ""}</nav>`;
    for ( const b of this.element.querySelectorAll(".sommaire [data-page]") ) {
      const ici = b.dataset.page === cle;
      b.classList.toggle("active", ici);
      if ( ici ) b.scrollIntoView({ block: "nearest" });
    }
    const cible = regle ? zone.querySelector(`[data-ancre="${regle}"]`) : (bloc >= 0) ? blocsDe(zone).filter(b => !b.closest(".etiquette, .suite"))[bloc] : null;
    if ( cible ) {
      cible.scrollIntoView({ block: "center" });
      cible.classList.add("trouve");
    }
    else zone.scrollTop = 0;
  }

  /** La recherche : les résultats prennent la place de la page. */
  async #chercher() {
    const saisie = this.#champ?.value.trim() ?? "", zone = this.#contenu;
    if ( !zone ) return;
    if ( !saisie ) return this.aller(this.#page);
    const guide = await chargerGuide();
    const res = chercher(guide.blocs, saisie);
    zone.replaceChildren();
    const titre = document.createElement("p");
    titre.className = "etiquette";
    titre.textContent = res.length ? fmt(res.length === 1 ? "ATLAS.Guide.UnResultat" : "ATLAS.Guide.Resultats", { n: res.length, mots: saisie }) : fmt("ATLAS.Guide.Rien", { mots: saisie });
    zone.append(titre);
    for ( const r of res ) {
      const b = document.createElement("button");
      b.type = "button";
      b.className = "resultat";
      Object.assign(b.dataset, { action: "page", page: r.bloc.page, bloc: r.bloc.n });
      const ou = document.createElement("small");
      ou.textContent = `${r.bloc.livre} · ${r.bloc.titre}`;
      const texte = document.createElement("span");
      for ( const m of extrait(r.bloc.texte, r.marques) ) {
        const el = document.createElement(m.marque ? "mark" : "span");
        el.textContent = m.texte;
        texte.append(el);
      }
      b.append(ou, texte);
      zone.append(b);
    }
    zone.scrollTop = 0;
  }

  #vider() {
    this.#champ.value = "";
    this.aller(this.#page);
    this.#champ.focus();
  }

  static #allerPage(event, target) {
    return this.aller(target.dataset.page, Number(target.dataset.bloc ?? -1));
  }

  static #effacer() {
    this.#vider();
  }

  static async #tourner(event, target) {
    const guide = await chargerGuide();
    const cle = guide.ordre[guide.ordre.indexOf(this.#page) + Number(target.dataset.pas)];
    if ( cle ) this.aller(cle);
  }
}
