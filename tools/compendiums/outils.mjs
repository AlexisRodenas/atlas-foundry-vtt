/** Ce qui sert à tous les compendiums : des identifiants stables, les dossiers et la carte d'identité des documents. */
import { createHash } from "node:crypto";
import { readFileSync } from "node:fs";

export const RACINE = new URL("../../", import.meta.url);
export const lireJSON = chemin => JSON.parse(readFileSync(new URL(chemin, RACINE), "utf8"));
const systeme = lireJSON("system.json");

const LETTRES = "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789";

/**
 * L'identifiant d'un document, tiré de sa clé : le même à chaque fabrication. Une fiche glissée dans un monde
 * garde donc son lien vers le compendium d'une version à l'autre.
 */
export function idDe(cle) {
  return [...createHash("sha256").update(`atlas:${cle}`).digest()].slice(0, 16).map(o => LETTRES[o % LETTRES.length]).join("");
}

export const stats = () => ({ coreVersion: systeme.compatibility.verified, systemId: "atlas", systemVersion: systeme.version });

/** Les dossiers d'un compendium : chemin("Armes", "Lames") les crée au besoin et renvoie l'identifiant du dernier. */
export function dossiers(pack, type) {
  const faits = new Map();
  const chemin = (...noms) => {
    let parent = null;
    noms.forEach((nom, i) => {
      const cle = noms.slice(0, i + 1).join("/");
      if ( !faits.has(cle) ) {
        const _id = idDe(`${pack}/dossier/${cle}`);
        faits.set(cle, { _id, _key: `!folders!${_id}`, name: nom, type, folder: parent, sorting: "m", sort: (faits.size + 1) * 100, color: null, description: "", flags: {}, _stats: stats() });
      }
      parent = faits.get(cle)._id;
    });
    return parent;
  };
  return { chemin, liste: () => [...faits.values()] };
}

/** Un objet (arme, armure, objet, module ou usage libre). */
export function objet(cle, { nom, type, img, folder = null, sort = 0, system }) {
  return {
    _id: idDe(cle), name: nom, type, img, folder, sort, system, effects: [], flags: {},
    ownership: { default: 0 }, _stats: stats()
  };
}

/** Le même objet, porté par un acteur : sa propre copie, et l'endroit où il est rangé. */
export function porte(acteur, o, { rangement, ...system } = {}) {
  const source = `Compendium.atlas.${o.type === "module" ? "modules" : o.type === "libre" ? "usages-libres" : "equipement"}.Item.${o._id}`;
  const copie = structuredClone(o);
  return {
    ...copie, _id: idDe(`${acteur}/${o._id}/${system.copie ?? 0}`), folder: null,
    system: { ...copie.system, ...Object.fromEntries(Object.entries(system).filter(([k]) => k !== "copie")), ...(rangement ? { rangement } : {}) },
    _stats: { ...stats(), compendiumSource: source }
  };
}
