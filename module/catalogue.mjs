/**
 * Le catalogue des modules : origines, spécialités, écoles et modules, tirés de docs/modules.md
 * (node tools/catalogue.mjs écrit catalogue/modules-fr.json). Chargé une fois, au premier besoin.
 * Les modules créés dans le monde (Objets → Module) s'y ajoutent, pour les pouvoirs uniques et les modules maison.
 */
import { cleDe } from "./modules.mjs";

/** Les langues qui ont leur catalogue ; les autres prennent le français. */
const LANGUES = ["fr"];

let charge = null;

/** Le catalogue, avec des index par clé. */
export async function catalogue() {
  if ( !charge ) {
    const langue = LANGUES.includes(game.i18n.lang) ? game.i18n.lang : "fr";
    charge = foundry.utils.fetchJsonWithTimeout(`systems/atlas/catalogue/modules-${langue}.json`).then(cat => {
      cat.parCle = new Map(cat.modules.map(m => [m.cle, m]));
      cat.origine = new Map(cat.origines.map(o => [o.cle, o]));
      cat.specialite = new Map(cat.specialites.map(s => [s.cle, s]));
      cat.ecole = new Map(cat.ecoles.map(e => [e.cle, e]));
      return cat;
    }).catch(err => {
      charge = null;
      throw err;
    });
  }
  return charge;
}

/** La clé d'un module possédé ou du monde : sa clé, sinon son nom. */
export const cleModule = item => item.system?.cle || cleDe(item.name);

/**
 * Tous les modules qu'on peut proposer : ceux du catalogue, puis ceux du monde.
 * Un module du monde qui a la clé d'un module du catalogue le remplace.
 * @returns {Promise<object[]>} Des modules au format du catalogue, avec uuid pour ceux du monde
 */
export async function tousLesModules() {
  const cat = await catalogue();
  const res = new Map(cat.modules.map(m => [m.cle, m]));
  for ( const item of game.items?.filter(i => i.type === "module") ?? [] ) {
    const s = item.system;
    res.set(cleModule(item), {
      cle: cleModule(item), nom: item.name, genre: s.genre, palier: s.palier, evolutif: s.evolutif, multiple: s.multiple,
      demande: { modules: [...s.demande.modules], carac: s.demande.carac, min: s.demande.min },
      specialite: s.specialite, origine: s.origine, role: s.role, ecole: s.ecole, chemin: s.chemin, rang: s.rang,
      effets: { ...s.effets }, description: s.description, img: item.img, uuid: item.uuid
    });
  }
  return [...res.values()];
}

/**
 * Les données d'un objet Module, prêtes à créer chez un agent.
 * @param {object} m        Un module du catalogue (ou du monde)
 * @param {string} source   choix, specialite, origine, ou "" (ajouté à la main)
 * @param {number} niveau   Le niveau où il est pris
 */
export async function donneesModule(m, source, niveau) {
  if ( m.uuid ) {
    const item = await foundry.utils.fromUuid(m.uuid);
    if ( item ) {
      const d = item.toObject();
      delete d._id;
      foundry.utils.mergeObject(d.system, { cle: cleModule(item), source, niveau });
      return d;
    }
  }
  return {
    name: m.nom, type: "module", img: m.img ?? ICONES[m.genre] ?? ICONES.ouvert,
    system: {
      cle: m.cle, genre: m.genre, palier: m.palier, evolutif: !!m.evolutif, multiple: !!m.multiple,
      demande: { modules: [...(m.demande?.modules ?? [])], carac: m.demande?.carac ?? "", min: m.demande?.min ?? 0 },
      specialite: m.specialite ?? "", origine: m.origine ?? "", role: m.role ?? "",
      ecole: m.ecole ?? "", chemin: m.chemin ?? "", rang: m.rang ?? 0,
      effets: { pvParNiveau: 0, vitesse: 0, initiative: 0, ...(m.effets ?? {}) },
      source, niveau, description: m.description ?? ""
    }
  };
}

/** Les icônes de Foundry pour chaque sorte de module. */
export const ICONES = {
  ouvert: "icons/svg/book.svg",
  maitrise: "icons/svg/sword.svg",
  specialite: "icons/svg/statue.svg",
  origine: "icons/svg/mystery-man.svg",
  pouvoir: "icons/svg/lightning.svg"
};
