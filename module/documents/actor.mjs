import { ATLAS } from "../config.mjs";
import { CATEGORIES, effetZone, paliersFranchis, perteFatigue, pertesSaignements, progresse, risqueControle, saignementsGraves, seuilSurvie } from "../regles.mjs";
import { verifierPlace } from "../sac.mjs";
import { trouverPlace, versSac } from "./item.mjs";
import { annoncer } from "../annonce.mjs";

const { renderTemplate } = foundry.applications.handlebars;
const fmt = (k, d) => game.i18n.format(k, d);
const loc = k => game.i18n.localize(k);
const esc = s => foundry.utils.escapeHTML(String(s ?? ""));

/** Les valeurs de départ d'une catégorie, au format d'une mise à jour. */
function valeursCategorie(categorie) {
  const c = CATEGORIES[categorie];
  if ( !c ) return null;
  return {
    "system.pv.value": c.pv, "system.pv.max": c.pv,
    "system.esquive": c.esquive, "system.attaque": c.attaque, "system.degats": c.degats,
    "system.endurance.value": c.endurance, "system.endurance.max": c.endurance
  };
}

export default class AtlasActor extends foundry.documents.Actor {

  /** Un nouveau monstre reçoit les valeurs de sa catégorie ; un nouvel agent, son jeton lié. */
  async _preCreate(data, options, user) {
    const allowed = await super._preCreate(data, options, user);
    if ( allowed === false ) return false;
    if ( this.type === "monstre" ) {
      const sys = data.system ?? {};
      if ( sys.pv === undefined ) this.updateSource(valeursCategorie(this.system.categorie));
    }
    if ( this.type === "agent" ) {
      this.updateSource({ "prototypeToken.actorLink": true, "prototypeToken.disposition": CONST.TOKEN_DISPOSITIONS.FRIENDLY });
    }
  }

  /**
   * Changer la catégorie d'un monstre remplit ses valeurs de départ.
   * Un agent qui tombe à 0 PV commence ses jets de survie (R96, R99) ; quand il remonte, ils s'arrêtent.
   */
  async _preUpdate(changed, options, user) {
    const allowed = await super._preUpdate(changed, options, user);
    if ( allowed === false ) return false;
    const cat = foundry.utils.getProperty(changed, "system.categorie");
    if ( (this.type === "monstre") && cat && (cat !== this.system.categorie) ) {
      const v = valeursCategorie(cat);
      if ( v ) foundry.utils.mergeObject(changed, foundry.utils.expandObject(v));
    }
    if ( (this.type === "agent") && foundry.utils.hasProperty(changed, "system.sm.value") ) options.atlasSMAvant = this.system.sm.value;
    const pv = foundry.utils.getProperty(changed, "system.pv.value");
    if ( (this.type === "agent") && (pv !== undefined) ) {
      const avant = this.system.pv.value;
      if ( (avant > 0) && (pv <= 0) ) {
        const chutes = this.system.chutes ?? 0;
        foundry.utils.mergeObject(changed, { system: {
          chutes: Math.min(9, chutes + 1),
          survie: { actif: true, seuil: seuilSurvie(chutes), reussites: 0, echecs: 0 }
        } });
        options.atlasChute = true;
      }
      else if ( (avant <= 0) && (pv > 0) ) {
        foundry.utils.mergeObject(changed, { system: { survie: { actif: false, reussites: 0, echecs: 0 } } });
      }
    }
  }

  /** Les états du jeton suivent : inconscient à 0 PV, mort après trois échecs. Un sac plus petit : on range ce qui dépasse. */
  _onUpdate(changed, options, userId) {
    super._onUpdate(changed, options, userId);
    if ( game.user.id !== userId ) return;
    if ( foundry.utils.hasProperty(changed, "system.equipement") || foundry.utils.hasProperty(changed, "system.cols")
      || foundry.utils.hasProperty(changed, "system.rows") ) this.reranger();
    if ( this.type !== "agent" ) return;
    if ( options.atlasSMAvant !== undefined ) this.#apresPerteSM(options.atlasSMAvant);
    if ( foundry.utils.hasProperty(changed, "system.pv.value") || foundry.utils.hasProperty(changed, "system.survie") ) {
      const s = this.system;
      const inconscient = (s.pv.value <= 0) && !s.survie.mort;
      if ( this.statuses.has("unconscious") !== inconscient ) this.toggleStatusEffect("unconscious", { active: inconscient });
      if ( this.statuses.has("dead") !== s.survie.mort ) this.toggleStatusEffect("dead", { active: s.survie.mort });
    }
  }

