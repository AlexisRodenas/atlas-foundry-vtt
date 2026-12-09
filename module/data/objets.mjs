import { ATLAS } from "../config.mjs";
import { formeAgrandie } from "../sac.mjs";

const { SchemaField, NumberField, StringField, BooleanField, ArrayField, ObjectField } = foundry.data.fields;

const entier = (initial, min = 0, max = 999) => new NumberField({ required: true, nullable: false, integer: true, initial, min, max });

/**
 * Ce que tout objet a pour le sac (R227) : son poids, sa forme dans la grille, sa place dans les poches,
 * et l'endroit où il est rangé.
 * @param {string} forme   « # » pour une case, lignes séparées par des virgules : « ##,#. » est un L
 * @param {number} poches  Les cases qu'il prend dans les poches (0 : il n'y va pas)
 */
function champsSac(forme, poches, poids = 0.5) {
  return {
    poids: new NumberField({ required: true, nullable: false, min: 0, max: 999, initial: poids }),
    forme: new StringField({ initial: forme }),
    poches: entier(poches, 0, 2),
    rangement: new SchemaField({
      lieu: new StringField({ initial: "", blank: true, choices: ["", "poches", "sac", "coffre"] }),
      x: entier(0, 0, 30),
      y: entier(0, 0, 30),
      rot: entier(0, 0, 3)
    })
  };
}

/** Une arme : son dé, sa famille, son bruit, ses balles et ses accessoires. */
export class ArmeData extends foundry.abstract.TypeDataModel {
  static defineSchema() {
    return {
      famille: new StringField({ required: true, initial: "lames", choices: Object.keys(ATLAS.familles) }),
      portee: new StringField({ required: true, initial: "melee", choices: Object.keys(ATLAS.portees) }),
      degats: new StringField({ initial: "1d6" }),
      typeDegats: new StringField({ initial: "tranchant", choices: Object.keys(ATLAS.typesDegats) }),
      bruit: entier(0, 0, 5),
      munitions: new SchemaField({ value: entier(0), max: entier(0) }),
      // La portée en cases (R252, 0 : pas de limite), le calibre des munitions et le coût pour recharger (R38, R62, R66)
      distance: entier(0, 0, 999),
      calibre: new StringField({ initial: "" }),
      coutRecharge: entier(2, 0, 10),
      // Les accessoires posés sur l'arme : les données complètes de l'objet, pour le rendre en démontant.
      accessoires: new ArrayField(new ObjectField()),
      description: new StringField({ initial: "" }),
      ...champsSac("##", 1, 1)
    };
  }

  prepareDerivedData() {
    const effets = this.accessoires.map(a => ATLAS.accessoires[a?.system?.accessoire] ?? {});
    this.bruitEffectif = Math.max(0, Math.min(5, this.bruit + effets.reduce((t, e) => t + (e.bruit ?? 0), 0)));
    this.munitions.capacite = this.munitions.max * effets.reduce((m, e) => m * (e.balles ?? 1), 1);
    this.formeSac = formeAgrandie(this.forme, this.accessoires.length);
    this.categorieSac = "arme";
    this.poidsTotal = this.poids + this.accessoires.reduce((t, a) => t + (Number(a?.system?.poids) || 0), 0);
  }
}

/** Une armure ou un bouclier : ce qu'il retire à chaque coup, et ce qu'il change à l'Esquive. */
export class ArmureData extends foundry.abstract.TypeDataModel {
  static defineSchema() {
    return {
      valeur: new SchemaField({ value: entier(2), max: entier(2) }),
      esquive: entier(0, -50, 50),
      equipee: new BooleanField({ initial: true }),
      description: new StringField({ initial: "" }),
      ...champsSac("##,##", 0, 3)
    };
  }

  prepareDerivedData() {
    this.formeSac = this.forme;
    this.categorieSac = "protection";
    this.poidsTotal = this.poids;
  }
}

/** Tout le reste : trousse, lampe, chargeur, objet de mission, objet anormal… */
export class ObjetData extends foundry.abstract.TypeDataModel {
  static defineSchema() {
    return {
      quantite: entier(1),
      pile: entier(1, 1, 99),
      categorie: new StringField({ initial: "divers", choices: Object.keys(ATLAS.categoriesObjet) }),
      usage: new StringField({ initial: "", blank: true, choices: Object.keys(ATLAS.usages) }),
      accessoire: new StringField({ initial: "", blank: true, choices: Object.keys(ATLAS.accessoires) }),
      calibre: new StringField({ initial: "" }),
      description: new StringField({ initial: "" }),
      ...champsSac("#", 1, 0.2)
    };
  }

  prepareDerivedData() {
    this.formeSac = this.forme;
    this.categorieSac = this.categorie;
    this.poidsTotal = this.poids * Math.max(0, this.quantite);
  }
}
