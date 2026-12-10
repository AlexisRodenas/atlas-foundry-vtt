/**
 * Le plan de la mission d'essai : un entrepôt frigorifique. Une seule géométrie, en cases, sert au dessin (un SVG de 100 px par case),
 * aux murs, aux portes et aux lumières : déplacer un mur ici le déplace partout.
 */
export const COLS = 28, ROWS = 18, CASE = 100, METRES = 1.5;

/** Les pièces : [clé, nom, x0, y0, x1, y1]. */
export const PIECES = [
  ["bureau", "Bureau", 5, 1, 11, 7], ["hall", "Accueil", 5, 7, 11, 11], ["vestiaire", "Vestiaire", 5, 11, 11, 17],
  ["entrepot", "Entrepôt", 11, 1, 21, 17], ["froid", "Chambre froide", 21, 1, 27, 8], ["local", "Local technique", 21, 8, 27, 12], ["rituel", "Pièce murée", 21, 12, 27, 17]
];

/** Les murs : une ligne, et ce qui la perce. porte, verrou (fermée à clé), secrete ou fenetre. */
const LIGNES = [
  { x: 5, de: 1, a: 17, perce: [[3, 5, "fenetre"], [8, 10, "porte"]] },
  { x: 11, de: 1, a: 17, perce: [[8, 10, "porte"]] },
  { x: 21, de: 1, a: 17, perce: [[4, 5, "porte"], [9, 10, "verrou"], [14, 15, "secrete"]] },
  { x: 27, de: 1, a: 17, perce: [] },
  { y: 1, de: 5, a: 27, perce: [] },
  { y: 17, de: 5, a: 27, perce: [] },
  { y: 7, de: 5, a: 11, perce: [[8, 9, "porte"]] },
  { y: 11, de: 5, a: 11, perce: [[8, 9, "porte"]] },
  { y: 8, de: 21, a: 27, perce: [] },
  { y: 12, de: 21, a: 27, perce: [[24, 25, "porte"]] }
];

/** Les rayonnages de l'entrepôt : on voit par-dessus un premier, pas derrière un deuxième (murs « limités »). */
const RAYONS = [[13, 2, 14, 7], [16, 2, 17, 7], [13, 11, 14, 16], [16, 11, 17, 16]];

/** La camionnette de l'équipe, garée dans la rue. */
const CAMIONNETTE = [1, 11, 3, 15.5];

const px = n => Math.round(n * CASE);

/** Les morceaux d'une ligne : des murs pleins entre les ouvertures, puis les ouvertures. */
function morceaux(l) {
  const bout = (a, b) => ("x" in l) ? [l.x, a, l.x, b] : [a, l.y, b, l.y];
  const res = [];
  let debut = l.de;
  for ( const [a, b, genre] of l.perce ) {
    if ( a > debut ) res.push([bout(debut, a), "mur"]);
    res.push([bout(a, b), genre]);
    debut = b;
  }
  if ( l.a > debut ) res.push([bout(debut, l.a), "mur"]);
  return res;
}
const SEGMENTS = LIGNES.flatMap(morceaux);
const contour = ([x0, y0, x1, y1]) => [[x0, y0, x1, y0], [x1, y0, x1, y1], [x1, y1, x0, y1], [x0, y1, x0, y0]];

/** Les murs de la scène, au format de Foundry. */
export function murs() {
  const NORMAL = 20, LIMITE = 10, AUCUN = 0;
  const genres = {
    mur: {}, porte: { door: 1 }, verrou: { door: 1, ds: 2 }, secrete: { door: 2 },
    fenetre: { sight: AUCUN, light: AUCUN, sound: LIMITE }
  };
  const mur = (c, o = {}) => ({ c: c.map(px), light: NORMAL, move: NORMAL, sight: NORMAL, sound: NORMAL, dir: 0, door: 0, ds: 0, ...o });
  return [
    ...SEGMENTS.map(([c, genre]) => mur(c, genres[genre])),
    ...RAYONS.flatMap(contour).map(c => mur(c, { light: LIMITE, sight: LIMITE, sound: AUCUN })),
    ...contour(CAMIONNETTE).map(c => mur(c, { sound: AUCUN }))
  ];
}

