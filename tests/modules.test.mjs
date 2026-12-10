// Tests des modules et du catalogue : node tests/modules.test.mjs
import { readFileSync } from "node:fs";
import { analyser, apportsDuNiveau, attaquePouvoir, effetsModules, lireCout, manques, modulesPossibles, palierMax, prixAuChoix, prixUnitaire, ressourceDe } from "../module/modules.mjs";
import { cleDe, enJSON, lire } from "../tools/catalogue.mjs";
let ok = 0, ko = 0;
const eq = (nom, a, b) => { const s = JSON.stringify(a) === JSON.stringify(b); s ? ok++ : ko++; if (!s) console.log("ÉCHEC", nom, JSON.stringify(a), "≠", JSON.stringify(b)); };

// Paliers et apports de chaque niveau (R110, R111)
eq("paliers", [1, 3, 4, 6, 7, 10].map(palierMax), [1, 1, 2, 2, 3, 3]);
eq("niveau 1", apportsDuNiveau(1), { auChoix: 1, specialite: "depart", origine: "niveau1" });
eq("niveau 2", apportsDuNiveau(2), { auChoix: 1, specialite: null, origine: null });
eq("niveaux 3, 6, 9 : la liste", [3, 6, 9].map(n => apportsDuNiveau(n).specialite), ["liste", "liste", "liste"]);
eq("niveau 5 : l'origine", apportsDuNiveau(5), { auChoix: 2, specialite: null, origine: "niveau5" });
eq("niveau 10 : le sommet", apportsDuNiveau(10), { auChoix: 3, specialite: "sommet", origine: null });
// 17 modules au niveau 10 : 10 au choix, signature, 3 de la liste, sommet, 2 de l'origine
let total = 0;
for ( let n = 1; n <= 10; n++ ) {
  const a = apportsDuNiveau(n);
  total += 1 + ({ depart: 1, liste: 1, sommet: 1 }[a.specialite] ?? 0) + (a.origine ? 1 : 0);
}
eq("17 modules au niveau 10", total, 17);

// Ce qui manque pour prendre un module (R112)
const cat = lire();
const m = cle => cat.modules.find(x => x.cle === cle);
const hugo = { caracs: { force: 20, agilite: 50 }, modules: new Set(["vigilant", "coriace"]) };
eq("Rapide : rien ne manque", manques(m("rapide"), hugo, { palier: 1 }), []);
eq("Vigilant : déjà pris", manques(m("vigilant"), hugo, { palier: 1 }).map(x => x.type), ["deja"]);
eq("Maîtrise d'armes : plusieurs fois", manques(m("maitrise-d-armes"), { ...hugo, modules: new Set(["maitrise-d-armes"]) }), []);
eq("Coup lourd : Force 50", manques(m("coup-lourd"), hugo), [{ type: "carac", cle: "force", min: 50 }]);
eq("Sentinelle au niveau 3 : palier II", manques(m("sentinelle"), hugo, { palier: 1 }).map(x => x.type), ["palier"]);
eq("Sentinelle au niveau 4", manques(m("sentinelle"), hugo, { palier: 2 }), []);
eq("Lutteur sans Bagarreur", manques(m("lutteur"), hugo, { palier: 2 }), [{ type: "module", cle: "bagarreur" }]);
eq("Épines demande Arme de sang", manques(m("epines"), hugo, { palier: 2 }), [{ type: "module", cle: "arme-de-sang" }]);
eq("une signature ne se prend pas au choix", manques(m("marquer"), hugo).map(x => x.type), ["reserve"]);
eq("un module de l'origine non plus", manques(m("mue"), hugo).map(x => x.type), ["reserve"]);
eq("la liste d'une spécialité est ouverte à tous (R120)", manques(m("breche"), hugo, { palier: 1 }), []);
const possibles = modulesPossibles(cat.modules, hugo, { palier: 1 });
eq("au niveau 1, aucun module de palier II", possibles.some(x => x.palier > 1), false);
eq("au niveau 1, tous les rangs 1 des pouvoirs", possibles.filter(x => x.genre === "pouvoir").length, 14);
eq("effets : Coriace et Rapide", effetsModules([m("coriace"), m("rapide"), m("breche")]), { pvParNiveau: 2, vitesse: 10, initiative: 0 });

