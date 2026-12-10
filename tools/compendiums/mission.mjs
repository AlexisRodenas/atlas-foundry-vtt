/** La mission d'essai : une scène éclairée, ses acteurs posés dessus et la liste de ce qu'il y a à essayer, importés d'un seul clic. */
import { idDe, lireJSON, stats } from "./outils.mjs";
import { journal, page } from "./journaux.mjs";
import { CASE, COLS, METRES, ROWS, lumieres, murs } from "./plan.mjs";

const NIVEAU = "defaultLevel0000";
const { livres, regles } = lireJSON("catalogue/guide-fr.json");
const livreDe = new Map(livres.flatMap(l => l.sections.map(s => [s.cle, l.cle])));

/** Un lien vers la page d'une règle, dans le compendium des règles. */
function r(n) {
  const section = regles[`R${n}`];
  if ( !section ) throw new Error(`La règle R${n} n'est dans aucune page`);
  return `@UUID[Compendium.atlas.regles.JournalEntry.${idDe(`regles/${livreDe.get(section)}`)}.JournalEntryPage.${idDe(`regles/${section}`)}]{R${n}}`;
}
const liste = l => `<ul>${l.map(t => `<li>${t}</li>`).join("")}</ul>`;
const essais = l => `<h3>À essayer ici</h3>${liste(l)}`;

/** Les pages du journal : [clé, nom, texte, épingle sur le plan (en cases)]. */
const PAGES = [
  ["mode-d-emploi", "Comment s'en servir", `
<p>Cette mission sert à essayer le système : chaque pièce demande une chose différente. Elle se joue aussi, en une petite heure.</p>
<ol><li>Ouvre la scène « Entrepôt frigorifique » et active-la. Les joueurs y voient ce que leur agent voit.</li>
<li>Donne un agent à chaque joueur : clic droit sur l'agent, « Configurer la propriété », puis « Propriétaire ». Quatre agents sont prêts, des niveaux 1, 4, 5 et 7.</li>
<li>Ouvre ce journal. Chaque épingle de la scène mène à la page de sa pièce ; les joueurs ne les voient pas.</li>
<li>Lance un combat avec les jetons concernés : la jauge de tour remplace l'initiative.</li></ol>
<p><b>L'affaire.</b> Des gens disparaissent autour d'un entrepôt frigorifique fermé depuis deux ans. Le compteur électrique, lui, tourne encore. L'escouade entre, comprend, ramène ce qui peut l'être, et se tait.</p>
<p><b>La vérité.</b> Deux cultistes nourrissent une goule dans la chambre froide, en échange d'un nom qu'elle leur dit un peu plus chaque nuit. Les rampants sont venus pour les restes.</p>`],
  ["rue", "1. La rue", `
<p>Minuit passé, une rue sans voisins. La camionnette de l'équipe, une caisse d'armurerie ouverte à l'arrière. Une lampe de bureau éclaire la fenêtre du premier local, et personne n'est assis derrière.</p>
${essais(["Ouvrir la caisse d'armurerie (double-clic sur son jeton) et glisser des objets vers le sac et les poches.",
    "Changer d'équipement jusqu'à dépasser le poids : la jauge de tour ralentit " + `(${r(227)}).`,
    "Remplir les cases d'accès rapide de l'onglet Agent.",
    "Le bouton MODIFIER de la fiche : seul le propriétaire le voit, et les champs restent fermés sans lui.",
    "Regarder par la fenêtre : un jet de Perception, puis le même en secret pour le MJ."])}`, [3.5, 9]],
  ["accueil", "2. L'accueil", `
<p>Un comptoir, trois chaises, une plante morte. Le registre s'arrête il y a deux ans, sauf une ligne, d'hier : « Livraison, porte du fond ».</p>
${essais([`Investigation sur le registre, puis forcer un jet raté (${r(6)}).`, `Entrer sans bruit : Discrétion contre la Perception passive de ce qui écoute (${r(251)}).`,
    "Un clic sur le bord de la porte l'ouvre : la scène s'éclaire de l'autre côté."])}`, [8, 9]],
  ["bureau", "3. Le bureau", `
<p>Un écran allumé, une lampe, des papiers par terre. Les factures d'électricité ont été payées en liquide. L'ordinateur demande un mot de passe.</p>
${essais(["Informatique sur l'ordinateur, en Dur (120) : les plans montrent une pièce murée, à l'est, qui n'est plus sur ceux de la mairie.",
    "Un talent réussi se coche tout seul dans l'onglet Talents.", "Laisser la souris une demi-seconde sur un nom de la fiche : l'aide s'affiche."])}`, [9.2, 5.4]],
  ["vestiaire", "4. Le vestiaire", `
<p>Sept casiers, dont un forcé. La deuxième douche a servi à autre chose qu'à se laver.</p>
${essais(["Ouvrir le casier (un coffre, plus petit) et échanger des objets.", "Biologie sur le sang de la douche : il est humain, et il a deux jours.",
    `Montrer la scène à un agent fragile : une perte de santé mentale, bouton « Perte de santé mentale » de l'onglet Agent (${r(253)}).`])}`, [7.4, 13.7]],
  ["entrepot", "5. L'entrepôt", `
<p>Des rayonnages pleins de cartons vides. On voit par-dessus le premier, pas derrière le deuxième. Une trace brune traverse l'allée et passe sous une porte. Quelque chose bouge entre les palettes : deux rampants, qui attaquent par-derrière.</p>
${essais([`Un premier combat : ajoute les rampants et les agents au combat, la jauge de tour décide qui joue (${r(250)}).`,
    "Viser un jeton (touche T), attaquer, puis appliquer les dégâts depuis la carte du chat.", "Éviter, parer, encaisser : les boutons de la carte, quand la cible a ces réactions.",
    "Recharger depuis les poches, en plein combat.", `Un tir s'entend : pistolet, bruit 4. La goule, elle, n'est pas loin (${r(53)}).`,
    "Un usage libre de Noor : « Anneau de feu », depuis l'accès rapide."])}`, [12.4, 9]],
  ["chambre-froide", "6. La chambre froide", `
<p>Des rails, des crochets, une table en acier. Dans le coin, un tas d'os trop propres. La goule attend que la porte se referme.</p>
${essais([`Sa fiche a un bouton pour son apparition : chaque joueur lance son jet d'Esprit (${r(72)}).`,
    `L'argent lui fait double dégâts : deux carreaux de Sacha en sont faits (${r(246)}).`, "Elle régénère 2 PV par tour, sauf après du feu : Noor en a.",
    `Les griffes font des coups critiques : regarde l'onglet Corps, les zones blessées et les saignements (${r(92)}).`,
    "Soigner : bandage, garrot et trousse, depuis la silhouette.", `À 0 PV : le jet de survie (${r(96)}).`])}`, [25.4, 5.4]],
  ["local-technique", "7. Le local technique", `
