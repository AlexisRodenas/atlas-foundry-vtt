import { ATLAS } from "./config.mjs";
import { COUTS_REACTION, degatsSubis, formuleJet, genreZone, lireJet, zoneHumaine } from "./regles.mjs";
import { forcerJet, jetCrise, jetVue } from "./jet.mjs";

const { renderTemplate } = foundry.applications.handlebars;
const loc = k => game.i18n.localize(k);
const fmt = (k, d) => game.i18n.format(k, d);
const nom = d => foundry.utils.escapeHTML(d.name);

/**
 * Brancher les boutons des cartes du chat : attaques (dégâts, réactions), choix d'une zone du corps,
 * forcer un jet raté, jet de crise, voir une entité.
 */
export function brancherChat() {
  Hooks.on("renderChatMessageHTML", (message, html) => {
    const f = message.flags?.atlas ?? {};
    if ( f.jet?.force ) html.querySelector('[data-atlas="forcer"]')?.remove();
    if ( !f.attaque && !f.zone && !f.jet && !f.crise && !f.vue ) return;
    for ( const bouton of html.querySelectorAll("[data-atlas]") ) {
      bouton.addEventListener("click", event => {
        event.preventDefault();
        const a = bouton.dataset.atlas;
        let action;
        if ( f.attaque ) action = surBouton(a, f.attaque);
        else if ( f.zone ) action = choisirZone(a, f.zone);
        else if ( f.jet ) action = surForcer(message, f.jet);
        else if ( f.crise ) action = surCrise(f.crise);
        else action = surVue(f.vue);
        action.catch(err => {
          console.error(err);
          ui.notifications.error(err.message);
        });
      });
    }
  });
}

/** FORCER, sur la carte d'un jet raté : seul le joueur de l'agent (ou le MJ) le fait, une seule fois. */
async function surForcer(message, jet) {
  const actor = acteurDe(jet.acteur);
  if ( !actor?.isOwner ) return ui.notifications.warn(fmt("ATLAS.Avis.PasProprietaire", { nom: actor?.name ?? "?" }));
  if ( jet.force ) return;
  const resultat = await forcerJet(actor, jet);
  if ( resultat && message.isOwner ) await message.update({ "flags.atlas.jet.force": true });
}

/** Le jet de crise, pour le joueur de l'agent. */
async function surCrise(crise) {
  const actor = acteurDe(crise.acteur);
  if ( !actor?.isOwner ) return ui.notifications.warn(fmt("ATLAS.Avis.PasProprietaire", { nom: actor?.name ?? "?" }));
  return jetCrise(actor);
}

/** Voir l'entité : chaque joueur lance pour son agent (celui du joueur, ou le jeton choisi). */
async function surVue(vue) {
  const actor = canvas?.tokens?.controlled?.find(t => t.actor?.type === "agent")?.actor
    ?? (game.user.character?.type === "agent" ? game.user.character : null);
  if ( !actor ) return ui.notifications.warn(loc("ATLAS.Avis.ChoisirAgent"));
  return jetVue(actor, vue);
}

/** Un message court dans le chat, au nom de l'acteur. */
export async function annoncer(actor, texte, rolls = [], flags = {}) {
  const content = await renderTemplate("systems/atlas/templates/chat/annonce.hbs", { texte });
  return foundry.documents.ChatMessage.create({
    speaker: foundry.documents.ChatMessage.getSpeaker({ actor }), content, rolls, flags: { atlas: flags }
  });
}

/** La cible d'une carte : un jeton (son acteur) ou directement un acteur. */
function acteurDe(uuid) {
  const doc = uuid ? fromUuidSync(uuid) : null;
  if ( !doc ) return null;
  return (doc instanceof foundry.documents.Actor) ? doc : (doc.actor ?? null);
}

