/**
 * Glisser les objets entre les poches, le sac et un coffre (R227), comme une mallette de jeu vidéo.
 * On prend un objet, on le pose : sur une place libre il s'y range, sur un objet identique il s'empile,
 * un accessoire posé sur une arme s'y monte (R228). R ou clic droit le tourne, même en le portant.
 * Le glisser marche d'une fenêtre à l'autre (fiche d'agent ↔ coffre) : la cible est trouvée sous le pointeur.
 */
import { casesObjet, dimensions, formeAgrandie, objetEn, verifierPlace } from "../sac.mjs";
import { trouverPlace, versSac } from "../documents/item.mjs";

const loc = k => game.i18n.localize(k);
const fmt = (k, d) => game.i18n.format(k, d);

/** Le glisser en cours (un seul à la fois). */
let drag = null;

/** La case d'accès rapide sous le pointeur, si elle est sur la fiche de l'agent qui porte l'objet. */
function accesSous(x, y) {
  const el = document.elementFromPoint(x, y)?.closest("[data-acces]");
  return (el && drag?.sheet.poserAcces && drag.sheet.element?.contains(el)) ? el : null;
}

/** Le plateau sous le pointeur : l'acteur, le lieu et la case visée. */
function cibleSous(x, y) {
  const el = document.elementFromPoint(x, y)?.closest("[data-plateau]");
  if ( !el ) return null;
  const acteur = fromUuidSync(el.dataset.acteur);
  const lieu = el.dataset.plateau;
  if ( !acteur ) return null;
  if ( !lieu ) return { el, acteur, lieu: "" };
  const plateau = acteur.system.plateaux?.[lieu];
  if ( !plateau ) return null;
  const r = el.getBoundingClientRect();
  return {
    el, acteur, lieu, plateau,
    cx: Math.floor((x - r.left) / (r.width / plateau.cols)),
    cy: Math.floor((y - r.top) / (r.height / plateau.rows))
  };
}

/** Un objet peut-il passer d'un acteur à l'autre ? Les objets de mission restent sur l'agent. */
function peutPasser(item, acteur) {
  if ( item.parent === acteur ) return null;
  if ( !item.parent?.isOwner || !acteur.isOwner ) return "ATLAS.Sac.PasProprietaire";
  if ( (acteur.type === "coffre") && (item.system.categorie === "mission") ) return "ATLAS.Sac.Mission";
  return null;
}

/** Ce que donnerait le dépôt ici : ranger, empiler, monter un accessoire, ou rien. */
function verdict(c) {
  const item = drag.item;
  if ( !c ) return null;
  const refus = peutPasser(item, c.acteur);
  if ( refus ) return { type: "non", err: refus };
  if ( !c.lieu ) return { type: "sortir" };
  const autres = c.acteur.items.map(i => versSac(i));
  const dessous = objetEn(autres, c.lieu, c.cx, c.cy);
  if ( dessous && (dessous.id !== item.id) ) {
    const cible = c.acteur.items.get(dessous.id);
    if ( (item.type === "objet") && item.system.accessoire && (cible?.type === "arme") && (c.acteur === item.parent) ) {
      return { type: "accessoire", avec: cible, sous: dessous };
    }
    if ( (item.type === "objet") && (cible?.type === "objet") && (cible.name === item.name) && (cible.system.pile > 1)
      && (cible.system.quantite < cible.system.pile) ) return { type: "pile", avec: cible, sous: dessous };
  }
  const memeRepere = (c.lieu === "poches") === (drag.lieuPrise === "poches");
  const [gx, gy] = memeRepere ? [drag.gx, drag.gy] : [0, 0];
  const rot = c.lieu === "poches" ? drag.rotOrigine : drag.rot;
  const objet = { ...versSac(item), id: item.parent === c.acteur ? item.id : "__nouveau" };
  const x = c.cx - (c.lieu === "poches" ? Math.min(gx, Math.max(0, objet.poches - 1)) : gx);
  const y = c.lieu === "poches" ? c.cy : c.cy - gy;
  const err = verifierPlace(objet, c.lieu, x, y, rot, c.plateau, autres);
  return err ? { type: "non", err: `ATLAS.Sac.${err}`, x, y, rot, objet } : { type: "ok", x, y, rot, objet };
}

