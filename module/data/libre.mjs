import { ATLAS } from "../config.mjs";
import { ASPECTS_LIBRES } from "../regles.mjs";

const { SchemaField, NumberField, StringField } = foundry.data.fields;

/**
 * Un usage libre d'un pouvoir (R131 à R136), préparé d'avance pour le relancer en un clic : son école (deux si on les mêle),
 * le cran de chaque aspect (dégâts, poids, distance, zone, complexité) et ce que l'agent fait.
 * La taille, le prix, les dés et le bruit se calculent (usageLibre, dans regles.mjs), jamais saisis.
 */
export default class LibreData extends foundry.abstract.TypeDataModel {
  static defineSchema() {
    const cran = () => new NumberField({ required: true, nullable: false, integer: true, initial: 0, min: 0, max: 4 });
    return {
      ecole: new StringField({ initial: "" }),
      // Une deuxième école qu'on mêle à la première (R135) : on paie les deux prix
      ecole2: new StringField({ initial: "" }),
      crans: new SchemaField(Object.fromEntries(ASPECTS_LIBRES.map(k => [k, cran()]))),
      typeDegats: new StringField({ initial: "contondant", choices: Object.keys(ATLAS.typesDegats) }),
      description: new StringField({ initial: "" })
    };
  }
}
