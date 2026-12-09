/** Ce que montre l'onglet Corps : la silhouette en mosaïque, l'état de chaque zone, les saignements, la survie, les infections. */
import { ATLAS } from "../config.mjs";
import { ZONES, genreZone, seuilSurvie } from "../regles.mjs";

const loc = k => game.i18n.localize(k);
const fmt = (k, d) => game.i18n.format(k, d);

/** La tête et les jambes sont au féminin, le torse et les bras au masculin. */
const FEMININ = new Set(["tete", "jambeG", "jambeD"]);
const accord = (zone, cle) => loc(`ATLAS.Corps.Etat.${cle}${FEMININ.has(zone) ? "F" : ""}`);

/**
 * La silhouette vue de face, en gros pixels : sa droite est à gauche de l'écran, comme sur un schéma médical.
 * h tête, t torse, r bras droit, l bras gauche, R jambe droite, L jambe gauche.
 */
const FIGURE = [
  "......hhhhh......", ".....hhhhhhh.....", ".....hhhhhhh.....", ".....hhhhhhh.....", "......hhhhh......", ".......hhh.......",
  "...rrtttttttll...", "..rrrtttttttlll..", "..rr.ttttttt.ll..", "..rr.ttttttt.ll..", "..rr.ttttttt.ll..", "..rr.ttttttt.ll..",
  "..rr.ttttttt.ll..", "..rr.ttttttt.ll..", "..rr.ttttttt.ll..", "..rr.ttttttt.ll..", "..rr.RRR.LLL.ll..", ".rrr.RRR.LLL.lll.",
  ".....RRR.LLL.....", ".....RRR.LLL.....", ".....RRR.LLL.....", ".....RRR.LLL.....", ".....RRR.LLL.....", ".....RRR.LLL.....",
  ".....RRR.LLL.....", "....RRRR.LLLL...."];
const CAR = { h: "tete", t: "torse", r: "brasD", l: "brasG", R: "jambeD", L: "jambeG" };
const NUMEROS = { tete: [85, 28], torse: [85, 108], brasD: [30, 120], brasG: [140, 120], jambeD: [65, 212], jambeG: [105, 212] };
const CASES = {};
FIGURE.forEach((ligne, y) => [...ligne].forEach((c, x) => { const z = CAR[c]; if ( z ) (CASES[z] ??= []).push([x, y]); }));

/** La classe d'une zone sur la silhouette : sa couleur, et le clignotement d'un saignement. */
function classeZone(e) {
  const base = e.perdu ? (e.prothese ? "prothese" : "perdu") : (e.fracture ? "fracture" : (e.sonne ? "sonne" : "ok"));
  return base + (e.saigne ? ` saigne${e.saigne}` : "");
}

/** Les états d'une zone, en mots : [classe, texte]. */
function etats(zone, e) {
  const t = [];
  if ( e.perdu && e.prothese ) t.push(["e-mal", e.abime ? loc("ATLAS.Corps.Etat.protheseAbimee") : loc("ATLAS.Corps.Etat.prothese")]);
  else if ( e.perdu ) t.push(["e-grave", accord(zone, "perdu")]);
  if ( e.fracture ) t.push(["e-grave", loc("ATLAS.Corps.Etat.fracture")]);
  if ( e.sonne ) t.push(["e-mal", accord(zone, "sonne")]);
  if ( e.saigne === 1 ) t.push(["e-mal", loc("ATLAS.Corps.Etat.saigne")]);
  if ( e.saigne === 2 ) t.push(["e-grave", loc("ATLAS.Corps.Etat.saigneGrave")]);
  return t.length ? t.map(([classe, texte]) => ({ classe, texte })) : [{ classe: "e-ok", texte: accord(zone, "intact") }];
}

/** La silhouette en SVG, avec le cadre autour de la zone choisie. */
function silhouette(corps, choisie) {
  let svg = ZONES.map(z => {
    const rects = CASES[z].map(([x, y]) => `<rect x="${(x * 10) + 0.5}" y="${(y * 10) + 0.5}" width="9" height="9"${(x + y) % 2 ? ' class="alt"' : ""}/>`).join("");
    const [tx, ty] = NUMEROS[z];
    return `<g class="zone ${classeZone(corps[z])}" data-action="zone" data-zone="${z}">${rects}<text x="${tx}" y="${ty}">${ATLAS.zones[z].d10}</text></g>`;
  }).join("");
  const c = CASES[choisie] ?? CASES.torse, xs = c.map(p => p[0]), ys = c.map(p => p[1]);
  const x0 = Math.min(...xs), y0 = Math.min(...ys);
  svg += `<rect class="cadre" x="${(x0 * 10) - 2}" y="${(y0 * 10) - 2}" width="${((Math.max(...xs) - x0 + 1) * 10) + 4}" height="${((Math.max(...ys) - y0 + 1) * 10) + 4}"/>`;
  return svg;
}

