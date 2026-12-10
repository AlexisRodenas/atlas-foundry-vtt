/**
 * Une annonce dans le chat : une icône, une couleur et des lignes ; la première est la plus importante.
 * @param {string[]} lignes             Du HTML, déjà échappé
 * @param {object} [o]
 * @param {string} [o.icone]            Une icône Font Awesome (« fa-heart »)
 * @param {"ok"|"ko"|"sm"|""} [o.ton]   La couleur de l'icône et du bord
 */
export function contenuAnnonce(lignes, { icone = "", ton = "" } = {}) {
  return foundry.applications.handlebars.renderTemplate("systems/atlas/templates/chat/annonce.hbs", { lignes, icone, ton });
}

/** Poster une annonce au nom d'un acteur. */
export async function annoncer(actor, texte, rolls = [], flags = {}, aspect = {}) {
  const lignes = Array.isArray(texte) ? texte : String(texte).split("<br>");
  return foundry.documents.ChatMessage.create({
    speaker: foundry.documents.ChatMessage.getSpeaker({ actor }), content: await contenuAnnonce(lignes, aspect), rolls, flags: { atlas: flags }
  });
}
