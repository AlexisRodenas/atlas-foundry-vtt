/**
 * L'équipement (R58 à R69, R225 à R231), rangé par dossiers. Les chiffres viennent des règles ;
 * les objets marqués « à essayer » ont une règle proposée, que le MJ peut changer.
 */
import { dossiers, objet } from "./outils.mjs";

const F = {
  lames: "Lames", contondantes: "Armes contondantes", poing: "Armes de poing", epaule: "Armes d'épaule",
  lourdes: "Armes lourdes et explosifs", jet: "Armes de jet et arcs"
};
const G = "icons/weapons/guns", TIR = { portee: "distance" };

/** cle, nom, image, données. */
const ARMES = [
  ["couteau", "Couteau", "icons/weapons/daggers/knife-simple.webp", { famille: "lames", degats: "1d6", typeDegats: "tranchant", bruit: 0, distance: 5, poids: 0.3, forme: "#,#", poches: 1, description: "Se lance à 5 cases (R58)." }],
  ["machette", "Machette", "icons/weapons/swords/machete.webp", { famille: "lames", degats: "1d8", typeDegats: "tranchant", bruit: 1, poids: 0.8, forme: "###", poches: 2, description: "R59." }],
  ["batte", "Batte", "icons/weapons/clubs/bat-baseball-wood.webp", { famille: "contondantes", degats: "1d6", typeDegats: "contondant", bruit: 1, poids: 1, forme: "####", poches: 0, description: "Par-derrière, assomme un humain ordinaire (R60)." }],
  ["matraque", "Matraque", "icons/weapons/clubs/baton-night-stick-truncheon.webp", { famille: "contondantes", degats: "1d6", typeDegats: "contondant", bruit: 1, poids: 0.6, forme: "##", poches: 1, description: "Par-derrière, assomme un humain ordinaire (R60)." }],
  ["pistolet", "Pistolet", `${G}/pistol-automatic.webp`, { ...TIR, famille: "poing", degats: "1d8", typeDegats: "perforant", bruit: 4, munitions: { value: 12, max: 12 }, distance: 10, calibre: "9 mm", poids: 1, forme: "##,#.", poches: 1, description: "Prix : 300 (R225). R61." }],
  ["revolver", "Revolver", `${G}/pistol-revolver-short.webp`, { ...TIR, famille: "poing", degats: "1d10", typeDegats: "perforant", bruit: 5, munitions: { value: 6, max: 6 }, distance: 10, calibre: ".357", coutRecharge: 4, poids: 1.2, forme: "##,#.", poches: 1, description: "Recharger coûte 4 d'endurance au lieu de 2 (R62)." }],
  ["taser", "Taser", `${G}/pistol-stun-energy-red.webp`, { ...TIR, famille: "poing", degats: "1d4", typeDegats: "electrique", bruit: 1, munitions: { value: 1, max: 1 }, distance: 5, calibre: "cartouche de taser", poids: 0.4, forme: "##", poches: 1, description: "Touchée, la cible perd aussi 4 d'endurance (R67)." }],
  ["fusil-a-pompe", "Fusil à pompe", `${G}/shotgun-pump.webp`, { ...TIR, famille: "epaule", degats: "2d6", typeDegats: "perforant", bruit: 5, munitions: { value: 6, max: 6 }, distance: 5, calibre: "calibre 12", poids: 3.4, forme: "#####,#....", poches: 0, description: "2d6 à moins de 5 cases, d6 au-delà (R63)." }],
  ["fusil-d-assaut", "Fusil d'assaut", `${G}/rifle-assault-carbine.webp`, { ...TIR, famille: "epaule", degats: "1d10", typeDegats: "perforant", bruit: 5, munitions: { value: 30, max: 30 }, distance: 30, calibre: "5,56", poids: 3.6, forme: "#####,.##..", poches: 0, description: "Rafale possible : 3 balles, +1d6 de dégâts (R50, R64)." }],
  ["fusil-de-precision", "Fusil de précision", `${G}/rifle-sniper-long.webp`, { ...TIR, famille: "epaule", degats: "2d8", typeDegats: "perforant", bruit: 5, munitions: { value: 5, max: 5 }, distance: 60, calibre: ".308", poids: 5.5, forme: "######,.##...", poches: 0, description: "1 dé de désavantage à moins de 5 cases (R65)." }],
  ["lance-flammes", "Lance-flammes", `${G}/flamethrower-spray-fire-orange.webp`, { ...TIR, famille: "lourdes", degats: "2d6", typeDegats: "feu", bruit: 3, munitions: { value: 4, max: 4 }, distance: 3, calibre: "réservoir", coutRecharge: 4, poids: 9, forme: "#####,##...,##...", poches: 0, description: "Sur 3 cases en ligne. La cible brûle : 1d6 de plus au tour suivant (R68)." }],
  ["grenade", "Grenade à fragmentation", "icons/weapons/thrown/grenade-frag-green.webp", { ...TIR, famille: "lourdes", degats: "3d6", typeDegats: "perforant", bruit: 5, distance: 5, poids: 0.4, forme: "#", poches: 1, description: "Sur 2 cases autour du point d'impact : un jet, comparé à l'Esquive de chacun (R69). Se lance à 5 cases ; la retirer du sac une fois lancée." }],
  ["arbalete", "Arbalète", "icons/weapons/crossbows/crossbow-simple-black.webp", { ...TIR, famille: "jet", degats: "1d10", typeDegats: "perforant", bruit: 1, munitions: { value: 1, max: 1 }, distance: 20, calibre: "carreau", coutRecharge: 4, poids: 3, forme: "###,.#.,.#.", poches: 0, description: "Recharger coûte 4 d'endurance (R66)." }]
];

