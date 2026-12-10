/** Ce que montre l'onglet Modules : les modules rangés, chacun expliqué, et le tableau de l'usage libre de chaque école. */
import { ATLAS } from "../config.mjs";
import { analyser, attaquePouvoir, ressourceDe, texteSeul } from "../modules.mjs";
import { ASPECTS_LIBRES, TAILLES_LIBRES, prixLibre, usageLibre } from "../regles.mjs";
import { ecolesLibres, prixCourt } from "./acces.mjs";

const loc = k => game.i18n.localize(k);
const fmt = (k, d) => game.i18n.format(k, d);
const enrichir = (html, doc) => foundry.applications.ux.TextEditor.implementation.enrichHTML(html ?? "", { relativeTo: doc });

/** Le texte d'un module sans ses phrases « Au niveau 4… », quand elles sont montrées à part, dans ses étapes. */
export function sansEtapes(html) {
  return String(html ?? "").replace(/\s*Au niveau [47], [^.<]+\./g, "").replace(/<p>\s*<\/p>/g, "");
}

/** Un module de l'agent, prêt à afficher : ses étiquettes, son texte, ses étapes et ce qu'il demande. */
export async function ficheModule(item, cat, niveau) {
  const s = item.system, ecole = cat?.ecole.get(s.ecole) ?? null;
  const m = { cle: s.cle, rang: s.rang, evolutif: s.evolutif, description: s.description };
  const a = analyser(m, ecole), attaque = attaquePouvoir(m, niveau);
  const etiquettes = [];
  if ( s.role === "signature" || s.role === "sommet" ) etiquettes.push({ texte: loc(`ATLAS.Module.Role.${s.role}`), classe: "fort" });
  if ( s.rang ) etiquettes.push({ texte: fmt("ATLAS.Module.Rang", { n: s.rang }) });
  else etiquettes.push({ texte: `${loc("ATLAS.Module.PalierCourt")} ${ATLAS.paliers[s.palier] ?? s.palier}` });
  if ( a.cout ) etiquettes.push({ texte: a.cout, classe: "prix" });
  if ( attaque?.des ) etiquettes.push({ texte: `${attaque.des} ${loc(ATLAS.typesDegats[attaque.type]).toLowerCase()}`, classe: "des" });
  if ( a.usage ) etiquettes.push({ texte: a.usage });
  if ( a.limite ) etiquettes.push({ texte: a.limite });
  if ( s.evolutif ) etiquettes.push({ texte: loc("ATLAS.Module.Evolutif") });
  const nomDe = k => cat?.parCle.get(k)?.nom ?? k;
  const demande = s.demande.modules.map(nomDe);
  if ( s.demande.carac ) demande.push(`${loc(ATLAS.caracteristiques[s.demande.carac])} ${s.demande.min}`);
  const description = a.evolution.length ? sansEtapes(s.description) : s.description;
  return {
    id: item.id, nom: item.name, img: item.img, rang: s.rang, palier: s.palier, etiquettes,
    description: await enrichir(description, item),
    etapes: a.evolution.map(e => ({ ...e, atteint: niveau >= e.niveau })),
    pied: [
      demande.length ? fmt("ATLAS.Module.Demande", { liste: demande.join(", ") }) : "",
      (item.parent && s.niveau) ? fmt("ATLAS.Module.PrisNiveau", { n: s.niveau }) : ""
    ].filter(Boolean).join(" · "),
    utilisable: !!(a.cout || a.limite || a.usage || attaque)
  };
}

/**
 * Le tableau de l'usage libre (R132) pour une école : le prix dans sa ressource, le bruit compté, les dés du niveau.
 * Les colonnes que le rang de l'agent ne permet pas sont fermées.
 * @param {object} cat
 * @param {object[]} ecoles   Une école ou deux : {cle, ressource, bruit, rang}
 * @param {number} niveau
 * @param {object} [crans]    Les crans choisis, pour la fiche d'un usage libre
 */
export function tableauLibre(cat, ecoles, niveau, crans = null) {
  const aspects = new Map(cat.usageLibre.aspects.map(a => [a.cle, a]));
  const rang = ecoles.length ? Math.min(...ecoles.map(e => e.rang)) : 0;
  const ferme = TAILLES_LIBRES.map(t => ecoles.length > 0 && (rang < t.rang));
  const bruit = Math.max(0, ...ecoles.map(e => e.bruit));
  const des = niveau >= 7 ? 3 : niveau >= 4 ? 2 : 1;
  const ligne = (cle, nom, textes) => ({
    cle, nom, aspect: ASPECTS_LIBRES.includes(cle), aide: `ATLAS.Info.Aspect.${cle}`, aucun: !(crans?.[cle] > 0),
    cellules: textes.map((texte, i) => ({ n: i + 1, texte, ferme: ferme[i], choisi: crans?.[cle] === i + 1 }))
  });
  const lignes = [
    ligne("prix", loc("ATLAS.Libre.Prix"), TAILLES_LIBRES.map((t, i) => ecoles.length
      ? prixCourt(ecoles.map(e => ({ ressource: e.ressource, n: prixLibre(i, e.ressource) }))) : String(t.prix))),
    ligne("demande", loc("ATLAS.Libre.Demande"), TAILLES_LIBRES.map(t => fmt("ATLAS.Module.Rang", { n: t.rang }))),
    ligne("bruit", loc("ATLAS.Bruit"), TAILLES_LIBRES.map(t => String(Math.min(5, bruit + t.bruit)))),
    ...ASPECTS_LIBRES.map(k => ligne(k, aspects.get(k)?.nom ?? k,
      (k === "degats") ? TAILLES_LIBRES.map(t => `${des}d${t.de}`) : (aspects.get(k)?.crans ?? [])))
  ];
  return { tailles: ATLAS.tailles.map((nom, i) => ({ nom, ferme: ferme[i] })), lignes };
}

