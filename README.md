# A.T.L.A.S.

**Original tabletop RPG system for Foundry VTT · Système de jeu de rôle original pour Foundry VTT**

🇬🇧 [English](#english) · 🇫🇷 [Français](#français)

---

## English

**Authority for Tracking, Locating and Apprehending the Supernatural** (in French: *Autorité de Traitement et de Localisation des Anomalies Surnaturelles*). An original role-playing game system for [Foundry Virtual Tabletop](https://foundryvtt.com/), between dark fantasy, the modern world and horror: a d100 roll that must beat 100, stamina for every action, and sanity as a second health bar.

> **Status: version 0.2.0, in testing.** Version 11 of the rules is written, and the classes will be reworked. Most of steps 1 and 2 of the code are done and were tried in Foundry.

- Target Foundry version: v14
- Design decisions: [docs/conception.md](docs/conception.md)
- Rules: [docs/regles.md](docs/regles.md)
- Currently being tested: [docs/points-a-voir.md](docs/points-a-voir.md)
- Set aside for later: [docs/plus-tard.md](docs/plus-tard.md)

The rules and the game interface are written in French.

### What version 0.2.0 does

- Agent sheet shown as a Minitel screen, in three themes each player picks (colours, agency, black and white), with six tabs (Agent, Talents, Combat, Body, Bag, Dossier) and Minitel keys that also work from the keyboard.
- Roll window with arrow fields and the chance of success: difficulty, advantage dice, aimed shots, secret rolls. A failed roll can be pushed once.
- Body: a hit location table on criticals and heavy hits, bleeding at the start of each turn, fractures, lost limbs and prostheses, death saves at 0 HP, infections. Bandages and tourniquets come from the pockets or the bag.
- Bag: pockets and a bag as grids where items have shapes, turn, stack and take weapon accessories. Weight slows the turn gauge. A chest actor keeps items outside the sheet.
- Sanity: a flaw at 75, 50 and 25 %, loss of control on triggers, crises, an "it appears" roll from the monster sheet, losses by family and hardening.
- Combat without rounds: a starting gauge roll, then the turn gauge (50 + Speed) decides who acts. Attacks against the target's Dodge, weapon ranges, reloading from the pockets, dodge, parry and soak reactions.
- End of mission in one click: progression rolls for ticked skills, then a full rest.
- Monster sheet with danger categories, weapons, armour and items.

Classes, feats and techniques are still handled by hand: they will be reworked. Missions come with step 3.

### Installing for testing

The system is not yet published on the Foundry website. To try it, put this folder (or a link to it) in `Data/systems/atlas` of your Foundry data folder, then create a world with the A.T.L.A.S. system.

The tests of the numeric rules run with Node: `node tests/regles.test.mjs` and `node tests/sac.test.mjs`.

---

## Français

**Autorité de Traitement et de Localisation des Anomalies Surnaturelles** (en anglais : *Authority for Tracking, Locating and Apprehending the Supernatural*). Un système de jeu de rôle original pour [Foundry Virtual Tabletop](https://foundryvtt.com/), entre dark fantasy, monde moderne et horreur : un jet d100 à faire dépasser 100, de l'endurance pour chaque geste, la santé mentale comme deuxième barre de vie.

> **État : version 0.2.0, en test.** La version 11 des règles est écrite, et les classes seront revues. L'essentiel des étapes 1 et 2 du code est fait et a été essayé dans Foundry.

- Version de Foundry visée : v14
- Décisions : [docs/conception.md](docs/conception.md)
- Règles : [docs/regles.md](docs/regles.md)
- Ce qu'on teste en ce moment : [docs/points-a-voir.md](docs/points-a-voir.md)
- Mis de côté pour plus tard : [docs/plus-tard.md](docs/plus-tard.md)

### Ce que fait la version 0.2.0

- Fiche d'agent en écran de Minitel, en trois thèmes au choix de chaque joueur (couleurs, agence, noir et blanc), avec six onglets (Agent, Talents, Combat, Corps, Sac, Dossier) et des touches Minitel qui marchent aussi au clavier.
- Fenêtre de jet à flèches, avec les chances de réussite : difficulté, dés d'avantage, tir visé, jet secret. Un jet raté peut être forcé une fois.
- Corps : table de localisation sur les critiques et les gros coups, saignements au début de chaque tour, fractures, membres perdus et prothèses, jets de survie à 0 PV, infections. Bandages et garrots se prennent dans les poches ou le sac.
- Sac : poches et sac en grille, où les objets ont une forme, tournent, s'empilent et reçoivent des accessoires d'arme. Le poids ralentit la jauge de tour. Un coffre garde des objets hors de la fiche.
- Santé mentale : une fêlure à 75, 50 et 25 %, perte de contrôle sur un déclencheur, crises, jet « il apparaît » depuis la fiche de monstre, pertes par famille et endurcissement.
- Combat sans rounds : un jet de jauge de départ, puis la jauge de tour (50 + Vitesse) décide qui joue. Attaques contre l'Esquive de la cible, portées des armes, rechargement depuis les poches, réactions éviter, parer et encaisser.
- Fin de mission en un clic : jets de progression des talents cochés, puis repos complet.
- Fiche de monstre avec ses catégories de danger, armes, armures et objets.

Les classes, les dons et les techniques se gèrent encore à la main : ils seront revus. Les missions viendront avec l'étape 3.

### Installer pour tester

Le système n'est pas encore publié sur le site de Foundry. Pour l'essayer, placez ce dossier (ou un lien vers lui) dans `Data/systems/atlas` de votre dossier de données Foundry, puis créez un monde avec le système A.T.L.A.S.

Les tests des règles chiffrées se lancent avec Node : `node tests/regles.test.mjs` et `node tests/sac.test.mjs`.

## License · Licence

- Code (everything except the `docs` and `fonts` folders · tout sauf les dossiers `docs` et `fonts`): MIT, see [LICENSE](LICENSE).
- Rules text (`docs` folder · texte des règles): CC BY-NC-SA 4.0, see [LICENSE-REGLES.md](LICENSE-REGLES.md).
- VT323 font by Peter Hull (`fonts` folder · police VT323 de Peter Hull): SIL Open Font License 1.1, see [fonts/OFL.txt](fonts/OFL.txt).