<p>Fermé à clé. Un groupe électrogène, une armoire dont deux voyants sont rouges. C'est d'ici que vient le froid.</p>
${essais(["Ouvrir la porte : Adresse avec les crochets, ou « Ouvrir de l'autre côté », l'usage libre de Noor (la clé est restée dans la serrure).",
    "Mécanique ou Électronique pour couper le courant : monte l'obscurité de la scène, il ne reste que les lampes et les bougies."])}`, [22.6, 9.6]],
  ["piece-muree", "8. La pièce murée", `
<p>Un cercle à sept branches, sept bougies, un livre qui n'est pas fini. Un cultiste lit à voix haute, un autre surveille la porte. Le mur de l'ouest a une porte que personne n'a dessinée : un arc usé sur le sol de l'entrepôt la trahit.</p>
${essais(["Trouver la porte secrète : Perception ou Investigation, Dur (120). Seul le MJ la voit tant qu'elle est fermée.",
    "Parler : Persuasion ou Tromperie. Les cultistes fuient si le cercle est brisé.", "Pensées de surface (Noor), pour savoir ce que l'entité leur a promis.",
    "Les capturer vivants : matraque par-derrière, taser."])}`, [26, 15.6]],
  ["fin", "9. Et après", `
<p>La goule contenue ou détruite, les cultistes emmenés, le registre brûlé. Le rapport parlera d'une fuite d'ammoniac.</p>
${essais([`Le bouton « Fin de mission », en bas de la liste des acteurs : les talents cochés progressent, tout le monde se repose (${r(255)}).`,
    `Passer Hugo au niveau 2 : onglet Dossier, bouton du niveau (${r(110)}).`, "Changer le thème de l'écran, dans le menu ⋮ de la fiche."])}
<p>Ce qui coince, ce qui est trop dur ou trop facile : note-le pendant la partie, c'est à ça que sert cette mission.</p>`]
];

/** Les jetons posés sur la scène : [acteur, x, y (la case), caché]. */
const POSES = [
  ["hugo", 3, 12], ["sacha", 4, 9], ["noor", 3, 14], ["unite-7", 4, 11], ["caisse-d-armurerie", 1, 16],
  ["casier-du-vestiaire", 7, 15], ["rampant", 15, 4, true], ["rampant", 18, 13, true], ["goule", 25, 6, true], ["cultiste", 22, 13], ["cultiste", 25, 15]
];

