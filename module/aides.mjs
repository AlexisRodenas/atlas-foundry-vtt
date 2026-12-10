/**
 * Les aides de gabarits (Handlebars) des fiches verrouillables : la même ligne s'écrit une fois,
 * et devient un champ quand la fiche est en modification, ou du texte quand elle est verrouillée.
 * Elles lisent « edition » dans le contexte de la fiche.
 */
const esc = s => foundry.utils.escapeHTML(String(s ?? ""));
const loc = k => game.i18n.localize(k);
const html = s => new Handlebars.SafeString(s);
const edition = options => !!options.data?.root?.edition;

export function enregistrerAides() {
  /** {{atlasChamp "system.caracs.force" valeur type="number" min=0 max=200 label="Force" prefixe="+" vide="—"}} */
  Handlebars.registerHelper("atlasChamp", (nom, valeur, options) => {
    const h = options.hash;
    if ( !edition(options) ) {
      const texte = ((valeur === "") || (valeur === null) || (valeur === undefined)) ? (h.vide ?? "") : `${h.prefixe ?? ""}${valeur}${h.suffixe ?? ""}`;
      return html(`<span class="valeur${h.classe ? ` ${esc(h.classe)}` : ""}">${esc(texte)}</span>`);
    }
    const attributs = ["min", "max", "step", "placeholder"].filter(k => h[k] !== undefined).map(k => ` ${k}="${esc(h[k])}"`).join("");
    return html(`<input type="${h.type ?? "text"}" name="${esc(nom)}" value="${esc(valeur)}"${attributs}`
      + `${h.classe ? ` class="${esc(h.classe)}"` : ""}${h.label ? ` aria-label="${esc(h.label)}"` : ""}>`);
  });

  /** {{atlasCase "system.talents.perception.coche" coche label="Coché"}} ; avec valeur="parer" pour une liste de cases. */
  Handlebars.registerHelper("atlasCase", (nom, coche, options) => {
    const h = options.hash;
    if ( !edition(options) ) return html(`<i class="case${coche ? " on" : ""}"${h.label ? ` role="img" aria-label="${esc(h.label)}${coche ? "" : " : non"}"` : ""}></i>`);
    return html(`<input type="checkbox" name="${esc(nom)}"${h.valeur !== undefined ? ` value="${esc(h.valeur)}"` : ""}${coche ? " checked" : ""}${h.label ? ` aria-label="${esc(h.label)}"` : ""}>`);
  });

  /** {{atlasListe "system.equipement.sac" config.modelesSac system.equipement.sac}} : les libellés sont des clés de traduction. */
  Handlebars.registerHelper("atlasListe", (nom, choix, valeur, options) => {
    const h = options.hash;
    if ( !edition(options) ) return html(`<span class="valeur">${esc(loc(choix?.[valeur] ?? "") || (h.vide ?? "—"))}</span>`);
    const liste = Object.entries(choix ?? {}).map(([k, l]) => `<option value="${esc(k)}"${String(k) === String(valeur) ? " selected" : ""}>${esc(loc(l))}</option>`).join("");
    return html(`<select name="${esc(nom)}"${h.dtype ? ` data-dtype="${esc(h.dtype)}"` : ""}${h.label ? ` aria-label="${esc(h.label)}"` : ""}>${liste}</select>`);
  });
}
