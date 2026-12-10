/**
 * Les agents prêts à jouer. Chacun suit les règles : ses caractéristiques (R11), ses talents (R16), ses domaines (R14),
 * les bonus de son origine (R117) et un choix par niveau (R110). La fabrication s'arrête si un choix n'est pas permis.
 */
import { apportsDuNiveau, effetsModules, manques, palierMax } from "../../module/modules.mjs";
import { valeursAgent } from "../../module/regles.mjs";
import { MODELES_SAC, NIVEAUX_POCHES, placeLibre } from "../../module/sac.mjs";
import { idDe, objet, porte, stats } from "./outils.mjs";

const TALENTS = { athletisme: "force", discretion: "agilite", adresse: "agilite", acrobatie: "agilite", investigation: "intelligence", perception: "esprit", instinct: "esprit", survie: "esprit", persuasion: "presence", tromperie: "presence" };
const DOMAINES = ["biologie", "chimie", "physique", "mecanique", "electronique", "informatique"];
const CARACS = ["force", "agilite", "constitution", "stamina", "intelligence", "esprit", "presence"];

/**
 * caracs : dans l'ordre Force, Agilité, Constitution, Stamina, Intelligence, Esprit, Présence, avant l'origine.
 * origine : ce que l'origine ajoute (R117). modules : le choix de chaque niveau ; liste : ceux de la spécialité ; dons : ce que Don et Double don donnent.
 * sac : [clé, quantité] ; les choses portées sur soi sont dans « porte ».
 */
