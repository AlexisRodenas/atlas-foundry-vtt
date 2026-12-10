import { ATLAS } from "../config.mjs";

const { SchemaField, NumberField, StringField, BooleanField, ArrayField, HTMLField } = foundry.data.fields;

const entier = (initial, min = 0, max = 999) => new NumberField({ required: true, nullable: false, integer: true, initial, min, max });

/**
 * Un module (R110 à R130) : une maîtrise, une technique, un module de spécialité ou d'origine, un rang de pouvoir.
 * Il dit son palier et ce qu'il demande ; la fenêtre de passage de niveau ne montre que ceux qu'on peut prendre.
 */
export default class ModuleData extends foundry.abstract.TypeDataModel {
  static defineSchema() {
    return {
      // La clé qui le relie au catalogue et aux autres modules (« tireur-pose ») ; vide : tirée du nom
      cle: new StringField({ initial: "" }),
      genre: new StringField({ required: true, initial: "ouvert", choices: Object.keys(ATLAS.genresModule) }),
      palier: entier(1, 1, 3),
      evolutif: new BooleanField(),
      multiple: new BooleanField(),
      demande: new SchemaField({
        modules: new ArrayField(new StringField()),
        carac: new StringField({ initial: "", blank: true, choices: ["", ...Object.keys(ATLAS.caracteristiques)] }),
        min: entier(0, 0, 200)
      }),
      // D'où il vient : la spécialité ou l'origine qui l'a écrit, son rôle (signature, liste, sommet, niveau1, niveau5)
      specialite: new StringField({ initial: "" }),
      origine: new StringField({ initial: "" }),
      role: new StringField({ initial: "" }),
      // Pour un pouvoir : son école, son chemin et son rang (R122)
      ecole: new StringField({ initial: "" }),
      chemin: new StringField({ initial: "" }),
      rang: entier(0, 0, 3),
      // Ce qu'il change aux valeurs calculées de la fiche
      effets: new SchemaField({ pvParNiveau: entier(0, 0, 20), vitesse: entier(0, -50, 100), initiative: entier(0, 0, 100) }),
      // Comment l'agent l'a eu, et à quel niveau
      source: new StringField({ initial: "", blank: true, choices: Object.keys(ATLAS.sourcesModule) }),
      niveau: entier(0, 0, 10),
      description: new HTMLField({ initial: "" })
    };
  }
}
