/** Le dessin des grilles (poches, sac, coffre) : chaque objet avec sa forme, son nom et sa quantité. */
import { ATLAS } from "../config.mjs";
import { casesObjet, dimensions } from "../sac.mjs";
import { versSac } from "../documents/item.mjs";

const esc = s => foundry.utils.escapeHTML(String(s ?? ""));
const pct = (v, t) => `${((100 * v) / t).toFixed(3)}%`;
const loc = k => game.i18n.localize(k);
const fmt = (k, d) => game.i18n.format(k, d);

/** Les cases d'un objet (avec un bord seulement autour de la forme), son nom sur sa plus longue rangée, sa quantité. */
function interieur(cases, nom, quantite) {
  const [w, h] = dimensions(cases);
  const set = new Set(cases.map(([x, y]) => `${x},${y}`)), a = (x, y) => set.has(`${x},${y}`);
  let html = cases.map(([x, y]) => {
    const bords = `${a(x, y - 1) ? "" : " bt"}${a(x + 1, y) ? "" : " br"}${a(x, y + 1) ? "" : " bb"}${a(x - 1, y) ? "" : " bl"}`;
    return `<i class="c${bords}" data-cx="${x}" data-cy="${y}" style="left:${pct(x, w)};top:${pct(y, h)};width:${pct(1, w)};height:${pct(1, h)}"></i>`;
  }).join("");
  let best = { len: 0, x: 0, y: 0, v: false };
  for ( let y = 0; y < h; y++ ) for ( let x = 0; x < w; x++ ) {
    if ( a(x, y) && !a(x - 1, y) ) { let n = 0; while ( a(x + n, y) ) n++; if ( n > best.len ) best = { x, y, len: n, v: false }; }
  }
  for ( let x = 0; x < w; x++ ) for ( let y = 0; y < h; y++ ) {
    if ( a(x, y) && !a(x, y - 1) ) { let n = 0; while ( a(x, y + n) ) n++; if ( n > best.len ) best = { x, y, len: n, v: true }; }
  }
  html += `<span class="lab${best.v ? " v" : ""}" style="left:${pct(best.x, w)};top:${pct(best.y, h)};width:${pct(best.v ? 1 : best.len, w)};height:${pct(best.v ? best.len : 1, h)}">${esc(nom)}</span>`;
  if ( quantite > 1 ) {
    const [qx, qy] = cases.reduce((m, c) => ((c[1] > m[1]) || ((c[1] === m[1]) && (c[0] > m[0])) ? c : m));
    html += `<span class="q" style="right:${pct(w - 1 - qx, w)};bottom:${pct(h - 1 - qy, h)}">×${quantite}</span>`;
  }
  return html;
}

/**
 * Un plateau : ses dimensions et les objets qu'il contient, en HTML.
 * @param {Actor} acteur
 * @param {string} lieu    poches, sac ou coffre
 * @param {string} [choisi] L'objet choisi, entouré
 */
export function plateau(acteur, lieu, choisi = null) {
  const p = acteur.system.plateaux?.[lieu];
  if ( !p ) return null;
  const html = acteur.items.filter(i => i.system.rangement?.lieu === lieu).map(i => {
    const o = versSac(i), cases = casesObjet(o);
    if ( !cases.length ) return "";
    const [w, h] = dimensions(cases);
    const q = (i.type === "objet") ? i.system.quantite : 0;
    return `<div class="obj cat-${i.system.categorieSac ?? "divers"}${i.id === choisi ? " sel" : ""}" data-item-id="${i.id}" tabindex="0" role="button"`
      + ` aria-label="${esc(i.name)}${q > 1 ? `, ${q}` : ""}"`
      + ` data-tooltip-html="${esc(bulleObjet(i))}"`
      + ` style="left:${pct(o.x, p.cols)};top:${pct(o.y, p.rows)};width:${pct(w, p.cols)};height:${pct(h, p.rows)}">${interieur(cases, i.name, q)}</div>`;
  }).join("");
  return { lieu, cols: p.cols, rows: p.rows, html, acteur: acteur.uuid };
}

/** La bulle d'un objet : son nom, ce qu'il pèse et ce qu'il fait. */
export function bulleObjet(item) {
  const s = item.system;
  const infos = [
    ...(item.type === "arme" ? [`${s.degats} ${loc(ATLAS.typesDegats[s.typeDegats] ?? "")}`, fmt("ATLAS.Info.Bruit", { n: s.bruitEffectif ?? s.bruit })] : []),
    ...((item.type === "arme") && s.distance ? [`${s.distance} ${loc("ATLAS.Cases")}`] : []),
    ...((item.type === "arme") && s.munitions?.max ? [`${s.munitions.value}/${s.munitions.capacite} ${loc("ATLAS.Balles").toLowerCase()}`] : []),
    ...(item.type === "armure" ? [`${loc("ATLAS.Armure")} ${s.valeur.value}/${s.valeur.max}`] : []),
    ...((item.type === "objet") && (s.quantite > 1) ? [`×${s.quantite}`] : []),
    fmt("ATLAS.Sac.Kg", { n: (s.poidsTotal ?? 0).toLocaleString(game.i18n.lang, { maximumFractionDigits: 2 }) })
  ];
  return `<b>${esc(item.name)}</b><br>${esc(infos.join(" · "))}${s.description ? `<br>${esc(s.description)}` : ""}`;
}

/** Ce que fait le bouton principal d'un objet chez un agent : attaquer, recharger, soigner, porter. */
function usageDe(item) {
  if ( item.parent?.type !== "agent" ) return "";
  if ( item.type === "arme" ) return "ATLAS.Attaquer";
  if ( item.type === "armure" ) return item.system.equipee ? "ATLAS.Sac.Action.enlever" : "ATLAS.Sac.Action.porter";
  if ( item.system.usage ) return "ATLAS.Module.Utiliser";
  if ( item.system.categorie === "munition" ) return "ATLAS.Sac.Action.recharger";
  return "";
}

/** La fiche d'un objet choisi dans un plateau : ce qu'il est, où il est, ce qu'on peut en faire. */
export function detailObjet(item) {
  if ( !item ) return null;
  const s = item.system, lieu = s.rangement?.lieu ?? "";
  const cases = casesObjet(versSac(item), "sac", 0).length;
  const accessoires = (s.accessoires ?? []).map(a => a.name);
  return {
    id: item.id, nom: item.name, img: item.img,
    categorie: loc(ATLAS.categoriesObjet[s.categorieSac] ?? `ATLAS.CategorieObjet.${s.categorieSac}`),
    lieu: loc(`ATLAS.Sac.Lieu.${lieu || "aucun"}`),
    quantite: item.type === "objet" ? s.quantite : 0,
    infos: [
      fmt("ATLAS.Sac.Cases", { n: cases }),
      fmt("ATLAS.Sac.Kg", { n: (s.poidsTotal ?? 0).toLocaleString(game.i18n.lang, { maximumFractionDigits: 2 }) }),
      ...(s.pile > 1 ? [fmt("ATLAS.Sac.PileDe", { n: s.pile })] : []),
      ...(s.poches ? [] : [loc("ATLAS.Sac.PasDansPoches")]),
      ...(accessoires.length ? [fmt("ATLAS.Sac.Accessoires", { liste: accessoires.join(", ") })] : [])
    ],
    description: s.description,
    utiliser: usageDe(item),
    peutTourner: (lieu !== "poches") && !!lieu,
    peutSeparer: (item.type === "objet") && (s.quantite > 1),
    peutDemonter: accessoires.length > 0,
    range: !!lieu
  };
}