const AGENTS = [
  {
    cle: "hugo", nom: "Hugo Marchand", origine: "humain", specialite: "medecin-de-combat", niveau: 1, matricule: "2214",
    caracs: [30, 50, 40, 40, 50, 30, 20], bonusOrigine: { domaines: { biologie: 10 }, caracs: { presence: 10 } },
    talents: { perception: 15, persuasion: 15, discretion: 10, investigation: 10, athletisme: 5, survie: 5 },
    domaines: { biologie: 10, chimie: 5, physique: 5 },
    modules: { 1: "veinard" }, modulesOrigine: { 1: "secouriste" }, liste: {},
    porte: ["protections-souples"], poches: "base", sacModele: "sacADos",
    objets: [["pistolet"], ["munition-9-mm", 2], ["bandage", 3], ["garrot", 1], ["couteau"], ["trousse", 2], ["lampe"], ["radio"]],
    acces: ["item:pistolet", "item:trousse", "item:bandage", "item:module:calmer-en-plein-combat", "domaine:biologie", "talent:perception", "talent:persuasion"],
    notes: "Niveau 1, pour commencer. Ancien interne aux urgences : il a soigné une morsure qui n'était pas celle d'un chien, et n'a pas signé le bon rapport.\n\nOrigine : +10 en Biologie, +10 en Présence (déjà comptés)."
  },
  {
    cle: "sacha", nom: "Sacha Vidal", origine: "changelin", specialite: "eclaireur", niveau: 4, matricule: "0931",
    caracs: [30, 50, 30, 50, 40, 40, 20], bonusOrigine: { caracs: { presence: 10 }, talents: { tromperie: 10 }, vitesse: 5 },
    talents: { discretion: 15, adresse: 15, acrobatie: 10, perception: 10, tromperie: 5, instinct: 5 },
    domaines: { electronique: 10, mecanique: 5, informatique: 5 },
    modules: { 1: "vigilant", 2: "rapide", 3: "observateur", 4: "sentinelle" }, modulesOrigine: {}, liste: { 3: "crocheteur" },
    porte: ["protections-souples"], poches: "gilet", sacModele: "sacoche",
    objets: [["couteau"], ["munition-carreau", 8], ["munition-carreau-argent", 2], ["crochets"], ["bandage", 2], ["detecteur-de-mouvement"], ["machette"], ["arbalete"]],
    acces: ["item:arbalete", "item:couteau", "talent:discretion", "talent:adresse", "talent:perception", "item:module:visage-d-emprunt", "item:munition-carreau"],
    notes: "Niveau 4. Part devant, arbalète en main : bruit 1.\n\nOrigine : +10 en Présence, +10 en Tromperie, +5 en Vitesse (déjà comptés). Faiblesse : le fer lui fait double dégâts et montre son vrai visage pendant un tour."
  },
  {
    cle: "noor", nom: "Noor Haddad", origine: "psychique", specialite: "renseignement", niveau: 5, matricule: "3077",
    caracs: [20, 40, 30, 50, 40, 50, 30], bonusOrigine: { caracs: { esprit: 10 } },
    talents: { investigation: 15, persuasion: 15, instinct: 10, perception: 10, discretion: 5, tromperie: 5 },
    domaines: { informatique: 10, chimie: 5, electronique: 5 },
    modules: { 1: "etincelle", 2: "main-invisible", 3: "arme-de-sang", 4: "mur-de-feu", 5: "bouclier" }, modulesOrigine: {}, liste: { 3: "savoir-des-entites" },
    dons: { 1: "poussee", 5: "pensees-de-surface" },
    porte: ["protections-souples"], poches: "base", sacModele: "sacoche",
    objets: [["taser"], ["munition-taser", 3], ["pistolet"], ["munition-9-mm", 1], ["bandage", 2], ["detecteur-de-champ"], ["effaceur-de-memoire"]],
    libres: [
      { cle: "lame", nom: "Lame de sang lancée", ecole: "bloodmancie", typeDegats: "perforant", crans: { degats: 2, distance: 2, zone: 1 }, description: "Une lame de sang qui part comme un couteau." },
      { cle: "anneau", nom: "Anneau de feu", ecole: "pyromancie", typeDegats: "feu", crans: { degats: 3, distance: 1, zone: 3 }, description: "Le feu sort en cercle autour du groupe." },
      { cle: "serrure", nom: "Ouvrir de l'autre côté", ecole: "telekinesie", typeDegats: "contondant", crans: { poids: 1, distance: 2, complexite: 2 }, description: "Tourner une clé restée dans la serrure, à travers la porte." }
    ],
    acces: ["item:module:etincelle", "item:libre:anneau", "item:libre:lame", "item:libre:serrure", "item:module:poussee", "item:module:pensees-de-surface", "talent:investigation", "item:taser"],
    notes: "Niveau 5, pour essayer les pouvoirs : trois écoles, trois usages libres préparés.\n\nOrigine : +10 en Esprit (déjà compté), défense mentale 2 et +3 de santé mentale (à compter à la main). Faiblesse : il perd 1 de plus à chaque perte de santé mentale."
  },
  {
    cle: "unite-7", nom: "Unité 7", origine: "etre-artificiel", specialite: "protection", niveau: 7, matricule: "0007",
    caracs: [50, 40, 50, 40, 30, 30, 20], bonusOrigine: { caracs: { force: 10 }, pv: 4, armure: true },
    talents: { athletisme: 15, perception: 15, instinct: 10, survie: 10, adresse: 5, acrobatie: 5 },
    domaines: { mecanique: 10, electronique: 5, physique: 5 },
    modules: { 1: "porte-bouclier", 2: "coriace", 3: "bagarreur", 4: "mur-vivant", 5: "dur-au-mal", 6: "lutteur", 7: "etrangleur" }, modulesOrigine: {}, liste: { 3: "garde-haute", 6: "riposte" },
    porte: ["bouclier"], poches: "harnais", sacModele: "grandSac", esquive: 5,
    objets: [["matraque"], ["munition-12", 3], ["munition-12-sel", 1], ["grenade-fumigene", 2], ["fusil-a-pompe"], ["radio"]],
    acces: ["item:fusil-a-pompe", "item:matraque", "item:bouclier", "item:module:proteger", "item:module:riposte", "talent:athletisme", "carac:force", "item:munition-12"],
    notes: "Niveau 7, pour essayer un agent solide : bouclier porté, réaction encaisser.\n\nOrigine : +10 en Force, armure naturelle 1 (la coque) et +4 PV, déjà comptés. Porte-bouclier : +5 en Esquive, déjà compté. Faiblesse : il ne guérit pas seul, on le répare (R29)."
  }
];

const DEPART = [50, 50, 40, 40, 30, 30, 20], BONUS_TALENTS = [15, 15, 10, 10, 5, 5], BONUS_DOMAINES = [10, 5, 5];
const trie = l => [...l].sort((a, b) => b - a).join();

