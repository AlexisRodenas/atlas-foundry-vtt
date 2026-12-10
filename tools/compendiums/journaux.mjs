/** Le compendium « Règles » : les mêmes pages que la touche GUIDE (catalogue/guide-fr.json), en journaux à montrer aux joueurs. */
import { idDe, lireJSON, stats } from "./outils.mjs";

const PACK = "Compendium.atlas.regles";

/** Une page de texte d'un journal. */
export const page = (cle, nom, html, sort) => ({
  _id: idDe(cle), name: nom, type: "text", sort, title: { show: true, level: 1 },
  text: { format: 1, content: html }, system: {}, src: null, image: {}, video: { controls: true, volume: 0.5 }, ownership: { default: -1 }, flags: {}, _stats: stats()
});

/** Un journal, que les joueurs peuvent lire une fois dans le monde. */
export const journal = (cle, nom, pages, sort, o = {}) => ({
  _id: idDe(cle), name: nom, pages, categories: [], folder: null, sort, ownership: { default: 2 }, flags: {}, _stats: stats(), ...o
});

export function journaux() {
  const { livres, regles } = lireJSON("catalogue/guide-fr.json");
  const journalDe = new Map(livres.flatMap(l => l.sections.map(s => [s.cle, l.cle])));
  const lienRegle = (tout, r, texte) => {
    const section = regles[r];
    if ( !section ) return texte;
    return `@UUID[${PACK}.JournalEntry.${idDe(`regles/${journalDe.get(section)}`)}.JournalEntryPage.${idDe(`regles/${section}`)}]{${texte}}`;
  };
  return livres.map((l, i) => journal(`regles/${l.cle}`, l.nom, l.sections.map((s, j) => page(`regles/${s.cle}`, s.titre,
    s.html.replace(/<a data-regle="(R\d+)">(.*?)<\/a>/g, lienRegle).replace(/ data-ancre="[^"]*"/g, ""), (j + 1) * 100)), (i + 1) * 100));
}

/** Les clés que demande la fabrication, pour un journal et ses pages. */
export const avecCles = j => ({ ...j, _key: `!journal!${j._id}`, pages: j.pages.map(p => ({ ...p, _key: `!journal.pages!${j._id}.${p._id}` })) });