  /** Après un changement de sac, de poches ou de coffre : ce qui ne tient plus va à la première place libre, sinon hors du sac. */
  async reranger() {
    const plateaux = this.system.plateaux ?? {};
    for ( const item of this.items ) {
      const o = versSac(item);
      const p = plateaux[o.lieu];
      if ( !o.lieu ) continue;
      const autres = this.items.filter(i => i.id !== item.id).map(i => versSac(i));
      if ( p && !verifierPlace(o, o.lieu, o.x, o.y, o.rot, p, autres) ) continue;
      const place = trouverPlace(this, { ...o, lieu: "" }, item.system.categorieSac);
      await item.update({ "system.rangement": place });
    }
  }

  /** La vitesse qui remplit la jauge de tour : un agent trop chargé va moins vite (R227). */
  get vitesse() {
    return this.system.vitesseJauge ?? this.system.vitesse ?? 30;
  }

  /** L'armure actuelle, pour encaisser les coups. */
  get armure() {
    return this.system.armure ?? 0;
  }

  /** Payer de l'endurance. Renvoie false (et prévient) s'il n'y en a pas assez. */
  async payerEndurance(cout, raison) {
    const e = this.system.endurance;
    if ( !e ) return true;
    if ( e.value < cout ) {
      ui.notifications.warn(game.i18n.format("ATLAS.Avis.PasAssezEndurance", { nom: this.name, cout, reste: e.value, raison }));
      return false;
    }
    await this.update({ "system.endurance.value": e.value - cout });
    return true;
  }

  /** Retirer une balle à une arme qui en utilise. */
  async utiliserBalle(arme) {
    const m = arme.system.munitions;
    if ( !m?.max ) return true;
    if ( m.value < 1 ) {
      ui.notifications.warn(game.i18n.format("ATLAS.Avis.PlusDeBalles", { arme: arme.name }));
      return false;
    }
    await arme.update({ "system.munitions.value": m.value - 1 });
    return true;
  }

  /**
   * Une blessure sur une zone du corps (R92) : l'état de la zone change, et l'effet se voit en jeu.
   * Assommé : sa jauge de tour retombe à 0. Il tombe : l'état « à terre ».
   * @param {string} zone
   * @param {boolean} grave
   * @returns {Promise<string>} L'effet (voir effetZone)
   */
  async blesser(zone, grave) {
    if ( this.type !== "agent" ) return grave ? "grave" : "leger";
    const { etat, effet } = effetZone(this.system.corps[zone], zone, grave);
    await this.update({ [`system.corps.${zone}`]: etat });
    if ( effet === "assomme" ) {
      for ( const c of game.combats?.active?.combatants ?? [] ) {
        if ( c.actor === this ) await c.update({ initiative: 0 });
      }
    }
    if ( effet === "tombe" ) await this.toggleStatusEffect("prone", { active: true });
    await this.testerControle(loc("ATLAS.SM.Declencheur.blessure"));
    return effet;
  }

  /**
   * Le matériel pour soigner : d'abord dans les poches ou en main (1 d'endurance), sinon dans le sac (4), R38.
   * @param {string} usage  bandage, garrot ou trousse
   * @returns {{item: Item, cout: number}|null}
   */
  trouverMateriel(usage) {
    const avec = this.items.filter(i => (i.type === "objet") && (i.system.usage === usage) && (i.system.quantite > 0));
    const proche = avec.find(i => i.system.rangement.lieu !== "sac");
    if ( proche ) return { item: proche, cout: 1 };
    const sac = avec.find(i => i.system.rangement.lieu === "sac");
    return sac ? { item: sac, cout: 4 } : null;
  }

