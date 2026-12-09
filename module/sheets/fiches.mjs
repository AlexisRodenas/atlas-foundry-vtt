import { ATLAS } from "../config.mjs";
import { COUTS_REACTION, ZONES } from "../regles.mjs";
import { attaquer, jetSimple, jetSurvie, relancer } from "../jet.mjs";

const { DialogV2 } = foundry.applications.api;
import { annoncer } from "../chat.mjs";
import { poserTheme, themeSuivant } from "../theme.mjs";
import { dimensions, lireForme, verifierPlace } from "../sac.mjs";
import { trouverPlace, versSac } from "../documents/item.mjs";
import { contexteCorps } from "./corps.mjs";
import { detailObjet, plateau } from "./plateaux.mjs";
import { commencerGlisser } from "./glisser.mjs";

const { HandlebarsApplicationMixin } = foundry.applications.api;
const { ActorSheetV2, ItemSheetV2 } = foundry.applications.sheets;
const T = "systems/atlas/templates";
const loc = k => game.i18n.localize(k);
const fmt = (k, d) => game.i18n.format(k, d);
const esc = s => foundry.utils.escapeHTML(String(s ?? ""));

/** Soigner ou calmer coûte 3 d'endurance (R38). */
const COUT_SOIN = 3;

/** Une barre de la fiche : valeur, maximum et pourcentage pour la jauge. */
function barre(cle, label, d) {
  const max = d.max || 0;
  return { cle, label, value: d.value, max, pct: max ? Math.round(Math.min(100, Math.max(0, (d.value / max) * 100))) : 0 };
}

/** Ce qui est commun aux fiches d'agent et de monstre : jets, attaques, objets. */
class AtlasActorSheet extends HandlebarsApplicationMixin(ActorSheetV2) {
  static DEFAULT_OPTIONS = {
    classes: ["atlas", "fiche"],
    form: { submitOnChange: true },
    window: { resizable: true },
    actions: {
      jetCarac: AtlasActorSheet.#jetCarac,
      jetTalent: AtlasActorSheet.#jetTalent,
      jetDomaine: AtlasActorSheet.#jetDomaine,
      attaque: AtlasActorSheet.#attaque,
      attaqueMonstre: AtlasActorSheet.#attaqueMonstre,
      creerObjet: AtlasActorSheet.#creerObjet,
      editerObjet: AtlasActorSheet.#editerObjet,
      supprimerObjet: AtlasActorSheet.#supprimerObjet,
      equiper: AtlasActorSheet.#equiper
    }
  };

  /** Les cases à cocher multiples (réactions, familles) renvoient null quand elles sont décochées. */
  _processFormData(event, form, formData) {
    const data = super._processFormData(event, form, formData);
    for ( const k of ["reactions", "familles"] ) {
      const v = foundry.utils.getProperty(data, `system.${k}`);
      if ( Array.isArray(v) ) foundry.utils.setProperty(data, `system.${k}`, v.filter(x => x));
      else if ( v === null ) foundry.utils.setProperty(data, `system.${k}`, []);
    }
    return data;
  }

  async _prepareContext(options) {
    const context = await super._prepareContext(options);
    const actor = this.actor, s = actor.system;
    const parType = t => actor.items.filter(i => i.type === t).sort((a, b) => a.sort - b.sort);
    Object.assign(context, {
      actor, system: s, config: ATLAS,
      reactions: Object.entries(ATLAS.reactions).map(([k, label]) => ({ k, label, on: s.reactions.has(k), cout: COUTS_REACTION[k] })),
      armes: parType("arme").map(a => {
        const maitrisee = s.familles?.has(a.system.famille) ?? false;
        const carac = a.system.portee === "melee" ? s.caracs?.force : s.caracs?.agilite;
        return {
          id: a.id, nom: a.name, img: a.img, degats: a.system.degats, bruit: a.system.bruitEffectif ?? a.system.bruit,
          type: loc(ATLAS.typesDegats[a.system.typeDegats] ?? ""), famille: loc(ATLAS.familles[a.system.famille] ?? ""),
          maitrisee, munitions: a.system.munitions, distance: a.system.distance,
          attaque: (carac === undefined) ? null : carac + (maitrisee ? s.maitrise : 0)
        };
      }),
      armures: parType("armure"),
      objets: parType("objet")
    });
    return context;
  }

  async _preparePartContext(partId, context, options) {
    context = await super._preparePartContext(partId, context, options);
    if ( context.tabs && (partId in context.tabs) ) context.tab = context.tabs[partId];
    return context;
  }

