# eMovie : The Game

Mini-jeux multijoueurs football et culture pop, entre amis. En ligne
chacun son téléphone, ou en local sur un seul appareil.

Accueil : quatre univers (Le stade, Pop Culture, Connaissance générale (22 mini-jeux), La soirée),
entrée unique vers le catalogue de jeux filtré par univers. Le reste
(bibliothèque, défis, cartes, missions, carrière, anciens jeux) vit
dans la navigation « Plus ».

v1.0.7 : profil obligatoire — porte de création avec aperçu vivant (avatar/couleur/bannière), connexion Google, pseudo unique insensible à la casse et immuable après réclamation, un seul pseudo par compte Google, disponibilité vérifiée en direct, historique local préservé, session réclamée jouable hors ligne (SQL supabase/profil-pseudo-unique-v107.sql). v1.0.6 : réglages libres aussi en ligne — dans le salon catalogue, l'hôte tape Manches (1 à 20) et Chrono par réponse (0 = sans chrono, sinon 5 à 120 s) au clavier, saisie bornée, défauts inchangés ; serveur aligné (SQL supabase/reglages-libres-v106.sql : contraintes + emovie_moteur_demarrer). v1.0.5 : réglages locaux libres (demande Dawells) — sur la fiche d'un jeu du catalogue, Manches (1 à 20) et Chrono par réponse (0 = sans chrono, sinon 5 à 120 s) se tapent au clavier au lieu des valeurs pré-installées 3/5/10 et des presets chrono ; saisie bornée à la sortie du champ, valeurs par défaut inchangées. v1.0.4 : performance et démarrage (audit externe Claude, appliqué après vérification) — plantage de salons.js au démarrage corrigé (esc/LIB_VAR manquants : formulaires en ligne, lobby local et présence ne s’exécutaient pas), modules préchargés en parallèle (exécution dans l’ordre), cache d’abord pour les fichiers versionnés et repli copie après 3 s, polling en pause en arrière-plan (présence 15 s conservée). Fluidité A15 non mesurée. v1.0.3 : correctif online (audit externe Claude, appliqué après vérification des diffs) — délai limite réseau 15 s sur les appels serveur (une requête suspendue ne fige plus le polling), Le Joueur Parfait survit à un changement d'hôte en cours de partie, retour en partie par le code pour un joueur déjà membre d'un salon lancé (SQL `supabase/retour-en-partie.sql`, remplace seulement `qiduel_join_room`). v1.0.1 : « Sans Dépasser ! » — cible plafond annoncée, 1 élément réel choisi en secret (2–6 joueurs, passe l’appareil), dépassement = 0, exact = 150 ; variantes Le stade (banques Objectif Goal/Pass/Carton/Matchs/Sélections/Trophées réutilisées), Pop Culture (durées, épisodes, années de tubes), Connaissance générale (sommets, fleuves, événements), La soirée (mix, avant-dernière x2, finale x3) ; catalogue 46 mini-jeux, en ligne bientôt, aucun faux salon. Objectif (trio public), Juste Chiffre (estimation + jetons) et Duel des Chiffres (plus grand) diffèrent et sont gardés. v100 : Objectif en 6 variantes — Goal, Pass, Carton (cartons jaunes LDC), Matchs joués (LDC hors qualifications), Sélections, Trophées ; données vérifiées UEFA/Transfermarkt croisées, Mix inclut les 6. v99 : Antidraft corrigé — thème secret automatique parmi 10 thèmes par univers, 1 exemple donné, aucune suggestion de réponses, ✅ +100 et jackpot croissant, 1 seule chance de deviner le thème par match, raté = perte des points de ses ✅, raté sans ✅ = match perdu (adversaire vainqueur automatique à 2). v95 : « Top 10 Derniers Vainqueurs » (CAN 10 nations jusqu’à 2023, C1 10 clubs jusqu’à 2025, Mondial 8 nations championnes) en local 2–8, 3 cœurs, +100/+50 rapide, −50 et cœur perdu si erreur ; remplace le mode rafale F053, éliminé des expériences ; en ligne bientôt, aucun faux salon. v94 : modes des expériences en liste structurée et apaisante (lignes espacées, numéro, icône, description courte, badges local/en ligne, actions à droite ; grille des expériences inchangée). v93 : Pop Culture restructurée en 15 expériences (100 modes, 95 locaux, 85 en ligne, Sons cultes bientôt faute de droits). v92 : Le Joueur Parfait premium, local 2 joueurs même téléphone + salon en ligne 2 téléphones, Joker unique par joueur à la place du Passer illimité, votes en ligne des deux joueurs. v91 : Le stade restructuré en 15 expériences. v78 fusion : anime + cinéma/séries = Pop Culture. v85/v86/v87 : Connaissance générale disponible, 20 mini-jeux multijoueurs locaux (Duel des Savoirs → Finale des Génies) dans un catalogue de 35 formats ; online de ces formats préparé côté SQL, non appliqué, aucun faux salon. v90 : transformation complète des 20 mini-jeux Connaissance générale (barèmes officiels par jeu, règles But/Points/Victoire au lobby, identité visuelle par jeu, Soirée Connaissance en points de classement 5/3/2/1, stats de fin, Finale des Génies en 4 épreuves). v89 : un seul écran visible, navigation feuilles corrigée, écran Connaissance générale compact sans texte technique. v88 : animations premium (accueil, transitions, questions, boutons, bonne/mauvaise réponse, chrono, score, résultats ; transform/opacity, reduced-motion, anti-double-clic). v87 : « 5 Indices, 1 Cible » (actuels, légendes, animé, film, personnages, lieux, mots ; 100→20 pts) remplace Joueur Mystère, Qui suis-je ?, Mot Mystère et Planète Mystère, éliminés. Les jeux
doublons de même mécanique sont supprimés de l'affichage (une version
mixte gardée, anciens codes A/C aliasés). En local, les questions
films, séries et animés cultes sont mélangées, populaires d'abord,
facile par défaut. En ligne, la banque serveur reste séparée
anime/cinéma : un côté à la fois par salon, dit honnêtement au joueur,
aucun faux mélange online.

Catalogue : 200 fiches (20 moteurs × 5 variantes × 2 univers catalogue).
190 jouables en local (95 football, 95 Pop Culture),
170 aussi en ligne par salon à code (85 + 85).

Données anime : Kitsu API, vérifiées le 2026-12-23, licence
FAIR_USE_REVIEW, usage interne non commercial, revue droits requise
avant monétisation, retrait sur demande. Données cinéma : Wikidata
(CC0), images Wikimedia Commons libres vérifiées une par une avec
attribution dans les fiches. TMDB non utilisé (aucune clé).

Logo officiel fourni par Dawells le 2026-12-23 (provenance interne,
usage fan assumé par Dawells) ; dérivés WebP/PNG optimisés fond
transparent/nuit.
