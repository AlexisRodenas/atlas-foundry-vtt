import { ATLAS } from "../config.mjs";
import { NIVEAU_MAX, apportsDuNiveau, effetsModules, manques, palierMax } from "../modules.mjs";
import { catalogue, donneesModule, tousLesModules } from "../catalogue.mjs";
import { maitrise } from "../regles.mjs";
import { annoncer } from "../annonce.mjs";
import { poserTheme } from "../theme.mjs";
import { poserCadre } from "./cadre.mjs";

const { ApplicationV2, HandlebarsApplicationMixin } = foundry.applications.api;
const loc = k => game.i18n.localize(k);
const fmt = (k, d) => game.i18n.format(k, d);
const esc = s => foundry.utils.escapeHTML(String(s ?? ""));

/**
 * Le passage de niveau (R110) : ce que donne le niveau suivant, avec seulement les modules que l'agent peut prendre.
 * Sans origine ni spécialité, la fenêtre fait d'abord le niveau 1 : l'origine, la spécialité et leurs modules.
 * En mode « ajout », elle ajoute un seul module, pour un agent déjà avancé ou un cadeau du MJ.
 */
export default class PassageNiveau extends HandlebarsApplicationMixin(ApplicationV2) {
  /**
   * @param {Actor} actor
   * @param {object} [options]
   * @param {"niveau"|"ajout"} [options.mode]
   */
  constructor(actor, { mode = "niveau", ...options } = {}) {
    super({ id: `atlas-${mode}-${actor.id}`, ...options });
    this.actor = actor;
    this.mode = mode;
  }

  static DEFAULT_OPTIONS = {
    classes: ["atlas", "minitel", "atlas-niveau"],
    tag: "form",
    position: { width: 620, height: "auto" },
    window: { resizable: true },
    form: { handler: PassageNiveau.#valider, submitOnChange: false, closeOnSubmit: false },
    actions: { fermer: PassageNiveau.#fermer }
  };

  static PARTS = {
    fiche: { template: "systems/atlas/templates/niveau.hbs", scrollable: [".pages"] }
  };

  /** Ouvrir la fenêtre d'un agent, ou la ramener devant si elle est déjà ouverte. */
  static ouvrir(actor, mode = "niveau") {
    const deja = foundry.applications.instances.get(`atlas-${mode}-${actor.id}`);
    return (deja ?? new PassageNiveau(actor, { mode })).render({ force: true });
  }

  /** Ce qui est choisi dans les listes : origine, specialite, origineModule, specialiteModule, auChoix, tout. */
  #choix = {};

  get title() {
    return fmt(this.mode === "ajout" ? "ATLAS.Module.AjouterTitre" : "ATLAS.NiveauPassage.Titre", { nom: this.actor.name });
  }

  /** Le niveau 1 reste à faire : l'agent n'a pas encore d'origine ou de spécialité. */
  get premier() {
    const s = this.actor.system;
    return (this.mode === "niveau") && (!s.origine || !s.specialite);
  }

  /** Tout ce qu'il faut pour remplir la fenêtre et pour valider. */
  async #plan() {
    const s = this.actor.system, cat = await catalogue(), tous = await tousLesModules();
    const parCle = new Map(tous.map(m => [m.cle, m]));
    const premier = this.premier;
    const niveau = (this.mode === "ajout") ? s.niveau : (premier ? s.niveau : s.niveau + 1);
    const apports = premier ? apportsDuNiveau(1) : (this.mode === "ajout") ? null : apportsDuNiveau(niveau);
    const c = this.#choix;
    const origine = cat.origine.get(premier ? (c.origine ?? s.origine) : s.origine) ?? null;
    const specialite = cat.specialite.get(premier ? (c.specialite ?? s.specialite) : s.specialite) ?? null;

    // Ce que l'agent a déjà, plus ce que ce niveau lui donne d'office : les conditions en tiennent compte
    const pris = new Set(s.modulesPris);
    const max = (this.mode === "niveau") && !premier && (s.niveau >= NIVEAU_MAX);
    const plan = { niveau, premier, max, origine, specialite, cat, parCle, apports, recus: [], choix: [] };
    if ( max ) return plan;
    const recevoir = (cle, source) => {
      const m = parCle.get(cle);
      if ( !m ) return;
      plan.recus.push({ m, source });
      pris.add(cle);
    };
    const agent = { caracs: s.caracs, modules: pris };

    if ( apports?.specialite === "depart" && specialite ) recevoir(specialite.signature, "specialite");
    if ( apports?.specialite === "sommet" && specialite ) recevoir(specialite.sommet, "specialite");
    const cleOrigine = apports?.origine && origine?.[apports.origine];
    if ( cleOrigine?.module ) recevoir(cleOrigine.module, "origine");

    /** Une liste à choisir : seulement ce que l'agent peut prendre, sauf si « tout montrer » est coché. */
    const choisir = (nom, source, candidats, palier, titre) => {
      const tout = !!c.tout;
      const options = candidats.map(m => ({ m, manque: manques(m, agent, { palier }) }))
        .filter(o => tout ? !o.manque.some(x => x.type === "deja") : !o.manque.length);
      plan.choix.push({ nom, source, titre, options, valeur: options.some(o => o.m.cle === c[nom]) ? c[nom] : "" });
    };
    if ( apports?.specialite === "liste" && specialite ) {
      choisir("specialiteModule", "specialite", specialite.liste.map(k => parCle.get(k)).filter(Boolean), 3,
        fmt("ATLAS.NiveauPassage.DeSaListe", { nom: specialite.nom }));
    }
    if ( cleOrigine && !cleOrigine.module ) {
      choisir("origineModule", "origine", tous, cleOrigine.palier, fmt("ATLAS.NiveauPassage.DeSonOrigine", { nom: origine.nom }));
    }
    choisir("auChoix", (this.mode === "ajout") ? "" : "choix", tous, apports?.auChoix ?? palierMax(s.niveau),
      loc(this.mode === "ajout" ? "ATLAS.Module.Ajouter" : "ATLAS.NiveauPassage.AuChoix"));
    return plan;
  }

  /** Le libellé d'un groupe dans une liste : liste ouverte et palier, maîtrises, liste d'une spécialité, école. */
  #groupe(m, cat) {
    if ( m.genre === "maitrise" ) return loc("ATLAS.Module.Genre.maitrise");
    if ( m.genre === "specialite" ) return fmt("ATLAS.NiveauPassage.GroupeListe", { nom: cat.specialite.get(m.specialite)?.nom ?? m.specialite });
    if ( m.genre === "pouvoir" ) return fmt("ATLAS.NiveauPassage.GroupePouvoir", { nom: cat.ecole.get(m.ecole)?.nom ?? (m.ecole || "?") });
    if ( m.genre === "origine" ) return fmt("ATLAS.NiveauPassage.GroupeOrigine", { nom: cat.origine.get(m.origine)?.nom ?? m.origine });
    return fmt("ATLAS.NiveauPassage.GroupeOuvert", { palier: ATLAS.paliers[m.palier] ?? m.palier });
  }

