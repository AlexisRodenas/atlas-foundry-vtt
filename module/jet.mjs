import { ATLAS } from "./config.mjs";
import { ASPECTS_LIBRES, DIFFICULTES, COUTS_ATTAQUE, ZONES, chanceReussite, coutForcer, desPortee, formuleJet, lireJet, lireSurvie, malusFatigue, usageLibre } from "./regles.mjs";
import { classeTheme } from "./theme.mjs";
import { catalogue, cleModule } from "./catalogue.mjs";
import { analyser, attaquePouvoir, lireCout, prixAuChoix, prixUnitaire, ressourceDe, texteSeul } from "./modules.mjs";

const { renderTemplate } = foundry.applications.handlebars;
const { DialogV2 } = foundry.applications.api;
const loc = k => game.i18n.localize(k);
const fmt = (k, d) => game.i18n.format(k, d);
const esc = s => foundry.utils.escapeHTML(String(s ?? ""));

/** Le dernier jet de chaque acteur sur ce poste, pour la touche RÉPÉTITION : ce qu'on a lancé et les choix de la fenêtre. */
const derniers = new Map();

/** Les textes et la couleur d'un résultat. */
function verdict({ reussi, extreme }, { attaque = false, cible = true } = {}) {
  const cle = extreme ?? (reussi ? "reussi" : "rate");
  let texte = loc(`ATLAS.Resultat.${cle}`);
  if ( attaque && !extreme && cible ) texte = loc(reussi ? "ATLAS.Resultat.touche" : "ATLAS.Resultat.manque");
  const classe = extreme ?? (reussi ? "reussi" : "rate");
  return { texte, classe };
}

/** Le détail des dés : le d100, puis les d10 d'avantage ou de désavantage. */
function detailDes(roll) {
  const [d100, ...autres] = roll.dice;
  return {
    d100: d100.total,
    d10: autres.flatMap(d => d.results.map(r => r.result))
  };
}

/** La jauge d'une carte : le total et le nombre à dépasser, en % d'une échelle de 0 à 200. */
const jaugeCarte = (total, seuil) => ({
  pct: Math.max(0, Math.min(100, total / 2)), seuil: (seuil === null) ? null : Math.max(0, Math.min(100, seuil / 2))
});

/* -------------------------------------------- */
/*  Le prix d'un pouvoir (R123)                 */
/* -------------------------------------------- */

/** « 3 d'endurance + 2 de santé mentale ». */
export const ecrirePrix = prix => prix.map(p => fmt(ATLAS.ressources[p.ressource], { n: p.n })).join(" + ");

/**
 * Payer un prix en PV, en santé mentale ou en endurance. Rien n'est payé s'il manque quelque chose.
 * Payer en santé mentale compte comme une perte (R123) ; payer ses derniers PV demande de confirmer.
 * @param {Actor} actor
 * @param {{ressource: string, n: number}[]} prix
 * @param {string} raison
 * @returns {Promise<boolean>}
 */
export async function payer(actor, prix, raison) {
  const total = {};
  for ( const { ressource, n } of prix ) total[ressource] = (total[ressource] ?? 0) + n;
  const s = actor.system;
  for ( const [r, n] of Object.entries(total) ) {
    if ( (s[r]?.value ?? 0) < n ) {
      ui.notifications.warn(fmt("ATLAS.Avis.PasAssez", { nom: actor.name, prix: ecrirePrix([{ ressource: r, n }]), raison, reste: s[r]?.value ?? 0 }));
      return false;
    }
  }
  if ( total.pv && (total.pv >= s.pv.value) ) {
    const ok = await DialogV2.confirm({
      window: { title: raison }, classes: ["atlas", "atlas-fenetre", classeTheme()],
      content: `<div class="atlas-fenetre-jet"><p class="alerte">${fmt("ATLAS.Prix.DerniersPV", { n: total.pv })}</p></div>`
    });
    if ( !ok ) return false;
  }
  if ( total.endurance && !(await actor.payerEndurance(total.endurance, raison)) ) return false;
  if ( total.pv ) await actor.update({ "system.pv.value": actor.system.pv.value - total.pv });
  if ( total.sm ) await actor.perdreSM(total.sm, "autre", raison);
  return true;
}

/**
 * Ce que l'état de l'agent change à ses jets : sonné (1 dé de désavantage), santé mentale sous 25 % (2 dés, R70),
 * membres cassés (à lui de voir).
 */
function etatAgent(actor) {
  const corps = actor?.type === "agent" ? actor.system.corps : null;
  const alertes = [];
  if ( !corps ) return { sonne: false, malus: 0, alertes };
  const sm = actor.system.sm;
  const malus = (sm.max && ((100 * sm.value) / sm.max < 25)) ? 2 : 0;
  if ( malus ) alertes.push(loc("ATLAS.Jet.AlerteSM"));
  for ( const z of ZONES ) {
    const e = corps[z];
    if ( e.fracture && z.startsWith("bras") ) alertes.push(fmt("ATLAS.Jet.AlerteBras", { zone: loc(ATLAS.zones[z].label) }));
    if ( e.fracture && z.startsWith("jambe") ) alertes.push(fmt("ATLAS.Jet.AlerteJambe", { zone: loc(ATLAS.zones[z].label) }));
  }
  return { sonne: corps.tete.sonne, malus, alertes };
}