/** Les lumières : [x, y, lumière vive, lumière faible (en cases), couleur, force, animation]. */
const LUMIERES = [
  ["reverbere", 4.2, 8.2, 0.8, 6, "#ffc37a", 0.22, null],
  ["phares", 2, 10.6, 0, 4, "#fff1d0", 0.15, null, { angle: 110, rotation: 180 }],
  ["neon-accueil", 8, 9, 1, 5, "#cfe6e0", 0.18, { type: "flame", speed: 2, intensity: 2 }],
  ["lampe-bureau", 7.4, 3.2, 0.8, 4, "#ffd28c", 0.25, null],
  ["neon-nord", 15, 8.2, 1, 6, "#c9d8cf", 0.18, null],
  ["neon-sud", 19, 12.5, 0.8, 5, "#c9d8cf", 0.15, { type: "pulse", speed: 2, intensity: 3 }],
  ["froid", 24, 3.5, 0.8, 5, "#7fc4ff", 0.25, null],
  ["tableau-electrique", 26.2, 10, 0.5, 3.5, "#ff5a46", 0.35, { type: "pulse", speed: 3, intensity: 4 }],
  ["bougies", 24, 14.6, 0.8, 4, "#ff9a3c", 0.35, { type: "torch", speed: 3, intensity: 5 }]
];
export const lumieres = () => LUMIERES.map(([cle, x, y, vive, faible, color, alpha, animation, o = {}]) => ({
  cle, x: px(x), y: px(y), rotation: o.rotation ?? 0,
  config: { bright: vive * METRES, dim: faible * METRES, color, alpha, angle: o.angle ?? 360, ...(animation ? { animation } : {}) }
}));

/* -------------------------------------------- */
/*  Le dessin                                   */
/* -------------------------------------------- */

/** Un hasard toujours pareil : le dessin ne change que si on change le plan. */
function hasard(graine) {
  let g = graine;
  return () => ((g = (g * 16807) % 2147483647) - 1) / 2147483646;
}