/** Les modules d'un agent, niveau par niveau, chacun vérifié (R110 à R112). */
function modulesDe(a, cat, caracs) {
  const parCle = new Map(cat.modules.map(m => [m.cle, m])), pris = new Set(), res = [];
  const specialite = cat.specialites.find(s => s.cle === a.specialite), origine = cat.origines.find(o => o.cle === a.origine);
  const erreur = (niveau, cle, pourquoi) => { throw new Error(`${a.nom}, niveau ${niveau} : « ${cle} » ${pourquoi}`); };
  const prendre = (cle, niveau, source, palier) => {
    const m = parCle.get(cle) ?? erreur(niveau, cle, "n'existe pas");
    if ( palier ) {
      const manque = manques(m, { caracs, modules: pris }, { palier });
      if ( manque.length ) erreur(niveau, cle, `n'est pas permis : ${JSON.stringify(manque)}`);
    }
    pris.add(cle);
    res.push({ m, niveau, source });
  };
  for ( let n = 1; n <= a.niveau; n++ ) {
    const apports = apportsDuNiveau(n), deLOrigine = apports.origine && origine[apports.origine];
    if ( apports.specialite === "depart" ) prendre(specialite.signature, n, "specialite");
    if ( deLOrigine?.module ) prendre(deLOrigine.module, n, "origine");
    else if ( deLOrigine ) prendre(a.modulesOrigine[n], n, "origine", deLOrigine.palier);
    if ( a.dons?.[n] ) prendre(a.dons[n], n, "origine", 1);
    if ( apports.specialite === "liste" ) {
      if ( !specialite.liste.includes(a.liste[n]) ) erreur(n, a.liste[n], "n'est pas dans la liste de sa spécialité");
      prendre(a.liste[n], n, "specialite", 3);
    }
    prendre(a.modules[n], n, "choix", palierMax(n));
  }
  return res;
}

/** Les données système d'un module du catalogue. */
export function systemeModule(m, source = "", niveau = 0) {
  return {
    cle: m.cle, genre: m.genre, palier: m.palier, evolutif: !!m.evolutif, multiple: !!m.multiple,
    demande: { modules: [...(m.demande?.modules ?? [])], carac: m.demande?.carac ?? "", min: m.demande?.min ?? 0 },
    specialite: m.specialite ?? "", origine: m.origine ?? "", role: m.role ?? "", ecole: m.ecole ?? "", chemin: m.chemin ?? "", rang: m.rang ?? 0,
    effets: { pvParNiveau: 0, vitesse: 0, initiative: 0, ...(m.effets ?? {}) }, source, niveau, description: m.description ?? ""
  };
}

/** Le jeton posé par défaut : lié à l'agent, ses barres visibles, il voit ce qui est éclairé. */
export const jeton = (nom, img, o = {}) => ({
  name: nom, displayName: 30, actorLink: false, width: 1, height: 1, texture: { src: img, scaleX: 1, scaleY: 1 }, disposition: -1, displayBars: 40,
  bar1: { attribute: "pv" }, bar2: { attribute: "endurance" }, sight: { enabled: false, range: 0 }, ...o
});

/** Ranger les objets : les petits dans les poches, puis le reste dans le sac, à la première place libre. */
function ranger(acteur, entrees, plateaux) {
  const poses = [];
  return entrees.map(([cle, o, quantite], i) => {
    const categorie = o.type === "arme" ? "arme" : o.system.categorie, vu = { id: String(i), forme: o.system.forme, poches: o.system.poches ?? 1 };
    const ordre = ["arme", "munition", "soin"].includes(categorie) ? ["poches", "sac"] : ["sac", "poches"];
    for ( const lieu of ordre ) {
      const p = plateaux[lieu] && placeLibre(vu, lieu, plateaux[lieu], poses);
      if ( !p ) continue;
      poses.push({ ...vu, lieu, ...p });
      return [cle, porte(acteur, o, { rangement: { lieu, x: p.x, y: p.y, rot: p.rot ?? 0 }, ...(quantite ? { quantite } : {}) })];
    }
    throw new Error(`${acteur} : plus de place pour ${o.name}`);
  });
}

