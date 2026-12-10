// Tests des règles chiffrées : node tests/regles.test.mjs
import { valeursAgent, lireJet, formuleJet, degatsSubis, avancerJauge, maitrise, malusFatigue, tempsAvantTour,
  chanceReussite, seuilSurvie, lireSurvie, zoneHumaine, genreZone, effetZone, pertesSaignements, saignementsGraves, surcharge,
  perteFatigue, formuleInitiative, coutForcer, desPortee, paliersFranchis, risqueControle, progresse, prixLibre, usageLibre } from "../module/regles.mjs";
let ok = 0, ko = 0;
const eq = (nom, a, b) => { const s = JSON.stringify(a) === JSON.stringify(b); s ? ok++ : ko++; if (!s) console.log("ÉCHEC", nom, JSON.stringify(a), "≠", JSON.stringify(b)); };
// Hugo, l'agent de la fiche
const hugo = { force: 20, agilite: 50, constitution: 40, stamina: 40, intelligence: 50, esprit: 30, presence: 30 };
const v = valeursAgent(hugo, 1, { perception: 10 });
eq("PV Hugo", v.pvMax, 20); eq("SM Hugo", v.smMax, 20); eq("endurance", v.enduranceMax, 10); eq("récup", v.recuperation, 6);
eq("esquive", v.esquive, 100); eq("perception passive", v.perceptionPassive, 90); eq("déplacement", [v.cases, v.metres], [6, 9]); eq("poids", v.poidsMax, 30);
eq("niveau 4 : +3 PV par niveau, +3 SM", [valeursAgent(hugo, 4).pvMax, valeursAgent(hugo, 4).smMax], [29, 23]);
eq("niveau 10, Constitution 50 : 49 PV", valeursAgent({ ...hugo, constitution: 50 }, 10).pvMax, 49);
eq("Coriace : +2 PV par niveau", [valeursAgent(hugo, 1, { pvParNiveau: 2 }).pvMax, valeursAgent(hugo, 4, { pvParNiveau: 2 }).pvMax], [22, 37]);
eq("maîtrise", [maitrise(1), maitrise(3), maitrise(4), maitrise(6), maitrise(7), maitrise(10)], [10, 10, 15, 15, 20, 20]);
eq("fatigue", [malusFatigue(0), malusFatigue(2), malusFatigue(9)], [0, -20, -50]);
// Jets
eq("Léa 47 + 70", lireJet(47, 117, 100), { reussi: true, extreme: null });
eq("30 + 70 = 100 raté", lireJet(30, 100, 100), { reussi: false, extreme: null });
eq("2 à 5 au-dessus du seuil : raté, sans catastrophe", lireJet(3, 103, 80), { reussi: false, extreme: null });
eq("2 à 5 sous le seuil : catastrophe", lireJet(3, 60, 80), { reussi: false, extreme: "catastrophe" });
eq("1 : super catastrophe pour tout le monde", lireJet(1, 150, 80), { reussi: false, extreme: "superCatastrophe" });
eq("critique même en dessous", lireJet(97, 127, 160), { reussi: true, extreme: "critique" });
eq("1 et 100", [lireJet(1, 71, 80).extreme, lireJet(100, 130, 160).extreme], ["superCatastrophe", "superCritique"]);
eq("formules", [formuleJet(70), formuleJet(70, 1), formuleJet(60, -2, -10), formuleJet(50, 5)], ["1d100 + 70", "1d100 + 70 + 1d10", "1d100 + 60 - 2d10 - 10", "1d100 + 50 + 3d10"]);
// Dégâts
eq("pistolet sur la goule", degatsSubis({ degats: 6, armure: 1 }), { pertes: 5, armureUtilisee: 1, armureTraversee: true });
eq("griffes sur Hugo, encaisser", degatsSubis({ degats: 8, armure: 2, encaisser: true }), { pertes: 4, armureUtilisee: 4, armureTraversee: true });
eq("encaisser sans armure", degatsSubis({ degats: 8, armure: 0, encaisser: true, constitution: 40 }).pertes, 4);
eq("super critique", degatsSubis({ degats: 8, armure: 3, superCritique: true }).pertes, 8);
eq("armure qui arrête tout", degatsSubis({ degats: 2, armure: 3 }), { pertes: 0, armureUtilisee: 3, armureTraversee: false });
eq("tête visée : l'armure ne compte pas", degatsSubis({ degats: 8, armure: 3, sansArmure: true }), { pertes: 8, armureUtilisee: 0, armureTraversee: false });
eq("tête visée, encaisser : Constitution ÷ 10", degatsSubis({ degats: 8, armure: 3, sansArmure: true, encaisser: true, constitution: 40 }).pertes, 4);
// Jauge : Hugo 30, goule 40, boss 110, 12 tours (comme le schéma)
let cs = [{ id: "Hugo", jauge: 0, vitesse: 30 }, { id: "Goule", jauge: 0, vitesse: 40 }, { id: "Boss", jauge: 0, vitesse: 110 }], ordre = [], actif = null;
for (let i = 0; i < 12; i++) {
  if (actif) cs.find(c => c.id === actif).jauge -= 100;
  const r = avancerJauge(cs); cs = cs.map(c => ({ ...c, jauge: r.jauges[c.id] })); actif = r.gagnant; ordre.push(actif);
}
eq("ordre des 12 tours", ordre.join(","), "Boss,Goule,Boss,Hugo,Boss,Goule,Boss,Hugo,Boss,Goule,Boss,Hugo");
eq("égalité : le plus rapide", avancerJauge([{ id: "a", jauge: 0, vitesse: 30 }, { id: "b", jauge: 20, vitesse: 10 }]).gagnant, "a");
eq("temps avant tour", [tempsAvantTour(100, 30), tempsAvantTour(20, 30)], [0, 1]);
// Chances de réussite
eq("score 0 contre 100 : seulement 96 à 100", chanceReussite(0, 0, 0, 100), 5);
eq("score 50 contre 100 : 51 à 95, plus 96 à 100", chanceReussite(50, 0, 0, 100), 50);
eq("score 200 : 1 à 5 ratent toujours", chanceReussite(200, 0, 0, 100), 95);
eq("un avantage aide", chanceReussite(50, 1, 0, 100) > chanceReussite(50, 0, 0, 100), true);
eq("un désavantage gêne", chanceReussite(50, -1, 0, 100) < chanceReussite(50, 0, 0, 100), true);
eq("la fatigue compte", chanceReussite(50, 0, -20, 100), 30);
eq("score 50 + 1d10 contre 100 : 50 + 5,5", chanceReussite(50, 1, 0, 100), 56);
// Survie
eq("seuils de survie", [seuilSurvie(0), seuilSurvie(1), seuilSurvie(2)], [80, 90, 100]);
eq("survie réussie", lireSurvie(40, 90, 80), { releve: false, reussites: 1, echecs: 0 });
eq("survie ratée", lireSurvie(30, 80, 80), { releve: false, reussites: 0, echecs: 1 });
eq("survie 1 à 5", lireSurvie(3, 120, 80), { releve: false, reussites: 0, echecs: 2 });
eq("survie 96 : debout", lireSurvie(97, 150, 80).releve, true);
// Le corps
eq("table humaine", [1, 2, 5, 6, 7, 8, 9, 10].map(zoneHumaine), ["tete", "torse", "torse", "brasG", "brasD", "jambeG", "jambeD", null]);
eq("genres", ["tete", "brasD", "jambeG", "torse"].map(genreZone), ["tete", "bras", "jambe", "torse"]);
eq("tête, léger : sonné", effetZone({}, "tete", false).effet, "sonne");
eq("tête, léger : l'état", effetZone({}, "tete", false).etat.sonne, true);
eq("tête, grave : assommé", effetZone({}, "tete", true).effet, "assomme");
eq("torse, grave", effetZone({ saigne: 1 }, "torse", true).etat.saigne, 2);
eq("torse, léger sur un grave : reste grave", effetZone({ saigne: 2 }, "torse", false).etat.saigne, 2);
eq("bras, léger : lâche", effetZone({}, "brasG", false).effet, "lache");
eq("jambe, léger : tombe", effetZone({}, "jambeD", false).effet, "tombe");
eq("bras, grave : fracture", effetZone({}, "brasD", true).etat.fracture, true);
eq("bras cassé, grave : perdu", effetZone({ fracture: true }, "brasD", true), { etat: { sonne: false, fracture: false, perdu: true, prothese: "", abime: false, saigne: 2 }, effet: "membrePerdu" });
eq("prothèse, grave : abîmée", effetZone({ perdu: true, prothese: "technologique" }, "jambeD", true).effet, "protheseAbimee");
eq("membre perdu sans prothèse", effetZone({ perdu: true }, "jambeD", true).effet, "absent");
eq("saignements", pertesSaignements({ torse: { saigne: 1 }, brasG: { saigne: 2 }, jambeD: { saigne: 2 } }, [4, 2]), 7);
eq("saignements graves", saignementsGraves({ torse: { saigne: 1 }, brasG: { saigne: 2 } }), 1);
// Le poids
eq("pas de surcharge", surcharge(20, 30), { trop: 0, malus: 0 });
eq("2 kg de trop : une tranche", surcharge(32, 30), { trop: 2, malus: 10 });
eq("7 kg de trop : deux tranches", surcharge(37, 30), { trop: 7, malus: 20 });
// Bilan du 9 décembre
eq("fatigue et endurance", [0, 1, 2, 3, 4, 5].map(perteFatigue), [0, 0, 0, 1, 2, 3]);
eq("initiative d'un agent", formuleInitiative({ agilite: 50 }), "1d50 + 25");
eq("initiative Vigilant", formuleInitiative({ agilite: 50, bonus: 20 }), "1d50 + 45");
eq("initiative d'un monstre", formuleInitiative({ esquive: 90 }), "1d50 + 20");
eq("forcer", [coutForcer(0), coutForcer(1), coutForcer(3)], [{ endurance: 3, sm: 0 }, { endurance: 0, sm: 3 }, { endurance: 0, sm: 9 }]);
eq("portées", [desPortee(8, 10), desPortee(15, 10), desPortee(25, 10), desPortee(25, 0)], [0, 1, null, 0]);
eq("paliers franchis", [paliersFranchis(20, 14, 20), paliersFranchis(20, 4, 20), paliersFranchis(10, 9, 20), paliersFranchis(14, 13, 20)], [[75], [75, 50, 25], [50], []]);
eq("perdre le contrôle", [risqueControle(15, 20), risqueControle(9, 20), risqueControle(4, 20)], [0, 10, 25]);
eq("progression", [progresse(41, 20), progresse(40, 20)], [true, false]);
// L'usage libre des pouvoirs (R131 à R136)
const feu = { ressource: "endurance", bruit: 3, rang: 2 }, esprit = { ressource: "sm", bruit: 0, rang: 1 };
eq("prix par taille", [0, 1, 2, 3].map(i => prixLibre(i, "endurance")), [1, 3, 6, 10]);
eq("moitié prix en santé mentale", [0, 1, 2, 3].map(i => prixLibre(i, "sm")), [1, 2, 3, 5]);
const voiture = usageLibre({ poids: 3, distance: 2 }, { niveau: 5, ecoles: [feu] });
eq("une voiture à 5 cases : grande, 6 d'endurance", [voiture.cle, voiture.prix, voiture.rangDemande, voiture.possible, voiture.bruit, voiture.des, voiture.distance],
  ["grande", [{ ressource: "endurance", n: 6 }], 2, true, 4, null, 5]);
