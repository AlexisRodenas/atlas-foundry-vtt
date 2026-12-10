/**
 * Les cases d'accès rapide, dans l'onglet Agent : ce qu'on lance le plus souvent, à portée de clic.
 * Une case garde une clé : « item:<id> », « talent:<clé> », « domaine:<clé> » ou « carac:<clé> ».
 */
import { ATLAS } from "../config.mjs";
import { classeTheme } from "../theme.mjs";
import { catalogue } from "../catalogue.mjs";
import { analyser, ressourceDe } from "../modules.mjs";
import { usageLibre } from "../regles.mjs";

const { DialogV2 } = foundry.applications.api;
const loc = k => game.i18n.localize(k);
const fmt = (k, d) => game.i18n.format(k, d);
const esc = s => foundry.utils.escapeHTML(String(s ?? ""));

/** Le court : « 3 END », « 2 PV », « 4 SM ». */
export const prixCourt = prix => prix.map(p => `${p.n} ${loc(`ATLAS.Court.${p.ressource}`)}`).join(" + ");

/** Les écoles d'un usage libre, vues par un agent : ce qu'elles coûtent, leur bruit et son rang. */
export function ecolesLibres(item, cat) {
  const actor = item.parent;
  return [item.system.ecole, item.system.ecole2].filter(Boolean).map(k => {
    const e = cat?.ecole.get(k);
    return { cle: k, nom: e?.nom ?? k, ressource: ressourceDe(e?.prix), bruit: e?.bruit ?? 0, rang: actor?.system.ecoles?.[k] ?? 0 };
  });
}

/** Ce qu'une case montre : le nom, une ligne d'info et la sorte (pour la couleur). Null si la case est vide ou l'objet parti. */
export function lireCase(actor, cle, cat) {
  const i = String(cle ?? "").indexOf(":");
  if ( i < 0 ) return null;
  const sorte = cle.slice(0, i), k = cle.slice(i + 1), s = actor.system;
  if ( sorte === "carac" && (k in ATLAS.caracteristiques) ) return { nom: loc(ATLAS.caracteristiques[k]), info: `${s.caracs[k]}`, sorte: "jet" };
  if ( sorte === "talent" && (k in ATLAS.talents) ) return { nom: loc(ATLAS.talents[k].label), info: `${s.talents[k].score}`, sorte: "jet" };
  if ( sorte === "domaine" && (k in ATLAS.domaines) ) return { nom: loc(ATLAS.domaines[k]), info: `${s.domaines[k].score}`, sorte: "jet" };
  if ( sorte !== "item" ) return null;
  const item = actor.items.get(k);
  if ( !item ) return null;
  const d = item.system;
  switch ( item.type ) {
    case "arme": return { nom: item.name, sorte: "arme", info: [d.degats, d.munitions.max ? `${d.munitions.value}/${d.munitions.capacite}` : ""].filter(Boolean).join(" · ") };
    case "armure": return { nom: item.name, sorte: "protection", info: loc(d.equipee ? "ATLAS.Equipee" : "ATLAS.Rangee") };
    case "objet": return { nom: item.name, sorte: d.categorieSac ?? "divers", info: `×${d.quantite}` };
    case "module": {
      const a = analyser({ cle: d.cle, rang: d.rang, evolutif: d.evolutif, description: d.description }, cat?.ecole.get(d.ecole));
      return { nom: item.name, sorte: "module", info: a.cout || loc("ATLAS.Fiche.moduleCourt") };
    }
    case "libre": {
      const u = usageLibre(d.crans, { niveau: s.niveau, ecoles: ecolesLibres(item, cat) });
      return { nom: item.name, sorte: "module", info: [prixCourt(u.prix), u.des].filter(Boolean).join(" · ") };
    }
  }
  return null;
}

/** Les huit cases, prêtes à afficher. */
export function contexteAcces(actor, cat) {
  return Array.from({ length: ATLAS.casesAcces }, (_, i) => {
    const c = lireCase(actor, actor.system.acces[i], cat);
    return { i, n: i + 1, vide: !c, ...c };
  });
}

/** Poser une clé dans une case ; si elle était déjà dans une autre, les deux échangent leur place. */
export async function poserCase(actor, i, cle) {
  const acces = Array.from({ length: ATLAS.casesAcces }, (_, j) => actor.system.acces[j] ?? "");
  const avant = cle ? acces.indexOf(cle) : -1;
  if ( avant >= 0 ) acces[avant] = acces[i];
  acces[i] = cle;
  return actor.update({ "system.acces": acces });
}

/** Choisir ce qu'on met dans une case : armes, objets, modules, usages libres, talents, sciences, caractéristiques. */
export async function choisirCase(actor, i) {
  const items = (types, f = () => true) => actor.items.filter(x => types.includes(x.type) && f(x))
    .sort((a, b) => a.name.localeCompare(b.name, game.i18n.lang)).map(x => [`item:${x.id}`, x.name]);
  const groupes = [
    ["ATLAS.Armes", items(["arme"])],
    ["ATLAS.Objets", items(["objet", "armure"])],
    ["ATLAS.Module.Titre", items(["module"])],
    ["ATLAS.Libre.Usages", items(["libre"])],
    ["ATLAS.Talents", Object.entries(ATLAS.talents).map(([k, t]) => [`talent:${k}`, loc(t.label)])],
    ["ATLAS.Sciences", Object.entries(ATLAS.domaines).map(([k, l]) => [`domaine:${k}`, loc(l)])],
    ["ATLAS.Caracteristiques", Object.entries(ATLAS.caracteristiques).map(([k, l]) => [`carac:${k}`, loc(l)])]
  ].filter(([, l]) => l.length);
  const actuel = actor.system.acces[i] ?? "";
  const options = groupes.map(([g, l]) => `<optgroup label="${esc(loc(g))}">${l.map(([v, n]) => `<option value="${v}"${v === actuel ? " selected" : ""}>${esc(n)}</option>`).join("")}</optgroup>`).join("");
  const choix = await DialogV2.input({
    window: { title: fmt("ATLAS.Acces.Titre", { n: i + 1 }), icon: "fa-solid fa-bookmark" },
    classes: ["atlas", "atlas-fenetre", classeTheme()], position: { width: 420 },
    content: `<div class="atlas-fenetre-jet"><label class="champ"><span>${loc("ATLAS.Acces.Contenu")}</span><select name="cle"><option value="">—</option>${options}</select></label></div>`,
    ok: { label: "ATLAS.NiveauPassage.Valider", icon: "fa-solid fa-check" }
  });
  if ( choix ) return poserCase(actor, i, choix.cle ?? "");
}