  /**
   * Après un jet lancé depuis la fiche. La fiche d'agent y écrit le résultat sur sa ligne de statut.
   * @param {ChatMessage|null} message  Le message du jet, ou null s'il n'a pas eu lieu
   * @param {string} label              Ce qu'on a lancé
   */
  _apresJet(message, label) {
    return message;
  }

  static async #jetCarac(event, target) {
    const k = target.dataset.carac, label = loc(ATLAS.caracteristiques[k]);
    return this._apresJet(await jetSimple(this.actor, { label, score: this.actor.system.caracs[k] }), label);
  }

  static async #jetTalent(event, target) {
    const k = target.dataset.talent, label = loc(ATLAS.talents[k].label);
    return this._apresJet(await jetSimple(this.actor, { label, score: this.actor.system.talents[k].score, cle: `talents.${k}` }), label);
  }

  static async #jetDomaine(event, target) {
    const k = target.dataset.domaine, label = loc(ATLAS.domaines[k]);
    return this._apresJet(await jetSimple(this.actor, { label, score: this.actor.system.domaines[k].score, cle: `domaines.${k}` }), label);
  }

  static async #attaque(event, target) {
    const arme = this.actor.items.get(target.closest("[data-item-id]")?.dataset.itemId);
    if ( arme ) return this._apresJet(await attaquer(this.actor, arme), arme.name);
  }

  static async #attaqueMonstre() {
    return this._apresJet(await attaquer(this.actor, null), loc("ATLAS.Monstre.attaque"));
  }

  static async #creerObjet(event, target) {
    const type = target.dataset.type;
    const [item] = await this.actor.createEmbeddedDocuments("Item", [{ name: loc(`ATLAS.Nouveau.${type}`), type }]);
    item?.sheet.render(true);
  }

  static #editerObjet(event, target) {
    this.actor.items.get(target.closest("[data-item-id]")?.dataset.itemId)?.sheet.render(true);
  }

  static async #supprimerObjet(event, target) {
    const item = this.actor.items.get(target.closest("[data-item-id]")?.dataset.itemId);
    if ( item ) await item.deleteDialog();
  }

  /** Porter une armure la sort du sac ; l'enlever la range à la première place libre. */
  static async #equiper(event, target) {
    const item = this.actor.items.get(target.closest("[data-item-id]")?.dataset.itemId);
    if ( !item ) return;
    const equipee = !item.system.equipee;
    const rangement = equipee ? { lieu: "", x: 0, y: 0, rot: 0 } : trouverPlace(this.actor, { ...versSac(item), lieu: "" }, "protection");
    await item.update({ "system.equipee": equipee, "system.rangement": rangement });
  }
}

/**
 * Ce qu'on fait d'un objet choisi dans une grille, depuis la fiche d'agent ou un coffre.
 * @param {ApplicationV2} sheet
 * @param {string} op     tourner, separer, demonter, sortir, ranger, ouvrir
 * @param {Item} item
 */
async function agirSurObjet(sheet, op, item) {
  const acteur = item.parent, s = item.system, r = s.rangement;
  const dire = t => sheet.direStatut?.(t);
  switch ( op ) {
    case "choisir": return sheet.choisirObjet?.(item.id);
    case "ouvrir": return item.sheet.render(true);
    case "sortir":
      await item.update({ "system.rangement.lieu": "" });
      return dire(fmt("ATLAS.Sac.Sorti", { nom: item.name }));
    case "ranger": {
      const place = trouverPlace(acteur, { ...versSac(item), lieu: "" }, s.categorieSac);
      if ( !place.lieu ) return dire(loc("ATLAS.Sac.PlusDePlace"));
      await item.update({ "system.rangement": place });
      return dire(fmt("ATLAS.Sac.Range", { nom: item.name }));
    }
    case "tourner": {
      if ( !r.lieu || (r.lieu === "poches") ) return dire(loc("ATLAS.Sac.PasDeRotation"));
      const p = acteur.system.plateaux[r.lieu], rot = (r.rot + 1) % 4;
      const autres = acteur.items.map(i => versSac(i));
      if ( verifierPlace(versSac(item), r.lieu, r.x, r.y, rot, p, autres) ) return dire(loc("ATLAS.Sac.PasLaPlaceTourner"));
      return item.update({ "system.rangement.rot": rot });
    }
    case "separer": {
      if ( (item.type !== "objet") || (s.quantite < 2) ) return;
      const donnees = item.toObject();
      delete donnees._id;
      donnees.system.quantite = 1;
      donnees.system.rangement = { lieu: "", x: 0, y: 0, rot: 0 };
      await item.update({ "system.quantite": s.quantite - 1 });
      await acteur.createEmbeddedDocuments("Item", [donnees]);
      return dire(fmt("ATLAS.Sac.Separe", { nom: item.name }));
    }
    case "demonter": {
      const accessoires = [...(s.accessoires ?? [])];
      const dernier = accessoires.pop();
      if ( !dernier ) return;
      await item.update({ "system.accessoires": accessoires });
      await acteur.createEmbeddedDocuments("Item", [{ ...dernier, system: { ...dernier.system, rangement: { lieu: "", x: 0, y: 0, rot: 0 } } }]);
      return dire(fmt("ATLAS.Sac.Demonte", { accessoire: dernier.name, arme: item.name }));
    }
  }
}

