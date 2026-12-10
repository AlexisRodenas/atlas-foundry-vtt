# A.T.L.A.S.

**Original tabletop RPG system for Foundry VTT · Système de jeu de rôle original pour Foundry VTT**

🇬🇧 [English](#english) · 🇫🇷 [Français](#français)

---

## English

**Authority for Tracking, Locating and Apprehending the Supernatural** (in French: *Autorité de Traitement et de Localisation des Anomalies Surnaturelles*). An original role-playing game system for [Foundry Virtual Tabletop](https://foundryvtt.com/), between dark fantasy, the modern world and horror: a d100 roll that must beat 100, stamina for every action, and sanity as a second health bar.

> **Status: version 0.3.0, in testing.** Most of steps 1 and 2 of the code are done, following version 14 of the rules. It was tried in Foundry with a GM account only; it still has to be played with a group.

- Target Foundry version: v14
- Design decisions: [docs/conception.md](docs/conception.md)
- Rules: [docs/regles.md](docs/regles.md)
- Modules (origins, specialties, powers): [docs/modules.md](docs/modules.md)
- How the agent sheet works: [docs/fiche.md](docs/fiche.md)
- Currently being tested: [docs/points-a-voir.md](docs/points-a-voir.md)
- Set aside for later: [docs/plus-tard.md](docs/plus-tard.md)

The rules and the game interface are written in French.

### What version 0.3.0 does

- Agent sheet shown as a Minitel screen, in three themes each player picks (colours, agency, black and white), with seven tabs (Agent, Talents, Combat, Body, Bag, Dossier, Modules) and Minitel keys that also work from the keyboard.
- The sheet is locked during play: an edit button, only for the owner, opens the fields. Eight quick-access slots on the Agent tab, pockets on four tabs, and help shown after half a second of hovering.
- A catalogue of 161 modules (origins, specialties, masteries, powers) and a level-up window that only offers what the agent can take. Level 1 sets the origin and specialty and applies the specialty's start (weapon families, reaction, +5 to three skills). Most module effects are still applied by hand; Coriace, Rapide, Faveur de vitesse and Vigilant change the sheet on their own.
- Free use of powers: a table of what each school can do, and a prepared-use item (damage, weight, distance, area, complexity) that works out the size, price, noise, dice and roll.
- Roll window with arrow fields and the chance of success: difficulty, advantage dice, aimed shots, secret rolls. A failed roll can be pushed once.
- Body: a hit location table on criticals and heavy hits, bleeding at the start of each turn, fractures, lost limbs and prostheses, death saves at 0 HP, infections. Bandages and tourniquets come from the pockets or the bag.
- Bag: pockets and a bag as grids where items have shapes, turn, stack and take weapon accessories. Weight slows the turn gauge. A chest actor keeps items outside the sheet.
- Sanity: a flaw at 75, 50 and 25 %, loss of control on triggers, crises, an "it appears" roll from the monster sheet, losses by family and hardening.
- Combat without rounds: a starting gauge roll, then the turn gauge (50 + Speed) decides who acts. Attacks against the target's Dodge, weapon ranges, reloading from the pockets, dodge, parry and soak reactions.
- End of mission for the GM, from the actor list: progression rolls for ticked skills, then a full rest.
- Monster sheet with danger categories, weapons, armour and items.
- A guide window with the rules, the modules and how the sheet works, with a search.
- Six compendiums: rules, modules, free uses, equipment, actors, and a test mission (a lit scene with walls and doors, four ready-made agents, creatures and a journal that says what to try in each room), imported in one click.

Missions come with step 3.

### Installing for testing

The system is not yet published on the Foundry website. To try it, put this folder (or a link to it) in `Data/systems/atlas` of your Foundry data folder, then create a world with the A.T.L.A.S. system.

The game itself needs no package. The tools run with Node (`npm install` first, only for the compendiums):

| Command | What it does |
| --- | --- |
| `npm test` | Runs all the tests |
| `npm run catalogue` | Rebuilds the module catalogue, after a change to `docs/modules.md` |
| `npm run guide` | Rebuilds the guide, after a change to `docs/regles.md`, `docs/modules.md` or `docs/fiche.md` |
| `npm run compendiums` | Rebuilds `packs` and `assets` from the files above and `tools/compendiums`, with Foundry closed |

---

## Français

**Autorité de Traitement et de Localisation des Anomalies Surnaturelles** (en anglais : *Authority for Tracking, Locating and Apprehending the Supernatural*). Un système de jeu de rôle original pour [Foundry Virtual Tabletop](https://foundryvtt.com/), entre dark fantasy, monde moderne et horreur : un jet d100 à faire dépasser 100, de l'endurance pour chaque geste, la santé mentale comme deuxième barre de vie.

> **État : version 0.3.0, en test.** L'essentiel des étapes 1 et 2 du code est fait, d'après la version 14 des règles. Tout a été essayé dans Foundry avec un seul compte MJ ; il reste à jouer avec un groupe.

- Version de Foundry visée : v14
- Décisions : [docs/conception.md](docs/conception.md)
- Règles : [docs/regles.md](docs/regles.md)
- Modules (origines, spécialités, pouvoirs) : [docs/modules.md](docs/modules.md)
- Mode d'emploi de la fiche : [docs/fiche.md](docs/fiche.md)
- Ce qu'on teste en ce moment : [docs/points-a-voir.md](docs/points-a-voir.md)
- Mis de côté pour plus tard : [docs/plus-tard.md](docs/plus-tard.md)

### Ce que fait la version 0.3.0

- Fiche d'agent en écran de Minitel, en trois thèmes au choix de chaque joueur (couleurs, agence, noir et blanc), avec sept onglets (Agent, Talents, Combat, Corps, Sac, Dossier, Modules) et des touches Minitel qui marchent aussi au clavier.
- La fiche est verrouillée en jeu : un bouton MODIFIER, réservé au propriétaire, ouvre les champs. Huit cases d'accès rapide dans l'onglet Agent, les poches dans quatre onglets, et une aide après une demi-seconde de survol.
- Un catalogue de 161 modules (origines, spécialités, maîtrises, pouvoirs) et une fenêtre de passage de niveau qui ne propose que les modules possibles. Le niveau 1 pose l'origine et la spécialité, et applique le départ de la spécialité (familles d'armes, réaction, +5 à trois talents). La plupart des effets des modules s'appliquent encore à la main ; Coriace, Rapide, Faveur de vitesse et Vigilant changent la fiche tout seuls.
- L'usage libre des pouvoirs : un tableau de ce que permet chaque école, et un objet « usage libre » à préparer d'avance (dégâts, poids, distance, zone, complexité) qui calcule la taille, le prix, le bruit, les dés et le jet.
- Fenêtre de jet à flèches, avec les chances de réussite : difficulté, dés d'avantage, tir visé, jet secret. Un jet raté peut être forcé une fois.
- Corps : table de localisation sur les critiques et les gros coups, saignements au début de chaque tour, fractures, membres perdus et prothèses, jets de survie à 0 PV, infections. Bandages et garrots se prennent dans les poches ou le sac.
- Sac : poches et sac en grille, où les objets ont une forme, tournent, s'empilent et reçoivent des accessoires d'arme. Le poids ralentit la jauge de tour. Un coffre garde des objets hors de la fiche.
- Santé mentale : une fêlure à 75, 50 et 25 %, perte de contrôle sur un déclencheur, crises, jet « il apparaît » depuis la fiche de monstre, pertes par famille et endurcissement.
- Combat sans rounds : un jet de jauge de départ, puis la jauge de tour (50 + Vitesse) décide qui joue. Attaques contre l'Esquive de la cible, portées des armes, rechargement depuis les poches, réactions éviter, parer et encaisser.
- Fin de mission pour le MJ, depuis la liste des acteurs : jets de progression des talents cochés, puis repos complet.
- Fiche de monstre avec ses catégories de danger, armes, armures et objets.
- Une fenêtre GUIDE avec les règles, les modules et le mode d'emploi de la fiche, et une recherche.
- Six compendiums : règles, modules, usages libres, équipement, acteurs, et une mission d'essai (une scène éclairée avec ses murs et ses portes, quatre agents prêts à jouer, des créatures et un journal qui dit quoi essayer dans chaque pièce), importée d'un clic.

Les missions viendront avec l'étape 3.

### Installer pour tester

Le système n'est pas encore publié sur le site de Foundry. Pour l'essayer, placez ce dossier (ou un lien vers lui) dans `Data/systems/atlas` de votre dossier de données Foundry, puis créez un monde avec le système A.T.L.A.S.

Le jeu lui-même n'a besoin d'aucun paquet. Les outils se lancent avec Node (`npm install` d'abord, seulement pour les compendiums) :

| Commande | Ce qu'elle fait |
| --- | --- |
| `npm test` | Lance tous les tests |
| `npm run catalogue` | Refait le catalogue des modules, après une modification de `docs/modules.md` |
| `npm run guide` | Refait le guide, après une modification de `docs/regles.md`, `docs/modules.md` ou `docs/fiche.md` |
| `npm run compendiums` | Refait `packs` et `assets` à partir de ces fichiers et de `tools/compendiums`, Foundry fermé |

## License · Licence

- Code and images (everything except the `docs`, `catalogue`, `packs` and `fonts` folders · code et images, tout sauf les dossiers `docs`, `catalogue`, `packs` et `fonts`): MIT, see [LICENSE](LICENSE).
- Rules text (`docs` folder, and `catalogue` and `packs`, generated from it · texte des règles, et le catalogue et les compendiums qui en sont tirés): CC BY-NC-SA 4.0, see [LICENSE-REGLES.md](LICENSE-REGLES.md).
- VT323 font by Peter Hull (`fonts` folder · police VT323 de Peter Hull): SIL Open Font License 1.1, see [fonts/OFL.txt](fonts/OFL.txt).
