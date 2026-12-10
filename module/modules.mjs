/**
 * Les modules (R108 à R130), sans dépendance à Foundry : ce que donne chaque niveau,
 * et ce qu'un agent peut prendre. On peut les tester avec Node.
 */

/** La clé d'un module, tirée de son nom, sans accents : « Tir à la tête » donne « tir-a-la-tete ». */
export function cleDe(nom) {
  return String(nom ?? "").normalize("NFD").replace(/\p{M}/gu, "").toLowerCase()
    .replace(/[’']/g, "-").replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "");
}

/** Le dernier niveau (R108). */
export const NIVEAU_MAX = 10;

/** Le plus haut palier ouvert à un niveau : I dès le niveau 1, II dès le 4, III dès le 7 (R111). */
export function palierMax(niveau) {
  if ( niveau >= 7 ) return 3;
  if ( niveau >= 4 ) return 2;
  return 1;
}

/**
 * Ce que donne un niveau (R110) : un module au choix, plus ce que donnent la spécialité et l'origine.
 * @param {number} niveau
 * @returns {{auChoix: number, specialite: "depart"|"liste"|"sommet"|null, origine: "niveau1"|"niveau5"|null}}
 *   auChoix : le plus haut palier du module au choix.
 */
export function apportsDuNiveau(niveau) {
  let specialite = null;
  if ( niveau === 1 ) specialite = "depart";
  else if ( [3, 6, 9].includes(niveau) ) specialite = "liste";
  else if ( niveau === NIVEAU_MAX ) specialite = "sommet";
  const origine = (niveau === 1) ? "niveau1" : (niveau === 5) ? "niveau5" : null;
  return { auChoix: palierMax(niveau), specialite, origine };
}

/**
 * Ce qui manque à un agent pour prendre un module (R112). Une liste vide : il peut le prendre.
 * La signature et le sommet d'une spécialité, et les modules d'une origine, ne se prennent pas au choix (R120).
 * @param {object} m       Le module : palier, multiple, demande {modules, carac, min}, genre, role
 * @param {object} agent   {caracs, modules: Set ou Map des clés déjà prises}
 * @param {object} [o]
 * @param {number} [o.palier]   Le plus haut palier permis
 * @returns {{type: string, cle?: string, min?: number}[]}
 *   type : "reserve", "palier", "deja", "carac" (cle, min) ou "module" (cle)
 */
export function manques(m, agent, { palier = 3 } = {}) {
  const res = [];
  const pris = agent.modules ?? new Set();
  if ( (m.genre === "origine") || ((m.genre === "specialite") && ["signature", "sommet"].includes(m.role)) ) res.push({ type: "reserve" });
  if ( (m.palier ?? 1) > palier ) res.push({ type: "palier" });
  if ( m.cle && pris.has(m.cle) && !m.multiple ) res.push({ type: "deja" });
  const d = m.demande ?? {};
  if ( d.carac && ((agent.caracs?.[d.carac] ?? 0) < (d.min ?? 0)) ) res.push({ type: "carac", cle: d.carac, min: d.min });
  for ( const cle of d.modules ?? [] ) if ( !pris.has(cle) ) res.push({ type: "module", cle });
  return res;
}

/** Les modules d'une liste qu'un agent peut prendre. */
export function modulesPossibles(liste, agent, o = {}) {
  return liste.filter(m => !manques(m, agent, o).length);
}

/**
 * Ce que les modules d'un agent changent aux valeurs calculées : PV par niveau (Coriace), Vitesse (Rapide, Faveur de vitesse),
 * jauge de départ (Vigilant).
 * @param {{effets?: object}[]} modules
 */
export function effetsModules(modules) {
  const total = { pvParNiveau: 0, vitesse: 0, initiative: 0 };
  for ( const m of modules ) for ( const k of Object.keys(total) ) total[k] += Number(m.effets?.[k]) || 0;
  return total;
}

/* -------------------------------------------- */
/*  Ce que dit le texte d'un module             */
/* -------------------------------------------- */

const maj = s => s.charAt(0).toUpperCase() + s.slice(1);
const NOMBRES = { une: 1, un: 1, deux: 2, trois: 3 };

/** Le prix d'un rang de pouvoir (R123), et les pouvoirs qui disent autre chose. */
const COUT_RANG = { 1: 2, 2: 4, 3: 6 };
const COUTS_A_PART = {
  "arme-de-sang": "selon l'arme", transfusion: "1 PV pour 1 PV rendu", "sac-de-poche": "1 d'endurance pour fouiller le sac"
};

/** Le texte seul, sans balises ni tableaux. */
export function texteSeul(html) {
  return String(html ?? "").replace(/<table[\s\S]*?<\/table>/g, "").replace(/<[^>]+>/g, "")
    .replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/&nbsp;/g, " ").replace(/&amp;/g, "&").trim();
}

/** La ressource que paie une école (R123) : pv, sm ou endurance. */
export function ressourceDe(prix) {
  const p = String(prix ?? "").toLowerCase();
  return p.startsWith("pv") ? "pv" : p.startsWith("santé") ? "sm" : "endurance";
}

/**
 * Ce qu'on lit d'utile dans le texte d'un module, pour l'afficher en tête de sa fiche : son prix, s'il sert en réaction,
 * combien de fois, et ce que donnent les niveaux 4 et 7 s'il est évolutif.
 * @param {object} m        Le module : cle, rang, evolutif, description (HTML)
 * @param {object} [ecole]  Son école dans le catalogue, si c'est un pouvoir
 * @returns {{cout: string, usage: string, limite: string, evolution: {niveau: number, texte: string}[]}}
 */
export function analyser(m, ecole = null) {
  const texte = texteSeul(m.description);
  const d = { cout: "", usage: "", limite: "", evolution: [] };
  if ( COUTS_A_PART[m.cle] ) d.cout = COUTS_A_PART[m.cle];
  else if ( m.rang ) {
    const suffixe = { pv: "PV", sm: "de santé mentale", endurance: "d'endurance" }[ressourceDe(ecole?.prix)];
    d.cout = `${COUT_RANG[m.rang]} ${suffixe}`;
  }
  else {
    const c = texte.match(/(?:^|[^a-zà-ÿ])pour (\d+) d'endurance/i) ?? texte.match(/\((\d+) d'endurance\)/);
    if ( c ) d.cout = `${c[1]} d'endurance`;
  }
  if ( /(^|[^a-zà-ÿ])en réaction/i.test(texte) ) d.usage = "réaction";
  const l = texte.match(/(^|[^a-zà-ÿ])(une|un|deux|trois) fois par (tour|combat|scène|mission)/i);
  if ( l ) d.limite = `${NOMBRES[l[2].toLowerCase()]} fois par ${l[3].toLowerCase()}`;
  if ( m.evolutif ) {
    const de = m.rang ? texte.match(/(?<!\d)d(\d+)((?: de [a-zà-ÿ]+| [a-zà-ÿ]+ant)?)/i) : null;
    for ( const n of [4, 7] ) {
      const phrase = texte.match(new RegExp(`Au niveau ${n}, ([^.]+)`))?.[1];
      // Un pouvoir qui attaque lance un dé de plus aux niveaux 4 et 7 (R125)
      const valeur = phrase ?? (de ? `${n === 4 ? 2 : 3}d${de[1]}${de[2]}` : null);
      if ( valeur ) d.evolution.push({ niveau: n, texte: maj(valeur.trim()) });
    }
  }
  return d;
}