/** Une liste de valeurs pour un champ à flèches : [valeur, libellé]. */
const liste = (entrees) => JSON.stringify(entrees.map(([v, l]) => [String(v), l]));

/**
 * La fenêtre avant un jet, comme un écran de Minitel : chaque champ change avec ◄ ►, et la fenêtre
 * montre la formule et les chances de réussite.
 * @param {object} o
 * @param {string} o.titre
 * @param {number} o.score
 * @param {Actor} [o.actor]
 * @param {boolean} [o.attaque]   Une attaque : le type d'attaque et la zone visée, contre l'Esquive de la cible
 * @param {object} [o.cible]      {nom, esquive}
 * @param {number} [o.seuil]      Un seuil imposé (jet de survie, soin dur) : pas de choix de difficulté
 * @param {string} [o.seuilNom]
 * @param {string} [o.detail]     D'où vient le score
 * @param {string} [o.cout]       Le coût en endurance, déjà écrit
 * @returns {Promise<object|null>} Les choix, ou null si on ferme la fenêtre.
 */
export async function fenetreJet({ titre, score, actor, attaque = false, cible = null, seuil = null, seuilNom = "", detail = "", cout = "",
  malusDes = 0, alertesEnPlus = [], sansType = false }) {
  const fatigue = malusFatigue(actor?.system?.fatigue ?? 0);
  const etat = etatAgent(actor);
  const sonne = etat.sonne, malus = etat.malus + malusDes, alertes = [...etat.alertes, ...alertesEnPlus];
  const champs = [];
  if ( attaque && !sansType ) {
    champs.push({ k: "typeAttaque", label: loc("ATLAS.Attaque.titre"), valeur: "normale",
      valeurs: liste(Object.entries(ATLAS.attaques).map(([k, l]) => [k, loc(l)])) });
  }
  else if ( seuil === null ) {
    champs.push({ k: "difficulte", label: loc("ATLAS.Difficulte.titre"), valeur: "normal",
      valeurs: liste(Object.entries(ATLAS.difficultes).map(([k, l]) => [k, loc(l)])) });
  }
  champs.push({ k: "avantages", label: loc("ATLAS.Jet.Avantages"), aide: "ATLAS.Jet.AideAvantages", valeur: "0", borne: true,
    valeurs: liste([-3, -2, -1, 0, 1, 2, 3].map(n => [n, n === 0 ? loc("ATLAS.Jet.Aucun") : fmt(n > 0 ? "ATLAS.Jet.NAvantages" : "ATLAS.Jet.NDesavantages", { n: Math.abs(n) })])) });
  if ( attaque ) {
    champs.push({ k: "viser", label: loc("ATLAS.Jet.Viser"), valeur: "aucune",
      valeurs: liste(Object.entries(ATLAS.visees).map(([k, v]) => [k, v.des ? `${loc(v.label)} · −${v.des}D10` : loc(v.label)])) });
  }
  champs.push({ k: "modif", label: loc("ATLAS.Jet.Modificateur"), valeur: "0", borne: true,
    valeurs: liste(Array.from({ length: 21 }, (_, i) => (i - 10) * 5).map(n => [n, n === 0 ? loc("ATLAS.Jet.Aucun") : (n > 0 ? `+${n}` : `−${-n}`)])) });
  champs.push({ k: "secret", label: loc("ATLAS.Jet.Mode"), valeur: "0",
    valeurs: liste([[0, loc("ATLAS.Jet.Public")], [1, loc("ATLAS.Jet.Secret")]]) });

  const content = await renderTemplate("systems/atlas/templates/fenetre-jet.hbs", {
    score, detail, attaque, cible, seuil, seuilNom, cout, fatigue, sonne, alertes, champs
  });
  const choix = await DialogV2.input({
    window: { title: titre, icon: "fa-solid fa-dice-d20" },
    classes: ["atlas", "atlas-fenetre", classeTheme()],
    position: { width: 460 },
    content,
    ok: { label: "ATLAS.Jet.Lancer", icon: "fa-solid fa-dice" },
    render: (event, dialog) => brancherFenetre(dialog.element, { score, attaque, cible, seuil, fatigue, sonne, malus })
  });
  if ( !choix ) return null;
  return {
    difficulte: choix.difficulte ?? "normal",
    typeAttaque: choix.typeAttaque ?? "normale",
    avantages: Number(choix.avantages) || 0,
    viser: choix.viser ?? "aucune",
    modif: Number(choix.modif) || 0,
    secret: String(choix.secret) === "1"
  };
}

/** Les dés et le modificateur d'un jet, une fois l'état de l'agent compté. */
function calculerJet(choix, { fatigue = 0, sonne = false, attaque = false, malus = 0 } = {}) {
  const viser = attaque ? (ATLAS.visees[choix.viser]?.des ?? 0) : 0;
  const des = Math.max(-3, Math.min(3, choix.avantages - viser - (sonne ? 1 : 0) - malus));
  return { des, modif: choix.modif + fatigue };
}

