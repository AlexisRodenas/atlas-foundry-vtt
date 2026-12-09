// Tests du sac et des poches : node tests/sac.test.mjs
import { lireForme, ecrireForme, tourner, dimensions, casesObjet, verifierPlace, placeLibre, objetEn, formeAgrandie, MODELES_SAC, NIVEAUX_POCHES } from "../module/sac.mjs";
let ok = 0, ko = 0;
const eq = (nom, a, b) => { const s = JSON.stringify(a) === JSON.stringify(b); s ? ok++ : ko++; if (!s) console.log("ÉCHEC", nom, JSON.stringify(a), "≠", JSON.stringify(b)); };

eq("un L", lireForme("##,#."), [[0, 0], [1, 0], [0, 1]]);
eq("forme vide : une case", lireForme(""), [[0, 0]]);
eq("aller-retour", ecrireForme(lireForme("###,.#.")), "###,.#.");
eq("un quart de tour du L", ecrireForme(tourner(lireForme("##,#."), 1)), "##,.#");
eq("quatre quarts : la même forme", ecrireForme(tourner(lireForme("###,#.."), 4)), "###,#..");
eq("dimensions du fusil", dimensions(lireForme("#####,#....")), [5, 2]);
eq("poches : en ligne", casesObjet({ forme: "##,##", poches: 2 }, "poches"), [[0, 0], [1, 0]]);
eq("pas dans les poches", casesObjet({ forme: "####", poches: 0 }, "poches"), []);

const sac = MODELES_SAC.sacoche, poches = NIVEAUX_POCHES.base;
const fusil = { id: "f", forme: "#####,#....", poches: 0, lieu: "sac", x: 0, y: 0, rot: 0 };
const trousse = { id: "t", forme: "##,##", poches: 1, lieu: "", x: 0, y: 0, rot: 0 };
eq("la trousse à côté du fusil", verifierPlace(trousse, "sac", 4, 1, 0, sac, [fusil]), null);
eq("sur le fusil : pris", verifierPlace(trousse, "sac", 0, 0, 0, sac, [fusil]), "prise");
eq("au bord : ça dépasse", verifierPlace(trousse, "sac", 5, 0, 0, sac, [fusil]), "depasse");
eq("le fusil n'entre pas dans les poches", verifierPlace(fusil, "poches", 0, 0, 0, poches, []), "tropGros");
eq("première place libre", placeLibre(trousse, "sac", sac, [fusil]), { x: 1, y: 1, rot: 0 });
eq("tourner pour caser", placeLibre({ id: "b", forme: "####", poches: 0, rot: 0 }, "sac", { cols: 2, rows: 4 }, []), { x: 0, y: 0, rot: 1 });
eq("plein : pas de place", placeLibre(trousse, "sac", { cols: 2, rows: 2 }, [{ ...trousse, id: "u", lieu: "sac" }]), null);
eq("qui est sur la case", objetEn([fusil], "sac", 0, 1)?.id, "f");
eq("case vide", objetEn([fusil], "sac", 1, 1), null);
eq("pistolet + silencieux", formeAgrandie("##,#.", 1), "###,#..");
eq("sans accessoire", formeAgrandie("##,#.", 0), "##,#.");
console.log(`${ok} réussis, ${ko} échoués`);
