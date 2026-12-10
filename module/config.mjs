/** Les listes du système : clés techniques et libellés (clés de traduction). */
export const ATLAS = {};

ATLAS.caracteristiques = {
  force: "ATLAS.Carac.force",
  agilite: "ATLAS.Carac.agilite",
  constitution: "ATLAS.Carac.constitution",
  stamina: "ATLAS.Carac.stamina",
  intelligence: "ATLAS.Carac.intelligence",
  esprit: "ATLAS.Carac.esprit",
  presence: "ATLAS.Carac.presence"
};

/** Les talents et leur caractéristique par défaut. */
ATLAS.talents = {
  athletisme: { label: "ATLAS.Talent.athletisme", carac: "force" },
  discretion: { label: "ATLAS.Talent.discretion", carac: "agilite" },
  adresse: { label: "ATLAS.Talent.adresse", carac: "agilite" },
  acrobatie: { label: "ATLAS.Talent.acrobatie", carac: "agilite" },
  investigation: { label: "ATLAS.Talent.investigation", carac: "intelligence" },
  perception: { label: "ATLAS.Talent.perception", carac: "esprit" },
  instinct: { label: "ATLAS.Talent.instinct", carac: "esprit" },
  survie: { label: "ATLAS.Talent.survie", carac: "esprit" },
  persuasion: { label: "ATLAS.Talent.persuasion", carac: "presence" },
  tromperie: { label: "ATLAS.Talent.tromperie", carac: "presence" }
};

/** Les six domaines de Sciences, tous sur l'Intelligence. */
ATLAS.domaines = {
  biologie: "ATLAS.Domaine.biologie",
  chimie: "ATLAS.Domaine.chimie",
  physique: "ATLAS.Domaine.physique",
  mecanique: "ATLAS.Domaine.mecanique",
  electronique: "ATLAS.Domaine.electronique",
  informatique: "ATLAS.Domaine.informatique"
};

ATLAS.difficultes = {
  facile: "ATLAS.Difficulte.facile",
  normal: "ATLAS.Difficulte.normal",
  dur: "ATLAS.Difficulte.dur",
  tresDur: "ATLAS.Difficulte.tresDur",
  presqueImpossible: "ATLAS.Difficulte.presqueImpossible"
};

ATLAS.familles = {
  lames: "ATLAS.Famille.lames",
  contondantes: "ATLAS.Famille.contondantes",
  poing: "ATLAS.Famille.poing",
  epaule: "ATLAS.Famille.epaule",
  lourdes: "ATLAS.Famille.lourdes",
  jet: "ATLAS.Famille.jet"
};

ATLAS.portees = {
  melee: "ATLAS.Portee.melee",
  distance: "ATLAS.Portee.distance"
};

ATLAS.typesDegats = {
  perforant: "ATLAS.Degats.perforant",
  tranchant: "ATLAS.Degats.tranchant",
  contondant: "ATLAS.Degats.contondant",
  feu: "ATLAS.Degats.feu",
  froid: "ATLAS.Degats.froid",
  electrique: "ATLAS.Degats.electrique",
  acide: "ATLAS.Degats.acide",
  toxique: "ATLAS.Degats.toxique",
  radiation: "ATLAS.Degats.radiation",
  sonique: "ATLAS.Degats.sonique",
  necrose: "ATLAS.Degats.necrose",
  mental: "ATLAS.Degats.mental"
};

ATLAS.reactions = {
  eviter: "ATLAS.Reaction.eviter",
  parer: "ATLAS.Reaction.parer",
  encaisser: "ATLAS.Reaction.encaisser"
};

ATLAS.attaques = {
  legere: "ATLAS.Attaque.legere",
  normale: "ATLAS.Attaque.normale",
  lourde: "ATLAS.Attaque.lourde"
};

ATLAS.categories = { I: "I", II: "II", III: "III", IV: "IV", V: "V" };

/** Les zones du corps humain, dans l'ordre du d10 (R92). */
ATLAS.zones = {
  tete: { label: "ATLAS.Zone.tete", d10: "1" },
  torse: { label: "ATLAS.Zone.torse", d10: "2-5" },
  brasG: { label: "ATLAS.Zone.brasG", d10: "6" },
  brasD: { label: "ATLAS.Zone.brasD", d10: "7" },
  jambeG: { label: "ATLAS.Zone.jambeG", d10: "8" },
  jambeD: { label: "ATLAS.Zone.jambeD", d10: "9" }
};

ATLAS.saignements = { 0: "ATLAS.Saigne.aucun", 1: "ATLAS.Saigne.leger", 2: "ATLAS.Saigne.grave" };

ATLAS.protheses = { "": "ATLAS.Prothese.aucune", technologique: "ATLAS.Prothese.technologique", surnaturelle: "ATLAS.Prothese.surnaturelle" };

