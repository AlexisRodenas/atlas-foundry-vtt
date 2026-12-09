/**
 * Le sac et les poches (R227), sans dépendance à Foundry : des grilles où chaque objet a sa forme.
 * Les poches sont une rangée de cases à portée de main : un objet y prend 1 ou 2 cases, sans forme.
 * Le sac est une grille : l'objet y garde sa forme et peut tourner.
 *
 * Un objet, ici : {id, forme, poches, lieu, x, y, rot}.
 *   forme  : les lignes de la forme, « # » pour une case, séparées par des virgules (« ##,#. » : un L).
 *   poches : le nombre de cases qu'il prend dans les poches (0 : il n'y va pas).
 *   lieu   : "poches", "sac", "coffre", ou "" s'il n'est pas rangé.
 */

/** Les modèles de sac, achetés à l'armurerie. */
export const MODELES_SAC = {
  sacoche: { cols: 6, rows: 4 },
  sacADos: { cols: 8, rows: 5 },
  grandSac: { cols: 10, rows: 6 }
};

/** Les poches, qu'on améliore : deux rangées de 4, 5 ou 6 cases. */
export const NIVEAUX_POCHES = {
  base: { cols: 4, rows: 2 },
  gilet: { cols: 5, rows: 2 },
  harnais: { cols: 6, rows: 2 }
};

/** Les cases d'une forme écrite (« ##,#. »), en [x, y]. Une forme vide ou illisible donne une seule case. */
export function lireForme(forme) {
  const lignes = String(forme ?? "").split(/[,/\n]/).map(l => l.trim()).filter(l => l.length);
  const cases = [];
  lignes.forEach((l, y) => [...l].forEach((c, x) => { if ( (c === "#") || (c === "X") || (c === "x") ) cases.push([x, y]); }));
  return cases.length ? normaliser(cases) : [[0, 0]];
}

/** Ramener une forme contre le coin en haut à gauche. */
function normaliser(cases) {
  const mx = Math.min(...cases.map(c => c[0])), my = Math.min(...cases.map(c => c[1]));
  return cases.map(([x, y]) => [x - mx, y - my]);
}

/** Écrire des cases sous forme de texte (l'inverse de lireForme). */
export function ecrireForme(cases) {
  const [w, h] = dimensions(cases);
  const set = new Set(cases.map(([x, y]) => `${x},${y}`));
  return Array.from({ length: h }, (_, y) => Array.from({ length: w }, (_, x) => set.has(`${x},${y}`) ? "#" : ".").join("")).join(",");
}

/** Tourner des cases d'un quart de tour dans le sens des aiguilles d'une montre, rot fois. */
export function tourner(cases, rot = 0) {
  let c = cases;
  for ( let i = 0; i < (((rot % 4) + 4) % 4); i++ ) {
    const h = Math.max(...c.map(p => p[1])) + 1;
    c = c.map(([x, y]) => [h - 1 - y, x]);
  }
  return normaliser(c);
}

/** Largeur et hauteur d'un ensemble de cases. */
export function dimensions(cases) {
  return [Math.max(...cases.map(p => p[0])) + 1, Math.max(...cases.map(p => p[1])) + 1];
}

/** Les cases qu'un objet occupe dans un lieu, avant décalage (x, y). Vide s'il ne peut pas y aller. */
export function casesObjet(objet, lieu = objet.lieu, rot = objet.rot) {
  if ( lieu === "poches" ) return Array.from({ length: Math.max(0, objet.poches ?? 1) }, (_, i) => [i, 0]);
  return tourner(lireForme(objet.forme), rot);
}

/** Les cases prises dans un lieu, sous forme d'ensemble « x,y ». */
export function occupation(objets, lieu, ignorer = []) {
  const prises = new Set();
  for ( const o of objets ) {
    if ( (o.lieu !== lieu) || ignorer.includes(o.id) ) continue;
    for ( const [x, y] of casesObjet(o) ) prises.add(`${o.x + x},${o.y + y}`);
  }
  return prises;
}

/**
 * Un objet peut-il aller là ?
 * @returns {string|null} null s'il peut, sinon la raison : "tropGros" (pas dans les poches), "depasse" ou "prise".
 */
export function verifierPlace(objet, lieu, x, y, rot, plateau, objets) {
  const cases = casesObjet(objet, lieu, rot);
  if ( !cases.length ) return "tropGros";
  const prises = occupation(objets, lieu, [objet.id]);
  for ( const [cx, cy] of cases ) {
    const X = x + cx, Y = y + cy;
    if ( (X < 0) || (Y < 0) || (X >= plateau.cols) || (Y >= plateau.rows) ) return "depasse";
    if ( prises.has(`${X},${Y}`) ) return "prise";
  }
  return null;
}

/** La première place libre (de haut en bas, de gauche à droite), en essayant les quatre sens dans le sac. */
export function placeLibre(objet, lieu, plateau, objets) {
  const rots = (lieu === "poches") ? [objet.rot ?? 0] : [0, 1, 2, 3].map(i => ((objet.rot ?? 0) + i) % 4);
  for ( const rot of rots ) {
    for ( let y = 0; y < plateau.rows; y++ ) {
      for ( let x = 0; x < plateau.cols; x++ ) {
        if ( !verifierPlace(objet, lieu, x, y, rot, plateau, objets) ) return { x, y, rot };
      }
    }
  }
  return null;
}

/** L'objet posé sur la case (X, Y) d'un lieu, s'il y en a un. */
export function objetEn(objets, lieu, X, Y) {
  return objets.find(o => (o.lieu === lieu) && casesObjet(o).some(([x, y]) => ((o.x + x) === X) && ((o.y + y) === Y))) ?? null;
}

/** Une arme agrandie par ses accessoires (R228) : une case de plus au bout de la première ligne, par accessoire. */
export function formeAgrandie(forme, accessoires = 0) {
  if ( !accessoires ) return ecrireForme(lireForme(forme));
  const lignes = ecrireForme(lireForme(forme)).split(",");
  const largeur = lignes[0].length + accessoires;
  return lignes.map((l, i) => (i === 0 ? l + "#".repeat(accessoires) : l).padEnd(largeur, ".")).join(",");
}