/** Les cases en couleur sous l'objet porté : vert, ça tient ; rouge, non ; jaune, ça se combine. */
function fantome(c, v) {
  document.querySelectorAll(".atlas .fantome").forEach(f => f.remove());
  if ( !c?.lieu || !v ) return;
  let cases, x, y;
  if ( v.sous ) { cases = casesObjet(v.sous); x = v.sous.x; y = v.sous.y; }
  else if ( v.objet ) { cases = casesObjet(v.objet, c.lieu, v.rot); x = v.x; y = v.y; }
  else { cases = [[0, 0]]; x = c.cx; y = c.cy; }
  if ( !cases.length ) { cases = [[0, 0]]; x = c.cx; y = c.cy; }
  for ( const [cx, cy] of cases ) {
    const X = x + cx, Y = y + cy;
    if ( (X < 0) || (Y < 0) || (X >= c.plateau.cols) || (Y >= c.plateau.rows) ) continue;
    const f = document.createElement("div");
    f.className = `fantome${v.type === "non" ? " non" : (v.type === "ok" ? "" : " mix")}`;
    Object.assign(f.style, { left: `${100 * X / c.plateau.cols}%`, top: `${100 * Y / c.plateau.rows}%`,
      width: `${100 / c.plateau.cols}%`, height: `${100 / c.plateau.rows}%` });
    c.el.append(f);
  }
}

/** L'objet qui suit le pointeur. */
function dessinerVolant() {
  const objet = versSac(drag.item);
  const lieu = drag.lieuPrise === "poches" ? "poches" : "sac";
  const cases = casesObjet(objet, lieu, drag.rot);
  const [w, h] = dimensions(cases.length ? cases : [[0, 0]]);
  const cw = drag.taille.w, ch = drag.taille.h;
  drag.volant.style.width = `${w * cw}px`;
  drag.volant.style.height = `${h * ch}px`;
  drag.volant.innerHTML = cases.map(([x, y]) => `<i style="left:${x * cw}px;top:${y * ch}px;width:${cw}px;height:${ch}px"></i>`).join("");
  drag.dx = (drag.gx + 0.5) * cw;
  drag.dy = (drag.gy + 0.5) * ch;
}

function bouger(event) {
  if ( !drag ) return;
  if ( !drag.bouge && (Math.hypot(event.clientX - drag.sx, event.clientY - drag.sy) < 5) ) return;
  drag.px = event.clientX;
  drag.py = event.clientY;
  if ( !drag.bouge ) {
    drag.bouge = true;
    drag.volant = document.createElement("div");
    drag.volant.className = `atlas-volant ${drag.classeTheme} cat-${drag.categorie}`;
    document.body.append(drag.volant);
    dessinerVolant();
  }
  drag.volant.style.transform = `translate(${event.clientX - drag.dx}px, ${event.clientY - drag.dy}px)`;
  const c = cibleSous(event.clientX, event.clientY);
  fantome(c, verdict(c));
  const acces = accesSous(event.clientX, event.clientY);
  for ( const el of document.querySelectorAll(".atlas .case-acces.vise") ) if ( el !== acces ) el.classList.remove("vise");
  acces?.classList.add("vise");
}