async function surBouton(action, data) {
  const cible = acteurDe(data.cible);
  if ( !cible ) return ui.notifications.warn(loc("ATLAS.Avis.CibleIntrouvable"));
  if ( !cible.isOwner ) return ui.notifications.warn(fmt("ATLAS.Avis.PasProprietaire", { nom: cible.name }));

  switch ( action ) {
    case "degats":
      return appliquerDegats(cible, data, { encaisser: false });

    case "encaisser":
      if ( !(await cible.payerEndurance(COUTS_REACTION.encaisser, loc("ATLAS.Reaction.encaisser"))) ) return;
      return appliquerDegats(cible, data, { encaisser: true });

    // Éviter : +10 en Esquive contre ce coup. S'il ne la dépasse plus, il rate.
    case "eviter": {
      if ( !(await cible.payerEndurance(COUTS_REACTION.eviter, loc("ATLAS.Reaction.eviter"))) ) return;
      const nouvelle = (data.esquive ?? 0) + 10;
      const evite = data.total <= nouvelle;
      return annoncer(cible, fmt(evite ? "ATLAS.Chat.Evite" : "ATLAS.Chat.EviteRate", { nom: nom(cible), total: data.total, esquive: nouvelle }));
    }

    // Parer : 1d100 + Force ou Agilité + maîtrise ; plus haut que le jet de l'attaquant, le coup est paré.
    case "parer": {
      if ( !(await cible.payerEndurance(COUTS_REACTION.parer, loc("ATLAS.Reaction.parer"))) ) return;
      const s = cible.system;
      const score = cible.type === "agent" ? Math.max(s.caracs.force, s.caracs.agilite) + s.maitrise : s.attaque;
      const roll = await new foundry.dice.Roll(formuleJet(score)).evaluate();
      const r = lireJet(roll.dice[0].total, roll.total, data.total);
      return annoncer(cible, fmt(r.reussi ? "ATLAS.Chat.Pare" : "ATLAS.Chat.PareRate", { nom: nom(cible), total: roll.total, attaque: data.total }), [roll]);
    }
  }
}

/**
 * Retirer les PV : dégâts moins l'armure (double en encaissant, ignorée sur un super critique ou un tir à la tête).
 * Un agent déjà à 0 PV prend un échec à son jet de survie, deux sur un critique (R97).
 * Un critique, un super critique ou un tiers des PV d'un coup : la table du corps (R90, R94).
 */
async function appliquerDegats(cible, data, { encaisser }) {
  const s = cible.system;
  const armure = cible.armure;
  const r = degatsSubis({
    degats: data.degats, armure, encaisser,
    constitution: s.caracs?.constitution ?? 0, superCritique: data.superCritique, sansArmure: data.viser === "tete"
  });
  const avant = s.pv.value;
  const apres = Math.max(0, avant - r.pertes);
  await cible.update({ "system.pv.value": apres });

  // Une armure traversée perd 1.
  let usure = "";
  if ( r.armureTraversee && !data.superCritique ) {
    if ( cible.type === "agent" ) {
      const piece = cible.items.find(i => (i.type === "armure") && i.system.equipee && (i.system.valeur.value > 0));
      if ( piece ) {
        await piece.update({ "system.valeur.value": piece.system.valeur.value - 1 });
        usure = fmt("ATLAS.Chat.ArmureUsee", { armure: nom(piece), valeur: piece.system.valeur.value });
      }
    }
    else {
      await cible.update({ "system.armure": Math.max(0, s.armure - 1) });
      usure = fmt("ATLAS.Chat.ArmureUsee", { armure: loc("ATLAS.Armure"), valeur: Math.max(0, s.armure) });
    }
  }

  const lignes = [fmt("ATLAS.Chat.Degats", { nom: nom(cible), pertes: r.pertes, avant, apres, armure: r.armureUtilisee })];
  if ( usure ) lignes.push(usure);

  // Touché à terre : des échecs au jet de survie.
  const survie = cible.type === "agent" ? cible.system.survie : null;
  if ( (avant === 0) && survie?.actif && !survie.mort && !survie.stable ) {
    const echecs = Math.min(3, survie.echecs + (data.critique ? 2 : 1));
    await cible.update({ "system.survie.echecs": echecs });
    lignes.push(fmt(data.critique ? "ATLAS.Chat.ATerreCritique" : "ATLAS.Chat.ATerre", { nom: nom(cible) }));
    if ( echecs >= 3 ) lignes.push(fmt("ATLAS.Chat.Mort", { nom: nom(cible) }));
  }
  else if ( apres === 0 ) {
    lignes.push(cible.type === "agent" ? fmt("ATLAS.Chat.ZeroPVAgent", { nom: nom(cible), seuil: cible.system.survie.seuil })
      : fmt("ATLAS.Chat.ZeroPV", { nom: nom(cible) }));
  }
  await annoncer(cible, lignes.join("<br>"));

  // La table du corps.
  const tiers = (r.pertes > 0) && ((r.pertes * 3) >= s.pv.max);
  if ( data.critique || tiers ) await toucherZone(cible, data, { grave: !!data.superCritique, tiers: tiers && !data.critique });
}

