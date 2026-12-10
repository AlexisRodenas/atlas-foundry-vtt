import { placeLibre, verifierPlace } from "../sac.mjs";

/** Ce qui va dans le sac et pèse : un module n'est pas un objet qu'on porte. */
export const OBJETS_PHYSIQUES = ["arme", "armure", "objet"];

/**
 * Les places données pendant une création en lot, pas encore enregistrées : sans elles, plusieurs objets
 * créés d'un coup iraient tous dans la même case. Vidé quand les objets arrivent (_onCreate).
 */
const enAttente = new Map();

/** Un objet vu par le sac : sa forme, ses cases de poche et sa place. */
export function versSac(item, rangement = item.system.rangement) {
  return {
    id: item.id ?? item._id, forme: item.system.formeSac ?? item.system.forme, poches: item.system.poches ?? 1,
    lieu: rangement?.lieu ?? "", x: rangement?.x ?? 0, y: rangement?.y ?? 0, rot: rangement?.rot ?? 0
  };
}

/**
 * Où ranger un objet qui arrive chez un agent ou dans un coffre. Ses données de place sont gardées si elles tiennent ;
 * sinon il va à la première place libre. Armes, munitions et soins vont d'abord dans les poches, le reste dans le sac.
 * @param {Actor} acteur
 * @param {object} objet     L'objet vu par le sac (versSac)
 * @param {string} categorie La catégorie de l'objet (arme, munition, soin…)
 * @returns {{lieu: string, x: number, y: number, rot: number}}
 */
export function trouverPlace(acteur, objet, categorie) {
  const plateaux = acteur.system.plateaux ?? {};
  const autres = [...acteur.items.filter(i => i.id !== objet.id).map(i => versSac(i)), ...(enAttente.get(acteur.uuid) ?? [])];
  if ( objet.lieu && plateaux[objet.lieu] && !verifierPlace(objet, objet.lieu, objet.x, objet.y, objet.rot, plateaux[objet.lieu], autres) ) {
    return { lieu: objet.lieu, x: objet.x, y: objet.y, rot: objet.rot };
  }
  const ordre = (acteur.type === "coffre") ? ["coffre"]
    : ["arme", "munition", "soin"].includes(categorie) ? ["poches", "sac"] : ["sac", "poches"];
  for ( const lieu of ordre ) {
    if ( !plateaux[lieu] ) continue;
    const p = placeLibre(objet, lieu, plateaux[lieu], autres);
    if ( p ) return { lieu, ...p };
  }
  return { lieu: "", x: 0, y: 0, rot: 0 };
}

export default class AtlasItem extends foundry.documents.Item {

  /** Un objet qui arrive chez un agent ou dans un coffre se range tout seul s'il y a la place. Une armure portée reste sur soi. */
  async _preCreate(data, options, user) {
    const allowed = await super._preCreate(data, options, user);
    if ( allowed === false ) return false;
    const acteur = this.parent;
    if ( !acteur || !["agent", "coffre"].includes(acteur.type) || !OBJETS_PHYSIQUES.includes(this.type) ) return;
    if ( (this.type === "armure") && this.system.equipee && (acteur.type === "agent") ) {
      this.updateSource({ "system.rangement.lieu": "" });
      return;
    }
    const categorie = { arme: "arme", armure: "protection" }[this.type] ?? this.system.categorie;
    const place = trouverPlace(acteur, versSac(this), categorie);
    this.updateSource({ "system.rangement": place });
    if ( place.lieu ) {
      const liste = enAttente.get(acteur.uuid) ?? [];
      liste.push({ ...versSac(this), id: `attente-${liste.length}` });
      enAttente.set(acteur.uuid, liste);
    }
  }

  _onCreate(data, options, userId) {
    super._onCreate(data, options, userId);
    if ( this.parent ) enAttente.delete(this.parent.uuid);
  }
}