export function dessin() {
  const h = hasard(20261210), entre = (a, b) => a + (h() * (b - a));
  const n = v => Math.round(v * 10) / 10;
  const rect = (x, y, l, t, fill, o = "") => `<rect x="${n(x * CASE)}" y="${n(y * CASE)}" width="${n(l * CASE)}" height="${n(t * CASE)}" fill="${fill}" ${o}/>`;
  const rond = (x, y, r, fill, o = "") => `<circle cx="${n(x * CASE)}" cy="${n(y * CASE)}" r="${n(r * CASE)}" fill="${fill}" ${o}/>`;
  const trait = (x0, y0, x1, y1, stroke, w, o = "") => `<path d="M${n(x0 * CASE)} ${n(y0 * CASE)}L${n(x1 * CASE)} ${n(y1 * CASE)}" stroke="${stroke}" stroke-width="${w}" fill="none" ${o}/>`;
  const ombre = (x, y, l, t) => rect(x + 0.07, y + 0.09, l, t, "#000", `opacity=".35" rx="6"`);
  const meuble = (x, y, l, t, fill, bord, o = `rx="4"`) => ombre(x, y, l, t) + rect(x, y, l, t, fill, `stroke="${bord}" stroke-width="4" ${o}`);
  const taches = (x0, y0, x1, y1, nb, fill, rMin, rMax, op) => Array.from({ length: nb }, () =>
    `<ellipse cx="${n(entre(x0, x1) * CASE)}" cy="${n(entre(y0, y1) * CASE)}" rx="${n(entre(rMin, rMax) * CASE)}" ry="${n(entre(rMin, rMax) * CASE * 0.7)}" fill="${fill}" opacity="${op}"/>`).join("");
  const sols = {
    beton: `<pattern id="beton" width="400" height="400" patternUnits="userSpaceOnUse"><rect width="400" height="400" fill="#5d6461"/><path d="M0 0H400M0 0V400" stroke="#4d5451" stroke-width="5"/>${Array.from({ length: 70 }, () => `<rect x="${n(entre(0, 396))}" y="${n(entre(0, 396))}" width="${n(entre(2, 7))}" height="${n(entre(2, 5))}" fill="${h() > 0.5 ? "#6a726e" : "#535a57"}"/>`).join("")}</pattern>`,
    moquette: `<pattern id="moquette" width="50" height="50" patternUnits="userSpaceOnUse"><rect width="50" height="50" fill="#4a5560"/><path d="M0 12H50M0 37H50" stroke="#434d57" stroke-width="7"/><path d="M12 0V50M37 0V50" stroke="#505c68" stroke-width="3"/></pattern>`,
    dalles: `<pattern id="dalles" width="100" height="100" patternUnits="userSpaceOnUse"><rect width="100" height="100" fill="#77786f"/><rect width="50" height="50" fill="#6b6c64"/><rect x="50" y="50" width="50" height="50" fill="#6b6c64"/></pattern>`,
    carreaux: `<pattern id="carreaux" width="50" height="50" patternUnits="userSpaceOnUse"><rect width="50" height="50" fill="#8a9a98"/><path d="M0 0H50M0 0V50" stroke="#6d7c7a" stroke-width="4"/></pattern>`,
    metal: `<pattern id="metal" width="100" height="100" patternUnits="userSpaceOnUse"><rect width="100" height="100" fill="#8fa3ad"/><path d="M0 0H100M0 0V100" stroke="#748993" stroke-width="4"/><path d="M20 30l16-10M60 20l16 10M20 70l16 10M64 78l16-10" stroke="#a5b8c1" stroke-width="5"/></pattern>`,
    tole: `<pattern id="tole" width="40" height="40" patternUnits="userSpaceOnUse"><rect width="40" height="40" fill="#4c4f52"/><path d="M6 14l12-8M24 26l12 8" stroke="#5c6064" stroke-width="5"/></pattern>`,
    terre: `<pattern id="terre" width="300" height="300" patternUnits="userSpaceOnUse"><rect width="300" height="300" fill="#4a3d36"/>${Array.from({ length: 60 }, () => `<circle cx="${n(entre(0, 300))}" cy="${n(entre(0, 300))}" r="${n(entre(2, 9))}" fill="${h() > 0.5 ? "#554740" : "#3f332d"}"/>`).join("")}</pattern>`,
    route: `<pattern id="route" width="300" height="300" patternUnits="userSpaceOnUse"><rect width="300" height="300" fill="#34373b"/>${Array.from({ length: 90 }, () => `<rect x="${n(entre(0, 297))}" y="${n(entre(0, 297))}" width="4" height="4" fill="${h() > 0.5 ? "#3f4347" : "#2c2f33"}"/>`).join("")}</pattern>`
  };
  const sol = { bureau: "moquette", hall: "dalles", vestiaire: "carreaux", entrepot: "beton", froid: "metal", local: "tole", rituel: "terre" };
  const s = [];

  // La rue
  s.push(rect(0, 0, COLS, ROWS, "#17191b"), rect(0, 0, 4, ROWS, "url(#route)"), rect(4, 0, 1, ROWS, "#6b6d6c"), trait(4, 0, 4, ROWS, "#9a9c99", 8));
  for ( let y = 0; y < ROWS; y += 1.5 ) s.push(trait(4, y, 5, y, "#585a59", 4));
  for ( let y = 0.5; y < ROWS; y += 2 ) s.push(rect(0.14, y, 0.1, 1.1, "#b9b39a", `opacity=".55"`));
  s.push(taches(0.4, 0.5, 3.6, 17, 8, "#222528", 0.2, 0.6, 0.6));
  s.push(rond(4.5, 7.5, 0.16, "#2b2d2e"), rond(4.5, 7.5, 0.09, "#f7d9a0"));

  // Les sols
  for ( const [cle, , x0, y0, x1, y1] of PIECES ) s.push(rect(x0, y0, x1 - x0, y1 - y0, `url(#${sol[cle]})`));
  s.push(taches(11.5, 1.5, 20.5, 16.5, 16, "#3c423f", 0.15, 0.7, 0.35));

  // La camionnette : le nez vers le haut, la porte arrière vers le bas
  const [cx, cy, cx1, cy1] = CAMIONNETTE, cl = cx1 - cx, ct = cy1 - cy;
  s.push(rect(cx + 0.08, cy + 0.12, cl, ct, "#000", `opacity=".45" rx="26"`), rect(cx, cy, cl, ct, "#23292e", `rx="26" stroke="#0e1113" stroke-width="6"`));
  s.push(rect(cx + 0.2, cy + 0.75, cl - 0.4, 0.5, "#6e8791", `rx="10"`), rect(cx + 0.16, cy + 1.5, cl - 0.32, ct - 1.8, "#2c3339", `rx="8"`));
  for ( const y of [2, 2.6, 3.2] ) s.push(trait(cx + 0.3, cy + y, cx1 - 0.3, cy + y, "#232a2f", 6));
  s.push(rect(cx + 0.14, cy - 0.02, 0.36, 0.16, "#fff0c8", `rx="4"`), rect(cx1 - 0.5, cy - 0.02, 0.36, 0.16, "#fff0c8", `rx="4"`), rect(cx + 0.12, cy1 - 0.12, 0.3, 0.1, "#a3271f"), rect(cx1 - 0.42, cy1 - 0.12, 0.3, 0.1, "#a3271f"));

  // Le bureau : une table de travail, un écran allumé, des classeurs, un canapé
  s.push(rect(6.2, 2.2, 3.6, 3.4, "#5b3f3c", `opacity=".8"`), rect(6.35, 2.35, 3.3, 3.1, "none", `stroke="#7a5650" stroke-width="5"`));
  s.push(meuble(6.6, 2.6, 2.4, 1, "#6d4f36", "#4b3624"), rect(7.5, 2.72, 0.75, 0.16, "#15181a"), rect(7.55, 2.9, 0.65, 0.08, "#7df3c8"), rect(7.6, 3.15, 0.6, 0.2, "#c9c9c0"), rect(6.8, 2.85, 0.4, 0.5, "#e6e0cd", `transform="rotate(-9 700 310)"`), rond(8.72, 2.9, 0.13, "#ffdf9a"));
  s.push(rond(7.9, 4.15, 0.34, "#000", `opacity=".3"`), rond(7.85, 4.05, 0.32, "#2a2d31", `stroke="#15181a" stroke-width="4"`));
  for ( let i = 0; i < 4; i++ ) s.push(meuble(5.2 + (i * 0.62), 1.15, 0.58, 0.55, "#7b8285", "#555c5f", ""), trait(5.35 + (i * 0.62), 1.6, 5.63 + (i * 0.62), 1.6, "#d8dcdb", 4));
  s.push(meuble(9.95, 4.4, 0.85, 2.1, "#3f4d44", "#2b362f", `rx="14"`), rect(10.02, 4.6, 0.5, 0.8, "#4b5c51", `rx="10"`), rect(10.02, 5.5, 0.5, 0.8, "#4b5c51", `rx="10"`));
  s.push(rect(9.2, 6.2, 0.3, 0.42, "#e6e0cd", `transform="rotate(24 935 640)"`), rect(8.4, 5.9, 0.3, 0.42, "#e6e0cd", `transform="rotate(-31 855 610)"`));

  // L'accueil : un comptoir, des chaises, une plante morte
  s.push(meuble(6.6, 7.35, 1.1, 0.5, "#4d5a52", "#333d37"), meuble(9.4, 8.6, 0.7, 2, "#7a6244", "#54432f"), rect(9.5, 8.8, 0.36, 0.5, "#d9d4c4"), rond(9.75, 10.2, 0.12, "#b03a2e"));
  for ( const x of [5.4, 6.1, 6.8] ) s.push(meuble(x, 10.35, 0.5, 0.48, "#8c4b3a", "#5f3226", `rx="8"`));
  s.push(rond(10.55, 7.45, 0.24, "#6b4a35"), ...[0, 60, 120, 180, 240, 300].map(a => `<path d="M1055 745q18 -10 34 -2" stroke="#7d7346" stroke-width="7" fill="none" transform="rotate(${a} 1055 745)"/>`));
  s.push(rect(5.3, 8.5, 0.9, 1, "#39403d", `rx="4"`), rect(5.38, 8.58, 0.74, 0.84, "none", `stroke="#515a56" stroke-width="4"`));

  // Le vestiaire : des casiers, des bancs, deux douches
  for ( let i = 0; i < 7; i++ ) s.push(meuble(5.15 + (i * 0.6), 16.3, 0.56, 0.55, i === 4 ? "#9a5b41" : "#5f7f86", "#3b5258", ""), trait(5.28 + (i * 0.6), 16.42, 5.58 + (i * 0.6), 16.42, "#2f4145", 4));
  s.push(meuble(6, 14.6, 2.8, 0.42, "#8d7350", "#5f4c34"), meuble(6, 12.8, 2.8, 0.42, "#8d7350", "#5f4c34"));
  for ( const y of [11.2, 12.4] ) s.push(rect(9.7, y, 1.15, 1.1, "#a9bab8", `stroke="#5d6c6a" stroke-width="5"`), rond(10.28, y + 0.55, 0.09, "#4a5856"), rond(10.28, y + 0.55, 0.3, "none", `stroke="#8ea19e" stroke-width="4"`));
  s.push(taches(9.9, 12.5, 10.7, 13.4, 5, "#5a1c18", 0.05, 0.2, 0.55), rect(6.5, 14.65, 0.4, 0.3, "#d8d3c2"));

  // L'entrepôt : des rayonnages chargés, des palettes, des traces au sol
  for ( const y of [8, 10] ) s.push(trait(11.3, y, 20.6, y, "#c9a63a", 9, `opacity=".55" stroke-dasharray="70 26"`));
  for ( const [x0, y0, x1, y1] of RAYONS ) {
    s.push(ombre(x0, y0, x1 - x0, y1 - y0), rect(x0, y0, x1 - x0, y1 - y0, "#3d4a55", `stroke="#8a4a24" stroke-width="10"`));
    for ( let y = y0 + 0.12; y < y1 - 0.6; y += 0.82 ) for ( const x of [x0 + 0.12, x0 + 0.53] ) {
      if ( h() < 0.14 ) continue;
      const c = ["#8e7248", "#7c6440", "#98805a", "#6f7c74", "#5f6d78"][Math.floor(h() * 5)], l = entre(0.3, 0.37), t = entre(0.52, 0.7);
      s.push(rect(x, y, l, t, c, `stroke="#3a3024" stroke-width="3"`), trait(x, y + (t / 2), x + l, y + (t / 2), "#c8b48a", 5, `opacity=".6"`));
    }
  }
  const palette = (x, y, caisses) => {
    s.push(ombre(x, y, 1.2, 1.2));
    for ( let i = 0; i < 5; i++ ) s.push(rect(x, y + (i * 0.25), 1.2, 0.18, "#7a6038", `stroke="#54411f" stroke-width="2"`));
    for ( const [dx, dy, l, t, c] of caisses ) s.push(rect(x + dx, y + dy, l, t, c, `stroke="#2f2a22" stroke-width="4"`), trait(x + dx, y + dy, x + dx + l, y + dy + t, "#2f2a22", 3, `opacity=".4"`));
  };
  palette(18.3, 2.2, [[0.1, 0.1, 0.95, 0.95, "#7d8f95"]]);
  palette(18.6, 4.6, [[0.1, 0.1, 0.5, 0.5, "#94764a"], [0.62, 0.35, 0.45, 0.6, "#86693f"]]);
  palette(18.2, 14.9, [[0.12, 0.08, 0.95, 0.5, "#94764a"], [0.2, 0.62, 0.6, 0.45, "#7c6440"]]);
  palette(11.4, 12.8, []);
  // Un chariot élévateur en panne
  s.push(ombre(11.5, 4.2, 1, 1.5), rect(11.5, 4.2, 1, 1.5, "#c48a1e", `rx="10" stroke="#6b4a0d" stroke-width="5"`), rect(11.65, 4.75, 0.7, 0.6, "#26292b", `rx="8"`), rect(11.62, 3.4, 0.14, 0.82, "#55595b"), rect(12.24, 3.4, 0.14, 0.82, "#55595b"));
  // Des traces de quelque chose qu'on a traîné vers la chambre froide, et un arc usé au pied du mur de l'est
  s.push(`<path d="M1780 930C1880 900 1960 640 2090 455" stroke="#5a1c18" stroke-width="34" fill="none" opacity=".38" stroke-linecap="round" stroke-dasharray="120 18 60 30"/>`);
  s.push(`<path d="M2000 1500A100 100 0 0 1 2096 1404" stroke="#8b938f" stroke-width="7" fill="none" opacity=".55"/>`);

  // La chambre froide : des rails, des crochets, une table, ce qu'elle garde
  for ( const x of [22.4, 24, 25.6] ) {
    s.push(trait(x, 1.3, x, 6.2, "#4f626c", 9));
    for ( let y = 1.8; y < 6.2; y += 0.9 ) s.push(rond(x, y, 0.07, "#22303a"), h() < 0.42 ? `<ellipse cx="${n(x * CASE)}" cy="${n((y + 0.1) * CASE)}" rx="24" ry="34" fill="#8e4a44" stroke="#5f2c28" stroke-width="5"/><path d="M${n((x - 0.1) * CASE)} ${n(y * CASE)}l20 22" stroke="#c98d84" stroke-width="5"/>` : "");
  }
  s.push(meuble(22, 6.8, 2.2, 0.8, "#c2ccd0", "#7c8b92"), taches(22.3, 6.9, 23.9, 7.5, 6, "#6b1f1a", 0.06, 0.2, 0.7));
  s.push(taches(25.4, 6.4, 26.7, 7.7, 9, "#55201c", 0.1, 0.42, 0.45), taches(25.5, 6.5, 26.6, 7.6, 14, "#d8d2be", 0.03, 0.08, 0.9));
  s.push(taches(21.3, 1.2, 26.8, 7.8, 24, "#eaf6fb", 0.06, 0.3, 0.16));

  // Le local technique : une armoire électrique, un groupe, des tuyaux
  s.push(trait(21.2, 8.35, 26.8, 8.35, "#8a5b3a", 14), trait(21.2, 8.6, 26.8, 8.6, "#58707a", 10), trait(22.2, 8.35, 22.2, 9.2, "#8a5b3a", 14));
  s.push(meuble(26.3, 9, 0.55, 2, "#6f7477", "#3d4143", ""), rond(26.45, 9.3, 0.07, "#ff4a36"), rond(26.45, 9.6, 0.07, "#ff4a36"), rond(26.45, 9.9, 0.07, "#3b5c44"));
  s.push(meuble(22.2, 10.2, 1.9, 1.2, "#4f6b52", "#2f4131", `rx="10"`), rond(22.8, 10.8, 0.4, "#2b3a2d"), rond(22.8, 10.8, 0.28, "none", `stroke="#5d7a60" stroke-width="5"`), rect(23.4, 10.45, 0.5, 0.35, "#1b241c"));
  s.push(`<path d="M2410 1080C2500 1120 2540 1000 2630 1040" stroke="#1d1f20" stroke-width="10" fill="none"/>`);

  // La pièce murée : le cercle, les bougies, la table
  const X = 24, Y = 14.6;
  s.push(rond(X, Y, 1.75, "none", `stroke="#8f2219" stroke-width="13" opacity=".9"`), rond(X, Y, 1.5, "none", `stroke="#8f2219" stroke-width="5" opacity=".8"`));
  const sommet = i => { const a = ((-90 + (i * 360 / 7)) * Math.PI) / 180; return [X + (1.5 * Math.cos(a)), Y + (1.5 * Math.sin(a))]; };
  s.push(`<path d="${[0, 3, 6, 2, 5, 1, 4].map((i, r) => `${r ? "L" : "M"}${sommet(i).map(v => n(v * CASE)).join(" ")}`).join("")}Z" stroke="#8f2219" stroke-width="7" fill="none" opacity=".85"/>`);
  for ( let i = 0; i < 7; i++ ) { const [x, y] = sommet(i); s.push(rond(x, y, 0.12, "#e6dcc0", `stroke="#a08d5f" stroke-width="3"`), rond(x, y, 0.05, "#ff9a3c")); }
  s.push(meuble(23.55, 14.35, 0.9, 0.5, "#57534b", "#34312b", ""), rect(23.7, 14.45, 0.34, 0.28, "#1d1a17"), rect(24.14, 14.5, 0.22, 0.07, "#c8cbc6"));
  for ( let i = 0; i < 9; i++ ) s.push(rect(entre(21.3, 26.4), entre(16.2, 16.7), entre(0.2, 0.42), entre(0.14, 0.26), "#6b5a50", `stroke="#3a2f29" stroke-width="3"`));

  // Les murs par-dessus, puis les ouvertures
  const epais = { mur: 22 };
  for ( const [c, genre] of SEGMENTS ) if ( (genre === "mur") || (genre === "secrete") ) s.push(trait(...c, "#0d0f10", epais.mur + 8, `stroke-linecap="square"`));
  for ( const [c, genre] of SEGMENTS ) {
    if ( (genre === "mur") || (genre === "secrete") ) s.push(trait(...c, "#2c3133", epais.mur, `stroke-linecap="square"`), trait(...c, "#3f4649", 6));
    if ( genre === "fenetre" ) s.push(trait(...c, "#0d0f10", 22), trait(...c, "#8fb4bf", 10));
    if ( (genre === "porte") || (genre === "verrou") ) s.push(trait(...c, "#1a1512", 22), trait(...c, genre === "verrou" ? "#59636a" : "#7b5a3a", 12));
  }
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${COLS * CASE}" height="${ROWS * CASE}" viewBox="0 0 ${COLS * CASE} ${ROWS * CASE}"><defs>${Object.values(sols).join("")}</defs>${s.filter(Boolean).join("\n")}</svg>\n`;
}
