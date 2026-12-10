/** Les adversaires (R241 à R249) et les coffres : des entités, des ennemis humains, et un modèle par catégorie. */
import { CATEGORIES } from "../../module/regles.mjs";
import { placeLibre } from "../../module/sac.mjs";
import { jeton } from "./agents.mjs";
import { idDe, porte, stats } from "./outils.mjs";

const JETONS = "systems/atlas/assets/jetons";

/** La fiche d'un monstre : les valeurs de sa catégorie, puis ce qu'elle change. */
function monstre(cle, nom, categorie, sort, { img, taille = 1, pv, endurance, ...system } = {}) {
  const c = CATEGORIES[categorie], source = img ?? `${JETONS}/${cle}.svg`;
  const PV = pv ?? c.pv, E = endurance ?? c.endurance;
  return {
    _id: idDe(`acteurs/${cle}`), cle, name: nom, type: "monstre", img: source, sort,
    system: {
      categorie, pv: { value: PV, max: PV }, endurance: { value: E, max: E }, recuperation: 6, esquive: c.esquive, armure: 0, attaque: c.attaque,
      degats: c.degats, typeDegats: "tranchant", portee: "melee", vitesse: 30, vue: "", reactions: ["eviter"], resistances: "", faiblesses: "", briques: "", notes: "", ...system
    },
    prototypeToken: jeton(nom, source, { width: taille, height: taille }),
    items: [], effects: [], flags: {}, ownership: { default: 0 }, _stats: stats()
  };
}

export const entites = () => [
  monstre("goule", "Goule", "II", 100, {
    armure: 1, typeDegats: "tranchant", vitesse: 40, vue: "1d6", reactions: ["eviter"], resistances: "Froid", faiblesses: "Argent",
    briques: "Régénération : 2 PV au début de son tour, sauf si elle a pris du feu depuis son dernier tour.\nRepaire : elle connaît chaque recoin de sa chambre froide.",
    notes: "L'exemple des règles (R243). Elle mange ce qui est mort, et garde le reste au frais. Ses griffes laissent une blessure qui sent la viande froide."
  }),
  monstre("rampant", "Rampant", "I", 200, {
    typeDegats: "perforant", vitesse: 45, vue: "1d4", reactions: ["eviter"], faiblesses: "Feu, lumière vive",
    briques: "Nuée : il n'est jamais seul. Chaque rampant en plus contre la même cible lui donne 1 dé d'avantage, deux au plus.",
    notes: "Un exemple de petite entité : longue comme un chien, trop de coudes. Proposition à essayer."
  })
];

export const humains = () => [
  monstre("cultiste", "Cultiste", "I", 100, {
    typeDegats: "tranchant", reactions: ["eviter"],
    notes: "Un couteau, une robe cousue à la main, et une certitude. Il fuit si le rituel est interrompu (R248 : un ennemi humain n'a pas de brique)."
  }),
  monstre("mercenaire", "Mercenaire", "II", 200, {
    armure: 2, typeDegats: "perforant", portee: "distance", reactions: ["eviter", "encaisser"],
    notes: "Fusil d'assaut, gilet pare-balles, payé d'avance. Il se rend si on le paie mieux. Son tir fait un bruit de 5."
  }),
  monstre("agent-rival", "Agent rival", "II", 300, {
    armure: 1, typeDegats: "perforant", portee: "distance", vitesse: 35, reactions: ["eviter", "parer"],
    notes: "Il cherche la même chose que l'escouade, pour quelqu'un d'autre. Pistolet avec silencieux : bruit 1."
  })
];

const ROLES = {
  I: "Un danger seul, une gêne en groupe.", II: "Un agent seul y laisse des plumes.", III: "Toute l'escouade est occupée.",
  IV: "L'escouade s'est préparée, ou elle fuit.", V: "On le contient. On ne le bat pas."
};
export const modelesCategorie = () => Object.keys(CATEGORIES).map((c, i) => monstre(`categorie-${c.toLowerCase()}`, `Modèle : catégorie ${c}`, c, (i + 1) * 100, {
  img: "icons/svg/skull.svg", notes: `${ROLES[c]} Les valeurs de départ de sa catégorie (R241) : copie la fiche, change son nom, puis ajoute ses briques (R244).`
}));

/** Les coffres : une grille hors de la fiche, remplie d'avance. */
export function coffres(materiel) {
  const coffre = (cle, nom, sort, cols, rows, description, contenu) => {
    const poses = [], plateau = { cols, rows };
    const items = contenu.map(([k, quantite], i) => {
      const o = materiel.get(k), vu = { id: String(i), forme: o.system.forme, poches: 0 };
      const p = placeLibre(vu, "coffre", plateau, poses);
      if ( !p ) throw new Error(`${nom} : plus de place pour ${o.name}`);
      poses.push({ ...vu, lieu: "coffre", ...p });
      return porte(cle, o, { rangement: { lieu: "coffre", ...p }, ...(quantite ? { quantite } : {}), copie: i });
    });
    return {
      _id: idDe(`acteurs/${cle}`), cle, name: nom, type: "coffre", img: `${JETONS}/caisse.svg`, sort, system: { cols, rows, description },
      prototypeToken: jeton(nom, `${JETONS}/caisse.svg`, { actorLink: true, disposition: 0, displayBars: 0, bar1: { attribute: null }, bar2: { attribute: null } }),
      items, effects: [], flags: {}, ownership: { default: 0 }, _stats: stats()
    };
  };
  return [
    coffre("caisse-d-armurerie", "Caisse d'armurerie", 100, 10, 6, "Ce que l'organisation laisse dans la camionnette. Rien n'est noté, tout est compté.",
      [["fusil-d-assaut"], ["munition-556", 3], ["gilet-pare-balles"], ["munition-9-mm", 4], ["munition-9-mm-argent", 1], ["bandage", 5], ["trousse", 1], ["lampe"], ["silencieux"], ["grenade", 2]]),
    coffre("casier-du-vestiaire", "Casier du vestiaire", 200, 6, 4, "Le casier 12, forcé récemment. Une odeur de javel.",
      [["crochets"], ["drogue-de-combat", 1], ["munition-12-argent", 1], ["couteau"]])
  ];
}