/** Tous les agents, prêts pour le compendium. */
export function agents(cat, materiel, modulesCompendium) {
  return AGENTS.map((a, rang) => {
    if ( trie(a.caracs) !== trie(DEPART) ) throw new Error(`${a.nom} : les caractéristiques ne suivent pas R11`);
    if ( trie(Object.values(a.talents)) !== trie(BONUS_TALENTS) ) throw new Error(`${a.nom} : les talents ne suivent pas R16`);
    if ( trie(Object.values(a.domaines)) !== trie(BONUS_DOMAINES) ) throw new Error(`${a.nom} : les domaines ne suivent pas R14`);
    const b = a.bonusOrigine, specialite = cat.specialites.find(s => s.cle === a.specialite), depart = specialite.depart;
    const caracs = Object.fromEntries(CARACS.map((k, i) => [k, a.caracs[i] + (b.caracs?.[k] ?? 0)]));
    const plus = k => depart.talents.includes(k) ? 5 : 0;
    const talents = Object.fromEntries(Object.keys(TALENTS).map(k => [k, { bonus: (a.talents[k] ?? 0) + (b.talents?.[k] ?? 0) + plus(k), coche: false }]));
    const domaines = Object.fromEntries(DOMAINES.map(k => [k, { bonus: (a.domaines[k] ?? 0) + (b.domaines?.[k] ?? 0) + plus(k), coche: false }]));

    const parCle = new Map();
    for ( const { m, niveau, source } of modulesDe(a, cat, caracs) ) {
      parCle.set(`module:${m.cle}`, porte(a.cle, modulesCompendium.get(m.cle), { source, niveau }));
    }
    for ( const l of a.libres ?? [] ) {
      const { cle, nom, ...system } = l;
      parCle.set(`libre:${cle}`, { ...objet(`${a.cle}/libre/${cle}`, { nom, type: "libre", img: "icons/svg/aura.svg", system: { ecole2: "", ...system, crans: { degats: 0, poids: 0, distance: 0, zone: 0, complexite: 0, ...system.crans } } }) });
    }
    for ( const cle of a.porte ) parCle.set(cle, porte(a.cle, materiel.get(cle), { equipee: true, rangement: { lieu: "", x: 0, y: 0, rot: 0 } }));
    if ( b.armure ) {
      parCle.set("coque", objet(`${a.cle}/coque`, { nom: "Coque (armure naturelle)", type: "armure", img: "icons/svg/shield.svg",
        system: { valeur: { value: 1, max: 1 }, esquive: 0, equipee: true, poids: 0, forme: "#", poches: 0, rangement: { lieu: "", x: 0, y: 0, rot: 0 }, description: "Son corps lui-même : elle ne s'enlève pas (R117)." } }));
    }
    const plateaux = { poches: NIVEAUX_POCHES[a.poches], sac: MODELES_SAC[a.sacModele] };
    for ( const [cle, o] of ranger(a.cle, a.objets.map(([k, q]) => [k, materiel.get(k) ?? (() => { throw new Error(`${a.nom} : « ${k} » n'est pas dans l'équipement`); })(), q]), plateaux) ) parCle.set(cle, o);

    const items = [...parCle.values()];
    const effets = effetsModules(items.filter(i => i.type === "module").map(i => i.system));
    const v = valeursAgent(caracs, a.niveau, { pvBonus: b.pv ?? 0, pvParNiveau: effets.pvParNiveau });
    const acces = a.acces.map(k => {
      if ( !k.startsWith("item:") ) return k;
      const o = parCle.get(k.slice(5));
      if ( !o ) throw new Error(`${a.nom} : l'accès rapide « ${k} » ne mène à rien`);
      return `item:${o._id}`;
    });
    const img = `systems/atlas/assets/jetons/${a.cle}.svg`;
    return {
      _id: idDe(`acteurs/${a.cle}`), cle: a.cle, name: a.nom, type: "agent", img, sort: (rang + 1) * 100,
      system: {
        caracs, talents, domaines, niveau: a.niveau, matricule: a.matricule, origine: a.origine, specialite: a.specialite, vitesse: 30 + (b.vitesse ?? 0),
        pv: { value: v.pvMax }, sm: { value: v.smMax }, endurance: { value: v.enduranceMax }, fatigue: 0, chutes: 0,
        reactions: [depart.reaction], familles: [...depart.familles], bonus: { pv: b.pv ?? 0, esquive: a.esquive ?? 0, initiative: 0 },
        equipement: { sac: a.sacModele, poches: a.poches }, acces: Array.from({ length: 8 }, (_, i) => acces[i] ?? ""), blessures: "", notes: a.notes
      },
      prototypeToken: jeton(a.nom, img, { actorLink: true, disposition: 1, displayBars: 50, sight: { enabled: true, range: 1.5 } }),
      items, effects: [], flags: {}, ownership: { default: 0 }, _stats: stats()
    };
  });
}