/** Tourner l'objet porté d'un quart de tour. */
function tournerPorte() {
  if ( !drag?.bouge ) return;
  if ( drag.lieuPrise === "poches" ) { drag.lieuPrise = "sac"; drag.gx = 0; drag.gy = 0; }
  else {
    const h = dimensions(casesObjet(versSac(drag.item), "sac", drag.rot))[1];
    [drag.gx, drag.gy] = [h - 1 - drag.gy, drag.gx];
  }
  drag.rot = (drag.rot + 1) % 4;
  dessinerVolant();
  drag.volant.style.transform = `translate(${drag.px - drag.dx}px, ${drag.py - drag.dy}px)`;
  const c = cibleSous(drag.px, drag.py);
  fantome(c, verdict(c));
}

function clavier(event) {
  if ( !drag?.bouge ) return;
  if ( event.key === "Escape" ) { event.preventDefault(); event.stopPropagation(); finir(null, true); }
  else if ( event.key.toLowerCase() === "r" ) { event.preventDefault(); event.stopPropagation(); tournerPorte(); }
}

function menu(event) {
  if ( !drag?.bouge ) return;
  event.preventDefault();
  tournerPorte();
}

function arreter() {
  document.removeEventListener("pointermove", bouger);
  document.removeEventListener("pointerup", lacher);
  document.removeEventListener("pointercancel", annuler);
  document.removeEventListener("keydown", clavier, true);
  document.removeEventListener("contextmenu", menu, true);
  document.querySelectorAll(".atlas .fantome").forEach(f => f.remove());
  document.querySelectorAll(".atlas .case-acces.vise").forEach(el => el.classList.remove("vise"));
  drag?.volant?.remove();
}

function lacher(event) { finir(event, false); }
function annuler() { finir(null, true); }

async function finir(event, annule) {
  const d = drag;
  arreter();
  if ( !d || annule ) { drag = null; return; }
  if ( !d.bouge ) { drag = null; return d.sheet.choisirObjet?.(d.item.id); }
  // Posé sur une case d'accès rapide : l'objet reste où il est, la case le retient.
  const acces = accesSous(event.clientX, event.clientY);
  if ( acces ) {
    drag = null;
    return d.sheet.poserAcces(Number(acces.dataset.acces), `item:${d.item.id}`);
  }
  const c = cibleSous(event.clientX, event.clientY);
  const v = verdict(c);
  drag = null;
  try {
    await deposer(d, c, v);
  }
  catch(err) {
    console.error(err);
    ui.notifications.error(err.message);
  }
}

/** Faire ce que dit le verdict. */
async function deposer(d, c, v) {
  const item = d.item, dire = d.sheet.direStatut?.bind(d.sheet) ?? (() => {});
  if ( !c || !v ) return dire(loc("ATLAS.Sac.PoserIci"));
  if ( v.type === "non" ) return dire(loc(v.err));
  if ( v.type === "sortir" ) {
    if ( item.parent !== c.acteur ) return dire(loc("ATLAS.Sac.PoserIci"));
    await item.update({ "system.rangement.lieu": "" });
    return dire(fmt("ATLAS.Sac.Sorti", { nom: item.name }));
  }
  if ( v.type === "pile" ) {
    const n = Math.min(item.system.quantite, v.avec.system.pile - v.avec.system.quantite);
    await v.avec.update({ "system.quantite": v.avec.system.quantite + n });
    if ( n >= item.system.quantite ) await item.delete();
    else await item.update({ "system.quantite": item.system.quantite - n });
    return dire(fmt("ATLAS.Sac.Empile", { nom: v.avec.name, n: v.avec.system.quantite }));
  }
  if ( v.type === "accessoire" ) return monterAccessoire(item, v.avec, dire);

  const rangement = { lieu: c.lieu, x: v.x, y: v.y, rot: v.rot };
  if ( item.parent === c.acteur ) {
    await item.update({ "system.rangement": rangement });
    return dire(fmt("ATLAS.Sac.Range", { nom: item.name }));
  }
  // D'un acteur à l'autre : l'objet est recréé chez la cible, puis retiré de la source.
  const donnees = item.toObject();
  delete donnees._id;
  foundry.utils.setProperty(donnees, "system.rangement", rangement);
  await c.acteur.createEmbeddedDocuments("Item", [donnees]);
  await item.delete();
  return dire(fmt(c.acteur.type === "coffre" ? "ATLAS.Sac.DansCoffre" : "ATLAS.Sac.Pris", { nom: item.name, coffre: c.acteur.name }));
}