const flammes = usageLibre({ degats: 2, distance: 2 }, { niveau: 4, ecoles: [feu] });
eq("un jet de flammes au niveau 4 : 2d8", [flammes.cle, flammes.des], ["moyenne", "2d8"]);
eq("le dé suit l'aspect dégâts, pas la taille", usageLibre({ degats: 1, zone: 3 }, { niveau: 1, ecoles: [feu] }).des, "1d4");
eq("rang trop petit", usageLibre({ zone: 4 }, { ecoles: [feu] }).possible, false);
const brouillard = usageLibre({ zone: 2 }, { ecoles: [feu, esprit] });
eq("deux écoles : les deux prix, le plus petit rang", [brouillard.prix, brouillard.possible], [[{ ressource: "endurance", n: 3 }, { ressource: "sm", n: 2 }], true]);
eq("le plus petit des deux rangs décide", usageLibre({ zone: 3 }, { ecoles: [feu, esprit] }).possible, false);
eq("un geste complexe demande un jet", [usageLibre({ complexite: 1 }, { ecoles: [feu] }).seuil, usageLibre({ complexite: 2 }, { ecoles: [feu] }).seuil, usageLibre({ complexite: 4 }, { ecoles: [feu] }).seuil], [null, 100, 140]);
console.log(`${ok} réussis, ${ko} échoués`);
