# A.T.L.A.S.

**Original tabletop RPG system for Foundry VTT · Système de jeu de rôle original pour Foundry VTT**

🇬🇧 [English](#english) · 🇫🇷 [Français](#français)

---

## English

**Authority for Tracking, Locating and Apprehending the Supernatural** (in French: *Autorité de Traitement et de Localisation des Anomalies Surnaturelles*). An original role-playing game system for [Foundry Virtual Tabletop](https://foundryvtt.com/), between dark fantasy, the modern world and horror: a d100 roll that must beat 100, stamina for every action, and sanity as a second health bar.

> **Status: version 0.1.0, in testing.** The rules are finished; step 1 of the code ("playable") is written and still has to be tried in Foundry.

- Target Foundry version: v14
- Design decisions: [docs/conception.md](docs/conception.md)
- Rules: [docs/regles.md](docs/regles.md)
- Currently being tested: [docs/points-a-voir.md](docs/points-a-voir.md)
- Set aside for later: [docs/plus-tard.md](docs/plus-tard.md)

The rules and the game interface are written in French.

### What version 0.1.0 does

- Agent sheet in five tabs, with hit points, sanity, stamina, Dodge and passive Perception computed automatically.
- One-click roll on an attribute, a skill or a domain: difficulty, advantage dice, criticals and catastrophes; a successful skill gets ticked.
- Attack against the targeted creature's Dodge: stamina and bullets spent, damage, a button to apply it (armour included), dodge, parry and soak reactions.
- Combat without rounds: the turn gauge (50 + Speed) decides who acts; stamina comes back at the start of each turn.
- Three bars on an agent's token: HP, sanity, stamina.
- Monster sheet: picking a category (I to V) fills in its starting values.
- Weapons, armour and items.

Classes, feats, techniques, detailed sanity, wounds and missions are still handled by hand (steps 2 and 3).

### Installing for testing

The system is not yet published on the Foundry website. To try it, put this folder (or a link to it) in `Data/systems/atlas` of your Foundry data folder, then create a world with the A.T.L.A.S. system.

The tests of the numeric rules run with Node: `node tests/regles.test.mjs`.

---

## Français

**Autorité de Traitement et de Localisation des Anomalies Surnaturelles** (en anglais : *Authority for Tracking, Locating and Apprehending the Supernatural*). Un système de jeu de rôle original pour [Foundry Virtual Tabletop](https://foundryvtt.com/), entre dark fantasy, monde moderne et horreur : un jet d100 à faire dépasser 100, de l'endurance pour chaque geste, la santé mentale comme deuxième barre de vie.

> **État : version 0.1.0, en test.** Les règles sont finies ; l'étape 1 du code (« jouable ») est écrite et doit encore être essayée dans Foundry.

- Version de Foundry visée : v14
- Décisions : [docs/conception.md](docs/conception.md)
- Règles : [docs/regles.md](docs/regles.md)
- Ce qu'on teste en ce moment : [docs/points-a-voir.md](docs/points-a-voir.md)
- Mis de côté pour plus tard : [docs/plus-tard.md](docs/plus-tard.md)

### Ce que fait la version 0.1.0

- Fiche d'agent en cinq onglets, avec les PV, la santé mentale, l'endurance, l'Esquive et la Perception passive calculés.
- Jet d'un clic sur une caractéristique, un talent ou un domaine : difficulté, dés d'avantage, critiques et catastrophes ; un talent réussi se coche.
- Attaque contre l'Esquive de la cible visée : endurance et balles payées, dégâts, bouton pour les appliquer (armure comprise), réactions éviter, parer et encaisser.
- Combat sans rounds : la jauge de tour (50 + Vitesse) décide qui joue ; l'endurance revient au début de chaque tour.
- Trois barres sur le jeton d'un agent : PV, santé mentale, endurance.
- Fiche de monstre : choisir une catégorie (I à V) remplit ses valeurs de départ.
- Armes, armures et objets.

Les classes, les dons, les techniques, la santé mentale détaillée, les blessures et les missions se gèrent encore à la main (étapes 2 et 3).

### Installer pour tester

Le système n'est pas encore publié sur le site de Foundry. Pour l'essayer, placez ce dossier (ou un lien vers lui) dans `Data/systems/atlas` de votre dossier de données Foundry, puis créez un monde avec le système A.T.L.A.S.

Les tests des règles chiffrées se lancent avec Node : `node tests/regles.test.mjs`.

## License · Licence

- Code (everything except the `docs` folder · tout sauf le dossier `docs`): MIT, see [LICENSE](LICENSE).
- Rules text (`docs` folder · texte des règles): CC BY-NC-SA 4.0, see [LICENSE-REGLES.md](LICENSE-REGLES.md).
