/**
 * La fin de mission (R255), pour le MJ : un bouton en bas de la liste des acteurs, et une fenêtre où l'on coche les agents.
 * Elle n'est pas sur la fiche des agents : c'est le MJ qui dit quand la mission est finie.
 */
import { classeTheme } from "../theme.mjs";
import { ATLAS } from "../config.mjs";

const { DialogV2 } = foundry.applications.api;
const loc = k => game.i18n.localize(k);
const fmt = (k, d) => game.i18n.format(k, d);
const esc = s => foundry.utils.escapeHTML(String(s ?? ""));

/** Les agents qui étaient en mission : ceux des joueurs et ceux de la scène. Les autres sont proposés, décochés. */
function agentsEnMission() {
  const agents = game.actors.filter(a => a.type === "agent");
  const scene = new Set(canvas?.scene?.tokens.map(t => t.actor?.id) ?? []);
  return agents.sort((a, b) => a.name.localeCompare(b.name, game.i18n.lang))
    .map(a => ({ actor: a, coche: a.hasPlayerOwner || scene.has(a.id) }));
}

const nbCoches = a => [...Object.keys(ATLAS.talents).map(k => a.system.talents[k]), ...Object.keys(ATLAS.domaines).map(k => a.system.domaines[k])].filter(x => x.coche).length;

const texteCoches = n => n ? (n === 1 ? loc("ATLAS.FinMission.Coche1") : fmt("ATLAS.FinMission.CocheN", { n })) : loc("ATLAS.FinMission.Coche0");

/** Ouvrir la fenêtre, puis faire la fin de mission de chaque agent coché. */
export async function finDeMission() {
  if ( !game.user.isGM ) return ui.notifications.warn(loc("ATLAS.FinMission.ReserveMJ"));
  const liste = agentsEnMission();
  if ( !liste.length ) return ui.notifications.warn(loc("ATLAS.FinMission.AucunAgent"));
  const choix = await DialogV2.input({
    window: { title: loc("ATLAS.FinMission.Bouton"), icon: "fa-solid fa-flag-checkered" },
    classes: ["atlas", "atlas-fenetre", classeTheme()], position: { width: 460 },
    content: `<div class="atlas-fenetre-jet">${liste.map(({ actor, coche }) => `<label class="champ agent-mission"><span><input type="checkbox" name="${actor.id}"${coche ? " checked" : ""}> ${esc(actor.name)}</span>
        <small>${texteCoches(nbCoches(actor))}</small></label>`).join("")}
      <p class="formule">${loc("ATLAS.FinMission.Effet")}</p></div>`,
    ok: { label: "ATLAS.FinMission.Lancer", icon: "fa-solid fa-flag-checkered" }
  });
  if ( !choix ) return;
  for ( const { actor } of liste ) if ( choix[actor.id] ) await actor.finDeMission();
}

/** Le bouton, en bas de l'onglet Acteurs, pour le MJ seulement. */
export function brancherFinDeMission() {
  Hooks.on("renderActorDirectory", (app, html) => {
    if ( !game.user.isGM ) return;
    const el = html instanceof HTMLElement ? html : html[0];
    if ( !el || el.querySelector(".atlas-fin-mission") ) return;
    const pied = el.querySelector(".directory-footer") ?? el;
    const b = document.createElement("button");
    b.type = "button";
    b.className = "atlas-fin-mission";
    b.innerHTML = `<i class="fa-solid fa-flag-checkered" inert></i> <span>${loc("ATLAS.FinMission.Bouton")}</span>`;
    b.addEventListener("click", () => finDeMission());
    pied.append(b);
  });
}
