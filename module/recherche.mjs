/** Le moteur de recherche du guide, sans dépendance à Foundry : on peut le tester avec Node. */

/** Un texte sans accents ni majuscules, lettre pour lettre : les positions restent celles du texte d'origine. */
export function normaliser(texte) {
  return Array.from(String(texte ?? ""), c => {
    if ( c.length > 1 ) return c;
    const n = c.normalize("NFD").replace(/\p{M}/gu, "").toLowerCase();
    return n.length === 1 ? n : (c === "’" ? "'" : c);
  }).join("").replace(/’/g, "'");
}

/** Les mots cherchés : deux lettres au moins, sauf un numéro. « 1d10 », « R42 » et « main-invisible » restent entiers. */
export function motsCherches(saisie) {
  return normaliser(saisie).split(/[\s,;:.!?«»"()]+/).filter(m => (m.length > 1) || /\d/.test(m));
}

/** Où trouver un mot : au début d'un mot du texte (« saut » trouve « sauter », pas « assaut »). Un numéro de règle doit être entier. */
function positions(texte, mot) {
  const res = [], entier = /^r\d+$/.test(mot), lettre = /[\p{L}\p{N}]/u;
  for ( let i = texte.indexOf(mot); i >= 0; i = texte.indexOf(mot, i + 1) ) {
    if ( (i > 0) && lettre.test(texte[i - 1]) ) continue;
    if ( entier && lettre.test(texte[i + mot.length] ?? "") ) continue;
    res.push(i);
  }
  return res;
}

/**
 * Chercher dans des blocs de texte : tous les mots doivent y être. Les titres passent devant.
 * @param {{titre: string, texte: string, entete?: boolean}[]} blocs  titre : celui de la page ; entete : le bloc est un titre
 * @param {string} saisie
 * @param {number} [max]
 * @returns {{bloc: object, score: number, marques: [number, number][]}[]} marques : les passages à surligner [début, fin]
 */
export function chercher(blocs, saisie, max = 60) {
  const mots = motsCherches(saisie);
  if ( !mots.length ) return [];
  const res = [];
  blocs.forEach((bloc, ordre) => {
    const texte = normaliser(bloc.texte), titre = normaliser(bloc.titre);
    let score = 0, dansTexte = 0;
    const marques = [];
    for ( const mot of mots ) {
      const p = positions(texte, mot);
      const t = positions(titre, mot).length;
      if ( !p.length && !t ) return;
      if ( p.length ) dansTexte++;
      score += Math.min(5, p.length) + (t ? 3 : 0);
      for ( const i of p ) marques.push([i, i + mot.length]);
    }
    // Un bloc qui n'a aucun des mots ne vaut rien, même si le titre de sa page les a tous : le titre, lui, est déjà là
    if ( !dansTexte ) return;
    if ( bloc.entete ) score += 20;
    if ( texte.includes(mots.join(" ")) ) score += 8;
    res.push({ bloc, score, ordre, marques: marques.sort((a, b) => a[0] - b[0]) });
  });
  return res.sort((a, b) => (b.score - a.score) || (a.ordre - b.ordre)).slice(0, max).map(({ ordre, ...r }) => r);
}

/**
 * Un extrait autour du premier passage trouvé, découpé en morceaux surlignés ou non.
 * @returns {{texte: string, marque: boolean}[]}
 */
export function extrait(texte, marques, longueur = 170) {
  const debut = marques[0]?.[0] ?? 0;
  let a = Math.max(0, debut - Math.round(longueur / 3));
  if ( a > 0 ) { const e = texte.indexOf(" ", a); if ( (e >= 0) && (e < debut) ) a = e + 1; }
  let b = Math.min(texte.length, a + longueur);
  if ( b < texte.length ) { const e = texte.lastIndexOf(" ", b); if ( e > debut ) b = e; }
  const res = [];
  let i = a;
  for ( const [d, f] of marques ) {
    if ( (d < i) || (d >= b) ) continue;
    if ( d > i ) res.push({ texte: texte.slice(i, d), marque: false });
    res.push({ texte: texte.slice(d, Math.min(f, b)), marque: true });
    i = Math.min(f, b);
  }
  if ( i < b ) res.push({ texte: texte.slice(i, b), marque: false });
  if ( a > 0 ) res.unshift({ texte: "… ", marque: false });
  if ( b < texte.length ) res.push({ texte: " …", marque: false });
  return res;
}