/** Ce que montre une grille de coffre ou le sac d'un agent : les objets hors des grilles. */
function horsGrille(acteur) {
  return acteur.items.filter(i => !i.system.rangement?.lieu).map(i => ({
    id: i.id, nom: i.name, porte: (i.type === "armure") && i.system.equipee,
    poids: (i.system.poidsTotal ?? 0).toLocaleString(game.i18n.lang, { maximumFractionDigits: 2 })
  }));
}

/** La photo par défaut : un buste en mosaïque, comme une image du Minitel. */
const MOSAIQUE = (() => {
  const motif = ["....######....", "...########...", "..##########..", "..###....###..", "..##......##..", "..##......##..", "..###....###..",
    "...########...", "....######....", "......##......", "...########...", ".############.", "##############", "##############", "##############"];
  const w = 64 / 14, h = 76 / motif.length;
  return motif.flatMap((ligne, y) => [...ligne].map((c, x) => (c === "#")
    ? `<rect x="${(x * w).toFixed(2)}" y="${(y * h).toFixed(2)}" width="${(w - 0.6).toFixed(2)}" height="${(h - 0.6).toFixed(2)}"/>` : "")).join("");
})();

/** Un matricule à quatre chiffres tiré de l'identifiant, tant que le joueur n'en a pas écrit un. */
function matriculeDe(id = "") {
  let h = 7;
  for ( const c of id ) h = ((h * 31) + c.charCodeAt(0)) % 10000;
  return String(h).padStart(4, "0");
}

/** Les sept touches du Minitel, sous l'écran. */
const TOUCHES = ["sommaire", "annulation", "retour", "repetition", "guide", "suite", "envoi"];

/** La couleur de la ligne de statut selon le résultat d'un jet. */
const TONS = { reussi: "ok", critique: "ok", superCritique: "ok", rate: "ko", catastrophe: "ko", superCatastrophe: "ko" };

/**
 * La fiche d'agent : l'écran d'un Minitel, en trois thèmes au choix de chaque joueur.
 * Clic sur une ligne (caractéristique, talent, arme) : la fenêtre de jet. Au clavier : flèches, Entrée, Pg↑ et Pg↓.
 */
export class AgentSheet extends AtlasActorSheet {
  static DEFAULT_OPTIONS = {
    classes: ["agent", "minitel"],
    position: { width: 800, height: 900 },
    actions: {
      fatigue: AgentSheet.#fatigue,
      touche: AgentSheet.#touche,
      theme: AgentSheet.#theme,
      aller: AgentSheet.#aller,
      zone: AgentSheet.#montrerZone,
      soin: AgentSheet.#soin,
      survie: AgentSheet.#survie,
      infection: AgentSheet.#infection,
      objet: AgentSheet.#agirObjet,
      recharger: AgentSheet.#recharger,
      finMission: AgentSheet.#finMission,
      perteSM: AgentSheet.#perteSM,
      felure: AgentSheet.#felure
    }
  };

  static PARTS = {
    entete: { template: `${T}/agent/entete.hbs` },
    onglets: { template: `${T}/agent/onglets.hbs` },
    agent: { template: `${T}/agent/agent.hbs`, scrollable: [""] },
    talents: { template: `${T}/agent/talents.hbs`, scrollable: [""] },
    combat: { template: `${T}/agent/combat.hbs`, scrollable: [""] },
    corps: { template: `${T}/agent/corps.hbs`, scrollable: [""] },
    sac: { template: `${T}/agent/sac.hbs`, scrollable: [""] },
    dossier: { template: `${T}/agent/dossier.hbs`, scrollable: [""] },
    pied: { template: `${T}/agent/pied.hbs` }
  };

  static TABS = {
    primary: {
      tabs: [{ id: "agent" }, { id: "talents" }, { id: "combat" }, { id: "corps" }, { id: "sac" }, { id: "dossier" }],
      labelPrefix: "ATLAS.Onglet",
      initial: "agent"
    }
  };

  /** La ligne choisie (data-ligne), que la touche ENVOI lance. */
  #choisie = null;