/** Viser une zone avec une arme (R46) : le nombre de dés de désavantage. */
ATLAS.visees = {
  aucune: { label: "ATLAS.Visee.aucune", des: 0 },
  jambes: { label: "ATLAS.Visee.jambes", des: 1 },
  bras: { label: "ATLAS.Visee.bras", des: 1 },
  tete: { label: "ATLAS.Visee.tete", des: 2 }
};

ATLAS.modelesSac = { sacoche: "ATLAS.Sac.sacoche", sacADos: "ATLAS.Sac.sacADos", grandSac: "ATLAS.Sac.grandSac" };
ATLAS.niveauxPoches = { base: "ATLAS.Poches.base", gilet: "ATLAS.Poches.gilet", harnais: "ATLAS.Poches.harnais" };

/** La catégorie d'un objet : sa couleur dans le sac. Les objets de mission restent sur l'agent. */
ATLAS.categoriesObjet = {
  divers: "ATLAS.CategorieObjet.divers",
  munition: "ATLAS.CategorieObjet.munition",
  soin: "ATLAS.CategorieObjet.soin",
  gadget: "ATLAS.CategorieObjet.gadget",
  mission: "ATLAS.CategorieObjet.mission",
  anomalie: "ATLAS.CategorieObjet.anomalie"
};

/** Ce qu'un objet permet de soigner, pour l'onglet Corps. */
ATLAS.usages = { "": "ATLAS.Usage.aucun", bandage: "ATLAS.Usage.bandage", garrot: "ATLAS.Usage.garrot", trousse: "ATLAS.Usage.trousse" };

/** Les accessoires d'arme (R228) : posés sur l'arme, ils l'agrandissent d'une case. */
ATLAS.accessoires = {
  "": { label: "ATLAS.Accessoire.aucun" },
  silencieux: { label: "ATLAS.Accessoire.silencieux", bruit: -3 },
  lunette: { label: "ATLAS.Accessoire.lunette" },
  lampe: { label: "ATLAS.Accessoire.lampe" },
  chargeurLong: { label: "ATLAS.Accessoire.chargeurLong", balles: 2 }
};

/** Les fêlures (R80 à R89) : ce qu'elles changent, et ce qu'on fait sans contrôle. */
ATLAS.felures = {
  paranoiaque: "ATLAS.Felure.paranoiaque",
  egoiste: "ATLAS.Felure.egoiste",
  defaitiste: "ATLAS.Felure.defaitiste",
  peureux: "ATLAS.Felure.peureux",
  cruel: "ATLAS.Felure.cruel",
  violent: "ATLAS.Felure.violent",
  temeraire: "ATLAS.Felure.temeraire",
  muet: "ATLAS.Felure.muet",
  obsede: "ATLAS.Felure.obsede",
  hallucine: "ATLAS.Felure.hallucine"
};

/** Les familles de pertes de santé mentale (R253). */
ATLAS.famillesSM = { surnaturel: "ATLAS.SMFamille.surnaturel", violence: "ATLAS.SMFamille.violence", impuissance: "ATLAS.SMFamille.impuissance", autre: "ATLAS.SMFamille.autre" };

/** Les sortes de modules (R110 à R130). */
ATLAS.genresModule = {
  ouvert: "ATLAS.Module.Genre.ouvert",
  maitrise: "ATLAS.Module.Genre.maitrise",
  specialite: "ATLAS.Module.Genre.specialite",
  origine: "ATLAS.Module.Genre.origine",
  pouvoir: "ATLAS.Module.Genre.pouvoir"
};

/** Comment un agent a eu un module : au choix de son niveau, par sa spécialité, par son origine, ou ajouté à la main. */
ATLAS.sourcesModule = {
  "": "ATLAS.Module.Source.main",
  choix: "ATLAS.Module.Source.choix",
  specialite: "ATLAS.Module.Source.specialite",
  origine: "ATLAS.Module.Source.origine"
};

/** Les paliers (R111). */
ATLAS.paliers = { 1: "I", 2: "II", 3: "III" };

/** Les quatre tailles d'un usage libre (R132), et le type de dégâts habituel de chaque école. */
ATLAS.tailles = ["ATLAS.Libre.Taille.petite", "ATLAS.Libre.Taille.moyenne", "ATLAS.Libre.Taille.grande", "ATLAS.Libre.Taille.enorme"];
ATLAS.typesEcole = {
  bloodmancie: "perforant", pyromancie: "feu", cryomancie: "froid", telekinesie: "contondant",
  telepathie: "mental", teleportation: "contondant", mediumnite: "necrose"
};

/** Les ressources qui paient un pouvoir (R123). */
ATLAS.ressources = { pv: "ATLAS.Prix.pv", sm: "ATLAS.Prix.sm", endurance: "ATLAS.Prix.endurance" };

/** Le nombre de cases d'accès rapide, dans l'onglet Agent. */
ATLAS.casesAcces = 8;
