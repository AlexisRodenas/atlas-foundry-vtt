/**
 * Les règles chiffrées d'A.T.L.A.S., sans dépendance à Foundry.
 * Chaque fonction reprend une règle de docs/regles.md ; on peut les tester avec Node.
 */

/** Difficultés : le total du jet doit dépasser ce seuil. */
export const DIFFICULTES = {
  facile: 80,
  normal: 100,
  dur: 120,
  tresDur: 140,
  presqueImpossible: 160
};

/** Coût en endurance des attaques. */
export const COUTS_ATTAQUE = { legere: 2, normale: 3, lourde: 5 };

/** Coût en endurance des réactions. */
export const COUTS_REACTION = { eviter: 2, parer: 3, encaisser: 2 };

/** Valeurs de départ des cinq catégories de monstres. */
export const CATEGORIES = {
  I: { pv: 15, esquive: 80, attaque: 40, degats: "1d8", endurance: 8 },
  II: { pv: 35, esquive: 90, attaque: 55, degats: "2d6", endurance: 10 },
  III: { pv: 70, esquive: 100, attaque: 70, degats: "2d8", endurance: 12 },
  IV: { pv: 120, esquive: 110, attaque: 85, degats: "3d8", endurance: 14 },
  V: { pv: 200, esquive: 120, attaque: 100, degats: "4d8", endurance: 16 }
};

const bas = (n, d) => Math.floor(n / d);

/** Maîtrise d'une famille d'armes : +10, +15 au niveau 4, +20 au niveau 7 (R40, R113). */
export function maitrise(niveau) {
  if ( niveau >= 7 ) return 20;
  if ( niveau >= 4 ) return 15;
  return 10;
}

/**
 * Les valeurs calculées d'un agent.
 * @param {object} c       Les caractéristiques (force, agilite, constitution, stamina, intelligence, esprit, presence)
 * @param {number} niveau  De 1 à 10
 * @param {object} [extra] vitesse, bonus d'Esquive de l'équipement, bonus de Perception, bonus de PV,
 *                         PV en plus par niveau (Coriace)
 */
export function valeursAgent(c, niveau, { vitesse = 30, esquiveEquipement = 0, perception = 0, pvBonus = 0, pvParNiveau = 0 } = {}) {
  const n = Math.max(1, niveau) - 1;
  return {
    pvMax: 12 + bas(c.constitution, 5) + n * (1 + bas(c.constitution, 20)) + pvBonus + (pvParNiveau * Math.max(1, niveau)),
    smMax: 5 + bas(c.esprit, 2) + n,
    enduranceMax: 6 + bas(c.stamina, 10),
    recuperation: 4 + bas(c.stamina, 20),
    esquive: 50 + c.agilite + esquiveEquipement,
    perceptionPassive: 50 + c.esprit + perception,
    maitrise: maitrise(niveau),
    cases: bas(vitesse, 5),
    metres: bas(vitesse, 5) * 1.5,
    poidsMax: 10 + bas(c.stamina, 2)
  };
}

/** Ce que la fatigue retire à chaque jet : 10 par cran. */
export function malusFatigue(fatigue) {
  return -10 * Math.max(0, Math.min(5, fatigue || 0));
}

/**
 * Lire le résultat d'un jet.
 * @param {number} d100   Le résultat du d100 seul
 * @param {number} total  Le total du jet
 * @param {number} seuil  Le seuil à dépasser
 * @returns {{reussi: boolean, extreme: string|null}}
 *   extreme vaut "superCatastrophe" (1), "catastrophe" (2 à 5, si le total ne dépasse pas non plus le seuil),
 *   "critique" (96 à 99), "superCritique" (100) ou null. De 2 à 5, le jet rate toujours (R3).
 */
export function lireJet(d100, total, seuil) {
  let extreme = null;
  if ( d100 === 1 ) extreme = "superCatastrophe";
  else if ( (d100 <= 5) && (total <= seuil) ) extreme = "catastrophe";
  else if ( d100 === 100 ) extreme = "superCritique";
  else if ( d100 >= 96 ) extreme = "critique";
  let reussi = (total > seuil) && (d100 > 5);
  if ( (extreme === "critique") || (extreme === "superCritique") ) reussi = true;
  return { reussi, extreme };
}

/**
 * La formule d'un jet : 1d100 + score, plus ou moins des d10 (trois au plus).
 * @param {number} score       Caractéristique + talent (ou bonus d'attaque)
 * @param {number} avantages   Positif : avantages ; négatif : désavantages
 * @param {number} [modif]     Modificateur libre, fatigue comprise
 */