/** La zone touchée : celle qu'on visait (R93), sinon 1d10 sur la table du corps (R92). Sur un 10, l'attaquant choisit. */
async function toucherZone(cible, data, { grave, tiers }) {
  const raison = loc(grave ? "ATLAS.Chat.RaisonSuperCritique" : tiers ? "ATLAS.Chat.RaisonTiers" : "ATLAS.Chat.RaisonCritique");
  if ( data.viser ) {
    let zone = "tete";
    if ( data.viser !== "tete" ) {
      const cote = Math.random() < 0.5 ? "G" : "D";
      zone = (data.viser === "bras" ? "bras" : "jambe") + cote;
    }
    return appliquerZone(cible, zone, grave, `${raison} ${fmt("ATLAS.Chat.ZoneVisee", { zone: loc(ATLAS.zones[zone].label) })}`);
  }
  const roll = await new foundry.dice.Roll("1d10").evaluate();
  const zone = zoneHumaine(roll.total);
  if ( zone ) {
    return appliquerZone(cible, zone, grave, `${raison} ${fmt("ATLAS.Chat.ZoneD10", { d: roll.total, zone: loc(ATLAS.zones[zone].label) })}`, [roll]);
  }
  // Un 10 : l'attaquant choisit la zone.
  const content = await renderTemplate("systems/atlas/templates/chat/zone.hbs", {
    texte: `${raison} ${fmt("ATLAS.Chat.ZoneChoix", { d: roll.total })}`,
    zones: Object.entries(ATLAS.zones).map(([k, z]) => ({ k, label: z.label }))
  });
  return foundry.documents.ChatMessage.create({
    speaker: foundry.documents.ChatMessage.getSpeaker({ actor: cible }), content, rolls: [roll],
    flags: { atlas: { zone: { cible: cible.uuid, attaquant: data.attaquant, grave, raison } } }
  });
}

/** Le bouton d'une zone, après un 10 au dé : l'attaquant (ou le MJ) choisit où le coup porte. */
async function choisirZone(zone, data) {
  if ( !(zone in ATLAS.zones) ) return;
  const cible = acteurDe(data.cible);
  const attaquant = acteurDe(data.attaquant);
  if ( !cible ) return ui.notifications.warn(loc("ATLAS.Avis.CibleIntrouvable"));
  if ( !game.user.isGM && !attaquant?.isOwner ) return ui.notifications.warn(loc("ATLAS.Avis.ChoixAttaquant"));
  if ( !cible.isOwner && !game.user.isGM ) return ui.notifications.warn(fmt("ATLAS.Avis.PasProprietaire", { nom: cible.name }));
  return appliquerZone(cible, zone, data.grave, `${data.raison} ${fmt("ATLAS.Chat.ZoneChoisie", { zone: loc(ATLAS.zones[zone].label) })}`);
}

/** L'effet sur la zone : appliqué au corps d'un agent, décrit pour un monstre (le MJ l'applique). */
async function appliquerZone(cible, zone, grave, entete, rolls = []) {
  const n = nom(cible), z = loc(ATLAS.zones[zone].label).toLowerCase();
  let effet;
  if ( cible.type === "agent" ) effet = fmt(`ATLAS.Effet.${await cible.blesser(zone, grave)}`, { nom: n, zone: z });
  else effet = fmt(`ATLAS.EffetCible.${genreZone(zone)}.${grave ? "grave" : "leger"}`, { nom: n, zone: z });
  return annoncer(cible, `${entete}<br>${fmt(grave ? "ATLAS.Chat.EffetGrave" : "ATLAS.Chat.EffetLeger", { effet })}`, rolls);
}