const ARMURES = [
  ["protections-souples", "Protections souples", "icons/equipment/chest/breastplate-collared-leather-grey.webp", { valeur: { value: 1, max: 1 }, esquive: 5, poids: 2, forme: "##,##", poches: 0, description: "Veste renforcée, gants, genouillères : +5 en Esquive (R41). L'armure de 1 est à essayer." }],
  ["gilet-pare-balles", "Gilet pare-balles", "icons/equipment/chest/breastplate-layered-leather-black.webp", { valeur: { value: 2, max: 2 }, esquive: 0, poids: 4, forme: "###,###", poches: 0, description: "Prix : 500 (R225). L'armure de 2 est à essayer." }],
  ["armure-lourde", "Armure lourde", "icons/equipment/chest/breastplate-layered-steel-black.webp", { valeur: { value: 4, max: 4 }, esquive: -10, poids: 12, forme: "###,###,###", poches: 0, description: "Plaques et casque : −10 en Esquive, mais elle encaisse plus (R41). L'armure de 4 est à essayer." }],
  ["bouclier", "Bouclier", "icons/equipment/shield/heater-steel-worn.webp", { valeur: { value: 0, max: 0 }, esquive: 10, poids: 5, forme: "###,###,###,###", poches: 0, description: "+10 en Esquive (R41). Sert aussi à parer (R43)." }]
];

const SOINS = [
  ["bandage", "Bandage", "icons/tools/medical/bandages-gauze.webp", { quantite: 1, pile: 5, usage: "bandage", poids: 0.1, description: "Arrête un saignement léger (R102)." }],
  ["garrot", "Garrot", "icons/tools/medical/bandage-worn.webp", { quantite: 1, pile: 3, usage: "garrot", poids: 0.1, description: "Arrête un saignement grave sur un membre (R102)." }],
  ["trousse", "Trousse de soins", "icons/tools/medical/medkit-white-red.webp", { quantite: 1, pile: 3, usage: "trousse", poids: 0.8, forme: "##", poches: 2, description: "Prix : 50 (R225). Jet de Biologie : rend 1d6 PV, 2d6 sur un critique. Une fois par blessé et par scène (R104)." }],
  ["drogue-de-combat", "Drogue de combat", "icons/tools/medical/medication-pills-red-blue.webp", { quantite: 1, pile: 4, poids: 0.05, description: "+4 d'endurance, ou 1 dé d'avantage pendant 3 tours. Ensuite, 1 cran de fatigue (R107)." }],
  ["serum", "Antidote", "icons/tools/medical/medication-pills-bottle.webp", { quantite: 1, pile: 4, poids: 0.1, description: "1 dé d'avantage au jet de Biologie qui ralentit une infection ou un poison (R106). À essayer." }]
];