/**
 * @param {Map<string, object>} acteurs  Les acteurs du compendium, par clé
 */
export function mission(acteurs) {
  const dossier = { _id: idDe("mission/dossier"), name: "Mission d'essai", type: "Actor", folder: null, sorting: "m", sort: 0, color: "#1f5f63", description: "", flags: {}, _stats: stats() };
  const journalMission = journal("mission/journal", "Mission d'essai : l'entrepôt", PAGES.map(([cle, nom, html], i) => page(`mission/${cle}`, nom, html.trim(), (i + 1) * 100)), 0, { ownership: { default: 0 } });
  const utiles = new Map();
  const jetons = POSES.map(([cle, x, y, hidden = false], i) => {
    const a = acteurs.get(cle);
    if ( !a ) throw new Error(`Mission : pas d'acteur « ${cle} »`);
    utiles.set(cle, a);
    const { prototypeToken: p } = a;
    return { ...p, _id: idDe(`mission/jeton/${i}`), actorId: a._id, x: x * CASE, y: y * CASE, elevation: 0, level: NIVEAU, hidden, rotation: 0, flags: {} };
  });
  // Deux agents ont une lampe : on voit la lumière suivre le jeton
  for ( const j of jetons ) if ( ["hugo", "unite-7"].some(cle => acteurs.get(cle)._id === j.actorId) ) {
    j.light = { bright: 1 * METRES, dim: 5 * METRES, color: "#f4efd8", alpha: 0.12, luminosity: 0.35, angle: 360 };
  }
  const scene = {
    _id: idDe("mission/scene"), name: "Entrepôt frigorifique", active: false, navigation: true, navName: "", navOrder: 0, thumb: "systems/atlas/assets/scenes/entrepot.svg",
    width: COLS * CASE, height: ROWS * CASE, padding: 0, initial: { x: 1250, y: 900, scale: 0.6 },
    grid: { type: 1, size: CASE, distance: METRES, units: "m", style: "solidLines", thickness: 1, color: "#000000", alpha: 0.18 },
    levels: [{ _id: NIVEAU, name: "Rez-de-chaussée", elevation: { bottom: 0, top: 4 }, background: { src: "systems/atlas/assets/scenes/entrepot.svg", color: "#0b0c0e" } }], initialLevel: NIVEAU,
    tokenVision: true, fog: { mode: 1 }, environment: { darknessLevel: 0.75, globalLight: { enabled: false } },
    walls: murs().map((m, i) => ({ _id: idDe(`mission/mur/${i}`), ...m })),
    lights: lumieres().map(({ cle, ...l }) => ({ _id: idDe(`mission/lumiere/${cle}`), walls: true, vision: false, ...l })),
    notes: PAGES.filter(p => p[3]).map(([cle, nom, , [x, y]]) => ({
      _id: idDe(`mission/note/${cle}`), entryId: journalMission._id, pageId: idDe(`mission/${cle}`), x: x * CASE, y: y * CASE, iconSize: 40,
      texture: { src: "icons/svg/book.svg", tint: "#ffd43b" }, text: nom, fontSize: 28, textAnchor: 1, textColor: "#ffffff", global: true
    })),
    tokens: jetons, drawings: [], sounds: [], tiles: [], regions: [], journal: journalMission._id, journalEntryPage: null, weather: "", folder: null, sort: 0,
    ownership: { default: 0 }, flags: {}, _stats: stats()
  };
  const _id = idDe("mission");
  return {
    _id, _key: `!adventures!${_id}`, name: "Mission d'essai : l'entrepôt", img: "systems/atlas/assets/scenes/entrepot.svg", caption: "",
    description: "<p>Un entrepôt frigorifique fermé depuis deux ans, dont le compteur tourne encore. La scène avec ses murs, ses portes et ses lumières, quatre agents prêts à jouer (niveaux 1, 4, 5 et 7), la goule, les rampants, deux cultistes, deux coffres, et un journal qui dit quoi essayer dans chaque pièce.</p><p>Importe tout, puis ouvre le journal « Mission d'essai ».</p>",
    actors: [...utiles.values()].map(a => ({ ...a, folder: dossier._id, _stats: { ...stats(), compendiumSource: `Compendium.atlas.acteurs.Actor.${a._id}` } })),
    combats: [], items: [], journal: [journalMission], scenes: [scene], tables: [], macros: [], cards: [], playlists: [], folders: [dossier], folder: null, sort: 0, flags: {}, _stats: stats()
  };
}
