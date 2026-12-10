/**
 * Écrit catalogue/guide-fr.json depuis docs/fiche.md, docs/regles.md et docs/modules.md : les pages de la touche GUIDE.
 * Le même contenu sert au compendium des règles (tools/compendiums.mjs).
 * Utilisation : node tools/guide.mjs
 */
import { readFileSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { lireGuide } from "./markdown.mjs";

const racine = join(dirname(fileURLToPath(import.meta.url)), "..");
const lire = f => readFileSync(join(racine, "docs", f), "utf8");
const guide = lireGuide([
  { cle: "fiche", nom: "La fiche", texte: lire("fiche.md") },
  { cle: "regles", nom: "Les règles", texte: lire("regles.md") },
  { cle: "modules", nom: "Les modules", texte: lire("modules.md") }
]);
const pages = guide.livres.reduce((n, l) => n + l.sections.length, 0);
if ( !pages ) throw new Error("Aucune page dans le guide");
writeFileSync(join(racine, "catalogue", "guide-fr.json"), `${JSON.stringify(guide, null, 1)}\n`);
console.log(`catalogue/guide-fr.json : ${guide.livres.length} livres, ${pages} pages, ${Object.keys(guide.regles).length} règles`);