export function formuleJet(score, avantages = 0, modif = 0) {
  const n = Math.max(-3, Math.min(3, Math.trunc(avantages) || 0));
  let f = `1d100 + ${score}`;
  if ( n > 0 ) f += ` + ${n}d10`;
  if ( n < 0 ) f += ` - ${-n}d10`;
  if ( modif > 0 ) f += ` + ${modif}`;
  if ( modif < 0 ) f += ` - ${-modif}`;
  return f;
}

/**
 * Les dégâts réellement subis.
 * @param {object} o
 * @param {number} o.degats          Le total des dés de dégâts
 * @param {number} o.armure          L'armure de la cible
 * @param {boolean} [o.encaisser]    La cible encaisse : l'armure compte double
 * @param {number} [o.constitution]  Sans armure, encaisser retire Constitution ÷ 10
 * @param {boolean} [o.superCritique] L'armure ne compte pas
 * @param {boolean} [o.sansArmure]   Un tir à la tête (R46) : l'armure du torse ne compte pas, encaisser retire Constitution ÷ 10
 * @returns {{pertes: number, armureUtilisee: number, armureTraversee: boolean}}
 */
export function degatsSubis({ degats, armure = 0, encaisser = false, constitution = 0, superCritique = false, sansArmure = false }) {
  const porte = sansArmure ? 0 : armure;
  let protection = superCritique ? 0 : porte;
  if ( encaisser && !superCritique ) protection = porte > 0 ? porte * 2 : bas(constitution, 10);
  const pertes = Math.max(0, degats - protection);
  return { pertes, armureUtilisee: protection, armureTraversee: (porte > 0) && (pertes > 0) };
}

/**
 * La jauge de tour : chaque jauge se remplit de 50 + Vitesse ; à 100, on joue.
 * À égalité, le plus rapide joue d'abord.
 * @param {{id: string, jauge: number, vitesse: number}[]} combattants
 * @returns {{gagnant: string|null, jauges: Record<string, number>}}
 *   Les jauges après avancement : le gagnant est à 100 (on lui retire 100 au tour suivant).
 */
export function avancerJauge(combattants) {
  if ( !combattants.length ) return { gagnant: null, jauges: {} };
  const vitesse = c => 50 + Math.max(0, c.vitesse || 0);
  const temps = combattants.map(c => Math.max(0, 100 - (c.jauge || 0)) / vitesse(c));
  const m = Math.min(...temps);
  // Égalité : à un demi-point de jauge près, pour ne pas dépendre des arrondis.
  let gagnant = null;
  combattants.forEach((c, i) => {
    if ( ((temps[i] - m) * vitesse(c)) > 0.5 ) return;
    if ( !gagnant || (c.vitesse > gagnant.vitesse) ) gagnant = c;
  });
  const jauges = {};
  for ( const c of combattants ) jauges[c.id] = Math.round(((c.jauge || 0) + (vitesse(c) * m)) * 100) / 100;
  jauges[gagnant.id] = Math.max(100, jauges[gagnant.id]);
  return { gagnant: gagnant.id, jauges };
}

/** Le temps qu'il faut à une jauge pour atteindre 100 (pour trier le suivi de combat). */
export function tempsAvantTour(jauge, vitesse) {
  return Math.max(0, 100 - (jauge || 0)) / (50 + Math.max(0, vitesse || 0));
}

/**
 * Les chances de réussite d'un jet, en % (R1 à R3) : 1d100 + score ± d10 + modificateur, contre le seuil.
 * 96 à 100 réussissent toujours, 1 à 5 ratent toujours.
 * @param {number} score
 * @param {number} [avantages]  Positif : avantages ; négatif : désavantages (trois au plus)
 * @param {number} [modif]      Fatigue comprise
 * @param {number} [seuil]
 * @returns {number} Un entier de 0 à 100
 */
export function chanceReussite(score, avantages = 0, modif = 0, seuil = 100) {
  const n = Math.max(-3, Math.min(3, Math.trunc(avantages) || 0));
  let dist = new Map([[0, 1]]);
  for ( let i = 0; i < Math.abs(n); i++ ) {
    const suite = new Map();
    for ( const [v, p] of dist ) for ( let k = 1; k <= 10; k++ ) suite.set(v + k, (suite.get(v + k) ?? 0) + (p / 10));
    dist = suite;
  }
  const signe = Math.sign(n);
  let ok = 0;
  for ( let d = 1; d <= 100; d++ ) {
    if ( d >= 96 ) { ok += 1; continue; }
    if ( d <= 5 ) continue;
    for ( const [v, p] of dist ) if ( (d + score + (signe * v) + modif) > seuil ) ok += p;
  }
  return Math.round(ok);
}

/** Le seuil du jet de survie (R96, R99) : Constitution contre 80, plus 10 par chute déjà subie dans la mission. */
export function seuilSurvie(chutesAvant) {
  return 80 + (10 * Math.max(0, chutesAvant || 0));
}

