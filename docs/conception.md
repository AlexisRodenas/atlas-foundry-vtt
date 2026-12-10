# Conception du système

Ce document sépare ce qui est **décidé**, ce qui est **à choisir** et ce qui est **écarté**.

- Points à trancher maintenant : [points-a-voir.md](points-a-voir.md)
- Choix déjà faits, avec les options comparées : [choix-faits.md](choix-faits.md)
- Règles en brouillon : [regles.md](regles.md)
- Toutes les idées triées : [idees.md](idees.md)
- Mis de côté pour plus tard : [plus-tard.md](plus-tard.md)

## Décidé

| Sujet | Décision |
| --- | --- |
| Nom | **A.T.L.A.S.** : Autorité de Traitement et de Localisation des Anomalies Surnaturelles ; en anglais, Authority for Tracking, Locating and Apprehending the Supernatural. Identifiant Foundry : `atlas`, dépôt `atlas-foundry-vtt`. Le nom ne change aucune règle : le MJ garde l'organisation qu'il veut. |
| Ambiance | Dark fantasy / moderne / horreur |
| Univers | Un seul, qui mélange les trois |
| Cadre | Une organisation secrète qui règle le paranormal sans se faire remarquer |
| Personnages | Trois types jouables ensemble : gens ordinaires dépassés, chasseurs qui savent, êtres touchés par le surnaturel |
| Complexité | Moyenne : quelques sous-systèmes profonds, le reste simple |
| Sensation des dés | Suspense, tout peut arriver |
| Style de règles | Du concret (barres, stats, jets). Les mécaniques narratives ont presque toutes été écartées. |
| Règles et univers | Les règles ne dépendent pas d'un univers précis : grades, cellules, réputation et renforts restent des choix du MJ. |
| Jet | 1d100 + caractéristique + talent, il faut dépasser 100 (facile 80, dur 120, très dur 140) |
| Avantage | 1d10 par avantage ou désavantage, trois au maximum |
| Extrêmes | 96 à 99 critique, 100 super critique ; 2 à 5 ratent toujours, mais ne sont une catastrophe que si le total ne dépasse pas le seuil ; 1 super catastrophe pour tout le monde. En combat, un critique double les dés et donne l'effet léger de la zone touchée ; un super critique ignore aussi l'armure et donne l'effet grave. |
| Jets opposés | Chacun lance, le plus haut gagne. À 60 points d'écart ou plus, le plus fort gagne sans jet. |
| Caractéristiques | Sept : Force, Agilité, Constitution, Stamina, Intelligence, Esprit, Présence. 30 pour une personne normale, 70 pour la limite humaine. |
| Talents | Onze : Athlétisme, Discrétion, Adresse, Acrobatie, Investigation, Sciences, Perception, Instinct, Survie, Persuasion, Tromperie. Un bonus de 0 à 50 ajouté au jet, avec une caractéristique par défaut ; sans talent, la caractéristique seule. Au départ : +15, +15, +10, +10, +5, +5. Sciences est une famille de six domaines (Biologie avec la médecine, Chimie, Physique, Mécanique, Électronique, Informatique), chacun avec son bonus, hors des six bonus de départ : au départ +10, +5 et +5 dans trois domaines (plus la spécialité), qui montent ensuite en jouant. Le combat n'est pas un talent. |
| Progression des talents | Une réussite coche le talent. En fin de mission, 1d100 au-dessus du double du bonus : +1d6. |
| Fatigue | De 0 à 5 : chaque cran retire 10 à tous les jets ; à partir de 3 crans, l'endurance revient moins vite (−1 par cran au-delà de 2). À 5, on s'écroule. |
| Origines | L'origine, c'est l'espèce : Vitesse 30, deux bonus pris dans une liste, un module aux niveaux 1 et 5, et sa table du corps. Pas de malus ; une faiblesse seulement si elle en a une, et alors un troisième bonus. L'humain choisit ses deux bonus et ses deux modules. Six origines : humain, changelin, hybride des profondeurs, être artificiel, ruche, psychique. |
| Santé mentale | Une deuxième barre de vie : 5 + Esprit ÷ 2, +1 par niveau. Sous 75 %, phobies et manies ; sous 50 % et 25 %, 10 % puis 25 % de risque par tour de perdre le contrôle ; sous 25 %, 2 dés de désavantage partout. Une fêlure à chaque palier, trois au plus ; sans contrôle, on fait ce que dit sa fêlure (dix fêlures d'exemple). |
| Endurance | 6 + Stamina ÷ 10, et 4 + Stamina ÷ 20 reviennent à chaque tour. Chaque geste en coûte, déplacement et réactions compris. La Stamina donne aussi le poids porté. |
| Vitesse | Stat secondaire donnée par l'origine (humain : 30) et d'autres sources |
| Tour de jeu | Une jauge remplace les rounds : elle se remplit de 50 + Vitesse, on joue à 100, puis elle repart. Au début d'un combat, la jauge part de 1d50 + Agilité ÷ 2 (Vigilant +20) ; un camp surpris part de 0 et ne réagit pas avant son premier tour. |
| Attaque | 1d100 + Force ou Agilité + maîtrise (+10, +15 au niveau 4, +20 au niveau 7) contre l'Esquive. Six familles d'armes, deux maîtrisées au départ grâce à la spécialité. Les dégâts montent avec la qualité de l'arme (standard, militaire, exceptionnelle : un, deux ou trois dés), pas avec le niveau. |
| Modules | Un module au choix à chaque niveau, dans une seule liste : maîtrises, techniques, rangs de pouvoir. Trois paliers (I dès le niveau 1, II dès le 4, III dès le 7). Chaque module dit ce qu'il demande ; certains sont évolutifs et grandissent aux niveaux 4 et 7. Seule Amélioration donne des points de caractéristique (limite 70). Au niveau 10, un agent a 17 modules. Le catalogue est dans [modules.md](modules.md). |
| Défense | Une valeur fixe, l'Esquive : 50 + Agilité + équipement (bouclier +10, protections souples +5, armure lourde −10). Elle marche comme l'AC de D&D et n'est pas un talent. Éviter, parer et encaisser sont des réactions payées en endurance : la spécialité en donne une, le module Réactif en donne une autre. |
| À 0 PV | Inconscient. Chaque tour, jet de Constitution facile (80) : trois réussites, stable ; trois échecs, mort. Chaque chute déjà subie dans la mission ajoute 10 à la difficulté. |
| Blessures et soins | Saignements, fractures, membres perdus et prothèses. On soigne avec la Biologie et du matériel ; repos court et repos long. |
| Forcer un jet raté | Une fois par jet, jamais une attaque : la première fois dans la mission 3 d'endurance (ou dix minutes), ensuite 3, 6, 9 de santé mentale. Le MJ annonce le pire avant. |
| Crise réussie | On récupère un quart de la santé mentale |
| Types de dégâts | Perforant, tranchant, contondant, feu, froid, électrique, acide, toxique, radiation, sonique, nécrose, mental. Pour les résistances et faiblesses ; effets plus tard. |
| Progression | Niveaux 1 à 10, par jalons : le MJ annonce le niveau à la fin des missions importantes, un niveau à la fois. La note de fin donne l'argent. PV : 12 + Constitution ÷ 5, puis 1 + Constitution ÷ 20 par niveau. |
| Spécialités | Le métier dans l'escouade. Au niveau 1 : deux familles d'armes, une réaction, +5 à trois talents et une signature évolutive ; un module de sa liste aux niveaux 3, 6 et 9 ; son sommet au niveau 10. Sa liste est ouverte à tous. Sept spécialités : Intervention, Protection, Éclaireur, Tireur d'élite, Médecin de combat, Renseignement, Liaison. |
| Inventaire | Des poches en cases, un sac en grille (objets de formes différentes) agrandi par le matériel, et un poids maximal. On combine, on empile, les accessoires agrandissent l'arme. |
| Argent et équipement | Des prix chiffrés, unité au choix du MJ. Un budget d'armurerie par mission ; l'argent personnel vient de la note de fin. Demander plus que le budget : Persuasion. Accessoires d'arme, munitions spéciales, gadgets, objets anormaux, véhicules, fabrication entre les missions. |
| Pouvoirs | Des modules ouverts à tous. Huit écoles (Bloodmancie, Pyromancie, Cryomancie, Télékinésie, Télépathie, Téléportation, Médiumnité, pouvoir unique), chacune avec deux chemins de trois rangs. Un prix (PV, santé mentale ou endurance), un bruit, un défaut, et un dérapage sur une catastrophe. Les dés d'attaque montent comme ceux d'une arme. Avec un rang, l'agent fait aussi ce que sa matière permet, en quatre tailles payées 1, 3, 6 ou 10 ; son meilleur rang fixe la plus grosse taille. L'arme de sang grandit avec le sang versé. Les objets anormaux donnent aussi des pouvoirs. |
| Missions | Le MJ propose deux ou trois missions, le groupe en choisit une. Chaque mission annonce sa discrétion (aucune, faible, forte, absolue) : une jauge de 10 que le bruit, les témoins et les corps font baisser. Un soutien au choix : pilote, hacker ou médecin. Entre deux missions, une activité par agent ; la thérapie se fait à la base, le bar et la chapelle coûtent 1 cran de fatigue. |
| Monstres | Cinq catégories de danger (I à V), avec des valeurs de départ que chaque fiche change. Une fiche, c'est sa catégorie plus des briques à activer. Résistance, immunité ou faiblesse par type de dégâts ; résistance légendaire. Ils paient en endurance comme les agents. Les ennemis humains utilisent la même fiche, sans briques. |
| Magie par cercles | Pas au cœur du système. Ajout possible plus tard. |
| Plateforme | Foundry VTT v14, dépôt public |
| Licence | Texte des règles (dossier `docs`) : CC BY-NC-SA 4.0. Code : MIT. Voir [LICENSE](../LICENSE) et [LICENSE-REGLES.md](../LICENSE-REGLES.md). |
| Langue | Le français d'abord. Tous les textes du système sont dans un fichier de langue, pour pouvoir ajouter l'anglais plus tard sans toucher au code. |
| Promesse | En tête des règles : des agents qui repèrent, comprennent, contiennent et se taisent ; des joueurs qui gèrent ce qui s'épuise et décident quand fuir. Chaque règle se juge contre ce texte. |
| Sécurité | Avant de jouer : séance zéro, lignes et voiles, carte X. |
| Méthode | On trie de petites idées venues d'autres jeux, on écrit un brouillon, on corrige, puis on code. Tant que la base n'est pas finie, on en fait le moins possible (les modules cachés et les ponts attendent) : ce qui attend va dans [plus-tard.md](plus-tard.md). |

## À choisir

1. Essayer dans Foundry les modules et la fenêtre de passage de niveau, qui sont codés.
2. Tester la première version dans Foundry, avec un kit de test (agents prêts, une mission courte, une fiche de référence), puis corriger.

## Écarté

- Vigueur, adrénaline et contamination en barres ; armure en barre ; PV par membre
- Six caractéristiques façon D&D ; Sensibilité, Savoir, Corpulence, Combat et Souffle en caractéristiques
- Talents Mêlée, Lutte, Tir, Esquive, Conduite, Résistance, Effort, Médecine, Informatique, Technique, Occultisme, Intimidation et Commandement (médecine et informatique passent dans Sciences)
- Paliers de 20 et 40 points dans les jets opposés ; hallucinations qui blessent, maximum de santé mentale qui baisse, désavantage sous 50 % et 75 %
- Petits avantages de talent à +15, +30 et +45 ; Sciences en un seul bonus ; domaines de Sciences comptés parmi les six bonus de départ ; quatre familles d'armes ; dégâts qui montent avec le niveau
- Espèces loup-garou, revenant, goule et demi-démon (comme exemples)
- Blessure du corps seulement sur un super critique ; compte à rebours ou PV négatifs à 0 PV ; chaînes de dons de deux maillons ou sans limite ; faveurs épiques qui demandent un don
- XP chiffrée selon la note de mission ; classe qui s'améliore seulement aux niveaux 5, 10, 15 et 20, ou à chaque niveau ; réactions seulement par des dons
- Les classes et les dons (remplacés par les modules) ; l'ancien métier ; l'origine Éveillé ; l'humain avec un bonus silencieux ; le Passager et l'origine Possédé ; les spécialités Génie et Confinement ; les drones en modules
- Rangs de prix au lieu de prix chiffrés
- Les noms Fêlures, Au-delà et Seuil (le nom sera un sigle) ; Brèche, déjà pris par un autre jeu
- Les sigles S.C.E.L.L.É., D.É.N.I., S.E.U.I.L., F.Ê.L.U.R.E.S., HUSH, GRAVE, WARD, DUSK, ASH, GLAS, NOIR, ARCHE et CENT ; SHROUD, déjà pris par un système amateur
- Textes du système en anglais dès le début, ou en français seulement
- Pour les règles, les licences CC BY et « tous droits réservés » ; pour le code, GPL 3 et aucune licence
- Discrétion en quatre paliers avancés par le MJ, ou comptée seulement dans la note de fin
- Monstres sans endurance, avec un nombre de gestes par tour
- Dés de dégâts qui explosent ; réussite critique à 10 d'écart ; un seul dé gardé parmi plusieurs
- Une action, un mouvement et une réaction par tour
- Médicaments qui soignent l'esprit tout de suite ; traits gagnés après les missions
- Grades et salles à améliorer dans les règles ; coffre commun
- Dégâts sacrés, occultes, explosifs, viraux, magnétiques, d'asphyxie, d'écrasement, doubles ou en pourcentage ; tir de suppression (pour l'instant)

## Ordre de construction

Le code se fait en trois étapes. Le contenu de l'étape 1 est validé ; le reste se gère à la main en attendant.

1. **Jouable** (codée, version 0.1.0, en test) : fiche d'agent calculée, jet et sa petite fenêtre, trois barres sur le jeton, attaque contre l'Esquive, réactions, jauge de tour, endurance qui revient à chaque tour, fiche de monstre simple, armes et armures, modules écrits sans calcul.
2. **Horreur** : paliers de santé mentale, fêlures et crises, table du corps et blessures, jets à 0 PV, inventaire en grille et poids, modules et passage de niveau (codés, à essayer), pouvoirs et objets anormaux.
3. **Campagne** : missions, note de fin et argent, jauge de discrétion, activités entre deux missions et soutien, véhicules, briques de monstres.