/** Les flèches de la fenêtre de jet, la formule et les chances, mises à jour à chaque changement. */
function brancherFenetre(root, { score, attaque, cible, seuil, fatigue, sonne, malus = 0 }) {
  const zone = root?.querySelector(".atlas-fenetre-jet");
  if ( !zone ) return;
  const lire = k => zone.querySelector(`input[name="${k}"]`)?.value;
  const maj = () => {
    for ( const champ of zone.querySelectorAll(".champ.pas") ) {
      const valeurs = JSON.parse(champ.dataset.valeurs);
      const v = champ.querySelector("input").value;
      champ.querySelector("b").textContent = valeurs.find(([k]) => k === v)?.[1] ?? v;
    }
    const choix = { avantages: Number(lire("avantages")) || 0, modif: Number(lire("modif")) || 0, viser: lire("viser") ?? "aucune" };
    const { des, modif } = calculerJet(choix, { fatigue, sonne, attaque, malus });
    const contre = attaque ? (cible?.esquive ?? null) : (seuil ?? DIFFICULTES[lire("difficulte")] ?? 100);
    zone.querySelector(".formule").textContent = formuleJet(score, des, modif).replace(/ - /g, " − ")
      + (contre === null ? "" : ` ${loc("ATLAS.Jet.Contre")} ${contre}`);
    zone.querySelector(".chance").textContent = (contre === null) ? loc("ATLAS.Jet.ChanceInconnue")
      : fmt("ATLAS.Jet.Chance", { n: chanceReussite(score, des, modif, contre) });
  };
  const pas = (champ, sens) => {
    const valeurs = JSON.parse(champ.dataset.valeurs);
    const input = champ.querySelector("input");
    const i = valeurs.findIndex(([k]) => k === input.value);
    let j = i + sens;
    if ( champ.dataset.borne ) j = Math.max(0, Math.min(valeurs.length - 1, j));
    else j = (j + valeurs.length) % valeurs.length;
    input.value = valeurs[j][0];
    maj();
  };
  zone.addEventListener("click", event => {
    const b = event.target.closest("[data-pas]");
    if ( !b ) return;
    event.preventDefault();
    pas(b.closest(".champ"), Number(b.dataset.pas));
  });
  zone.addEventListener("keydown", event => {
    const champ = event.target.closest(".champ.pas");
    if ( !champ || !["ArrowLeft", "ArrowRight"].includes(event.key) ) return;
    event.preventDefault();
    event.stopPropagation();
    pas(champ, event.key === "ArrowLeft" ? -1 : 1);
  });
  maj();
}

/** Envoyer une carte dans le chat : publique, ou secrète pour le MJ (R5). */
function envoyer(actor, { content, rolls, flags = {}, secret = false }) {
  return foundry.documents.ChatMessage.create({
    speaker: foundry.documents.ChatMessage.getSpeaker({ actor }),
    content, rolls, flags: { atlas: flags }, sound: CONFIG.sounds.dice
  }, secret ? { messageMode: "blind" } : {});
}

/** Un agent sonné ne l'est plus après son jet. */
async function finSonne(actor, sonne, notes) {
  if ( !sonne ) return;
  await actor.update({ "system.corps.tete.sonne": false });
  notes.push(loc("ATLAS.Chat.PlusSonne"));
}

/**
 * Un jet de caractéristique, de talent ou de domaine : 1d100 + score, il faut dépasser la difficulté.
 * Un talent ou un domaine réussi est coché (une fois par mission).
 * @param {Actor} actor
 * @param {object} o
 * @param {string} o.label     Ce qu'on lance, déjà traduit
 * @param {number} o.score     Caractéristique + bonus
 * @param {string} [o.cle]     « talents.discretion » ou « domaines.biologie », pour cocher
 * @param {number} [o.seuil]   Un seuil imposé (soin dur, réparation), sinon on choisit la difficulté
 * @param {string} [o.seuilNom]
 * @param {number} [o.cout]    L'endurance à payer avant de lancer (soigner : 3)
 * @param {Function} [o.effet] Ce que fait le résultat : async (resultat, roll) => lignes à ajouter à la carte
 * @param {object} [o.choix]   Les choix de la fenêtre de jet, pour lancer sans l'ouvrir
 */
