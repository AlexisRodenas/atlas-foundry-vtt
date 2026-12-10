/** Les compendiums « Modules » et « Usages libres », tirés du catalogue (docs/modules.md). */
import { systemeModule } from "./agents.mjs";
import { dossiers, objet } from "./outils.mjs";

/** Les mêmes icônes que dans module/catalogue.mjs. */
const ICONES = { ouvert: "icons/svg/book.svg", maitrise: "icons/svg/sword.svg", specialite: "icons/svg/statue.svg", origine: "icons/svg/mystery-man.svg", pouvoir: "icons/svg/lightning.svg" };
const PALIERS = { 1: "Palier I", 2: "Palier II", 3: "Palier III" };

/** Où va un module : par origine, par spécialité, par palier pour la liste ouverte, par école et chemin pour les pouvoirs. */
function rangement(m, cat) {
  if ( m.genre === "origine" ) return ["1. Origines", cat.origines.find(o => o.cle === m.origine).nom];
  if ( m.genre === "specialite" ) return ["2. Spécialités", cat.specialites.find(s => s.cle === m.specialite).nom];
  if ( m.genre === "maitrise" ) return ["3. Maîtrises"];
  if ( m.genre === "ouvert" ) return ["4. Liste ouverte", PALIERS[m.palier]];
  const ecole = cat.ecoles.find(e => e.cle === m.ecole);
  return ["5. Pouvoirs", ecole.nom, ecole.chemins.find(c => c.cle === m.chemin).nom];
}

/** Les 161 modules, chacun à sa place. */
export function modules(cat) {
  const d = dossiers("modules", "Item"), parCle = new Map();
  // Les dossiers, dans l'ordre des règles
  for ( const o of cat.origines ) if ( cat.modules.some(m => m.origine === o.cle) ) d.chemin("1. Origines", o.nom);
  for ( const s of cat.specialites ) d.chemin("2. Spécialités", s.nom);
  d.chemin("3. Maîtrises");
  for ( const p of Object.values(PALIERS) ) d.chemin("4. Liste ouverte", p);
  for ( const e of cat.ecoles ) for ( const c of e.chemins ) d.chemin("5. Pouvoirs", e.nom, c.nom);
  cat.modules.forEach((m, i) => {
    const o = objet(`modules/${m.cle}`, { nom: m.nom, type: "module", img: ICONES[m.genre], folder: d.chemin(...rangement(m, cat)), sort: (i + 1) * 100, system: systemeModule(m) });
    parCle.set(m.cle, o);
  });
  return { parCle, documents: [...parCle.values()].map(o => ({ ...o, _key: `!items!${o._id}` })), dossiers: d.liste() };
}

const TYPES = { bloodmancie: "perforant", pyromancie: "feu", cryomancie: "froid", telekinesie: "contondant", telepathie: "mental", teleportation: "contondant", mediumnite: "necrose" };
const TAILLES = ["petite", "moyenne", "grande", "énorme"];

/**
 * Les crans de chaque exemple du tableau des règles (R134), dans l'ordre des quatre tailles :
 * dg dégâts, po poids, di distance, zo zone, co complexité. Le plus haut donne toujours la taille de l'exemple.
 */
const CRANS = {
  bloodmancie: [{ co: 1, di: 1 }, { dg: 2, di: 1, zo: 1 }, { dg: 3, di: 1, zo: 1 }, { dg: 4, di: 1, zo: 3 }],
  pyromancie: [{ di: 1, zo: 1, co: 1 }, { dg: 2, di: 2, zo: 1 }, { dg: 3, di: 2, zo: 3 }, { dg: 4, di: 3, zo: 4 }],
  cryomancie: [{ di: 1, zo: 1, co: 1 }, { dg: 2, di: 2, zo: 1 }, { dg: 1, di: 2, zo: 3 }, { dg: 4, di: 2, zo: 4 }],
  telekinesie: [{ po: 1, di: 1 }, { dg: 1, po: 2, di: 2 }, { dg: 3, po: 3, di: 2, zo: 2 }, { dg: 4, po: 4, di: 2, zo: 4 }],
  telepathie: [{ di: 1, zo: 1, co: 1 }, { di: 2, zo: 1, co: 2 }, { di: 2, zo: 3, co: 3 }, { di: 4, zo: 4, co: 4 }],
  teleportation: [{ po: 1, di: 1 }, { po: 2, di: 2 }, { po: 2, di: 3, co: 3 }, { po: 4, di: 4 }],
  mediumnite: [{ di: 1, zo: 1, co: 1 }, { di: 2, zo: 1, co: 2 }, { di: 2, zo: 3, co: 3 }, { di: 4, zo: 4, co: 4 }]
};
const NOMS = { dg: "degats", po: "poids", di: "distance", zo: "zone", co: "complexite" };
const majuscule = s => s.charAt(0).toUpperCase() + s.slice(1);

/** Quatre modèles par école, un par taille : on les glisse sur une fiche, puis on les règle. */
export function usagesLibres(cat) {
  const d = dossiers("usages-libres", "Item"), documents = [];
  for ( const e of cat.ecoles ) {
    const folder = d.chemin(e.nom);
    cat.usageLibre.exemples[e.cle].forEach((exemple, taille) => {
      const crans = { degats: 0, poids: 0, distance: 0, zone: 0, complexite: 0 };
      for ( const [k, v] of Object.entries(CRANS[e.cle][taille]) ) crans[NOMS[k]] = v;
      if ( Math.max(...Object.values(crans)) !== (taille + 1) ) throw new Error(`${e.nom}, ${exemple} : les crans ne donnent pas la taille ${TAILLES[taille]}`);
      const o = objet(`usages-libres/${e.cle}/${taille}`, {
        nom: majuscule(exemple), type: "libre", img: "icons/svg/aura.svg", folder, sort: (taille + 1) * 100,
        system: { ecole: e.cle, ecole2: "", crans, typeDegats: TYPES[e.cle], description: `Modèle de taille ${TAILLES[taille]} (${e.nom}) : change le nom, les crans et cette description pour en faire le tien.` }
      });
      documents.push({ ...o, _key: `!items!${o._id}` });
    });
  }
  return { documents, dossiers: d.liste() };
}