/** Le prix écrit (« 3 d'endurance », « 2 PV », « 4 de santé mentale ») : la quantité et la ressource, ou null. */
export function lireCout(texte) {
  const m = String(texte ?? "").match(/^(\d+) (PV|de santé mentale|d'endurance)$/);
  if ( !m ) return null;
  return { n: Number(m[1]), ressource: { PV: "pv", "de santé mentale": "sm", "d'endurance": "endurance" }[m[2]] };
}

/**
 * Un prix qu'on choisit dans le tableau du module (Arme de sang : 1, 3, 6 ou 10 PV) : une ligne du tableau par choix.
 * La première colonne dit le prix, la colonne « Demande » le rang.
 * @returns {{n: number, ressource: string, rang: number, lignes: {nom: string, valeur: string}[]}[]}
 */
export function prixAuChoix(description) {
  const table = String(description ?? "").match(/<table[\s\S]*?<\/table>/)?.[0];
  if ( !table ) return [];
  const rangees = [...table.matchAll(/<tr>([\s\S]*?)<\/tr>/g)].map(r => [...r[1].matchAll(/<t[hd]>([\s\S]*?)<\/t[hd]>/g)].map(c => texteSeul(c[1])));
  const [titres = [], ...corps] = rangees;
  const demande = titres.indexOf("Demande");
  return corps.map(c => ({
    ...lireCout(c[0]), rang: Number(c[demande]?.match(/\d+/)?.[0]) || 0,
    lignes: titres.map((nom, i) => ({ nom, valeur: c[i] ?? "" })).slice(1).filter((l, i) => l.valeur && (i + 1 !== demande))
  })).filter(c => c.n);
}

/** Un prix à la pièce (« 1 PV pour 1 PV rendu ») : ce que coûte chaque point, ou null. */
export function prixUnitaire(texte) {
  const m = String(texte ?? "").match(/^(\d+ (?:PV|de santé mentale|d'endurance)) pour 1 /);
  return m ? lireCout(m[1]) : null;
}

const TYPES_POUVOIR = { feu: "feu", froid: "froid", contondant: "contondant", perforant: "perforant", tranchant: "tranchant" };

/** Le nombre de dés d'un pouvoir (R125) : un, deux au niveau 4, trois au niveau 7. */
export const desPouvoir = niveau => (niveau >= 7 ? 3 : niveau >= 4 ? 2 : 1);

/**
 * L'attaque d'un pouvoir (R124), lue dans son texte : contre l'Esquive, avec les dés de son niveau.
 * Un pouvoir sans dé (il brûle, il saigne) touche sans dégâts tout de suite. Null : il n'attaque pas.
 * @returns {{des: string|null, type: string, zone: boolean}|null}
 */
export function attaquePouvoir(m, niveau) {
  if ( !m.rang ) return null;
  const texte = texteSeul(m.description);
  if ( !/contre son Esquive|l'Esquive de chacun/i.test(texte) ) return null;
  // Les dés des dégâts : pas ceux d'un saignement (« 1d6 PV par tour ») ni d'une brûlure (« au tour suivant »)
  const des = [...texte.matchAll(/(\d*)d(\d+)((?: de)? [a-zà-ÿ]+)?/gi)]
    .filter(x => !/^ PV/.test(x[3] ?? "") && !/^\s*(?:de feu )?(?:au tour suivant|par tour)/.test(texte.slice(x.index + x[0].length)));
  const type = TYPES_POUVOIR[des[0]?.[3]?.replace(/^ de /, "").trim().toLowerCase()] ?? "contondant";
  let formule = null;
  if ( des.length ) {
    if ( m.evolutif ) formule = `${desPouvoir(niveau)}d${des[0][2]}`;
    else {
      const au7 = (niveau >= 7) && texte.match(/(\d+)d(\d+) au niveau 7/i);
      formule = au7 ? `${au7[1]}d${au7[2]}` : `${des[0][1] || 1}d${des[0][2]}`;
    }
  }
  return { des: formule, type, zone: /l'Esquive de chacun/i.test(texte) };
}