  /** Le texte de la ligne de statut et sa couleur (ok, ko). */
  #statut = { texte: null, ton: "" };

  /** La zone du corps montrée en détail. */
  #zone = "torse";

  /** L'objet choisi dans le sac. */
  #objet = null;

  async _prepareContext(options) {
    const context = await super._prepareContext(options);
    const actor = this.actor, s = actor.system;
    Object.values(context.tabs ?? {}).forEach((t, i) => { t.numero = i + 1; });
    const poids = s.poids;
    Object.assign(context, {
      matricule: s.matricule || matriculeDe(actor.id ?? ""),
      photoParDefaut: !actor.img || (actor.img === CONST.DEFAULT_TOKEN),
      mosaique: MOSAIQUE,
      barres: [
        barre("pv", "ATLAS.PV", s.pv),
        barre("sm", "ATLAS.SanteMentale", s.sm),
        barre("endurance", "ATLAS.Endurance", s.endurance)
      ],
      paliers: [25, 50, 75],
      fatigue: [1, 2, 3, 4, 5].map(n => ({ n, on: n <= s.fatigue })),
      caracs: Object.entries(ATLAS.caracteristiques).map(([k, label]) => ({ k, label, valeur: s.caracs[k] })),
      talents: Object.entries(ATLAS.talents).map(([k, t]) => ({
        k, label: t.label, carac: ATLAS.caracteristiques[t.carac], ...s.talents[k]
      })),
      domaines: Object.entries(ATLAS.domaines).map(([k, label]) => ({ k, label, ...s.domaines[k] })),
      familles: Object.entries(ATLAS.familles).map(([k, label]) => ({ k, label, on: s.familles.has(k) })),
      malusFatigue: s.fatigue * 10,
      touches: TOUCHES.map(k => ({ k, nom: `ATLAS.Touche.${k}.nom`, role: `ATLAS.Touche.${k}.role` })),
      felures: s.felures.map(k => ({ k, nom: `ATLAS.Felure.${k}.nom`, effet: `ATLAS.Felure.${k}.effet`, sansControle: `ATLAS.Felure.${k}.sansControle` })),
      endurci: ["violence", "impuissance"].filter(f => s.pertesSM[f] >= 3).map(f => ATLAS.famillesSM[f]),
      smPct: s.sm.max ? Math.round((100 * s.sm.value) / s.sm.max) : 100,
      etats: [
        ...(s.corps.tete.sonne ? [{ texte: loc("ATLAS.Corps.Drapeau.sonne"), ko: false }] : []),
        ...(ZONES.some(z => s.corps[z].saigne) ? [{ texte: loc("ATLAS.Corps.Drapeau.saigne"), ko: true }] : []),
        ...(s.survie.actif ? [{ texte: loc(s.survie.mort ? "ATLAS.Corps.Drapeau.mort" : "ATLAS.Corps.Drapeau.aTerre"), ko: true, clignote: true }] : []),
        ...(poids.malus ? [{ texte: fmt("ATLAS.Sac.Drapeau", { n: poids.malus }), ko: false }] : [])
      ],
      corps: contexteCorps(actor, this.#zone),
      sac: {
        poches: plateau(actor, "poches", this.#objet),
        sac: plateau(actor, "sac", this.#objet),
        horsGrille: horsGrille(actor),
        detail: detailObjet(actor.items.get(this.#objet)),
        poids: {
          ...poids, pct: Math.min(100, Math.round((100 * poids.total) / Math.max(1, poids.max))),
          total: poids.total.toLocaleString(game.i18n.lang, { maximumFractionDigits: 2 }),
          trop: poids.trop.toLocaleString(game.i18n.lang, { maximumFractionDigits: 2 })
        },
        legende: ["arme", "munition", "soin", "gadget", "protection", "mission", "anomalie"].map(k => ({ k, label: `ATLAS.CategorieObjet.${k}` }))
      },
      enPoches: actor.items.filter(i => i.system.rangement?.lieu === "poches")
        .sort((a, b) => (a.system.rangement.y - b.system.rangement.y) || (a.system.rangement.x - b.system.rangement.x))
        .map(i => ({ nom: i.name, quantite: i.type === "objet" ? i.system.quantite : 0 }))
    });
    return context;
  }

  _getHeaderControls() {
    const controls = super._getHeaderControls();
    controls.unshift({ icon: "fa-solid fa-palette", label: "ATLAS.Theme.changer", action: "theme" });
    return controls;
  }

  async _onFirstRender(context, options) {
    await super._onFirstRender(context, options);
    this.element.addEventListener("keydown", this.#clavier.bind(this));
    this.element.addEventListener("focusin", event => {
      const ligne = event.target.closest?.("[data-ligne]");
      if ( ligne ) this.#choisir(ligne.dataset.ligne);
    });
    this.element.addEventListener("pointerdown", event => commencerGlisser(event, this));
  }

  async _onRender(context, options) {
    await super._onRender(context, options);
    poserTheme(this.element);
    this.#marquer();
    this.#ecrireStatut();
  }

  _apresJet(message, label) {
    if ( !message ) return message;
    const r = message.getFlag?.("atlas", "resultat");
    if ( r?.secret ) this.direStatut(fmt("ATLAS.Statut.secret", { label }));
    else if ( r ) this.direStatut(fmt("ATLAS.Statut.resultat", { label, resultat: r.texte }), TONS[r.classe] ?? "");
    else this.direStatut(fmt("ATLAS.Statut.envoye", { label }));
    return message;
  }

  /* -------------------------------------------- */
  /*  Ligne choisie, statut, onglets              */
  /* -------------------------------------------- */

  #choisir(cle) {
    this.#choisie = cle;
    this.#marquer();
  }

  /** Surligner la ligne choisie, en vidéo inverse. */
  #marquer() {
    for ( const el of this.element.querySelectorAll(".ligne.choisie") ) el.classList.remove("choisie");
    if ( !this.#choisie ) return;
    this.element.querySelector(`[data-ligne="${CSS.escape(this.#choisie)}"]`)?.closest(".ligne")?.classList.add("choisie");
  }

  /** Écrire sur la ligne de statut, sous l'écran. */
  direStatut(texte, ton = "") {
    this.#statut = { texte, ton };
    this.#ecrireStatut();
  }

  #ecrireStatut() {
    const el = this.element?.querySelector(".statut");
    if ( !el ) return;
    el.textContent = this.#statut.texte ?? loc("ATLAS.Statut.accueil");
    el.dataset.ton = this.#statut.ton;
  }

  /** Choisir un objet du sac : sa fiche s'affiche à côté de la grille. */
  choisirObjet(id) {
    this.#objet = id;
    this.render({ parts: ["sac"] });
  }

  /** Passer à l'onglet suivant (pas = 1) ou précédent (pas = −1). */
  #onglet(pas) {
    const ids = this.constructor.TABS.primary.tabs.map(t => t.id);
    const i = ids.indexOf(this.tabGroups.primary);
    this.changeTab(ids[(i + pas + ids.length) % ids.length], "primary");
  }

  /**
   * Flèches : choisir une ligne ; Entrée la lance (c'est un bouton) ; Pg↑ et Pg↓ : changer d'onglet.
   * Sur un objet du sac : Entrée le choisit, R le tourne, les flèches le déplacent.
   * Ces touches ne vont pas plus loin : sinon les flèches feraient aussi défiler la carte.
   */
  #clavier(event) {
    if ( event.target.closest("input, textarea, select, [contenteditable]") ) return;
    const obj = event.target.closest(".obj[data-item-id]");
    if ( obj ) {
      if ( this.#clavierObjet(event, obj.dataset.itemId) === false ) return;
    }
    else if ( (event.key === "ArrowDown") || (event.key === "ArrowUp") ) {
      const lignes = [...this.element.querySelectorAll(".tab.active [data-ligne]")];
      if ( !lignes.length ) return;
      const i = lignes.indexOf(event.target.closest("[data-ligne]"));
      const j = (i < 0) ? 0 : Math.clamp(i + ((event.key === "ArrowDown") ? 1 : -1), 0, lignes.length - 1);
      lignes[j].focus();
    }
    else if ( event.key === "PageDown" ) this.#onglet(1);
    else if ( event.key === "PageUp" ) this.#onglet(-1);
    else return;
    event.preventDefault();
    event.stopPropagation();
  }

  /** Les touches sur un objet du sac. Renvoie false si la touche ne le concerne pas. */
  #clavierObjet(event, id) {
    const item = this.actor.items.get(id);
    if ( !item ) return false;
    const r = item.system.rangement;
    if ( (event.key === "Enter") || (event.key === " ") ) { this.choisirObjet(id); return true; }
    if ( event.key.toLowerCase() === "r" ) { agirSurObjet(this, "tourner", item); return true; }
    const pas = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }[event.key];
    if ( !pas || !r.lieu ) return false;
    const p = this.actor.system.plateaux[r.lieu];
    const autres = this.actor.items.map(i => versSac(i));
    if ( !verifierPlace(versSac(item), r.lieu, r.x + pas[0], r.y + pas[1], r.rot, p, autres) ) {
      this.#objet = id;
      item.update({ "system.rangement.x": r.x + pas[0], "system.rangement.y": r.y + pas[1] }).then(() => {
        this.element.querySelector(`.obj[data-item-id="${id}"]`)?.focus();
      });
    }
    return true;
  }

  /* -------------------------------------------- */
  /*  Actions                                     */
  /* -------------------------------------------- */

  /** Un clic sur le n-ième cran de fatigue le coche ; sur le dernier cran coché, il le décoche. */
  static async #fatigue(event, target) {
    const n = Number(target.dataset.n);
    return this.actor.update({ "system.fatigue": (this.actor.system.fatigue === n) ? n - 1 : n });
  }

