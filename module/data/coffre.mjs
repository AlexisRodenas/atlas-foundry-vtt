const { NumberField, StringField } = foundry.data.fields;
const entier = (initial, min, max) => new NumberField({ required: true, nullable: false, integer: true, initial, min, max });

/** Un coffre, une caisse trouvée sur place, une planque : une grille hors de la fiche de l'agent. */
export default class CoffreData extends foundry.abstract.TypeDataModel {
  static defineSchema() {
    return {
      cols: entier(8, 1, 20),
      rows: entier(4, 1, 20),
      description: new StringField({ initial: "" })
    };
  }

  prepareDerivedData() {
    this.plateaux = { coffre: { cols: this.cols, rows: this.rows } };
  }
}