/** Les munitions ordinaires : un chargeur, une poignée de cartouches (R256). */
const MUNITIONS = [
  ["9-mm", "Chargeur 9 mm", "9 mm", "ammunition-magazine-blue", 0.2, 3],
  ["357", "Cartouches .357", ".357", "ammunition-bullets-round", 0.1, 4],
  ["12", "Cartouches calibre 12", "calibre 12", "ammunition-shotgun-shells-red", 0.3, 3],
  ["556", "Chargeur 5,56", "5,56", "ammo-magazine-clip", 0.5, 2],
  ["308", "Cartouches .308", ".308", "ammunition-bullet-rifle", 0.2, 3],
  ["taser", "Cartouche de taser", "cartouche de taser", "ammo-round-energy-cartridge", 0.1, 3],
  ["reservoir", "Réservoir de lance-flammes", "réservoir", "ammunition-cannister-blue", 3, 1],
  ["carreau", "Carreaux", "carreau", "arrows-bodkin-yellow-red", 0.05, 8]
];

/** Les munitions spéciales (R229), pour les calibres les plus courants. */
const SPECIALES = [
  ["incendiaires", "incendiaires", "Les dégâts deviennent du feu."],
  ["electriques", "électriques", "Les dégâts deviennent électriques."],
  ["acides", "acides", "Les dégâts deviennent de l'acide."],
  ["argent", "en argent", "Même type de dégâts, mais elles touchent la faiblesse à l'argent."],
  ["fer", "en fer", "Même type de dégâts, mais elles touchent la faiblesse au fer."],
  ["sel", "au sel", "Même type de dégâts, mais elles touchent la faiblesse au sel."]
];

const ACCESSOIRES = [
  ["silencieux", "Silencieux", `${G}/pistol-silenced.webp`, "silencieux", 0.3, "Bruit −3."],
  ["lunette", "Lunette", "icons/tools/navigation/spyglass-telescope-brass.webp", "lunette", 0.4, "Se préparer à plus de 10 cases donne 2 dés d'avantage au lieu d'1."],
  ["lampe-d-arme", "Lampe d'arme", "icons/svg/light.svg", "lampe", 0.2, "On voit à 10 cases dans le noir, mais on est vu de loin."],
  ["chargeur-long", "Chargeur long", "icons/weapons/ammunition/ammo-magazine-clip-red.webp", "chargeurLong", 0.3, "Deux fois plus de balles."]
];

const GADGETS = [
  ["lampe", "Lampe torche", "icons/svg/light.svg", "#", 0.3, "Éclaire 10 cases devant soi. On la voit de loin.", true],
  ["radio", "Radio", "icons/svg/sound.svg", "#", 0.3, "L'escouade se parle à voix basse, dans tout le bâtiment.", true],
  ["detecteur-de-mouvement", "Détecteur de mouvement", "icons/svg/target.svg", "#", 0.5, "1 d'endurance : dit si quelque chose bouge à 10 cases ou moins, et de quel côté. Pas ce que c'est.", false],
  ["detecteur-de-chaleur", "Détecteur de chaleur", "icons/svg/fire.svg", "#", 0.5, "1 d'endurance : montre les corps chauds à 10 cases, même derrière une cloison. Un mort ne se voit pas.", false],
  ["detecteur-de-champ", "Détecteur de champ électrique", "icons/svg/lightning.svg", "#", 0.5, "1 d'endurance : dit si une entité est passée ici dans l'heure. Un courant ordinaire le brouille.", false],
  ["drone", "Drone", "icons/svg/eye.svg", "##,##", 1.5, "Vole à 20 cases, filme, bruit 2. 2 d'endurance par tour pour le piloter ; jet d'Électronique dans un endroit étroit. 5 PV, Esquive 80.", false],
  ["grenade-fumigene", "Grenade fumigène", "icons/weapons/thrown/grenade-gas.webp", "#", 0.4, "Fumée sur 3 cases pendant 3 tours : couverture lourde pour tous (R45).", false],
  ["grenade-aveuglante", "Grenade aveuglante", "icons/weapons/thrown/grenade-tech-stun-cannister.webp", "#", 0.4, "Sur 3 cases, jet de Constitution normal : raté, 1 dé de désavantage et pas de réaction jusqu'à la fin du prochain tour. Bruit 5.", false],
  ["mine", "Mine", "icons/weapons/ammunition/explosive-mine.webp", "##,##", 1.5, "La poser : Adresse, 3 d'endurance. 3d6 perforant au premier qui marche dessus et à une case autour. Bruit 5.", false],
  ["piege", "Piège à mâchoires", "icons/svg/trap.svg", "##,##", 2.5, "Le poser : Adresse, 3 d'endurance. 1d8 tranchant, et la cible est saisie (R56).", false],
  ["crochets", "Crochets", "icons/tools/hand/lockpicks-steel-grey.webp", "#", 0.1, "Serrures et menottes (R116). Sans la maîtrise, 1 dé de désavantage.", true],
  ["effaceur-de-memoire", "Effaceur de mémoire", "icons/svg/daze.svg", "#", 0.6, "Un humain qui regarde la lumière oublie la dernière heure. Trois charges par mission. Jet de Persuasion pour lui donner un autre souvenir.", false]
];