// Le catalogue suit docs/modules.md
eq("clés", [cleDe("Tir à la tête"), cleDe("Ça n'a jamais eu lieu"), cleDe("Maîtrise d'armes")], ["tir-a-la-tete", "ca-n-a-jamais-eu-lieu", "maitrise-d-armes"]);
eq("six origines", cat.origines.map(o => o.cle), ["humain", "changelin", "hybride-des-profondeurs", "etre-artificiel", "ruche", "psychique"]);
eq("sept spécialités, chacune avec six modules", cat.specialites.map(s => s.liste.length), [6, 6, 6, 6, 6, 6, 6]);
eq("le départ d'Intervention", m("elan") && cat.specialites[0].depart.familles, ["epaule", "lourdes"]);
eq("sept écoles, deux chemins de trois rangs", cat.ecoles.map(e => e.chemins.flatMap(c => c.rangs).length), [6, 6, 6, 6, 6, 6, 6]);
eq("l'humain choisit ses modules", [cat.origines[0].niveau1.palier, cat.origines[0].niveau5.palier], [1, 2]);
eq("catalogue/modules-fr.json est à jour (node tools/catalogue.mjs)",
  readFileSync(new URL("../catalogue/modules-fr.json", import.meta.url), "utf8") === enJSON(cat), true);

// Ce que dit le texte d'un module
const ecole = cle => cat.ecoles.find(e => e.cle === cle);
const lu = cle => analyser(m(cle), ecole(m(cle).ecole));
eq("Protéger : 1 d'endurance, une fois par tour", [lu("proteger").cout, lu("proteger").limite], ["1 d'endurance", "1 fois par tour"]);
eq("Se disperser : en réaction, une fois par combat", [lu("se-disperser").usage, lu("se-disperser").limite], ["réaction", "1 fois par combat"]);
eq("Élan grandit aux niveaux 4 et 7", lu("elan").evolution, [{ niveau: 4, texte: "Jusqu'à 6 au-dessus" }, { niveau: 7, texte: "Jusqu'à 8 au-dessus" }]);
eq("chaque module évolutif dit ses niveaux", cat.modules.filter(x => x.evolutif && !lu(x.cle).evolution.length).map(x => x.nom), []);
eq("le prix d'un rang suit l'école", ["etincelle", "epines", "fouille"].map(k => lu(k).cout), ["2 d'endurance", "4 PV", "4 de santé mentale"]);
eq("lire un prix", [lireCout("4 de santé mentale"), lireCout("2 PV"), lireCout("selon l'arme")], [{ n: 4, ressource: "sm" }, { n: 2, ressource: "pv" }, null]);
eq("Arme de sang : quatre prix au choix, selon le rang", prixAuChoix(m("arme-de-sang").description).map(c => [c.n, c.ressource, c.rang, c.lignes[1]?.valeur]),
  [[1, "pv", 1, "d4"], [3, "pv", 1, "d8"], [6, "pv", 2, "d10"], [10, "pv", 3, "d12"]]);
eq("un module sans tableau n'a pas de prix au choix", prixAuChoix(m("etincelle").description), []);
eq("Transfusion se paie au point", [prixUnitaire(lu("transfusion").cout), prixUnitaire("2 PV")], [{ n: 1, ressource: "pv" }, null]);
eq("la ressource d'une école", cat.ecoles.filter(e => e.prix).map(e => ressourceDe(e.prix)), ["pv", "endurance", "endurance", "endurance", "sm", "endurance", "sm"]);
eq("Étincelle : un dé de feu, trois au niveau 7", [attaquePouvoir(m("etincelle"), 1), attaquePouvoir(m("etincelle"), 7)?.des], [{ des: "1d6", type: "feu", zone: false }, "3d6"]);
eq("Épines : tout ce qui est collé, 3d6 au niveau 7", [attaquePouvoir(m("epines"), 4), attaquePouvoir(m("epines"), 8)?.des], [{ des: "2d6", type: "perforant", zone: true }, "3d6"]);
eq("Hémorragie : touche sans dégâts tout de suite", attaquePouvoir(m("hemorragie"), 7)?.des, null);
eq("Embrasement : brûle, sans dé tout de suite", attaquePouvoir(m("embrasement"), 7), { des: null, type: "contondant", zone: true });
eq("Pas : n'attaque pas", attaquePouvoir(m("pas"), 1), null);
console.log(`${ok} réussis, ${ko} échoués`);
if ( ko ) process.exit(1);
