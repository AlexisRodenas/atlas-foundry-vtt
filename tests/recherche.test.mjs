/** Les tests du moteur de recherche du guide, et du Markdown qui le remplit. Utilisation : node tests/recherche.test.mjs */
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { chercher, extrait, motsCherches, normaliser } from "../module/recherche.mjs";
import { enHTML, enLigne, lireGuide } from "../tools/markdown.mjs";

let reussis = 0, echoues = 0;
function test(nom, f) {
  try { f(); reussis++; } catch(e) { echoues++; console.error(`✗ ${nom}\n  ${e.message}`); }
}

const blocs = [
  { page: "a", titre: "La santé mentale", texte: "La santé mentale", entete: true },
  { page: "a", titre: "La santé mentale", texte: "R72 Quand une entité apparaît, on lance Esprit. Raté : on perd la santé mentale écrite sur sa fiche." },
  { page: "b", titre: "Le combat", texte: "R7 Un assaut coûte de l'endurance." },
  { page: "b", titre: "Le combat", texte: "Sauter un obstacle : Acrobatie." }
];

test("sans accents, lettre pour lettre", () => {
  assert.equal(normaliser("Écœuré l’Été"), "ecœure l'ete");
  assert.equal(normaliser("Écœuré l’Été").length, "Écœuré l’Été".length);
});
test("les mots d'une lettre ne comptent pas, les numéros si", () => assert.deepEqual(motsCherches("à R42, l'été 7"), ["r42", "l'ete", "7"]));
test("accents et majuscules ignorés", () => assert.equal(chercher(blocs, "SANTE")[0].bloc, blocs[0]));
test("tous les mots doivent y être", () => {
  assert.equal(chercher(blocs, "santé entité").length, 1);
  assert.equal(chercher(blocs, "santé obstacle").length, 0);
});
test("un mot du titre compte pour les autres", () => assert.equal(chercher(blocs, "combat obstacle").length, 1));
test("le début d'un mot, pas son milieu", () => {
  const r = chercher(blocs, "saut");
  assert.equal(r.length, 1);
  assert.equal(r[0].bloc, blocs[3]);
});
test("un numéro de règle est entier", () => {
  assert.equal(chercher(blocs, "R7").length, 1);
  assert.equal(chercher(blocs, "R72").length, 1);
});
test("rien à chercher", () => assert.deepEqual(chercher(blocs, "  "), []));
test("l'extrait surligne le bon passage", () => {
  const r = chercher(blocs, "entite")[0];
  const m = extrait(r.bloc.texte, r.marques);
  assert.deepEqual(m.filter(x => x.marque).map(x => x.texte), ["entité"]);
  assert.equal(m.map(x => x.texte).join(""), r.bloc.texte);
});
test("un long texte est coupé autour du mot", () => {
  const texte = `${"blabla ".repeat(80)}endurance ${"blabla ".repeat(80)}`;
  const r = chercher([{ titre: "", texte }], "endurance")[0];
  const m = extrait(texte, r.marques).map(x => x.texte).join("");
  assert.ok(m.length < 190 && m.includes("endurance") && m.startsWith("…") && m.endsWith("…"));
});

test("Markdown : gras, code, liens et renvois", () => {
  assert.equal(enLigne("**Gras** `+5` (R42), [texte](x.md)"), '<b>Gras</b> <code>+5</code> (<a data-regle="R42">R42</a>), texte');
  assert.equal(enLigne("a < b & c"), "a &lt; b &amp; c");
});
test("Markdown : une règle, une liste et sa sous-liste, un tableau", () => {
  assert.equal(enHTML(["- **R1.** Un jet."]), '<p class="regle" data-ancre="R1"><b>R1</b> Un jet.</p>');
  assert.equal(enHTML(["- a", "  - b", "- c"]), "<ul><li>a<ul><li>b</li></ul></li><li>c</li></ul>");
  assert.equal(enHTML(["| A | B |", "| --- | --- |", "| 1 | 2 |"]), "<table><thead><tr><th>A</th><th>B</th></tr></thead><tbody><tr><td>1</td><td>2</td></tr></tbody></table>");
});
test("le guide livré est à jour avec les documents", () => {
  const lire = f => readFileSync(new URL(`../docs/${f}`, import.meta.url), "utf8");
  const attendu = lireGuide([{ cle: "fiche", nom: "La fiche", texte: lire("fiche.md") }, { cle: "regles", nom: "Les règles", texte: lire("regles.md") }, { cle: "modules", nom: "Les modules", texte: lire("modules.md") }]);
  const livre = JSON.parse(readFileSync(new URL("../catalogue/guide-fr.json", import.meta.url), "utf8"));
  assert.deepEqual(livre, attendu, "lance node tools/guide.mjs");
});

console.log(`${reussis} réussis, ${echoues} échoués`);
process.exit(echoues ? 1 : 0);
