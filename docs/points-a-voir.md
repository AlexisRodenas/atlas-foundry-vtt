# Points à voir

> Ce qui reste à trancher ou à essayer avant de continuer. Rien n'est décidé ici.

## 1. Essayer la fiche et les modules avec la mission d'essai

Tout est codé et a été essayé une fois dans Foundry, sans joueurs : il faut maintenant le jouer. Le plus rapide : compendiums → A.T.L.A.S. → « Mission d'essai » → importer. La scène, quatre agents (niveaux 1, 4, 5 et 7) et les adversaires arrivent d'un coup, et le journal dit quoi essayer dans chaque pièce.

**À dire après l'essai**

- La fiche : l'accès rapide de l'onglet Agent, les poches dans les onglets 1, 3, 4 et 5, l'onglet Modules, l'aide au survol (une demi-seconde), les messages du chat. *Trop de texte, pas assez, au mauvais endroit ?*
- Le bouton MODIFIER, avec un joueur connecté : il ne le voit que sur son propre agent.
- L'usage libre : assez rapide à préparer ? *« Anneau de feu » de Noor : 3 cases, 2d10, 6 d'endurance.*
- Les valeurs proposées pour que les compendiums soient complets, jamais votées : l'armure des protections souples (1), du gilet pare-balles (2) et de l'armure lourde (4) ; les douze gadgets, marqués « règle à essayer » ; les rampants.
- Ce que les modules ne disaient pas, et qui a été écrit pour les coder : voir [choix-faits.md](choix-faits.md#ajouté-en-codant-la-fiche-version-14).

**Les niveaux : ce qui doit marcher**

- Un nouvel agent : « Niveau 1 : origine et spécialité ». On choisit changelin et Éclaireur, puis Coriace. *L'agent reçoit Invisible, Visage d'emprunt et Coriace ; il maîtrise les lames et les armes de jet, a la réaction éviter et +5 en Discrétion, Survie et Perception ; ses PV passent de 20 à 22.*
- « Passer au niveau 2 » ne propose que des modules de palier I qu'il n'a pas. *Coriace n'y est plus ; Sentinelle n'y est pas (palier II).*
- Au niveau 3, la fenêtre demande un module de la liste de l'Éclaireur ; au niveau 5, l'origine donne Mue ; au niveau 10, le sommet Fantôme. *17 modules au niveau 10.*
- La maîtrise des armes passe à +15 au niveau 4 et à +20 au niveau 7.
- « Ajouter un module » sert pour un agent déjà avancé ; « Montrer aussi les modules qu'il ne peut pas prendre » dit ce qui manque. *Lutteur [manque : Bagarreur].*
- Un agent de la version 0.2.0 garde son espèce comme origine ; son ancien métier, sa classe, ses dons et ses techniques passent dans ses notes.
- Un module créé dans le monde (Objets → Module) apparaît dans la fenêtre, pour un pouvoir unique ou un module maison.

À revoir en jouant : les faveurs ne font plus dépasser 70 (avis « bof », R114).

## 2. Tester la première version

Le nom est trouvé : A.T.L.A.S. Le code de l'étape 1 est écrit. Il reste à l'essayer dans Foundry, point par point, puis à corriger ce qui ne marche pas.

**Exemples**

- On change l'Agilité de Hugo de 50 à 55 : son Esquive passe de 100 à 105, tout seul.
- On clique sur Biologie et on choisit « Dur » : la carte dans le chat dit « 64 + 70 = 134 : réussi ».
- Hugo tire sur la goule : 3 d'endurance et une balle partent, la carte affiche 112 contre 90, touché, 5 dégâts.
- On clique sur « Tour suivant » : la goule joue, puis le boss deux fois plus souvent que Hugo.

### Ce qui doit marcher

- Le système apparaît dans Foundry, et un monde se crée avec, sans message d'erreur. *Écran d'accueil → Mondes → Créer un monde → Système : A.T.L.A.S.*
- La fiche d'agent calcule seule les PV, la santé mentale, l'endurance, l'Esquive et la Perception passive. *Constitution 40 → PV 20 ; Esprit 30 → santé mentale 20 ; Stamina 40 → endurance 10, +6 par tour.*
- Les sept onglets de la fiche (Agent, Talents, Combat, Corps, Sac, Dossier, Modules) sont clairs et faciles à remplir, dans les trois thèmes de l'écran. *Les talents sont dans l'onglet Talents, avec leur score à côté du bonus.*
- Un clic sur un talent ouvre la petite fenêtre, puis la carte du chat donne le total, réussi ou raté, critique ou catastrophe. *Biologie, « Dur », 1 dé d'avantage : « 64 + 7 + 70 = 141 : réussi ».*
- Un talent réussi se coche tout seul, pour le jet de fin de mission. *Après un jet de Discrétion réussi, la case « Coché » de Discrétion est cochée.*
- Le jeton d'un agent montre trois barres : PV (rouge, en bas), santé mentale (bleue, juste au-dessus), endurance (verte, en haut). *Hugo : 14/20 en rouge, 13/20 en bleu, 7/10 en vert.*
- Choisir une catégorie remplit la fiche du monstre ; on peut ensuite tout changer. *Catégorie II : 35 PV, Esquive 90, +55, 2d6, endurance 10.*
- Viser un jeton puis cliquer sur une arme : l'endurance et la balle sont payées, le jet est comparé à l'Esquive, les dégâts sont lancés. *Pistolet sur la goule : 112 contre 90, touché ; dégâts 1d8 = 6.*
- « Appliquer les dégâts » retire les PV moins l'armure, et une armure traversée perd 1. *6 dégâts, armure 1 : la goule passe de 35 à 30 PV, son armure tombe à 0.*
- Quand un agent est touché, les boutons de ses réactions apparaissent ; parer lance un jet et coûte 3 d'endurance. *La goule touche Hugo : « Parer (3) » ; il fait 125 contre 117, le coup est paré.*
- Le combat suit la jauge : la liste montre qui joue, « Tour suivant » fait avancer, et l'endurance revient au début de son tour. *Ordre avec Hugo (30), la goule (40) et un boss (110) : boss, goule, boss, Hugo…*
- « Tour précédent » remet les jauges comme avant. *Un clic de trop sur « Tour suivant » : on revient en arrière sans casser l'ordre.*
