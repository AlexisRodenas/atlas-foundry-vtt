/**
 * Le peu de Markdown qu'utilisent nos documents, changé en HTML : titres, paragraphes, listes, tableaux, citations,
 * gras, italique, code et liens. Les numéros de règle (R42) deviennent des renvois.
 */
import { cleDe } from "../module/modules.mjs";

const echapper = s => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");

/** Le texte d'une ligne. Les liens vers nos fichiers ne mènent nulle part dans Foundry : on garde seulement leur texte. */
export function enLigne(texte) {
  return echapper(texte)
    .replace(/`([^`]+)`/g, "<code>$1</code>")
    .replace(/\[([^\]]+)\]\((https?:[^)]+)\)/g, '<a href="$2">$1</a>')
    .replace(/\[([^\]]+)\]\([^)]*\)/g, "$1")
    .replace(/\*\*([^*]+)\*\*/g, "<b>$1</b>")
    .replace(/\*([^*]+)\*/g, "<i>$1</i>")
    .replace(/\bR(\d{1,3})\b/g, '<a data-regle="R$1">R$1</a>');
}

/** Des lignes de Markdown en HTML. Une règle (« - **R42.** … ») devient un paragraphe avec son ancre. */
export function enHTML(lignes) {
  let html = "", i = 0;
  const cellules = l => l.trim().replace(/^\||\|$/g, "").split("|").map(c => enLigne(c.trim()));
  while ( i < lignes.length ) {
    const l = lignes[i];
    if ( !l.trim() ) { i++; continue; }
    const titre = l.match(/^(#{3,6}) (.+)$/);
    if ( titre ) { html += `<h${titre[1].length} data-ancre="${cleDe(titre[2])}">${enLigne(titre[2])}</h${titre[1].length}>`; i++; continue; }
    const regle = l.match(/^- \*\*(R\d+)\.\*\* (.+)$/);
    if ( regle ) { html += `<p class="regle" data-ancre="${regle[1]}"><b>${regle[1]}</b> ${enLigne(regle[2])}</p>`; i++; continue; }
    if ( l.startsWith("|") ) {
      const t = [];
      while ( (i < lignes.length) && lignes[i].startsWith("|") ) t.push(lignes[i++]);
      const [tete, , ...corps] = t;
      html += `<table><thead><tr>${cellules(tete).map(c => `<th>${c}</th>`).join("")}</tr></thead><tbody>${corps.map(r => `<tr>${cellules(r).map(c => `<td>${c}</td>`).join("")}</tr>`).join("")}</tbody></table>`;
      continue;
    }
    if ( l.startsWith(">") ) {
      const q = [];
      while ( (i < lignes.length) && lignes[i].startsWith(">") ) q.push(lignes[i++].replace(/^> ?/, ""));
      html += `<blockquote><p>${enLigne(q.join(" "))}</p></blockquote>`;
      continue;
    }
    const liste = l.match(/^(-|\d+\.) /);
    if ( liste ) {
      const ol = liste[1] !== "-", motif = ol ? /^\d+\. / : /^- /;
      const items = [];
      while ( (i < lignes.length) && motif.test(lignes[i]) && !/^- \*\*R\d+\.\*\*/.test(lignes[i]) ) {
        let li = enLigne(lignes[i++].replace(motif, ""));
        const sous = [];
        while ( (i < lignes.length) && /^ {2,}- /.test(lignes[i]) ) sous.push(lignes[i++].replace(/^ +- /, ""));
        if ( sous.length ) li += `<ul>${sous.map(x => `<li>${enLigne(x)}</li>`).join("")}</ul>`;
        items.push(li);
      }
      html += `<${ol ? "ol" : "ul"}>${items.map(x => `<li>${x}</li>`).join("")}</${ol ? "ol" : "ul"}>`;
      continue;
    }
    const p = [];
    while ( (i < lignes.length) && lignes[i].trim() && !/^(#|-|\||>|\d+\. )/.test(lignes[i]) ) p.push(lignes[i++]);
    if ( !p.length ) p.push(lignes[i++]);
    html += `<p>${enLigne(p.join(" "))}</p>`;
  }
  return html;
}

/**
 * Découper des documents en pages : une page par titre de niveau 2.
 * @param {{cle: string, nom: string, texte: string}[]} docs
 * @returns {{livres: object[], regles: object}} regles : la page où se trouve chaque règle
 */
export function lireGuide(docs) {
  const regles = {};
  const livres = docs.map(d => {
    const sections = [];
    let s = null;
    for ( const ligne of d.texte.replace(/\r/g, "").split("\n") ) {
      const titre = ligne.match(/^## (.+)$/);
      if ( titre ) { s = { cle: `${d.cle}-${cleDe(titre[1])}`, titre: titre[1], lignes: [] }; sections.push(s); }
      else if ( s ) s.lignes.push(ligne);
    }
    return { cle: d.cle, nom: d.nom, sections: sections.map(({ cle, titre, lignes }) => {
      for ( const l of lignes ) { const r = l.match(/^- \*\*(R\d+)\.\*\*/); if ( r ) regles[r[1]] = cle; }
      return { cle, titre, html: enHTML(lignes) };
    }) };
  });
  return { livres, regles };
}
