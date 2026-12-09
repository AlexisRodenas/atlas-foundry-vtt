import { ATLAS } from "../config.mjs";
import { ZONES, surcharge, valeursAgent } from "../regles.mjs";
import { MODELES_SAC, NIVEAUX_POCHES } from "../sac.mjs";

const { SchemaField, NumberField, StringField, BooleanField, SetField, ArrayField } = foundry.data.fields;

const entier = (initial, min = 0, max = 200) => new NumberField({ required: true, nullable: false, integer: true, initial, min, max });
const jauge = initial => new SchemaField({ value: entier(initial, 0, 999) });
const ligne = () => new SchemaField({ bonus: entier(0, 0, 100), coche: new BooleanField() });

/** L'état d'une zone du corps (R92, R101 à R103). */
const zone = () => new SchemaField({
  sonne: new BooleanField(),
  fracture: new BooleanField(),
  perdu: new BooleanField(),
  prothese: new StringField({ initial: "", blank: true, choices: Object.keys(ATLAS.protheses) }),
  abime: new BooleanField(),
  saigne: entier(0, 0, 2)
});

/** Les données d'un agent. Les maximums et les scores sont calculés, jamais saisis. */
export default class AgentData extends foundry.abstract.TypeDataModel {
  static defineSchema() {
    return {
      caracs: new SchemaField(Object.fromEntries(Object.keys(ATLAS.caracteristiques).map(k => [k, entier(30, 0, 200)]))),
      talents: new SchemaField(Object.fromEntries(Object.keys(ATLAS.talents).map(k => [k, ligne()]))),
      domaines: new SchemaField(Object.fromEntries(Object.keys(ATLAS.domaines).map(k => [k, ligne()]))),
      pv: jauge(20),
      sm: jauge(20),
      endurance: jauge(10),
      fatigue: entier(0, 0, 5),
      chutes: entier(0, 0, 9),
      niveau: entier(1, 1, 20),
      vitesse: entier(30, 0, 300),
      matricule: new StringField({ initial: "" }),
      espece: new StringField({ initial: "Humain" }),
      metier: new StringField({ initial: "" }),
      classe: new StringField({ initial: "" }),
      reactions: new SetField(new StringField({ choices: Object.keys(ATLAS.reactions) })),
      familles: new SetField(new StringField({ choices: Object.keys(ATLAS.familles) })),
      bonus: new SchemaField({ pv: entier(0, -100, 500), esquive: entier(0, -100, 100), initiative: entier(0, 0, 100) }),
      dons: new StringField({ initial: "" }),
      techniques: new StringField({ initial: "" }),
      blessures: new StringField({ initial: "" }),
      notes: new StringField({ initial: "" }),

      // Le corps : l'état de chaque zone, les jets de survie à 0 PV, les infections
      corps: new SchemaField(Object.fromEntries(ZONES.map(z => [z, zone()]))),
      survie: new SchemaField({
        actif: new BooleanField(),
        seuil: entier(80, 0, 300),
        reussites: entier(0, 0, 3),
        echecs: entier(0, 0, 3)
      }),
      infections: new ArrayField(new SchemaField({
        nom: new StringField({ initial: "" }),
        zone: new StringField({ initial: "" }),
        heures: entier(24, 0, 9999)
      })),

      // La santé mentale : les fêlures (trois au plus), les pertes par famille pour s'endurcir (R254), les jets forcés (R6)
      felures: new ArrayField(new StringField({ choices: Object.keys(ATLAS.felures) })),
      pertesSM: new SchemaField({ violence: entier(0, 0, 99), impuissance: entier(0, 0, 99) }),
      forcages: entier(0, 0, 99),

      // Le sac et les poches, achetés ou améliorés à l'armurerie
      equipement: new SchemaField({
        sac: new StringField({ initial: "sacADos", choices: Object.keys(ATLAS.modelesSac) }),
        poches: new StringField({ initial: "base", choices: Object.keys(ATLAS.niveauxPoches) })
      })
    };
  }

  prepareDerivedData() {
    const armures = this.parent.items.filter(i => (i.type === "armure") && i.system.equipee);
    const esquiveEquipement = armures.reduce((t, a) => t + a.system.esquive, 0) + this.bonus.esquive;
    const v = valeursAgent(this.caracs, this.niveau, {
      vitesse: this.vitesse, esquiveEquipement, perception: this.talents.perception.bonus, pvBonus: this.bonus.pv
    });
    this.pv.max = v.pvMax;
    this.sm.max = v.smMax;
    this.endurance.max = v.enduranceMax;
    this.endurance.recuperation = v.recuperation;
    for ( const k of ["pv", "sm", "endurance"] ) this[k].value = Math.min(this[k].value, this[k].max);
    this.esquive = v.esquive;
    this.perceptionPassive = v.perceptionPassive;
    this.maitrise = v.maitrise;
    this.deplacement = { cases: v.cases, metres: v.metres };
    this.armure = armures.reduce((t, a) => t + a.system.valeur.value, 0);

    // Le poids porté (R227) : trop lourd, la jauge de tour se remplit moins vite.
    const poids = this.parent.items.reduce((t, i) => t + (i.system.poidsTotal ?? 0), 0);
    this.poids = { total: Math.round(poids * 100) / 100, max: v.poidsMax, ...surcharge(poids, v.poidsMax) };
    this.vitesseJauge = Math.max(0, this.vitesse - this.poids.malus);
    this.plateaux = {
      poches: NIVEAUX_POCHES[this.equipement.poches] ?? NIVEAUX_POCHES.base,
      sac: MODELES_SAC[this.equipement.sac] ?? MODELES_SAC.sacADos
    };
    this.survie.mort = this.survie.echecs >= 3;
    this.survie.stable = !this.survie.mort && (this.survie.reussites >= 3);

    // Les scores : caractéristique + bonus, c'est la chance en % sur un jet normal.
    for ( const [k, t] of Object.entries(ATLAS.talents) ) this.talents[k].score = this.caracs[t.carac] + this.talents[k].bonus;
    for ( const k of Object.keys(ATLAS.domaines) ) this.domaines[k].score = this.caracs.intelligence + this.domaines[k].bonus;
  }
}