export async function jetSimple(actor, { label, score, cle = null, seuil = null, seuilNom = "", cout = 0, prix = null, notes: notesFixes = [], genre = "", effet = null, choix = null, force = false }) {
  const fatigue = malusFatigue(actor.system.fatigue ?? 0);
  const { sonne, malus } = etatAgent(actor);
  choix ??= await fenetreJet({
    titre: label, score, actor, seuil, seuilNom,
    cout: prix ? ecrirePrix(prix) : cout ? fmt("ATLAS.Jet.Cout", { n: cout }) : ""
  });
  if ( !choix ) return null;
  derniers.set(actor.uuid, { label, relance: () => jetSimple(actor, { label, score, cle, seuil, seuilNom, cout, prix, notes: notesFixes, genre, effet, choix }) });
  if ( prix && !(await payer(actor, prix, label)) ) return null;
  if ( cout && !(await actor.payerEndurance(cout, label)) ) return null;

  const { des, modif } = calculerJet(choix, { fatigue, sonne, malus });
  const roll = await new foundry.dice.Roll(formuleJet(score, des, modif)).evaluate();
  const contre = seuil ?? DIFFICULTES[choix.difficulte] ?? 100;
  const { d100, d10 } = detailDes(roll);
  const resultat = lireJet(d100, roll.total, contre);
  const v = verdict(resultat);

  const notes = [...notesFixes];
  let coche = false;
  if ( resultat.reussi && cle && !foundry.utils.getProperty(actor.system, `${cle}.coche`) ) {
    await actor.update({ [`system.${cle}.coche`]: true });
    coche = true;
  }
  if ( sonne ) notes.unshift(loc("ATLAS.Chat.Sonne"));
  if ( malus ) notes.unshift(loc("ATLAS.Chat.MalusSM"));
  if ( force ) notes.unshift(loc("ATLAS.Chat.Force"));
  if ( effet ) notes.push(...((await effet(resultat, roll)) ?? []));
  await finSonne(actor, sonne, notes);

  // Un jet raté se force une fois (R6), sauf un jet qui fait autre chose qu'un simple test.
  const peutForcer = !resultat.reussi && !force && !effet && (actor.type === "agent");

  const content = await renderTemplate("systems/atlas/templates/chat/jet.hbs", {
    label, score, total: roll.total, d100, d10, modif, des, genre, jauge: jaugeCarte(roll.total, contre), contre,
    difficulte: seuil !== null ? `${seuilNom || loc("ATLAS.Jet.Seuil")} (${seuil})` : loc(ATLAS.difficultes[choix.difficulte] ?? "ATLAS.Difficulte.normal"),
    verdict: v, coche, notes, peutForcer
  });
  const flags = { resultat: { ...v, secret: choix.secret } };
  if ( peutForcer ) flags.jet = { acteur: actor.uuid, label, score, cle, seuil, seuilNom, choix, genre };
  return envoyer(actor, { content, rolls: [roll], flags, secret: choix.secret });
}

/**
 * Le jet de survie d'un agent à 0 PV (R96) : Constitution contre 80, plus 10 par chute déjà subie.
 * Trois réussites : stable. Trois échecs : mort. 96 à 100 : debout à 1 PV. 1 à 5 : deux échecs.
 */
export async function jetSurvie(actor, { choix = null } = {}) {
  const s = actor.system.survie;
  if ( !s?.actif || s.mort || s.stable ) return null;
  const label = loc("ATLAS.Corps.JetSurvie");
  const score = actor.system.caracs.constitution;
  return jetSimple(actor, {
    label, score, seuil: s.seuil, seuilNom: loc("ATLAS.Corps.Survie"), choix,
    effet: async (resultat, roll) => {
      const nom = esc(actor.name);
      const s = actor.system.survie;
      if ( !s.actif || s.mort || s.stable ) return [loc("ATLAS.Chat.PasDeSurvie")];
      const r = lireSurvie(roll.dice[0].total, roll.total, s.seuil);
      if ( r.releve ) {
        await actor.update({ "system.pv.value": 1 });
        return [fmt("ATLAS.Chat.SeReleve", { nom })];
      }
      const reussites = Math.min(3, s.reussites + r.reussites), echecs = Math.min(3, s.echecs + r.echecs);
      await actor.update({ "system.survie.reussites": reussites, "system.survie.echecs": echecs });
      const lignes = [fmt("ATLAS.Chat.Survie", { ok: "■".repeat(reussites) + "□".repeat(3 - reussites), ko: "■".repeat(echecs) + "□".repeat(3 - echecs) })];
      if ( r.echecs === 2 ) lignes.push(loc("ATLAS.Chat.DeuxEchecs"));
      if ( echecs >= 3 ) lignes.push(fmt("ATLAS.Chat.Mort", { nom }));
      else if ( reussites >= 3 ) lignes.push(fmt("ATLAS.Chat.Stable", { nom }));
      return lignes;
    }
  });
}

/**
 * Une attaque, avec une arme ou l'attaque d'un monstre, contre la cible visée.
 * 1d100 + Force (mêlée) ou Agilité (tir) + maîtrise, contre l'Esquive de la cible.
 * @param {Actor} actor
 * @param {Item|null} arme  Null pour l'attaque principale d'un monstre
 * @param {object} [o]
 * @param {object} [o.choix] Les choix de la fenêtre de jet, pour lancer sans l'ouvrir
 * @param {object} [o.pouvoir] Un pouvoir qui attaque (R124) : nom, prix, formule, typeDegats, distance, bruit, zone, notes
 */