  static #theme() {
    return themeSuivant();
  }

  static #aller(event, target) {
    this.changeTab(target.dataset.tab, "primary");
  }

  static async #touche(event, target) {
    switch ( target.dataset.touche ) {
      case "sommaire": return this.changeTab("agent", "primary");
      case "retour": return this.#onglet(-1);
      case "suite": return this.#onglet(1);
      case "guide": return this.direStatut(loc("ATLAS.Statut.guide"));
      case "annulation":
        this.#choisir(null);
        return this.direStatut(loc("ATLAS.Statut.annule"));
      case "repetition": {
        const r = await relancer(this.actor);
        if ( !r ) return this.direStatut(loc("ATLAS.Statut.rienARelancer"));
        return this._apresJet(r.message, r.label);
      }
      case "envoi": {
        const ligne = this.#choisie && this.element.querySelector(`[data-ligne="${CSS.escape(this.#choisie)}"]`);
        if ( !ligne ) return this.direStatut(loc("ATLAS.Statut.choisir"));
        return ligne.click();
      }
    }
  }

  /** Montrer une zone du corps en détail. */
  static #montrerZone(event, target) {
    this.#zone = target.dataset.zone;
    this.render({ parts: ["corps"] });
  }

  /**
   * Les soins de l'onglet Corps. Bandage et garrot prennent le matériel dans les poches (1 d'endurance)
   * ou dans le sac (4), plus 3 pour soigner (R38, R102). La Biologie arrête un saignement grave ;
   * la Mécanique répare une prothèse ; la trousse rend 1d6 PV, 2d6 sur un critique (R104).
   */
  static async #soin(event, target) {
    const actor = this.actor, op = target.dataset.op, zone = this.#zone;
    const nomZone = loc(ATLAS.zones[zone]?.label ?? "").toLowerCase();
    if ( (op === "bandage") || (op === "garrot") ) {
      const materiel = actor.trouverMateriel(op);
      if ( !materiel ) return this.direStatut(loc(`ATLAS.Corps.PasDe.${op}`));
      const cout = materiel.cout + COUT_SOIN;
      if ( !(await actor.payerEndurance(cout, loc(`ATLAS.Corps.Action.${op}`))) ) return;
      await actor.consommer(materiel.item);
      await actor.update({ [`system.corps.${zone}.saigne`]: 0 });
      await annoncer(actor, fmt(`ATLAS.Chat.Soin.${op}`, { nom: esc(actor.name), zone: nomZone, cout,
        ou: loc(materiel.cout === 1 ? "ATLAS.Corps.DesPoches" : "ATLAS.Corps.DuSac") }));
      return this.direStatut(fmt("ATLAS.Corps.Fait", { cout }));
    }
    if ( op === "biologie" ) {
      const label = loc("ATLAS.Corps.Action.biologie");
      return this._apresJet(await jetSimple(actor, {
        label, score: actor.system.domaines.biologie.score, cle: "domaines.biologie", cout: COUT_SOIN,
        effet: async r => {
          if ( !r.reussi ) return [loc("ATLAS.Chat.SaigneToujours")];
          await actor.update({ [`system.corps.${zone}.saigne`]: 0 });
          return [fmt("ATLAS.Chat.SaignementArrete", { zone: nomZone })];
        }
      }), label);
    }
    if ( op === "reparer" ) {
      const label = loc("ATLAS.Corps.Action.reparer");
      return this._apresJet(await jetSimple(actor, {
        label, score: actor.system.domaines.mecanique.score, cle: "domaines.mecanique",
        effet: async r => {
          if ( !r.reussi ) return [loc("ATLAS.Chat.ProtheseToujours")];
          await actor.update({ [`system.corps.${zone}.abime`]: false });
          return [loc("ATLAS.Chat.ProtheseReparee")];
        }
      }), label);
    }
    if ( op === "trousse" ) {
      const materiel = actor.trouverMateriel("trousse");
      if ( !materiel ) return this.direStatut(loc("ATLAS.Corps.PasDe.trousse"));
      const blesse = game.user.targets.first()?.actor ?? actor;
      const label = fmt("ATLAS.Corps.Trousse", { nom: blesse.name });
      return this._apresJet(await jetSimple(actor, {
        label, score: actor.system.domaines.biologie.score, cle: "domaines.biologie", cout: materiel.cout + COUT_SOIN,
        effet: async (r, roll) => {
          if ( !r.reussi ) return [loc("ATLAS.Chat.TrousseRatee")];
          const critique = (r.extreme === "critique") || (r.extreme === "superCritique");
          const soin = await new foundry.dice.Roll(critique ? "2d6" : "1d6").evaluate();
          const pv = blesse.system.pv, apres = Math.min(pv.max, pv.value + soin.total);
          await blesse.update({ "system.pv.value": apres });
          return [fmt("ATLAS.Chat.TrousseReussie", { nom: esc(blesse.name), n: soin.total, formule: soin.formula, avant: pv.value, apres })];
        }
      }), label);
    }
  }

  static async #survie() {
    return this._apresJet(await jetSurvie(this.actor), loc("ATLAS.Corps.JetSurvie"));
  }

  /** Les infections (R106) : un compteur d'heures, et un jet de Biologie dur (120) pour le ralentir. */
  static async #infection(event, target) {
    const actor = this.actor, op = target.dataset.op, i = Number(target.dataset.i);
    const liste = actor.system.toObject().infections;
    if ( op === "ajouter" ) {
      liste.push({ nom: loc("ATLAS.Corps.NouvelleInfection"), zone: "", heures: 24 });
      return actor.update({ "system.infections": liste });
    }
    if ( op === "supprimer" ) {
      liste.splice(i, 1);
      return actor.update({ "system.infections": liste });
    }
    if ( op === "ralentir" ) {
      const inf = liste[i];
      if ( !inf ) return;
      const label = fmt("ATLAS.Corps.Ralentir", { nom: inf.nom });
      return this._apresJet(await jetSimple(actor, {
        label, score: actor.system.domaines.biologie.score, cle: "domaines.biologie", seuil: 120, seuilNom: loc("ATLAS.Corps.Dur"),
        effet: async r => [loc(r.reussi ? "ATLAS.Chat.InfectionRalentie" : "ATLAS.Chat.InfectionContinue")]
      }), label);
    }
  }

  /** Recharger une arme : une munition du même calibre, prise dans les poches (R38, R256). */
  static async #recharger(event, target) {
    const arme = this.actor.items.get(target.closest("[data-item-id]")?.dataset.itemId);
    if ( !arme ) return;
    const msg = await this.actor.recharger(arme);
    if ( msg ) this.direStatut(fmt("ATLAS.Statut.recharge", { arme: arme.name }), "ok");
  }

  /** La fin de mission (R255), après confirmation. */
  static async #finMission() {
    const ok = await DialogV2.confirm({
      window: { title: loc("ATLAS.FinMission.Bouton") },
      content: `<p>${fmt("ATLAS.FinMission.Confirmer", { nom: esc(this.actor.name) })}</p>`
    });
    if ( ok ) await this.actor.finDeMission();
  }

  /** Une perte de santé mentale à la main : violence, impuissance ou autre (R253). */
  static async #perteSM() {
    const familles = Object.entries(ATLAS.famillesSM).map(([k, l]) => `<option value="${k}"${k === "violence" ? " selected" : ""}>${loc(l)}</option>`).join("");
    const choix = await DialogV2.input({
      window: { title: loc("ATLAS.SM.PerteTitre") },
      content: `<div class="form-group"><label>${loc("ATLAS.SM.Famille")}</label><select name="famille">${familles}</select></div>
        <div class="form-group"><label>${loc("ATLAS.SM.Formule")}</label><input type="text" name="perte" value="1d4"></div>
        <div class="form-group"><label>${loc("ATLAS.SM.Raison")}</label><input type="text" name="raison" value=""></div>
        <p class="hint">${loc("ATLAS.SM.AidePerte")}</p>`
    });
    if ( choix?.perte ) await this.actor.perdreSM(choix.perte, choix.famille, choix.raison);
  }

  /** Retirer une fêlure (soignée à la base, R70). */
  static async #felure(event, target) {
    const k = target.dataset.felure;
    await this.actor.update({ "system.felures": this.actor.system.felures.filter(f => f !== k) });
  }

  /** Les touches de la fiche d'un objet choisi dans le sac. */
  static async #agirObjet(event, target) {
    const item = this.actor.items.get(target.dataset.itemId ?? this.#objet);
    if ( item ) return agirSurObjet(this, target.dataset.op, item);
  }
}