/** Le détail de la zone choisie : ce qu'elle a, ce que fait la table, les soins possibles. */
function detail(zone, e) {
  const genre = genreZone(zone), membre = (genre === "bras") || (genre === "jambe");
  const lignes = [];
  if ( e.perdu && e.prothese ) lignes.push(fmt("ATLAS.Corps.Detail.prothese", { type: loc(ATLAS.protheses[e.prothese]).toLowerCase() }));
  else if ( e.perdu ) lignes.push(loc(`ATLAS.Corps.Detail.perdu.${genre}`));
  if ( e.fracture ) lignes.push(loc(`ATLAS.Corps.Detail.fracture.${genre}`));
  if ( e.sonne ) lignes.push(loc("ATLAS.Corps.Detail.sonne"));
  if ( e.saigne === 1 ) lignes.push(loc("ATLAS.Corps.Detail.saigne"));
  if ( e.saigne === 2 ) lignes.push(loc(membre ? "ATLAS.Corps.Detail.saigneGraveMembre" : "ATLAS.Corps.Detail.saigneGrave"));
  if ( !lignes.length ) lignes.push(`${accord(zone, "intact")}.`);
  const actions = [];
  if ( e.saigne === 1 ) actions.push({ op: "bandage", label: "ATLAS.Corps.Action.bandage" });
  if ( (e.saigne === 2) && membre ) actions.push({ op: "garrot", label: "ATLAS.Corps.Action.garrot" });
  if ( e.saigne === 2 ) actions.push({ op: "biologie", label: "ATLAS.Corps.Action.biologie" });
  if ( e.perdu && e.prothese && e.abime ) actions.push({ op: "reparer", label: "ATLAS.Corps.Action.reparer" });
  return {
    k: zone, label: ATLAS.zones[zone].label, d10: ATLAS.zones[zone].d10, etat: e, saigne: String(e.saigne), lignes, actions,
    table: (e.perdu && e.prothese) ? "" : fmt("ATLAS.Corps.Table", {
      leger: loc(`ATLAS.Corps.Effets.${genre}.leger`), grave: loc(`ATLAS.Corps.Effets.${genre}.grave`)
    }),
    tete: genre === "tete", membre, perdu: e.perdu
  };
}

/** Tout le contexte de l'onglet Corps. */
export function contexteCorps(actor, choisie = "torse") {
  const s = actor.system, corps = s.corps;
  if ( !ZONES.includes(choisie) ) choisie = "torse";
  const cases = n => Array.from({ length: 3 }, (_, i) => ({ on: i < n }));
  return {
    silhouette: silhouette(corps, choisie),
    zones: ZONES.map(z => ({ k: z, label: ATLAS.zones[z].label, d10: ATLAS.zones[z].d10, etats: etats(z, corps[z]), choisie: z === choisie })),
    detail: detail(choisie, corps[choisie]),
    saignements: ZONES.filter(z => corps[z].saigne).map(z => ({ label: ATLAS.zones[z].label, grave: corps[z].saigne === 2 })),
    survie: {
      ...s.survie, a0: s.pv.value <= 0,
      reussitesCases: cases(s.survie.reussites), echecsCases: cases(s.survie.echecs),
      prochainSeuil: seuilSurvie(s.chutes)
    },
    infections: s.infections.map((inf, i) => ({ ...inf, i })),
    zonesListe: Object.fromEntries([["", "ATLAS.Corps.ZoneAucune"], ...ZONES.map(z => [z, ATLAS.zones[z].label])]),
    resume: ZONES.flatMap(z => {
      const t = etats(z, corps[z]).filter(x => x.classe !== "e-ok");
      return t.length ? [`${loc(ATLAS.zones[z].label)} : ${t.map(x => x.texte).join(", ")}.`] : [];
    })
  };
}
