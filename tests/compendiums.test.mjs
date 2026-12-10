/** Les compendiums : des identifiants uniques, des liens qui mènent quelque part, des agents permis par les règles. */
import { test } from "node:test";
import assert from "node:assert/strict";
import { existsSync } from "node:fs";
import { ATLAS } from "../module/config.mjs";
import { surcharge } from "../module/regles.mjs";
import { MODELES_SAC, NIVEAUX_POCHES, verifierPlace } from "../module/sac.mjs";
import { compendiums } from "../tools/compendiums.mjs";
import { RACINE, lireJSON } from "../tools/compendiums/outils.mjs";
import { COLS, ROWS, dessin, murs } from "../tools/compendiums/plan.mjs";

const tous = compendiums(), systeme = lireJSON("system.json");
const { acteurs, equipement, modules, regles, "usages-libres": libres, mission: [aventure] } = tous;
const vrais = l => l.filter(d => !d._key.startsWith("!folders!"));
const agents = vrais(acteurs).filter(a => a.type === "agent");
const objets = [...vrais(equipement), ...vrais(modules), ...vrais(libres), ...vrais(acteurs).flatMap(a => a.items)];

test("chaque compendium est déclaré, et rien de plus", () => {
  assert.deepEqual(systeme.packs.map(p => p.name).sort(), Object.keys(tous).sort());
  assert.deepEqual([...systeme.packFolders[0].packs].sort(), Object.keys(tous).sort());
  for ( const p of systeme.packs ) assert.equal(p.path, `packs/${p.name}`);
});

test("les identifiants sont valides et uniques", () => {
  for ( const [nom, docs] of Object.entries(tous) ) {
    const ids = docs.map(d => d._id);
    assert.equal(new Set(ids).size, ids.length, nom);
    for ( const id of ids ) assert.match(id, /^[A-Za-z0-9]{16}$/);
  }
  for ( const a of vrais(acteurs) ) assert.equal(new Set(a.items.map(i => i._id)).size, a.items.length, a.name);
});

test("chaque document est dans un dossier qui existe, et aucun dossier n'est vide", () => {
  for ( const pack of ["modules", "equipement", "usages-libres", "acteurs"] ) {
    const dossiers = new Set(tous[pack].filter(d => d._key.startsWith("!folders!")).map(d => d._id));
    for ( const d of vrais(tous[pack]) ) assert.ok(dossiers.has(d.folder), `${pack} : ${d.name}`);
    const utiles = new Set(tous[pack].map(d => d.folder));
    for ( const d of tous[pack].filter(x => dossiers.has(x._id)) ) assert.ok(utiles.has(d._id), `${pack} : dossier vide, ${d.name}`);
  }
});

test("tout le catalogue est là", () => {
  assert.equal(vrais(modules).length, lireJSON("catalogue/modules-fr.json").modules.length);
  assert.equal(vrais(libres).length, 28);
});

test("les objets n'utilisent que des choix connus", () => {
  for ( const { name, type, system: s } of objets ) {
    if ( type === "arme" ) assert.ok((s.famille in ATLAS.familles) && (s.typeDegats in ATLAS.typesDegats) && ((s.portee ?? "melee") in ATLAS.portees), name);
    if ( type === "objet" ) assert.ok((s.categorie in ATLAS.categoriesObjet) && ((s.usage ?? "") in ATLAS.usages) && ((s.accessoire ?? "") in ATLAS.accessoires), name);
    if ( type === "module" ) assert.ok(s.genre in ATLAS.genresModule, name);
    if ( type === "libre" ) assert.ok(s.typeDegats in ATLAS.typesDegats, name);
  }
});

test("chaque calibre d'arme a sa munition", () => {
  const calibres = new Set(vrais(equipement).filter(o => o.system.categorie === "munition").map(o => o.system.calibre));
  for ( const a of vrais(equipement).filter(o => (o.type === "arme") && o.system.calibre) ) assert.ok(calibres.has(a.system.calibre), `${a.name} : ${a.system.calibre}`);
});

test("les agents : leurs objets tiennent dans leurs poches et leur sac, sans dépasser le poids", () => {
  for ( const a of agents ) {
    const plateaux = { poches: NIVEAUX_POCHES[a.system.equipement.poches], sac: MODELES_SAC[a.system.equipement.sac] };
    const poses = a.items.map(i => ({ id: i._id, forme: i.system.forme, poches: i.system.poches, ...i.system.rangement })).filter(o => o.lieu);
    for ( const o of poses ) assert.equal(verifierPlace(o, o.lieu, o.x, o.y, o.rot, plateaux[o.lieu], poses), null, a.name);
    const poids = a.items.reduce((t, i) => t + ((i.system.poids ?? 0) * (i.system.quantite ?? 1)), 0), max = 10 + (a.system.caracs.stamina / 2);
    assert.equal(surcharge(poids, max).malus, 0, `${a.name} : ${poids} kg pour ${max}`);
  }
});

test("les agents : huit accès rapides qui mènent à ce qu'ils ont", () => {
  for ( const a of agents ) {
    assert.equal(a.system.acces.length, ATLAS.casesAcces);
    for ( const k of a.system.acces.filter(Boolean) ) {
      const [sorte, cle] = k.split(":");
      assert.ok(sorte === "item" ? a.items.some(i => i._id === cle) : cle in { talent: ATLAS.talents, domaine: ATLAS.domaines, carac: ATLAS.caracteristiques }[sorte], `${a.name} : ${k}`);
    }
  }
});

test("les liens des journaux mènent à une page", () => {
  const pages = new Set(regles.flatMap(j => j.pages.map(p => `${j._id}.JournalEntryPage.${p._id}`)));
  const textes = [...regles, ...aventure.journal].flatMap(j => j.pages.map(p => [p.name, p.text.content]));
  let liens = 0;
  for ( const [nom, texte] of textes ) {
    assert.ok(!/data-regle|undefined/.test(texte), nom);
    for ( const [, cible] of texte.matchAll(/@UUID\[Compendium\.atlas\.regles\.JournalEntry\.([^\]]+)\]/g) ) { liens++; assert.ok(pages.has(cible), nom); }
  }
  assert.ok(liens > 80);
});

test("la mission : jetons, épingles et murs sont à leur place", () => {
  const [scene] = aventure.scenes, acteursMission = new Set(aventure.actors.map(a => a._id)), pages = new Set(aventure.journal[0].pages.map(p => p._id));
  for ( const t of scene.tokens ) assert.ok(acteursMission.has(t.actorId), t.name);
  for ( const n of scene.notes ) assert.ok(pages.has(n.pageId), n.text);
  const cases = scene.tokens.map(t => `${t.x},${t.y}`);
  assert.equal(new Set(cases).size, cases.length);
  for ( const { x, y } of [...scene.tokens, ...scene.notes, ...scene.lights] ) assert.ok((x >= 0) && (y >= 0) && (x < COLS * 100) && (y < ROWS * 100));
  for ( const m of murs() ) assert.ok((m.c[0] !== m.c[2]) || (m.c[1] !== m.c[3]));
  assert.equal(murs().filter(m => m.door).length, 8);
});

test("les images du système existent", () => {
  const images = new Set(JSON.stringify(tous).match(/systems\/atlas\/[\w./-]+/g));
  assert.ok(images.size > 8);
  for ( const i of images ) assert.ok(existsSync(new URL(i.replace("systems/atlas/", ""), RACINE)), i);
});

test("le plan se dessine toujours pareil", () => assert.equal(dessin(), dessin()));
