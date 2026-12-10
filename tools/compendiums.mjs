/**
 * Les compendiums du système, tirés des règles, du catalogue et de tools/compendiums/.
 *   node tools/compendiums.mjs     écrit packs/, assets/jetons/ et assets/scenes/
 * À lancer avec Foundry fermé (il garde les compendiums ouverts), après tools/catalogue.mjs et tools/guide.mjs.
 */
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import { agents } from "./compendiums/agents.mjs";
import { coffres, entites, humains, modelesCategorie } from "./compendiums/entites.mjs";
import { equipement } from "./compendiums/equipement.mjs";
import { jetons } from "./compendiums/jetons.mjs";
import { avecCles, journaux } from "./compendiums/journaux.mjs";
import { mission } from "./compendiums/mission.mjs";
import { modules, usagesLibres } from "./compendiums/modules.mjs";
import { RACINE, dossiers, lireJSON } from "./compendiums/outils.mjs";
import { dessin } from "./compendiums/plan.mjs";

const chemin = relatif => fileURLToPath(new URL(relatif, RACINE));

/** Les clés que demande la fabrication, pour un acteur et ses objets. */
function acteurAvecCles({ cle, ...a }) {
  return { ...a, _key: `!actors!${a._id}`, items: a.items.map(i => ({ ...i, _key: `!actors.items!${a._id}.${i._id}` })) };
}

/** Tous les documents, par compendium. */
export function compendiums() {
  const cat = lireJSON("catalogue/modules-fr.json"), materiel = equipement(), mods = modules(cat), libres = usagesLibres(cat);
  const d = dossiers("acteurs", "Actor");
  const range = (nom, liste) => { const folder = d.chemin(nom); return liste.map(a => ({ ...a, folder })); };
  const acteurs = [
    ...range("1. Agents prêts à jouer", agents(cat, materiel.parCle, mods.parCle)),
    ...range("2. Entités", entites()),
    ...range("3. Ennemis humains", humains()),
    ...range("4. Modèles par catégorie", modelesCategorie()),
    ...range("5. Coffres", coffres(materiel.parCle))
  ];
  const sansCle = new Map(acteurs.map(({ cle, ...a }) => [cle, a]));
  return {
    regles: journaux().map(avecCles),
    modules: [...mods.dossiers, ...mods.documents],
    equipement: [...materiel.dossiers, ...materiel.documents],
    "usages-libres": [...libres.dossiers, ...libres.documents],
    acteurs: [...d.liste(), ...acteurs.map(acteurAvecCles)],
    mission: [mission(sansCle)]
  };
}

/** Écrire les images, puis fabriquer les compendiums. */
async function fabriquer() {
  const { compilePack } = await import("@foundryvtt/foundryvtt-cli");
  mkdirSync(chemin("assets/jetons"), { recursive: true });
  mkdirSync(chemin("assets/scenes"), { recursive: true });
  for ( const [nom, svg] of Object.entries(jetons()) ) writeFileSync(chemin(`assets/jetons/${nom}.svg`), svg);
  writeFileSync(chemin("assets/scenes/entrepot.svg"), dessin());

  for ( const [pack, documents] of Object.entries(compendiums()) ) {
    const source = mkdtempSync(join(tmpdir(), `atlas-${pack}-`));
    try {
      for ( const doc of documents ) writeFileSync(join(source, `${doc._key.replace(/[^\w]/g, "_")}.json`), JSON.stringify(doc));
      rmSync(chemin(`packs/${pack}`), { recursive: true, force: true });
      await compilePack(source, chemin(`packs/${pack}`), { log: false });
      console.log(`packs/${pack} : ${documents.length} documents, dossiers compris`);
    } finally {
      rmSync(source, { recursive: true, force: true });
    }
  }
}

if ( import.meta.url === pathToFileURL(process.argv[1] ?? "").href ) await fabriquer();
