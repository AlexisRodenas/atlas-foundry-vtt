/**
 * Le catalogue des modules, lu dans docs/modules.md : les règles restent la seule source.
 *   node tools/catalogue.mjs     écrit catalogue/modules-fr.json
 * Le test tests/catalogue.test.mjs vérifie que le fichier suit bien modules.md.
 */
import { readFileSync, writeFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { cleDe } from "../module/modules.mjs";

export { cleDe };

/** La première lettre en capitale : « Nom : texte » devient un texte qui se lit seul. */
const maj = s => s.charAt(0).toUpperCase() + s.slice(1);

const echapper = s => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");

/** Le texte d'une ligne en HTML : gras, italique ; les liens vers les documents gardent seulement leur texte. */
function enHTML(texte) {
  return echapper(texte)
    .replace(/\[([^\]]+)\]\([^)]+\)/g, "$1")
    .replace(/\*\*(.+?)\*\*/g, "<b>$1</b>")
    .replace(/\*(.+?)\*/g, "<i>$1</i>");
}

/** Un tableau markdown en HTML. */
function tableau(lignes) {
  const cellules = l => l.trim().replace(/^\||\|$/g, "").split("|").map(c => c.trim());
  const [tete, , ...corps] = lignes;
  const th = cellules(tete).map(c => `<th>${enHTML(c)}</th>`).join("");
  const tr = corps.map(l => `<tr>${cellules(l).map(c => `<td>${enHTML(c)}</td>`).join("")}</tr>`).join("");
  return `<table><thead><tr>${th}</tr></thead><tbody>${tr}</tbody></table>`;
}

/**
 * Les puces d'un bloc, avec leurs sous-puces. Une ligne qui n'est pas une puce (un tableau en retrait) va avec la puce au-dessus.
 * @returns {{texte: string, enfants: object[], extra: string[]}[]}
 */
function puces(lignes) {
  const racine = { enfants: [], retrait: -1 };
  const pile = [racine];
  let derniere = null;
  for ( const ligne of lignes ) {
    const m = ligne.match(/^(\s*)(?:-|\d+\.)\s+(.*)$/);
    if ( !m ) {
      if ( ligne.trim() && derniere && /^\s+\|/.test(ligne) ) derniere.extra.push(ligne);
      continue;
    }
    const retrait = m[1].length;
    while ( pile.at(-1).retrait >= retrait ) pile.pop();
    derniere = { texte: m[2].trim(), enfants: [], extra: [], retrait };
    pile.at(-1).enfants.push(derniere);
    pile.push(derniere);
  }
  return racine.enfants;
}

/** « **Nom** (précisions) : texte » */
function tete(texte) {
  const m = texte.match(/^\*\*(.+?)\*\*(?:\s*\(([^)]*)\))?\s*:?\s*(.*)$/);
  return m ? { nom: m[1].trim(), precisions: m[2]?.trim() ?? "", texte: m[3].trim() } : null;
}

/** Les lignes d'un tableau markdown, en cellules : la première ligne est l'entête. */
function cellules(lignes) {
  return lignes.filter(l => l.trim().startsWith("|") && !/^\s*\|[\s:|-]+\|\s*$/.test(l))
    .map(l => l.trim().replace(/^\||\|$/g, "").split("|").map(c => c.trim()));
}

/** Les sections d'un niveau de titre : {titre: lignes}. */
function sections(lignes, niveau) {
  const marque = `${"#".repeat(niveau)} `;
  const res = [];
  for ( const l of lignes ) {
    if ( l.startsWith(marque) ) res.push({ titre: l.slice(marque.length).trim(), lignes: [] });
    else res.at(-1)?.lignes.push(l);
  }
  return res;
}

const PALIERS = { I: 1, II: 2, III: 3 };

/** Ce que modules.md ne dit pas en chiffres : les modules qui changent une valeur calculée de la fiche. */
const EFFETS = {
  coriace: { pvParNiveau: 2 },
  rapide: { vitesse: 10 },
  "faveur-de-vitesse": { vitesse: 20 },
  vigilant: { initiative: 20 }
};