/**
 * Lire un jet de survie à 0 PV (R96).
 * @returns {{releve: boolean, reussites: number, echecs: number}}
 *   96 à 100 : on se relève à 1 PV. 1 à 5 : deux échecs d'un coup. Sinon une réussite ou un échec.
 */
export function lireSurvie(d100, total, seuil) {
  if ( d100 >= 96 ) return { releve: true, reussites: 0, echecs: 0 };
  if ( d100 <= 5 ) return { releve: false, reussites: 0, echecs: 2 };
  return total > seuil ? { releve: false, reussites: 1, echecs: 0 } : { releve: false, reussites: 0, echecs: 1 };
}

/** Les six zones du corps humain. */
export const ZONES = ["tete", "torse", "brasG", "brasD", "jambeG", "jambeD"];

/** La zone touchée sur la table humaine (R92) ; null sur un 10, au choix de l'attaquant. */
export function zoneHumaine(d10) {
  if ( d10 === 1 ) return "tete";
  if ( d10 <= 5 ) return "torse";
  return { 6: "brasG", 7: "brasD", 8: "jambeG", 9: "jambeD" }[d10] ?? null;
}

/** tete, torse, bras ou jambe. */
export function genreZone(zone) {
  if ( zone.startsWith("bras") ) return "bras";
  if ( zone.startsWith("jambe") ) return "jambe";
  return zone;
}

/**
 * L'effet d'une blessure sur une zone (R92, R101 à R103).
 * @param {object} etat    L'état de la zone : {sonne, fracture, perdu, prothese, abime, saigne}
 * @param {string} zone    Une des ZONES
 * @param {boolean} grave  Effet grave (super critique) ou léger
 * @returns {{etat: object, effet: string}} Le nouvel état, et ce qui s'est passé :
 *   sonne, assomme, saignementLeger, saignementGrave, lache, tombe, fracture, membrePerdu,
 *   protheseAbimee, protheseEncaisse ou absent.
 */
export function effetZone(etat, zone, grave) {
  const e = { sonne: false, fracture: false, perdu: false, prothese: "", abime: false, saigne: 0, ...etat };
  const genre = genreZone(zone);
  if ( e.perdu && e.prothese ) {
    if ( grave ) return { etat: { ...e, abime: true }, effet: "protheseAbimee" };
    return { etat: e, effet: "protheseEncaisse" };
  }
  if ( e.perdu ) return { etat: e, effet: "absent" };
  if ( genre === "tete" ) return grave ? { etat: e, effet: "assomme" } : { etat: { ...e, sonne: true }, effet: "sonne" };
  if ( genre === "torse" ) {
    return { etat: { ...e, saigne: Math.max(e.saigne, grave ? 2 : 1) }, effet: grave ? "saignementGrave" : "saignementLeger" };
  }
  if ( !grave ) return { etat: e, effet: genre === "bras" ? "lache" : "tombe" };
  if ( e.fracture ) return { etat: { ...e, fracture: false, perdu: true, saigne: 2 }, effet: "membrePerdu" };
  return { etat: { ...e, fracture: true }, effet: "fracture" };
}

/** Les PV perdus par les saignements en un tour (R102) : 1 par saignement léger, 1d6 par saignement grave. */
export function pertesSaignements(corps, d6 = []) {
  let i = 0, total = 0;
  for ( const z of ZONES ) {
    const s = corps?.[z]?.saigne ?? 0;
    if ( s === 1 ) total += 1;
    else if ( s === 2 ) total += d6[i++] ?? 0;
  }
  return total;
}

/** Le nombre de saignements graves, pour lancer autant de d6. */
export function saignementsGraves(corps) {
  return ZONES.filter(z => corps?.[z]?.saigne === 2).length;
}

/**
 * Le poids en trop (R227) : 10 + Stamina ÷ 2 kg ; chaque tranche de 5 kg en trop retire 10 à la jauge de tour.
 * @returns {{trop: number, malus: number}}
 */
export function surcharge(poids, max) {
  const trop = Math.max(0, Math.round((poids - max) * 100) / 100);
  return { trop, malus: Math.max(0, Math.ceil((trop / 5) - 1e-9)) * 10 };
}

/** L'endurance qui ne revient pas à cause de la fatigue (R33) : rien jusqu'à 2 crans, puis 1 par cran au-delà. */
export function perteFatigue(fatigue) {
  return Math.max(0, Math.min(5, fatigue || 0) - 2);
}

/** La formule de la jauge de départ (R250) : 1d50 + Agilité ÷ 2 ; un monstre : 1d50 + (Esquive − 50) ÷ 2. */
export function formuleInitiative({ agilite = null, esquive = null, bonus = 0 } = {}) {
  const base = (agilite !== null) ? bas(agilite, 2) : Math.max(0, bas((esquive ?? 80) - 50, 2));
  return `1d50 + ${base + bonus}`;
}

