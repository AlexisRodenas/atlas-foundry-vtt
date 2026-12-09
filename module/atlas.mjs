/**
 * A.T.L.A.S. — Autorité de Traitement et de Localisation des Anomalies Surnaturelles.
 * Point d'entrée du système pour Foundry VTT v14. Étape 1 : jouable.
 */
import { ATLAS } from "./config.mjs";
import * as regles from "./regles.mjs";
import AgentData from "./data/agent.mjs";
import MonstreData from "./data/monstre.mjs";
import CoffreData from "./data/coffre.mjs";
import { ArmeData, ArmureData, ObjetData } from "./data/objets.mjs";
import AtlasActor from "./documents/actor.mjs";
import AtlasItem from "./documents/item.mjs";
import { AtlasCombat, AtlasCombatant } from "./documents/combat.mjs";
import AtlasToken from "./canvas/token.mjs";
import { AgentSheet, CoffreSheet, MonstreSheet, ObjetSheet } from "./sheets/fiches.mjs";
import { attaquer, forcerJet, jetCrise, jetSimple, jetSurvie, jetVue, relancer } from "./jet.mjs";
import { brancherChat } from "./chat.mjs";
import { enregistrerTheme } from "./theme.mjs";

Hooks.once("init", () => {
  console.log("A.T.L.A.S. | Initialisation");
  CONFIG.ATLAS = ATLAS;

  // Documents et données
  CONFIG.Actor.documentClass = AtlasActor;
  CONFIG.Actor.dataModels = { agent: AgentData, monstre: MonstreData, coffre: CoffreData };
  CONFIG.Item.documentClass = AtlasItem;
  CONFIG.Item.dataModels = { arme: ArmeData, armure: ArmureData, objet: ObjetData };
  CONFIG.Combat.documentClass = AtlasCombat;
  CONFIG.Combatant.documentClass = AtlasCombatant;
  CONFIG.Token.objectClass = AtlasToken;

  // Les barres qu'on peut mettre sur un jeton
  CONFIG.Actor.trackableAttributes = {
    agent: { bar: ["pv", "sm", "endurance"], value: ["fatigue", "chutes", "niveau"] },
    monstre: { bar: ["pv", "endurance"], value: ["armure"] },
    coffre: { bar: [], value: [] }
  };

  // Les fiches
  const { Actors, Items } = foundry.documents.collections;
  Actors.registerSheet("atlas", AgentSheet, { types: ["agent"], makeDefault: true, label: "ATLAS.Fiche.agent" });
  Actors.registerSheet("atlas", MonstreSheet, { types: ["monstre"], makeDefault: true, label: "ATLAS.Fiche.monstre" });
  Actors.registerSheet("atlas", CoffreSheet, { types: ["coffre"], makeDefault: true, label: "ATLAS.Fiche.coffre" });
  Items.registerSheet("atlas", ObjetSheet, { types: ["arme", "armure", "objet"], makeDefault: true, label: "ATLAS.Fiche.objet" });

  // Le thème de l'écran (réglage de chaque joueur) et les cartes du chat
  enregistrerTheme();
  brancherChat();

  // Les morceaux de gabarits partagés
  foundry.applications.handlebars.loadTemplates(["systems/atlas/templates/partials/detail-objet.hbs"]);

  // Pour les macros : game.atlas.jetSimple(acteur, {label, score}), game.atlas.attaquer(acteur, arme),
  // game.atlas.jetSurvie(acteur), game.atlas.jetCrise(acteur), game.atlas.jetVue(acteur, {nom, formule}),
  // game.atlas.relancer(acteur) ; acteur.perdreSM(perte, famille, raison), acteur.recharger(arme), acteur.finDeMission()
  game.atlas = { regles, jetSimple, attaquer, jetSurvie, jetCrise, jetVue, forcerJet, relancer };
});
