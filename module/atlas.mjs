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
import ModuleData from "./data/module.mjs";
import LibreData from "./data/libre.mjs";
import AtlasActor from "./documents/actor.mjs";
import AtlasItem from "./documents/item.mjs";
import { AtlasCombat, AtlasCombatant } from "./documents/combat.mjs";
import AtlasToken from "./canvas/token.mjs";
import { AgentSheet, CoffreSheet, LibreSheet, ModuleSheet, MonstreSheet, ObjetSheet } from "./sheets/fiches.mjs";
import PassageNiveau from "./sheets/niveau.mjs";
import GuideApp from "./sheets/guide.mjs";
import { brancherFinDeMission, finDeMission } from "./sheets/fin-mission.mjs";
import { enregistrerAides } from "./aides.mjs";
import { catalogue } from "./catalogue.mjs";
import { attaquer, forcerJet, jetCrise, jetSimple, jetSurvie, jetVue, lancerUsage, relancer, utiliserModule } from "./jet.mjs";
import { brancherChat } from "./chat.mjs";
import { enregistrerTheme } from "./theme.mjs";

Hooks.once("init", () => {
  console.log("A.T.L.A.S. | Initialisation");
  CONFIG.ATLAS = ATLAS;

  // Documents et données
  CONFIG.Actor.documentClass = AtlasActor;
  CONFIG.Actor.dataModels = { agent: AgentData, monstre: MonstreData, coffre: CoffreData };
  CONFIG.Item.documentClass = AtlasItem;
  CONFIG.Item.dataModels = { arme: ArmeData, armure: ArmureData, objet: ObjetData, module: ModuleData, libre: LibreData };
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
  Items.registerSheet("atlas", ModuleSheet, { types: ["module"], makeDefault: true, label: "ATLAS.Fiche.module" });
  Items.registerSheet("atlas", LibreSheet, { types: ["libre"], makeDefault: true, label: "ATLAS.Fiche.libre" });

  // Le thème de l'écran (réglage de chaque joueur) et les cartes du chat
  enregistrerTheme();
  brancherChat();

  // La fin de mission : un bouton pour le MJ, en bas de la liste des acteurs
  brancherFinDeMission();

  // Les aides et les morceaux de gabarits partagés
  enregistrerAides();
  foundry.applications.handlebars.loadTemplates(["detail-objet", "poches", "fiche-module", "tableau-libre", "entete-objet"]
    .map(f => `systems/atlas/templates/partials/${f}.hbs`));

  // Pour les macros : game.atlas.jetSimple(acteur, {label, score}), game.atlas.attaquer(acteur, arme),
  // game.atlas.jetSurvie(acteur), game.atlas.jetCrise(acteur), game.atlas.jetVue(acteur, {nom, formule}),
  // game.atlas.relancer(acteur) ; acteur.perdreSM(perte, famille, raison), acteur.recharger(arme), acteur.finDeMission()
  // game.atlas.utiliserModule(acteur, module), game.atlas.lancerUsage(acteur, usageLibre)
  // game.atlas.finDeMission() : la fenêtre du MJ ; game.atlas.guide("R42") : le guide, ouvert sur une règle
  // game.atlas.passerNiveau(acteur) ; await game.atlas.catalogue() : les origines, spécialités, écoles et modules
  game.atlas = {
    regles, jetSimple, attaquer, jetSurvie, jetCrise, jetVue, forcerJet, relancer, utiliserModule, lancerUsage, catalogue, finDeMission,
    guide: ou => GuideApp.ouvrir(ou),
    passerNiveau: (acteur, mode = "niveau") => PassageNiveau.ouvrir(acteur, mode)
  };
});