export async function attaquer(actor, arme = null, { choix = null, pouvoir = null } = {}) {
  const sys = actor.system;
  const melee = !pouvoir && ((arme ? arme.system.portee : sys.portee) === "melee");
  let score;
  if ( pouvoir ) score = sys.caracs.esprit + sys.maitrise;
  else if ( actor.type === "agent" ) {
    const carac = melee ? sys.caracs.force : sys.caracs.agilite;
    const maitrise = arme && sys.familles.has(arme.system.famille) ? sys.maitrise : 0;
    score = carac + maitrise;
  }
  else score = sys.attaque;

  const jeton = game.user.targets.first() ?? null;
  const cible = jeton?.actor ?? null;
  const esquive = cible?.system?.esquive ?? null;
  const nomArme = pouvoir?.nom ?? arme?.name ?? loc("ATLAS.Monstre.attaque");
  const fatigue = malusFatigue(sys.fatigue ?? 0);
  const { sonne, malus: malusEtat } = etatAgent(actor);

  // La portée (R252) : jusqu'au double, 1 dé de désavantage ; au-delà, impossible.
  let malusPortee = 0;
  const alertesPortee = [];
  const portee = pouvoir ? (pouvoir.distance ?? 0) : (arme?.system.portee === "distance") ? (arme.system.distance ?? 0) : 0;
  const distance = portee ? distanceCases(actor, jeton) : null;
  if ( distance !== null ) {
    const d = desPortee(distance, portee);
    if ( d === null ) {
      ui.notifications.warn(fmt("ATLAS.Avis.TropLoin", { arme: nomArme, distance, portee }));
      return null;
    }
    malusPortee = d;
    if ( d ) alertesPortee.push(fmt("ATLAS.Jet.AlertePortee", { distance, portee }));
  }
  const malus = malusEtat + malusPortee;
  choix ??= await fenetreJet({
    titre: fmt("ATLAS.Jet.TitreAttaque", { arme: nomArme }), score, actor, attaque: true,
    cible: cible ? { nom: jeton.name, esquive } : null, malusDes: malusPortee, alertesEnPlus: alertesPortee,
    sansType: !!pouvoir, cout: pouvoir?.prix?.length ? ecrirePrix(pouvoir.prix) : ""
  });
  if ( !choix ) return null;
  derniers.set(actor.uuid, { label: nomArme, relance: () => {
    if ( pouvoir ) return attaquer(actor, null, { choix, pouvoir });
    const encore = arme ? actor.items.get(arme.id) : null;
    return (arme && !encore) ? null : attaquer(actor, encore, { choix });
  } });

  // Payer : une balle si l'arme en utilise, puis l'endurance.
  const typeAttaque = choix.typeAttaque in COUTS_ATTAQUE ? choix.typeAttaque : "normale";
  const cout = COUTS_ATTAQUE[typeAttaque];
  if ( arme?.system.munitions?.max && (arme.system.munitions.value < 1) ) {
    ui.notifications.warn(fmt("ATLAS.Avis.PlusDeBalles", { arme: arme.name }));
    return null;
  }
  if ( pouvoir ) {
    if ( !(await payer(actor, pouvoir.prix ?? [], nomArme)) ) return null;
  }
  else if ( !(await actor.payerEndurance(cout, nomArme)) ) return null;
  if ( arme ) await actor.utiliserBalle(arme);

  // Le jet d'attaque.
  const { des, modif } = calculerJet(choix, { fatigue, sonne, attaque: true, malus });
  const roll = await new foundry.dice.Roll(formuleJet(score, des, modif)).evaluate();
  const { d100, d10 } = detailDes(roll);
  const resultat = lireJet(d100, roll.total, esquive ?? 0);
  const touche = (esquive === null) ? null : resultat.reussi;
  const critique = ["critique", "superCritique"].includes(resultat.extreme);
  const superCritique = resultat.extreme === "superCritique";
  const catastrophe = ["catastrophe", "superCatastrophe"].includes(resultat.extreme);
  const viser = (choix.viser in ATLAS.visees) && (choix.viser !== "aucune") ? choix.viser : null;

  // Les dégâts : le dé de l'arme, + Force ÷ 10 au corps à corps ; un critique double les dés. La tête visée : +1d6 (R46).
  const rolls = [roll];
  let degats = null, formuleDegats = pouvoir ? pouvoir.formule : arme ? arme.system.degats : sys.degats;
  if ( (touche !== false) && !catastrophe && formuleDegats ) {
    if ( melee && (actor.type === "agent") ) formuleDegats += ` + ${Math.floor(sys.caracs.force / 10)}`;
    let rollDegats = new foundry.dice.Roll(formuleDegats);
    if ( critique ) rollDegats = rollDegats.alter(2, 0);
    if ( viser === "tete" ) rollDegats = new foundry.dice.Roll(`${rollDegats.formula} + 1d6`);
    await rollDegats.evaluate();
    degats = rollDegats.total;
    formuleDegats = rollDegats.formula;
    rolls.push(rollDegats);
  }

  const notes = [...(pouvoir?.notes ?? [])];
  if ( sonne ) notes.push(loc("ATLAS.Chat.Sonne"));
  if ( malusEtat ) notes.push(loc("ATLAS.Chat.MalusSM"));
  if ( malusPortee ) notes.push(fmt("ATLAS.Jet.AlertePortee", { distance, portee }));
  if ( viser && (touche !== false) && !catastrophe ) notes.push(loc(`ATLAS.Chat.Visee.${viser}`));
  await finSonne(actor, sonne, notes);

  const typeDegats = pouvoir ? pouvoir.typeDegats : arme ? arme.system.typeDegats : sys.typeDegats;
  const reactionsCible = cible ? Array.from(cible.system.reactions ?? []) : [];
  const v = cible ? verdict(resultat, { attaque: true }) : { texte: loc("ATLAS.Resultat.sansCible"), classe: resultat.extreme ?? "neutre" };
  const flags = {
    attaque: {
      attaquant: actor.uuid, cible: jeton?.document?.uuid ?? null, nomCible: jeton?.name ?? null,
      total: roll.total, esquive, touche, critique, superCritique, degats, typeDegats, melee, viser
    },
    resultat: { ...v, secret: choix.secret }
  };
  const content = await renderTemplate("systems/atlas/templates/chat/attaque.hbs", {
    arme: nomArme, typeAttaque: pouvoir ? (pouvoir.genre ?? loc("ATLAS.Module.Genre.pouvoir")) : loc(ATLAS.attaques[typeAttaque]), cout,
    img: pouvoir?.img ?? arme?.img ?? null, jauge: jaugeCarte(roll.total, esquive),
    cible: jeton?.name ?? null, esquive, score, total: roll.total, d100, d10, modif, des,
    verdict: v, critique, superCritique, catastrophe, degats, formuleDegats, notes,
    typeDegats: loc(ATLAS.typesDegats[typeDegats] ?? ""),
    boutons: !!(touche && cible && (degats !== null)),
    reactions: {
      eviter: reactionsCible.includes("eviter"),
      parer: reactionsCible.includes("parer") && melee,
      encaisser: reactionsCible.includes("encaisser")
    },
    bruit: pouvoir ? pouvoir.bruit : arme ? arme.system.bruitEffectif ?? arme.system.bruit : null
  });
  return envoyer(actor, { content, rolls, flags, secret: choix.secret });
}