  /** Ce qui manque, en mots : « Force 50 », « Bagarreur », « palier II »… */
  #manqueEnMots(x, m, parCle) {
    switch ( x.type ) {
      case "carac": return `${loc(ATLAS.caracteristiques[x.cle])} ${x.min}`;
      case "module": return parCle.get(x.cle)?.nom ?? x.cle;
      case "palier": return `${loc("ATLAS.Module.PalierCourt")} ${ATLAS.paliers[m.palier]}`;
      default: return loc(`ATLAS.Module.Manque.${x.type}`);
    }
  }

  /** Un module montré en détail : son nom, son palier, ce qu'il demande, son texte. */
  #detail(m, parCle) {
    const infos = [`${loc("ATLAS.Module.PalierCourt")} ${ATLAS.paliers[m.palier] ?? m.palier}`];
    if ( m.evolutif ) infos.push(loc("ATLAS.Module.Evolutif"));
    if ( m.multiple ) infos.push(loc("ATLAS.Module.Multiple"));
    const demande = [...(m.demande?.modules ?? []).map(k => parCle.get(k)?.nom ?? k)];
    if ( m.demande?.carac ) demande.push(`${loc(ATLAS.caracteristiques[m.demande.carac])} ${m.demande.min}`);
    if ( demande.length ) infos.push(fmt("ATLAS.Module.Demande", { liste: demande.join(", ") }));
    return { nom: m.nom, infos: infos.join(" · "), description: m.description };
  }

  async _prepareContext(options) {
    const context = await super._prepareContext(options);
    const s = this.actor.system;
    const plan = await this.#plan();
    const { cat, parCle } = plan;
    const etapes = [];

    if ( plan.premier ) {
      const o = plan.origine, sp = plan.specialite;
      etapes.push({
        titre: loc("ATLAS.Module.Origine"),
        select: { name: "origine", vide: true, groupes: [{ options: cat.origines.map(x => ({ value: x.cle, label: x.nom, selected: x.cle === o?.cle })) }] },
        lignes: o ? [
          `<b>${loc("ATLAS.Module.Bonus")}</b> : ${o.bonus} <small>${loc("ATLAS.NiveauPassage.BonusMain")}</small>`,
          `<b>${loc("ATLAS.Module.Faiblesse")}</b> : ${o.faiblesse}`
        ] : []
      });
      etapes.push({
        titre: loc("ATLAS.Module.Specialite"),
        select: { name: "specialite", vide: true, groupes: [{ options: cat.specialites.map(x => ({ value: x.cle, label: x.nom, selected: x.cle === sp?.cle })) }] },
        lignes: sp ? [
          `<i>${sp.resume}</i>`,
          `<b>${loc("ATLAS.Module.Depart")}</b> : ${sp.depart.texte} <small>${loc("ATLAS.NiveauPassage.DepartAuto")}</small>`
        ] : []
      });
    }

    for ( const r of plan.recus ) {
      const titre = (r.source === "origine") ? fmt("ATLAS.NiveauPassage.DeSonOrigine", { nom: plan.origine?.nom })
        : fmt(r.m.role === "sommet" ? "ATLAS.NiveauPassage.Sommet" : "ATLAS.NiveauPassage.Signature", { nom: plan.specialite?.nom });
      etapes.push({ titre, module: this.#detail(r.m, parCle) });
    }

    for ( const ch of plan.choix ) {
      const groupes = new Map();
      for ( const { m, manque } of ch.options ) {
        const g = this.#groupe(m, cat);
        if ( !groupes.has(g) ) groupes.set(g, []);
        const manqueTexte = manque.map(x => this.#manqueEnMots(x, m, parCle)).join(", ");
        const label = `${m.nom}${m.rang ? ` (${fmt("ATLAS.Module.Rang", { n: m.rang })})` : ""}${manqueTexte ? ` [${fmt("ATLAS.NiveauPassage.Manque", { liste: manqueTexte })}]` : ""}`;
        groupes.get(g).push({ value: m.cle, label, selected: m.cle === ch.valeur });
      }
      const choisi = parCle.get(ch.valeur);
      etapes.push({
        titre: ch.titre,
        select: { name: ch.nom, vide: true, groupes: [...groupes].map(([label, opts]) => ({ label, options: opts })) },
        lignes: ch.options.length ? [] : [loc("ATLAS.NiveauPassage.RienAPrendre")],
        module: choisi ? this.#detail(choisi, parCle) : null
      });
    }

    // Ce qui change avec le niveau : PV, santé mentale, maîtrise, modules évolutifs (R113)
    const resume = [];
    if ( (this.mode === "niveau") && !plan.premier && !plan.max ) {
      const coriace = effetsModules(this.actor.items.filter(i => i.type === "module").map(i => i.system)).pvParNiveau;
      const gainPV = 1 + Math.floor(s.caracs.constitution / 20) + coriace;
      resume.push({ label: loc("ATLAS.PV"), valeur: `${s.pv.max} → ${s.pv.max + gainPV}` });
      resume.push({ label: loc("ATLAS.SanteMentale"), valeur: `${s.sm.max} → ${s.sm.max + 1}` });
      if ( maitrise(plan.niveau) !== s.maitrise ) resume.push({ label: loc("ATLAS.Maitrise"), valeur: `+${s.maitrise} → +${maitrise(plan.niveau)}` });
      if ( [4, 7].includes(plan.niveau) ) resume.push({ label: loc("ATLAS.Module.Evolutifs"), valeur: loc("ATLAS.NiveauPassage.Grandissent") });
    }

    Object.assign(context, {
      actor: this.actor, etapes, resume, tout: !!this.#choix.tout, max: plan.max,
      bandeau: (this.mode === "ajout") ? loc("ATLAS.Module.Ajouter")
        : plan.max ? loc("ATLAS.NiveauPassage.Max")
        : plan.premier ? loc("ATLAS.NiveauPassage.Premier") : fmt("ATLAS.NiveauPassage.Passer", { n: plan.niveau }),
      aide: loc(plan.max ? "ATLAS.NiveauPassage.AideMax" : plan.premier ? "ATLAS.NiveauPassage.AidePremier"
        : this.#choix.tout ? "ATLAS.NiveauPassage.AideToutCoche" : "ATLAS.NiveauPassage.AideTout"),
      bouton: loc(this.mode === "ajout" ? "ATLAS.Module.AjouterBouton" : "ATLAS.NiveauPassage.Valider")
    });
    return context;
  }

  async _onFirstRender(context, options) {
    await super._onFirstRender(context, options);
    poserCadre(this.element);
  }

  async _onRender(context, options) {
    await super._onRender(context, options);
    poserTheme(this.element);
  }

  /** Une liste change : on garde le choix et on redessine (les modules possibles en dépendent). */
  _onChangeForm(formConfig, event) {
    super._onChangeForm(formConfig, event);
    const el = event.target;
    if ( !el?.name ) return;
    this.#choix[el.name] = (el.type === "checkbox") ? el.checked : el.value;
    if ( el.name === "origine" ) delete this.#choix.origineModule;
    this.render();
  }

  static #fermer() {
    return this.close();
  }

  /** Valider : créer les modules, appliquer le départ de la spécialité, monter le niveau, annoncer dans le chat. */
  static async #valider(event, form, formData) {
    const actor = this.actor, s = actor.system;
    Object.assign(this.#choix, Object.fromEntries(Object.entries(formData.object).filter(([k]) => k !== "tout")));
    const plan = await this.#plan();
    if ( plan.max ) return ui.notifications.warn(loc("ATLAS.NiveauPassage.Max"));
    if ( plan.premier && (!plan.origine || !plan.specialite) ) return ui.notifications.warn(loc("ATLAS.NiveauPassage.ChoisirOrigine"));

    // Chaque liste doit avoir un choix, s'il y avait quelque chose à prendre ; pas deux fois le même module
    const choisis = [];
    for ( const ch of plan.choix ) {
      const m = plan.parCle.get(ch.valeur);
      if ( !m ) {
        if ( ch.options.length ) return ui.notifications.warn(fmt("ATLAS.NiveauPassage.Choisir", { titre: ch.titre }));
        continue;
      }
      choisis.push({ m, source: ch.source });
    }
    const tous = [...plan.recus, ...choisis];
    const cles = tous.filter(x => !x.m.multiple).map(x => x.m.cle);
    if ( new Set(cles).size !== cles.length ) return ui.notifications.warn(loc("ATLAS.NiveauPassage.Doublon"));

    // Les maximums d'avant, pour ajouter aux valeurs actuelles ce que le niveau et les modules (Coriace) donnent
    const avant = { pv: s.pv.max, sm: s.sm.max };
    const items = await Promise.all(tous.map(x => donneesModule(x.m, x.source, plan.premier ? 1 : plan.niveau)));
    if ( items.length ) await actor.createEmbeddedDocuments("Item", items);

    // Le niveau, l'origine et la spécialité ; au niveau 1, le départ : deux familles, une réaction, +5 à trois talents (R119)
    const maj = {};
    if ( plan.premier ) {
      Object.assign(maj, { "system.origine": plan.origine.cle, "system.specialite": plan.specialite.cle });
      const d = plan.specialite.depart;
      maj["system.familles"] = [...new Set([...s.familles, ...d.familles])];
      maj["system.reactions"] = [...new Set([...s.reactions, d.reaction].filter(Boolean))];
      for ( const k of d.talents ) {
        const groupe = (k in ATLAS.talents) ? "talents" : "domaines";
        maj[`system.${groupe}.${k}.bonus`] = Math.min(100, (s[groupe][k]?.bonus ?? 0) + 5);
      }
    }
    else if ( this.mode === "niveau" ) maj["system.niveau"] = plan.niveau;
    if ( !foundry.utils.isEmpty(maj) ) await actor.update(maj);

    // Les PV et la santé mentale gagnés s'ajoutent aussi à la valeur actuelle (R30, R31)
    const apres = actor.system;
    const gains = { pv: apres.pv.max - avant.pv, sm: apres.sm.max - avant.sm };
    if ( (gains.pv > 0) || (gains.sm > 0) ) {
      await actor.update({
        "system.pv.value": apres.pv.value + Math.max(0, gains.pv),
        "system.sm.value": apres.sm.value + Math.max(0, gains.sm)
      });
    }

    const noms = tous.map(x => esc(x.m.nom)).join(", ");
    let texte;
    if ( this.mode === "ajout" ) texte = fmt("ATLAS.Chat.ModuleAjoute", { nom: esc(actor.name), modules: noms });
    else if ( plan.premier ) {
      texte = fmt("ATLAS.Chat.Premier", { nom: esc(actor.name), origine: esc(plan.origine.nom), specialite: esc(plan.specialite.nom), modules: noms });
    }
    else texte = fmt("ATLAS.Chat.Niveau", { nom: esc(actor.name), n: plan.niveau, modules: noms || "—" });
    await annoncer(actor, texte, [], {}, { icone: "fa-angles-up", ton: "ok" });
    return this.close();
  }
}