/** La fiche d'un coffre : une grille hors de la fiche de l'agent. On y glisse les objets depuis le sac. */
export class CoffreSheet extends HandlebarsApplicationMixin(ActorSheetV2) {
  static DEFAULT_OPTIONS = {
    classes: ["atlas", "fiche", "coffre", "minitel"],
    form: { submitOnChange: true },
    position: { width: 560, height: "auto" },
    window: { resizable: true },
    actions: {
      objet: CoffreSheet.#agirObjet,
      theme: CoffreSheet.#theme
    }
  };

  static PARTS = {
    fiche: { template: `${T}/coffre.hbs`, scrollable: [""] }
  };

  #objet = null;
  #statut = null;

  async _prepareContext(options) {
    const context = await super._prepareContext(options);
    const actor = this.actor;
    Object.assign(context, {
      actor, system: actor.system, isGM: game.user.isGM,
      plateau: plateau(actor, "coffre", this.#objet),
      horsGrille: horsGrille(actor),
      detail: detailObjet(actor.items.get(this.#objet))
    });
    return context;
  }

  _getHeaderControls() {
    const controls = super._getHeaderControls();
    controls.unshift({ icon: "fa-solid fa-palette", label: "ATLAS.Theme.changer", action: "theme" });
    return controls;
  }

  async _onFirstRender(context, options) {
    await super._onFirstRender(context, options);
    this.element.addEventListener("pointerdown", event => commencerGlisser(event, this));
  }

  async _onRender(context, options) {
    await super._onRender(context, options);
    poserTheme(this.element);
    this.direStatut(this.#statut);
  }

  choisirObjet(id) {
    this.#objet = id;
    this.render();
  }

  direStatut(texte) {
    this.#statut = texte;
    const el = this.element?.querySelector(".statut");
    if ( el ) el.textContent = texte ?? loc("ATLAS.Coffre.Aide");
  }

  static #theme() {
    return themeSuivant();
  }

  static async #agirObjet(event, target) {
    const item = this.actor.items.get(target.dataset.itemId ?? this.#objet);
    if ( item ) return agirSurObjet(this, target.dataset.op, item);
  }
}

/** La fiche de monstre, sur une seule page. */
export class MonstreSheet extends AtlasActorSheet {
  static DEFAULT_OPTIONS = {
    classes: ["monstre"],
    actions: { voir: MonstreSheet.#voir },
    position: { width: 640, height: 780 }
  };

  static PARTS = {
    fiche: { template: `${T}/monstre.hbs`, scrollable: [""] }
  };

  /** L'entité apparaît (R72) : une carte dans le chat, où chaque joueur lance Esprit pour son agent. */
  static async #voir() {
    const nom = this.actor.name, formule = this.actor.system.vue || "1d6";
    const content = await foundry.applications.handlebars.renderTemplate("systems/atlas/templates/chat/vue.hbs", {
      texte: fmt("ATLAS.SM.CarteVue", { nom: esc(nom), formule: esc(formule) })
    });
    return foundry.documents.ChatMessage.create({
      speaker: foundry.documents.ChatMessage.getSpeaker({ actor: this.actor }), content,
      flags: { atlas: { vue: { nom, formule } } }
    });
  }

  async _prepareContext(options) {
    const context = await super._prepareContext(options);
    const s = this.actor.system;
    Object.assign(context, {
      barres: [barre("pv", "ATLAS.PV", s.pv), barre("endurance", "ATLAS.Endurance", s.endurance)],
      categories: ATLAS.categories,
      typesDegats: ATLAS.typesDegats,
      portees: ATLAS.portees
    });
    return context;
  }
}

/** La fiche d'objet : arme, armure ou objet. */
export class ObjetSheet extends HandlebarsApplicationMixin(ItemSheetV2) {
  static DEFAULT_OPTIONS = {
    classes: ["atlas", "fiche", "objet"],
    form: { submitOnChange: true },
    position: { width: 520, height: "auto" },
    window: { resizable: true }
  };

  static PARTS = {
    fiche: { template: `${T}/objet.hbs` }
  };

  async _prepareContext(options) {
    const context = await super._prepareContext(options);
    const cases = lireForme(this.item.system.formeSac ?? this.item.system.forme);
    const [w, h] = dimensions(cases);
    Object.assign(context, {
      item: this.item, system: this.item.system, config: ATLAS,
      estArme: this.item.type === "arme", estArmure: this.item.type === "armure", estObjet: this.item.type === "objet",
      usages: ATLAS.usages,
      accessoires: Object.fromEntries(Object.entries(ATLAS.accessoires).map(([k, a]) => [k, a.label])),
      forme: { w, h, cases: cases.map(([x, y]) => ({ x: x + 1, y: y + 1 })) }
    });
    return context;
  }
}