/** La distance en cases entre l'attaquant et la cible, s'ils sont tous deux sur la scène ; sinon null. */
function distanceCases(actor, jeton) {
  try {
    const source = actor.getActiveTokens?.()[0];
    if ( !canvas?.ready || !source || !jeton ) return null;
    const mesure = canvas.grid.measurePath([source.center, jeton.center]);
    return Math.round(mesure.distance / canvas.grid.distance);
  }
  catch(err) {
    return null;
  }
}

/**
 * Forcer un jet raté (R6) : la première fois dans la mission, 3 d'endurance ; ensuite 3, 6, 9 de santé mentale.
 * Le jet est relancé avec les mêmes choix, et ne se force plus.
 * @param {Actor} actor
 * @param {object} jet  Ce que la carte a gardé : label, score, cle, seuil, seuilNom, choix
 */
export async function forcerJet(actor, jet) {
  if ( actor.system.felures?.includes("defaitiste") ) {
    ui.notifications.warn(loc("ATLAS.Forcer.Defaitiste"));
    return null;
  }
  const cout = coutForcer(actor.system.forcages);
  const prix = cout.endurance ? fmt("ATLAS.Forcer.CoutEndurance", { n: cout.endurance }) : fmt("ATLAS.Forcer.CoutSM", { n: cout.sm });
  const ok = await DialogV2.confirm({
    window: { title: fmt("ATLAS.Forcer.Titre", { label: jet.label }) },
    classes: ["atlas", "atlas-fenetre", classeTheme()],
    content: `<div class="atlas-fenetre-jet"><p>${fmt("ATLAS.Forcer.Texte", { prix })}</p><p class="alerte">${loc("ATLAS.Forcer.Pire")}</p></div>`
  });
  if ( !ok ) return null;
  if ( cout.endurance && !(await actor.payerEndurance(cout.endurance, loc("ATLAS.Forcer.Nom"))) ) return null;
  await actor.update({ "system.forcages": actor.system.forcages + 1 });
  if ( cout.sm ) await actor.perdreSM(cout.sm, "autre", loc("ATLAS.Forcer.Nom"));
  return jetSimple(actor, { label: jet.label, score: jet.score, cle: jet.cle, seuil: jet.seuil, seuilNom: jet.seuilNom, choix: jet.choix, genre: jet.genre, force: true });
}

/**
 * La crise (R76) : jet d'Esprit dur (120). Réussi : il se reprend et récupère un quart de sa santé mentale.
 * Raté : il craque comme le dit une de ses fêlures, puis une suite au hasard, phobie ou manie (R77).
 */
export async function jetCrise(actor, { choix = null } = {}) {
  const label = loc("ATLAS.SM.Crise");
  return jetSimple(actor, {
    label, score: actor.system.caracs.esprit, seuil: 120, seuilNom: loc("ATLAS.Corps.Dur"), choix,
    effet: async (resultat) => {
      const sm = actor.system.sm;
      if ( resultat.reussi ) {
        const gain = Math.ceil(sm.max / 4);
        await actor.update({ "system.sm.value": Math.min(sm.max, sm.value + gain) });
        return [fmt("ATLAS.SM.SeReprend", { nom: esc(actor.name), n: gain })];
      }
      const lignes = [fmt("ATLAS.SM.Craque", { nom: esc(actor.name) })];
      const felures = actor.system.felures;
      if ( felures.length ) {
        const k = felures[Math.floor(Math.random() * felures.length)];
        lignes.push(`<b>${loc(`ATLAS.Felure.${k}.nom`)}</b> : ${loc(`ATLAS.Felure.${k}.sansControle`)}`);
      }
      lignes.push(loc(Math.random() < 0.5 ? "ATLAS.SM.Suite.phobie" : "ATLAS.SM.Suite.manie"));
      return lignes;
    }
  });
}

/**
 * Voir une entité (R72) : jet d'Esprit. Raté, il perd la santé mentale écrite sur la fiche ; réussi, la moitié.
 * @param {Actor} actor  L'agent qui la voit
 * @param {object} vue   {nom, formule}
 */