/** Un usage libre de l'agent sur une ligne : son nom, ce qu'il coûte et ce qu'il fait. */
function ligneUsage(item, cat, niveau) {
  const ecoles = ecolesLibres(item, cat), u = usageLibre(item.system.crans, { niveau, ecoles });
  return {
    id: item.id, nom: item.name, description: item.system.description, possible: u.possible,
    taille: loc(ATLAS.tailles[u.taille]), prix: prixCourt(u.prix), bruit: u.bruit,
    infos: [u.des ? `${u.des} ${loc(ATLAS.typesDegats[item.system.typeDegats]).toLowerCase()}` : "", u.seuil ? fmt("ATLAS.Libre.JetContre", { n: u.seuil }) : ""].filter(Boolean).join(" · ")
  };
}

/**
 * Tout l'onglet Modules : les groupes dans l'ordre (spécialité, origine, maîtrises, liste ouverte), puis une partie par école.
 * @param {Actor} actor
 * @param {object} cat         Le catalogue, ou null s'il n'a pas pu se charger
 * @param {Set<string>} plies  Les groupes repliés sur cette fiche (et les tableaux dont on a changé l'état de départ)
 */
export async function contexteModules(actor, cat, plies = new Set()) {
  const s = actor.system;
  const mods = actor.items.filter(i => i.type === "module")
    .sort((a, b) => ((a.system.rang || a.system.palier) - (b.system.rang || b.system.palier)) || a.name.localeCompare(b.name, game.i18n.lang));
  const usages = actor.items.filter(i => i.type === "libre").sort((a, b) => a.name.localeCompare(b.name, game.i18n.lang));
  const titre = { specialite: cat?.specialite.get(s.specialite)?.nom, origine: cat?.origine.get(s.origine)?.nom };
  const groupes = [];
  for ( const genre of ["specialite", "origine", "maitrise", "ouvert"] ) {
    const liste = mods.filter(i => i.system.genre === genre);
    if ( !liste.length ) continue;
    groupes.push({
      cle: genre, nom: loc(ATLAS.genresModule[genre]), detail: titre[genre] ?? "", total: liste.length, plie: plies.has(genre),
      modules: await Promise.all(liste.map(i => ficheModule(i, cat, s.niveau)))
    });
  }
  // Les pouvoirs : une partie par école, avec son prix, son bruit, son défaut, son tableau et les usages préparés
  const pouvoirs = mods.filter(i => i.system.genre === "pouvoir");
  const cles = new Set([...pouvoirs.map(i => i.system.ecole), ...usages.map(i => i.system.ecole)]);
  const ecoles = [];
  for ( const k of cles ) {
    const e = cat?.ecole.get(k) ?? null, rang = s.ecoles[k] ?? 0, cle = `ecole-${k}`;
    const deLEcole = pouvoirs.filter(i => i.system.ecole === k);
    const seuls = e ? [{ cle: k, ressource: ressourceDe(e.prix), bruit: e.bruit, rang }] : [];
    ecoles.push({
      cle, ecole: k, nom: e?.nom ?? (k || loc("ATLAS.Module.Genre.pouvoir")), rang, plie: plies.has(cle), total: deLEcole.length,
      prix: e?.prix ?? "", bruit: e?.bruit ?? null, defaut: e?.defaut ?? "",
      modules: await Promise.all(deLEcole.map(i => ficheModule(i, cat, s.niveau))),
      // Avec plusieurs écoles, chaque tableau attend qu'on le déplie : ils se ressemblent beaucoup
      tablePlie: plies.has(`libre-${k}`) !== (cles.size > 1),
      tableau: (e && rang) ? tableauLibre(cat, seuls, s.niveau) : null,
      exemples: (e && rang) ? (cat.usageLibre.exemples[k] ?? []).map((texte, i) => ({ texte, ferme: rang < TAILLES_LIBRES[i].rang })) : [],
      usages: usages.filter(i => i.system.ecole === k).map(i => ligneUsage(i, cat, s.niveau))
    });
  }
  return { total: mods.length, groupes, ecoles };
}

/** Le texte d'une bulle d'aide pour un module : ses étiquettes et son texte. */
export const bulleModule = f => `${f.etiquettes.map(e => e.texte).join(" · ")}<br>${texteSeul(f.description)}`;