/**
 * Lire le catalogue.
 * @param {string} md       Le texte de docs/modules.md
 * @param {object} langue   Le fichier de langue (pour reconnaître caractéristiques, talents, familles et réactions)
 */
export function lireCatalogue(md, langue) {
  const L = langue.ATLAS;
  const parLibelle = groupe => Object.fromEntries(Object.entries(groupe).filter(([k]) => k !== "titre").map(([k, v]) => [v.toLowerCase(), k]));
  const caracs = parLibelle(L.Carac);
  const talents = { ...parLibelle(L.Talent), ...parLibelle(L.Domaine) };
  const familles = parLibelle(L.Famille);
  const reactions = parLibelle(L.Reaction);
  const erreurs = [];

  const lignes = md.replace(/\r/g, "").split("\n");
  const titre = lignes.find(l => l.startsWith("# "))?.slice(2).trim() ?? "";
  const h2 = Object.fromEntries(sections(lignes, 2).map(s => [s.titre, s.lignes]));
  const cat = { titre, origines: [], specialites: [], ecoles: [], modules: [] };
  const modules = new Map();

  /** Ajouter un module : sa clé, son palier, ce qu'il demande. */
  function module(nom, texte, precisions, champs) {
    const m = {
      cle: cleDe(nom), nom, genre: "ouvert", palier: 1, evolutif: false, multiple: false,
      demande: { modules: [], carac: "", min: 0 }, description: "", ...champs
    };
    for ( const p of precisions.split(";").flatMap(x => x.split(",")).map(x => x.trim()).filter(Boolean) ) {
      if ( /^évoluti(f|ve)$/.test(p) ) m.evolutif = true;
      else if ( p === "plusieurs fois" ) m.multiple = true;
      else if ( p.startsWith("demande ") ) {
        const d = p.slice(8).trim();
        const carac = d.match(/^(\S+)\s+(\d+)$/);
        if ( carac && caracs[carac[1].toLowerCase()] ) Object.assign(m.demande, { carac: caracs[carac[1].toLowerCase()], min: Number(carac[2]) });
        else m.demande.modules.push(cleDe(d));
      }
    }
    m.description = `<p>${enHTML(maj(texte))}</p>`;
    if ( EFFETS[m.cle] ) m.effets = EFFETS[m.cle];
    if ( modules.has(m.cle) ) erreurs.push(`Deux modules ont la clé « ${m.cle} »`);
    modules.set(m.cle, m);
    cat.modules.push(m);
    return m;
  }

  // Les origines
  for ( const s of sections(h2["Les origines"] ?? [], 3) ) {
    const o = { cle: cleDe(s.titre), nom: s.titre, bonus: "", faiblesse: "", corps: "", niveau1: null, niveau5: null };
    for ( const p of puces(s.lignes) ) {
      const t = tete(p.texte);
      if ( !t ) continue;
      const n = t.nom.match(/^Niveau (\d+)(?:\s*:\s*(.+))?$/);
      if ( n ) {
        const cle = `niveau${n[1]}`;
        if ( n[2] ) o[cle] = { module: module(n[2], t.texte, t.precisions, { genre: "origine", origine: o.cle, role: cle }).cle };
        else o[cle] = { palier: (/palier I\b/.test(t.texte) && !/II/.test(t.texte)) ? 1 : 2, texte: maj(t.texte) };
      }
      else if ( t.nom === "Bonus" ) o.bonus = enHTML(maj(t.texte));
      else if ( t.nom === "Faiblesse" ) o.faiblesse = enHTML(maj(t.texte));
      else if ( t.nom === "Corps" ) o.corps = enHTML(t.precisions ? `${maj(t.texte)} (${t.precisions})` : maj(t.texte));
    }
    if ( !o.niveau1 || !o.niveau5 ) erreurs.push(`L'origine ${o.nom} n'a pas ses modules des niveaux 1 et 5`);
    cat.origines.push(o);
  }

  // Les maîtrises
  for ( const p of puces(h2["Les maîtrises"] ?? []) ) {
    const t = tete(p.texte);
    if ( t ) module(t.nom, t.texte, t.precisions, { genre: "maitrise", multiple: true });
  }

  // La liste ouverte, palier par palier
  for ( const s of sections(h2["La liste ouverte"] ?? [], 3) ) {
    const palier = PALIERS[s.titre.match(/^Palier (I+)/)?.[1]];
    if ( !palier ) continue;
    for ( const p of puces(s.lignes) ) {
      const t = tete(p.texte);
      if ( t ) module(t.nom, t.texte, t.precisions, { palier });
    }
  }

  // Les spécialités : départ, signature, liste, sommet
  for ( const s of sections(h2["Les spécialités"] ?? [], 3) ) {
    const sp = { cle: cleDe(s.titre), nom: s.titre, resume: "", depart: null, signature: "", liste: [], sommet: "" };
    sp.resume = enHTML(s.lignes.find(l => /^\*[^*]/.test(l.trim()))?.trim().replace(/^\*|\*$/g, "") ?? "");
    for ( const p of puces(s.lignes) ) {
      const t = tete(p.texte);
      if ( !t ) continue;
      if ( t.nom === "Départ" ) {
        const [armes = "", reaction = "", bonus = ""] = t.texte.replace(/\.$/, "").split(" ; ");
        const a = armes.toLowerCase();
        sp.depart = {
          texte: enHTML(maj(t.texte)),
          familles: Object.entries(familles).filter(([l]) => new RegExp(`(^|, )${l}(,|$)`).test(a)).map(([, k]) => k),
          reaction: reactions[reaction.replace(/^la réaction /, "").trim().toLowerCase()] ?? "",
          talents: bonus.replace(/^\+5 en /, "").split(/, | et /).map(x => talents[x.trim().toLowerCase()]).filter(Boolean)
        };
        if ( (sp.depart.familles.length !== 2) || !sp.depart.reaction || (sp.depart.talents.length !== 3) ) {
          erreurs.push(`Le départ de ${sp.nom} n'est pas lu en entier`);
        }
      }
      else if ( t.nom === "Sa liste" ) {
        for ( const e of p.enfants ) {
          const u = tete(e.texte);
          if ( !u ) continue;
          if ( /^voir la liste ouverte/.test(u.texte) ) sp.liste.push(cleDe(u.nom));
          else sp.liste.push(module(u.nom, u.texte, u.precisions, { genre: "specialite", specialite: sp.cle, role: "liste" }).cle);
        }
      }
      else if ( /\bsignature\b/.test(t.precisions) ) {
        sp.signature = module(t.nom, t.texte, t.precisions, { genre: "specialite", specialite: sp.cle, role: "signature" }).cle;
      }
      else if ( /\bsommet\b/.test(t.precisions) ) {
        sp.sommet = module(t.nom, t.texte, t.precisions, { genre: "specialite", specialite: sp.cle, role: "sommet", palier: 3 }).cle;
      }
    }
    if ( !sp.depart || !sp.signature || !sp.sommet || (sp.liste.length !== 6) ) erreurs.push(`La spécialité ${sp.nom} est incomplète`);
    cat.specialites.push(sp);
  }

  // Les pouvoirs : l'usage libre, puis les écoles, leurs chemins et leurs rangs
  for ( const s of sections(h2["Les pouvoirs"] ?? [], 3) ) {
    if ( s.titre === "L'usage libre" ) {
      const h4 = Object.fromEntries(sections(s.lignes, 4).map(x => [x.titre, x.lignes]));
      const [, ...aspects] = cellules(h4["Le tableau"] ?? []);
      const [, ...exemples] = cellules(h4["Des exemples par école"] ?? []);
      cat.usageLibre = {
        aspects: aspects.map(([nom, ...crans]) => ({ cle: cleDe(nom), nom, crans: crans.map(enHTML) })),
        exemples: Object.fromEntries(exemples.map(([nom, ...crans]) => [cleDe(nom), crans.map(enHTML)]))
      };
      continue;
    }
    const ligneOutil = s.lignes.find(l => /^\*Prix/.test(l.trim()));
    if ( !ligneOutil ) continue;
    const e = { cle: cleDe(s.titre), nom: s.titre, prix: "", bruit: 0, outil: enHTML(ligneOutil.trim().replace(/^\*|\*$/g, "")), defaut: "", chemins: [] };
    e.prix = ligneOutil.match(/Prix : ([^.]+)\./)?.[1].trim() ?? "";
    e.bruit = Number(ligneOutil.match(/Bruit : (\d)/)?.[1] ?? 0);
    for ( const p of puces(s.lignes) ) {
      const t = tete(p.texte);
      if ( !t ) continue;
      if ( t.nom === "Défaut" ) { e.defaut = enHTML(maj(t.texte)); continue; }
      const chemin = { cle: cleDe(t.nom), nom: t.nom, rangs: [] };
      p.enfants.forEach((r, i) => {
        const u = tete(r.texte);
        if ( !u ) return;
        const m = module(u.nom, u.texte, u.precisions, {
          genre: "pouvoir", palier: i + 1, ecole: e.cle, chemin: chemin.cle, rang: i + 1
        });
        if ( i > 0 ) m.demande.modules.push(chemin.rangs[i - 1]);
        if ( r.extra.length ) m.description += tableau(r.extra);
        chemin.rangs.push(m.cle);
      });
      if ( chemin.rangs.length !== 3 ) erreurs.push(`Le chemin ${chemin.nom} n'a pas trois rangs`);
      e.chemins.push(chemin);
    }
    if ( e.chemins.length !== 2 ) erreurs.push(`L'école ${e.nom} n'a pas deux chemins`);
    cat.ecoles.push(e);
  }

  // Le tableau de l'usage libre et un exemple par école et par taille
  const u = cat.usageLibre;
  if ( !u || (u.aspects.length !== 8) || u.aspects.some(a => a.crans.length !== 4) ) erreurs.push("Le tableau de l'usage libre n'est pas lu en entier");
  else for ( const e of cat.ecoles ) if ( (e.cle !== "pouvoir-unique") && (u.exemples[e.cle]?.length !== 4) ) erreurs.push(`Pas d'exemples d'usage libre pour ${e.nom}`);

  // Tout ce qui est demandé existe
  for ( const m of cat.modules ) {
    for ( const d of m.demande.modules ) if ( !modules.has(d) ) erreurs.push(`${m.nom} demande « ${d} », qui n'existe pas`);
  }
  for ( const sp of cat.specialites ) {
    for ( const d of sp.liste ) if ( !modules.has(d) ) erreurs.push(`La liste de ${sp.nom} renvoie à « ${d} », qui n'existe pas`);
  }
  if ( erreurs.length ) throw new Error(`Catalogue des modules :\n- ${erreurs.join("\n- ")}`);
  return cat;
}

/** Le catalogue tel qu'il est écrit dans le fichier : une ligne par module, pour que les différences se lisent. */
export function enJSON(cat) {
  const { modules, ...reste } = cat;
  const tete = JSON.stringify(reste, null, 1);
  return `${tete.slice(0, -2)},\n "modules": [\n${modules.map(m => `  ${JSON.stringify(m)}`).join(",\n")}\n ]\n}\n`;
}

const racine = new URL("..", import.meta.url);
export const lire = () => lireCatalogue(
  readFileSync(new URL("docs/modules.md", racine), "utf8"),
  JSON.parse(readFileSync(new URL("lang/fr.json", racine), "utf8"))
);

if ( process.argv[1] === fileURLToPath(import.meta.url) ) {
  const cat = lire();
  writeFileSync(new URL("catalogue/modules-fr.json", racine), enJSON(cat));
  console.log(`${cat.modules.length} modules, ${cat.origines.length} origines, ${cat.specialites.length} spécialités, ${cat.ecoles.length} écoles`);
}