export async function jetVue(actor, vue, { choix = null } = {}) {
  const label = fmt("ATLAS.SM.Voir", { nom: vue.nom });
  return jetSimple(actor, {
    label, score: actor.system.caracs.esprit, seuil: 100, seuilNom: loc("ATLAS.Corps.Normal"), choix,
    effet: async (resultat) => {
      const roll = await new foundry.dice.Roll(vue.formule || "1d6").evaluate();
      const perte = resultat.reussi ? Math.floor(roll.total / 2) : roll.total;
      await actor.perdreSM(perte, "surnaturel", vue.nom);
      return [fmt(resultat.reussi ? "ATLAS.SM.VuReussi" : "ATLAS.SM.VuRate", { formule: roll.formula, total: roll.total, perte })];
    }
  });
}

/**
 * Relancer le dernier jet de cet acteur, avec les mêmes choix et sans rouvrir la fenêtre.
 * Une attaque relancée paie de nouveau son endurance et sa balle, contre la cible visée maintenant.
 * @param {Actor} actor
 * @returns {Promise<{label: string, message: ChatMessage|null}|null>} Null s'il n'y a rien à relancer.
 */
export async function relancer(actor) {
  const d = derniers.get(actor.uuid);
  if ( !d ) return null;
  return { label: d.label, message: await d.relance() };
}

/* -------------------------------------------- */
/*  Les modules et l'usage libre                */
/* -------------------------------------------- */

/** Demander avant de payer, quand il n'y a pas de jet : le nom, le prix et ce que ça fait. */
async function confirmerPrix(titre, prix, texte) {
  return DialogV2.confirm({
    window: { title: titre, icon: "fa-solid fa-bolt" }, classes: ["atlas", "atlas-fenetre", classeTheme()],
    position: { width: 460 },
    content: `<div class="atlas-fenetre-jet"><p class="cible">${prix.length ? ecrirePrix(prix) : loc("ATLAS.Prix.Gratuit")}</p>${texte}</div>`,
    yes: { label: "ATLAS.Module.Utiliser", icon: "fa-solid fa-bolt" }, no: { label: "ATLAS.NiveauPassage.Annuler" }
  });
}

/**
 * Demander combien on paie, quand le prix se choisit : une ligne du tableau (Arme de sang), ou un nombre (Transfusion).
 * @param {object[]} choix  Les lignes de prixAuChoix que le rang permet, ou []
 * @param {object} unite    Le prix d'un point (prixUnitaire), ou null
 * @returns {Promise<{prix: object[], lignes: object[]}|null>}
 */
async function choisirPrix(titre, texte, choix, unite) {
  const champ = choix.length
    ? `<label class="champ large"><span>${loc("ATLAS.Libre.Prix")}</span><select name="i">${choix.map((c, i) =>
      `<option value="${i}">${ecrirePrix([c])} : ${c.lignes.map(l => esc(l.valeur)).join(" · ")}</option>`).join("")}</select></label>`
    : `<label class="champ"><span>${loc("ATLAS.Prix.Combien")}</span><input type="number" name="n" value="1" min="1" max="99"></label>`;
  const r = await DialogV2.input({
    window: { title: titre, icon: "fa-solid fa-bolt" }, classes: ["atlas", "atlas-fenetre", classeTheme()], position: { width: choix.length ? 540 : 460 },
    content: `<div class="atlas-fenetre-jet"><p>${esc(texte)}</p>${champ}</div>`,
    ok: { label: "ATLAS.Module.Utiliser", icon: "fa-solid fa-bolt" }
  });
  if ( !r ) return null;
  if ( choix.length ) {
    const { n, ressource, lignes } = choix[Number(r.i)] ?? choix[0];
    return { prix: [{ n, ressource }], lignes };
  }
  return { prix: [{ ...unite, n: unite.n * Math.max(1, Math.floor(Number(r.n)) || 1) }], lignes: [] };
}

/** Une carte sans jet : un module utilisé, ou un usage libre qui réussit tout seul. */
async function carteEffet(actor, donnees, flags = {}) {
  const content = await renderTemplate("systems/atlas/templates/chat/effet.hbs", donnees);
  return foundry.documents.ChatMessage.create({ speaker: foundry.documents.ChatMessage.getSpeaker({ actor }), content, flags: { atlas: flags } });
}

/**
 * Utiliser un module : payer son prix, puis l'attaque s'il en est une (R124), sinon une carte avec son texte.
 * @param {Actor} actor
 * @param {Item} item  Un module de l'agent
 */