/** Monter un accessoire sur une arme (R228) : l'arme grandit d'une case ; si elle ne tient plus là, elle se range ailleurs. */
export async function monterAccessoire(accessoire, arme, dire = () => {}) {
  const acteur = arme.parent;
  const nomAccessoire = accessoire.name;
  const donnees = accessoire.toObject();
  delete donnees._id;
  donnees.system.quantite = 1;
  donnees.system.rangement = { lieu: "", x: 0, y: 0, rot: 0 };
  const accessoires = [...arme.system.accessoires, donnees];
  if ( accessoire.system.quantite > 1 ) await accessoire.update({ "system.quantite": accessoire.system.quantite - 1 });
  else await accessoire.delete();

  // L'arme agrandie tient-elle encore à sa place ? Sinon, la première place libre.
  const grand = { ...versSac(arme), forme: formeAgrandie(arme.system.forme, accessoires.length) };
  let rangement = { ...arme.system.rangement };
  const plateau = acteur.system.plateaux?.[rangement.lieu];
  if ( rangement.lieu && plateau ) {
    const autres = acteur.items.map(i => versSac(i));
    if ( verifierPlace(grand, rangement.lieu, rangement.x, rangement.y, rangement.rot, plateau, autres) ) {
      rangement = trouverPlace(acteur, { ...grand, lieu: "" }, "arme");
    }
  }
  await arme.update({ "system.accessoires": accessoires, "system.rangement": rangement });
  dire(fmt("ATLAS.Sac.Monte", { accessoire: nomAccessoire, arme: arme.name }));
}

/**
 * Commencer à glisser : un clic sur une case d'un objet d'un plateau, ou sur une ligne « sur soi ».
 * @param {PointerEvent} event
 * @param {ApplicationV2} sheet  La fiche d'où part l'objet (pour la ligne de statut et le choix)
 */
export function commencerGlisser(event, sheet) {
  if ( (event.button !== 0) || drag ) return;
  const cellule = event.target.closest(".obj .c");
  const ligne = event.target.closest("[data-glisser]");
  if ( !cellule && !ligne ) return;
  const el = (cellule ?? ligne).closest("[data-item-id]");
  const acteur = sheet.document;
  const item = acteur?.items.get(el?.dataset.itemId);
  if ( !item || !acteur.isOwner ) return;
  const lieu = item.system.rangement.lieu;
  const plateauEl = el.closest("[data-plateau]");
  const plateau = acteur.system.plateaux?.[lieu];
  const r = plateauEl?.getBoundingClientRect();
  const taille = (plateau && r) ? { w: r.width / plateau.cols, h: r.height / plateau.rows } : { w: 34, h: 34 };
  drag = {
    item, sheet, lieuPrise: lieu || "sac", rot: item.system.rangement.rot, rotOrigine: item.system.rangement.rot,
    gx: cellule ? Number(cellule.dataset.cx) : 0, gy: cellule ? Number(cellule.dataset.cy) : 0,
    sx: event.clientX, sy: event.clientY, px: event.clientX, py: event.clientY, bouge: false, volant: null, taille,
    categorie: item.system.categorieSac ?? "divers",
    classeTheme: [...(sheet.element?.classList ?? [])].find(c => c.startsWith("atlas-theme-")) ?? ""
  };
  document.addEventListener("pointermove", bouger);
  document.addEventListener("pointerup", lacher);
  document.addEventListener("pointercancel", annuler);
  document.addEventListener("keydown", clavier, true);
  document.addEventListener("contextmenu", menu, true);
}