/** Tous les objets du compendium, et de quoi les retrouver par leur clé. */
export function equipement() {
  const d = dossiers("equipement", "Item"), parCle = new Map();
  let n = 0;
  const ajouter = (cle, o) => parCle.set(cle, objet(`equipement/${cle}`, { ...o, sort: (n += 100) }));
  for ( const [cle, nom, img, system] of ARMES ) ajouter(cle, { nom, type: "arme", img, folder: d.chemin("1. Armes", F[system.famille]), system });
  for ( const [cle, nom, img, system] of ARMURES ) ajouter(cle, { nom, type: "armure", img, folder: d.chemin("4. Protections"), system: { equipee: false, ...system } });
  for ( const [cle, nom, img, system] of SOINS ) ajouter(cle, { nom, type: "objet", img, folder: d.chemin("5. Soins"), system: { categorie: "soin", forme: "#", poches: 1, ...system } });
  const munition = (cle, nom, calibre, img, poids, pile, dossier, description) => ajouter(cle, {
    nom, type: "objet", img: `icons/weapons/ammunition/${img}.webp`, folder: d.chemin("2. Munitions", ...dossier),
    system: { quantite: 1, pile, categorie: "munition", calibre, poids, forme: "#", poches: 1, description }
  });
  for ( const [cle, nom, calibre, img, poids, pile] of MUNITIONS ) {
    munition(`munition-${cle}`, nom, calibre, img, poids, pile, ["Ordinaires"], "Remplit une arme de ce calibre (R256). Elle sert seulement depuis les poches (R227).");
  }
  for ( const [cle, nom, calibre, img, poids, pile] of MUNITIONS.filter(m => ["9-mm", "12", "556", "carreau"].includes(m[0])) ) {
    for ( const [k, adjectif, effet] of SPECIALES ) {
      if ( (cle === "carreau") && !["incendiaires", "argent", "fer"].includes(k) ) continue;
      munition(`munition-${cle}-${k}`, `${nom}, balles ${adjectif}`.replace(/^(Cartouches|Carreaux)(.*), balles /, "$1$2 "), calibre, img, poids, pile, ["Spéciales", nom],
        `${effet} (R229) Le nombre de dés ne change pas.`);
    }
  }
  for ( const [cle, nom, img, accessoire, poids, effet] of ACCESSOIRES ) {
    ajouter(cle, { nom, type: "objet", img, folder: d.chemin("3. Accessoires d'arme"), system: { quantite: 1, categorie: "gadget", accessoire, poids, forme: "#", poches: 1, description: `${effet} Posé sur une arme, il l'agrandit d'une case dans le sac (R228).` } });
  }
  for ( const [cle, nom, img, forme, poids, effet, simple] of GADGETS ) {
    ajouter(cle, { nom, type: "objet", img, folder: d.chemin("6. Gadgets"), system: { quantite: 1, categorie: "gadget", poids, forme, poches: forme === "#" ? 1 : 0, description: simple ? effet : `${effet} (R230, règle à essayer)` } });
  }
  return { parCle, documents: [...parCle.values()].map(o => ({ ...o, _key: `!items!${o._id}` })), dossiers: d.liste() };
}