export async function utiliserModule(actor, item) {
  const cat = await catalogue().catch(() => null);
  const s = item.system, niveau = actor.system.niveau;
  const m = { cle: cleModule(item), rang: s.rang, evolutif: s.evolutif, description: s.description };
  const ecole = cat?.ecole.get(s.ecole) ?? null;
  const d = analyser(m, ecole), cout = lireCout(d.cout), prix = cout ? [cout] : [];
  const attaque = attaquePouvoir(m, niveau);
  const genre = ecole ? `${ecole.nom} · ${fmt("ATLAS.Module.Rang", { n: s.rang })}` : loc(ATLAS.genresModule[s.genre] ?? "ATLAS.Fiche.module");
  if ( attaque ) {
    const portee = texteSeul(s.description).match(/à (\d+) cases/i);
    return attaquer(actor, null, { pouvoir: {
      nom: item.name, img: item.img, genre, prix, formule: attaque.des, typeDegats: attaque.type,
      distance: portee ? Number(portee[1]) : 0, bruit: ecole?.bruit ?? 0, zone: attaque.zone,
      notes: [...(attaque.zone ? [loc("ATLAS.Chat.Zone")] : []), ...(attaque.des ? [] : [esc(texteSeul(s.description))])]
    } });
  }
  const actuel = [...d.evolution].reverse().find(e => niveau >= e.niveau);
  // Un prix qui se choisit : les lignes que son rang permet (Arme de sang), ou autant de points qu'il veut (Transfusion)
  const rang = actor.system.ecoles?.[s.ecole] ?? 0;
  const auChoix = cout ? [] : prixAuChoix(s.description).filter(c => !actor.system.ecoles || (rang >= c.rang)), unite = cout ? null : prixUnitaire(d.cout);
  if ( auChoix.length || unite ) {
    const choisi = await choisirPrix(item.name, texteSeul(s.description), auChoix, unite);
    if ( !choisi || !(await payer(actor, choisi.prix, item.name)) ) return null;
    return carteEffet(actor, {
      nom: item.name, img: item.img, genre, prix: ecrirePrix(choisi.prix), bruit: ecole?.bruit ?? null,
      texte: esc(texteSeul(s.description)), lignes: choisi.lignes
    }, { module: item.uuid });
  }
  if ( !(await confirmerPrix(item.name, prix, s.description)) ) return null;
  if ( !(await payer(actor, prix, item.name)) ) return null;
  return carteEffet(actor, {
    nom: item.name, img: item.img, genre, prix: d.cout, bruit: ecole?.bruit ?? null, description: s.description,
    actuel: actuel ? fmt("ATLAS.Module.Maintenant", { texte: actuel.texte }) : "",
    etiquettes: [d.usage, d.limite].filter(Boolean)
  }, { module: item.uuid });
}

/**
 * Lancer un usage libre préparé (R131 à R136) : le prix, puis l'attaque s'il blesse, un jet d'Esprit si le geste est complexe,
 * ou rien à lancer.
 * @param {Actor} actor
 * @param {Item} item  Un usage libre de l'agent
 */
export async function lancerUsage(actor, item) {
  const cat = await catalogue();
  const s = item.system;
  const ecoles = [s.ecole, s.ecole2].filter(Boolean).map(k => {
    const e = cat.ecole.get(k);
    return { cle: k, nom: e?.nom ?? k, ressource: ressourceDe(e?.prix), bruit: e?.bruit ?? 0, rang: actor.system.ecoles?.[k] ?? 0 };
  });
  if ( !ecoles.length ) {
    ui.notifications.warn(loc("ATLAS.Libre.SansEcole"));
    return null;
  }
  const u = usageLibre(s.crans, { niveau: actor.system.niveau, ecoles });
  if ( !u.possible ) {
    ui.notifications.warn(fmt("ATLAS.Libre.RangTropPetit", { nom: item.name, taille: loc(ATLAS.tailles[u.taille]), rang: u.rangDemande }));
    return null;
  }
  const aspects = cat.usageLibre.aspects;
  const lignes = ASPECTS_LIBRES.filter(k => s.crans[k]).map(k => {
    const a = aspects.find(x => x.cle === k);
    return { nom: a?.nom ?? k, valeur: (k === "degats") ? `${u.des} ${loc(ATLAS.typesDegats[s.typeDegats]).toLowerCase()}` : a?.crans[s.crans[k] - 1] };
  });
  const genre = `${ecoles.map(e => e.nom).join(" + ")} · ${loc(ATLAS.tailles[u.taille])}`;
  const texte = s.description ? esc(s.description) : "";
  if ( s.crans.degats ) {
    return attaquer(actor, null, { pouvoir: {
      nom: item.name, img: item.img, genre, prix: u.prix, formule: u.des, typeDegats: s.typeDegats, distance: u.distance, bruit: u.bruit,
      notes: [...(texte ? [texte] : []), ...(s.crans.zone > 1 ? [`${loc("ATLAS.Libre.Zone")} : ${lignes.find(l => l.nom === "Zone")?.valeur}. ${loc("ATLAS.Chat.Zone")}`] : [])]
    } });
  }
  if ( u.seuil ) {
    return jetSimple(actor, {
      label: item.name, score: actor.system.caracs.esprit, seuil: u.seuil, seuilNom: loc("ATLAS.Libre.Geste"), prix: u.prix, genre,
      notes: [...(texte ? [texte] : []), ...lignes.map(l => `${l.nom} : ${l.valeur}`)]
    });
  }
  const contenu = `${texte ? `<p>${texte}</p>` : ""}<ul>${lignes.map(l => `<li>${l.nom} : ${l.valeur}</li>`).join("")}</ul>`;
  if ( !(await confirmerPrix(item.name, u.prix, contenu)) ) return null;
  if ( !(await payer(actor, u.prix, item.name)) ) return null;
  return carteEffet(actor, { nom: item.name, img: item.img, genre, prix: ecrirePrix(u.prix), bruit: u.bruit, texte, lignes }, { libre: item.uuid });
}