  /** Utiliser n exemplaires d'un objet : la pile baisse, le dernier disparaît. */
  async consommer(item, n = 1) {
    const reste = (item.system.quantite ?? 1) - n;
    if ( reste > 0 ) return item.update({ "system.quantite": reste });
    return item.delete();
  }

  /**
   * Le début de son tour en combat : l'endurance revient, les saignements coûtent leurs PV (R102),
   * et un agent à terre est invité à faire son jet de survie.
   */
  async debutDeTour() {
    await this.recupererEndurance();
    if ( this.type !== "agent" ) return;
    const s = this.system;
    const lignes = [];
    if ( s.pv.value > 0 ) {
      const n = saignementsGraves(s.corps);
      let des = [], rolls = [];
      if ( n ) {
        const roll = await new foundry.dice.Roll(`${n}d6`).evaluate();
        des = roll.dice[0].results.map(r => r.result);
        rolls = [roll];
      }
      const pertes = pertesSaignements(s.corps, des);
      if ( pertes > 0 ) {
        const avant = s.pv.value, apres = Math.max(0, avant - pertes);
        await this.update({ "system.pv.value": apres });
        lignes.push(fmt("ATLAS.Chat.Saignements", { nom: foundry.utils.escapeHTML(this.name), pertes, avant, apres }));
        if ( apres === 0 ) lignes.push(fmt("ATLAS.Chat.ZeroPVAgent", { nom: foundry.utils.escapeHTML(this.name), seuil: this.system.survie.seuil }));
        return this.#annoncer(lignes, rolls, { icone: "fa-droplet", ton: "ko" });
      }
    }
    else if ( s.survie.actif && !s.survie.mort && !s.survie.stable ) {
      lignes.push(fmt("ATLAS.Chat.RappelSurvie", { nom: foundry.utils.escapeHTML(this.name), seuil: s.survie.seuil }));
      return this.#annoncer(lignes, [], { icone: "fa-heart-pulse", ton: "ko" });
    }
  }

