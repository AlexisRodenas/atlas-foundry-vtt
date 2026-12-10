/**
 * Le verrou des fiches : en jeu, une fiche d'agent se lit et se joue, mais ses valeurs ne changent pas par erreur.
 * Le bouton MODIFIER l'ouvre, pour son propriétaire et sur son poste seulement ; fermer la fiche la reverrouille.
 * Les fiches des objets de l'agent suivent le même verrou.
 */
const { DialogV2 } = foundry.applications.api;
import { classeTheme } from "../theme.mjs";

const loc = k => game.i18n.localize(k);
const esc = s => foundry.utils.escapeHTML(String(s ?? ""));

/** Les agents dont la fiche est ouverte à la modification, sur ce poste. */
const ouverts = new Set();

/** Peut-on changer les valeurs de ce document ? Un objet suit son agent ; tout ce qui n'est pas à un agent reste modifiable. */
export function enEdition(doc) {
  if ( !doc?.isOwner ) return false;
  const actor = (doc instanceof foundry.documents.Actor) ? doc : doc.parent;
  if ( actor?.type !== "agent" ) return true;
  return ouverts.has(actor.uuid);
}

/** Ouvrir ou refermer le verrou, puis redessiner la fiche de l'agent et celles de ses objets. */
export function poserVerrou(actor, ouvert) {
  if ( ouvert && !actor.isOwner ) return;
  if ( ouvert ) ouverts.add(actor.uuid);
  else ouverts.delete(actor.uuid);
  for ( const app of foundry.applications.instances.values() ) {
    const doc = app.document;
    if ( app.rendered && doc && ((doc === actor) || (doc.parent === actor)) ) app.render();
  }
}

/** Lire une saisie de jauge : « 12 » pose la valeur, « +5 » et « -3 » ajoutent ou retirent. Null si ce n'est pas un nombre. */
export function lireAjustement(saisie, actuel) {
  const t = String(saisie ?? "").trim().replace(/[−–]/g, "-").replace(/\s+/g, "");
  if ( !/^[+-]?\d+$/.test(t) ) return null;
  return /^[+-]/.test(t) ? actuel + Number(t) : Number(t);
}

/**
 * Changer une jauge exprès, même fiche verrouillée : une petite fenêtre, où l'on écrit « 12 », « +5 » ou « -3 ».
 * @param {string} nom
 * @param {number} actuel
 * @param {number|null} max
 * @returns {Promise<number|null>} La nouvelle valeur, entre 0 et le maximum, ou null si on annule
 */
export async function demanderAjustement(nom, actuel, max = null) {
  const choix = await DialogV2.input({
    window: { title: nom, icon: "fa-solid fa-pen" }, classes: ["atlas", "atlas-fenetre", classeTheme()], position: { width: 340 },
    content: `<div class="atlas-fenetre-jet"><div class="champ"><span>${loc("ATLAS.Edition.Actuel")}</span><span><b>${actuel}</b>${max === null ? "" : ` / ${max}`}</span></div>
      <label class="champ"><span>${loc("ATLAS.Edition.Nouveau")}</span><input type="text" name="valeur" value="" placeholder="${esc(loc("ATLAS.Edition.Exemple"))}" autocomplete="off" autofocus></label></div>`,
    ok: { label: "ATLAS.NiveauPassage.Valider", icon: "fa-solid fa-check" }
  });
  if ( !choix ) return null;
  const v = lireAjustement(choix.valeur, actuel);
  if ( v === null ) return null;
  return Math.max(0, (max === null) ? v : Math.min(max, v));
}
