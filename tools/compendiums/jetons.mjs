/**
 * Les jetons et portraits des fiches d'exemple : des gros pixels, dans les couleurs du Minitel, sur un disque.
 * Chaque dessin donne la moitié gauche (8 pixels par ligne, 16 lignes) ; la droite est son miroir. « plus » ajoute ce qui n'est pas symétrique.
 */
const COULEURS = {
  K: "#0b0c12", B: "#3148d8", R: "#d8382c", M: "#c246c2", G: "#2fae58", C: "#3fcbdc", Y: "#ecd05a", W: "#f1f1e8",
  A: "#98a2ab", D: "#3a424c", P: "#bccbb2", Q: "#73886f", O: "#75804a", T: "#a27a44", U: "#5c4322"
};

const DESSINS = {
  hugo: ["#123254", "........ ....BBBB ...BBBBB ...BBBBB ...BBYYY ...BYYYY ...YCCCY ...YCKCC ...YCCCY ...YYYYY ....YYRR .....YYY ....WYYY ..WWWWYY .WWWWWWW .WWWWWWW", [[5, 13, "R"], [4, 14, "R"], [5, 14, "R"], [6, 14, "R"], [5, 15, "R"]]],
  sacha: ["#12343a", "........ ....GGGG ...GGGGG ..GGGGKK ..GGKKYY ..GKYYYY ..GKYYYY ..GKYWKY ..GKYYYY ..GKYYYY ..GGYYRR ..GGKYYY .GGGGKKK .GGGGGGG GGGGGGKG GGGGGGKG", [[10, 7, "M"], [11, 7, "M"], [10, 8, "C"], [11, 9, "C"], [10, 6, "C"], [11, 5, "C"]]],
  noor: ["#2a1640", "..C..... C...MMMM ...MMMMM ..MMMMMM ..MMMMYY ..MMYYYY ..MMYYYY ..MMYCCY ..MMYYYY ..MMYYYY ..MMYYRR ..MM.YYY ..MM.YYY .MMBBBBY .MBBBBBW .BBBBBBW", []],
  "unite-7": ["#22303a", ".......Y .......W ..AAAAAA .AAAAAAA .AAAAAAA .AKKKKKK .AKCCKKK .AKCCKKK .AKKKKKK .AAAAAAA .AADADAD ..AAAAAA ....DDDD .BBBAAAA BBBBAAAY BBBBAAAY", [[12, 4, "R"], [12, 9, "D"]]],
  goule: ["#33201c", "........ ........ ....PPPP ...PPPPP Q..PPPPP QQPPQQPP .QPQKKQP ..PQKRQP ..PPQQPP ..PPPPPK ..PKKKKK ..PKWKWK ..PRRRRR ...KWKWK ...PPKKK ....PPPP", [[5, 3, "Q"], [10, 4, "Q"], [12, 9, "R"], [12, 10, "R"]]],
  rampant: ["#33201c", "..Q..... .Q...... .Q.....Q ..QQ.QQQ ....QQPP .QQQQPPP Q...QPPP ....QRRP QQQQQPPP ....QPRP ..QQQPPP .Q...KWK Q..QQQKW ..Q..QQQ ..Q....Q .Q......", []],
  cultiste: ["#1c1230", "........ ......RR .....RRR ....RRRR ...RRRRR ...RRKKK ..RRKKKK ..RRKYYK ..RRKKKK ..RRKKKK ..RRRKKK ..RRRRKK .RRRRRRK .RRRRRRY RRRRRRRY RRRRRRYY", []],
  mercenaire: ["#262a18", "........ ....OOOO ...OOOOO ..OOOOOO ..OOOOOO ..OKKKKK ..KGGGGK ..KGGGGK ..KKKKKK ...DDDDD ...DDDDD ....DDDD ..OOODDD .OOOOOOO OOOKKOOO OOOKKOOO", [[4, 6, "W"], [9, 6, "W"]]],
  "agent-rival": ["#3a3320", "........ ....DDDD ...DDDDD ...DBBBB .DDDDDDD ...YYYYY ...YKKKK ...YKKKY ...YYYYY ...YYYYY ....YYKK .....YYY ....WYYY ..DDDWWW .DDDDDWB .DDDDDDB", [[5, 6, "A"], [10, 6, "A"]]],
  caisse: ["#1f2a24", "........ ........ ........ .UUUUUUU .UTTTTTT .UUUUUUU .UTTTTTT .UTTTTTT .UTTTYYY .UTTTYKK .UTTTYYY .UTTTTTT .UUUUUUU ........ ........ ........", []]
};

/** Un jeton : le disque, les pixels rassemblés par lignes, et un bord clair pour le voir dans le noir. */
function jeton([fond, lignes, plus]) {
  const grille = lignes.split(" ").map(l => { if ( l.length !== 8 ) throw new Error(`Une ligne de jeton a ${l.length} pixels : ${l}`); return [...l, ...[...l].reverse()]; });
  if ( grille.length !== 16 ) throw new Error(`Un jeton a ${grille.length} lignes`);
  for ( const [x, y, c] of plus ) grille[y][x] = c;
  const pixels = [];
  grille.forEach((l, y) => {
    for ( let x = 0; x < 16; ) {
      let fin = x + 1;
      while ( (fin < 16) && (l[fin] === l[x]) ) fin++;
      if ( l[x] !== "." ) pixels.push(`<rect x="${x}" y="${y}" width="${fin - x}" height="1" fill="${COULEURS[l[x]]}"/>`);
      x = fin;
    }
  });
  return `<svg xmlns="http://www.w3.org/2000/svg" width="512" height="512" viewBox="-1 -1 18 18"><defs><clipPath id="d"><circle cx="8" cy="8" r="8"/></clipPath></defs>`
    + `<circle cx="8" cy="8" r="8.8" fill="#0b0c12"/><g clip-path="url(#d)" shape-rendering="crispEdges"><rect width="16" height="16" fill="${fond}"/>${pixels.join("")}</g>`
    + `<circle cx="8" cy="8" r="8.2" fill="none" stroke="#e9e6da" stroke-width=".55"/></svg>\n`;
}

/** Tous les jetons : {nom du fichier: svg}. */
export const jetons = () => Object.fromEntries(Object.entries(DESSINS).map(([cle, d]) => [cle, jeton(d)]));