/** Le coût pour forcer un jet (R6), selon le nombre de jets déjà forcés dans la mission. */
export function coutForcer(dejaForces) {
  const n = Math.max(0, dejaForces || 0);
  return n === 0 ? { endurance: 3, sm: 0 } : { endurance: 0, sm: 3 * n };
}

/**
 * La portée d'une arme à distance (R252).
 * @returns {number|null} Les dés de désavantage (0 ou 1), ou null si la cible est trop loin.
 */
export function desPortee(distance, portee) {
  if ( !portee || (distance === null) || (distance === undefined) ) return 0;
  if ( distance <= portee ) return 0;
  if ( distance <= 2 * portee ) return 1;
  return null;
}

/** Les paliers de santé mentale (R70) franchis en descendant, en % du maximum : 75, 50, 25. */
export function paliersFranchis(avant, apres, max) {
  if ( !max ) return [];
  return [75, 50, 25].filter(p => ((100 * avant) / max >= p) && ((100 * apres) / max < p));
}

/** Le risque de perdre le contrôle à un déclencheur (R70) : 10 % sous 50 %, 25 % sous 25 %. */
export function risqueControle(valeur, max) {
  if ( !max ) return 0;
  const pct = (100 * valeur) / max;
  if ( pct < 25 ) return 25;
  if ( pct < 50 ) return 10;
  return 0;
}

/** Le jet de progression d'un talent coché (R19) : au-dessus du double du bonus, il monte de 1d6. */
export function progresse(d100, bonus) {
  return d100 > (2 * bonus);
}

/* -------------------------------------------- */
/*  L'usage libre des pouvoirs (R131 à R136)    */
/* -------------------------------------------- */

/** Les quatre tailles (R132) : le prix, le rang demandé, le bruit en plus et le dé de dégâts. */
export const TAILLES_LIBRES = [
  { cle: "petite", prix: 1, rang: 1, bruit: 0, de: 4 },
  { cle: "moyenne", prix: 3, rang: 1, bruit: 0, de: 8 },
  { cle: "grande", prix: 6, rang: 2, bruit: 1, de: 10 },
  { cle: "enorme", prix: 10, rang: 3, bruit: 2, de: 12 }
];

/** Les cinq aspects d'un usage libre, dans l'ordre du tableau. */
export const ASPECTS_LIBRES = ["degats", "poids", "distance", "zone", "complexite"];

/** La distance de chaque cran, en cases, et le seuil du jet d'Esprit d'un geste complexe (R136). */
const DISTANCES_LIBRES = [1, 5, 10, 30];
const COMPLEXITES_LIBRES = [0, 100, 120, 140];

/** Le prix d'une taille dans une ressource : moitié moins en santé mentale, arrondi au-dessus (1, 2, 3, 5). */
export function prixLibre(taille, ressource) {
  const n = TAILLES_LIBRES[taille].prix;
  return (ressource === "sm") ? Math.ceil(n / 2) : n;
}

/**
 * Un usage libre : sa taille, son prix, ses dés, son bruit et le jet qu'il demande.
 * @param {object} crans   degats, poids, distance, zone, complexite : 0 s'il ne sert pas, sinon 1 (petite) à 4 (énorme)
 * @param {object} o
 * @param {number} [o.niveau]
 * @param {{ressource: string, bruit: number, rang: number}[]} o.ecoles  Une école, ou deux qu'on mêle (R135)
 * @returns {object} taille (0 à 3), cle, prix [{ressource, n}], rangDemande, possible, bruit, des, distance, seuil
 */
export function usageLibre(crans, { niveau = 1, ecoles = [] } = {}) {
  const valeurs = ASPECTS_LIBRES.map(k => Math.max(0, Math.min(4, Number(crans?.[k]) || 0)));
  const taille = Math.max(0, Math.max(...valeurs) - 1);
  const t = TAILLES_LIBRES[taille];
  const rang = ecoles.length ? Math.min(...ecoles.map(e => e.rang || 0)) : 0;
  const complexite = Number(crans?.complexite) || 0;
  return {
    taille, cle: t.cle,
    prix: ecoles.map(e => ({ ressource: e.ressource, n: prixLibre(taille, e.ressource) })),
    rangDemande: t.rang, possible: rang >= t.rang,
    bruit: Math.min(5, Math.max(0, ...ecoles.map(e => e.bruit || 0)) + t.bruit),
    des: crans?.degats ? `${niveau >= 7 ? 3 : niveau >= 4 ? 2 : 1}d${TAILLES_LIBRES[crans.degats - 1].de}` : null,
    distance: crans?.distance ? DISTANCES_LIBRES[crans.distance - 1] : 1,
    seuil: complexite > 1 ? COMPLEXITES_LIBRES[complexite - 1] : null
  };
}