  #annoncer(lignes, rolls = [], aspect = {}) {
    return annoncer(this, lignes, rolls, {}, aspect);
  }

  /* -------------------------------------------- */
  /*  Santé mentale (R70 à R77, R253, R254)       */
  /* -------------------------------------------- */

  /**
   * Perdre de la santé mentale. Après trois pertes de violence ou d'impuissance, l'agent s'endurcit :
   * ces pertes tombent à 1, et sa Présence perd 5 (R254). On ne s'endurcit jamais au surnaturel.
   * @param {number|string} perte   Un nombre ou une formule (2d6)
   * @param {string} [famille]      surnaturel, violence, impuissance ou autre
   * @param {string} [raison]       Ce qui l'a causée, pour la carte du chat
   */
  async perdreSM(perte, famille = "autre", raison = "") {
    if ( this.type !== "agent" ) return null;
    const rolls = [];
    let n = Number(perte);
    if ( Number.isNaN(n) ) {
      const roll = await new foundry.dice.Roll(String(perte)).evaluate();
      rolls.push(roll);
      n = roll.total;
    }
    const lignes = [];
    const update = {};
    if ( (famille === "violence") || (famille === "impuissance") ) {
      const deja = this.system.pertesSM[famille];
      if ( deja >= 3 ) {
        n = Math.min(n, 1);
        lignes.push(fmt("ATLAS.SM.Endurci", { famille: loc(ATLAS.famillesSM[famille]).toLowerCase() }));
      }
      update[`system.pertesSM.${famille}`] = deja + 1;
      if ( deja + 1 === 3 ) {
        update["system.caracs.presence"] = Math.max(0, this.system.caracs.presence - 5);
        lignes.push(fmt("ATLAS.SM.SEndurcit", { nom: esc(this.name), famille: loc(ATLAS.famillesSM[famille]).toLowerCase() }));
      }
    }
    const avant = this.system.sm.value, apres = Math.max(0, avant - Math.max(0, n));
    update["system.sm.value"] = apres;
    await this.#annoncer([fmt("ATLAS.SM.Perte", { nom: esc(this.name), n, avant, apres, raison: esc(raison) }), ...lignes], rolls, { icone: "fa-brain", ton: "sm" });
    await this.update(update);
    return n;
  }

  /** Après une perte : les paliers franchis donnent des fêlures, une grosse perte ou 0 déclenche une crise, et on peut perdre le contrôle. */
  async #apresPerteSM(avant) {
    const sm = this.system.sm, apres = sm.value;
    if ( apres >= avant ) return;
    for ( const palier of paliersFranchis(avant, apres, sm.max) ) await this.#nouvelleFelure(palier);
    if ( (apres === 0) || ((avant - apres) * 3 >= sm.max) ) await this.#proposerCrise(apres === 0);
    else await this.testerControle(loc("ATLAS.SM.Declencheur.perte"));
  }

  /** Une fêlure tirée au hasard parmi celles qu'il n'a pas encore ; trois au plus (R70). */
  async #nouvelleFelure(palier) {
    const deja = this.system.felures;
    if ( deja.length >= 3 ) return;
    const libres = Object.keys(ATLAS.felures).filter(k => !deja.includes(k));
    const roll = await new foundry.dice.Roll(`1d${libres.length}`).evaluate();
    const k = libres[roll.total - 1];
    await this.update({ "system.felures": [...deja, k] });
    await this.#annoncer([fmt("ATLAS.SM.Palier", { nom: esc(this.name), palier }),
      `<b>${loc(`ATLAS.Felure.${k}.nom`)}</b> : ${loc(`ATLAS.Felure.${k}.effet`)}`], [roll], { icone: "fa-burst", ton: "sm" });
  }

  /**
   * Un déclencheur (R70) : sous 50 % de santé mentale, 10 % de risque de perdre le contrôle ; sous 25 %, 25 %.
   * Sans contrôle, il fait ce que dit une de ses fêlures, tirée au hasard (R71).
   * @param {string} raison
   */
  async testerControle(raison = "") {
    if ( this.type !== "agent" ) return false;
    const risque = risqueControle(this.system.sm.value, this.system.sm.max);
    if ( !risque || (this.system.pv.value <= 0) ) return false;
    const roll = await new foundry.dice.Roll("1d100").evaluate();
    if ( roll.total > risque ) return false;
    const felures = this.system.felures;
    let texte = loc("ATLAS.SM.SansFelure");
    const rolls = [roll];
    if ( felures.length ) {
      const choix = await new foundry.dice.Roll(`1d${felures.length}`).evaluate();
      rolls.push(choix);
      const k = felures[choix.total - 1];
      texte = `<b>${loc(`ATLAS.Felure.${k}.nom`)}</b> : ${loc(`ATLAS.Felure.${k}.sansControle`)}`;
    }
    await this.#annoncer([fmt("ATLAS.SM.PerdControle", { nom: esc(this.name), raison: esc(raison), d: roll.total, risque }), texte], rolls, { icone: "fa-burst", ton: "sm" });
    return true;
  }

  /** La crise (R75, R76) : une carte avec un bouton, pour que le joueur de l'agent lance son jet. */
  async #proposerCrise(aZero) {
    const content = await renderTemplate("systems/atlas/templates/chat/crise.hbs", {
      texte: fmt(aZero ? "ATLAS.SM.CriseZero" : "ATLAS.SM.CriseChoc", { nom: esc(this.name) })
    });
    return foundry.documents.ChatMessage.create({
      speaker: foundry.documents.ChatMessage.getSpeaker({ actor: this }), content,
      flags: { atlas: { crise: { acteur: this.uuid } } }
    });
  }

  /* -------------------------------------------- */
  /*  Armes et fin de mission                     */
  /* -------------------------------------------- */

  /**
   * Recharger une arme (R38, R256) : une munition du même calibre, prise dans les poches seulement.
   * @param {Item} arme
   */
  async recharger(arme) {
    const m = arme.system.munitions;
    if ( !m?.max ) return null;
    const calibre = (arme.system.calibre ?? "").trim().toLowerCase();
    const munition = this.items.find(i => (i.type === "objet") && (i.system.categorie === "munition")
      && (i.system.rangement.lieu === "poches") && (i.system.quantite > 0)
      && ((i.system.calibre ?? "").trim().toLowerCase() === calibre));
    if ( !munition ) {
      ui.notifications.warn(fmt("ATLAS.Avis.PasDeMunition", { arme: arme.name, calibre: arme.system.calibre || "?" }));
      return null;
    }
    const cout = arme.system.coutRecharge ?? 2;
    if ( !(await this.payerEndurance(cout, fmt("ATLAS.Recharger", { arme: arme.name }))) ) return null;
    await this.consommer(munition);
    await arme.update({ "system.munitions.value": m.capacite ?? m.max });
    return this.#annoncer([fmt("ATLAS.Chat.Recharge", { nom: esc(this.name), arme: esc(arme.name), munition: esc(munition.name), cout, balles: m.capacite ?? m.max })], [], { icone: "fa-rotate" });
  }

  /**
   * La fin de mission (R19, R237, R255) : les talents et domaines cochés font leur jet de progression,
   * les chutes et les jets forcés repartent à zéro, et l'agent récupère ses PV, son endurance et sa fatigue.
   */
  async finDeMission() {
    if ( this.type !== "agent" ) return null;
    const s = this.system, update = {}, lignes = [], rolls = [];
    const lignesCochees = [
      ...Object.keys(ATLAS.talents).map(k => [`talents.${k}`, ATLAS.talents[k].label]),
      ...Object.keys(ATLAS.domaines).map(k => [`domaines.${k}`, ATLAS.domaines[k]])
    ].filter(([cle]) => foundry.utils.getProperty(s, `${cle}.coche`));
    for ( const [cle, label] of lignesCochees ) {
      const bonus = foundry.utils.getProperty(s, `${cle}.bonus`);
      const d = await new foundry.dice.Roll("1d100").evaluate();
      rolls.push(d);
      update[`system.${cle}.coche`] = false;
      if ( progresse(d.total, bonus) ) {
        const gain = await new foundry.dice.Roll("1d6").evaluate();
        rolls.push(gain);
        const nouveau = Math.min(50, bonus + gain.total);
        update[`system.${cle}.bonus`] = nouveau;
        lignes.push(fmt("ATLAS.FinMission.Monte", { talent: loc(label), d: d.total, seuil: 2 * bonus, gain: gain.total, bonus: nouveau }));
      }
      else lignes.push(fmt("ATLAS.FinMission.Reste", { talent: loc(label), d: d.total, seuil: 2 * bonus }));
    }
    if ( !lignesCochees.length ) lignes.push(loc("ATLAS.FinMission.RienCoche"));
    Object.assign(update, {
      "system.chutes": 0, "system.forcages": 0, "system.fatigue": 0,
      "system.pv.value": s.pv.max, "system.endurance.value": s.endurance.max,
      "system.survie": { actif: false, seuil: 80, reussites: 0, echecs: 0 }
    });
    await this.update(update);
    return this.#annoncer([`<b>${fmt("ATLAS.FinMission.Titre", { nom: esc(this.name) })}</b>`, ...lignes, loc("ATLAS.FinMission.Repos")], rolls, { icone: "fa-flag-checkered", ton: "ok" });
  }

  /** L'endurance qui revient au début de son tour, moins la fatigue. */
  async recupererEndurance() {
    const e = this.system.endurance;
    if ( !e ) return;
    const gain = Math.max(0, (e.recuperation ?? this.system.recuperation ?? 0) - perteFatigue(this.system.fatigue ?? 0));
    const valeur = Math.min(e.max, e.value + gain);
    if ( valeur !== e.value ) await this.update({ "system.endurance.value": valeur });
  }
}
