'use strict';
/* eMovie — mini-jeux multijoueurs (v90 transformation Connaissance générale).
   Connaissance générale : 20 jeux (Duel des Savoirs → Finale des Génies,
   Bombe à Catégories comprise, aussi visible en Soirée). Football (10)
   dans Le stade, Pop Culture (8). Total catalogue : 42 formats.
   v1.0.1 : « Sans Dépasser ! » (stade, Pop Culture, Connaissance
   générale, soirée x2/x3) — cible plafond, 1 élément réel secret,
   dépassement = 0, exact = bonus. Objectif (trio public), Juste
   Chiffre (estimation + jetons) et Duel des Chiffres (plus grand)
   diffèrent : gardés, aucun doublon réel éliminé.
   v96 : « Antidraft — Thème secret » (stade, Pop Culture,
   Connaissance générale, soirée) ; les Intrus à familles cachées
   restent distincts (grille), aucun doublon de mécanique.
   v95 : « Top 10 Derniers Vainqueurs » (CAN, C1, Mondial) remplace
   le mode rafale « cite un club vainqueur de LDC » (F053), éliminé.
   v87 : « 5 Indices, 1 Cible » (7 variantes) remplace les jeux
   similaires à indices progressifs (Joueur Mystère, Qui suis-je ?,
   Mot Mystère, Planète Mystère) — éliminés du catalogue.
   Local 2+ joueurs, un téléphone (buzzer partagé / passe l'appareil).
   En ligne : pas de faux salon — le serveur autoritaire de ces formats
   n'est pas encore appliqué (SQL préparé : supabase/mini-jeux20.sql),
   l'écran le dit honnêtement. Données faciles et vérifiées, aucun fait
   inventé ; les notes internes sont des « valeurs de jeu ». */
(function (global) {
  var JEUX = [
    { id:'duel-savoirs', nom:'Le Duel des Savoirs', icone:'🧠', univers:'connaissance', min:2, max:4, duree:'4 min', regle:'Quiz au buzzer : bonne réponse = 100 pts + bonus rapidité, erreur = l’autre peut voler.' },
    { id:'frise-temps', nom:'La Frise du Temps', icone:'🗓️', univers:'connaissance', min:2, max:4, duree:'5 min', regle:'Place tes cartes événement au bon endroit sur la frise, sans voir les dates.' },
    { id:'geopointeur', nom:'GéoPointeur', icone:'📍', univers:'connaissance', min:2, max:4, duree:'4 min', regle:'Pose ton épingle sur la carte muette : plus tu es proche, plus tu marques.' },
    { id:'conquete-monde', nom:'Conquête du Monde', icone:'🗺️', univers:'connaissance', min:2, max:4, duree:'6 min', regle:'Bonne réponse = un territoire. Attaque un voisin en duel d’estimation.' },
    { id:'juste-chiffre', nom:'Le Juste Chiffre', icone:'🔢', univers:'connaissance', min:2, max:4, duree:'5 min', regle:'Estime en secret, puis mise tes jetons sur l’estimation la plus proche.' },
    { id:'arbre-vivant', nom:'Arbre du Vivant', icone:'🦉', univers:'connaissance', min:2, max:4, duree:'3 min', regle:'Classe les animaux le plus vite possible. Attention aux pièges !' },
    { id:'vrai-faux-bluff', nom:'Vrai, Faux ou Bluff', icone:'🤥', univers:'connaissance', min:2, max:4, duree:'4 min', regle:'Annonce un fait… ou modifie un détail. L’autre dit Vrai ou Bluff.' },
    { id:'capitale-express', nom:'Capitale Express', icone:'🏙️', univers:'connaissance', min:2, max:4, duree:'3 min', regle:'Un pays apparaît : buzze et choisis sa capitale parmi 4.' },
    { id:'cible-personnages', nom:'5 Indices, 1 Cible — Personnages', icone:'🎯', univers:'connaissance', min:2, max:8, duree:'4 min', regle:'5 indices, 1 personnage célèbre. Trouve dès le 1er indice : 100 pts, puis 80, 60, 40, 20.' },
    { id:'avant-apres', nom:'Avant ou Après ?', icone:'⏳', univers:'connaissance', min:2, max:4, duree:'4 min', regle:'Deux événements : lequel est arrivé en premier ? Bonus si tu estimes l’écart.' },
    { id:'cible-mots', nom:'5 Indices, 1 Cible — Mots', icone:'🎯', univers:'connaissance', min:2, max:8, duree:'4 min', regle:'5 indices, 1 mot caché. Trouve dès le 1er indice : 100 pts, puis 80, 60, 40, 20.' },
    { id:'intrus-savant', nom:'Intrus Savant', icone:'🧩', univers:'connaissance', min:2, max:4, duree:'5 min', regle:'16 éléments, 4 familles cachées : pays, animaux, inventions, planètes…' },
    { id:'bombe-categories', nom:'La Bombe à Catégories', icone:'💣', univers:'connaissance', min:2, max:8, duree:'4 min', regle:'Une catégorie, une bombe au minuteur caché. Réponds et passe-la !' },
    { id:'duel-chiffres', nom:'Duel des Chiffres', icone:'⚖️', univers:'connaissance', min:2, max:4, duree:'3 min', regle:'Qui est le plus grand, le plus lourd, le plus ancien ? Choix secret, révélation.' },
    { id:'cible-lieux', nom:'5 Indices, 1 Cible — Lieux', icone:'🎯', univers:'connaissance', min:2, max:8, duree:'4 min', regle:'5 indices, 1 lieu célèbre. Trouve dès le 1er indice : 100 pts, puis 80, 60, 40, 20.' },
    { id:'laboratoire-express', nom:'Laboratoire Express', icone:'🧪', univers:'connaissance', min:2, max:4, duree:'3 min', regle:'Symboles, planètes, organes, unités : défis scientifiques au buzzer.' },
    { id:'histoire-emojis', nom:'Histoire en Émojis', icone:'🏛️', univers:'connaissance', min:2, max:4, duree:'4 min', regle:'Des émojis racontent un événement ou une invention. Buzze et écris la réponse.' },
    { id:'grand-tri', nom:'Le Grand Tri', icone:'🗂️', univers:'connaissance', min:2, max:4, duree:'3 min', regle:'Trie vite et juste : vivant, naturel, Europe, avant 1900…' },
    { id:'mot-interdit-savant', nom:'Mot Interdit Savant', icone:'🚫', univers:'connaissance', min:2, max:4, duree:'5 min', regle:'Fais deviner un lieu, un animal ou une invention sans les 5 mots interdits.' },
    { id:'finale-genies', nom:'Finale des Génies', icone:'👑', univers:'connaissance', min:2, max:4, duree:'6 min', regle:'Le mélange final : quiz, estimation, bluff, émojis… points doublés à la fin.' },
    { id:'penalty-quiz', nom:'Penalty Quiz', icone:'🥅', univers:'football', min:2, max:2, duree:'5 min', regle:'Zone secrète + question : le plus rapide juste prend l’avantage. 5 tirs chacun.' },
    { id:'cible-actuels', nom:'5 Indices, 1 Cible — Joueurs actuels', icone:'🎯', univers:'football', min:2, max:8, duree:'4 min', regle:'5 indices, 1 joueur en activité. Trouve dès le 1er indice : 100 pts, puis 80, 60, 40, 20.' },
    { id:'cible-legendes', nom:'5 Indices, 1 Cible — Légendes', icone:'🎯', univers:'football', min:2, max:8, duree:'4 min', regle:'5 indices, 1 légende du football. Trouve dès le 1er indice : 100 pts, puis 80, 60, 40, 20.' },
    { id:'chaine-transferts', nom:'La Chaîne des Transferts', icone:'🔗', univers:'football', min:2, max:4, duree:'5 min', regle:'Cite un joueur ayant porté le même maillot que le précédent. 3 vies.' },
    { id:'onze-legende', nom:'Le Onze de Légende', icone:'⭐', univers:'football', min:2, max:2, duree:'6 min', regle:'Draft alterné sous critère, puis match simulé et commenté.' },
    { id:'plus-moins-foot', nom:'Plus ou Moins Foot', icone:'📊', univers:'football', min:2, max:4, duree:'3 min', regle:'Qui a marqué le plus en Coupe du monde ? Survie en simultané.' },
    { id:'coach-tactique', nom:'Coach Tactique', icone:'📋', univers:'football', min:2, max:2, duree:'5 min', regle:'Match textuel : réponds juste pour débloquer ton action secrète.' },
    { id:'top10-can', nom:'Top 10 — Derniers vainqueurs CAN', icone:'🌍', univers:'football', min:2, max:8, duree:'5 min', regle:'À tour de rôle, cite une des 10 dernières nations différentes championnes d’Afrique. 3 cœurs chacun.' },
    { id:'top10-c1', nom:'Top 10 — Derniers vainqueurs C1', icone:'🏆', univers:'football', min:2, max:8, duree:'5 min', regle:'À tour de rôle, cite un des 10 derniers clubs différents vainqueurs de la Ligue des champions. 3 cœurs.' },
    { id:'top10-mondial', nom:'Top 10 — Vainqueurs du Mondial', icone:'🌎', univers:'football', min:2, max:8, duree:'5 min', regle:'Seules 8 nations ont gagné la Coupe du monde : retrouve-les toutes, à tour de rôle. 3 cœurs.' },
    { id:'emoji-cine', nom:'Émoji Ciné', icone:'🎬', univers:'culture', min:2, max:4, duree:'4 min', regle:'Des émojis, un film culte. Buzze et écris le titre.' },
    { id:'pixel-mystere', nom:'Pixel Mystère', icone:'🖼️', univers:'culture', min:2, max:4, duree:'3 min', regle:'L’image se dépixelise : réponds tôt pour marquer plus.' },
    { id:'blind-test-retro', nom:'Blind Test Rétro', icone:'🎧', univers:'culture', min:2, max:4, duree:'4 min', regle:'Écoute le motif original et identifie le style musical.' },
    { id:'mot-interdit', nom:'Mot Interdit', icone:'🚫', univers:'culture', min:2, max:4, duree:'5 min', regle:'Fais deviner sans dire les 5 mots interdits. Bouton Faute pour l’arbitre.' },
    { id:'intrus', nom:'L’Intrus', icone:'🧩', univers:'culture', min:2, max:4, duree:'5 min', regle:'16 éléments, 4 familles cachées. 4 erreurs et la manche s’arrête.' },
    { id:'undercover-pop', nom:'Undercover Pop', icone:'🎭', univers:'culture', min:2, max:8, duree:'5 min', regle:'Même mot pour tous, sauf l’imposteur. Indices, puis vote.' },
    { id:'cible-anime', nom:'5 Indices, 1 Cible — Animé', icone:'🎯', univers:'culture', min:2, max:8, duree:'4 min', regle:'5 indices, 1 héros d’animé. Trouve dès le 1er indice : 100 pts, puis 80, 60, 40, 20.' },
    { id:'cible-film', nom:'5 Indices, 1 Cible — Film', icone:'🎯', univers:'culture', min:2, max:8, duree:'4 min', regle:'5 indices, 1 film ou personnage culte. Trouve dès le 1er indice : 100 pts, puis 80, 60, 40, 20.' },
    { id:'antidraft-stade', nom:'Antidraft — Le Fil Rouge', icone:'🧵', univers:'football', min:2, max:8, duree:'5 min', regle:'Un thème secret relie des footballeurs. Propose des noms, devine le point commun !' },
    { id:'antidraft-pop', nom:'Antidraft — La Connexion Cachée', icone:'🧵', univers:'culture', min:2, max:8, duree:'5 min', regle:'Un lien secret relie des œuvres cultes. Propose des titres, devine le point commun !' },
    { id:'antidraft-connaissance', nom:'Antidraft — Le Lien Logique', icone:'🧵', univers:'connaissance', min:2, max:8, duree:'5 min', regle:'Une catégorie secrète relie des réponses. Propose, observe, devine le point commun !' },
    { id:'antidraft-soiree', nom:'Antidraft — Le Secret du Groupe', icone:'🧵', univers:'soiree', min:2, max:8, duree:'5 min', regle:'Critère secret entre amis : propose des réponses et démasque le point commun !' },
    { id:'sans-depasser-stade', nom:'Sans Dépasser ! — Le stade', icone:'🚧', univers:'football', min:2, max:6, duree:'3 min', regle:'Cible annoncée : choisis en secret le joueur qui s’en approche sans la dépasser. Dépassement = 0 !' },
    { id:'sans-depasser-pop', nom:'Sans Dépasser ! — Pop Culture', icone:'🚧', univers:'culture', min:2, max:6, duree:'3 min', regle:'Durées, épisodes, années de tubes : approche la cible sans la dépasser. Dépassement = 0 !' },
    { id:'sans-depasser-connaissance', nom:'Sans Dépasser ! — Connaissance générale', icone:'🚧', univers:'connaissance', min:2, max:6, duree:'3 min', regle:'Sommets, fleuves, événements : approche la cible sans la dépasser. Dépassement = 0 !' },
    { id:'sans-depasser-soiree', nom:'Sans Dépasser ! — La soirée', icone:'🎉', univers:'soiree', min:2, max:6, duree:'4 min', regle:'Mix de tous les univers, avant-dernière manche x2, finale x3. Dépassement = 0 !' }
  ];
  var PAR_ID = {}; JEUX.forEach(function (j) { PAR_ID[j.id] = j; });
  /* v90 : identité visuelle propre à chaque jeu + règles précises
     affichées au lobby (But / Points / Victoire, textes courts). */
  var ACCENTS = { 'duel-savoirs':'#F59E0B','frise-temps':'#38BDF8','geopointeur':'#34D399',
    'conquete-monde':'#F87171','juste-chiffre':'#FBBF24','arbre-vivant':'#4ADE80',
    'vrai-faux-bluff':'#C084FC','capitale-express':'#60A5FA','cible-personnages':'#FB7185',
    'avant-apres':'#FF2E4D','cible-mots':'#F472B6','intrus-savant':'#2DD4BF',
    'bombe-categories':'#EF4444','duel-chiffres':'#FACC15','cible-lieux':'#38BDF8',
    'laboratoire-express':'#22D3EE','histoire-emojis':'#FB923C','grand-tri':'#A3E635',
    'mot-interdit-savant':'#F87171','finale-genies':'#FBBF24','top10-can':'#4ADE80','top10-c1':'#38BDF8','top10-mondial':'#FBBF24','antidraft-stade':'#EF4444','antidraft-pop':'#EC4899','antidraft-connaissance':'#38BDF8','antidraft-soiree':'#F59E0B','sans-depasser-stade':'#22C55E','sans-depasser-pop':'#EC4899','sans-depasser-connaissance':'#F59E0B','sans-depasser-soiree':'#FF2E4D' };
  var REGLES = {
    'duel-savoirs':['🎯 Buzze en premier, réponds en 8 s. 10 questions.','⭐ Bonne réponse 100 + bonus rapidité (30 max) · erreur −20, les autres peuvent voler.','🏆 Plus de points à la fin.'],
    'frise-temps':['🎯 Place chaque événement au bon endroit de la frise, sans voir sa date. 6 placements chacun.','⭐ Bien placé +100 · raté −20, la date est révélée.','🏆 Plus de points à la fin.'],
    'geopointeur':['🎯 Pose ton épingle en secret sur la carte muette. 8 lieux.','⭐ Moins de 50 km : 100 · 200 km : 80 · 500 km : 60 · 1 000 km : 40 · 2 500 km : 20.','🏆 Plus de points à la fin.'],
    'conquete-monde':['🎯 Pars de ton territoire. Conquiers un voisin neutre par une bonne réponse, attaque un voisin ennemi en duel d’estimation. 8 tours chacun.','⭐ Le duel d’estimation le plus proche gagne le territoire ; égalité = le défenseur garde.','🏆 Le plus de territoires à la fin.'],
    'juste-chiffre':['🎯 Estime en secret, puis mise tes 3 jetons sur l’estimation que tu crois la plus proche. 6 manches.','⭐ Plus proche : 100 (exact : 150) · jeton gagnant +30 · jeton perdant −10.','🏆 Plus de points à la fin.'],
    'arbre-vivant':['🎯 Classe chaque animal dans sa famille. 12 cartes, à tour de rôle.','⭐ Bon classement +10 · erreur −5 · série de 5 : bonus +20.','🏆 Plus de points à la fin.'],
    'vrai-faux-bluff':['🎯 Le narrateur annonce un fait vrai… ou modifié. Les autres jugent en secret : Vrai ou Bluff. 8 manches.','⭐ Bluff démasqué +150 · vérité reconnue +100 · narrateur qui piège : +50 par joueur piégé.','🏆 Plus de points à la fin.'],
    'capitale-express':['🎯 Un pays apparaît : buzze et choisis sa capitale en 8 s. 10 pays.','⭐ Bonne capitale 100 + bonus rapidité (30 max) · erreur −20, les autres peuvent voler.','🏆 Plus de points à la fin.'],
    'cible-personnages':['🎯 5 indices, 1 personnage. Buzze quand tu sais : une seule tentative par personnage. 8 personnages.','⭐ Trouvé à l’indice 1 : 100 · puis 80, 60, 40, 20. Erreur = éliminé de la manche.','🏆 Plus de points à la fin.'],
    'avant-apres':['🎯 Choisis en secret l’événement arrivé en premier, puis estime l’écart en années. 8 duels.','⭐ Bon ordre +100 · écart à 1 an près +40, à 5 ans +25, à 10 ans +10.','🏆 Plus de points à la fin.'],
    'cible-mots':['🎯 5 indices, 1 mot caché. Buzze quand tu sais : une seule tentative par mot. 8 mots.','⭐ Trouvé à l’indice 1 : 100 · puis 80, 60, 40, 20. Erreur = éliminé de la manche.','🏆 Plus de points à la fin.'],
    'intrus-savant':['🎯 16 éléments, 4 familles cachées. À tour de rôle, range une carte dans une zone.','⭐ Carte bien rangée +10 · erreur −5 · famille complète : bonus +20.','🏆 Plus de points quand les 16 sont rangées.'],
    'bombe-categories':['🎯 Réponds dans la catégorie et passe la bombe. Minuteur caché de 25 à 40 s. 3 vies chacun.','⭐ Réponse valide +10 · explosion : −1 vie et −20.','🏆 Dernier en vie, sinon plus de points.'],
    'duel-chiffres':['🎯 Choisis en secret la plus grande valeur. 8 duels, révélation simultanée.','⭐ Bonne valeur +100.','🏆 Plus de points à la fin.'],
    'cible-lieux':['🎯 5 indices, 1 lieu célèbre. Buzze quand tu sais : une seule tentative par lieu. 8 lieux.','⭐ Trouvé à l’indice 1 : 100 · puis 80, 60, 40, 20. Erreur = éliminé de la manche.','🏆 Plus de points à la fin.'],
    'laboratoire-express':['🎯 Quiz scientifique au buzzer, réponse en 8 s. 10 questions.','⭐ Bonne réponse 100 + bonus rapidité (20 max) · erreur −20, les autres peuvent voler.','🏆 Plus de points à la fin.'],
    'histoire-emojis':['🎯 Des émojis racontent un événement ou une invention : buzze et écris la réponse. 10 énigmes.','⭐ Sans indice +100 · avec l’indice bonus +60 · erreur −15 et bloqué.','🏆 Plus de points à la fin.'],
    'grand-tri':['🎯 Trie 12 cartes dans les 2 catégories affichées, à tour de rôle, avant la fin du chrono.','⭐ Bon tri +10 · erreur −5 · série de 5 : bonus +20.','🏆 Plus de points à la fin.'],
    'mot-interdit-savant':['🎯 Fais deviner le mot en 45 s sans les 5 mots interdits. Chacun devient maître des indices.','⭐ Trouvé : +100 pour celui qui trouve, +50 pour le maître · mot interdit −20, 3 fautes = manche terminée.','🏆 Plus de points à la fin.'],
    'finale-genies':['🎯 4 épreuves : quiz, estimation, bluff, émojis. Classement provisoire avant la dernière épreuve.','⭐ 100 pts par réussite · épreuve émojis doublée · égalité = question de mort subite.','🏆 Le Génie de la soirée.'],
    'antidraft-stade':['🎯 Le jeu choisit un thème secret et donne 1 exemple. À tour de rôle, propose un footballeur qui respecte le point commun.','⭐ ✅ +100 et le jackpot du thème monte. 1 seule chance de deviner le thème par match : juste = jackpot, raté = tu perds les points de tes ✅. Raté avec aucun ✅ = match perdu.','🏆 Devine le thème au bon moment, ou finis avec le plus de points.'],
    'antidraft-pop':['🎯 Le jeu choisit un thème secret et donne 1 exemple. À tour de rôle, propose un nom qui respecte le point commun.','⭐ ✅ +100 et le jackpot du thème monte. 1 seule chance de deviner le thème par match : juste = jackpot, raté = tu perds les points de tes ✅. Raté avec aucun ✅ = match perdu.','🏆 Devine le thème au bon moment, ou finis avec le plus de points.'],
    'antidraft-connaissance':['🎯 Le jeu choisit un thème secret et donne 1 exemple. À tour de rôle, propose une réponse qui respecte le point commun.','⭐ ✅ +100 et le jackpot du thème monte. 1 seule chance de deviner le thème par match : juste = jackpot, raté = tu perds les points de tes ✅. Raté avec aucun ✅ = match perdu.','🏆 Devine le thème au bon moment, ou finis avec le plus de points.'],
    'antidraft-soiree':['🎯 Le jeu choisit un thème secret et donne 1 exemple. À tour de rôle, propose une réponse qui respecte le point commun.','⭐ ✅ +100 et le jackpot du thème monte. 1 seule chance de deviner le thème par match : juste = jackpot, raté = tu perds les points de tes ✅. Raté avec aucun ✅ = match perdu.','🏆 Devine le thème au bon moment, ou finis avec le plus de points.'],
    'sans-depasser-stade':['🎯 Une cible s’affiche (goal, pass, carton, matchs, sélections ou trophées). Chacun choisit en secret UN joueur, on se passe l’appareil.','⭐ Sans dépasser : plus tu es proche, plus tu marques · exact = 150 · dépassement = 0.','🏆 Plus de points à la fin des manches.'],
    'sans-depasser-pop':['🎯 Une cible s’affiche : durée de film, épisodes de série ou année de tube. Chacun choisit en secret UN élément, on se passe l’appareil.','⭐ Sans dépasser : plus tu es proche, plus tu marques · exact = 150 · dépassement = 0.','🏆 Plus de points à la fin des manches.'],
    'sans-depasser-connaissance':['🎯 Une cible s’affiche : sommet, fleuve ou événement. Chacun choisit en secret UN élément, on se passe l’appareil.','⭐ Sans dépasser : plus tu es proche, plus tu marques · exact = 150 · dépassement = 0.','🏆 Plus de points à la fin des manches.'],
    'sans-depasser-soiree':['🎯 Mix stade, Pop Culture et culture générale. Chacun choisit en secret UN élément sous la cible, on se passe l’appareil.','⭐ Exact = 150 · dépassement = 0 · avant-dernière manche x2, finale x3 !','🏆 Plus de points à la fin des manches.'],
    'top10-can':['🎯 À tour de rôle, cite une des 10 dernières nations différentes championnes d’Afrique (jusqu’à 2023), sans répéter.','⭐ Case révélée +100, +50 si tu réponds en moins de 10 s · erreur ou répétition : −50 et −1 cœur (3 cœurs).','🏆 Grille complétée : plus de points. Sinon, dernier en vie.'],
    'top10-c1':['🎯 À tour de rôle, cite un des 10 derniers clubs différents vainqueurs de la Ligue des champions (jusqu’à 2025), sans répéter.','⭐ Case révélée +100, +50 si tu réponds en moins de 10 s · erreur ou répétition : −50 et −1 cœur (3 cœurs).','🏆 Grille complétée : plus de points. Sinon, dernier en vie.'],
    'top10-mondial':['🎯 Seules 8 nations ont gagné la Coupe du monde : cite-les à tour de rôle, sans répéter.','⭐ Case révélée +100, +50 si tu réponds en moins de 10 s · erreur ou répétition : −50 et −1 cœur (3 cœurs).','🏆 Grille complétée : plus de points. Sinon, dernier en vie.']
  };


  /* ---------- Données faciles, vérifiées ---------- */
  var QUIZ_CG = [
    ['Quelle est la capitale de l’Australie ?', ['Sydney','Canberra','Melbourne','Perth'], 1, 'Canberra est la capitale, Sydney la plus grande ville.'],
    ['Combien de côtés a un hexagone ?', ['5','6','7','8'], 1, 'Hexa = six en grec.'],
    ['Quel gaz respirent les plantes pour la photosynthèse ?', ['Oxygène','Azote','Dioxyde de carbone','Hydrogène'], 2, 'Elles rejettent de l’oxygène.'],
    ['Qui a peint la Joconde ?', ['Van Gogh','Picasso','Léonard de Vinci','Monet'], 2, 'Peinte au début du XVIe siècle.'],
    ['Quel est le plus grand océan ?', ['Atlantique','Indien','Arctique','Pacifique'], 3, 'Il couvre environ un tiers de la Terre.'],
    ['Combien de minutes dans 2 h 30 ?', ['120','140','150','180'], 2, '2×60 + 30 = 150.'],
    ['Quel animal est un mammifère ?', ['Requin','Dauphin','Pieuvre','Pingouin'], 1, 'Le dauphin allaite ses petits.'],
    ['Dans quel pays se trouve la tour de Pise ?', ['France','Espagne','Italie','Grèce'], 2, 'En Toscane, en Italie.'],
    ['Quel est le symbole chimique de l’or ?', ['Ag','Au','Or','Fe'], 1, 'Au, du latin aurum.'],
    ['Combien de joueurs dans une équipe de basket sur le terrain ?', ['5','6','7','11'], 0, 'Cinq contre cinq.'],
    ['Quelle planète est la plus proche du Soleil ?', ['Vénus','Mercure','Mars','Terre'], 1, 'Mercure, la plus petite aussi.'],
    ['Qui a écrit « Les Misérables » ?', ['Victor Hugo','Molière','Balzac','Zola'], 0, 'Publié en 1862.'],
    ['Quel continent abrite le désert du Sahara ?', ['Asie','Australie','Afrique','Amérique du Sud'], 2, 'Le plus grand désert chaud du monde.'],
    ['Combien font 15 % de 200 ?', ['15','20','30','45'], 2, '10 % = 20, 5 % = 10.'],
    ['Quel organe pompe le sang ?', ['Foie','Poumon','Cœur','Rein'], 2, 'Environ 100 000 battements par jour.'],
    ['En quelle année l’homme a-t-il marché sur la Lune ?', ['1959','1969','1979','1989'], 1, 'Apollo 11, le 21 juillet 1969 (UTC).'],
    ['Quelle langue parle-t-on au Brésil ?', ['Espagnol','Portugais','Français','Italien'], 1, 'Héritage de la colonisation portugaise.'],
    ['Quel instrument mesure la température ?', ['Baromètre','Thermomètre','Altimètre','Sismographe'], 1, ''],
    ['Combien de continents compte-t-on généralement ?', ['5','6','7','8'], 2, 'Le modèle courant en compte sept.'],
    ['Quel métal est liquide à température ambiante ?', ['Fer','Mercure','Cuivre','Plomb'], 1, 'Le mercure fond à −39 °C.'],
    ['Qui a composé la Neuvième Symphonie ?', ['Mozart','Bach','Beethoven','Chopin'], 2, 'Avec l’« Ode à la joie ».'],
    ['Quelle est la capitale du Japon ?', ['Kyoto','Osaka','Tokyo','Nagoya'], 2, 'Kyoto fut l’ancienne capitale.'],
    ['Combien de pattes a une araignée ?', ['6','8','10','12'], 1, 'Huit : ce n’est pas un insecte.'],
    ['Quel fleuve traverse l’Égypte ?', ['Euphrate','Nil','Jourdain','Tigre'], 1, 'Environ 6 650 km.']
  ];
  var QUIZ_FOOT = [
    ['Combien de joueurs d’une équipe sur le terrain au coup d’envoi ?', ['9','10','11','12'], 2],
    ['Quel pays a gagné la Coupe du monde 2018 ?', ['Croatie','France','Belgique','Angleterre'], 1],
    ['Combien de Ballons d’Or pour Lionel Messi (fin 2024) ?', ['6','7','8','9'], 2],
    ['Dans quel club Cristiano Ronaldo a-t-il explosé en Europe ?', ['Real Madrid','Manchester United','Juventus','Sporting'], 1],
    ['Combien de minutes dure un match, hors prolongations ?', ['80','90','100','120'], 1],
    ['Quel pays a gagné le plus de Coupes du monde ?', ['Allemagne','Italie','Argentine','Brésil'], 3],
    ['La Ligue des champions réunissait avant… ?', ['La Coupe des clubs champions','La Coupe UEFA','La Coupe des vainqueurs de coupe','La Mitropa Cup'], 0],
    ['Combien de Coupes du monde pour le Brésil ?', ['4','5','6','3'], 1],
    ['Un triplé, c’est… ?', ['3 passes','3 buts du même joueur','3 cartons','3 corners'], 1],
    ['Quel poste porte le numéro 1 classiquement ?', ['Attaquant','Gardien','Capitaine','Latéral'], 1],
    ['Où se joue la finale de la Coupe du monde 2026 ?', ['Mexique','Canada','États-Unis','Espagne'], 2],
    ['Combien d’équipes à la Coupe du monde 2026 ?', ['32','40','48','64'], 2],
    ['Qui est le meilleur buteur de l’histoire de la Coupe du monde ?', ['Ronaldo Nazário','Miroslav Klose','Pelé','Messi'], 1],
    ['Un carton rouge direct = ?', ['Avertissement','Expulsion','Pénalty','Remplacement forcé'], 1],
    ['Quel club a le plus de Ligues des champions ?', ['Barça','Bayern','Real Madrid','Liverpool'], 2],
    ['La « panenka » est… ?', ['Un tacle','Un pénalty piqué au centre','Une feinte de corps','Un coup franc'], 1],
    ['Combien de remplacements autorisés en match officiel (règle actuelle) ?', ['3','4','5','6'], 2],
    ['Quel pays a gagné l’Euro 2024 ?', ['Angleterre','France','Espagne','Allemagne'], 2],
    ['Haïti a joué sa première Coupe du monde en… ?', ['1966','1974','1982','1998'], 1],
    ['Qui a marqué le but d’Haïti à la Coupe du monde 1974 ?', ['Emmanuel Sanon','Duckens Nazon','Frantzdy Pierrot','Jean-Jacques Pierre'], 0]
  ];
  var EVENEMENTS = [
    ['Premier pas sur la Lune',1969],['Chute du mur de Berlin',1989],['Fin de la Seconde Guerre mondiale',1945],
    ['Premier vol des frères Wright',1903],['Révolution française (prise de la Bastille)',1789],
    ['Indépendance d’Haïti',1804],['Première Coupe du monde de football',1930],
    ['Invention du World Wide Web (proposition de Tim Berners-Lee)',1989],['Premier iPhone',2007],
    ['Découverte de la pénicilline par Fleming',1928],['Premier satellite Spoutnik',1957],
    ['Abolition de l’esclavage en France (décret de 1848)',1848],['Ouverture du canal de Suez',1869],
    ['Premier film des frères Lumière projeté en public',1895],['Création de l’ONU',1945],
    ['Première ascension de l’Everest',1953],['Lancement de Facebook',2004],
    ['Proclamation de la Déclaration des droits de l’homme',1789],['Premier train à vapeur commercial',1825],
    ['Chute de l’Empire romain d’Occident',476],
    ['Fondation de Rome (tradition)',-753],['Mort de Jules César',-44],['Début de l’ère chrétienne (an 1)',1],
    ['Couronnement de Charlemagne',800],['Bataille de Hastings',1066],['Première croisade (prise de Jérusalem)',1099],
    ['Invention de l’imprimerie par Gutenberg (vers)',1450],['Chute de Constantinople',1453],
    ['Arrivée de Christophe Colomb aux Amériques',1492],['Publication de la théorie de Darwin',1859],
    ['Premier métro de Londres',1863],['Découverte de la radioactivité par Becquerel',1896],
    ['Début de la Première Guerre mondiale',1914],['Premier vol transatlantique en solo de Lindbergh',1927],
    ['Découverte de l’ADN en double hélice (publication)',1953],['Premier homme dans l’espace (Gagarine)',1961],
    ['Chute du mur de Berlin (9 novembre)',1989],['Lancement du télescope Hubble',1990],
    ['Premier site web mis en ligne',1991],['Jeux olympiques de Paris',2024]
  ];
  var LIEUX = [ /* nom, latitude, longitude (coordonnées réelles) */
    ['Paris',48.85,2.35],['Le Caire',30.04,31.24],['Tokyo',35.68,139.69],['New York',40.71,-74.01],
    ['Rio de Janeiro',-22.91,-43.17],['Sydney',-33.87,151.21],['Port-au-Prince',18.54,-72.34],
    ['Londres',51.51,-0.13],['Moscou',55.76,37.62],['Delhi',28.61,77.21],['Le Cap',-33.92,18.42],
    ['Reykjavik',64.15,-21.94],['Mexico',19.43,-99.13],['Pékin',39.90,116.40],['Nairobi',-1.29,36.82],
    ['Toronto',43.65,-79.38],['Dakar',14.72,-17.47],['Buenos Aires',-34.60,-58.38],
    ['Mumbai',19.08,72.88],['Bangkok',13.76,100.50],['Lima',-12.05,-77.04],['Oslo',59.91,10.75],
    ['Athènes',37.98,23.73],['Le Cap-Haïtien',19.76,-72.20]
  ];
  var ESTIMATIONS = [
    ['Hauteur de la tour Eiffel, antennes comprises (m)',330],['Nombre d’os chez un adulte',206],
    ['Année de la chute du mur de Berlin',1989],['Longueur du Nil (km, environ)',6650],
    ['Nombre de pays membres de l’ONU',193],['Vitesse du son dans l’air (m/s, environ)',343],
    ['Hauteur de l’Everest (m)',8849],['Nombre de touches d’un piano standard',88],
    ['Distance Terre–Lune (km, environ)',384400],['Nombre de joueurs d’échecs… pièces par joueur',16],
    ['Année du premier pas sur la Lune',1969],['Température d’ébullition de l’eau au niveau de la mer (°C)',100],
    ['Nombre de secondes dans une journée',86400],['Population mondiale en 2024 (milliards, environ)',8],
    ['Longueur d’un marathon (km, arrondi)',42],['Nombre de lettres dans l’alphabet français',26]
  ];
  var ANIMAUX = [
    ['Chauve-souris','Mammifère'],['Dauphin','Mammifère'],['Baleine bleue','Mammifère'],['Kangourou','Mammifère'],
    ['Crocodile','Reptile'],['Serpent','Reptile'],['Tortue marine','Reptile'],['Caméléon','Reptile'],
    ['Grenouille','Amphibien'],['Salamandre','Amphibien'],['Crapaud','Amphibien'],
    ['Pingouin','Oiseau'],['Autruche','Oiseau'],['Hibou','Oiseau'],['Colibri','Oiseau'],
    ['Requin','Poisson'],['Thon','Poisson'],['Hippocampe','Poisson'],
    ['Papillon','Arthropode'],['Abeille','Arthropode'],['Fourmi','Arthropode'],
    ['Pieuvre','Mollusque'],['Escargot','Mollusque'],['Moule','Mollusque'],
    ['Araignée','Arthropode'],['Crabe','Arthropode'],['Scorpion','Arthropode'],['Ornithorynque','Mammifère'],['Manchot','Oiseau'],['Axolotl','Amphibien']
  ];
  var FAITS = [ /* vrai, version bluff (un détail modifié) */
    ['La tour Eiffel grandit d’environ 15 cm en été sous l’effet de la chaleur.','La tour Eiffel grandit d’environ 15 mètres en été sous l’effet de la chaleur.'],
    ['Les pieuvres ont trois cœurs.','Les pieuvres ont cinq cœurs.'],
    ['Le miel ne se périme pratiquement jamais.','Le miel se périme après exactement 30 jours.'],
    ['Un jour sur Vénus dure plus longtemps qu’une année sur Vénus.','Un jour sur Mercure dure plus longtemps qu’une année sur Mercure.'],
    ['Les bananes sont des baies, botaniquement.','Les fraises sont des baies, botaniquement.'],
    ['Le cœur d’une crevette se trouve dans sa tête.','Le cœur d’une crevette se trouve dans sa queue.'],
    ['Il y a plus d’arbres sur Terre que d’étoiles dans la Voie lactée.','Il y a plus d’étoiles dans la Voie lactée que de grains de sable sur Terre.'],
    ['Les flamants roses naissent gris.','Les flamants roses naissent bleus.'],
    ['L’Écosse a plus de 400 mots pour dire « neige ».','L’Écosse a plus de 4 mots pour dire « neige ».'],
    ['Un groupe de flamants s’appelle une « flamboyance » en anglais.','Un groupe de corbeaux s’appelle une « flamboyance » en anglais.'],
    ['Les dents humaines sont la seule partie du corps qui ne se régénère pas.','Les ongles humains sont la seule partie du corps qui ne se régénère pas.'],
    ['Le Sahara n’est pas le plus grand désert du monde : c’est l’Antarctique.','Le Sahara n’est pas le plus grand désert du monde : c’est le Gobi.'],
    ['Les vaches ont des meilleures amies et stressent sans elles.','Les vaches reconnaissent plus de 1 000 visages humains.'],
    ['Le premier programme informatique a été écrit par Ada Lovelace, au XIXe siècle.','Le premier programme informatique a été écrit par Alan Turing, au XIXe siècle.'],
    ['Haïti est le premier État noir indépendant moderne (1804).','Haïti est devenu indépendant en 1904.'],
    ['Les koalas ont des empreintes digitales très proches de celles des humains.','Les kangourous ont des empreintes digitales très proches de celles des humains.']
  ];
  var CIBLE_ACTUELS = [ /* nom, 5 indices progressifs, joueurs en activité */
    ['Kylian Mbappé',['Attaquant','Français','Champion du monde 2018','Passé par Monaco et le PSG','Rejoint le Real Madrid en 2024']],
    ['Lionel Messi',['Attaquant','Argentin','Formé à La Masia','8 Ballons d’Or','Champion du monde 2022']],
    ['Cristiano Ronaldo',['Attaquant','Portugais','Révélé à Manchester United','5 Ballons d’Or','Meilleur buteur de l’histoire en sélection']],
    ['Erling Haaland',['Avant-centre','Norvégien','Passé par Dortmund','Machine à buts de Manchester City','Fils d’un ancien international norvégien']],
    ['Lamine Yamal',['Ailier droit','Espagnol','Formé à La Masia','Champion d’Europe 2024 à 17 ans','Porte le 19 puis le 10 au Barça']],
    ['Vinícius Júnior',['Ailier gauche','Brésilien','Révélé à Flamengo','Buteur en finale de LDC 2022','Star du Real Madrid']],
    ['Jude Bellingham',['Milieu offensif','Anglais','Passé par Dortmund','Numéro 5 au Real Madrid','Révélé à Birmingham à 16 ans']],
    ['Kevin De Bruyne',['Milieu créatif','Belge','Passé par Wolfsburg','Maître à jouer de Manchester City','Surnommé KDB']],
    ['Mohamed Salah',['Ailier droit','Égyptien','Passé par Chelsea et la Roma','Star de Liverpool','Surnommé le Roi égyptien']],
    ['Harry Kane',['Avant-centre','Anglais','Légende de Tottenham','Parti au Bayern en 2023','Capitaine de l’Angleterre']],
    ['Duckens Nazon',['Attaquant','Haïtien','Surnommé le Duc','International haïtien','Passé par plusieurs clubs européens']],
    ['Neymar',['Ailier','Brésilien','Révélé à Santos','Transfert record au PSG en 2017','Meilleur buteur de l’histoire du Brésil']],
    ['Son Heung-min',['Attaquant','Sud-Coréen','Star de Tottenham','Soulier d’or de Premier League 2022','Capitaine de la Corée du Sud']],
    ['Antoine Griezmann',['Attaquant','Français','Champion du monde 2018','Passé par la Real Sociedad et le Barça','Star de l’Atlético Madrid']],
    ['Robert Lewandowski',['Avant-centre','Polonais','Passé par Dortmund et le Bayern','Buteur du Barça','Capitaine de la Pologne']],
    ['Virgil van Dijk',['Défenseur central','Néerlandais','Passé par Southampton','Capitaine de Liverpool','Champion d’Europe 2019']]
  ];

  var CIBLE_LEGENDES = [
    ['Zinédine Zidane',['Milieu offensif','Français','Double buteur en finale du Mondial 1998','Ballon d’Or 1998','Entraîneur triple vainqueur de la LDC avec le Real']],
    ['Ronaldo Nazário',['Avant-centre','Brésilien','Surnommé O Fenômeno','Double champion du monde','Passé par le Barça, l’Inter et le Real']],
    ['Emmanuel Sanon',['Attaquant','Haïtien','But contre l’Italie au Mondial 1974','Légende du football haïtien','Stade national à son nom à Port-au-Prince']],
    ['Pelé',['Attaquant','Brésilien','Trois Coupes du monde gagnées','Surnommé O Rei, le Roi','Icône de Santos']],
    ['Diego Maradona',['Milieu offensif','Argentin','Champion du monde 1986','La « main de Dieu » contre l’Angleterre','Légende de Naples']],
    ['Ronaldinho',['Attaquant','Brésilien','Sourire légendaire','Ballon d’Or 2005','Star du Barça des années 2000']],
    ['Thierry Henry',['Attaquant','Français','Champion du monde 1998','Meilleur buteur de l’histoire d’Arsenal','Passé par Monaco, la Juventus et le Barça']],
    ['Paolo Maldini',['Défenseur','Italien','Toute sa carrière au Milan AC','Cinq Ligues des champions','Numéro 3 retiré par son club']],
    ['Gianluigi Buffon',['Gardien','Italien','Champion du monde 2006','Légende de la Juventus','Transfert record pour un gardien en 2001']],
    ['Johan Cruyff',['Attaquant','Néerlandais','Trois Ballons d’Or','Inventeur du « football total » avec les Pays-Bas','Icône de l’Ajax et du Barça']],
    ['Michel Platini',['Milieu offensif','Français','Trois Ballons d’Or de suite','Champion d’Europe 1984','Star de la Juventus']],
    ['George Weah',['Attaquant','Libérien','Ballon d’Or 1995','Passé par Monaco, le PSG et Milan','Devenu président du Liberia']],
    ['Romário',['Avant-centre','Brésilien','Champion du monde 1994','Buteur redoutable dans la surface','Passé par le PSV et le Barça']],
    ['Kaká',['Milieu offensif','Brésilien','Ballon d’Or 2007','Champion du monde 2002','Star du Milan AC']],
    ['Andrea Pirlo',['Milieu défensif','Italien','Champion du monde 2006','Maître des coups francs','Passé par l’Inter, Milan et la Juventus']],
    ['Xavi',['Milieu central','Espagnol','Formé à La Masia','Double champion d’Europe et champion du monde','Cerveau du Barça de Guardiola']]
  ];
  var CIBLE_ANIME = [
    ['Naruto Uzumaki',['Héros d’animé','Village de Konoha','Rêve de devenir Hokage','Renard à neuf queues en lui','Rival : Sasuke']],
    ['Monkey D. Luffy',['Héros d’animé','Pirate au chapeau de paille','Corps élastique','Capitaine des Chapeaux de paille','Cherche le One Piece']],
    ['Son Goku',['Héros d’animé','Saiyan','Technique : Kamehameha','Rival et ami : Vegeta','Cheveux blonds en Super Saiyan']],
    ['Vegeta',['Héros d’animé','Prince des Saiyans','Fierté immense','Rival de Goku','Père de Trunks']],
    ['Ichigo Kurosaki',['Héros d’animé','Shinigami remplaçant','Épée géante Zangetsu','Cheveux orange','Protège la ville de Karakura']],
    ['Tanjiro Kamado',['Héros d’animé','Pourfendeur de démons','Cherche à guérir sa sœur Nezuko','Souffle de l’Eau','Cicatrice sur le front']],
    ['Eren Yeager',['Héros d’animé','Vit derrière de grands murs','Peut se transformer en Titan','Ami d’enfance : Mikasa','Rêve de liberté hors des murs']],
    ['Satoru Gojo',['Héros d’animé','Professeur exorciste','Yeux bandés','Technique : l’Infini','Le plus fort de son école']],
    ['Light Yagami',['Héros d’animé','Lycéen brillant','Trouve un cahier qui tue','Se fait appeler Kira','Poursuivi par le détective L']],
    ['L',['Héros d’animé','Détective de génie','Assis accroupi','Adore les sucreries','Traque Kira']],
    ['Pikachu',['Héros d’animé','Petit Pokémon jaune','Attaques électriques','Compagnon de Sacha','Joues rouges qui crépitent']],
    ['Usagi Tsukino',['Héroïne d’animé','Collégienne maladroite','Se transforme en justicière','Sailor Moon','Chat parlant : Luna']],
    ['Gon Freecss',['Héros d’animé','Cherche son père','Passe l’examen des Hunters','Ami : Killua','Pêcheur de l’île de la Baleine']],
    ['Killua Zoldyck',['Héros d’animé','Famille d’assassins','Cheveux blancs','Pouvoir électrique','Meilleur ami de Gon']],
    ['Levi Ackerman',['Héros d’animé','Soldat le plus fort','Petite taille, regard froid','Bataillon d’exploration','Obsédé par la propreté']],
    ['Itachi Uchiha',['Héros d’animé','Frère aîné de Sasuke','Yeux Sharingan','Membre de l’Akatsuki','Secret tragique sur son clan']]
  ];
  var CIBLE_FILM = [
    ['Titanic',['Film culte','1997','Réalisateur : James Cameron','Un paquebot et un iceberg','Jack et Rose']],
    ['Harry Potter',['Personnage de cinéma','Jeune sorcier','Cicatrice en éclair','École de Poudlard','Ennemi : Voldemort']],
    ['Batman',['Personnage de cinéma','Héros de Gotham','Aucun super-pouvoir','Riche héritier Bruce Wayne','Ennemi : le Joker']],
    ['Spider-Man',['Personnage de cinéma','Héros de New York','Mordu par une araignée','Toiles au poignet','Vrai nom : Peter Parker']],
    ['Le Roi Lion',['Film culte','Animation Disney','1994','Simba, fils de Mufasa','« Hakuna Matata »']],
    ['Matrix',['Film culte','Science-fiction','1999','Pilule rouge ou pilule bleue','Héros : Neo']],
    ['Avatar',['Film culte','2009','Réalisateur : James Cameron','Planète Pandora','Peuple Na’vi tout bleu']],
    ['Le Joker',['Personnage de cinéma','Ennemi de Batman','Maquillage de clown','Rire inquiétant','Film solo en 2019']],
    ['Dark Vador',['Personnage de cinéma','Saga Star Wars','Armure noire','Respiration mécanique','« Je suis ton père »']],
    ['Indiana Jones',['Personnage de cinéma','Archéologue aventurier','Chapeau et fouet','Cherche des trésors anciens','Joué par Harrison Ford']],
    ['James Bond',['Personnage de cinéma','Espion britannique','Code 007','« Secoué, pas remué »','Permis de tuer']],
    ['Shrek',['Film culte','Animation','2001','Ogre vert','Ami : l’Âne bavard']],
    ['Coco',['Film culte','Animation Pixar','2017','Fête des morts au Mexique','Miguel et sa guitare']],
    ['Jurassic Park',['Film culte','1993','Réalisateur : Steven Spielberg','Dinosaures recréés','« La vie trouve toujours un chemin »']],
    ['Star Wars',['Film culte','Saga de science-fiction','1977, premier film','Sabres laser','Luke Skywalker et la Force']],
    ['Le Seigneur des Anneaux',['Film culte','Fantasy','Anneau unique à détruire','Frodon et Gandalf','Réalisateur : Peter Jackson']]
  ];
  var MYSTERES = CIBLE_ACTUELS.concat(CIBLE_LEGENDES);
  var CHAINE = [ /* joueur, clubs (maillots portés, vérifiés) */
    ['Cristiano Ronaldo',['Sporting','Manchester United','Real Madrid','Juventus','Al-Nassr']],
    ['Lionel Messi',['Barça','PSG','Inter Miami']],
    ['Neymar',['Santos','Barça','PSG','Al-Hilal']],
    ['Kylian Mbappé',['Monaco','PSG','Real Madrid']],
    ['Karim Benzema',['Lyon','Real Madrid','Al-Ittihad']],
    ['Zinédine Zidane',['Cannes','Bordeaux','Juventus','Real Madrid']],
    ['Ronaldo Nazário',['PSV','Barça','Inter','Real Madrid','Milan','Corinthians']],
    ['Ronaldinho',['Grêmio','PSG','Barça','Milan']],
    ['Kaká',['São Paulo','Milan','Real Madrid']],
    ['Andrea Pirlo',['Inter','Milan','Juventus']],
    ['Zlatan Ibrahimović',['Ajax','Juventus','Inter','Barça','Milan','PSG','Manchester United']],
    ['Paul Pogba',['Manchester United','Juventus']],
    ['Antoine Griezmann',['Real Sociedad','Atlético','Barça']],
    ['Luis Suárez',['Ajax','Liverpool','Barça','Atlético','Inter Miami']],
    ['Robert Lewandowski',['Dortmund','Bayern','Barça']],
    ['Erling Haaland',['Molde','Salzbourg','Dortmund','Manchester City']],
    ['Jude Bellingham',['Birmingham','Dortmund','Real Madrid']],
    ['Vinícius Júnior',['Flamengo','Real Madrid']],
    ['Mohamed Salah',['Chelsea','Roma','Liverpool']],
    ['Kevin De Bruyne',['Chelsea','Wolfsburg','Manchester City']],
    ['Harry Kane',['Tottenham','Bayern']],
    ['Son Heung-min',['Hambourg','Leverkusen','Tottenham']],
    ['Luka Modrić',['Tottenham','Real Madrid']],
    ['Toni Kroos',['Bayern','Leverkusen','Real Madrid']],
    ['Sergio Ramos',['Séville','Real Madrid','PSG']],
    ['Gerard Piqué',['Manchester United','Barça']],
    ['Thierry Henry',['Monaco','Juventus','Arsenal','Barça']],
    ['Dennis Bergkamp',['Ajax','Inter','Arsenal']],
    ['Patrick Vieira',['Milan','Arsenal','Juventus','Inter','Manchester City']],
    ['Clarence Seedorf',['Ajax','Real Madrid','Inter','Milan']]
  ];
  var CRITERES_DRAFT = [
    ['Un Brésilien',['Ronaldo Nazário','Ronaldinho','Neymar','Vinícius Júnior','Kaká','Romário']],
    ['Un vainqueur de la Ligue des champions',['Zinédine Zidane','Cristiano Ronaldo','Lionel Messi','Luka Modrić','Toni Kroos','Karim Benzema']],
    ['Un champion du monde',['Kylian Mbappé','Lionel Messi','Pelé','Diego Maradona','Zinédine Zidane','Ronaldo Nazário']],
    ['Un gardien légendaire',['Lev Yachine','Iker Casillas','Gianluigi Buffon','Manuel Neuer','Peter Schmeichel','Thibaut Courtois']],
    ['Un défenseur légendaire',['Paolo Maldini','Franz Beckenbauer','Sergio Ramos','Virgil van Dijk','Carles Puyol','Roberto Carlos']],
    ['Un milieu légendaire',['Xavi','Andrés Iniesta','Andrea Pirlo','Luka Modrić','Kevin De Bruyne','Zinédine Zidane']],
    ['Un buteur légendaire',['Cristiano Ronaldo','Lionel Messi','Erling Haaland','Harry Kane','Robert Lewandowski','Gerd Müller']],
    ['Un joueur africain légendaire',['George Weah','Didier Drogba','Samuel Eto’o','Mohamed Salah','Sadio Mané','Yaya Touré']],
    ['Un joueur passé par le Real Madrid',['Cristiano Ronaldo','Zinédine Zidane','Luka Modrić','Karim Benzema','Sergio Ramos','Kylian Mbappé']],
    ['Un joueur passé par le Barça',['Lionel Messi','Ronaldinho','Xavi','Andrés Iniesta','Neymar','Lamine Yamal']],
    ['Un ailier légendaire',['Vinícius Júnior','Mohamed Salah','Arjen Robben','Franck Ribéry','Son Heung-min','Lamine Yamal']]
  ];
  var VALEUR_JEU = { 'Pelé':97,'Diego Maradona':97,'Lionel Messi':98,'Cristiano Ronaldo':97,'Ronaldo Nazário':96,'Zinédine Zidane':95,'Kylian Mbappé':94,'Erling Haaland':93,'Ronaldinho':94,'Xavi':92,'Andrés Iniesta':92,'Luka Modrić':92,'Kevin De Bruyne':91,'Karim Benzema':92,'Neymar':92,'Mohamed Salah':92,'Harry Kane':91,'Robert Lewandowski':92,'Vinícius Júnior':92,'Lamine Yamal':91,'Jude Bellingham':91,'Toni Kroos':90,'Sergio Ramos':90,'Paolo Maldini':93,'Franz Beckenbauer':95,'Lev Yachine':94,'Manuel Neuer':91,'Gianluigi Buffon':92,'Iker Casillas':90,'George Weah':90,'Didier Drogba':89,'Samuel Eto’o':90,'Sadio Mané':88,'Yaya Touré':88,'Kaká':91,'Romário':93,'Gerd Müller':94,'Virgil van Dijk':90,'Carles Puyol':89,'Roberto Carlos':90,'Andrea Pirlo':91,'Thibaut Courtois':90,'Peter Schmeichel':90,'Arjen Robben':90,'Franck Ribéry':89,'Son Heung-min':89 };
  var BUTS_CDM = [ /* buts en Coupe du monde, totaux historiques vérifiés */
    ['Miroslav Klose',16],['Ronaldo Nazário',15],['Gerd Müller',14],['Just Fontaine',13],['Lionel Messi',13],
    ['Kylian Mbappé',12],['Pelé',12],['Cristiano Ronaldo',8],['Neymar',8],['Harry Kane',8],
    ['Thomas Müller',10],['Gary Lineker',10],['Gabriel Batistuta',10],['Teófilo Cubillas',10],['Zinédine Zidane',3],
    ['Diego Maradona',8],['Romário',5],['Ronaldinho',2],['Emmanuel Sanon',1],['Antoine Griezmann',4]
  ];
  var EMOJI_CINE = [
    ['🦁👑','Le Roi Lion'],['🚢🧊💔','Titanic'],['🕷️🧑','Spider-Man'],['🦇🌃','Batman'],['🧙‍♂️💍🌋','Le Seigneur des Anneaux'],
    ['⚡🧙🏰','Harry Potter'],['🦖🏝️','Jurassic Park'],['👽📞🏠','E.T.'],['🤖🚀🌌','Star Wars'],['🐠🔍','Le Monde de Nemo'],
    ['❄️👸⛄','La Reine des Neiges'],['🏴‍☠️⚓💀','Pirates des Caraïbes'],['🕶️💊🐇','Matrix'],['🦸‍♂️🛡️⭐','Captain America'],
    ['🐼🥋','Kung Fu Panda'],['🚗⏰⚡','Retour vers le futur'],['👻🚫','SOS Fantômes'],['🦈🏖️','Les Dents de la mer'],
    ['🎈🤡','Ça'],['🧑‍🚀🌕','Apollo 13'],['🐉⚔️🏰','Game of Thrones'],['🧪👨‍🏫💵','Breaking Bad'],
    ['🦑🎮','Squid Game'],['👧🔦👾','Stranger Things'],['🏴‍☠️👒⚓','One Piece'],['🍥🦊🍜','Naruto'],
    ['🐉🔮💥','Dragon Ball'],['⚔️🧱👹','L’Attaque des Titans'],['🕵️‍♂️🔍🎩','Sherlock Holmes'],['🧛🌕🩸','Dracula']
  ];
  var PIXEL = [
    ['🍿','Pop-corn'],['🎸','Guitare'],['🚀','Fusée'],['🦁','Lion'],['🍕','Pizza'],['⚽','Ballon de football'],
    ['🎮','Manette'],['🦄','Licorne'],['🍦','Glace'],['🚲','Vélo'],['🎩','Chapeau haut-de-forme'],['🐙','Pieuvre'],
    ['🌋','Volcan'],['🎻','Violon'],['🦋','Papillon'],['🍩','Donut'],['🏰','Château'],['🐳','Baleine'],
    ['🎺','Trompette'],['🍓','Fraise']
  ];
  var MOTS_INTERDITS = [
    ['Batman',['Bruce Wayne','Gotham','chauve-souris','Joker','cape']],
    ['Harry Potter',['Poudlard','baguette','sorcier','Voldemort','éclair']],
    ['Michael Jackson',['roi de la pop','moonwalk','Thriller','gant','danse']],
    ['Titanic',['bateau','iceberg','Jack','Rose','naufrage']],
    ['Naruto',['ninja','Konoha','chakra','renard','Hokage']],
    ['Shakira',['Colombie','hanches','Waka Waka','chanteuse','blonde']],
    ['Spider-Man',['araignée','toile','Peter Parker','New York','Marvel']],
    ['Bob Marley',['reggae','Jamaïque','dreadlocks','rasta','One Love']],
    ['Le Roi Lion',['Simba','savane','Mufasa','Hakuna Matata','lion']],
    ['Beyoncé',['Queen B','Destiny’s Child','chanteuse','Halo','diva']],
    ['One Piece',['Luffy','pirate','chapeau de paille','trésor','manga']],
    ['Dragon Ball',['Goku','Saiyan','Kamehameha','boules de cristal','Vegeta']],
    ['Stromae',['Belgique','Alors on danse','Papaoutai','chanteur','Formidable']],
    ['FIFA / Coupe du monde',['football','trophée','quatre ans','finale','pays']],
    ['Netflix',['série','streaming','film','abonnement','rouge']],
    ['Instagram',['photo','story','like','réseau social','filtre']]
  ];
  var INTRUS = [ /* 4 familles de 4 */
    [['Lion','Tigre','Guépard','Léopard'],['Aigle','Faucon','Hibou','Corbeau'],['Requin','Thon','Saumon','Truite'],['Chêne','Pin','Érable','Bambou']],
    [['France','Italie','Espagne','Portugal'],['Japon','Chine','Corée du Sud','Thaïlande'],['Brésil','Argentine','Chili','Pérou'],['Égypte','Maroc','Nigeria','Kenya']],
    [['Guitare','Piano','Violon','Trompette'],['Football','Basket','Tennis','Rugby'],['Pomme','Banane','Mangue','Ananas'],['Rouge','Bleu','Vert','Jaune']],
    [['Batman','Superman','Spider-Man','Iron Man'],['Goku','Naruto','Luffy','Ichigo'],['Messi','Ronaldo','Mbappé','Haaland'],['Beyoncé','Shakira','Rihanna','Adele']],
    [['Mercure','Vénus','Mars','Jupiter'],['Or','Argent','Cuivre','Fer'],['Hiver','Printemps','Été','Automne'],['Lundi','Mardi','Jeudi','Samedi']],
    [['Pizza','Pâtes','Risotto','Tiramisu'],['Sushi','Ramen','Tempura','Mochi'],['Tacos','Burrito','Guacamole','Nachos'],['Croissant','Baguette','Éclair','Macaron']]
  ];
  var UNDERCOVER = [
    ['Chat','Tigre'],['Café','Thé'],['Plage','Piscine'],['Guitare','Violon'],['Football','Basket'],
    ['Cinéma','Théâtre'],['Lune','Soleil'],['Pizza','Burger'],['Avion','Hélicoptère'],['Roi','Président'],
    ['Dragon','Dinosaure'],['Neige','Pluie'],['Livre','Film'],['École','Université'],['Voiture','Moto'],['Mer','Lac']
  ];
  var BOMBES = [
    ['Des super-héros',['batman','superman','spider-man','iron man','hulk','thor','wonder woman','flash','aquaman','black panther','wolverine','deadpool','captain america','doctor strange']],
    ['Des capitales d’Europe',['paris','londres','madrid','rome','berlin','lisbonne','bruxelles','amsterdam','vienne','athènes','dublin','stockholm','oslo','varsovie','prague','budapest']],
    ['Des animaux',['chien','chat','lion','tigre','éléphant','girafe','zèbre','singe','ours','loup','renard','cheval','vache','cochon','poule','canard','poisson','requin','baleine','dauphin']],
    ['Des footballeurs',['messi','ronaldo','mbappé','neymar','haaland','salah','kane','benzema','modrić','vinícius','yamal','bellingham','griezmann','lewandowski','de bruyne']],
    ['Des fruits',['pomme','banane','orange','mangue','ananas','fraise','raisin','pastèque','citron','poire','pêche','kiwi','papaye','avocat','cerise']],
    ['Des chanteurs ou chanteuses',['beyoncé','shakira','rihanna','adele','stromae','aya nakamura','bob marley','michael jackson','drake','eminem','taylor swift','ed sheeran','bruno mars','celine dion']],
    ['Des pays d’Afrique',['sénégal','cameroun','côte d’ivoire','maroc','algérie','tunisie','égypte','nigeria','ghana','kenya','mali','congo','madagascar','éthiopie']],
    ['Des films cultes',['titanic','avatar','matrix','inception','gladiator','le roi lion','jurassic park','harry potter','star wars','avengers','joker','parasite','coco','shrek']],
    ['Des animés',['naruto','one piece','dragon ball','bleach','death note','attack on titan','demon slayer','jujutsu kaisen','hunter x hunter','fullmetal alchemist','pokemon','sailor moon']],
    ['Des couleurs',['rouge','bleu','vert','jaune','orange','violet','rose','noir','blanc','gris','marron','turquoise','doré','argenté']]
  ];

  /* ---------- Connaissance générale v86 : banques faciles vérifiées ---------- */
  var CAPITALES = [
    ['France','Paris'],['Haïti','Port-au-Prince'],['Japon','Tokyo'],['Brésil','Brasilia'],
    ['Canada','Ottawa'],['Australie','Canberra'],['Égypte','Le Caire'],['Italie','Rome'],
    ['Espagne','Madrid'],['Allemagne','Berlin'],['Royaume-Uni','Londres'],['Mexique','Mexico'],
    ['Argentine','Buenos Aires'],['Chine','Pékin'],['Inde','New Delhi'],['Russie','Moscou'],
    ['Turquie','Ankara'],['Maroc','Rabat'],['Sénégal','Dakar'],['Nigeria','Abuja'],
    ['Kenya','Nairobi'],['Afrique du Sud','Pretoria'],['Corée du Sud','Séoul'],['Indonésie','Jakarta'],
    ['Pérou','Lima'],['Chili','Santiago'],['Colombie','Bogota'],['Cuba','La Havane'],
    ['Jamaïque','Kingston'],['République dominicaine','Saint-Domingue'],['Islande','Reykjavik'],['Norvège','Oslo']
  ];
  var PERSONNAGES = [
    ['Marie Curie',['Scientifique','Née en Pologne, carrière en France','Travaux sur la radioactivité','Deux prix Nobel, en physique et en chimie','Le polonium porte le nom de son pays natal']],
    ['Albert Einstein',['Physicien','Né en Allemagne','Théorie de la relativité','Célèbre formule E = mc²','Prix Nobel de physique en 1921']],
    ['Léonard de Vinci',['Artiste et inventeur italien','Né au XVe siècle','A peint la Joconde','A dessiné des machines volantes','Aussi anatomiste et ingénieur']],
    ['Nelson Mandela',['Homme d’État sud-africain','27 ans de prison','A lutté contre l’apartheid','Premier président noir d’Afrique du Sud','Prix Nobel de la paix 1993']],
    ['Toussaint Louverture',['Général et homme politique','Né à Saint-Domingue, actuelle Haïti','Figure de la Révolution haïtienne','A aboli l’esclavage dans la colonie','Mort en France en 1803']],
    ['Jeanne d’Arc',['Héroïne française','Née vers 1412 en Lorraine','A conduit l’armée française à Orléans','Brûlée à Rouen en 1431','Canonisée en 1920']],
    ['Isaac Newton',['Physicien anglais','XVIIe siècle','Loi de la gravitation universelle','La pomme est sa légende la plus célèbre','Aussi mathématicien, co-inventeur du calcul']],
    ['Ada Lovelace',['Mathématicienne anglaise','XIXe siècle','Fille du poète Lord Byron','A écrit le premier programme informatique','Un langage de programmation porte son prénom']],
    ['Louis Pasteur',['Scientifique français','XIXe siècle','Vaccin contre la rage','Pasteurisation du lait','A fondé un institut à son nom à Paris']],
    ['Cléopâtre',['Reine d’Égypte','Dernier pharaon d’Égypte','Parlait plusieurs langues','Liée à Jules César puis Marc Antoine','Morte en 30 avant J.-C.']],
    ['Christophe Colomb',['Navigateur génois','Au service de l’Espagne','Arrivé aux Amériques en 1492','A atteint Hispaniola, île d’Haïti','Cherchait une route vers les Indes']],
    ['Amelia Earhart',['Aviatrice américaine','Première femme à traverser l’Atlantique en solo','Disparue en 1937 dans le Pacifique','Pionnière de l’aviation','Son avion a été retrouvé… jamais, mystère entier']],
    ['Frida Kahlo',['Peintre mexicaine','Autoportraits célèbres','Sourcils emblématiques','Accident de bus à 18 ans','Maison bleue à Coyoacán']],
    ['Wolfgang Amadeus Mozart',['Compositeur autrichien','Enfant prodige','Né à Salzbourg en 1756','Opéras : Les Noces de Figaro, Don Giovanni','Mort à 35 ans à Vienne']],
    ['Katherine Johnson',['Mathématicienne américaine','A travaillé à la NASA','Calculs des trajectoires orbitales','Figure du film Les Figures de l’ombre','Médaille présidentielle de la Liberté en 2015']],
    ['Victor Hugo',['Écrivain français','XIXe siècle','Les Misérables','Notre-Dame de Paris','Exilé à Guernesey sous Napoléon III']]
  ];
  var MOTS_MYSTERE = [
    ['Volcan',['Nature','Montagne qui peut entrer en éruption','Commence par V','6 lettres','Le Vésuve en est un']],
    ['Photosynthèse',['Biologie','Les plantes fabriquent leur nourriture avec la lumière','Commence par P','14 lettres','Elle rejette de l’oxygène']],
    ['Gravité',['Physique','Force qui attire les objets vers la Terre','Commence par G','7 lettres','Newton l’a décrite']],
    ['Équateur',['Géographie','Ligne imaginaire au milieu de la Terre','Commence par É','8 lettres','Il sépare les hémisphères nord et sud']],
    ['Boussole',['Invention','Instrument qui indique le nord','Commence par B','8 lettres','Son aiguille est aimantée']],
    ['Caméléon',['Animal','Reptile qui change de couleur','Commence par C','8 lettres','Sa langue est très longue']],
    ['Télescope',['Invention','Instrument pour observer les étoiles','Commence par T','9 lettres','Hubble en est un, dans l’espace']],
    ['Archipel',['Géographie','Groupe d’îles proches','Commence par A','8 lettres','Les Antilles en forment un']],
    ['Squelette',['Corps humain','Ensemble des os du corps','Commence par S','9 lettres','206 os chez l’adulte']],
    ['Météore',['Espace','Étoile filante quand il traverse l’atmosphère','Commence par M','7 lettres','S’il touche le sol, c’est une météorite']],
    ['Fossile',['Nature','Trace d’un être vivant très ancien dans la roche','Commence par F','7 lettres','Les dinosaures nous en ont laissé']],
    ['Pénicilline',['Médecine','Premier antibiotique célèbre','Commence par P','11 lettres','Découverte par Fleming en 1928']],
    ['Marée',['Nature','Montée et descente de la mer','Commence par M','5 lettres','Causée surtout par la Lune']],
    ['Hibernation',['Animal','Long sommeil d’hiver de certains animaux','Commence par H','11 lettres','L’ours la pratique']],
    ['Alphabet',['Langue','Ensemble des lettres d’une langue','Commence par A','8 lettres','26 lettres en français']],
    ['Boomerang',['Objet','Arme de jet qui revient vers le lanceur','Commence par B','9 lettres','Originaire d’Australie']]
  ];
  var INTRUS_SAVANT = [
    [['France','Italie','Espagne','Portugal'],['Japon','Chine','Corée du Sud','Thaïlande'],['Lion','Tigre','Guépard','Léopard'],['Mercure','Vénus','Mars','Jupiter']],
    [['Or','Argent','Cuivre','Fer'],['Chêne','Pin','Érable','Bambou'],['Requin','Thon','Saumon','Truite'],['Hiver','Printemps','Été','Automne']],
    [['Rouge','Bleu','Vert','Jaune'],['Lundi','Mardi','Jeudi','Samedi'],['Aigle','Faucon','Hibou','Corbeau'],['Nil','Amazone','Mississippi','Danube']],
    [['Piano','Guitare','Violon','Trompette'],['Football','Basket','Tennis','Rugby'],['Pomme','Banane','Mangue','Ananas'],['Paris','Londres','Madrid','Rome']],
    [['Sahara','Gobi','Kalahari','Atacama'],['Everest','Kilimandjaro','Mont Blanc','Fuji'],['Pacifique','Atlantique','Indien','Arctique'],['Cœur','Foie','Poumon','Rein']],
    [['Téléphone','Ordinateur','Télévision','Radio'],['Avion','Train','Bateau','Vélo'],['Chat','Chien','Cheval','Vache'],['École','Hôpital','Musée','Bibliothèque']]
  ];
  var BOMBES_CG = [
    ['Des capitales',['paris','londres','madrid','rome','berlin','lisbonne','bruxelles','amsterdam','vienne','athènes','dublin','stockholm','oslo','varsovie','prague','budapest','tokyo','pékin','le caire','dakar','port-au-prince','mexico','ottawa','canberra']],
    ['Des pays d’Afrique',['sénégal','cameroun','côte d’ivoire','maroc','algérie','tunisie','égypte','nigeria','ghana','kenya','mali','congo','madagascar','éthiopie','angola','zambie']],
    ['Des animaux',['chien','chat','lion','tigre','éléphant','girafe','zèbre','singe','ours','loup','renard','cheval','vache','cochon','poule','canard','poisson','requin','baleine','dauphin']],
    ['Des fruits',['pomme','banane','orange','mangue','ananas','fraise','raisin','pastèque','citron','poire','pêche','kiwi','papaye','avocat','cerise']],
    ['Des planètes et astres',['mercure','vénus','terre','mars','jupiter','saturne','uranus','neptune','lune','soleil','pluton']],
    ['Des inventions',['téléphone','ampoule','avion','voiture','ordinateur','télévision','radio','imprimerie','boussole','télescope','microscope','vélo','train','internet','photographie']],
    ['Des couleurs',['rouge','bleu','vert','jaune','orange','violet','rose','noir','blanc','gris','marron','turquoise','doré','argenté']],
    ['Des métiers',['médecin','professeur','boulanger','pompier','policier','pilote','cuisinier','artiste','fermier','infirmier','journaliste','architecte']]
  ];
  var DUELS_CHIFFRES = [ /* [A, valeurA, B, valeurB, unité] valeurs vérifiées, arrondis annoncés */
    ['Tour Eiffel (antennes)',330,'Statue de la Liberté (socle compris)',93,'m'],
    ['Everest',8849,'Mont Blanc',4808,'m'],
    ['Nil (environ)',6650,'Amazone (environ)',6400,'km'],
    ['Os d’un adulte',206,'Dents d’un adulte',32,''],
    ['Lunes de Jupiter (connues, 2024)',95,'Lunes de Mars',2,''],
    ['Année de la Révolution française',1789,'Année de l’indépendance d’Haïti',1804,''],
    ['Vitesse du son (environ)',343,'Vitesse d’un guépard en pointe (environ)',28,'m/s'],
    ['Profondeur de la fosse des Mariannes (environ)',10935,'Hauteur de l’Everest',8849,'m'],
    ['Pattes d’une araignée',8,'Pattes d’un insecte',6,''],
    ['Joueurs de basket par équipe sur le terrain',5,'Joueurs de volley par équipe sur le terrain',6,''],
    ['Température d’ébullition de l’eau (mer)',100,'Température du corps humain (environ)',37,'°C'],
    ['Superficie de la Russie (environ)',17000000,'Superficie du Canada (environ)',10000000,'km²'],
    ['Année du premier pas sur la Lune',1969,'Année de la chute du mur de Berlin',1989,''],
    ['Cœurs d’une pieuvre',3,'Cœurs d’un humain',1,''],
    ['Minutes dans une journée',1440,'Secondes dans une heure',3600,''],
    ['Âge de la Terre (environ, milliards d’années)',4.5,'Âge du Soleil (environ, milliards d’années)',4.6,'milliards d’années']
  ];
  var LIEUX_MYSTERE = [
    ['Tour Eiffel',['Monument en fer','Inaugurée en 1889','330 m avec antennes','Symbole de Paris','Construite par Gustave Eiffel']],
    ['Pyramides de Gizeh',['Monuments très anciens','En Égypte','Tombeaux de pharaons','La plus grande est celle de Khéops','Près du Caire']],
    ['Grande Muraille de Chine',['Construction immense','Visible sur des milliers de kilomètres','Défense contre les invasions du nord','En Chine','Commencée il y a plus de 2 000 ans']],
    ['Machu Picchu',['Cité en altitude','Dans les Andes','Construite par les Incas','Au Pérou','Redécouverte en 1911']],
    ['Sahara',['Le plus grand désert chaud','En Afrique du Nord','Dunes de sable','Presque aussi grand que les États-Unis','Le Nil le traverse à l’est']],
    ['Everest',['Plus haut sommet du monde','8 849 m','Dans l’Himalaya','Entre le Népal et la Chine','Première ascension en 1953']],
    ['Amazone',['Fleuve immense','En Amérique du Sud','Traverse la plus grande forêt tropicale','Se jette dans l’Atlantique','Débit le plus important du monde']],
    ['Citadelle Laferrière',['Forteresse en montagne','En Haïti','Construite sous Henri Christophe','Près de Milot','Patrimoine mondial de l’UNESCO']],
    ['Colisée',['Amphithéâtre antique','À Rome','Combats de gladiateurs','Construit au Ier siècle','Peut accueillir des dizaines de milliers de spectateurs']],
    ['Taj Mahal',['Mausolée en marbre blanc','En Inde','À Agra','Construit au XVIIe siècle','Symbole d’amour d’un empereur pour son épouse']],
    ['Grand Canyon',['Gorge immense','Aux États-Unis, en Arizona','Creusé par le fleuve Colorado','Roche rouge','Parc national célèbre']],
    ['Antarctique',['Continent glacé','Au pôle Sud','Le plus grand désert du monde','Aucun habitant permanent','Des manchots y vivent']],
    ['Big Ben',['Tour d’horloge','À Londres','Près du Parlement','Son nom est celui de sa cloche','Au bord de la Tamise']],
    ['Statue de la Liberté',['Statue géante','À New York','Cadeau de la France','Inaugurée en 1886','Elle tient une torche']],
    ['Mont Fuji',['Volcan sacré','Au Japon','Symbole du pays','3 776 m','Près de Tokyo']],
    ['Chutes du Niagara',['Chutes d’eau célèbres','Entre les États-Unis et le Canada','Sur la rivière Niagara','Très puissantes','Destination touristique majeure']]
  ];
  var QUIZ_LABO = [
    ['Symbole chimique de l’eau ?', ['CO2','H2O','O2','NaCl'], 1, 'Deux hydrogènes, un oxygène.'],
    ['Symbole chimique du fer ?', ['Fe','Ir','Fr','Pb'], 0, 'Fe, du latin ferrum.'],
    ['Quelle planète est surnommée la planète rouge ?', ['Vénus','Mars','Jupiter','Saturne'], 1, 'À cause de l’oxyde de fer.'],
    ['Quel organe filtre le sang et produit l’urine ?', ['Foie','Rein','Rate','Pancréas'], 1, 'On en a deux.'],
    ['Unité de la force ?', ['Joule','Watt','Newton','Pascal'], 2, 'Du nom d’Isaac Newton.'],
    ['Quel gaz les humains rejettent-ils en respirant ?', ['Oxygène','Dioxyde de carbone','Azote','Hélium'], 1, 'Les plantes l’utilisent ensuite.'],
    ['Combien de planètes dans le système solaire ?', ['7','8','9','10'], 1, 'Pluton est une planète naine depuis 2006.'],
    ['Quel est l’organe le plus grand du corps ?', ['Cœur','Foie','Peau','Poumon'], 2, 'Environ 2 m² chez l’adulte.'],
    ['À quelle température l’eau gèle-t-elle ?', ['0 °C','4 °C','−10 °C','10 °C'], 0, 'Au niveau de la mer.'],
    ['Quel élément chimique porte le symbole O ?', ['Or','Oxygène','Osmium','Argent'], 1, ''],
    ['Qui a formulé la loi de la gravitation ?', ['Galilée','Newton','Einstein','Copernic'], 1, 'Au XVIIe siècle.'],
    ['Quel instrument sert à voir les cellules ?', ['Télescope','Microscope','Périscope','Stéthoscope'], 1, ''],
    ['La lumière du Soleil met environ combien de temps à nous parvenir ?', ['8 secondes','8 minutes','1 heure','1 jour'], 1, 'Environ 8 min 20 s.'],
    ['Quel métal est attiré par un aimant ?', ['Aluminium','Cuivre','Fer','Or'], 2, 'Le fer est ferromagnétique.'],
    ['Combien de chromosomes dans une cellule humaine normale ?', ['23','46','48','64'], 1, '23 paires.'],
    ['Quel est le plus petit os du corps humain ?', ['Étrier (oreille)','Phalange','Rotule','Clavicule'], 0, 'Environ 3 mm.'],
    ['Quelle force nous maintient au sol ?', ['Magnétisme','Friction','Gravité','Pression'], 2, ''],
    ['Le pH d’une solution neutre est… ?', ['0','7','14','1'], 1, 'Comme l’eau pure.'],
    ['Quel animal pond des œufs mais allaite ses petits ?', ['Kangourou','Ornithorynque','Autruche','Chauve-souris'], 1, 'Un mammifère très particulier.'],
    ['Quelle partie de la cellule contient l’ADN ?', ['Noyau','Membrane','Cytoplasme','Ribosome'], 0, 'Chez les cellules eucaryotes.']
  ];
  var EMOJI_HISTOIRE = [
    ['🗼🇫🇷🎉','Tour Eiffel'],['🚀🌕👨‍🚀','Premier pas sur la Lune'],['🧱🇩🇪💥','Chute du mur de Berlin'],
    ['✈️👬🇺🇸','Premier vol des frères Wright'],['🇭🇹⛓️💥','Indépendance d’Haïti'],['🍎🌳💡','Gravité de Newton'],
    ['💡🔌🏠','Ampoule électrique'],['📞☎️👂','Téléphone'],['🚢🧊🇬🇧','Naufrage du Titanic'],
    ['🏺🇪🇬👑','Pyramides d’Égypte'],['🖨️📚🇩🇪','Imprimerie de Gutenberg'],['🌍⛵🇪🇸','Voyage de Christophe Colomb'],
    ['💉🦠🏆','Vaccin'],['🧬🔬👩‍🔬','ADN'],['🏰🇭🇹⛰️','Citadelle Laferrière'],
    ['🎨🖼️😊','La Joconde'],['⚡🪁🌩️','Paratonnerre de Franklin'],['🚂💨🛤️','Train à vapeur'],
    ['📻🎙️🌍','Radio'],['💻🌐🔗','World Wide Web']
  ];
  var GRAND_TRI = [ /* [élément, catégorie] — 12 par paire de catégories */
    ['Chien','Vivant'],['Pierre','Non vivant'],['Arbre','Vivant'],['Voiture','Non vivant'],
    ['Poisson','Vivant'],['Sable','Non vivant'],['Oiseau','Vivant'],['Plastique','Non vivant'],
    ['Champignon','Vivant'],['Verre','Non vivant'],['Bactérie','Vivant'],['Fer','Non vivant'],
    ['Rivière','Naturel'],['Pont','Artificiel'],['Montagne','Naturel'],['Immeuble','Artificiel'],
    ['Forêt','Naturel'],['Autoroute','Artificiel'],['Océan','Naturel'],['Barrage','Artificiel'],
    ['Volcan','Naturel'],['Tunnel','Artificiel'],['Désert','Naturel'],['Port','Artificiel'],
    ['France','Europe'],['Japon','Hors Europe'],['Italie','Europe'],['Brésil','Hors Europe'],
    ['Espagne','Europe'],['Canada','Hors Europe'],['Allemagne','Europe'],['Égypte','Hors Europe'],
    ['Portugal','Europe'],['Mexique','Hors Europe'],['Grèce','Europe'],['Inde','Hors Europe'],
    ['Imprimerie de Gutenberg (vers 1450)','Avant 1900'],['Premier iPhone (2007)','Après 1900'],
    ['Tour Eiffel (1889)','Avant 1900'],['Premier pas sur la Lune (1969)','Après 1900'],
    ['Indépendance d’Haïti (1804)','Avant 1900'],['Chute du mur de Berlin (1989)','Après 1900'],
    ['Train à vapeur commercial (1825)','Avant 1900'],['World Wide Web (1989-1991)','Après 1900'],
    ['Canal de Suez (1869)','Avant 1900'],['Premier satellite Spoutnik (1957)','Après 1900'],
    ['Révolution française (1789)','Avant 1900'],['Lancement de Facebook (2004)','Après 1900'],
    ['Lion','Animal'],['Chêne','Végétal'],['Aigle','Animal'],['Rose','Végétal'],
    ['Requin','Animal'],['Bambou','Végétal'],['Grenouille','Animal'],['Cactus','Végétal'],
    ['Cheval','Animal'],['Tournesol','Végétal'],['Papillon','Animal'],['Manguier','Végétal'],
    ['Microscope','Science'],['Smartphone','Technologie'],['Télescope','Science'],['Ordinateur','Technologie'],
    ['Vaccin','Science'],['Internet','Technologie'],['ADN','Science'],['Robot','Technologie'],
    ['Gravité','Science'],['Avion','Technologie'],['Photosynthèse','Science'],['Satellite','Technologie']
  ];
  var MOTS_INTERDITS_SAVANT = [
    ['Volcan',['lave','éruption','montagne','cratère','magma']],
    ['Photosynthèse',['plante','lumière','oxygène','feuille','soleil']],
    ['Pyramide',['Égypte','pharaon','triangle','tombeau','Gizeh']],
    ['Boussole',['nord','aiguille','aimant','direction','orientation']],
    ['Caméléon',['couleur','reptile','langue','camouflage','yeux']],
    ['Télescope',['étoiles','espace','lentille','astronomie','planète']],
    ['Sahara',['désert','sable','Afrique','dune','chaud']],
    ['Citadelle Laferrière',['Haïti','forteresse','Christophe','Milot','montagne']],
    ['Gravité',['Newton','pomme','attraction','Terre','tomber']],
    ['Baleine',['océan','mammifère','géant','nage','plancton']],
    ['Équateur',['ligne','Terre','hémisphère','milieu','latitude']],
    ['Vaccin',['maladie','piqûre','immunité','virus','Pasteur']],
    ['Archipel',['îles','groupe','mer','Antilles','océan']],
    ['Météore',['étoile filante','ciel','atmosphère','roche','espace']],
    ['Fossile',['dinosaure','roche','ancien','trace','os']],
    ['Marée',['mer','Lune','montée','plage','océan']]
  ];

  /* ---------- Utilitaires purs (testés) ---------- */
  function melanger(a, rnd) {
    a = a.slice(); rnd = rnd || Math.random;
    for (var i = a.length - 1; i > 0; i--) { var j = Math.floor(rnd() * (i + 1)); var t = a[i]; a[i] = a[j]; a[j] = t; }
    return a;
  }
  function norm(s) {
    return String(s || '').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '')
      .replace(/[^a-z0-9 ]/g, ' ').replace(/\s+/g, ' ').trim();
  }
  function reponseOk(saisie, attendu) {
    var a = norm(saisie), b = norm(attendu);
    if (!a) return false;
    if (a === b || b.indexOf(a) >= 0 && a.length >= 4) return true;
    /* Tolérance fautes : distance d’édition ≤ 2 pour les titres longs. */
    if (Math.abs(a.length - b.length) > 2) return false;
    var d = []; for (var i = 0; i <= a.length; i++) d[i] = [i];
    for (var j = 0; j <= b.length; j++) d[0][j] = j;
    for (i = 1; i <= a.length; i++) for (j = 1; j <= b.length; j++)
      d[i][j] = Math.min(d[i-1][j]+1, d[i][j-1]+1, d[i-1][j-1] + (a[i-1] === b[j-1] ? 0 : 1));
    return d[a.length][b.length] <= 2;
  }
  var POINTS_CIBLE = [100, 80, 60, 40, 20];
  function pointsCible(indice) { return POINTS_CIBLE[Math.max(0, Math.min(4, indice))]; }
  function pointsGeo(dist) { return Math.max(0, Math.round(1000 - dist * 22)); }
  /* v90 — barèmes officiels Connaissance générale (purs, testés) */
  function distanceKm(lat1, lon1, lat2, lon2) {
    var R = 6371, rad = Math.PI / 180;
    var dLat = (lat2 - lat1) * rad, dLon = (lon2 - lon1) * rad;
    var a = Math.sin(dLat / 2) * Math.sin(dLat / 2) +
      Math.cos(lat1 * rad) * Math.cos(lat2 * rad) * Math.sin(dLon / 2) * Math.sin(dLon / 2);
    return 2 * R * Math.asin(Math.min(1, Math.sqrt(a)));
  }
  function pointsGeoKm(km) {
    return km <= 50 ? 100 : km <= 200 ? 80 : km <= 500 ? 60 :
      km <= 1000 ? 40 : km <= 2500 ? 20 : 0;
  }
  function bonusEcart(estime, reel) {
    var d = Math.abs(estime - reel);
    return d <= 1 ? 40 : d <= 5 ? 25 : d <= 10 ? 10 : 0;
  }
  /* Soirée : points de classement 5/3/2/1, partagés en cas d'égalité. */
  function pointsSoiree(scores) {
    var bareme = [5, 3, 2, 1];
    var ordre = scores.map(function (v, i) { return i; })
      .sort(function (a, b) { return scores[b] - scores[a]; });
    var pts = scores.map(function () { return 0; });
    var i = 0;
    while (i < ordre.length) {
      var j = i;
      while (j + 1 < ordre.length && scores[ordre[j + 1]] === scores[ordre[i]]) j++;
      var somme = 0;
      for (var k = i; k <= j; k++) somme += bareme[k] || 0;
      for (var m = i; m <= j; m++) pts[ordre[m]] = somme / (j - i + 1);
      i = j + 1;
    }
    return pts;
  }
  /* Conquête : grille 4x3, voisins orthogonaux réels. */
  function voisinsTerritoire(i) {
    var x = i % 4, y = Math.floor(i / 4), v = [];
    if (x > 0) v.push(i - 1); if (x < 3) v.push(i + 1);
    if (y > 0) v.push(i - 4); if (y < 2) v.push(i + 4);
    return v;
  }
  function classement(scores) {
    return scores.map(function (s, i) { return { joueur: i, score: s }; })
      .sort(function (a, b) { return b.score - a.score; });
  }
  function chaineValide(joueur, precedent, dejaVus) {
    var j = CHAINE.filter(function (c) { return norm(c[0]) === norm(joueur); })[0];
    var p = CHAINE.filter(function (c) { return norm(c[0]) === norm(precedent); })[0];
    if (!j || !p) return { ok: false, raison: 'inconnu' };
    if (dejaVus.map(norm).indexOf(norm(joueur)) >= 0) return { ok: false, raison: 'repetition' };
    var commun = j[1].filter(function (c) { return p[1].indexOf(c) >= 0; });
    return commun.length ? { ok: true, club: commun[0] } : { ok: false, raison: 'aucun-club-commun' };
  }
  function bombeValide(saisie, categorie, dejaDits) {
    var ok = categorie[1].some(function (v) { return reponseOk(saisie, v); });
    if (!ok) return { ok: false, raison: 'hors-liste' };
    if (dejaDits.map(norm).indexOf(norm(saisie)) >= 0) return { ok: false, raison: 'repetition' };
    return { ok: true };
  }
  function intrusFamille(grille, choix) {
    /* choix = 4 noms ; vrai si même famille. */
    return grille.some(function (fam) {
      return choix.every(function (c) { return fam.indexOf(c) >= 0; });
    });
  }

  /* ---------- Interface ---------- */
  var S = null; /* session */
  var minuteurs = [];
  function apres(ms, fn) { var t = setTimeout(fn, ms); minuteurs.push(t); return t; }
  function intervalle(ms, fn) { var t = setInterval(fn, ms); minuteurs.push(t); return t; }
  function nettoyerMinuteurs() {
    minuteurs.forEach(function (t) { clearTimeout(t); clearInterval(t); });
    minuteurs = [];
  }
  /* Point d'entrée unique des scores : aucun point en double, stats de fin. */
  function pts(joueur, delta, bon) {
    S.scores[joueur] += delta;
    if (S.stats && S.stats[joueur]) {
      if (delta > 0) S.stats[joueur].gagnes += delta;
      if (delta < 0) S.stats[joueur].perdus += -delta;
      if (bon === true) S.stats[joueur].bonnes++;
      if (bon === false) S.stats[joueur].mauvaises++;
    }
  }
  function nouvellesStats() {
    return S.joueurs.map(function () { return { bonnes: 0, mauvaises: 0, gagnes: 0, perdus: 0 }; });
  }

  /* ---------- Spark : bot natif dans tous les mini-jeux ----------
     S.bots = { indexJoueur: 'normal'|'expert'|'dieu' }.
     Décisions via global.EMOVIE_BOT_SUPERI (bot-superi.js) quand il
     est chargé ; secours local identique sinon, pour que Spark
     reste jouable même si le script du bot n'a pas encore chargé.
     Dieu : quasi parfait et éclair · Expert : très fort ·
     Normal : fort mais lent et faillible. Aucun faux bot : chaque
     moteur ci-dessous fait jouer Spark par ses vraies actions,
     et ses choix secrets ne sont jamais affichés à l'écran. */
  var NIVEAUX_BOT_SECOURS = {
    normal: { id:'normal', nom:'Normal', icone:'🟢', precision:0.68,
      delaiMin:1100, delaiMax:2400, erreurEstimation:0.30, agressivite:0.55 },
    expert: { id:'expert', nom:'Expert', icone:'🟠', precision:0.88,
      delaiMin:800, delaiMax:1700, erreurEstimation:0.10, agressivite:0.85 },
    dieu: { id:'dieu', nom:'Dieu', icone:'👑', precision:0.98,
      delaiMin:500, delaiMax:1200, erreurEstimation:0.03, agressivite:1 }
  };
  function botApi() { return global.EMOVIE_BOT_SUPERI || null; }
  function niveauxBot() {
    var B = botApi();
    return (B && B.NIVEAUX) || NIVEAUX_BOT_SECOURS;
  }
  function niveauBotDe(i) { return (S && S.bots) ? S.bots[i] : null; }
  /* Cerveau du pote qui joue : Spark (Claude) ou Werd (GPT). */
  function avecBotJoueur(i, fn) {
    var B = botApi();
    if (B && B.avecBot && S && S.joueurs)
      return B.avecBot(S.joueurs[i], fn);
    return fn();
  }
  function estBot(i) { return !!niveauBotDe(i); }
  function infoBot(i) {
    var niv = niveauxBot();
    return niv[niveauBotDe(i)] || niv.normal;
  }
  function choixNiveauBot() {
    var B = botApi();
    if (B && B.choixNiveau) return B.choixNiveau();
    try {
      var memo = JSON.parse(global.localStorage.getItem('emovie-superi-choix') || 'null');
      if (memo && niveauxBot()[memo.niveau]) return memo.niveau;
    } catch (e) {}
    return 'normal';
  }
  function sauverNiveauBot(id) {
    var B = botApi();
    if (B && B.sauverNiveau) { B.sauverNiveau(id); return; }
    try { global.localStorage.setItem('emovie-superi-choix',
      JSON.stringify({ niveau: id })); } catch (e) {}
  }
  function delaiBot(i, facteur) {
    var B = botApi(), niv = niveauBotDe(i) || 'normal', d;
    if (B && B.delai) d = avecBotJoueur(i, function () { return B.delai(niv); });
    else { var n = infoBot(i);
      d = n.delaiMin + Math.random() * (n.delaiMax - n.delaiMin); }
    return Math.max(120, Math.round(d * (facteur || 1)));
  }
  /* Le bot sait-il ? facteur < 1 = connaissance partielle (ex. indice
     encore flou), > 1 plafonné à la précision du niveau. */
  function saitBot(i, facteur) {
    var p = infoBot(i).precision * (facteur == null ? 1 : facteur);
    if (facteur == null) {
      var B = botApi();
      if (B && B.sait) return avecBotJoueur(i, function () {
        return B.sait(niveauBotDe(i) || 'normal'); });
    }
    return Math.random() < Math.min(0.999, p);
  }
  function choixBot(i, nbOptions, indexCorrect, cle) {
    var B = botApi(), niv = niveauBotDe(i) || 'normal';
    if (B && B.choisir) return avecBotJoueur(i, function () {
      return B.choisir(niv, nbOptions, indexCorrect,
        null, cle != null ? { graine: (S && S._debutXp) || 'mj',
          cle: cle + '-' + i } : null);
    });
    if (nbOptions <= 1 || saitBot(i)) return indexCorrect;
    var faux = [];
    for (var k = 0; k < nbOptions; k++) if (k !== indexCorrect) faux.push(k);
    return faux[Math.floor(Math.random() * faux.length)];
  }
  function meilleurBot(i, options, scoreFn) {
    if (!options || !options.length) return null;
    var B = botApi(), niv = niveauBotDe(i) || 'normal';
    /* Cerveau v1.0.49 : softmax sur le regret normalisé, erreurs
       bornées par niveau (Dieu quasi argmax, jamais absurde). */
    if (B && B.meilleur) return avecBotJoueur(i, function () {
      return B.meilleur(niv, options, scoreFn); });
    var notes = options.map(function (o, k) {
      var sc = 0; try { sc = scoreFn(o, k) || 0; } catch (e) {}
      return { o: o, sc: sc };
    }).sort(function (x, y) { return y.sc - x.sc; });
    return notes[0].o;
  }
  function estimerBot(i, vraieValeur, cle) {
    var B = botApi(), niv = niveauBotDe(i) || 'normal';
    if (B && B.estimer) return avecBotJoueur(i, function () {
      return B.estimer(niv, vraieValeur, null,
        cle != null ? { graine: (S && S._debutXp) || 'mj',
          cle: cle + '-' + i } : null);
    });
    var ecart = (Math.random() * 2 - 1) * infoBot(i).erreurEstimation;
    var v = vraieValeur * (1 + ecart);
    return Math.abs(vraieValeur) >= 100 ? Math.round(v) :
      Math.round(v * 10) / 10;
  }
  function hasardBot(liste) {
    return liste && liste.length
      ? liste[Math.floor(Math.random() * liste.length)] : null;
  }
  /* Action différée du bot : annulée si l'écran change (montrer
     nettoie les minuteurs) ou si la partie est fermée. */
  function botApres(i, fn, facteur) {
    return apres(delaiBot(i, facteur), function () {
      if (S && estBot(i)) fn();
    });
  }
  /* Écran d'attente sans aucun secret : remplace le passe-l'appareil
     et les écrans de choix secret quand c'est Spark qui joue. */
  function botReflechit(i, texte, suite, facteur) {
    var n = infoBot(i);
    montrer('<div class="mj-secret"><div class="mj-gros">🤖</div>' +
      '<h2>' + esc(S.joueurs[i]) + ' réfléchit…</h2>' +
      '<p class="mj-note">' + n.icone + ' Niveau ' + n.nom +
      (texte ? ' · ' + esc(texte) : '') + '</p></div>');
    apres(delaiBot(i, facteur), function () { if (S) suite(); });
  }
  /* Tour public du bot : l'écran du jeu reste visible (aucun secret),
     mais les contrôles sont verrouillés le temps qu'il joue, pour
     que personne ne joue à sa place. */
  function verrouillerPourBot(d, i, selecteurs) {
    d.querySelectorAll(selecteurs).forEach(function (b) { b.disabled = true; });
    var note = document.createElement('p');
    note.className = 'mj-note mj-bot-note';
    note.textContent = '🤖 ' + S.joueurs[i] + ' (' + infoBot(i).nom +
      ') réfléchit…';
    var zone = d.querySelector('#mj-msg');
    if (zone && !zone.innerHTML) zone.appendChild(note);
    else { var wrap = d.querySelector('.mj-wrap');
      if (wrap) wrap.appendChild(note); }
  }
  /* Course au buzzer : chaque bot programme son buzz ; le garde
     (peut) annule si un humain a buzzé entre-temps ou si la manche
     est résolue. Le premier buzz gagne, comme entre humains. */
  function programmerBuzzBots(indices, peut, buzz, info) {
    indices.forEach(function (i) {
      if (!estBot(i)) return;
      var niv = niveauBotDe(i) || 'normal', facteur = 1;
      var B = botApi();
      if (info && B && B.cerveau) {
        /* Croyance stable pour cette question : Spark ne buzze
           que s'il sait ou hésite (Normal bluffe 8 % du temps). */
        var cr = avecBotJoueur(i, function () {
          return B.cerveau.croire(niv, {
            graine: (S && S._debutXp) || 'mj',
            cle: info.cle + '-' + i, nbOptions: info.nbOptions,
            indexCorrect: info.indexCorrect });
        });
        if (cr.etat === 'ignore' &&
            !(niv === 'normal' && Math.random() < 0.08)) return;
        if (cr.etat === 'hesite') facteur = 1.7;
      } else if (!saitBot(i) &&
          !(niv === 'normal' && Math.random() < 0.08)) {
        return; /* il ne sait pas : pas de buzz aveugle */
      }
      botApres(i, function () { if (peut(i)) buzz(i); }, facteur);
    });
  }
  /* Indices écrits de Spark maître des indices (Mot Interdit) :
     aucun ne contient le mot ni un mot interdit (vérifié par les
     tests) ; du plus vague au plus précis. */
  var INDICES_MOT_BOT = {
    'Batman': ['Héros de bande dessinée qui agit la nuit',
      'Il protège sa ville avec des gadgets, sans super-pouvoir',
      'Costume noir, oreilles pointues, il sort quand il fait sombre'],
    'Harry Potter': ['Jeune héros d’une saga de livres et de films',
      'Il porte des lunettes rondes et va dans une école très spéciale',
      'Son histoire commence quand il découvre qu’il n’est pas un enfant ordinaire'],
    'Michael Jackson': ['Chanteur américain devenu une légende mondiale',
      'Ses clips ont révolutionné la musique pop',
      'Il a commencé enfant, avec ses frères'],
    'Titanic': ['Film culte de 1997, grande histoire d’amour',
      'Un paquebot géant, une traversée qui tourne mal',
      'La chanson du film est devenue mondiale'],
    'Naruto': ['Héros d’animé blond qui rêve de devenir le plus fort de son village',
      'Il porte souvent une tenue orange',
      'Il ne renonce jamais, c’est sa devise'],
    'Shakira': ['Artiste latino très connue dans le monde entier',
      'Elle chante en espagnol et en anglais',
      'Un de ses tubes a marqué une Coupe du monde'],
    'Spider-Man': ['Héros de bande dessinée qui se balance entre les immeubles',
      'Un adolescent ordinaire devenu héros après une morsure',
      'Costume rouge et bleu, masque intégral'],
    'Bob Marley': ['Musicien des Caraïbes devenu un symbole mondial de paix',
      'Ses chansons parlent de liberté et d’unité',
      'Il jouait de la guitare avec son groupe, les Wailers'],
    'Le Roi Lion': ['Film d’animation Disney très célèbre',
      'Un jeune prince doit reprendre sa place après un drame familial',
      'Les animaux de la brousse chantent dans ce film'],
    'Beyoncé': ['Artiste américaine, ancienne membre d’un groupe de filles',
      'Ses concerts sont de grands spectacles',
      'Elle a sorti un album visuel très célèbre'],
    'One Piece': ['Série d’aventure sur les mers, très longue',
      'Un équipage navigue d’île en île',
      'Le héros a le corps élastique'],
    'Dragon Ball': ['Animé de combats très célèbre',
      'Les héros s’entraînent et deviennent toujours plus forts',
      'On y lance des attaques d’énergie spectaculaires'],
    'Stromae': ['Artiste francophone au style très reconnaissable',
      'Ses textes parlent de la vie moderne avec ironie',
      'Il a fait une longue pause avant de revenir avec un album'],
    'FIFA / Coupe du monde': ['Grande compétition sportive entre nations',
      'Elle revient à intervalle régulier, l’été ou l’hiver',
      'Des milliards de spectateurs la regardent'],
    'Netflix': ['Plateforme de vidéo à la demande',
      'On y regarde des contenus en ligne, sur téléphone ou télé',
      'Son logo est une grande lettre sur fond sombre'],
    'Instagram': ['Application de partage d’images',
      'On y suit des comptes et on y publie des moments de sa journée',
      'Elle appartient au même groupe que Facebook'],
    'Volcan': ['Relief qui peut projeter de la roche en fusion',
      'Certains sont endormis, d’autres actifs',
      'On en trouve beaucoup autour du Pacifique'],
    'Photosynthèse': ['Processus qui nourrit les végétaux',
      'Il produit l’air que nous respirons',
      'Il se passe dans les parties vertes des végétaux'],
    'Pyramide': ['Monument géométrique à base carrée',
      'Certaines sont très anciennes et immenses',
      'On en trouve aussi en Amérique latine'],
    'Boussole': ['Instrument utilisé par les voyageurs et les marins',
      'Il aide à ne pas se perdre en forêt ou en mer',
      'Son invention vient de Chine'],
    'Caméléon': ['Animal qui se fond dans son décor',
      'Il regarde dans deux sens à la fois',
      'Il attrape les insectes de très loin'],
    'Télescope': ['Instrument pour regarder très loin dans le ciel',
      'Galilée en a utilisé un célèbre',
      'Certains sont en orbite autour de la Terre'],
    'Sahara': ['Immense étendue aride, presque aussi grande que les États-Unis',
      'Il y pleut très rarement',
      'Des caravanes le traversaient autrefois'],
    'Citadelle Laferrière': ['Immense construction militaire en altitude',
      'Elle domine la plaine du Nord',
      'Patrimoine mondial de l’UNESCO'],
    'Gravité': ['Force invisible qui nous maintient au sol',
      'Elle fait tourner la Lune autour de nous',
      'Sans elle, tout flotterait'],
    'Baleine': ['Plus grand animal de la planète',
      'Elle respire à la surface puis plonge longtemps',
      'Son chant traverse de grandes distances sous l’eau'],
    'Équateur': ['Repère imaginaire qui fait le tour du globe',
      'Il y fait chaud presque toute l’année',
      'Le jour et la nuit y durent presque pareil'],
    'Vaccin': ['Protection médicale contre certaines infections',
      'Il apprend au corps à se défendre',
      'On le reçoit souvent dès l’enfance'],
    'Archipel': ['Ensemble de terres entourées d’eau',
      'Les Maldives en sont un exemple',
      'On y voyage souvent en bateau'],
    'Météore': ['Phénomène lumineux de la nuit',
      'On fait un vœu quand on en voit un',
      'C’est un petit corps qui brûle en entrant dans l’air'],
    'Fossile': ['Reste très vieux conservé dans la pierre',
      'Les paléontologues les étudient',
      'On en trouve dans les couches du sol'],
    'Marée': ['Mouvement régulier du niveau de l’eau sur les côtes',
      'Elle monte puis descend, environ deux fois par jour',
      'Les pêcheurs consultent ses horaires']
  };
  /* Indice d’Undercover de Spark : décrit son mot sans le dire. */
  var INDICES_UNDERCOVER_BOT = {
    'Chat': 'Animal domestique qui miaule',
    'Tigre': 'Grand félin rayé, très dangereux',
    'Café': 'Boisson chaude du matin, bien corsée',
    'Thé': 'On le boit chaud, souvent avec du miel',
    'Plage': 'Sable, serviette et baignade',
    'Piscine': 'On y nage, mais sans vagues',
    'Guitare': 'Instrument à six cordes',
    'Violon': 'Instrument à archet, très aigu',
    'Football': 'Sport collectif au ballon rond',
    'Basket': 'On y marque dans un panier en hauteur',
    'Cinéma': 'Grande salle, écran géant, pop-corn',
    'Théâtre': 'Des acteurs jouent en direct sur scène',
    'Lune': 'Elle brille la nuit dans le ciel',
    'Soleil': 'Il nous éclaire et nous chauffe le jour',
    'Pizza': 'Plat italien rond, pâte et fromage',
    'Burger': 'Sandwich chaud avec un steak dedans',
    'Avion': 'Il vole très haut avec des passagers',
    'Hélicoptère': 'Il décolle à la verticale, avec des pales',
    'Roi': 'Il porte une couronne et règne',
    'Président': 'Il dirige un pays, élu pour un mandat',
    'Dragon': 'Créature légendaire qui crache du feu',
    'Dinosaure': 'Animal préhistorique disparu',
    'Neige': 'Blanche et froide, elle tombe en hiver',
    'Pluie': 'Elle tombe du ciel et mouille tout',
    'Livre': 'On tourne ses pages pour lire',
    'Film': 'On le regarde sur un écran',
    'École': 'Les enfants y apprennent à lire',
    'Université': 'On y étudie après le bac',
    'Voiture': 'Quatre roues, on conduit sur la route',
    'Moto': 'Deux roues et un casque',
    'Mer': 'Grande étendue d’eau salée',
    'Lac': 'Eau douce entourée de terres'
  };
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
    return { '&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;' }[c]; }); }
  function el() { return document.getElementById('mj20'); }
  function montrer(html) {
    nettoyerMinuteurs();
    if (window.fermerAutresEcrans) window.fermerAutresEcrans('mj20');
    document.querySelectorAll('#mj20').forEach(function (x, i) { if (i) x.remove(); });
    var d = el();
    if (!d) {
      d = document.createElement('section'); d.id = 'mj20';
      d.setAttribute('aria-label', 'Mini-jeux');
      document.body.appendChild(d);
      var st = document.createElement('style');
      st.textContent = '#mj20{position:fixed;inset:0;z-index:120;overflow:auto;background:linear-gradient(180deg,#0B0B0B,#171717);color:#FFFFFF;padding:18px 14px 90px;font-family:inherit}' +
        '#mj20 .mj-wrap{max-width:760px;margin:0 auto}#mj20 h2{font-size:28px;margin:8px 0}#mj20 h3{margin:6px 0}' +
        '#mj20 .mj-cartes{display:grid;grid-template-columns:repeat(auto-fill,minmax(150px,1fr));gap:10px;margin:14px 0}' +
        '#mj20 .mj-carte{background:rgba(255,255,255,.07);border:1px solid rgba(255,255,255,.16);border-radius:18px;padding:14px;text-align:left;color:inherit;cursor:pointer;min-height:118px}' +
        '#mj20 .mj-carte b{display:block;font-size:16px;margin:6px 0 4px}#mj20 .mj-carte small{opacity:.82;line-height:1.35;display:block}' +
        '#mj20 .mj-ic{font-size:30px}#mj20 .mj-btn{display:inline-block;border:0;border-radius:999px;padding:13px 20px;margin:6px 6px 6px 0;font-weight:900;font-size:16px;cursor:pointer;background:linear-gradient(135deg,#F59E0B,#EC4899);color:#fff;min-height:50px}' +
        '#mj20 .mj-btn.alt{background:rgba(255,255,255,.12);border:1px solid rgba(255,255,255,.3)}' +
        '#mj20 .mj-btn:disabled{opacity:.45}#mj20 .mj-choix{display:grid;gap:10px;margin:14px 0}' +
        '#mj20 .mj-choix button,#mj20 .mj-puce{padding:15px;border-radius:16px;border:1px solid rgba(255,255,255,.25);background:rgba(255,255,255,.08);color:inherit;font-size:17px;font-weight:700;cursor:pointer;text-align:left;min-height:54px}' +
        '#mj20 .mj-choix button.bon{background:#166534}#mj20 .mj-choix button.mauvais{background:#991B1B}' +
        '#mj20 input,#mj20 select{width:100%;padding:14px;border-radius:14px;border:1px solid rgba(255,255,255,.3);background:rgba(0,0,0,.35);color:#fff;font-size:17px;margin:6px 0;box-sizing:border-box}' +
        '#mj20 .mj-scores{display:flex;flex-wrap:wrap;gap:8px;margin:10px 0}#mj20 .mj-scores span{background:rgba(255,255,255,.1);border-radius:999px;padding:7px 12px;font-weight:800}' +
        '#mj20 .mj-scores span.actif{outline:2px solid #F59E0B}#mj20 .mj-question{font-size:22px;font-weight:800;line-height:1.35;margin:16px 0}' +
        '#mj20 .mj-buzz{display:grid;grid-template-columns:1fr 1fr;gap:12px;margin:16px 0}' +
        '#mj20 .mj-buzz button{min-height:120px;border-radius:22px;border:0;font-size:20px;font-weight:900;color:#fff;cursor:pointer}' +
        '#mj20 .mj-buzz button:nth-child(1){background:linear-gradient(135deg,#2563EB,#D90429)}#mj20 .mj-buzz button:nth-child(2){background:linear-gradient(135deg,#DC2626,#F59E0B)}' +
        '#mj20 .mj-buzz button:disabled{opacity:.4}#mj20 .mj-carte-map{position:relative;height:300px;border-radius:20px;background:radial-gradient(circle at 30% 35%,#14532D 0 12%,transparent 13%),radial-gradient(circle at 55% 30%,#14532D 0 14%,transparent 15%),radial-gradient(circle at 72% 62%,#14532D 0 10%,transparent 11%),linear-gradient(180deg,#0C4A6E,#082F49);cursor:crosshair;overflow:hidden}' +
        '#mj20 .mj-pin{position:absolute;transform:translate(-50%,-100%);font-size:24px;pointer-events:none}' +
        '#mj20 .mj-grille16{display:grid;grid-template-columns:repeat(4,1fr);gap:8px;margin:14px 0}' +
        '#mj20 .mj-grille16 button{padding:12px 4px;border-radius:14px;border:1px solid rgba(255,255,255,.25);background:rgba(255,255,255,.08);color:inherit;font-weight:700;cursor:pointer;min-height:58px}' +
        '#mj20 .mj-grille16 button.sel{outline:3px solid #F59E0B}#mj20 .mj-grille16 button.trouve{background:#166534;opacity:.75}' +
        '#mj20 .mj-secret{text-align:center;padding:40px 10px}#mj20 .mj-gros{font-size:64px;text-align:center;margin:20px 0;letter-spacing:6px}' +
        '#mj20 .mj-note{opacity:.85;line-height:1.45}#mj20 .mj-territoires{display:grid;grid-template-columns:repeat(4,1fr);gap:8px;margin:14px 0}' +
        '#mj20 .mj-territoires div{padding:14px 4px;text-align:center;border-radius:14px;background:rgba(255,255,255,.08);font-weight:800}' +
        '#mj20 .mj-indices{display:grid;gap:10px;margin:14px 0}' +
        '#mj20 .mj-indice{padding:16px;border-radius:18px;background:linear-gradient(135deg,rgba(245,158,11,.22),rgba(236,72,153,.18));border:1px solid rgba(245,158,11,.55);font-size:19px;font-weight:800;animation:mjFlip .45s ease}' +
        '#mj20 .mj-indice.verrou{opacity:.45;background:rgba(255,255,255,.06);border-color:rgba(255,255,255,.18);text-align:center}' +
        '@keyframes mjFlip{from{transform:rotateX(70deg);opacity:0}to{transform:none;opacity:1}}' +
        '#mj20 .mj-cible-pts{font-size:26px;font-weight:900;color:#FBBF24}' +
        '#mj20 .mj-chrono{height:10px;border-radius:999px;background:rgba(255,255,255,.15);overflow:hidden;margin:10px 0}' +
        '#mj20 .mj-chrono i{display:block;height:100%;width:100%;transform-origin:left center;background:linear-gradient(90deg,#F59E0B,#EC4899);transition:transform 1s linear}' +
        /* v88 animations premium : transform + opacity uniquement */
        '#mj20 .mj-wrap{animation:mjMonte .32s cubic-bezier(.22,1,.36,1) both}' +
        '#mj20 h2{animation:mjMonte .3s cubic-bezier(.22,1,.36,1) both}' +
        '@keyframes mjMonte{from{opacity:0;transform:translateY(14px)}to{opacity:1;transform:none}}' +
        '@keyframes mjPop{0%{opacity:0;transform:scale(.92)}60%{opacity:1;transform:scale(1.04)}100%{opacity:1;transform:scale(1)}}' +
        '@keyframes mjBonne{0%{transform:scale(1)}45%{transform:scale(1.05)}100%{transform:scale(1)}}' +
        '@keyframes mjSecoue{0%,100%{transform:none}20%{transform:translateX(-7px)}45%{transform:translateX(6px)}70%{transform:translateX(-4px)}90%{transform:translateX(2px)}}' +
        '@keyframes mjPulse{0%,100%{transform:scale(1);opacity:1}50%{transform:scale(1.06);opacity:.85}}' +
        '@keyframes mjFlotte{0%,100%{transform:translateY(0)}50%{transform:translateY(-7px)}}' +
        '@keyframes mjPin{0%{opacity:0;transform:translate(-50%,-220%) scale(.6)}60%{opacity:1;transform:translate(-50%,-92%) scale(1.15)}100%{opacity:1;transform:translate(-50%,-100%) scale(1)}}' +
        '@keyframes mjEtincelle{0%{opacity:0;transform:translateY(8px) scale(.5) rotate(0deg)}35%{opacity:1}100%{opacity:0;transform:translateY(-46px) scale(1.25) rotate(40deg)}}' +
        '#mj20 .mj-carte{transition:transform .16s ease,opacity .16s ease;animation:mjMonte .35s cubic-bezier(.22,1,.36,1) both}' +
        '#mj20 .mj-cartes .mj-carte:nth-child(2){animation-delay:.04s}#mj20 .mj-cartes .mj-carte:nth-child(3){animation-delay:.08s}' +
        '#mj20 .mj-cartes .mj-carte:nth-child(4){animation-delay:.12s}#mj20 .mj-cartes .mj-carte:nth-child(5){animation-delay:.16s}' +
        '#mj20 .mj-cartes .mj-carte:nth-child(6){animation-delay:.20s}#mj20 .mj-cartes .mj-carte:nth-child(7){animation-delay:.24s}' +
        '#mj20 .mj-cartes .mj-carte:nth-child(8){animation-delay:.28s}' +
        '#mj20 .mj-carte:active{transform:scale(.97)}#mj20 .mj-ic{display:inline-block;transition:transform .25s cubic-bezier(.22,1,.36,1)}' +
        '#mj20 .mj-carte:active .mj-ic{transform:scale(1.18) rotate(-4deg)}' +
        '#mj20 .mj-btn{transition:transform .16s ease,opacity .16s ease}#mj20 .mj-btn:active{transform:scale(.96)}' +
        '#mj20 .mj-btn:disabled{transform:none}' +
        '#mj20 .mj-choix button{transition:transform .16s ease,opacity .16s ease;animation:mjMonte .3s cubic-bezier(.22,1,.36,1) both}' +
        '#mj20 .mj-choix button:nth-child(2){animation-delay:.05s}#mj20 .mj-choix button:nth-child(3){animation-delay:.10s}' +
        '#mj20 .mj-choix button:nth-child(4){animation-delay:.15s}#mj20 .mj-choix button:nth-child(5){animation-delay:.20s}' +
        '#mj20 .mj-choix button:nth-child(6){animation-delay:.25s}#mj20 .mj-choix button:active{transform:scale(.98)}' +
        '#mj20 .mj-choix button.bon{animation:mjBonne .45s cubic-bezier(.22,1,.36,1) both}' +
        '#mj20 .mj-choix button.mauvais{animation:mjSecoue .4s ease both}' +
        '#mj20 .mj-scores span{display:inline-block;animation:mjPop .3s cubic-bezier(.22,1,.36,1) both}' +
        '#mj20 .mj-scores span.actif{animation:mjPulse 1.6s ease-in-out infinite}' +
        '#mj20 .mj-question{animation:mjMonte .3s cubic-bezier(.22,1,.36,1) both}' +
        '#mj20 .mj-buzz button{transition:transform .14s ease,opacity .14s ease;animation:mjPop .35s cubic-bezier(.22,1,.36,1) both}' +
        '#mj20 .mj-buzz button:nth-child(2){animation-delay:.07s}#mj20 .mj-buzz button:active{transform:scale(.95)}' +
        '#mj20 .mj-pin{animation:mjPin .45s cubic-bezier(.22,1,.36,1) both}' +
        '#mj20 .mj-grille16 button{transition:transform .16s ease,opacity .16s ease}#mj20 .mj-grille16 button:active{transform:scale(.94)}' +
        '#mj20 .mj-grille16 button.sel{animation:mjPop .25s cubic-bezier(.22,1,.36,1) both}' +
        '#mj20 .mj-grille16 button.trouve{animation:mjBonne .45s cubic-bezier(.22,1,.36,1) both}' +
        '#mj20 .mj-secret .mj-gros{animation:mjFlotte 2.2s ease-in-out infinite}' +
        '#mj20 .mj-gros{animation:mjPop .4s cubic-bezier(.22,1,.36,1) both}' +
        '#mj20 .mj-territoires div{animation:mjPop .3s cubic-bezier(.22,1,.36,1) both}' +
        '#mj20 .mj-indice{animation:none}#mj20 .mj-indice.nouveau{animation:mjFlip .5s cubic-bezier(.22,1,.36,1) both}' +
        '#mj20 .mj-revelation .mj-indice{animation:mjMonte .35s cubic-bezier(.22,1,.36,1) both}' +
        '#mj20 .mj-revelation .mj-indice:nth-child(2){animation-delay:.07s}#mj20 .mj-revelation .mj-indice:nth-child(3){animation-delay:.14s}' +
        '#mj20 .mj-revelation .mj-indice:nth-child(4){animation-delay:.21s}#mj20 .mj-revelation .mj-indice:nth-child(5){animation-delay:.28s}' +
        '#mj20 .mj-cible-pts{display:inline-block;animation:mjPop .4s cubic-bezier(.22,1,.36,1) both}' +
        '#mj20 .mj-chrono i.urgent{background:linear-gradient(90deg,#EF4444,#F59E0B)}' +
        '#mj20 .mj-chrono-sec{font-weight:900;color:#FBBF24}#mj20 .mj-chrono-sec.urgent{color:#F87171;display:inline-block;animation:mjPulse .6s ease-in-out infinite}' +
        '#mj20 .mj-feedback{animation:mjPop .35s cubic-bezier(.22,1,.36,1) both;font-size:18px;font-weight:800}' +
        '#mj20 .mj-feedback.bon{animation:mjBonne .45s cubic-bezier(.22,1,.36,1) both}' +
        '#mj20 .mj-feedback.mauvais{animation:mjSecoue .4s ease both}' +
        '#mj20 .mj-cible-hero{text-align:center;animation:mjPop .45s cubic-bezier(.22,1,.36,1) both}' +
        '#mj20 .mj-cible-hero .mj-trophee{display:inline-block;font-size:56px;animation:mjFlotte 2s ease-in-out infinite}' +
        '#mj20 .mj-etincelles{position:relative;height:0;text-align:center;pointer-events:none}' +
        '#mj20 .mj-etincelles span{display:inline-block;margin:0 10px;font-size:22px;opacity:0;animation:mjEtincelle 1.1s ease-out both}' +
        '#mj20 .mj-etincelles span:nth-child(2){animation-delay:.12s}#mj20 .mj-etincelles span:nth-child(3){animation-delay:.24s}' +
        '#mj20 .mj-etincelles span:nth-child(4){animation-delay:.36s}#mj20 .mj-etincelles span:nth-child(5){animation-delay:.48s}' +
        '#mj20 .mj-podium button.premier{background:linear-gradient(135deg,rgba(245,158,11,.5),rgba(236,72,153,.35));outline:2px solid #FBBF24;font-size:20px}' +
        '#mj20 .mj-podium-titre{text-align:center}#mj20 .mj-podium-titre .mj-trophee{display:inline-block;font-size:52px;animation:mjFlotte 2s ease-in-out infinite}' +
        '#mj20{padding:calc(14px + env(safe-area-inset-top)) 14px calc(28px + env(safe-area-inset-bottom))}' +
        '#mj20 h2{font-size:clamp(23px,6vw,30px);line-height:1.12;margin:4px 0 10px;letter-spacing:-.02em}' +
        '#mj20 .mj-meta{display:flex;gap:8px;flex-wrap:wrap;margin:0 0 12px}' +
        '#mj20 .mj-meta span{background:rgba(255,255,255,.09);border:1px solid rgba(255,255,255,.16);border-radius:999px;padding:7px 12px;font-weight:850;font-size:14px}' +
        '#mj20 .mj-filtres{display:flex;gap:8px;overflow-x:auto;padding:2px 2px 10px;margin:0 -2px;scrollbar-width:none}' +
        '#mj20 .mj-filtres::-webkit-scrollbar{display:none}' +
        '#mj20 .mj-filtres .mj-btn{flex:0 0 auto;margin:0;padding:10px 15px;min-height:44px;font-size:15px;white-space:nowrap}' +
        '#mj20 #mj-soiree5{display:block;width:100%;margin:2px 0 4px;padding:14px 16px}' +
        '#mj20 .mj-cartes{grid-template-columns:repeat(2,minmax(0,1fr));gap:10px;margin:12px 0}' +
        '@media(min-width:640px){#mj20 .mj-cartes{grid-template-columns:repeat(3,minmax(0,1fr))}}' +
        '#mj20 .mj-carte{padding:13px;min-height:0;border-radius:20px;background:linear-gradient(160deg,rgba(255,255,255,.10),rgba(255,255,255,.035));box-shadow:0 12px 28px rgba(0,0,0,.22)}' +
        '#mj20 .mj-carte b{font-size:16px;line-height:1.15;margin:7px 0 5px}' +
        '#mj20 .mj-carte small{font-size:13.5px;line-height:1.35}' +
        '#mj20 .mj-carte .mj-carte-meta{margin-top:9px;font-weight:850;opacity:.95}' +
        '#mj20 .mj-ic{font-size:27px}' +
        '@media (prefers-reduced-motion:reduce){#mj20 *,#mj20 *::before,#mj20 *::after{transition:none!important;animation:none!important}}' +
        'body.anim-reduites #mj20 *,body.anim-reduites #mj20 *::before,body.anim-reduites #mj20 *::after{transition:none!important;animation:none!important}' +
        /* v90 design extérieur/intérieur Connaissance générale */
        '#mj20 .mj-carte{border-top:4px solid var(--accent,#F59E0B)}' +
        '#mj20 .mj-carte .mj-ic{display:inline-flex;align-items:center;justify-content:center;width:46px;height:46px;border-radius:14px;background:color-mix(in srgb,var(--accent,#F59E0B) 26%,transparent);box-shadow:inset 0 0 0 1px color-mix(in srgb,var(--accent,#F59E0B) 55%,transparent)}' +
        '#mj20 .mj-regles{display:grid;gap:8px;margin:12px 0}' +
        '#mj20 .mj-regles p{margin:0;padding:11px 13px;border-radius:14px;background:rgba(255,255,255,.07);border:1px solid rgba(255,255,255,.13);line-height:1.4;font-weight:650}' +
        '#mj20 .mj-panel{padding:14px;border-radius:20px;background:linear-gradient(160deg,rgba(255,255,255,.10),rgba(255,255,255,.04));border:1px solid rgba(255,255,255,.15);margin:12px 0}' +
        '#mj20 .mj-frise-ligne{display:flex;gap:0;align-items:stretch;overflow-x:auto;padding:10px 2px}' +
        '#mj20 .mj-frise-carte{flex:0 0 118px;padding:10px;border-radius:14px;background:linear-gradient(160deg,rgba(56,189,248,.35),rgba(124,58,237,.35));border:1px solid rgba(56,189,248,.6);font-size:13px;font-weight:750;line-height:1.3}' +
        '#mj20 .mj-frise-carte b{display:block;color:#7DD3FC;font-size:16px}' +
        '#mj20 .mj-frise-slot{flex:0 0 34px;align-self:center;height:52px;border-radius:999px;border:2px dashed rgba(255,255,255,.45);background:transparent;color:#fff;font-size:18px;cursor:pointer;margin:0 3px}' +
        '#mj20 .mj-zones{display:grid;grid-template-columns:1fr 1fr;gap:10px;margin:12px 0}' +
        '#mj20 .mj-zone{min-height:86px;padding:10px;border-radius:16px;border:2px dashed rgba(255,255,255,.35);background:rgba(255,255,255,.05);color:inherit;text-align:left;cursor:pointer;font-weight:750}' +
        '#mj20 .mj-zone.pleine{border-style:solid;border-color:#34D399}' +
        '#mj20 .mj-zone small{display:block;opacity:.9;line-height:1.5}' +
        '#mj20 .mj-jetons{font-size:22px;letter-spacing:3px}' +
        '#mj20 .mj-balance{display:grid;grid-template-columns:1fr auto 1fr;gap:10px;align-items:center;margin:14px 0}' +
        '#mj20 .mj-balance .mj-panel{text-align:center;margin:0}' +
        '#mj20 .mj-bombe-anim{display:inline-block;animation:mjPulse .7s ease-in-out infinite}' +
        '#mj20[data-theme="duel-savoirs"],#mj20[data-theme="capitale-express"]{background:radial-gradient(circle at 50% -10%,rgba(245,158,11,.45),transparent 55%),linear-gradient(180deg,#1B0B38,#171717)}' +
        '#mj20[data-theme="frise-temps"],#mj20[data-theme="avant-apres"]{background:radial-gradient(circle at 85% 0,rgba(56,189,248,.4),transparent 50%),linear-gradient(180deg,#0B1E3A,#1B1040)}' +
        '#mj20[data-theme="geopointeur"],#mj20[data-theme="conquete-monde"],#mj20[data-theme="cible-lieux"]{background:radial-gradient(circle at 15% 0,rgba(52,211,153,.38),transparent 52%),linear-gradient(180deg,#06281F,#0B0B0B)}' +
        '#mj20[data-theme="arbre-vivant"],#mj20[data-theme="grand-tri"]{background:radial-gradient(circle at 50% -10%,rgba(74,222,128,.35),transparent 55%),linear-gradient(180deg,#0A2A18,#0B0B0B)}' +
        '#mj20[data-theme="laboratoire-express"]{background:radial-gradient(circle at 80% 0,rgba(34,211,238,.42),transparent 52%),linear-gradient(180deg,#04222E,#0B0B0B)}' +
        '#mj20[data-theme="bombe-categories"],#mj20[data-theme="mot-interdit-savant"]{background:radial-gradient(circle at 50% -10%,rgba(239,68,68,.45),transparent 55%),linear-gradient(180deg,#2E0A14,#1B0B38)}' +
        '#mj20[data-theme="finale-genies"]{background:radial-gradient(circle at 50% -10%,rgba(251,191,36,.55),transparent 58%),linear-gradient(180deg,#2A1A04,#171717)}' +
        '#mj20[data-theme^="cible-"]{background:radial-gradient(circle at 20% 0,rgba(251,113,133,.4),transparent 52%),linear-gradient(180deg,#14060A,#0B0B0B)}' +
        '#mj20[data-theme^="sans-depasser-"]{background:radial-gradient(circle at 50% -10%,rgba(255,46,77,.42),transparent 55%),linear-gradient(180deg,#14060A,#0B0B0B)}' +
        '#mj20 .mj-sd-cible{padding:20px 18px;border-radius:28px;text-align:center;background:linear-gradient(160deg,rgba(255,46,77,.34),rgba(255,255,255,.05));border:1px solid rgba(196,181,253,.5);box-shadow:0 18px 38px rgba(0,0,0,.28);margin:12px 0}' +
        '#mj20 .mj-sd-cible small{display:block;letter-spacing:.14em;font-weight:900;opacity:.85}' +
        '#mj20 .mj-sd-cible b{display:block;font-size:52px;line-height:1.05;margin:4px 0}' +
        '#mj20 .mj-sd-mult{display:inline-block;padding:5px 12px;border-radius:999px;background:linear-gradient(90deg,#F59E0B,#EC4899);color:#fff;font-weight:950}' +
        '#mj20 .mj-sd-liste{display:grid;gap:9px;margin:12px 0}' +
        '#mj20 .mj-sd-ligne{display:flex;align-items:center;gap:12px;width:100%;text-align:left;padding:14px 16px;border-radius:20px;border:1px solid rgba(255,255,255,.14);background:linear-gradient(160deg,rgba(255,255,255,.09),rgba(255,255,255,.03));color:inherit;cursor:pointer;box-shadow:0 10px 24px rgba(0,0,0,.18)}' +
        '#mj20 .mj-sd-ligne:active{transform:scale(.985)}' +
        '#mj20 .mj-sd-ini{flex:0 0 44px;height:44px;border-radius:15px;display:flex;align-items:center;justify-content:center;font-weight:950;background:color-mix(in srgb,var(--accent,#FF2E4D) 30%,transparent);box-shadow:inset 0 0 0 1px color-mix(in srgb,var(--accent,#FF2E4D) 55%,transparent)}' +
        '#mj20 .mj-sd-texte{flex:1;min-width:0}#mj20 .mj-sd-texte b{display:block;font-size:16px;line-height:1.2}#mj20 .mj-sd-texte small{opacity:.82}' +
        '#mj20 .mj-sd-val{font-size:20px;font-weight:950;white-space:nowrap}' +
        '#mj20 .mj-sd-exact{border-color:#FBBF24;background:linear-gradient(160deg,rgba(251,191,36,.32),rgba(255,255,255,.04))}' +
        '#mj20 .mj-sd-depasse{opacity:.62;border-color:rgba(248,113,113,.55)}' +
        '#mj20 .mj-sd-badge{padding:4px 10px;border-radius:999px;font-size:12px;font-weight:950;background:rgba(248,113,113,.25)}' +
        '#mj20 .mj-sd-badge.ok{background:rgba(52,211,153,.25)}#mj20 .mj-sd-badge.or{background:rgba(251,191,36,.35)}' +
        /* étape 5a : liste verticale pleine largeur, article + boutons */
        '#mj20 .mj-cartes{display:flex;flex-direction:column;gap:10px;margin:12px 0}' +
        '#mj20 .mj-carte-ligne{display:flex;align-items:center;gap:10px;width:100%;box-sizing:border-box;cursor:default}' +
        '#mj20 .mj-carte-jouer{flex:1;min-width:0;display:flex;align-items:center;gap:12px;background:none;border:0;padding:0;color:inherit;text-align:left;cursor:pointer;min-height:48px;font:inherit}' +
        '#mj20 .mj-carte-texte{flex:1;min-width:0}' +
        '#mj20 .chips-dispo{padding:2px 2px 10px}#mj20 .rech-chip{font:inherit;font-weight:850}' +
        /* étape 5c match : noir/rouge/néon, thèmes neutralisés (non supprimés) */
        '#mj20,#mj20[data-theme]{--accent:#FF2E4D;background:radial-gradient(700px 420px at 50% -10%,rgba(217,4,41,.22),transparent 60%),#0B0B0B;color:#FFFFFF}' +
        '#mj20 .mj-btn{background:linear-gradient(135deg,#FF2E4D,#D90429 55%,#8F031C);box-shadow:0 0 0 1px rgba(255,46,77,.55),0 0 18px rgba(217,4,41,.45);min-height:52px}' +
        '#mj20 .mj-btn.alt{background:#171717;border:1px solid rgba(255,46,77,.55);box-shadow:none}' +
        '#mj20 .mj-filtres .mj-btn{min-height:48px}' +
        '#mj20 .mj-indice{background:linear-gradient(135deg,rgba(217,4,41,.22),rgba(255,255,255,.04));border:1px solid rgba(255,46,77,.55)}' +
        '#mj20 .mj-chrono{background:#1F1F1F;border:1px solid #2A2A2A}#mj20 .mj-chrono i{background:linear-gradient(90deg,#8F031C,#D90429,#FF2E4D);box-shadow:0 0 10px rgba(255,46,77,.7)}' +
        '#mj20 .mj-chrono i.urgent{background:linear-gradient(90deg,#D90429,#FF2E4D)}#mj20 .mj-chrono-sec{color:#FFFFFF}#mj20 .mj-chrono-sec.urgent{color:#FF2E4D}' +
        '#mj20 .mj-scores span{background:#171717;border:1px solid #2A2A2A}#mj20 .mj-scores span.actif{outline:2px solid #FF2E4D;background:rgba(217,4,41,.16);box-shadow:0 0 14px rgba(217,4,41,.35)}' +
        '#mj20 .mj-choix button.bon{background:rgba(34,197,94,.22);border:2px solid #22C55E}#mj20 .mj-choix button.mauvais{background:rgba(217,4,41,.22);border:2px solid #FF2E4D}' +
        '#mj20 .mj-feedback.bon{color:#4ADE80}#mj20 .mj-feedback.mauvais{color:#FF8FA3}' +
        '#mj20 .mj-buzz button:nth-child(1){background:linear-gradient(135deg,#D90429,#8F031C)}#mj20 .mj-buzz button:nth-child(2){background:linear-gradient(135deg,#FF2E4D,#D90429)}' +
        '#mj20 .mj-carte{border-top:4px solid #FF2E4D}#mj20 .mj-carte .mj-ic{background:rgba(217,4,41,.26);box-shadow:inset 0 0 0 1px rgba(255,46,77,.55)}' +
        '#mj20 .mj-grille16 button.sel{outline:3px solid #FF2E4D}#mj20 .mj-grille16 button.trouve{background:rgba(34,197,94,.3)}' +
        '#mj20 .mj-cible-pts{color:#FF2E4D}#mj20 .mj-frise-carte{background:linear-gradient(160deg,rgba(217,4,41,.35),rgba(255,255,255,.05));border:1px solid rgba(255,46,77,.6)}#mj20 .mj-frise-carte b{color:#FFD7DE}' +
        '#mj20 .mj-frise-slot{flex:0 0 48px;min-width:48px;min-height:52px;border-color:rgba(255,46,77,.6)}' +
        '#mj20 .mj-zone.pleine{border-color:#FF2E4D}' +
        '#mj20 .mj-sd-cible{border-color:rgba(255,46,77,.55)}#mj20 .mj-sd-mult{background:linear-gradient(90deg,#D90429,#FF2E4D)}' +
        '#mj20 .mj-sd-ini{background:rgba(217,4,41,.3);box-shadow:inset 0 0 0 1px rgba(255,46,77,.55)}' +
        '#mj20 .mj-podium button.premier{background:linear-gradient(135deg,rgba(217,4,41,.4),rgba(255,255,255,.05));outline:2px solid #FF2E4D}' +
        '#mj20 .mj-quitter{display:block;width:100%;margin:18px 0 0}' +
        '#mj20 .mj-joueur-ligne{display:flex;gap:8px;align-items:center;margin:6px 0}' +
        '#mj20 .mj-joueur-ligne label{flex:1}#mj20 .mj-joueur-ligne input{margin:2px 0}' +
        '#mj20 .mj-retirer{flex:0 0 48px;min-height:48px;border-radius:14px;border:1px solid rgba(255,46,77,.55);background:#171717;color:#fff;font-size:17px;cursor:pointer}' +
        '#mj20 .mj-bot-panel{padding:14px;border-radius:20px;background:linear-gradient(160deg,rgba(217,4,41,.20),rgba(255,255,255,.04));border:1px solid rgba(255,46,77,.55);margin:12px 0}' +
        '#mj20 .mj-bot-chips{display:flex;gap:8px;flex-wrap:wrap;margin:10px 0}' +
        '#mj20 .mj-chip{flex:1;min-height:48px;padding:10px 12px;border-radius:999px;border:1px solid rgba(255,255,255,.3);background:#171717;color:#fff;font-weight:850;font-size:15px;cursor:pointer}' +
        '#mj20 .mj-chip.actif{background:linear-gradient(135deg,#FF2E4D,#D90429);border-color:#FF2E4D;box-shadow:0 0 14px rgba(217,4,41,.45)}' +
        '#mj20 .mj-bot-note{font-weight:800}';

      document.head.appendChild(st);
      /* Anti-double-clic : un bouton d'action ne répond qu'une fois par
         écran. Exceptions = clics légitimes répétés (jetons, grille à
         bascule, ajouter un joueur, dépixeliser, écouter, envoyer un
         indice, poser une question, filtres, valider avec saisie à
         corriger). Le délai de 220 ms après chaque nouvel écran évite
         qu'un double tap traverse et clique « Suivant » de l'écran
         suivant sans l'avoir vu. */
      d.addEventListener('click', function (e) {
        var b = e.target && e.target.closest ? e.target.closest('button') : null;
        if (!b || b.disabled) return;
        if (b.matches('#mj-suite,#mj-suivant,#mj-revanche,#mj-lancer,#mj-jouer,' +
            '#mj-pret,#mj-ok,#mj-go') && Date.now() < (d._mjPretA || 0)) {
          e.preventDefault(); e.stopPropagation(); return;
        }
        if (b.matches('.mj-grille16 button,#mj-ajouter,#mj-net,#mj-ecouter,' +
            '#mj-envoyer,#mj-question,#mj-val,#mj-faute,[data-m],[data-zone],[data-mj-filtre],[data-mj-dispo],[data-mj-dispo-tous],[data-favori],[data-avis-aime],[data-avis-note],#mj-online,#mj-ajouter-bot,#mj-ajouter-werd,[data-mj-retirer],[data-mj-niveau-bot]')) return;
        if (b.dataset.mjClique) { e.preventDefault(); e.stopPropagation(); return; }
        b.dataset.mjClique = '1';
      }, true);
    }
    d.dataset.theme = (S && S.jeuId) || '';
    /* 5c : Quitter en match (fermer() nettoie les minuteurs), sauf
       écrans ayant déjà une sortie (catalogue/lobby/podium). */
    var avecQuitter = S && S.jeuId &&
      html.indexOf('id="mj-fermer"') < 0 && html.indexOf('id="mj-retour"') < 0 &&
      html.indexOf('id="mj-menu"') < 0 && html.indexOf('id="mj-quitter"') < 0;
    d.innerHTML = '<div class="mj-wrap">' + html +
      (avecQuitter ? '<button class="mj-btn alt mj-quitter" type="button" id="mj-quitter">Quitter la partie</button>' : '') +
      '</div>';
    if (avecQuitter) d.querySelector('#mj-quitter').onclick = fermer;
    d.scrollTop = 0;
    d._mjPretA = Date.now() + 220;
    return d;
  }
  function fermer() { nettoyerMinuteurs(); document.querySelectorAll('#mj20').forEach(function (d) { d.remove(); }); S = null; }
  function nomsLocaux() {
    try { var n = JSON.parse(global.localStorage.getItem('qiduel-joueurs-locaux') || '[]');
      if (Array.isArray(n) && n.length) return n; } catch (e) {}
    return ['Joueur 1', 'Joueur 2'];
  }
  function scoresHtml() {
    return '<div class="mj-scores">' + S.joueurs.map(function (j, i) {
      return '<span class="' + (S.tour === i ? 'actif' : '') + '">' + esc(j) +
        (estBot(i) ? ' 🤖' + infoBot(i).icone : '') + ' · ' + S.scores[i] + '</span>';
    }).join('') + '</div>';
  }
  /* Étape 5a : filtre de disponibilité + favoris. Tous ces
     mini-jeux sont locaux (online = bientôt, pas réel) : le chip
     En ligne affiche un état vide honnête, jamais un faux salon. */
  var dispoCourant = '';
  function ouvrir(filtre, dispo) {
    filtre = filtre || 'tous';
    if (dispo === undefined) dispo = '';
    if (['', 'online', 'local', 'favoris'].indexOf(dispo) < 0) dispo = '';
    dispoCourant = dispo;
    var F = global.EMOVIE_FAVORIS || null;
    function estFav(j) { return !!(F && F.contient('mj:' + j.id)); }
    /* Même structure que L'Esprit (demande Dawells 2026-12-30) :
       étape, titre, note, chips disponibilité, sections par
       univers comme les disciplines, cartes verticales.
       Pop Culture et Le stade (catalogue) inchangés. */
    var sections = [['connaissance','🧠','Connaissance générale'],
      ['football','⚽','Le stade'],['culture','🍿','Pop Culture'],
      ['soiree','🎉','La soirée']];
    var base = JEUX.filter(function (j) {
      return filtre === 'tous' || j.univers === filtre ||
        (filtre === 'soiree' && j.id === 'bombe-categories'); });
    var liste = base.filter(function (j) {
      if (dispo === 'online') return j.univers === 'connaissance';
      if (dispo === 'favoris') return estFav(j);
      return true; /* Tous et Local : tout est local ici */
    });
    var chipsDispo = [['', 'Tous'], ['online', '🌐 En ligne'],
      ['local', '📱 Local'], ['favoris', '⭐ Favoris']];
    function carte(j) {
          /* Article + boutons séparés : étoile jamais imbriquée,
             clic jeu inchangé (lobby). */
          return '<article class="mj-carte mj-carte-ligne" style="--accent:#FF2E4D">' +
            '<button class="mj-carte-jouer" type="button" data-mj-jeu="' + j.id + '">' +
            '<span class="mj-ic" aria-hidden="true">' + j.icone + '</span>' +
            '<span class="mj-carte-texte"><b>' + esc(j.nom) + '</b><small>' +
            esc(j.regle) + '</small><small class="mj-carte-meta">👥 ' + j.min + '–' + j.max +
            ' · ⏱ ' + j.duree + ' · 📱 Local' +
            (j.univers === 'connaissance' ? ' · 🌐 En ligne' : '') +
            '</small></span></button>' +
            '<div class="carte-avis">' + (F ? F.htmlEtoile('mj:' + j.id, j.nom) : '') +
            (global.EMOVIE_AVIS ? global.EMOVIE_AVIS.html('mj:' + j.id,
              { nom: j.nom, icone: j.icone, univers: j.univers }) : '') + '</div>' +
            '</article>';
    }
    var corps = liste.length
      ? sections.map(function (s) {
          var jeux = liste.filter(function (j) {
            return j.univers === s[0] ||
              (s[0] === 'soiree' && filtre === 'soiree' &&
                j.id === 'bombe-categories');
          });
          if (!jeux.length) return '';
          return '<h3 class="esprit-discipline">' + s[1] + ' ' + s[2] +
            '</h3><div class="mj-cartes">' + jeux.map(carte).join('') + '</div>';
        }).join('')
      : '<div class="rech-vide etat-vide-dispo"><span aria-hidden="true">' +
        (dispo === 'favoris' ? '⭐' : '🌐') + '</span><b>' +
        (dispo === 'favoris'
          ? 'Aucun favori ici pour l’instant.'
          : 'Aucun mini-jeu en ligne pour l’instant ici.') + '</b><p>' +
        (dispo === 'favoris'
          ? 'Touche l’étoile ☆ d’un jeu pour le garder sous la main.'
          : 'Tout se joue en local sur un téléphone pour l’instant.') +
        '</p><button class="mj-btn" type="button" data-mj-dispo-tous>Voir tous les jeux</button></div>';
    var etape = filtre === 'connaissance'
      ? '🧠 Connaissance générale' : '🎮 Mini-jeux multijoueurs';
    var d = montrer('<p class="partie-etape">' + etape + '</p>' +
      '<h2>' + base.length + ' jeux à jouer entre amis</h2>' +
      '<p class="partie-note">' + (filtre === 'connaissance'
        ? 'Quiz, histoire, géographie, sciences, logique. ' +
          'En local ou en ligne, chacun son téléphone.'
        : 'Connaissance générale, Le stade, Pop Culture, La soirée. ' +
          'En local sur un téléphone.') + '</p>' +
      '<div class="rech-chips chips-dispo" role="group" aria-label="Filtrer par disponibilité">' +
      chipsDispo.map(function (c) {
        return '<button class="rech-chip' + (c[0] === dispo ? ' actif' : '') +
          '" type="button" data-mj-dispo="' + c[0] + '" aria-pressed="' +
          (c[0] === dispo) + '">' + c[1] + '</button>';
      }).join('') + '</div>' +
      '<button class="mj-btn" id="mj-soiree5">' + (filtre === 'connaissance'
        ? '🧠 Soirée Connaissance générale · 5 jeux au sort'
        : '🎉 Soirée jeux · 5 jeux au sort') + '</button>' +
      corps +
      '<button class="mj-btn alt" id="mj-fermer">Fermer</button>');
    d.querySelector('#mj-fermer').onclick = fermer;
    d.querySelector('#mj-soiree5').onclick = function () { lobby(null, true, filtre); };
    d.querySelectorAll('[data-mj-dispo]').forEach(function (b) {
      b.onclick = function () { ouvrir(filtre, b.dataset.mjDispo); }; });
    var tous = d.querySelector('[data-mj-dispo-tous]');
    if (tous) tous.onclick = function () { ouvrir(filtre, ''); };
    d.querySelectorAll('[data-mj-jeu]').forEach(function (b) {
      b.onclick = function () { lobby(b.dataset.mjJeu, false); }; });
    if (F) F.brancher(d, function () {
      /* Étoile : re-rendu seulement sous le filtre Favoris,
         scroll préservé ; sinon compteur du chip à jour. */
      if (dispo === 'favoris') {
        var y = d.scrollTop;
        ouvrir(filtre, dispo);
        var d2 = el(); if (d2) d2.scrollTop = y;
      }
    });
  }
  function lobby(jeuId, soiree5, filtreSoiree) {
    var jeu = jeuId ? PAR_ID[jeuId] : null;
    var noms = nomsLocaux().filter(function (n) {
      return !/^Spark( \d+)?$/.test(n); });
    if (!noms.length) noms = ['Joueur 1'];
    var max = jeu ? jeu.max : 4, min = jeu ? jeu.min : 2;
    /* Entrées du lobby : humains éditables + Spark (plusieurs bots
       possibles, dans la limite max du jeu). Retirer un humain permet
       le vrai solo : 1 humain + Spark, même dans les jeux à 2. */
    var entrees = noms.slice(0, Math.max(1, Math.min(max, noms.length)))
      .map(function (n) { return { nom: n, bot: null }; });
    var niveauChoisi = choixNiveauBot();
    var manchesChoisi = 5, message = '';
    var cg = jeu && (jeu.univers === 'connaissance' || jeu.id.indexOf('top10-') === 0 || jeu.id.indexOf('antidraft-') === 0);
    var regles = soiree5
      ? ['🎯 5 mini-jeux tirés au sort, sans répétition, chacun avec ses règles.',
         '⭐ Chaque jeu donne des points de classement : 1er 5 · 2e 3 · 3e 2 · 4e 1 (partagés en cas d’égalité).',
         '🏆 Cérémonie finale : le plus de points de classement gagne la soirée.']
      : (REGLES[jeuId] || ['🎯 ' + jeu.regle]);
    function synchroniser(d) {
      d.querySelectorAll('.mj-nom').forEach(function (input) {
        var e = entrees[Number(input.dataset.index)];
        if (e && !e.bot) e.nom = input.value;
      });
      var sel = d.querySelector('#mj-manches');
      if (sel) manchesChoisi = Number(sel.value);
    }
    function dessiner() {
      var niv = niveauxBot();
      var d = montrer('<h2>' + (soiree5
          ? (filtreSoiree === 'connaissance' ? '🧠 Soirée Connaissance générale' : '🎉 Soirée jeux')
          : jeu.icone + ' ' + esc(jeu.nom)) + '</h2>' +
        '<div class="mj-meta"><span>📱 Un téléphone</span><span>👥 ' + min + '–' + max +
        ' joueurs</span>' + (jeu ? '<span>⏱ ' + jeu.duree + '</span>' : '<span>🎮 5 jeux</span>') +
        (entrees.some(function (e) { return e.bot; })
          ? '<span>🤖 Spark joue tout seul</span>' : '') + '</div>' +
        '<div class="mj-regles">' + regles.map(function (r) {
          return '<p>' + esc(r) + '</p>'; }).join('') + '</div>' +
        '<div id="mj-joueurs">' + entrees.map(function (e, i) {
          return '<div class="mj-joueur-ligne"><label>' +
            (e.bot ? '🤖 Spark · ' + niv[e.bot].icone + ' ' + niv[e.bot].nom
                   : 'Joueur ' + (i + 1)) +
            '<input class="mj-nom" data-index="' + i + '" maxlength="20" value="' +
            esc(e.nom) + '"' + (e.bot ? ' disabled' : '') + '></label>' +
            (entrees.length > 1
              ? '<button class="mj-retirer" type="button" data-mj-retirer="' + i +
                '" aria-label="Retirer ' + esc(e.nom) + '">✕</button>' : '') +
            '</div>';
        }).join('') + '</div>' +
        '<button class="mj-btn alt" id="mj-ajouter"' +
        (entrees.length >= max ? ' disabled' : '') + '>＋ Ajouter un joueur</button>' +
        '<div class="mj-bot-panel"><b>🤖 Spark, le bot</b>' +
        '<p class="mj-note">Ajoute-le pour jouer en solo ou compléter la partie : ' +
        'il joue vraiment, tout seul, dans ce jeu.</p>' +
        '<div class="mj-bot-chips" role="group" aria-label="Niveau des bots">' +
        Object.keys(niv).map(function (id) {
          return '<button class="rech-chip mj-chip' +
            (niveauChoisi === id ? ' actif' : '') + '" type="button" ' +
            'data-mj-niveau-bot="' + id + '" aria-pressed="' +
            (niveauChoisi === id) + '">' + niv[id].icone + ' ' +
            niv[id].nom + '</button>';
        }).join('') + '</div>' +
        '<button class="mj-btn" id="mj-ajouter-bot"' +
        (entrees.length >= max ? ' disabled' : '') +
        '>' + (window.EMOVIE_PHOTO ? EMOVIE_PHOTO.imgSpark() : '🤖') + ' Ajouter Spark</button>' +
        '<button class="mj-btn" id="mj-ajouter-werd"' +
        (entrees.length >= max ? ' disabled' : '') +
        '>' + (window.EMOVIE_PHOTO && EMOVIE_PHOTO.imgWerd ? EMOVIE_PHOTO.imgWerd() : '🕶️') + ' Ajouter Werd</button>' +
        (entrees.length >= max
          ? '<p class="mj-note">Partie pleine (' + max + ' max) : retire un joueur pour ajouter Spark.</p>'
          : '') + '</div>' +
        (message ? '<p class="mj-note" role="alert">' + esc(message) + '</p>' : '') +
        (cg || soiree5 ? '' :
          '<label>Manches<select id="mj-manches">' +
          [3, 5, 10].map(function (m) {
            return '<option value="' + m + '"' +
              (manchesChoisi === m ? ' selected' : '') + '>' + m +
              (m === 3 ? ' — éclair' : m === 5 ? ' — classique' : ' — longue') +
              '</option>';
          }).join('') + '</select></label>') +
        '<br><button class="mj-btn" id="mj-lancer">▶ Jouer en local</button>' +
        ((jeu && jeu.univers === 'connaissance') ||
          (soiree5 && filtreSoiree === 'connaissance')
          ? '<button class="mj-btn alt" id="mj-online">🌐 En ligne — salon par code</button><div id="mj-msg"></div>'
          : jeu && (jeu.id.indexOf('top10-') === 0 || jeu.id.indexOf('antidraft-') === 0 || jeu.id.indexOf('sans-depasser-') === 0)
          ? '<button class="mj-btn alt" id="mj-online-bientot">🌐 En ligne</button><div id="mj-msg"></div>' : '') +
        '<button class="mj-btn alt" id="mj-retour">Retour aux jeux</button>');
      var btnOnline = d.querySelector('#mj-online');
      if (btnOnline) btnOnline.onclick = function () {
        var idOnline = soiree5 ? 'soiree-connaissance' : jeu.id;
        if (global.EMOVIE_CG_ONLINE) global.EMOVIE_CG_ONLINE.ouvrir(idOnline);
        else d.querySelector('#mj-msg').innerHTML =
          '<p class="mj-note">🌐 Salons en ligne indisponibles. Vérifie ta connexion.</p>';
      };
      var btnBientot = d.querySelector('#mj-online-bientot');
      if (btnBientot) btnBientot.onclick = function () {
        d.querySelector('#mj-msg').innerHTML =
          '<p class="mj-note">🌐 En ligne bientôt — joue en local pour l’instant.</p>'; };
      d.querySelector('#mj-retour').onclick = function () {
        ouvrir(jeu ? jeu.univers : (filtreSoiree || 'tous'), dispoCourant); };
      d.querySelector('#mj-ajouter').onclick = function () {
        synchroniser(d);
        if (entrees.length >= max) return;
        entrees.push({ nom: 'Joueur ' + (entrees.length + 1), bot: null });
        message = ''; dessiner();
      };
      var ajouterBotMj = function (base) {
        synchroniser(d);
        if (entrees.length >= max) return;
        var BOTMJ = global.EMOVIE_BOT_SUPERI;
        var nom = BOTMJ ? BOTMJ.nomLibre(base, entrees.map(function (e) {
          return e.nom; })) : base;
        entrees.push({ nom: nom, bot: niveauChoisi });
        message = ''; dessiner();
      };
      d.querySelector('#mj-ajouter-bot').onclick = function () {
        ajouterBotMj('Spark'); };
      var btnWerdMj = d.querySelector('#mj-ajouter-werd');
      if (btnWerdMj) btnWerdMj.onclick = function () {
        ajouterBotMj('Werd'); };
      d.querySelectorAll('[data-mj-niveau-bot]').forEach(function (b) {
        b.onclick = function () {
          synchroniser(d);
          niveauChoisi = b.dataset.mjNiveauBot;
          sauverNiveauBot(niveauChoisi);
          entrees.forEach(function (e) { if (e.bot) e.bot = niveauChoisi; });
          dessiner();
        };
      });
      d.querySelectorAll('[data-mj-retirer]').forEach(function (b) {
        b.onclick = function () {
          synchroniser(d);
          var i = Number(b.dataset.mjRetirer);
          var humains = entrees.filter(function (e) { return !e.bot; }).length;
          if (!entrees[i].bot && humains <= 1) {
            message = 'Il faut au moins un joueur humain.';
            return dessiner();
          }
          entrees.splice(i, 1);
          message = ''; dessiner();
        };
      });
      d.querySelector('#mj-lancer').onclick = function () {
        synchroniser(d);
        if (entrees.length < min) {
          message = 'Il faut au moins ' + min +
            ' joueurs : ajoute un joueur ou 🤖 Spark.';
          return dessiner();
        }
        var joueurs = entrees.map(function (e, i) {
          return (e.nom || '').trim() || ('Joueur ' + (i + 1)); });
        var bots = {};
        entrees.forEach(function (e, i) { if (e.bot) bots[i] = e.bot; });
        /* Les noms de Spark ne sont jamais sauvegardés comme
           joueurs locaux : seuls les humains sont mémorisés. */
        try { global.localStorage.setItem('qiduel-joueurs-locaux',
          JSON.stringify(entrees.filter(function (e) { return !e.bot; })
            .map(function (e) { return (e.nom || '').trim(); })
            .filter(Boolean))); } catch (e) {}
        if (soiree5) {
          var pool = JEUX.filter(function (j) {
            return j.min <= joueurs.length && j.max >= joueurs.length &&
              (filtreSoiree !== 'connaissance' || j.univers === 'connaissance'); });
          S = { joueurs: joueurs, scores: joueurs.map(function () { return 0; }), tour: 0,
            soiree: melanger(pool).slice(0, 5), soireeIdx: 0, manches: 3,
            soireeScores: joueurs.map(function () { return 0; }),
            soireeFiltre: filtreSoiree || 'tous', bots: bots };
          S.stats = nouvellesStats();
          lancerJeu(S.soiree[0].id, false);
        } else {
          S = { joueurs: joueurs, scores: joueurs.map(function () { return 0; }), tour: 0,
            soiree: null, manches: manchesChoisi, bots: bots };
          S.stats = nouvellesStats();
          lancerJeu(jeuId, false);
        }
      };
    }
    dessiner();
  }
  function finPartie(titre) {
    /* Soirée : les scores bruts du jeu sont convertis en points de
       classement 5/3/2/1 (partagés en cas d'égalité), jamais cumulés bruts. */
    var enSoiree = !!(S.soiree && S.soireeScores);
    var dernierJeu = enSoiree && S.soireeIdx >= S.soiree.length - 1;
    var ptsClassement = enSoiree ? pointsSoiree(S.scores) : null;
    if (enSoiree && !S._soireeComptabilise) {
      S._soireeComptabilise = true;
      ptsClassement.forEach(function (v, i) { S.soireeScores[i] += v; });
    }
    var scoresAffiches = dernierJeu ? S.soireeScores : S.scores;
    /* Progression XP : un seul événement par jeu terminé. Crédit au
       joueur du profil, ou à l'unique humain face à Spark. */
    if (!S._xpCredite) {
      S._xpCredite = true;
      try {
        var pseudoProfil = global.QIDUEL_SOCIAL && global.QIDUEL_SOCIAL.etat
          ? global.QIDUEL_SOCIAL.etat().profil.pseudo : '';
        var humains = S.joueurs.map(function (_, i) { return i; })
          .filter(function (i) { return !estBot(i); });
        var moi = S.joueurs.findIndex(function (nom) {
          return norm(nom) === norm(pseudoProfil); });
        if (moi < 0 && humains.length === 1) moi = humains[0];
        if (moi >= 0 && global.QIDUEL_PROG) {
          var clXp = classement(scoresAffiches);
          var egalXp = clXp.length > 1 && clXp[0].score === clXp[1].score;
          var stXp = S.stats && S.stats[moi] ? S.stats[moi] : {};
          var botNiveau = Object.values(S.bots || {})[0];
          global.QIDUEL_PROG.finDePartie({
            id: 'mj20-' + (S._debutXp || (S._debutXp = Date.now())) + '-' +
              (S.jeuId || 'jeu') + '-' + (S.soireeIdx || 0),
            jeu: 'mini-' + (S.jeuId || 'jeu'), mode: enSoiree ? 'soiree' : 'local',
            univers: (PAR_ID[S.jeuId] && PAR_ID[S.jeuId].univers) || 'connaissance',
            resultat: egalXp && scoresAffiches[moi] === clXp[0].score ? 'egalite'
              : scoresAffiches[moi] === clXp[0].score ? 'victoire' : 'defaite',
            score: scoresAffiches[moi], joueurs: S.joueurs.length,
            sansFaute: stXp.bonnes > 0 && !stXp.mauvaises,
            combo: stXp.bonnes || 0, difficulte: botNiveau });
        }
      } catch (e) { /* progression jamais bloquante */ }
    }
    if (!S._audioFin) { S._audioFin = true; try { var cl0 = classement(scoresAffiches); global.EMOVIE_AUDIO?.evenement(cl0.length > 1 && cl0[0].score === cl0[1].score ? 'egalite' : dernierJeu || !enSoiree ? 'grandeVictoire' : 'victoire', { id: 'mj-' + (S.jeuId || titre) + '-' + (S.soireeIdx || 0) + '-' + scoresAffiches.join('-') }); } catch (e) {} }
    var cl = classement(scoresAffiches);
    var egalite = cl.length > 1 && cl[0].score === cl[1].score;
    function fmt(v) { return (Math.round(v * 10) / 10).toString().replace('.', ','); }
    var statsHtml = S.stats ? '<div class="mj-panel"><b>📊 Statistiques</b>' +
      S.joueurs.map(function (j, i) {
        var st = S.stats[i];
        return '<p class="mj-note">' + esc(j) + ' : ✅ ' + st.bonnes + ' · ❌ ' + st.mauvaises +
          ' · points gagnés ' + st.gagnes + (st.perdus ? ' · perdus ' + st.perdus : '') + '</p>';
      }).join('') + '</div>' : '';
    var soireeHtml = enSoiree
      ? '<div class="mj-panel"><b>🎉 Soirée — jeu ' + (S.soireeIdx + 1) + '/' + S.soiree.length +
        '</b><p class="mj-note">Points de classement de ce jeu : ' +
        S.joueurs.map(function (j, i) { return esc(j) + ' +' + fmt(ptsClassement[i]); }).join(' · ') +
        '</p><p class="mj-note">Classement général : ' +
        classement(S.soireeScores).map(function (c) {
          return esc(S.joueurs[c.joueur]) + ' ' + fmt(c.score); }).join(' · ') + '</p></div>'
      : '';
    var d = montrer('<div class="mj-podium-titre"><span class="mj-trophee">' +
      (egalite ? '🤝' : dernierJeu ? '👑' : '🏆') + '</span><h2>' +
      (egalite ? 'Égalité officielle !'
        : esc(S.joueurs[cl[0].joueur]) + (dernierJeu ? ' gagne la soirée !' : ' gagne !')) + '</h2></div>' +
      (egalite ? '' : '<div class="mj-etincelles" aria-hidden="true"><span>✨</span><span>⭐</span><span>🎉</span><span>⭐</span><span>✨</span></div>') +
      '<p class="mj-note">' + esc(titre || '') + '</p>' +
      '<div class="mj-choix mj-podium">' + cl.map(function (c, i) {
        var medaille = i === 0 ? '🥇' : i === 1 ? '🥈' : i === 2 ? '🥉' : (i + 1) + '.';
        return '<button disabled' + (i === 0 && !egalite ? ' class="premier"' : '') + '>' +
          medaille + ' ' + esc(S.joueurs[c.joueur]) + ' — ' + fmt(c.score) +
          (dernierJeu ? ' pts de classement' : ' pts') + '</button>';
      }).join('') + '</div>' + soireeHtml + statsHtml +
      (enSoiree && !dernierJeu
        ? '<button class="mj-btn" id="mj-suivant">Jeu suivant : ' + esc(S.soiree[S.soireeIdx + 1].nom) + ' →</button>'
        : '<button class="mj-btn" id="mj-revanche">🔁 Rejouer</button>') +
      '<button class="mj-btn alt" id="mj-menu">Retour aux jeux</button>');
    var suiv = d.querySelector('#mj-suivant');
    if (suiv) suiv.onclick = function () {
      S.soireeIdx++; S.tour = 0; S._soireeComptabilise = false;
      lancerJeu(S.soiree[S.soireeIdx].id, false); };
    var rev = d.querySelector('#mj-revanche');
    if (rev) rev.onclick = function () {
      S.tour = 0; S._soireeComptabilise = false;
      if (S.soiree) {
        var pool = JEUX.filter(function (j) {
          return j.min <= S.joueurs.length && j.max >= S.joueurs.length &&
            (S.soireeFiltre !== 'connaissance' || j.univers === 'connaissance'); });
        S.soiree = melanger(pool).slice(0, 5); S.soireeIdx = 0;
        S.soireeScores = S.joueurs.map(function () { return 0; });
        lancerJeu(S.soiree[0].id, false);
      } else lancerJeu(S.jeuId, false);
    };
    d.querySelector('#mj-menu').onclick = function () {
      ouvrir(S.jeuId && PAR_ID[S.jeuId] ? PAR_ID[S.jeuId].univers : 'tous', dispoCourant); };
  }
  function passeAppareil(joueur, suite, texte) {
    /* Spark : pas de passe-l'appareil, pas d'écran secret affiché.
       L'écran « réfléchit » ne révèle rien, puis le moteur exécute
       l'action secrète du bot sans la montrer. */
    if (estBot(joueur)) {
      return botReflechit(joueur, texte || 'Choix secret…', suite);
    }
    var d = montrer('<div class="mj-secret"><div class="mj-gros">📱</div>' +
      '<h2>Passe l’appareil à ' + esc(S.joueurs[joueur]) + '</h2>' +
      '<p class="mj-note">' + esc(texte || 'Les autres ne regardent pas !') + '</p>' +
      '<button class="mj-btn" id="mj-pret">C’est moi, je suis prêt</button></div>');
    d.querySelector('#mj-pret').onclick = suite;
  }
  function lancerJeu(id, garderScores) {
    S.jeuId = id; S._audioFin = false; S._xpCredite = false; S._debutXp = Date.now();
    if (!garderScores) { S.scores = S.joueurs.map(function () { return 0; }); S.stats = nouvellesStats(); }
    var moteurs = {
      'duel-savoirs': function () { quizBuzzer(QUIZ_CG, '🧠 Le Duel des Savoirs', { nb: 10, bonusMax: 30, penalite: 20 }); },
      'frise-temps': frise, 'geopointeur': geo, 'conquete-monde': conquete,
      'juste-chiffre': justeChiffre, 'arbre-vivant': arbre, 'vrai-faux-bluff': bluff,
      'penalty-quiz': penalty, 'cible-actuels': function () { cinqIndices('actuels'); },
      'cible-legendes': function () { cinqIndices('legendes'); }, 'chaine-transferts': chaine,
      'onze-legende': onze, 'plus-moins-foot': plusMoins, 'coach-tactique': coach,
      'top10-can': function () { top10Vainqueurs('can'); },
      'top10-c1': function () { top10Vainqueurs('c1'); },
      'top10-mondial': function () { top10Vainqueurs('mondial'); },
      'antidraft-stade': function () { antidraft('stade'); },
      'antidraft-pop': function () { antidraft('pop'); },
      'antidraft-connaissance': function () { antidraft('connaissance'); },
      'antidraft-soiree': function () { antidraft('soiree'); },
      'emoji-cine': emojiCine, 'pixel-mystere': pixel, 'blind-test-retro': blind,
      'mot-interdit': function () { motInterdit(MOTS_INTERDITS, '🚫 Mot Interdit'); },
      'intrus': function () { intrus(INTRUS, '🧩 L’Intrus'); },
      'undercover-pop': undercover,
      'bombe-categories': function () { bombe(BOMBES_CG.concat(BOMBES), '💣 La Bombe à Catégories'); },
      'capitale-express': function () { quizBuzzer(questionsCapitales(), '🏙️ Capitale Express', { nb: 10, bonusMax: 30, penalite: 20 }); },
      'cible-personnages': function () { cinqIndices('personnages'); },
      'avant-apres': avantApres,
      'cible-mots': function () { cinqIndices('mots'); },
      'intrus-savant': function () { intrusSavant(); },
      'duel-chiffres': duelChiffres,
      'cible-lieux': function () { cinqIndices('lieux'); },
      'cible-anime': function () { cinqIndices('anime'); },
      'cible-film': function () { cinqIndices('film'); },
      'laboratoire-express': function () { quizBuzzer(QUIZ_LABO, '🧪 Laboratoire Express', { nb: 10, bonusMax: 20, penalite: 20 }); },
      'histoire-emojis': function () { emojiJeu(EMOJI_HISTOIRE, '🏛️ Histoire en Émojis', 'Ta réponse…', { nb: 10, indiceBonus: true, penalite: 15 }); },
      'grand-tri': grandTri,
      'mot-interdit-savant': function () { motInterdit(MOTS_INTERDITS_SAVANT, '🚫 Mot Interdit Savant', true); },
      'sans-depasser-stade': function () { sansDepasser('stade'); },
      'sans-depasser-pop': function () { sansDepasser('pop'); },
      'sans-depasser-connaissance': function () { sansDepasser('connaissance'); },
      'sans-depasser-soiree': function () { sansDepasser('soiree'); },
      'finale-genies': finaleGenies
    };
    moteurs[id]();
  }

  /* ---------- Moteurs ---------- */
  function quizBuzzer(banque, titre, options) {
    options = options || {};
    var nb = options.nb || Math.min(10, S.manches * 2);
    var bonusMax = options.bonusMax == null ? 30 : options.bonusMax;
    var penalite = options.penalite == null ? 20 : options.penalite;
    var questions = melanger(banque).slice(0, Math.min(nb, banque.length));
    var qi = 0;
    function manche() {
      if (qi >= questions.length) return finPartie(titre);
      var q = questions[qi], debut = Date.now(), bloque = {}, resolue = false;
      var phase = 'buzz', jetonBuzz = 0; /* course Spark */
      function programmerBots() {
        var jeton = ++jetonBuzz;
        programmerBuzzBots(S.joueurs.map(function (_, x) { return x; }),
          function (i) { return phase === 'buzz' && !resolue &&
            !bloque[i] && jeton === jetonBuzz; },
          function (i) { repondre(i); },
          { cle: q[0], nbOptions: q[1].length, indexCorrect: q[2] });
      }
      var d = montrer('<h2>' + titre + '</h2>' + scoresHtml() +
        '<p class="mj-note">Question ' + (qi + 1) + '/' + questions.length +
        ' · buzze, puis réponds en 8 s !</p>' +
        '<div class="mj-panel"><p class="mj-question">' + esc(q[0]) + '</p></div>' +
        '<div class="mj-buzz">' + S.joueurs.slice(0, 2).map(function (j, i) {
          return '<button data-buzz="' + i + '">🔔 ' + esc(j) + '</button>'; }).join('') + '</div>' +
        (S.joueurs.length > 2 ? '<div class="mj-choix">' + S.joueurs.slice(2).map(function (j, i) {
          return '<button data-buzz="' + (i + 2) + '">🔔 ' + esc(j) + '</button>'; }).join('') + '</div>' : '') +
        '<div id="mj-zone"></div>');
      d.querySelectorAll('[data-buzz]').forEach(function (b) {
        b.onclick = function () { repondre(Number(b.dataset.buzz)); }; });
      function terminer(html) {
        resolue = true; phase = 'fini'; jetonBuzz++;
        var zone = d.querySelector('#mj-zone');
        zone.innerHTML = html + '<button class="mj-btn" id="mj-suite">Suivant →</button>';
        d.querySelector('#mj-suite').onclick = function () { qi++; manche(); };
      }
      function rater(joueur, message) {
        bloque[joueur] = true;
        pts(joueur, -penalite, false);
        var restants = S.joueurs.map(function (_, x) { return x; })
          .filter(function (x) { return !bloque[x]; });
        if (!restants.length) {
          terminer('<p role="status" class="mj-feedback mauvais">' + message +
            ' Personne n’a trouvé. Réponse : <b>' + esc(q[1][q[2]]) + '</b>. ' + esc(q[3] || '') + '</p>');
        } else {
          phase = 'buzz';
          d.querySelector('#mj-zone').innerHTML =
            '<p role="status" class="mj-feedback mauvais">' + message + ' −' + penalite +
            ' pts. Un autre peut voler la question en buzzant.</p>';
          d.querySelectorAll('[data-buzz]').forEach(function (bb) {
            bb.disabled = !!bloque[Number(bb.dataset.buzz)]; });
          programmerBots(); /* Spark peut voler la question */
        }
      }
      function repondre(joueur) {
        if (resolue || bloque[joueur] || phase !== 'buzz') return;
        phase = 'reponse'; jetonBuzz++;
        d.querySelectorAll('[data-buzz]').forEach(function (bb) { bb.disabled = true; });
        var zone = d.querySelector('#mj-zone');
        var secondes = 8, fini = false;
        zone.innerHTML = '<p class="mj-question">À ' + esc(S.joueurs[joueur]) +
          ' de répondre : <span class="mj-chrono-sec" id="mj-sec">⏱ 8 s</span></p>' +
          '<div class="mj-chrono"><i id="mj-barre"></i></div>' +
          '<div class="mj-choix">' + q[1].map(function (c, i) {
            return '<button data-choix="' + i + '">' + esc(c) + '</button>'; }).join('') + '</div>';
        var timer = intervalle(1000, function () {
          if (fini) { clearInterval(timer); return; }
          secondes--;
          var barre = zone.querySelector('#mj-barre'), sec = zone.querySelector('#mj-sec');
          if (!barre || !document.body.contains(d)) { clearInterval(timer); return; }
          barre.style.transform = 'scaleX(' + Math.max(0, secondes / 8) + ')';
          barre.classList.toggle('urgent', secondes <= 3);
          if (sec) { sec.textContent = '⏱ ' + Math.max(0, secondes) + ' s';
            sec.classList.toggle('urgent', secondes <= 3); }
          if (secondes <= 0) { fini = true; clearInterval(timer);
            rater(joueur, '⏰ Temps écoulé pour ' + esc(S.joueurs[joueur]) + ' !'); }
        });
        function choisirChoix(i) {
            if (fini || resolue) return;
            var b = zone.querySelector('[data-choix="' + i + '"]');
            fini = true; clearInterval(timer);
            zone.querySelectorAll('[data-choix]').forEach(function (x) { x.disabled = true; });
            if (i === q[2]) {
              var bonus = Math.max(0, bonusMax - Math.floor((Date.now() - debut) / 300));
              pts(joueur, 100 + bonus, true);
              b.classList.add('bon'); b.textContent = '✓ ' + b.textContent;
              terminer('<p role="status" class="mj-feedback bon">✅ Bonne réponse ! +100' +
                (bonus ? ' + bonus rapidité ' + bonus : '') + ' pts. ' + esc(q[3] || '') + '</p>');
            } else {
              b.classList.add('mauvais'); b.textContent = '✕ ' + b.textContent;
              rater(joueur, '❌ Mauvaise réponse, ' + esc(S.joueurs[joueur]) + ' est bloqué.');
            }
        }
        zone.querySelectorAll('[data-choix]').forEach(function (b) {
          b.onclick = function () { choisirChoix(Number(b.dataset.choix)); };
        });
        if (estBot(joueur)) {
          /* Spark a buzzé : il répond seul, avant la fin des 8 s. */
          zone.querySelectorAll('[data-choix]').forEach(function (x) {
            x.disabled = true; });
          botApres(joueur, function () {
            choisirChoix(choixBot(joueur, q[1].length, q[2], q[0]));
          }, 0.55);
        }
      }
      programmerBots();
    }
    manche();
  }
  function frise() {
    var cartes = melanger(EVENEMENTS);
    var friseArr = [cartes.pop()];
    var placements = S.joueurs.map(function () { return 0; });
    var totalParJoueur = 6;
    S.tour = 0;
    function tour() {
      if (placements.every(function (n) { return n >= totalParJoueur; }) || !cartes.length) {
        return finPartie('🗓️ La Frise du Temps — 6 placements chacun.');
      }
      if (placements[S.tour] >= totalParJoueur) {
        S.tour = (S.tour + 1) % S.joueurs.length; return tour();
      }
      var carte = cartes[cartes.length - 1];
      var ligne = '<div class="mj-frise-ligne">' +
        '<button class="mj-frise-slot" data-pos="0" aria-label="Placer avant tout">＋</button>' +
        friseArr.map(function (e, i) {
          return '<div class="mj-frise-carte"><b>' + e[1] + '</b>' + esc(e[0]) + '</div>' +
            '<button class="mj-frise-slot" data-pos="' + (i + 1) + '" aria-label="Placer après">＋</button>';
        }).join('') + '</div>';
      var d = montrer('<h2>🗓️ La Frise du Temps</h2>' + scoresHtml() +
        '<p class="mj-note">À <b>' + esc(S.joueurs[S.tour]) + '</b> · placement ' +
        (placements[S.tour] + 1) + '/' + totalParJoueur + '</p>' +
        '<div class="mj-panel"><p class="mj-question">📜 ' + esc(carte[0]) + '</p>' +
        '<p class="mj-note">Touche un ＋ pour placer cette carte sur la frise.</p></div>' +
        ligne + '<div id="mj-msg"></div>');
      function placer(pos) {
          d.querySelectorAll('[data-pos]').forEach(function (x) { x.disabled = true; });
          var avantOk = pos === 0 || friseArr[pos - 1][1] <= carte[1];
          var apresOk = pos === friseArr.length || carte[1] <= friseArr[pos][1];
          cartes.pop();
          placements[S.tour]++;
          var bon = avantOk && apresOk;
          pts(S.tour, bon ? 100 : -20, bon);
          /* La carte rejoint la frise à sa vraie place : on apprend la date. */
          var vraiePos = friseArr.findIndex(function (e) { return e[1] > carte[1]; });
          friseArr.splice(vraiePos < 0 ? friseArr.length : vraiePos, 0, carte);
          d.querySelector('#mj-msg').innerHTML =
            '<p role="status" class="mj-feedback ' + (bon ? 'bon' : 'mauvais') + '">' +
            (bon ? '✅ Bien placé ! +100' : '❌ Raté, −20.') + ' C’était en <b>' + carte[1] + '</b>.</p>' +
            '<button class="mj-btn" id="mj-suite">Au suivant →</button>';
          d.querySelector('#mj-suite').onclick = function () {
            S.tour = (S.tour + 1) % S.joueurs.length; tour(); };
      }
      d.querySelectorAll('[data-pos]').forEach(function (b) {
        b.onclick = function () { placer(Number(b.dataset.pos)); };
      });
      if (estBot(S.tour)) {
        verrouillerPourBot(d, S.tour, '[data-pos]');
        var joueurBot = S.tour;
        botApres(joueurBot, function () {
          var positions = friseArr.map(function (_, i) { return i; })
            .concat([friseArr.length]);
          var bonnes = positions.filter(function (pos) {
            return (pos === 0 || friseArr[pos - 1][1] <= carte[1]) &&
              (pos === friseArr.length || carte[1] <= friseArr[pos][1]);
          });
          var mauvaises = positions.filter(function (pos) {
            return bonnes.indexOf(pos) < 0; });
          placer(saitBot(joueurBot) || !mauvaises.length
            ? hasardBot(bonnes) : hasardBot(mauvaises));
        });
      }
    }
    tour();
  }
  function geo() {
    var lieux = melanger(LIEUX).slice(0, 8);
    var li = 0;
    function xy(lat, lon) { return [(lon + 180) / 360 * 100, (90 - lat) / 180 * 100]; }
    function manche() {
      if (li >= lieux.length) return finPartie('📍 GéoPointeur — 8 lieux.');
      var lieu = lieux[li], pins = [], joueur = 0;
      function placer() {
        if (joueur >= S.joueurs.length) return reveler();
        passeAppareil(joueur, function () {
          if (estBot(joueur)) {
            /* Épingle secrète : jamais affichée avant la révélation.
               Écart selon le niveau et la connaissance du lieu. */
            var sait = saitBot(joueur);
            var base = sait
              ? { normal: 3, expert: 1.1, dieu: 0.18 }[niveauBotDe(joueur)]
              : { normal: 16, expert: 9, dieu: 4 }[niveauBotDe(joueur)];
            var angle = Math.random() * Math.PI * 2;
            var dist = base * (0.25 + Math.random() * 0.75);
            var lat = Math.max(-85, Math.min(85,
              lieu[1] + Math.sin(angle) * dist));
            var lon = lieu[2] + Math.cos(angle) * dist;
            while (lon > 180) lon -= 360;
            while (lon < -180) lon += 360;
            pins[joueur] = { x: (lon + 180) / 360 * 100,
              y: (90 - lat) / 180 * 100, lon: lon, lat: lat };
            joueur++; return placer();
          }
          var d = montrer('<h2>📍 GéoPointeur</h2>' + scoresHtml() +
            '<p class="mj-note">Lieu ' + (li + 1) + '/' + lieux.length + '</p>' +
            '<p class="mj-question">Où se trouve : ' + esc(lieu[0]) + ' ?</p>' +
            '<div class="mj-carte-map" id="mj-map" role="button" aria-label="Carte muette du monde"></div>' +
            '<p class="mj-note">Touche la carte pour poser ton épingle, ' + esc(S.joueurs[joueur]) + '.</p>');
          d.querySelector('#mj-map').onclick = function (e) {
            var r = e.currentTarget.getBoundingClientRect();
            var x = (e.clientX - r.left) / r.width * 100;
            var y = (e.clientY - r.top) / r.height * 100;
            pins[joueur] = { x: x, y: y, lon: x / 100 * 360 - 180, lat: 90 - y / 100 * 180 };
            joueur++; placer();
          };
        }, 'Épingle secrète, les autres ne regardent pas.');
      }
      function reveler() {
        var cible = xy(lieu[1], lieu[2]);
        var lignes = pins.map(function (pin, i) {
          var km = distanceKm(pin.lat, pin.lon, lieu[1], lieu[2]);
          var p = pointsGeoKm(km);
          pts(i, p, p > 0);
          return '<button disabled>' + esc(S.joueurs[i]) + ' : ' +
            Math.round(km).toLocaleString('fr-FR') + ' km → +' + p + ' pts</button>';
        }).join('');
        var d = montrer('<h2>📍 ' + esc(lieu[0]) + '</h2>' +
          '<div class="mj-carte-map">' + pins.map(function (pin) {
            return '<span class="mj-pin" style="left:' + pin.x + '%;top:' + pin.y + '%">📍</span>'; }).join('') +
          '<span class="mj-pin" style="left:' + cible[0] + '%;top:' + cible[1] + '%">⭐</span></div>' +
          '<div class="mj-choix">' + lignes + '</div>' + scoresHtml() +
          '<button class="mj-btn" id="mj-suite">Suivant →</button>');
        d.querySelector('#mj-suite').onclick = function () { li++; manche(); };
      }
      placer();
    }
    manche();
  }
  function conquete() {
    var noms = ['Nord-Ouest','Nord','Nord-Est','Est','Ouest','Centre','Plaine','Côte',
      'Sud-Ouest','Sud','Îles','Sud-Est'];
    var departs = [0, 11, 3, 8];
    var proprio = noms.map(function () { return -1; });
    S.joueurs.forEach(function (_, i) { proprio[departs[i]] = i; });
    var questions = melanger(QUIZ_CG), qi = 0;
    var toursParJoueur = 8, tours = 0, maxTours = toursParJoueur * S.joueurs.length;
    S.tour = 0;
    function plateau(cibles) {
      return '<div class="mj-territoires">' + noms.map(function (n, i) {
        var cible = cibles && cibles.indexOf(i) >= 0;
        return '<' + (cible ? 'button data-cible="' + i + '"' : 'div') + ' style="' +
          (proprio[i] >= 0 ? 'background:hsl(' + (proprio[i] * 90) + ',70%,35%);' : '') +
          (cible ? 'outline:3px solid #FBBF24;cursor:pointer;color:#fff;font:inherit' : '') + '">' +
          n + (proprio[i] >= 0 ? '<br>' + esc(S.joueurs[proprio[i]]) : cible ? '<br>🎯' : '') +
          '</' + (cible ? 'button' : 'div') + '>';
      }).join('') + '</div>';
    }
    function terminer() {
      S.scores = S.joueurs.map(function (_, i) {
        return proprio.filter(function (p) { return p === i; }).length * 100; });
      if (S.stats) S.joueurs.forEach(function (_, i) {
        S.stats[i].gagnes = S.scores[i]; });
      return finPartie('🗺️ Conquête du Monde — 100 pts par territoire possédé.');
    }
    function avancer() { tours++; S.tour = (S.tour + 1) % S.joueurs.length; tour(); }
    function tour() {
      if (tours >= maxTours) return terminer();
      var miens = proprio.map(function (p, i) { return p === S.tour ? i : -1; })
        .filter(function (i) { return i >= 0; });
      var adjacents = [];
      miens.forEach(function (i) { voisinsTerritoire(i).forEach(function (v) {
        if (proprio[v] !== S.tour && adjacents.indexOf(v) < 0) adjacents.push(v); }); });
      var d = montrer('<h2>🗺️ Conquête du Monde</h2>' + scoresHtml() + plateau(adjacents) +
        '<p class="mj-note">Tour ' + (Math.floor(tours / S.joueurs.length) + 1) + '/' + toursParJoueur +
        ' · à <b>' + esc(S.joueurs[S.tour]) + '</b> : touche un territoire voisin 🎯.' +
        '<br>Neutre = question de culture · ennemi = duel d’estimation.</p><div id="mj-msg"></div>');
      if (!adjacents.length) {
        d.querySelector('#mj-msg').innerHTML =
          '<p>🏰 Aucun voisin à conquérir ce tour.</p><button class="mj-btn" id="mj-suite">Au suivant →</button>';
        d.querySelector('#mj-suite').onclick = avancer;
        return;
      }
      function attaquer(cible) {
        if (proprio[cible] < 0) questionNeutre(cible);
        else duelEstimation(cible);
      }
      d.querySelectorAll('[data-cible]').forEach(function (b) {
        b.onclick = function () { attaquer(Number(b.dataset.cible)); };
      });
      if (estBot(S.tour)) {
        verrouillerPourBot(d, S.tour, '[data-cible]');
        var attaquantBot = S.tour;
        botApres(attaquantBot, function () {
          /* Stratégie : neutre d'abord (question), sinon attaquer le
             joueur en tête ; centralité = futurs voisins. */
          var cible = meilleurBot(attaquantBot, adjacents, function (c) {
            var score = voisinsTerritoire(c).length * 6;
            if (proprio[c] < 0) score += 100;
            else score += proprio.filter(function (p) {
              return p === proprio[c]; }).length * 9;
            return score;
          });
          attaquer(cible);
        });
      }
    }
    function questionNeutre(cible) {
      var q = questions[qi++ % questions.length];
      var d = montrer('<h2>🗺️ Conquérir ' + noms[cible] + '</h2>' + plateau(null) +
        '<p class="mj-question">' + esc(q[0]) + '</p><div class="mj-choix">' +
        q[1].map(function (c, i) { return '<button data-c="' + i + '">' + esc(c) + '</button>'; }).join('') +
        '</div><div id="mj-msg"></div>');
      function repondreConquete(choix) {
          d.querySelectorAll('[data-c]').forEach(function (x) { x.disabled = true; });
          var bon = choix === q[2];
          if (bon) { proprio[cible] = S.tour; if (S.stats) S.stats[S.tour].bonnes++; }
          else if (S.stats) S.stats[S.tour].mauvaises++;
          d.querySelector('#mj-msg').innerHTML =
            '<p role="status" class="mj-feedback ' + (bon ? 'bon' : 'mauvais') + '">' +
            (bon ? '🏴 ' + noms[cible] + ' est à toi !' : '❌ Raté. Réponse : ' + esc(q[1][q[2]])) + '</p>' +
            '<button class="mj-btn" id="mj-suite">Au suivant →</button>';
          d.querySelector('#mj-suite').onclick = avancer;
      }
      d.querySelectorAll('[data-c]').forEach(function (b) {
        b.onclick = function () {
          repondreConquete(Number(b.dataset.c)); };
      });
      if (estBot(S.tour)) {
        verrouillerPourBot(d, S.tour, '[data-c]');
        var joueurBot = S.tour;
        botApres(joueurBot, function () {
          repondreConquete(choixBot(joueurBot, q[1].length, q[2]));
        });
      }
    }
    function duelEstimation(cible) {
      var est = ESTIMATIONS[Math.floor(Math.random() * ESTIMATIONS.length)];
      var defenseur = proprio[cible], attaquant = S.tour, reponses = {};
      function demander(joueur, suite) {
        passeAppareil(joueur, function () {
          if (estBot(joueur)) {
            reponses[joueur] = estimerBot(joueur, est[1]);
            return suite();
          }
          var d2 = montrer('<h2>⚔️ Duel pour ' + noms[cible] + '</h2>' +
            '<p class="mj-question">' + esc(est[0]) + '</p>' +
            '<input id="mj-num" type="number" inputmode="decimal" placeholder="Ton estimation secrète">' +
            '<button class="mj-btn" id="mj-val">Valider en secret</button>');
          d2.querySelector('#mj-val').onclick = function () {
            var v = Number(d2.querySelector('#mj-num').value);
            if (!isFinite(v) || d2.querySelector('#mj-num').value === '') return;
            reponses[joueur] = v; suite(); };
        });
      }
      demander(attaquant, function () { demander(defenseur, function () {
        var da = Math.abs(reponses[attaquant] - est[1]);
        var dd = Math.abs(reponses[defenseur] - est[1]);
        var gagne = da < dd; /* égalité : le défenseur conserve */
        if (gagne) proprio[cible] = attaquant;
        if (S.stats) { S.stats[gagne ? attaquant : defenseur].bonnes++;
          S.stats[gagne ? defenseur : attaquant].mauvaises++; }
        var d3 = montrer('<h2>⚔️ ' + noms[cible] + '</h2>' + plateau(null) +
          '<p class="mj-question">Réponse : ' + est[1] + '</p>' +
          '<p>' + esc(S.joueurs[attaquant]) + ' : ' + reponses[attaquant] + ' · ' +
          esc(S.joueurs[defenseur]) + ' : ' + reponses[defenseur] + '</p>' +
          '<p role="status" class="mj-feedback ' + (gagne ? 'bon' : 'mauvais') + '">' +
          (gagne ? '🏴 Territoire conquis !' : '🛡️ Défense réussie' +
            (da === dd ? ' (égalité : le défenseur garde)' : '') + '.') + '</p>' +
          '<button class="mj-btn" id="mj-suite">Continuer →</button>');
        d3.querySelector('#mj-suite').onclick = avancer;
      }); });
    }
    tour();
  }
  function justeChiffre() {
    var qs = melanger(ESTIMATIONS).slice(0, 6), qi = 0;
    function manche() {
      if (qi >= qs.length) return finPartie('🔢 Le Juste Chiffre — 6 manches.');
      var q = qs[qi], estimations = [], joueur = 0;
      function demander() {
        if (joueur >= S.joueurs.length) return miser();
        passeAppareil(joueur, function () {
          if (estBot(joueur)) {
            estimations[joueur] = estimerBot(joueur, q[1]);
            joueur++; return demander();
          }
          var d = montrer('<h2>🔢 Le Juste Chiffre</h2>' + scoresHtml() +
            '<p class="mj-note">Manche ' + (qi + 1) + '/' + qs.length + '</p>' +
            '<div class="mj-panel"><p class="mj-question">' + esc(q[0]) + '</p></div>' +
            '<input id="mj-num" type="number" inputmode="decimal" placeholder="Ton estimation secrète">' +
            '<button class="mj-btn" id="mj-val">Verrouiller</button>');
          d.querySelector('#mj-val').onclick = function () {
            var champ = d.querySelector('#mj-num');
            if (champ.value === '' || !isFinite(Number(champ.value))) return;
            estimations[joueur] = Number(champ.value); joueur++; demander(); };
        });
      }
      function miser() {
        var mises = S.joueurs.map(function () { return []; }), j = 0;
        function tourMise() {
          if (j >= S.joueurs.length) return reveler(mises);
          passeAppareil(j, function () {
            if (estBot(j)) {
              /* Jetons secrets : Spark mise sur l'estimation la
                 plus proche de la valeur qu'il croit vraie (exacte
                 s'il sait, estimée sinon). Écran jamais affiché :
                 les estimations des autres restent secrètes. */
              var percue = saitBot(j) ? q[1] : estimerBot(j, q[1]);
              var choixBotJetons = [];
              for (var t = 0; t < 3; t++) {
                choixBotJetons.push(meilleurBot(j,
                  estimations.map(function (_, x) { return x; }),
                  function (x) {
                    return -Math.abs(estimations[x] - percue); }));
              }
              mises[j] = choixBotJetons; j++; return tourMise();
            }
            var jetons = 3, choix = [];
            var d = montrer('<h2>🎰 Mise tes jetons</h2>' +
              '<p class="mj-question">' + esc(q[0]) + '</p>' +
              '<p class="mj-note">' + esc(S.joueurs[j]) + ' : mise tes 3 jetons sur l’estimation ' +
              'que tu crois la plus proche (la tienne ou une autre).</p>' +
              '<p class="mj-jetons" id="mj-jetons">🪙🪙🪙</p>' +
              '<div class="mj-choix">' + estimations.map(function (e, i) {
                return '<button data-m="' + i + '">' + esc(S.joueurs[i]) + ' : ' + e + '</button>'; }).join('') + '</div>' +
              '<p id="mj-msg"></p>');
            d.querySelectorAll('[data-m]').forEach(function (b) {
              b.onclick = function () {
                if (!jetons) return;
                choix.push(Number(b.dataset.m)); jetons--;
                d.querySelector('#mj-jetons').textContent = '🪙'.repeat(jetons) || '—';
                d.querySelector('#mj-msg').textContent = 'Jetons restants : ' + jetons;
                if (!jetons) { mises[j] = choix; j++; tourMise(); }
              };
            });
          });
        }
        tourMise();
      }
      function reveler(mises) {
        var ecarts = estimations.map(function (e) { return Math.abs(e - q[1]); });
        var minEcart = Math.min.apply(null, ecarts);
        var gagnants = ecarts.map(function (e, i) { return e === minEcart ? i : -1; })
          .filter(function (i) { return i >= 0; });
        var details = S.joueurs.map(function () { return 0; });
        gagnants.forEach(function (i) {
          var p = estimations[i] === q[1] ? 150 : 100;
          details[i] += p; pts(i, p, true);
        });
        mises.forEach(function (m, i) {
          m.forEach(function (cible) {
            var p = gagnants.indexOf(cible) >= 0 ? 30 : -10;
            details[i] += p; pts(i, p, null);
          });
        });
        var d = montrer('<h2>🔢 Réponse : ' + q[1] + '</h2>' +
          '<div class="mj-choix">' + estimations.map(function (e, i) {
            return '<button disabled>' + (gagnants.indexOf(i) >= 0 ? '⭐ ' : '') +
              esc(S.joueurs[i]) + ' : ' + e + ' (' + (details[i] >= 0 ? '+' : '') + details[i] + ' pts)</button>';
          }).join('') + '</div>' + scoresHtml() +
          '<button class="mj-btn" id="mj-suite">Suivant →</button>');
        d.querySelector('#mj-suite').onclick = function () { qi++; manche(); };
      }
      demander();
    }
    manche();
  }
  function arbre() {
    var animaux = melanger(ANIMAUX).slice(0, 12);
    var familles = ['Mammifère','Oiseau','Reptile','Amphibien','Poisson','Arthropode','Mollusque'];
    var series = S.joueurs.map(function () { return 0; });
    var restantes = animaux.length;
    S.tour = 0;
    function tour() {
      if (!animaux.length) return finPartie('🦉 Arbre du Vivant — 12 cartes.');
      var a = animaux[0];
      var vertebre = ['Mammifère','Oiseau','Reptile','Amphibien','Poisson'].indexOf(a[1]) >= 0;
      var d = montrer('<h2>🦉 Arbre du Vivant</h2>' + scoresHtml() +
        '<p class="mj-note">À <b>' + esc(S.joueurs[S.tour]) + '</b> · carte ' +
        (restantes - animaux.length + 1) + '/' + restantes +
        (series[S.tour] > 1 ? ' · série de ' + series[S.tour] + ' 🔥' : '') + '</p>' +
        '<div class="mj-panel"><div class="mj-gros" style="font-size:44px">🌳 ' + esc(a[0]) + '</div>' +
        '<p class="mj-note" style="text-align:center">Vertébré ou invertébré ? Choisis sa famille :</p></div>' +
        '<div class="mj-choix">' +
        familles.map(function (f) { return '<button data-f="' + f + '">' + f + '</button>'; }).join('') +
        '</div><div id="mj-msg"></div>');
      function classer(famille) {
          d.querySelectorAll('[data-f]').forEach(function (x) { x.disabled = true; });
          var bon = famille === a[1];
          series[S.tour] = bon ? series[S.tour] + 1 : 0;
          var bonus = bon && series[S.tour] % 5 === 0 ? 20 : 0;
          pts(S.tour, bon ? 10 + bonus : -5, bon);
          animaux.shift();
          d.querySelector('#mj-msg').innerHTML =
            '<p role="status" class="mj-feedback ' + (bon ? 'bon' : 'mauvais') + '">' +
            (bon ? '✅ +10' + (bonus ? ' + bonus série 20' : '') + ' !'
                 : '❌ −5. C’était : ' + a[1] + ' (' + (vertebre ? 'vertébré' : 'invertébré') + ').') +
            '</p><button class="mj-btn" id="mj-suite">Au suivant →</button>';
          d.querySelector('#mj-suite').onclick = function () {
            S.tour = (S.tour + 1) % S.joueurs.length; tour(); };
      }
      d.querySelectorAll('[data-f]').forEach(function (b) {
        b.onclick = function () { classer(b.dataset.f); };
      });
      if (estBot(S.tour)) {
        verrouillerPourBot(d, S.tour, '[data-f]');
        var joueurBot = S.tour;
        botApres(joueurBot, function () {
          classer(familles[choixBot(joueurBot, familles.length,
            familles.indexOf(a[1]))]);
        });
      }
    }
    tour();
  }
  function bluff() {
    var faits = melanger(FAITS).slice(0, 8), fi = 0;
    function manche() {
      if (fi >= faits.length) return finPartie('🤥 Vrai, Faux ou Bluff — 8 manches.');
      var narrateur = fi % S.joueurs.length;
      var fait = faits[fi];
      passeAppareil(narrateur, function () {
        if (estBot(narrateur)) {
          /* Narrateur bot : il choisit en secret, l'écran des deux
             versions n'est jamais montré aux juges. Bluff plus
             fréquent quand le niveau monte, jamais systématique. */
          var pBluff = 0.35 + 0.3 * infoBot(narrateur).agressivite;
          return annoncer(Math.random() < pBluff);
        }
        var d = montrer('<h2>🤥 À toi d’annoncer</h2>' + scoresHtml() +
          '<p class="mj-note">Manche ' + (fi + 1) + '/' + faits.length +
          ' · lis une version à voix haute, sans montrer l’écran.</p>' +
          '<div class="mj-choix"><button data-v="0">✅ Version vraie : ' + esc(fait[0]) + '</button>' +
          '<button data-v="1">🤥 Version bluff : ' + esc(fait[1]) + '</button></div>');
        d.querySelectorAll('[data-v]').forEach(function (b) {
          b.onclick = function () { annoncer(b.dataset.v === '1'); };
        });
      });
      function annoncer(estBluff) {
            var juges = S.joueurs.map(function (_, i) { return i; })
              .filter(function (i) { return i !== narrateur; });
            var ji = 0, verdicts = {};
            (function jugerSuivant() {
              if (ji >= juges.length) return reveler();
              var juge = juges[ji];
              passeAppareil(juge, function () {
                if (estBot(juge)) {
                  verdicts[juge] = choixBot(juge, 2, estBluff ? 1 : 0) === 1;
                  ji++; return jugerSuivant();
                }
                var d2 = montrer('<h2>🤥 Vrai ou Bluff ?</h2>' + scoresHtml() +
                  '<p class="mj-question">' + esc(S.joueurs[narrateur]) +
                  ' vient d’annoncer un fait. Tu y crois, ' + esc(S.joueurs[juge]) + ' ?</p>' +
                  '<div class="mj-buzz"><button id="mj-vrai">✅ Vrai</button>' +
                  '<button id="mj-bluff">🤥 Bluff</button></div>');
                d2.querySelector('#mj-vrai').onclick = function () {
                  verdicts[juge] = false; ji++; jugerSuivant(); };
                d2.querySelector('#mj-bluff').onclick = function () {
                  verdicts[juge] = true; ji++; jugerSuivant(); };
              }, 'À toi de juger, sans avoir vu l’écran précédent.');
            })();
            function reveler() {
              var lignes = juges.map(function (juge) {
                var devine = verdicts[juge] === estBluff;
                if (devine) pts(juge, estBluff ? 150 : 100, true);
                else { pts(narrateur, 50, null); if (S.stats) S.stats[juge].mauvaises++; }
                return '<button disabled>' + (devine ? '🎯' : '😏') + ' ' + esc(S.joueurs[juge]) +
                  ' a dit « ' + (verdicts[juge] ? 'Bluff' : 'Vrai') + ' »' +
                  (devine ? ' +' + (estBluff ? 150 : 100) : ' — piégé !') + '</button>';
              }).join('');
              var d3 = montrer('<h2>' + (estBluff ? '🤥 C’était un bluff !' : '✅ C’était vrai !') + '</h2>' +
                '<div class="mj-panel"><p class="mj-question">Le vrai fait : ' + esc(fait[0]) + '</p></div>' +
                '<div class="mj-choix">' + lignes + '</div>' + scoresHtml() +
                '<button class="mj-btn" id="mj-suite">Manche suivante →</button>');
              d3.querySelector('#mj-suite').onclick = function () { fi++; manche(); };
            }
      }
    }
    manche();
  }

  function penalty() {
    var zones = ['Haut gauche','Haut centre','Haut droite','Bas gauche','Bas centre','Bas droite'];
    var buts = [0, 0], tir = 0, questions = melanger(QUIZ_FOOT);
    function manche() {
      if (tir >= 10 && buts[0] !== buts[1]) {
        S.scores = buts.map(function (b) { return b * 100; });
        return finPartie('🥅 Penalty Quiz — ' + buts[0] + ' à ' + buts[1]);
      }
      if (tir >= 16) { S.scores = buts.map(function (b) { return b * 100; });
        return finPartie('🥅 Penalty Quiz — égalité après mort subite.'); }
      var tireur = tir % 2, gardien = 1 - tireur, choix = {};
      function demander(joueur, role, suite) {
        passeAppareil(joueur, function () {
          if (estBot(joueur)) {
            /* Zone secrète : coins préférés au tir, plongeon varié
               au but ; jamais affichée avant la révélation. */
            choix[joueur] = meilleurBot(joueur,
              zones.map(function (_, z) { return z; }),
              function (z) {
                var coin = (z % 3 !== 1);
                return (role === 'tireur' ? (coin ? 10 : 3)
                  : (coin ? 7 : 5)) + Math.random() * 4;
              });
            return suite();
          }
          var d = montrer('<h2>🥅 Tir ' + (Math.floor(tir / 2) + 1) + (tir >= 10 ? ' · mort subite' : '') + '</h2>' +
            '<p class="mj-question">' + esc(S.joueurs[joueur]) + ', ' + role + ' : choisis ta zone en secret.</p>' +
            '<div class="mj-grille16" style="grid-template-columns:repeat(3,1fr)">' +
            zones.map(function (z, i) { return '<button data-z="' + i + '">' + z + '</button>'; }).join('') + '</div>');
          d.querySelectorAll('[data-z]').forEach(function (b) {
            b.onclick = function () { choix[joueur] = Number(b.dataset.z); suite(); }; });
        });
      }
      demander(tireur, 'tireur', function () { demander(gardien, 'gardien', function () {
        var q = questions[tir % questions.length], repondu = {};
        var debut = Date.now();
        var d = montrer('<h2>🥅 Question d’avantage</h2>' +
          '<p class="mj-note">Chacun répond à tour de rôle en secret, le plus rapide juste prend l’avantage.</p>' +
          '<button class="mj-btn" id="mj-go">Commencer</button>');
        d.querySelector('#mj-go').onclick = function () { repondre(tireur); };
        function repondre(joueur) {
          passeAppareil(joueur, function () {
            if (estBot(joueur)) {
              /* Temps de réponse simulé = délai du niveau : Dieu
                 prend l'avantage, Normal laisse sa chance. */
              repondu[joueur] = { bon: saitBot(joueur),
                temps: delaiBot(joueur) };
              if (joueur === tireur) repondre(gardien); else conclure();
              return;
            }
            var t0 = Date.now();
            var d2 = montrer('<p class="mj-question">' + esc(q[0]) + '</p><div class="mj-choix">' +
              q[1].map(function (c, i) { return '<button data-c="' + i + '">' + esc(c) + '</button>'; }).join('') + '</div>');
            d2.querySelectorAll('[data-c]').forEach(function (b) {
              b.onclick = function () {
                repondu[joueur] = { bon: Number(b.dataset.c) === q[2], temps: Date.now() - t0 };
                if (joueur === tireur) repondre(gardien); else conclure();
              };
            });
          });
        }
        function conclure() {
          var avantage = null;
          if (repondu[tireur].bon && (!repondu[gardien].bon || repondu[tireur].temps <= repondu[gardien].temps)) avantage = tireur;
          else if (repondu[gardien].bon) avantage = gardien;
          var but;
          if (choix[tireur] !== choix[gardien]) but = true;
          else but = avantage === tireur; /* tir précis si avantage tireur */
          if (avantage === gardien && choix[tireur] !== choix[gardien] &&
              Math.abs(choix[tireur] - choix[gardien]) === 1) but = false; /* indice zone voisine */
          if (but) buts[tireur]++;
          var d3 = montrer('<h2>' + (but ? '⚽ BUUUT !' : '🧤 Arrêté !') + '</h2>' +
            '<p class="mj-question">' + esc(S.joueurs[tireur]) + ' visait « ' + zones[choix[tireur]] +
            ' », ' + esc(S.joueurs[gardien]) + ' plongeait « ' + zones[choix[gardien]] + ' ».</p>' +
            '<p>Score des tirs : ' + esc(S.joueurs[0]) + ' ' + buts[0] + ' — ' + buts[1] + ' ' + esc(S.joueurs[1]) + '</p>' +
            '<button class="mj-btn" id="mj-suite">Tir suivant →</button>');
          d3.querySelector('#mj-suite').onclick = function () { tir++; manche(); };
        }
      }); });
    }
    manche();
  }
  function chaine() {
    var vies = S.joueurs.map(function () { return 3; });
    var courant = CHAINE[Math.floor(Math.random() * CHAINE.length)][0];
    var vus = [courant]; S.tour = 0;
    function tour() {
      var vivants = vies.map(function (v, i) { return v > 0 ? i : -1; }).filter(function (i) { return i >= 0; });
      if (vivants.length <= 1) {
        if (vivants.length) S.scores[vivants[0]] += 300;
        return finPartie('🔗 La Chaîne des Transferts');
      }
      if (!vies[S.tour]) { S.tour = (S.tour + 1) % S.joueurs.length; return tour(); }
      var precedent = CHAINE.filter(function (c) { return c[0] === courant; })[0];
      var d = montrer('<h2>🔗 La Chaîne des Transferts</h2>' + scoresHtml() +
        '<p class="mj-note">Vies : ' + S.joueurs.map(function (j, i) { return esc(j) + ' ' + '❤️'.repeat(vies[i]); }).join(' · ') + '</p>' +
        '<p class="mj-question">Après <b>' + esc(courant) + '</b> (' + precedent[1].join(', ') + '), ' +
        esc(S.joueurs[S.tour]) + ' cite un joueur ayant porté un de ces maillots. 20 secondes !</p>' +
        '<input id="mj-rep" placeholder="Nom du joueur" list="mj-liste">' +
        '<datalist id="mj-liste">' + CHAINE.map(function (c) { return '<option value="' + esc(c[0]) + '">'; }).join('') + '</datalist>' +
        '<button class="mj-btn" id="mj-val">Valider</button><div id="mj-msg"></div>');
      var debut = Date.now(), chaineFaite = false;
      function validerChaine(rep) {
        if (chaineFaite) return;
        chaineFaite = true;
        var tropLent = Date.now() - debut > 20000;
        var v = chaineValide(rep, courant, vus);
        var msg = d.querySelector('#mj-msg');
        if (v.ok && !tropLent) {
          var vrai = CHAINE.filter(function (c) { return norm(c[0]) === norm(rep); })[0][0];
          courant = vrai; vus.push(vrai); S.scores[S.tour] += 50;
          msg.innerHTML = '<p>✅ Maillot commun : ' + esc(v.club) + ' ! +50</p>';
        } else {
          vies[S.tour]--;
          msg.innerHTML = '<p>❌ ' + (tropLent ? 'Trop lent !' : v.raison === 'repetition' ? 'Déjà cité !' :
            v.raison === 'inconnu' ? 'Joueur hors base vérifiée.' : 'Aucun maillot commun.') + ' −1 vie.</p>';
        }
        msg.innerHTML += '<button class="mj-btn" id="mj-suite">Au suivant →</button>';
        d.querySelector('#mj-suite').onclick = function () {
          S.tour = (S.tour + 1) % S.joueurs.length; tour(); };
      }
      d.querySelector('#mj-val').onclick = function () {
        validerChaine(d.querySelector('#mj-rep').value.trim()); };
      if (estBot(S.tour)) {
        verrouillerPourBot(d, S.tour, '#mj-rep,#mj-val');
        var joueurBot = S.tour;
        botApres(joueurBot, function () {
          var valides = CHAINE.map(function (c) { return c[0]; })
            .filter(function (nom) {
              return chaineValide(nom, courant, vus).ok; });
          var repBot;
          if (valides.length && saitBot(joueurBot)) {
            /* Meilleur maillon : celui qui ouvre le plus de clubs. */
            repBot = meilleurBot(joueurBot, valides, function (nom) {
              var c = CHAINE.filter(function (x) {
                return x[0] === nom; })[0];
              return c[1].length * 10;
            });
          } else {
            var invalides = CHAINE.map(function (c) { return c[0]; })
              .filter(function (nom) {
                return !chaineValide(nom, courant, vus).ok &&
                  vus.indexOf(nom) < 0; });
            repBot = hasardBot(invalides) || hasardBot(vus) || courant;
          }
          var champ = d.querySelector('#mj-rep');
          if (champ) champ.value = repBot;
          validerChaine(repBot);
        });
      }
    }
    tour();
  }
  function onze() {
    var equipes = [[], []], tourDraft = 0;
    var criteres = melanger(CRITERES_DRAFT);
    function draft() {
      if (tourDraft >= 22) return match();
      var joueur = tourDraft % 2, crit = criteres[Math.floor(tourDraft / 2) % criteres.length];
      var pris = equipes[0].concat(equipes[1]);
      var options = crit[1].filter(function (n) { return pris.indexOf(n) < 0; });
      if (!options.length) { tourDraft++; return draft(); }
      var d = montrer('<h2>⭐ Le Onze de Légende</h2>' +
        '<p class="mj-note">Choix ' + (equipes[joueur].length + 1) + '/11 · à ' + esc(S.joueurs[joueur]) + '</p>' +
        '<p class="mj-question">Critère : ' + esc(crit[0]) + '</p>' +
        '<div class="mj-choix">' + options.map(function (n) {
          return '<button data-n="' + esc(n) + '">' + esc(n) + ' · valeur de jeu ' + (VALEUR_JEU[n] || 85) + '</button>';
        }).join('') + '</div>' +
        '<p class="mj-note">' + esc(S.joueurs[0]) + ' : ' + equipes[0].join(', ') + '<br>' +
        esc(S.joueurs[1]) + ' : ' + equipes[1].join(', ') + '</p>');
      function choisirDraft(nom) {
        equipes[joueur].push(nom); tourDraft++; draft();
      }
      d.querySelectorAll('[data-n]').forEach(function (b) {
        b.onclick = function () { choisirDraft(b.dataset.n); }; });
      if (estBot(joueur)) {
        verrouillerPourBot(d, joueur, '[data-n]');
        botApres(joueur, function () {
          /* Draft : meilleure valeur de jeu, bruit selon le niveau. */
          choisirDraft(meilleurBot(joueur, options, function (nom) {
            return VALEUR_JEU[nom] || 85;
          }));
        });
      }
    }
    function match() {
      var forces = equipes.map(function (e) {
        return e.reduce(function (s, n) { return s + (VALEUR_JEU[n] || 85); }, 0) / Math.max(1, e.length); });
      var buts = forces.map(function (f, i) {
        var base = Math.max(0, Math.round((f - forces[1 - i]) / 2 + Math.random() * 3));
        return Math.min(5, base); });
      S.scores = buts.map(function (b, i) { return Math.round(forces[i] * 10) + b * 100; });
      finPartie('⭐ Match simulé : ' + esc(S.joueurs[0]) + ' ' + buts[0] + ' — ' + buts[1] + ' ' +
        esc(S.joueurs[1]) + ' · forces ' + forces[0].toFixed(1) + ' vs ' + forces[1].toFixed(1) +
        ' (valeurs de jeu eMovie).');
    }
    draft();
  }
  function plusMoins() {
    var paires = [], pool = melanger(BUTS_CDM);
    for (var i = 0; i + 1 < pool.length && paires.length < S.manches * 2; i += 2)
      if (pool[i][1] !== pool[i + 1][1]) paires.push([pool[i], pool[i + 1]]);
    var pi = 0, vies = S.joueurs.map(function () { return 3; });
    function manche() {
      var vivants = vies.filter(function (v) { return v > 0; }).length;
      if (pi >= paires.length || vivants <= 1) {
        vies.forEach(function (v, i) { if (v > 0) S.scores[i] += 200; });
        return finPartie('📊 Plus ou Moins Foot — buts en Coupe du monde.');
      }
      var paire = paires[pi], reponses = {}, joueur = 0;
      function demander() {
        if (joueur >= S.joueurs.length) return reveler();
        if (!vies[joueur]) { joueur++; return demander(); }
        passeAppareil(joueur, function () {
          if (estBot(joueur)) {
            var bonBot = paire[0][1] > paire[1][1] ? 0 : 1;
            reponses[joueur] = choixBot(joueur, 2, bonBot);
            joueur++; return demander();
          }
          var d = montrer('<h2>📊 Qui a marqué le plus en Coupe du monde ?</h2>' +
            '<div class="mj-buzz"><button data-r="0">' + esc(paire[0][0]) + '</button>' +
            '<button data-r="1">' + esc(paire[1][0]) + '</button></div>');
          d.querySelectorAll('[data-r]').forEach(function (b) {
            b.onclick = function () { reponses[joueur] = Number(b.dataset.r); joueur++; demander(); }; });
        });
      }
      function reveler() {
        var bon = paire[0][1] > paire[1][1] ? 0 : 1;
        Object.keys(reponses).forEach(function (j) {
          if (reponses[j] === bon) S.scores[j] += 100; else vies[j]--; });
        var d = montrer('<h2>📊 ' + esc(paire[bon][0]) + ' : ' + paire[bon][1] + ' buts</h2>' +
          '<p class="mj-question">' + esc(paire[0][0]) + ' ' + paire[0][1] + ' — ' + paire[1][1] + ' ' + esc(paire[1][0]) + '</p>' +
          '<p class="mj-note">Vies : ' + S.joueurs.map(function (j, i) { return esc(j) + ' ' + '❤️'.repeat(Math.max(0, vies[i])); }).join(' · ') + '</p>' +
          scoresHtml() + '<button class="mj-btn" id="mj-suite">Suivant →</button>');
        d.querySelector('#mj-suite').onclick = function () { pi++; manche(); };
      }
      demander();
    }
    manche();
  }
  function coach() {
    var moments = [
      ['75e, 1-1. Ton ailier est cramé.', 'Changement offensif', 'Pressing haut', 'Bloc bas'],
      ['Ton milieu perd tous les duels.', 'Renforcer le milieu', 'Jouer long', 'Laisser faire'],
      ['L’adversaire presse très haut.', 'Sortir en une touche', 'Dégager loin', 'Ralentir'],
      ['Corner pour toi, 88e.', 'Monter les défenseurs', 'Jouer court', 'Garder le ballon'],
      ['Ton buteur est muselé.', 'Permuter les attaquants', 'Centrer plus', 'Tirer de loin'],
      ['Il reste 5 minutes, tu mènes 2-1.', 'Casser le rythme', 'Continuer d’attaquer', 'Défendre à 11']
    ];
    var questions = melanger(QUIZ_FOOT), mi = 0, momentum = [0, 0];
    function manche() {
      if (mi >= moments.length) {
        S.scores = momentum.map(function (m) { return m * 100; });
        return finPartie('📋 Coach Tactique — momentum ' + momentum[0] + ' à ' + momentum[1] + '.');
      }
      var m = moments[mi], q = questions[mi % questions.length], choix = {}, reussi = {};
      function demander(joueur, suite) {
        passeAppareil(joueur, function () {
          if (estBot(joueur)) {
            /* Action secrète (la 1re est le choix tactique fort) +
               question pour la débloquer, selon la précision. */
            choix[joueur] = m[1 + choixBot(joueur, 3, 0)];
            reussi[joueur] = saitBot(joueur);
            return suite();
          }
          var d = montrer('<h2>📋 Moment clé ' + (mi + 1) + '/' + moments.length + '</h2>' +
            '<p class="mj-question">' + esc(m[0]) + '</p>' +
            '<p class="mj-note">' + esc(S.joueurs[joueur]) + ', ton action secrète :</p>' +
            '<div class="mj-choix">' + m.slice(1).map(function (a, i) {
              return '<button data-a="' + i + '">' + esc(a) + '</button>'; }).join('') + '</div>');
          d.querySelectorAll('[data-a]').forEach(function (b) {
            b.onclick = function () {
              choix[joueur] = m[1 + Number(b.dataset.a)];
              var d2 = montrer('<p class="mj-note">Réponds juste pour débloquer ton action :</p>' +
                '<p class="mj-question">' + esc(q[0]) + '</p><div class="mj-choix">' +
                q[1].map(function (c, i) { return '<button data-c="' + i + '">' + esc(c) + '</button>'; }).join('') + '</div>');
              d2.querySelectorAll('[data-c]').forEach(function (bb) {
                bb.onclick = function () { reussi[joueur] = Number(bb.dataset.c) === q[2]; suite(); }; });
            };
          });
        });
      }
      demander(0, function () { demander(1, function () {
        [0, 1].forEach(function (j) { if (reussi[j]) momentum[j]++; });
        var d = montrer('<h2>📋 ' + esc(m[0]) + '</h2>' +
          '<p class="mj-question">' + esc(S.joueurs[0]) + ' : ' + esc(choix[0]) + (reussi[0] ? ' ✅ débloqué' : ' ❌ raté') + '<br>' +
          esc(S.joueurs[1]) + ' : ' + esc(choix[1]) + (reussi[1] ? ' ✅ débloqué' : ' ❌ raté') + '</p>' +
          '<p>Momentum : ' + momentum[0] + ' — ' + momentum[1] + '</p>' +
          '<button class="mj-btn" id="mj-suite">Moment suivant →</button>');
        d.querySelector('#mj-suite').onclick = function () { mi++; manche(); };
      }); });
    }
    manche();
  }

  function emojiCine() { emojiJeu(EMOJI_CINE, '🎬 Émoji Ciné', 'Le titre…'); }
  function emojiJeu(banque, titre, placeholder, options) {
    options = options || {};
    var cartes = melanger(banque).slice(0, options.nb || S.manches * 2), ci = 0;
    function manche() {
      if (ci >= cartes.length) return finPartie(titre);
      var carte = cartes[ci], bloque = {}, indiceVu = false, resolue = false;
      var phase = 'buzz', jetonBuzz = 0;
      function programmerBots() {
        var jeton = ++jetonBuzz;
        programmerBuzzBots(S.joueurs.map(function (_, x) { return x; }),
          function (i) { return phase === 'buzz' && !resolue &&
            !bloque[i] && jeton === jetonBuzz; },
          function (i) { repondre(i); });
      }
      var d = montrer('<h2>' + titre + '</h2>' + scoresHtml() +
        '<p class="mj-note">Énigme ' + (ci + 1) + '/' + cartes.length + ' · buzze quand tu sais !</p>' +
        '<div class="mj-panel"><div class="mj-gros">' + carte[0] + '</div></div>' +
        '<div class="mj-buzz">' + S.joueurs.slice(0, 2).map(function (j, i) {
          return '<button data-buzz="' + i + '">🔔 ' + esc(j) + '</button>'; }).join('') + '</div>' +
        (S.joueurs.length > 2 ? '<div class="mj-choix">' + S.joueurs.slice(2).map(function (j, i) {
          return '<button data-buzz="' + (i + 2) + '">🔔 ' + esc(j) + '</button>'; }).join('') + '</div>' : '') +
        (options.indiceBonus
          ? '<button class="mj-btn alt" id="mj-indice">💡 Indice bonus (réponse à 60 pts)</button>' : '') +
        '<div id="mj-zone"></div>');
      var btnIndice = d.querySelector('#mj-indice');
      if (btnIndice) btnIndice.onclick = function () {
        indiceVu = true; btnIndice.disabled = true;
        d.querySelector('#mj-zone').innerHTML =
          '<p class="mj-note">💡 La réponse commence par « ' + esc(carte[1].charAt(0)) +
          ' » et compte ' + carte[1].replace(/\s/g, '').length + ' lettres.</p>';
      };
      d.querySelectorAll('[data-buzz]').forEach(function (b) {
        b.onclick = function () { repondre(Number(b.dataset.buzz)); }; });
      function terminer(html) {
        resolue = true; phase = 'fini'; jetonBuzz++;
        var zone = d.querySelector('#mj-zone');
        zone.innerHTML = html + '<button class="mj-btn" id="mj-suite">Suivant →</button>';
        d.querySelector('#mj-suite').onclick = function () { ci++; manche(); };
      }
      function repondre(joueur) {
        if (resolue || bloque[joueur] || phase !== 'buzz') return;
        phase = 'reponse'; jetonBuzz++;
        d.querySelectorAll('[data-buzz]').forEach(function (bb) { bb.disabled = true; });
        var zone = d.querySelector('#mj-zone');
        zone.innerHTML = '<p class="mj-question">À ' + esc(S.joueurs[joueur]) + ' :</p>' +
          '<input id="mj-rep" placeholder="' + placeholder + '" autocomplete="off">' +
          '<button class="mj-btn" id="mj-val">Valider</button>';
        function valider(repForcee) {
          if (resolue) return;
          var saisie = repForcee != null ? repForcee
            : zone.querySelector('#mj-rep').value;
          if (reponseOk(saisie, carte[1])) {
            var gain = indiceVu ? 60 : 100;
            pts(joueur, gain, true);
            terminer('<p role="status" class="mj-feedback bon">✅ ' + esc(carte[1]) + ' ! +' + gain + ' pts</p>');
          } else {
            bloque[joueur] = true;
            if (options.penalite) pts(joueur, -options.penalite, false);
            else if (S.stats) S.stats[joueur].mauvaises++;
            var restants = S.joueurs.filter(function (_, i) { return !bloque[i]; }).length;
            if (!restants) {
              terminer('<p role="status" class="mj-feedback mauvais">❌ Personne n’a trouvé. C’était : <b>' +
                esc(carte[1]) + '</b></p>');
            } else {
              phase = 'buzz';
              zone.innerHTML = '<p role="status" class="mj-feedback mauvais">❌ Non' +
                (options.penalite ? ', −' + options.penalite + ' pts' : '') +
                '. ' + esc(S.joueurs[joueur]) + ' est bloqué, un autre peut buzzer.</p>';
              d.querySelectorAll('[data-buzz]').forEach(function (bb) {
                bb.disabled = !!bloque[Number(bb.dataset.buzz)]; });
              programmerBots();
            }
          }
        }
        zone.querySelector('#mj-val').onclick = function () { valider(); };
        zone.querySelector('#mj-rep').addEventListener('keydown', function (e) {
          if (e.key === 'Enter') { e.preventDefault(); valider(); } });
        if (estBot(joueur)) {
          zone.querySelector('#mj-rep').disabled = true;
          zone.querySelector('#mj-val').disabled = true;
          botApres(joueur, function () {
            var repBot;
            if (saitBot(joueur)) repBot = carte[1];
            else {
              var autres = banque.map(function (c) { return c[1]; })
                .filter(function (t) { return !reponseOk(t, carte[1]); });
              repBot = hasardBot(autres) || 'Je ne sais pas';
            }
            var champ = zone.querySelector('#mj-rep');
            if (champ) champ.value = repBot;
            valider(repBot);
          }, 0.6);
        }
      }
      programmerBots();
    }
    manche();
  }
  function pixel() {
    var cartes = melanger(PIXEL).slice(0, S.manches * 2), ci = 0;
    function manche() {
      if (ci >= cartes.length) return finPartie('🖼️ Pixel Mystère');
      var carte = cartes[ci], flou = 24, bloque = {};
      var phase = 'buzz', jetonBuzz = 0;
      function programmerBots() {
        var jeton = ++jetonBuzz;
        programmerBuzzBots(S.joueurs.map(function (_, x) { return x; }),
          function (i) { return phase === 'buzz' && !bloque[i] &&
            jeton === jetonBuzz; },
          function (i) { buzzer(i); });
      }
      var d = montrer('<h2>🖼️ Pixel Mystère</h2>' + scoresHtml() +
        '<div class="mj-gros" id="mj-img" style="filter:blur(' + flou + 'px);font-size:120px">' + carte[0] + '</div>' +
        '<p class="mj-note">Plus tu réponds tôt, plus tu marques. Erreur = bloqué pour cette carte.</p>' +
        '<div class="mj-choix">' + S.joueurs.map(function (j, i) {
          return '<button data-buzz="' + i + '">🔔 ' + esc(j) + '</button>'; }).join('') + '</div>' +
        '<button class="mj-btn alt" id="mj-net">Dépixeliser un peu</button><div id="mj-zone"></div>');
      d.querySelector('#mj-net').onclick = function () {
        flou = Math.max(0, flou - 6);
        d.querySelector('#mj-img').style.filter = 'blur(' + flou + 'px)'; };
      function buzzer(joueur) {
          if (bloque[joueur] || phase !== 'buzz') return;
          phase = 'reponse'; jetonBuzz++;
          d.querySelectorAll('[data-buzz]').forEach(function (x) { x.disabled = true; });
          var zone = d.querySelector('#mj-zone');
          var options = melanger([carte[1]].concat(melanger(PIXEL)
            .filter(function (p) { return p[1] !== carte[1]; }).slice(0, 3)
            .map(function (p) { return p[1]; })));
          zone.innerHTML = '<p class="mj-question">À ' + esc(S.joueurs[joueur]) + ' :</p><div class="mj-choix">' +
            options.map(function (o) { return '<button data-o="' + esc(o) + '">' + esc(o) + '</button>'; }).join('') + '</div>';
          function choisirPixel(o) {
              if (phase !== 'reponse') return;
              if (o === carte[1]) {
                phase = 'fini'; jetonBuzz++;
                var pts = 40 + flou * 4; S.scores[joueur] += pts;
                if (S.stats) S.stats[joueur].bonnes++;
                d.querySelector('#mj-img').style.filter = 'none';
                zone.innerHTML = '<p>✅ ' + esc(carte[1]) + ' ! +' + pts + '</p>' +
                  '<button class="mj-btn" id="mj-suite">Suivant →</button>';
                zone.querySelector('#mj-suite').onclick = function () { ci++; manche(); };
              } else {
                bloque[joueur] = true;
                if (S.stats) S.stats[joueur].mauvaises++;
                var restants = S.joueurs.filter(function (_, x) {
                  return !bloque[x]; });
                if (!restants.length) {
                  /* Tous bloqués : on révèle au lieu de coincer la partie. */
                  phase = 'fini'; jetonBuzz++;
                  d.querySelector('#mj-img').style.filter = 'none';
                  zone.innerHTML = '<p>❌ Personne n’a trouvé. C’était : <b>' +
                    esc(carte[1]) + '</b></p>' +
                    '<button class="mj-btn" id="mj-suite">Suivant →</button>';
                  zone.querySelector('#mj-suite').onclick = function () { ci++; manche(); };
                  return;
                }
                phase = 'buzz';
                zone.innerHTML = '<p>❌ Bloqué 1 tour de dépixelisation pour ' + esc(S.joueurs[joueur]) + '.</p>';
                d.querySelectorAll('[data-buzz]').forEach(function (x) {
                  x.disabled = !!bloque[Number(x.dataset.buzz)]; });
                programmerBots();
              }
          }
          zone.querySelectorAll('[data-o]').forEach(function (bb) {
            bb.onclick = function () { choisirPixel(bb.dataset.o); };
          });
          if (estBot(joueur)) {
            zone.querySelectorAll('[data-o]').forEach(function (x) {
              x.disabled = true; });
            botApres(joueur, function () {
              choisirPixel(options[choixBot(joueur, options.length,
                options.indexOf(carte[1]))]);
            }, 0.55);
          }
      }
      d.querySelectorAll('[data-buzz]').forEach(function (b) {
        b.onclick = function () { buzzer(Number(b.dataset.buzz)); };
      });
      programmerBots();
    }
    manche();
  }
  var STYLES = [
    ['Rock', 'square', [110,110,165,110,147,110,196,165]],
    ['Jazz', 'sine', [262,330,392,494,466,392,330,262]],
    ['Électro', 'sawtooth', [220,440,220,440,330,660,330,660]],
    ['Classique', 'triangle', [523,494,440,392,440,494,523,587]],
    ['Reggae', 'sine', [196,0,247,0,196,0,294,0]],
    ['Hip-hop', 'square', [98,0,98,147,0,98,0,175]]
  ];
  function jouerMotif(style) {
    try {
      var Ctx = global.AudioContext || global.webkitAudioContext;
      if (!Ctx) return false;
      var ctx = jouerMotif.ctx || (jouerMotif.ctx = new Ctx());
      style[2].forEach(function (f, i) {
        if (!f) return;
        var o = ctx.createOscillator(), g = ctx.createGain();
        o.type = style[1]; o.frequency.value = f;
        g.gain.setValueAtTime(0.12, ctx.currentTime + i * 0.22);
        g.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + i * 0.22 + 0.2);
        o.connect(g); g.connect(ctx.destination);
        o.start(ctx.currentTime + i * 0.22); o.stop(ctx.currentTime + i * 0.22 + 0.21);
      });
      return true;
    } catch (e) { return false; }
  }
  function blind() {
    var manches = melanger(STYLES).slice(0, Math.min(S.manches, STYLES.length)), mi = 0;
    function manche() {
      if (mi >= manches.length) return finPartie('🎧 Blind Test Rétro — motifs originaux, aucun extrait sous licence.');
      var style = manches[mi], reponses = {}, joueur = 0;
      function demander() {
        if (joueur >= S.joueurs.length) return reveler();
        passeAppareil(joueur, function () {
          if (estBot(joueur)) {
            var idxBot = STYLES.map(function (x) { return x[0]; })
              .indexOf(style[0]);
            reponses[joueur] = STYLES[choixBot(joueur,
              STYLES.length, idxBot)][0];
            joueur++; return demander();
          }
          var d = montrer('<h2>🎧 Blind Test Rétro</h2>' + scoresHtml() +
            '<p class="mj-question">' + esc(S.joueurs[joueur]) + ', écoute et choisis le style.</p>' +
            '<button class="mj-btn" id="mj-ecouter">▶ Écouter le motif</button>' +
            '<div class="mj-choix">' + STYLES.map(function (s) {
              return '<button data-s="' + s[0] + '">' + s[0] + '</button>'; }).join('') + '</div>');
          d.querySelector('#mj-ecouter').onclick = function () { jouerMotif(style); };
          d.querySelectorAll('[data-s]').forEach(function (b) {
            b.onclick = function () { reponses[joueur] = b.dataset.s; joueur++; demander(); }; });
        });
      }
      function reveler() {
        Object.keys(reponses).forEach(function (j) {
          if (reponses[j] === style[0]) S.scores[j] += 100; });
        var d = montrer('<h2>🎧 C’était : ' + style[0] + '</h2>' + scoresHtml() +
          '<button class="mj-btn" id="mj-suite">Suivant →</button>');
        d.querySelector('#mj-suite').onclick = function () { mi++; manche(); };
      }
      demander();
    }
    manche();
  }
  function motInterdit(banque, titre, savant) {
    var cartes = melanger(banque).slice(0, savant ? S.joueurs.length : S.manches * 2), ci = 0;
    function manche() {
      if (ci >= cartes.length) return finPartie(titre);
      var descripteur = ci % S.joueurs.length;
      var devineur = (descripteur + 1) % S.joueurs.length;
      var carte = cartes[ci];
      passeAppareil(descripteur, function () {
        var fautes = 0, fini = false, secondes = savant ? 45 : 60;
        var descBot = estBot(descripteur);
        /* Descripteur bot : la carte et les mots interdits ne sont
           JAMAIS affichés ; Spark envoie des indices écrits filtrés
           et l'humain devine dans le champ, comme en vrai. */
        var d = montrer(descBot
          ? '<h2>🚫 ' + esc(S.joueurs[descripteur]) + ' fait deviner</h2>' +
            '<p class="mj-note">🎙️ Maître des indices : <b>🤖 ' +
            esc(S.joueurs[descripteur]) + '</b> · <span class="mj-chrono-sec" id="mj-sec">⏱ ' +
            secondes + ' s</span></p>' +
            '<div class="mj-panel"><p class="mj-note">🤖 Les indices de ' +
            esc(S.joueurs[descripteur]) + ' arrivent… devine le mot !</p>' +
            '<p id="mj-indices"></p></div>' +
            '<input id="mj-rep" placeholder="Ta réponse">' +
            '<button class="mj-btn" id="mj-val">Valider la réponse</button>' +
            '<p id="mj-msg"></p><div id="mj-qui"></div>'
          : '<h2>🚫 Fais deviner' + (savant ? '' : ' à ' + esc(S.joueurs[devineur])) + '</h2>' +
            '<p class="mj-note">🎙️ Maître des indices : <b>' + esc(S.joueurs[descripteur]) +
            '</b> · <span class="mj-chrono-sec" id="mj-sec">⏱ ' + secondes + ' s</span></p>' +
            '<div class="mj-panel"><div class="mj-gros" style="font-size:40px">' + esc(carte[0]) + '</div>' +
            '<p class="mj-note" style="text-align:center">🚫 Mots interdits : <b>' +
            carte[1].map(esc).join(' · ') + '</b></p></div>' +
            '<p class="mj-note">Décris à voix haute ou écris des indices (filtrés).</p>' +
            '<input id="mj-indice" placeholder="Indice écrit (optionnel)">' +
            '<button class="mj-btn alt" id="mj-envoyer">Envoyer l’indice</button>' +
            '<p id="mj-indices"></p>' +
            '<input id="mj-rep" placeholder="Réponse proposée">' +
            '<button class="mj-btn" id="mj-val">Valider la réponse</button>' +
            '<button class="mj-btn alt" id="mj-faute">🚨 Faute (mot interdit dit)</button>' +
            '<p id="mj-msg"></p><div id="mj-qui"></div>');
        var timer = intervalle(1000, function () {
          if (fini) { clearInterval(timer); return; }
          secondes--;
          var sec = d.querySelector('#mj-sec');
          if (!sec || !document.body.contains(d)) { clearInterval(timer); return; }
          sec.textContent = '⏱ ' + Math.max(0, secondes) + ' s';
          sec.classList.toggle('urgent', secondes <= 10);
          if (secondes <= 0) conclure(null, '⏰ Temps écoulé !');
        });
        function conclure(trouveur, texte) {
          if (fini) return; fini = true; clearInterval(timer);
          if (trouveur != null) {
            if (savant) { pts(trouveur, 100, true); pts(descripteur, 50, true); }
            else { pts(descripteur, 50, true); pts(devineur, 50, true); }
          }
          d.querySelector('#mj-msg').innerHTML = texte + ' C’était : <b>' + esc(carte[0]) + '</b>' +
            '<br><button class="mj-btn" id="mj-suite">Carte suivante →</button>';
          d.querySelector('#mj-suite').onclick = function () { ci++; manche(); };
        }
        function faute() {
          if (fini) return;
          fautes++;
          if (savant) pts(descripteur, -20, false);
          var maxFautes = savant ? 3 : 2;
          d.querySelector('#mj-msg').textContent =
            '🚨 Faute ! ' + fautes + '/' + maxFautes + (savant ? ' · −20 pts' : '');
          if (fautes >= maxFautes) conclure(null, '🚨 ' + maxFautes + ' fautes, manche terminée !');
        }
        function proposer(rep, trouveurForce) {
          if (fini) return;
          if (!reponseOk(rep, carte[0])) {
            d.querySelector('#mj-msg').textContent = '❌ Non, continue !';
            return;
          }
          if (trouveurForce != null) {
            conclure(trouveurForce, '✅ ' + esc(S.joueurs[trouveurForce]) +
              ' a trouvé ! ' + (savant ? '+100 / +50.' : '+50 chacun.'));
            return;
          }
          if (!savant || S.joueurs.length === 2) {
            conclure(devineur, '✅ Trouvé ! ' + (savant ? '+100 / +50.' : '+50 chacun.'));
            return;
          }
          var qui = d.querySelector('#mj-qui');
          qui.innerHTML = '<p class="mj-question">Qui a trouvé ? (+100)</p><div class="mj-choix">' +
            S.joueurs.map(function (j, i) {
              return i === descripteur ? '' : '<button data-qui="' + i + '">' + esc(j) + '</button>';
            }).join('') + '</div>';
          qui.querySelectorAll('[data-qui]').forEach(function (b) {
            b.onclick = function () { conclure(Number(b.dataset.qui), '✅ Trouvé ! +100 / +50.'); }; });
        }
        var btnEnvoyer = d.querySelector('#mj-envoyer');
        if (btnEnvoyer) btnEnvoyer.onclick = function () {
          if (fini) return;
          var txt = d.querySelector('#mj-indice').value;
          if (!txt.trim()) return;
          var interdit = carte[1].concat([carte[0]]).some(function (m) {
            return norm(txt).indexOf(norm(m)) >= 0; });
          if (interdit) { faute(); return; }
          d.querySelector('#mj-indices').innerHTML += '<br>💡 ' + esc(txt);
          d.querySelector('#mj-indice').value = '';
        };
        var btnFaute = d.querySelector('#mj-faute');
        if (btnFaute) btnFaute.onclick = function () { if (!fini) faute(); };
        d.querySelector('#mj-val').onclick = function () {
          proposer(d.querySelector('#mj-rep').value, null); };
        d.querySelector('#mj-rep').addEventListener('keydown', function (e) {
          if (e.key === 'Enter') { e.preventDefault();
            proposer(d.querySelector('#mj-rep').value, null); } });
        if (descBot) {
          /* Indices du bot : filtrés (aucun mot interdit), du plus
             précis d'abord en Dieu, progressivement en Normal. */
          var indices = (INDICES_MOT_BOT[carte[0]] || []).filter(function (txt) {
            return !carte[1].concat([carte[0]]).some(function (m) {
              return norm(txt).indexOf(norm(m)) >= 0; });
          });
          var ordre = { normal: [0, 1, 2], expert: [1, 2, 0],
            dieu: [2, 1, 0] }[niveauBotDe(descripteur)];
          var cadence = { normal: 9000, expert: 6000,
            dieu: 3500 }[niveauBotDe(descripteur)];
          ordre.forEach(function (idx, k) {
            if (!indices[idx]) return;
            apres(delaiBot(descripteur) + k * cadence, function () {
              if (fini || !document.body.contains(d)) return;
              d.querySelector('#mj-indices').innerHTML +=
                '<br>💡 ' + esc(indices[idx]);
            });
          });
          /* Le bot peut déraper sur un mot interdit, surtout en Normal. */
          if (!saitBot(descripteur) && Math.random() < 0.5) {
            apres(delaiBot(descripteur) + cadence, function () {
              if (!fini && document.body.contains(d)) faute();
            });
          }
        }
        /* Devineur(s) bot : il écoute les indices et propose à voix
           haute (affiché), plus vite et plus juste en Dieu. */
        var devineursBot = (savant
          ? S.joueurs.map(function (_, i) { return i; })
              .filter(function (i) { return i !== descripteur; })
          : [devineur]).filter(function (i) { return estBot(i); });
        devineursBot.forEach(function (bot) {
          var base = descBot
            ? { normal: 15000, expert: 9000, dieu: 4500 }[niveauBotDe(bot)]
            : { normal: 12000, expert: 7000, dieu: 3500 }[niveauBotDe(bot)];
          function tentative(delaiMs, derniere) {
            apres(delaiMs, function () {
              if (fini || !document.body.contains(d)) return;
              var repBot;
              if (saitBot(bot)) repBot = carte[0];
              else {
                var autres = banque.map(function (c) { return c[0]; })
                  .filter(function (t) { return !reponseOk(t, carte[0]); });
                repBot = hasardBot(autres) || 'Je ne sais pas';
              }
              d.querySelector('#mj-indices').innerHTML += '<br>🤖 ' +
                esc(S.joueurs[bot]) + ' propose : « ' + esc(repBot) + ' »';
              proposer(repBot, bot);
              if (!fini && !derniere) tentative(10000, true);
            });
          }
          tentative(base + delaiBot(bot), false);
        });
      }, 'Seul ' + S.joueurs[descripteur] + ' doit voir la carte.');
    }
    manche();
  }
  function intrus(banque, titre) {
    var grilles = melanger(banque).slice(0, Math.max(1, Math.ceil(S.manches / 2))), gi = 0;
    function manche() {
      if (gi >= grilles.length) return finPartie(titre);
      var familles = grilles[gi], restantes = familles.map(function (f) { return f.slice(); });
      var trouvees = 0, erreurs = 0, selection = [];
      S.tour = gi % S.joueurs.length;
      function dessiner(msg) {
        var noms = melanger(familles.reduce(function (a, f) { return a.concat(f); }, []));
        /* Ordre stable pendant la manche : trié par première lettre + graine fixe. */
        noms = familles.reduce(function (a, f) { return a.concat(f); }, [])
          .sort(function (a, b) { return norm(a) < norm(b) ? -1 : 1; });
        var d = montrer('<h2>' + titre + '</h2>' + scoresHtml() +
          '<p class="mj-note">À ' + esc(S.joueurs[S.tour]) + ' · familles trouvées ' + trouvees + '/4 · erreurs ' + erreurs + '/4</p>' +
          '<p class="mj-note">Choisis 4 éléments de la même famille cachée.</p>' +
          '<div class="mj-grille16">' + noms.map(function (n) {
            var fait = !restantes.some(function (f) { return f.indexOf(n) >= 0; });
            return '<button data-n="' + esc(n) + '" class="' + (fait ? 'trouve' : '') +
              (selection.indexOf(n) >= 0 ? ' sel' : '') + '" ' + (fait ? 'disabled' : '') + '>' + esc(n) + '</button>';
          }).join('') + '</div><p id="mj-msg">' + esc(msg || '') + '</p>' +
          '<button class="mj-btn" id="mj-val" ' + (selection.length === 4 ? '' : 'disabled') + '>Valider le groupe</button>');
        d.querySelectorAll('[data-n]').forEach(function (b) {
          b.onclick = function () {
            var n = b.dataset.n, i = selection.indexOf(n);
            if (i >= 0) selection.splice(i, 1);
            else if (selection.length < 4) selection.push(n);
            dessiner('');
          };
        });
        function validerGroupe() {
          if (intrusFamille(familles, selection)) {
            S.scores[S.tour] += 100; trouvees++;
            restantes = restantes.filter(function (f) {
              return !selection.every(function (c) { return f.indexOf(c) >= 0; }); });
            selection = [];
            if (trouvees >= 4) { gi++; return manche(); }
            dessiner('✅ Famille trouvée ! Tu rejoues.');
          } else {
            erreurs++; selection = [];
            if (erreurs >= 4) {
              var d2 = montrer('<h2>🧩 Manche terminée</h2>' +
                '<div class="mj-choix">' + familles.map(function (f) {
                  return '<button disabled>' + f.map(esc).join(' · ') + '</button>'; }).join('') + '</div>' +
                scoresHtml() + '<button class="mj-btn" id="mj-suite">Suivant →</button>');
              d2.querySelector('#mj-suite').onclick = function () { gi++; manche(); };
              return;
            }
            S.tour = (S.tour + 1) % S.joueurs.length;
            dessiner('❌ Pas une famille. Au suivant.');
          }
        }
        d.querySelector('#mj-val').onclick = validerGroupe;
        if (estBot(S.tour)) {
          verrouillerPourBot(d, S.tour, '[data-n],#mj-val');
          var joueurBot = S.tour;
          botApres(joueurBot, function () {
            var restantesFam = restantes.filter(function (f) {
              return f.length === 4; });
            if (!restantesFam.length) return;
            var fam = hasardBot(restantesFam);
            if (saitBot(joueurBot)) selection = fam.slice();
            else {
              /* 3 bons + 1 intrus : l'erreur humaine classique. */
              var autres = restantes.reduce(function (a, f) {
                return a.concat(f); }, [])
                .filter(function (n) { return fam.indexOf(n) < 0; });
              selection = fam.slice(0, 3)
                .concat(autres.length ? [hasardBot(autres)] : fam.slice(3));
            }
            validerGroupe();
          });
        }
      }
      dessiner('');
    }
    manche();
  }
  function intrusSavant() {
    var familles = melanger(INTRUS_SAVANT)[0];
    var familleDe = {};
    familles.forEach(function (f, fi) { f.forEach(function (n) { familleDe[n] = fi; }); });
    var restantes = familles.reduce(function (a, f) { return a.concat(f); }, []);
    var zones = [[], [], [], []]; /* famille établie par zone, -1 = libre */
    var familleZone = [-1, -1, -1, -1];
    var selection = null, classees = 0;
    S.tour = 0;
    var secondes = 300;
    function dessiner(msg) {
      if (classees >= 16) return finPartie('🧩 Intrus Savant — 16 éléments rangés.');
      var d = montrer('<h2>🧩 Intrus Savant</h2>' + scoresHtml() +
        '<p class="mj-note">À <b>' + esc(S.joueurs[S.tour]) + '</b> · rangées ' + classees +
        '/16 · <span class="mj-chrono-sec" id="mj-sec">⏱ ' + Math.floor(secondes / 60) + ':' +
        String(secondes % 60).padStart(2, '0') + '</span></p>' +
        '<p class="mj-note">Choisis une carte, puis la zone de sa famille cachée. ' +
        'Bien rangée +10 · erreur −5 · famille complète +20.</p>' +
        '<div class="mj-grille16">' + restantes.slice().sort(function (a, b) {
          return norm(a) < norm(b) ? -1 : 1; }).map(function (n) {
          return '<button data-n="' + esc(n) + '"' + (selection === n ? ' class="sel"' : '') + '>' +
            esc(n) + '</button>'; }).join('') + '</div>' +
        '<div class="mj-zones">' + zones.map(function (z, zi) {
          return '<button class="mj-zone' + (z.length === 4 ? ' pleine' : '') + '" data-zone="' + zi + '">' +
            'Zone ' + 'ABCD'[zi] + ' (' + z.length + '/4)<small>' +
            (z.length ? z.map(esc).join(' · ') : '— vide —') + '</small></button>';
        }).join('') + '</div><p id="mj-msg">' + (msg || '') + '</p>');
      var timer = intervalle(1000, function () {
        secondes--;
        var sec = d.querySelector('#mj-sec');
        if (!sec || !document.body.contains(d)) { clearInterval(timer); return; }
        sec.textContent = '⏱ ' + Math.floor(Math.max(0, secondes) / 60) + ':' +
          String(Math.max(0, secondes) % 60).padStart(2, '0');
        if (secondes <= 0) { clearInterval(timer);
          finPartie('🧩 Intrus Savant — temps écoulé.'); }
      });
      d.querySelectorAll('[data-n]').forEach(function (b) {
        b.onclick = function () { selection = b.dataset.n; dessiner(''); }; });
      function placerZone(carteChoisie, zi) {
          selection = carteChoisie;
          var fam = familleDe[selection];
          var dejaPrise = familleZone.indexOf(fam) >= 0 && familleZone[zi] !== fam;
          var bon = zones[zi].length < 4 && !dejaPrise &&
            (familleZone[zi] === -1 || familleZone[zi] === fam);
          if (bon) {
            if (familleZone[zi] === -1) familleZone[zi] = fam;
            zones[zi].push(selection);
            restantes = restantes.filter(function (n) { return n !== selection; });
            classees++;
            var bonus = zones[zi].length === 4 ? 20 : 0;
            pts(S.tour, 10 + bonus, true);
            selection = null;
            S.tour = (S.tour + 1) % S.joueurs.length;
            dessiner('✅ Bien rangée ! +10' + (bonus ? ' + bonus famille complète 20 🎉' : ''));
          } else {
            pts(S.tour, -5, false);
            selection = null;
            S.tour = (S.tour + 1) % S.joueurs.length;
            dessiner('❌ Pas cette zone. −5, au suivant.');
          }
      }
      d.querySelectorAll('[data-zone]').forEach(function (b) {
        b.onclick = function () {
          if (!selection) { dessiner('👆 Choisis d’abord une carte.'); return; }
          placerZone(selection, Number(b.dataset.zone));
        };
      });
      if (estBot(S.tour) && restantes.length) {
        verrouillerPourBot(d, S.tour, '[data-n],[data-zone]');
        var joueurBot = S.tour;
        botApres(joueurBot, function () {
          var carteBot = hasardBot(restantes);
          var famBot = familleDe[carteBot];
          var zoneJuste = familleZone.indexOf(famBot);
          if (zoneJuste < 0) {
            zoneJuste = familleZone.indexOf(-1);
            if (zoneJuste < 0) zoneJuste = 0;
          }
          var zi = zoneJuste;
          if (!saitBot(joueurBot)) {
            var zonesFausses = zones.map(function (_, z) { return z; })
              .filter(function (z) {
                return z !== zoneJuste && zones[z].length < 4 &&
                  (familleZone[z] !== -1 ||
                    familleZone.indexOf(famBot) >= 0);
              });
            if (zonesFausses.length) zi = hasardBot(zonesFausses);
          }
          placerZone(carteBot, zi);
        });
      }
    }
    dessiner('');
  }
  function undercover() {
    var paires = melanger(UNDERCOVER).slice(0, Math.max(1, Math.ceil(S.manches / 2))), pi = 0;
    function manche() {
      if (pi >= paires.length) return finPartie('🎭 Undercover Pop');
      var paire = paires[pi];
      if (S.joueurs.length === 2) {
        /* Duel de déduction : chacun a un mot, questions oui/non à voix haute. */
        var mots = melanger(paire), questions = [0, 0];
        /* Mot secret de Spark : jamais affiché. */
        passeAppareil(0, function () {
          if (estBot(0)) return voirMot1();
          var d = montrer('<div class="mj-secret"><h2>Ton mot secret</h2><div class="mj-gros" style="font-size:44px">' +
            esc(mots[0]) + '</div><button class="mj-btn" id="mj-ok">Compris</button></div>');
          d.querySelector('#mj-ok').onclick = voirMot1;
        });
        function voirMot1() {
          passeAppareil(1, function () {
            if (estBot(1)) return duel();
            var d2 = montrer('<div class="mj-secret"><h2>Ton mot secret</h2><div class="mj-gros" style="font-size:44px">' +
              esc(mots[1]) + '</div><button class="mj-btn" id="mj-ok">Compris</button></div>');
            d2.querySelector('#mj-ok').onclick = duel;
          });
        }
        function duel(garderTour) {
          if (!garderTour) S.tour = 0;
          var d = montrer('<h2>🎭 Duel de déduction</h2>' + scoresHtml() +
            '<p class="mj-note">Posez-vous des questions oui/non à voix haute. Quand tu penses savoir le mot de l’autre, propose-le : moins de questions = plus de points.</p>' +
            '<p class="mj-question">À ' + esc(S.joueurs[S.tour]) + ' de proposer (questions posées : ' + questions[S.tour] + ')</p>' +
            '<button class="mj-btn alt" id="mj-question">J’ai posé une question (+1)</button>' +
            '<input id="mj-rep" placeholder="Le mot secret de l’autre…">' +
            '<button class="mj-btn" id="mj-val">Proposer</button><p id="mj-msg"></p>');
          d.querySelector('#mj-question').onclick = function () { questions[S.tour]++; duel(true); };
          var verrouDuel = false;
          function proposerDuel(rep) {
            if (verrouDuel) return;
            verrouDuel = true;
            ['#mj-question', '#mj-rep', '#mj-val'].forEach(function (sel) {
              var el = d.querySelector(sel); if (el) el.disabled = true;
            });
            if (reponseOk(rep, mots[1 - S.tour])) {
              S.scores[S.tour] += Math.max(20, 200 - questions[S.tour] * 20);
              pi++; manche();
            } else {
              d.querySelector('#mj-msg').textContent = '❌ Non ! Au tour de l’autre.';
              S.tour = 1 - S.tour;
              apres(900, function () { duel(true); });
            }
          }
          d.querySelector('#mj-val').onclick = function () {
            proposerDuel(d.querySelector('#mj-rep').value); };
          if (estBot(S.tour)) {
            verrouillerPourBot(d, S.tour, '#mj-question,#mj-rep,#mj-val');
            var joueurBot = S.tour;
            botApres(joueurBot, function () {
              /* Dieu devine presque sans question ; Normal pose
                 quelques questions d'abord (moins de points). */
              if (!questions[joueurBot]) {
                questions[joueurBot] += { normal: 3, expert: 1,
                  dieu: 0 }[niveauBotDe(joueurBot)];
              }
              var repBot;
              if (saitBot(joueurBot)) repBot = mots[1 - joueurBot];
              else {
                var autres = UNDERCOVER.reduce(function (a, x) {
                  return a.concat(x); }, [])
                  .filter(function (t) {
                    return !reponseOk(t, mots[1 - joueurBot]); });
                repBot = hasardBot(autres) || 'Je ne sais pas';
              }
              var champ = d.querySelector('#mj-rep');
              if (champ) champ.value = repBot;
              proposerDuel(repBot);
            });
          }
        }
        return;
      }
      var imposteur = Math.floor(Math.random() * S.joueurs.length);
      var joueur = 0;
      function revelerMot() {
        if (joueur >= S.joueurs.length) return indices();
        passeAppareil(joueur, function () {
          if (estBot(joueur)) { joueur++; return revelerMot(); }
          var mot = joueur === imposteur ? paire[1] : paire[0];
          var d = montrer('<div class="mj-secret"><h2>Ton mot secret</h2>' +
            '<div class="mj-gros" style="font-size:44px">' + esc(mot) + '</div>' +
            '<button class="mj-btn" id="mj-ok">Compris, je cache</button></div>');
          d.querySelector('#mj-ok').onclick = function () { joueur++; revelerMot(); };
        });
      }
      function indices() {
        var liste = [], j = 0;
        function tourIndice() {
          if (j >= S.joueurs.length) return vote(liste);
          passeAppareil(j, function () {
            if (estBot(j)) {
              /* Indice du bot sur SON mot (imposteur ou non), sans
                 jamais dire le mot ; vague en Normal parfois. */
              var monMot = j === imposteur ? paire[1] : paire[0];
              var indice = INDICES_UNDERCOVER_BOT[monMot];
              if (!indice || (niveauBotDe(j) === 'normal' &&
                  Math.random() < 0.3)) {
                var B = botApi();
                indice = (B && B.indiceBot) ? B.indiceBot()
                  : 'On y pense souvent.';
              }
              liste.push([j, indice]); j++; return tourIndice();
            }
            var d = montrer('<h2>🎭 Ton indice</h2>' +
              '<p class="mj-note">' + esc(S.joueurs[j]) + ', un mot ou une courte phrase, sans dire ton mot secret.</p>' +
              '<input id="mj-indice" maxlength="60" placeholder="Ton indice">' +
              '<button class="mj-btn" id="mj-val">Valider</button>');
            d.querySelector('#mj-val').onclick = function () {
              liste.push([j, d.querySelector('#mj-indice').value]); j++; tourIndice(); };
          });
        }
        tourIndice();
      }
      function vote(liste) {
        var votes = S.joueurs.map(function () { return 0; }), j = 0;
        function tourVote() {
          if (j >= S.joueurs.length) return resultat(votes);
          passeAppareil(j, function () {
            if (estBot(j)) {
              /* Vote secret du bot : il vise l'imposteur s'il sait ;
                 imposteur lui-même, il vote un autre joueur. */
              var cible;
              if (j === imposteur) {
                cible = hasardBot(S.joueurs.map(function (_, x) {
                  return x; }).filter(function (x) { return x !== j; }));
              } else {
                var candidats = S.joueurs.map(function (_, x) {
                  return x; }).filter(function (x) { return x !== j; });
                cible = candidats[choixBot(j, candidats.length,
                  candidats.indexOf(imposteur))];
              }
              votes[cible]++; j++; return tourVote();
            }
            var d = montrer('<h2>🎭 Qui est l’imposteur ?</h2>' +
              '<div class="mj-choix">' + liste.map(function (x) {
                return '<button disabled>' + esc(S.joueurs[x[0]]) + ' : « ' + esc(x[1]) + ' »</button>'; }).join('') + '</div>' +
              '<div class="mj-choix">' + S.joueurs.map(function (n, i) {
                return i === j ? '' : '<button data-v="' + i + '">Voter ' + esc(n) + '</button>'; }).join('') + '</div>');
            d.querySelectorAll('[data-v]').forEach(function (b) {
              b.onclick = function () { votes[Number(b.dataset.v)]++; j++; tourVote(); }; });
          });
        }
        tourVote();
      }
      function resultat(votes) {
        var max = Math.max.apply(null, votes);
        var suspects = votes.map(function (v, i) { return v === max ? i : -1; }).filter(function (i) { return i >= 0; });
        var trouve = suspects.length === 1 && suspects[0] === imposteur;
        if (trouve) S.joueurs.forEach(function (_, i) { if (i !== imposteur) S.scores[i] += 100; });
        else S.scores[imposteur] += 200;
        var d = montrer('<h2>' + (trouve ? '🎯 Imposteur démasqué !' : '😏 L’imposteur s’en sort !') + '</h2>' +
          '<p class="mj-question">C’était ' + esc(S.joueurs[imposteur]) + ' · mot des autres : ' + esc(paire[0]) +
          ' · son mot : ' + esc(paire[1]) + '</p>' + scoresHtml() +
          '<button class="mj-btn" id="mj-suite">Manche suivante →</button>');
        d.querySelector('#mj-suite').onclick = function () { pi++; manche(); };
      }
      revelerMot();
    }
    manche();
  }
  function bombe(banque, titre) {
    var vies = S.joueurs.map(function () { return 3; });
    var categories = melanger(banque), ci = 0, manches = 0;
    function manche() {
      var vivants = vies.map(function (v, i) { return v > 0 ? i : -1; }).filter(function (i) { return i >= 0; });
      if (vivants.length <= 1 || manches >= 12) {
        return finPartie(titre + (vivants.length === 1
          ? ' — dernier en vie : ' + S.joueurs[vivants[0]] : ' — meilleur score.'));
      }
      manches++;
      var cat = categories[ci++ % categories.length];
      var dits = [], explosion = Date.now() + 25000 + Math.random() * 15000, fini = false;
      if (!vies[S.tour]) S.tour = vivants[0];
      function tour() {
        if (fini) return;
        var d = montrer('<h2>💣 ' + esc(cat[0]) + '</h2>' + scoresHtml() +
          '<p class="mj-note">Vies : ' + S.joueurs.map(function (j, i) {
            return esc(j) + ' ' + ('❤️'.repeat(Math.max(0, vies[i])) || '💀'); }).join(' · ') + '</p>' +
          '<div class="mj-gros"><span class="mj-bombe-anim">💣</span></div>' +
          '<p class="mj-question">À ' + esc(S.joueurs[S.tour]) + ' ! Réponds (+10) et passe la bombe.</p>' +
          '<input id="mj-rep" placeholder="Ta réponse" autocomplete="off">' +
          '<button class="mj-btn" id="mj-val">Valider et passer</button><p id="mj-msg"></p>' +
          (dits.length ? '<p class="mj-note">Déjà dit : ' + dits.map(esc).join(' · ') + '</p>' : ''));
        var timer = intervalle(200, function () {
          if (Date.now() >= explosion && !fini) { fini = true; clearInterval(timer); explose(); }
        });
        function explose() {
          vies[S.tour]--;
          pts(S.tour, -20, false);
          var d2 = montrer('<h2>💥 BOUM !</h2>' +
            '<p class="mj-question">' + esc(S.joueurs[S.tour]) +
            ' tenait la bombe : −1 vie, −20 pts.</p>' + scoresHtml() +
            '<button class="mj-btn" id="mj-suite">Nouvelle bombe →</button>');
          d2.querySelector('#mj-suite').onclick = manche;
        }
        function valider(repForcee) {
          if (fini) return;
          if (Date.now() >= explosion) { fini = true; clearInterval(timer); explose(); return; }
          var rep = repForcee != null ? repForcee
            : d.querySelector('#mj-rep').value;
          var v = bombeValide(rep, cat, dits);
          if (!v.ok) {
            d.querySelector('#mj-msg').textContent = v.raison === 'repetition'
              ? '❌ Déjà dit ! Vite, autre chose.' : '❌ Pas dans la liste vérifiée. Vite !';
            return;
          }
          clearInterval(timer);
          dits.push(rep); pts(S.tour, 10, true);
          do { S.tour = (S.tour + 1) % S.joueurs.length; } while (!vies[S.tour]);
          tour();
        }
        d.querySelector('#mj-val').onclick = function () { valider(); };
        d.querySelector('#mj-rep').addEventListener('keydown', function (e) {
          if (e.key === 'Enter') { e.preventDefault(); valider(); } });
        if (estBot(S.tour)) {
          /* Bombe chez Spark : l'écran et le minuteur d'explosion
             restent actifs, il répond avant le BOUM (ou pas). */
          verrouillerPourBot(d, S.tour, '#mj-rep,#mj-val');
          var joueurBot = S.tour, tentatives = 0;
          (function tentativeBot() {
            botApres(joueurBot, function () {
              if (fini || S.tour !== joueurBot) return;
              tentatives++;
              var valides = cat[1].filter(function (v) {
                return bombeValide(v, cat, dits).ok; });
              var repBot;
              if (valides.length &&
                  (saitBot(joueurBot) || tentatives >= 3)) {
                repBot = hasardBot(valides);
              } else {
                var invalides = banque.reduce(function (a, c) {
                  return a.concat(c[1]); }, [])
                  .filter(function (v) {
                    return !bombeValide(v, cat, dits).ok; });
                repBot = hasardBot(invalides) || 'euh…';
              }
              var champ = d.querySelector('#mj-rep');
              if (champ) champ.value = repBot;
              var tourAvant = S.tour;
              valider(repBot);
              if (!fini && S.tour === tourAvant && tentatives < 4) {
                tentativeBot(); /* raté : il réessaie, bombe en main */
              }
            }, tentatives ? 0.6 : 1);
          })();
        }
      }
      tour();
    }
    manche();
  }

  function questionsCapitales() {
    return melanger(CAPITALES).map(function (c) {
      var autres = melanger(CAPITALES.filter(function (x) { return x[1] !== c[1]; }))
        .slice(0, 3).map(function (x) { return x[1]; });
      var choix = melanger([c[1]].concat(autres));
      return ['Quelle est la capitale de ce pays : ' + c[0] + ' ?', choix, choix.indexOf(c[1]),
        c[1] + ' est la capitale de ' + c[0] + '.'];
    });
  }
  var VARIANTES_CIBLE = [
    ['actuels','⚽ Le stade — Joueurs actuels', function () { return CIBLE_ACTUELS; }, 'Le joueur…'],
    ['legendes','🏆 Le stade — Légendes & Palmarès', function () { return CIBLE_LEGENDES; }, 'La légende…'],
    ['anime','🍿 Pop Culture — Héros & Rivaux (animé)', function () { return CIBLE_ANIME; }, 'Le héros…'],
    ['film','🎬 Pop Culture — Films & Icônes', function () { return CIBLE_FILM; }, 'Le film ou personnage…'],
    ['personnages','🧠 Connaissance — Personnages', function () { return PERSONNAGES; }, 'Le personnage…'],
    ['lieux','🌍 Connaissance — Lieux', function () { return LIEUX_MYSTERE; }, 'Le lieu…'],
    ['mots','🔤 Connaissance — Mots', function () { return MOTS_MYSTERE; }, 'Le mot…']
  ];
  function cinqIndices(varianteId) {
    var variante = VARIANTES_CIBLE.filter(function (v) { return v[0] === varianteId; })[0] ||
      VARIANTES_CIBLE[0];
    var d = montrer('<h2>🎯 5 Indices, 1 Cible</h2>' + scoresHtml() +
      '<p class="mj-note">🕵️ Enquête : 5 indices un par un, buzze quand tu sais. ' +
      'Trouve tôt, marque plus : <b>100 · 80 · 60 · 40 · 20 pts</b>. ' +
      'Une seule tentative par cible : erreur = éliminé de la manche. 8 cibles.</p>' +
      '<div class="mj-choix">' + VARIANTES_CIBLE.map(function (v) {
        return '<button data-var="' + v[0] + '"' + (v[0] === variante[0] ? ' class="bon"' : '') +
          '>' + v[1] + '</button>'; }).join('') + '</div>' +
      '<button class="mj-btn" id="mj-jouer">▶ Jouer en local</button>' +
      '<button class="mj-btn alt" id="mj-online">🌐 En ligne</button><div id="mj-msg"></div>');
    d.querySelectorAll('[data-var]').forEach(function (b) {
      b.onclick = function () { cinqIndices(b.dataset.var); }; });
    d.querySelector('#mj-online').onclick = function () {
      // Variantes Connaissance : vrai salon en ligne (v1.0.50, le
      // « bientôt » était faux pour elles). Stade/Pop : bientôt.
      var idsCG = { personnages: 'cible-personnages',
        lieux: 'cible-lieux', mots: 'cible-mots' };
      if (idsCG[variante[0]] && global.EMOVIE_CG_ONLINE) {
        global.EMOVIE_CG_ONLINE.ouvrir(idsCG[variante[0]]);
        return;
      }
      d.querySelector('#mj-msg').innerHTML =
        '<p class="mj-note">🌐 En ligne bientôt pour cette variante — ' +
        'les variantes Connaissance (personnages, lieux, mots) ont ' +
        'déjà leur salon. Joue en local pour l’instant.</p>'; };
    d.querySelector('#mj-jouer').onclick = function () { partie(); };
    function partie() {
      var banque = variante[2]();
      var cartes = melanger(banque).slice(0, Math.min(8, banque.length)), ci = 0;
      function manche() {
        if (ci >= cartes.length) return finPartie('🎯 5 Indices, 1 Cible — ' + variante[1]);
        var cible = cartes[ci], indice = 0, elimines = {};
        var phase = 'buzz', jetonBuzz = 0;
        function reveler(gagnant) {
          phase = 'fini'; jetonBuzz++;
          var gain = gagnant == null ? 0 : pointsCible(indice);
          if (gagnant != null) pts(gagnant, gain, true);
          var d2 = montrer('<div class="mj-cible-hero"><span class="mj-trophee">' +
            (gagnant == null ? '🎯' : '🏆') + '</span><h2>C’était : ' + esc(cible[0]) + '</h2></div>' +
            (gagnant == null ? '' : '<div class="mj-etincelles" aria-hidden="true"><span>✨</span><span>⭐</span><span>🎉</span><span>⭐</span><span>✨</span></div>') +
            scoresHtml() +
            '<p role="status" class="mj-question mj-feedback ' + (gagnant == null ? 'mauvais' : 'bon') + '">' + (gagnant == null
              ? 'Personne n’a trouvé cette fois.'
              : '🏆 ' + esc(S.joueurs[gagnant]) + ' marque +' + gain + ' pts (indice ' + (indice + 1) + '/5)') + '</p>' +
            '<div class="mj-indices mj-revelation">' + cible[1].map(function (x, i) {
              return '<div class="mj-indice">💡 ' + (i + 1) + '. ' + esc(x) + '</div>'; }).join('') + '</div>' +
            '<button class="mj-btn" id="mj-suite">' +
            (ci + 1 >= cartes.length ? 'Podium →' : 'Cible suivante →') + '</button>' +
            '<button class="mj-btn alt" id="mj-variante">Changer de variante</button>');
          d2.querySelector('#mj-suite').onclick = function () { ci++; manche(); };
          d2.querySelector('#mj-variante').onclick = function () { cinqIndices(variante[0]); };
        }
        function ecran(msg) {
          if (indice >= 5) return reveler(null);
          var eligibles = S.joueurs.map(function (_, x) { return x; })
            .filter(function (x) { return !elimines[x]; });
          if (!eligibles.length) return reveler(null);
          var d3 = montrer('<h2>🎯 5 Indices, 1 Cible</h2>' + scoresHtml() +
            '<p class="mj-note">Cible ' + (ci + 1) + '/' + cartes.length + ' · ' + variante[1] + '</p>' +
            '<p><span class="mj-cible-pts">Indice ' + (indice + 1) + '/5 · vaut ' +
            pointsCible(indice) + ' pts</span></p>' +
            '<div class="mj-indices">' + cible[1].map(function (x, i) {
              return i <= indice
                ? '<div class="mj-indice ' + (i === indice ? 'nouveau' : 'ancien') + '">💡 ' + (i + 1) + '. ' + esc(x) + '</div>'
                : '<div class="mj-indice verrou">🔒 Indice ' + (i + 1) + ' · ' + pointsCible(i) + ' pts</div>';
            }).join('') + '</div>' +
            (msg ? '<p role="status" class="mj-feedback mauvais">' + msg + '</p>' : '') +
            '<p class="mj-note">Qui buzze ? (une seule tentative par cible)</p>' +
            '<div class="mj-buzz">' + eligibles.slice(0, 2).map(function (x) {
              return '<button data-buzz="' + x + '">🔔 ' + esc(S.joueurs[x]) + '</button>'; }).join('') + '</div>' +
            (eligibles.length > 2 ? '<div class="mj-choix">' + eligibles.slice(2).map(function (x) {
              return '<button data-buzz="' + x + '">🔔 ' + esc(S.joueurs[x]) + '</button>'; }).join('') + '</div>' : '') +
            '<button class="mj-btn alt" id="mj-indice-suivant">' +
            (indice < 4 ? '💡 Indice suivant (' + pointsCible(indice + 1) + ' pts)' : '🏳️ Abandonner la cible') +
            '</button><div id="mj-zone"></div>');
          d3.querySelector('#mj-indice-suivant').onclick = function () {
            indice++; ecran(''); };
          d3.querySelectorAll('[data-buzz]').forEach(function (b) {
            b.onclick = function () { proposer(Number(b.dataset.buzz), d3); }; });
          /* Spark buzze quand il sait : probabilité croissante
             avec les indices révélés. Dieu trouve souvent dès le
             1er indice ; Normal attend, et bluffe parfois. */
          phase = 'buzz';
          var jeton = ++jetonBuzz, indiceVu = indice;
          eligibles.forEach(function (i) {
            if (!estBot(i)) return;
            var sait = saitBot(i, 0.5 + 0.125 * indiceVu);
            var bluff = !sait && Math.random() <
              { normal: 0.12, expert: 0.06, dieu: 0.01 }[niveauBotDe(i)];
            if (!sait && !bluff) return;
            botApres(i, function () {
              if (phase !== 'buzz' || jeton !== jetonBuzz ||
                  elimines[i] || indice !== indiceVu) return;
              proposer(i, d3, sait);
            });
          });
        }
        function proposer(joueur, d3, botSait) {
          if (phase !== 'buzz' || elimines[joueur]) return;
          phase = 'reponse'; jetonBuzz++;
          d3.querySelectorAll('[data-buzz]').forEach(function (bb) { bb.disabled = true; });
          var zone = d3.querySelector('#mj-zone');
          zone.innerHTML = '<p class="mj-question">À ' + esc(S.joueurs[joueur]) + ' :</p>' +
            '<input id="mj-rep" placeholder="' + variante[3] + '" list="mj-liste" autocomplete="off">' +
            '<datalist id="mj-liste">' + banque.map(function (c) {
              return '<option value="' + esc(c[0]) + '">'; }).join('') + '</datalist>' +
            '<button class="mj-btn" id="mj-val">🎯 Proposer</button>';
          function valider(repForcee) {
            var rep = repForcee != null ? repForcee
              : zone.querySelector('#mj-rep').value;
            if (!rep.trim()) return;
            if (reponseOk(rep, cible[0])) reveler(joueur);
            else {
              elimines[joueur] = true;
              if (S.stats) S.stats[joueur].mauvaises++;
              ecran('❌ Non ! ' + esc(S.joueurs[joueur]) + ' est éliminé de cette manche.');
            }
          }
          zone.querySelector('#mj-val').onclick = function () { valider(); };
          zone.querySelector('#mj-rep').addEventListener('keydown', function (e) {
            if (e.key === 'Enter') { e.preventDefault(); valider(); } });
          if (estBot(joueur)) {
            zone.querySelector('#mj-rep').disabled = true;
            zone.querySelector('#mj-val').disabled = true;
            botApres(joueur, function () {
              var repBot;
              if (botSait) repBot = cible[0];
              else {
                var autres = banque.map(function (c) { return c[0]; })
                  .filter(function (t) { return !reponseOk(t, cible[0]); });
                repBot = hasardBot(autres) || 'Je ne sais pas';
              }
              var champ = zone.querySelector('#mj-rep');
              if (champ) champ.value = repBot;
              valider(repBot);
            }, 0.6);
          }
        }
        ecran('');
      }
      manche();
    }
  }

  /* v95 Top 10 Derniers Vainqueurs — palmarès réels, vérifiés.
     CAN : 10 dernières nations différentes jusqu'à l'édition 2023.
     C1 : 10 derniers clubs différents jusqu'à 2025.
     Mondial : seules 8 nations ont gagné la Coupe du monde. */
  var TOP10_VAINQUEURS = {
    can: { titre: '🌍 Derniers vainqueurs CAN', placeholder: 'Une nation…',
      cases: [
        ['Côte d’Ivoire','🇨🇮',2023,['cote divoire','ivoire']],
        ['Sénégal','🇸🇳',2021,['senegal']],
        ['Algérie','🇩🇿',2019,['algerie']],
        ['Cameroun','🇨🇲',2017,[]],
        ['Nigeria','🇳🇬',2013,['nigeria']],
        ['Zambie','🇿🇲',2012,[]],
        ['Égypte','🇪🇬',2010,['egypte']],
        ['Tunisie','🇹🇳',2004,[]],
        ['Afrique du Sud','🇿🇦',1996,['afrique du sud','bafana']],
        ['Ghana','🇬🇭',1982,[]]
      ],
      leurres: ['Mali','Burkina Faso','Guinée','Maroc','RD Congo','Congo','Soudan','Éthiopie','Angola','Cap-Vert'] },
    c1: { titre: '🏆 Derniers vainqueurs C1', placeholder: 'Un club…',
      cases: [
        ['Paris Saint-Germain','🇫🇷',2025,['paris saint germain','psg','paris sg']],
        ['Real Madrid','🇪🇸',2024,['real madrid','real']],
        ['Manchester City','🏴󠁧󠁢󠁥󠁮󠁧󠁿',2023,['manchester city','man city','city']],
        ['Chelsea','🏴󠁧󠁢󠁥󠁮󠁧󠁿',2021,['chelsea']],
        ['Bayern Munich','🇩🇪',2020,['bayern munich','bayern']],
        ['Liverpool','🏴󠁧󠁢󠁥󠁮󠁧󠁿',2019,['liverpool']],
        ['FC Barcelone','🇪🇸',2015,['fc barcelone','barcelone','barca','fc barcelona']],
        ['Inter Milan','🇮🇹',2010,['inter milan','inter']],
        ['Manchester United','🏴󠁧󠁢󠁥󠁮󠁧󠁿',2008,['manchester united','man united','man u']],
        ['AC Milan','🇮🇹',2007,['ac milan','milan']]
      ],
      leurres: ['FC Porto','Borussia Dortmund','Ajax Amsterdam','Juventus','Olympique de Marseille','Aston Villa','Hambourg','PSV Eindhoven','Feyenoord','Celtic','Étoile Rouge','Steaua Bucarest'] },
    mondial: { titre: '🌎 Vainqueurs du Mondial', placeholder: 'Une nation…',
      cases: [
        ['Argentine','🇦🇷',2022,[]],
        ['France','🇫🇷',2018,['les bleus']],
        ['Allemagne','🇩🇪',2014,['allemagne','allemagne de l ouest','rfa']],
        ['Espagne','🇪🇸',2010,[]],
        ['Italie','🇮🇹',2006,[]],
        ['Brésil','🇧🇷',2002,['bresil','selecao']],
        ['Angleterre','🏴󠁧󠁢󠁥󠁮󠁧󠁿',1966,[]],
        ['Uruguay','🇺🇾',1930,[]]
      ],
      leurres: ['Pays-Bas','Croatie','Belgique','Portugal','Suède','Tchéquie','Hongrie','Mexique','États-Unis','Maroc'] }
  };
  function top10Trouver(variante, saisie) {
    var a = norm(saisie); if (!a) return -1;
    for (var i = 0; i < variante.cases.length; i++) {
      var noms = [norm(variante.cases[i][0])].concat(variante.cases[i][3].map(norm));
      if (noms.indexOf(a) >= 0) return i;
    }
    return -1;
  }
  function top10Vainqueurs(id) {
    var v = TOP10_VAINQUEURS[id];
    var trouvees = {}, coeurs = S.joueurs.map(function () { return 3; });
    S.tour = 0;
    function vivants() {
      return coeurs.map(function (c, i) { return c > 0 ? i : -1; })
        .filter(function (i) { return i >= 0; });
    }
    function grilleHtml() {
      return '<div class="mj-grille16" style="grid-template-columns:repeat(2,1fr)">' +
        v.cases.map(function (c, i) {
          return trouvees[i] != null
            ? '<button disabled class="trouve">' + (i + 1) + '. ' + c[1] + ' ' + esc(c[0]) +
              ' · ' + c[2] + '<br><small>' + esc(S.joueurs[trouvees[i]]) + '</small></button>'
            : '<button disabled>🔒 ' + (i + 1) + '</button>';
        }).join('') + '</div>';
    }
    function tour(msg) {
      var nbTrouvees = Object.keys(trouvees).length;
      if (nbTrouvees >= v.cases.length)
        return finPartie(v.titre + ' — grille complétée !');
      var enVie = vivants();
      if (enVie.length <= 1) {
        if (enVie.length) pts(enVie[0], 300, true);
        return finPartie(v.titre + ' — dernier en vie !');
      }
      if (!coeurs[S.tour]) { S.tour = (S.tour + 1) % S.joueurs.length; return tour(msg); }
      var debut = Date.now(), verrou = false;
      var suggestions = melanger(v.cases.map(function (c) { return c[0]; }).concat(v.leurres));
      var d = montrer('<h2>' + v.titre + '</h2>' + scoresHtml() +
        '<p class="mj-note">' + S.joueurs.map(function (j, i) {
          return esc(j) + ' ' + (coeurs[i] ? '❤️'.repeat(coeurs[i]) : '💀'); }).join(' · ') +
        ' · ' + nbTrouvees + '/' + v.cases.length + ' cases</p>' +
        (msg ? '<p role="status" class="mj-feedback ' + msg[0] + '">' + msg[1] + '</p>' : '') +
        grilleHtml() +
        '<p class="mj-question">À ' + esc(S.joueurs[S.tour]) + ' de citer un vainqueur, sans répéter. Vite : +50 bonus sous 10 s !</p>' +
        '<input id="mj-rep" placeholder="' + v.placeholder + '" list="mj-liste" autocomplete="off">' +
        '<datalist id="mj-liste">' + suggestions.map(function (n) {
          return '<option value="' + esc(n) + '">'; }).join('') + '</datalist>' +
        '<button class="mj-btn" id="mj-val">Valider</button>');
      function valider(repForcee) {
        if (verrou) return;
        var rep = repForcee != null ? repForcee
          : d.querySelector('#mj-rep').value;
        if (!rep.trim()) return;
        verrou = true;
        var idx = top10Trouver(v, rep), joueur = S.tour;
        S.tour = (S.tour + 1) % S.joueurs.length;
        if (idx >= 0 && trouvees[idx] == null) {
          trouvees[idx] = joueur;
          var bonus = Date.now() - debut < 10000 ? 50 : 0;
          pts(joueur, 100 + bonus, true);
          tour(['bon', '✅ ' + v.cases[idx][1] + ' ' + esc(v.cases[idx][0]) + ' (' + v.cases[idx][2] +
            ') ! +' + (100 + bonus) + ' pts']);
        } else {
          coeurs[joueur]--; pts(joueur, -50, false);
          tour(['mauvais', idx >= 0
            ? '❌ Déjà cité ! ' + esc(S.joueurs[joueur]) + ' perd un cœur (−50).'
            : '❌ Pas dans les ' + v.cases.length + ' derniers différents ! ' +
              esc(S.joueurs[joueur]) + ' perd un cœur (−50).']);
        }
      }
      d.querySelector('#mj-val').onclick = function () { valider(); };
      d.querySelector('#mj-rep').addEventListener('keydown', function (e) {
        if (e.key === 'Enter') { e.preventDefault(); valider(); } });
      if (estBot(S.tour)) {
        verrouillerPourBot(d, S.tour, '#mj-rep,#mj-val');
        var joueurBot = S.tour;
        botApres(joueurBot, function () {
          var restantes = v.cases.filter(function (c, i) {
            return trouvees[i] == null; });
          var repBot;
          if (restantes.length && saitBot(joueurBot)) {
            repBot = hasardBot(restantes)[0];
          } else {
            var deja = v.cases.filter(function (c, i) {
              return trouvees[i] != null; }).map(function (c) { return c[0]; });
            repBot = hasardBot(v.leurres.concat(deja)) ||
              hasardBot(v.cases)[0];
          }
          var champ = d.querySelector('#mj-rep');
          if (champ) champ.value = repBot;
          valider(repBot);
        });
      }
    }
    tour(null);
  }
  /* v99 Antidraft corrigé (retour Dawells) : le jeu choisit
     automatiquement le thème secret parmi 10 thèmes par univers et
     donne 1 exemple. Aucune suggestion ne révèle les réponses.
     Chaque proposition valide vaut +100 et fait monter le jackpot.
     Une seule tentative de thème par joueur et par match : juste =
     jackpot ; ratée = perte des points de ses propres propositions
     valides ; ratée sans aucune proposition valide = élimination
     immédiate (à 2, l'adversaire gagne automatiquement). */
  function antidraftTheme(nom, valides) { return { nom: nom, valides: valides, leurres: [] }; }
  var ANTIDRAFT = {
    stade: { titre:'🧵 Le Fil Rouge', placeholder:'Un footballeur…', themes:[
      antidraftTheme('Passés par un club qui joue en rouge', ['Mohamed Salah','Bukayo Saka','Bruno Fernandes','Jamal Musiala','Rafael Leão','Antoine Griezmann','Darwin Núñez','Thiago Silva','Marcus Rashford','Martin Ødegaard','Joshua Kimmich','Theo Hernández']),
      antidraftTheme('Des gardiens de but', ['Alisson Becker','Thibaut Courtois','Gianluigi Donnarumma','Jan Oblak','Mike Maignan','Marc-André ter Stegen','Ederson','Manuel Neuer','David Raya','Gregor Kobel','Yann Sommer','André Onana']),
      antidraftTheme('Des joueurs brésiliens', ['Vinícius Júnior','Rodrygo','Raphinha','Alisson Becker','Marquinhos','Casemiro','Gabriel Magalhães','Endrick','Gabriel Martinelli','Bruno Guimarães','Éder Militão','Richarlison']),
      antidraftTheme('Des champions du monde', ['Lionel Messi','Kylian Mbappé','Antoine Griezmann','Ángel Di María','Lautaro Martínez','Toni Kroos','Thomas Müller','Ousmane Dembélé','Julián Álvarez','Alexis Mac Allister','Olivier Giroud','Raphaël Varane']),
      antidraftTheme('Passés par un club italien', ['Mohamed Salah','Kevin De Bruyne','Romelu Lukaku','Lautaro Martínez','Theo Hernández','Mike Maignan','Christian Pulisic','Paulo Dybala','Victor Osimhen','Khvicha Kvaratskhelia','Adrien Rabiot','Hakan Çalhanoğlu']),
      antidraftTheme('Des gauchers', ['Lionel Messi','Mohamed Salah','Bukayo Saka','Lamine Yamal','Martin Ødegaard','Bernardo Silva','Antoine Griezmann','Paulo Dybala','Riyad Mahrez','Antony','Cole Palmer','Phil Foden']),
      antidraftTheme('Des internationaux africains', ['Mohamed Salah','Achraf Hakimi','Victor Osimhen','Ademola Lookman','Mohammed Kudus','Thomas Partey','André Onana','Édouard Mendy','Idrissa Gueye','Wilfried Zaha','Riyad Mahrez','Pierre-Emerick Aubameyang']),
      antidraftTheme('Passés par le Real Madrid', ['Kylian Mbappé','Jude Bellingham','Vinícius Júnior','Rodrygo','Federico Valverde','Thibaut Courtois','Antonio Rüdiger','David Alaba','Luka Modrić','Toni Kroos','Cristiano Ronaldo','Karim Benzema']),
      antidraftTheme('Des vainqueurs de la Ligue des champions', ['Kylian Mbappé','Ousmane Dembélé','Achraf Hakimi','Vitinha','Khvicha Kvaratskhelia','Jude Bellingham','Vinícius Júnior','Federico Valverde','Erling Haaland','Rodri','Mohamed Salah','Virgil van Dijk']),
      antidraftTheme('Des défenseurs', ['Virgil van Dijk','William Saliba','Gabriel Magalhães','Rúben Dias','Antonio Rüdiger','Marquinhos','Alessandro Bastoni','John Stones','Achraf Hakimi','Trent Alexander-Arnold','Andrew Robertson','Alphonso Davies']) ] },
    pop: { titre:'🧵 La Connexion Cachée', placeholder:'Un titre ou un nom…', themes:[
      antidraftTheme('Des films Pixar', ['Toy Story','Le Monde de Nemo','Ratatouille','Là-haut','Vice-versa','Coco','Monstres et Cie','Cars','Les Indestructibles','Wall-E','Soul','Rebelle']),
      antidraftTheme('Des héros Marvel', ['Iron Man','Spider-Man','Hulk','Thor','Black Panther','Doctor Strange','Captain America','Wolverine','Deadpool','Ant-Man','Scarlet Witch','Hawkeye']),
      antidraftTheme('Des animés shōnen', ['Naruto','One Piece','Dragon Ball','Demon Slayer','Jujutsu Kaisen','My Hero Academia','Bleach','Hunter x Hunter','Black Clover','Fairy Tail','Chainsaw Man','Spy x Family']),
      antidraftTheme('Des chanteuses', ['Beyoncé','Shakira','Rihanna','Adele','Taylor Swift','Aya Nakamura','Billie Eilish','Dua Lipa','Ariana Grande','Lady Gaga','Selena Gomez','Miley Cyrus']),
      antidraftTheme('Des personnages avec des super-pouvoirs', ['Spider-Man','Hulk','Thor','Superman','Wonder Woman','Goku','Naruto','Luffy','Elsa','Eleven','Flash','Aquaman']),
      antidraftTheme('Des héros sans super-pouvoirs', ['Batman','Iron Man','Sherlock Holmes','James Bond','Tintin','Woody','Shrek','Mulan','Katniss Everdeen','John Wick','Lara Croft','Hawkeye']),
      antidraftTheme('Des films d’animation Disney', ['Le Roi Lion','La Reine des neiges','Aladdin','Mulan','Vaiana','Encanto','Zootopie','Raiponce','La Belle et la Bête','Cendrillon','Pinocchio','Bambi']),
      antidraftTheme('Des chanteurs', ['Michael Jackson','Bob Marley','Stromae','Ed Sheeran','Bruno Mars','The Weeknd','Drake','Justin Bieber','Eminem','Elvis Presley','Bad Bunny','Wizkid']),
      antidraftTheme('Des héros DC', ['Batman','Superman','Wonder Woman','Flash','Aquaman','Joker','Harley Quinn','Green Lantern','Cyborg','Catwoman','Shazam','Robin']),
      antidraftTheme('Des personnages de jeux vidéo', ['Mario','Sonic','Link','Pikachu','Lara Croft','Kratos','Master Chief','Pac-Man','Kirby','Zelda','Donkey Kong','Steve']) ] },
    connaissance: { titre:'🧵 Le Lien Logique', placeholder:'Ta proposition…', themes:[
      antidraftTheme('Des capitales européennes', ['Paris','Rome','Madrid','Berlin','Londres','Lisbonne','Bruxelles','Amsterdam','Vienne','Varsovie','Athènes','Dublin']),
      antidraftTheme('Des mammifères', ['Dauphin','Chauve-souris','Baleine','Lion','Éléphant','Cheval','Kangourou','Ours','Chien','Chat','Girafe','Zèbre']),
      antidraftTheme('Des planètes du Système solaire', ['Mercure','Vénus','Terre','Mars','Jupiter','Saturne','Uranus','Neptune']),
      antidraftTheme('Des métaux', ['Or','Argent','Fer','Cuivre','Aluminium','Zinc','Plomb','Étain','Nickel','Chrome','Titane','Mercure']),
      antidraftTheme('Des pays africains', ['Sénégal','Cameroun','Nigeria','Égypte','Maroc','Algérie','Tunisie','Ghana','Kenya','Éthiopie','Mali','Côte d’Ivoire']),
      antidraftTheme('Des grands fleuves', ['Nil','Amazone','Mississippi','Yangtsé','Danube','Rhin','Seine','Loire','Rhône','Congo','Niger','Zambèze']),
      antidraftTheme('Des inventions', ['Ampoule électrique','Téléphone','Avion','Automobile','Imprimerie','Internet','Radio','Télévision','Bicyclette','Train','Photographie','Vaccin']),
      antidraftTheme('Des scientifiques célèbres', ['Albert Einstein','Isaac Newton','Marie Curie','Louis Pasteur','Charles Darwin','Galilée','Johannes Kepler','Niels Bohr','Nikola Tesla','Thomas Edison','Alexander Fleming','Stephen Hawking']),
      antidraftTheme('Des organes du corps humain', ['Cœur','Cerveau','Poumon','Foie','Rein','Peau','Estomac','Intestin','Pancréas','Rate','Vessie','Œil']),
      antidraftTheme('Des langues', ['Français','Anglais','Espagnol','Portugais','Allemand','Italien','Arabe','Chinois','Japonais','Russe','Hindi','Créole haïtien']) ] },
    soiree: { titre:'🧵 Le Secret du Groupe', placeholder:'Ta réponse…', themes:[
      antidraftTheme('Des fruits', ['Pomme','Banane','Mangue','Ananas','Fraise','Orange','Raisin','Pastèque','Citron','Poire','Pêche','Kiwi']),
      antidraftTheme('Des animaux de compagnie', ['Chien','Chat','Lapin','Hamster','Poisson rouge','Perroquet','Tortue','Furet','Canari','Cochon d’Inde','Souris','Serpent']),
      antidraftTheme('Des couleurs', ['Rouge','Bleu','Vert','Jaune','Violet','Orange','Rose','Noir','Blanc','Gris','Marron','Turquoise']),
      antidraftTheme('Des sports de ballon', ['Football','Basket-ball','Handball','Volley-ball','Rugby','Tennis','Baseball','Golf','Volley','Ping-pong','Badminton','Hockey']),
      antidraftTheme('Des légumes', ['Carotte','Chou','Oignon','Pomme de terre','Salade','Concombre','Poivron','Ail','Tomate','Courgette','Aubergine','Brocoli']),
      antidraftTheme('Des boissons', ['Eau','Café','Thé','Jus d’orange','Lait','Soda','Chocolat chaud','Limonade','Smoothie','Eau de coco','Jus de mangue','Tisane']),
      antidraftTheme('Des métiers', ['Médecin','Enseignant','Boulanger','Pompier','Policier','Agriculteur','Coiffeur','Mécanicien','Infirmier','Architecte','Journaliste','Cuisinier']),
      antidraftTheme('Des instruments de musique', ['Piano','Guitare','Violon','Trompette','Batterie','Flûte','Saxophone','Harpe','Accordéon','Clarinette','Trombone','Djembé']),
      antidraftTheme('Des moyens de transport', ['Voiture','Bus','Train','Avion','Bateau','Vélo','Moto','Métro','Camion','Hélicoptère','Trottinette','Taxi']),
      antidraftTheme('Des desserts', ['Gâteau au chocolat','Glace','Tarte aux pommes','Crêpe','Brownie','Tiramisu','Flan','Donut','Cupcake','Salade de fruits','Cheesecake','Mousse au chocolat']) ] }
  };
  function antidraftTrouver(theme, saisie) {
    var a = norm(saisie); if (!a) return null;
    var exact = theme.valides.filter(function (v) { return norm(v) === a; });
    if (exact.length) return exact[0];
    if (a.length < 4) return null;
    var partiels = theme.valides.filter(function (v) {
      var mots = norm(v).split(' ');
      return mots[mots.length - 1] === a;
    });
    return partiels.length === 1 ? partiels[0] : null;
  }
  function antidraftValide(theme, saisie) { return !!antidraftTrouver(theme, saisie); }
  function antidraftJackpot(validesTrouvees) { return 400 + 100 * validesTrouvees; }
  function antidraft(id) {
    var v = ANTIDRAFT[id];
    var theme = v.themes[Math.floor(Math.random() * v.themes.length)];
    var exemple = theme.valides[Math.floor(Math.random() * theme.valides.length)];
    var historique = [{ nom: exemple, ok: true, joueur: -1, exemple: true }];
    var utilisees = {}; utilisees[norm(exemple)] = 1;
    var propositions = 0, validesTrouvees = 1;
    var pointsValides = S.joueurs.map(function () { return 0; });
    var chanceTheme = S.joueurs.map(function () { return true; });
    var elimine = S.joueurs.map(function () { return false; });
    S.tour = 0;
    function actifs() {
      return S.joueurs.map(function (_, i) { return i; })
        .filter(function (i) { return !elimine[i]; });
    }
    function jackpot() { return antidraftJackpot(validesTrouvees); }
    function reveler(msg) {
      var d = montrer('<h2>' + v.titre + ' — révélation</h2>' + scoresHtml() +
        '<div class="mj-panel"><p class="mj-question">🧵 ' + esc(theme.nom) + '</p>' +
        '<p class="mj-note">' + esc(msg) + '</p></div>' +
        '<div class="mj-choix">' + historique.map(function (h) {
          return '<button disabled>' + (h.exemple ? '💡 Exemple' : h.ok ? '✅' : '❌') +
            ' ' + esc(h.nom) + (h.joueur >= 0 ? ' · ' + esc(S.joueurs[h.joueur]) : '') +
            '</button>'; }).join('') + '</div>' +
        '<button class="mj-btn" id="mj-suite">Voir le podium 🏆</button>');
      d.querySelector('#mj-suite').onclick = function () {
        finPartie(v.titre + ' — thème : ' + theme.nom + '.');
      };
    }
    function suivant() {
      do { S.tour = (S.tour + 1) % S.joueurs.length; } while (elimine[S.tour]);
    }
    function tour(msg) {
      if (actifs().length <= 1) return;
      if (propositions >= 20 || validesTrouvees >= Math.min(10, theme.valides.length))
        return reveler('Match terminé : personne n’a pris le jackpot du thème.');
      var joueur = S.tour;
      var risque = pointsValides[joueur] > 0
        ? 'raté = −' + pointsValides[joueur] + ' (tes ✅)'
        : 'raté sans aucun ✅ = match perdu !';
      var d = montrer('<h2>' + v.titre + '</h2>' + scoresHtml() +
        '<p class="mj-note">Thème secret choisi par le jeu 🤫 · jackpot du thème : <b>' +
        jackpot() + ' pts</b> · il monte à chaque ✅</p>' +
        (msg ? '<p role="status" class="mj-feedback ' + msg[0] + '">' + msg[1] + '</p>' : '') +
        '<div class="mj-choix">' + historique.map(function (h) {
          return '<button disabled>' + (h.exemple ? '💡 Exemple donné' : h.ok ? '✅' : '❌') +
            ' ' + esc(h.nom) + (h.joueur >= 0 ? ' · ' + esc(S.joueurs[h.joueur]) : '') +
            '</button>'; }).join('') + '</div>' +
        '<p class="mj-question">À ' + esc(S.joueurs[joueur]) +
        ' de proposer un nom qui respecte le point commun.</p>' +
        '<input id="mj-rep" placeholder="' + v.placeholder + '" autocomplete="off">' +
        '<button class="mj-btn" id="mj-val">Proposer (+100 si ✅)</button>' +
        (chanceTheme[joueur]
          ? '<button class="mj-btn alt" id="mj-theme">🧵 Deviner le thème — 1 seule chance · jackpot ' +
            jackpot() + ' · ' + risque + '</button>'
          : '<p class="mj-note">🧵 ' + esc(S.joueurs[joueur]) +
            ' a déjà utilisé sa seule chance de deviner le thème.</p>'));
      var verrou = false;
      function valider(repForcee) {
        if (verrou) return;
        var rep = (repForcee != null ? repForcee
          : d.querySelector('#mj-rep').value).trim();
        if (!rep) return;
        var trouve = antidraftTrouver(theme, rep);
        var cle = norm(trouve || rep);
        if (utilisees[cle]) {
          tour(['mauvais', '⚠️ ' + esc(trouve || rep) + ' a déjà été donné. Propose autre chose !']);
          return;
        }
        verrou = true; utilisees[cle] = 1; propositions++;
        var ok = !!trouve;
        historique.push({ nom: trouve || rep, ok: ok, joueur: joueur });
        if (ok) {
          validesTrouvees++; pointsValides[joueur] += 100;
          pts(joueur, 100, true);
        } else if (S.stats) S.stats[joueur].mauvaises++;
        suivant();
        tour(ok ? ['bon', '✅ ' + esc(trouve) + ' respecte le point commun ! +100 · jackpot maintenant ' + jackpot()]
                : ['mauvais', '❌ ' + esc(rep) + ' ne respecte pas le point commun.']);
      }
      d.querySelector('#mj-val').onclick = function () { valider(); };
      d.querySelector('#mj-rep').addEventListener('keydown', function (e) {
        if (e.key === 'Enter') { e.preventDefault(); valider(); } });
      function choisirTheme(nomTheme) {
            chanceTheme[joueur] = false;
            if (nomTheme === theme.nom) {
              var gain = jackpot();
              pts(joueur, gain, true);
              reveler('🎉 ' + esc(S.joueurs[joueur]) + ' a deviné le thème et prend le jackpot de ' + gain + ' pts !');
            } else if (pointsValides[joueur] === 0) {
              elimine[joueur] = true;
              if (S.stats) S.stats[joueur].mauvaises++;
              var restants = actifs();
              if (restants.length === 1) {
                pts(restants[0], 500, true);
                reveler('💥 ' + esc(S.joueurs[joueur]) +
                  ' a raté le thème sans aucun ✅ : match perdu. ' +
                  esc(S.joueurs[restants[0]]) + ' gagne automatiquement (+500) !');
              } else {
                S.tour = joueur; suivant();
                tour(['mauvais', '💥 ' + esc(S.joueurs[joueur]) +
                  ' a raté le thème sans aucun ✅ : éliminé du match !']);
              }
            } else {
              var perte = pointsValides[joueur];
              pointsValides[joueur] = 0;
              pts(joueur, -perte, false);
              S.tour = joueur; suivant();
              tour(['mauvais', '❌ Mauvais thème ! ' + esc(S.joueurs[joueur]) +
                ' perd les ' + perte + ' pts de ses ✅ et n’a plus de chance de deviner le thème.']);
            }
      }
      var btnTheme = d.querySelector('#mj-theme');
      if (btnTheme) btnTheme.onclick = function () {
        if (verrou || !chanceTheme[joueur]) return;
        verrou = true;
        var d2 = montrer('<h2>🧵 Le thème secret ?</h2>' + scoresHtml() +
          '<p class="mj-question">' + esc(S.joueurs[joueur]) +
          ', une seule chance. Jackpot : ' + jackpot() + ' pts.</p>' +
          '<p role="status" class="mj-feedback mauvais">⚠️ ' +
          (pointsValides[joueur] > 0
            ? 'Si tu rates, tu perds les ' + pointsValides[joueur] + ' pts de tes ✅.'
            : 'Tu n’as encore aucun ✅ : si tu rates, tu perds le match immédiatement.') +
          '</p><div class="mj-choix">' +
          melanger(v.themes.map(function (t) { return t.nom; })).map(function (o) {
            return '<button data-theme="' + esc(o) + '">' + esc(o) + '</button>'; }).join('') +
          '</div><button class="mj-btn alt" id="mj-annuler">↩ Pas encore, je continue de proposer</button>');
        d2.querySelector('#mj-annuler').onclick = function () { tour(null); };
        d2.querySelectorAll('[data-theme]').forEach(function (b) {
          b.onclick = function () { choisirTheme(b.dataset.theme); };
        });
      };
      if (estBot(joueur)) {
        verrouillerPourBot(d, joueur, '#mj-rep,#mj-val,#mj-theme');
        botApres(joueur, function () {
          /* Deviner le thème : quand le jackpot vaut le risque.
             Dieu tôt, Normal tard, jamais sans ✅ sauf en fin de
             match (élimination sinon). */
          var seuil = { normal: 7, expert: 5, dieu: 3 }[niveauBotDe(joueur)];
          var veutTheme = chanceTheme[joueur] &&
            ((pointsValides[joueur] > 0 && validesTrouvees >= seuil &&
              Math.random() < infoBot(joueur).agressivite) ||
             propositions >= 17);
          if (veutTheme) {
            var nomsThemes = v.themes.map(function (t) { return t.nom; });
            return choisirTheme(nomsThemes[choixBot(joueur,
              nomsThemes.length, nomsThemes.indexOf(theme.nom))]);
          }
          var valides = theme.valides.filter(function (nom) {
            return !utilisees[norm(nom)]; });
          var repBot;
          if (valides.length && saitBot(joueur)) {
            repBot = hasardBot(valides);
          } else {
            var invalides = [];
            v.themes.forEach(function (t) {
              if (t === theme) return;
              t.valides.forEach(function (nom) {
                if (!antidraftTrouver(theme, nom) &&
                    !utilisees[norm(nom)]) invalides.push(nom);
              });
            });
            repBot = hasardBot(invalides) ||
              hasardBot(valides) || exemple;
          }
          var champ = d.querySelector('#mj-rep');
          if (champ) champ.value = repBot;
          valider(repBot);
        });
      }
    }
    tour(['bon', '💡 Le jeu a choisi le thème secret. Exemple donné : <b>' + esc(exemple) +
      '</b>. À vous de proposer la suite !']);
  }
  function avantApres() {
    var paires = [], essais = 0, vus = {};
    while (paires.length < 8 && essais++ < 1000) {
      var a = EVENEMENTS[Math.floor(Math.random() * EVENEMENTS.length)];
      var b = EVENEMENTS[Math.floor(Math.random() * EVENEMENTS.length)];
      var cle = [a[0], b[0]].sort().join('|');
      if (a !== b && a[1] !== b[1] && !vus[cle]) { vus[cle] = 1; paires.push([a, b]); }
    }
    var pi = 0;
    function manche() {
      if (pi >= paires.length) return finPartie('⏳ Avant ou Après ? — 8 duels.');
      var paire = paires[pi], premier = paire[0][1] < paire[1][1] ? 0 : 1;
      var ecart = Math.abs(paire[0][1] - paire[1][1]);
      var reponses = [], joueur = 0;
      function demander() {
        if (joueur >= S.joueurs.length) return reveler();
        passeAppareil(joueur, function () {
          if (estBot(joueur)) {
            reponses[joueur] = { choix: choixBot(joueur, 2, premier),
              ecart: Math.max(0, Math.round(estimerBot(joueur, ecart))) };
            joueur++; return demander();
          }
          var d = montrer('<h2>⏳ Avant ou Après ?</h2>' + scoresHtml() +
            '<p class="mj-note">Duel ' + (pi + 1) + '/' + paires.length + ' · choix secret de ' +
            esc(S.joueurs[joueur]) + '</p>' +
            '<p class="mj-question">Lequel est arrivé en premier ?</p>' +
            '<div class="mj-choix">' + paire.map(function (e, i) {
              return '<button data-e="' + i + '">' + esc(e[0]) + '</button>'; }).join('') + '</div>' +
            '<label>Bonus : écart estimé (années)<input id="mj-ecart" type="number" inputmode="numeric" placeholder="Ex. 25"></label>');
          d.querySelectorAll('[data-e]').forEach(function (btn) {
            btn.onclick = function () {
              var champ = d.querySelector('#mj-ecart');
              reponses[joueur] = { choix: Number(btn.dataset.e),
                ecart: champ.value === '' ? null : Number(champ.value) };
              joueur++; demander();
            };
          });
        }, 'Choix secret, les autres ne regardent pas.');
      }
      function reveler() {
        var lignes = S.joueurs.map(function (j, i) {
          var r = reponses[i], bon = r.choix === premier;
          var bonus = bon && r.ecart != null ? bonusEcart(r.ecart, ecart) : 0;
          pts(i, (bon ? 100 : 0) + bonus, bon);
          return '<button disabled>' + (bon ? '✅' : '❌') + ' ' + esc(j) +
            (bon ? ' +100' + (bonus ? ' + bonus écart ' + bonus : '') : ' +0') + '</button>';
        }).join('');
        var d = montrer('<h2>⏳ Révélation</h2>' +
          '<div class="mj-frise-ligne">' + paire.slice().sort(function (x, y) { return x[1] - y[1]; })
            .map(function (e) {
              return '<div class="mj-frise-carte"><b>' + e[1] + '</b>' + esc(e[0]) + '</div>'; }).join('') +
          '</div><p class="mj-question">Écart réel : ' + ecart + ' an' + (ecart > 1 ? 's' : '') + '.</p>' +
          '<div class="mj-choix">' + lignes + '</div>' + scoresHtml() +
          '<button class="mj-btn" id="mj-suite">Duel suivant →</button>');
        d.querySelector('#mj-suite').onclick = function () { pi++; manche(); };
      }
      demander();
    }
    manche();
  }
  function duelChiffres() {
    var duels = melanger(DUELS_CHIFFRES).slice(0, 8), di = 0;
    function manche() {
      if (di >= duels.length) return finPartie('⚖️ Duel des Chiffres — 8 duels.');
      var duel = duels[di], choix = [], joueur = 0;
      var question = /^Année/.test(duel[0])
        ? 'Quelle année est la plus récente ?' : 'Lequel a la plus grande valeur ?';
      function demander() {
        if (joueur >= S.joueurs.length) return reveler();
        passeAppareil(joueur, function () {
          if (estBot(joueur)) {
            var gagnantBot = duel[1] > duel[3] ? 0 : 1;
            choix[joueur] = choixBot(joueur, 2, gagnantBot);
            joueur++; return demander();
          }
          var d = montrer('<h2>⚖️ Duel des Chiffres</h2>' + scoresHtml() +
            '<p class="mj-note">Duel ' + (di + 1) + '/' + duels.length + ' · choix secret de ' +
            esc(S.joueurs[joueur]) + '</p>' +
            '<p class="mj-question">' + question + '</p>' +
            '<div class="mj-balance"><div class="mj-panel"><b>' + esc(duel[0]) + '</b></div>' +
            '<div style="font-size:34px">⚖️</div>' +
            '<div class="mj-panel"><b>' + esc(duel[2]) + '</b></div></div>' +
            '<div class="mj-choix"><button data-c="0">' + esc(duel[0]) + '</button>' +
            '<button data-c="1">' + esc(duel[2]) + '</button></div>');
          d.querySelectorAll('[data-c]').forEach(function (b) {
            b.onclick = function () { choix[joueur] = Number(b.dataset.c); joueur++; demander(); }; });
        }, 'Choix secret, les autres ne regardent pas.');
      }
      function reveler() {
        var egaliteValeurs = duel[1] === duel[3];
        var gagnant = duel[1] > duel[3] ? 0 : 1;
        var lignes = S.joueurs.map(function (j, i) {
          var bon = egaliteValeurs || choix[i] === gagnant;
          var p = egaliteValeurs ? 50 : bon ? 100 : 0;
          pts(i, p, bon);
          return '<button disabled>' + (bon ? '✅' : '❌') + ' ' + esc(j) + ' +' + p + '</button>';
        }).join('');
        var d = montrer('<h2>⚖️ Révélation</h2>' +
          '<div class="mj-balance"><div class="mj-panel"><b>' + esc(duel[0]) + '</b><br>' +
          duel[1] + ' ' + esc(duel[4]) + '</div><div style="font-size:34px">⚖️</div>' +
          '<div class="mj-panel"><b>' + esc(duel[2]) + '</b><br>' + duel[3] + ' ' + esc(duel[4]) + '</div></div>' +
          '<div class="mj-choix">' + lignes + '</div>' + scoresHtml() +
          '<button class="mj-btn" id="mj-suite">Duel suivant →</button>');
        d.querySelector('#mj-suite').onclick = function () { di++; manche(); };
      }
      demander();
    }
    manche();
  }
  function grandTri() {
    var paires = [['Vivant','Non vivant'],['Naturel','Artificiel'],['Europe','Hors Europe'],
      ['Avant 1900','Après 1900'],['Animal','Végétal'],['Science','Technologie']];
    var cats = melanger(paires)[0];
    var items = melanger(GRAND_TRI.filter(function (x) { return cats.indexOf(x[1]) >= 0; }))
      .slice(0, 12);
    var series = S.joueurs.map(function () { return 0; });
    var total = items.length, secondes = 120;
    S.tour = 0;
    function tour() {
      if (!items.length) return finPartie('🗂️ Le Grand Tri — 12 cartes triées.');
      var item = items[0];
      var d = montrer('<h2>🗂️ Le Grand Tri</h2>' + scoresHtml() +
        '<p class="mj-note">À <b>' + esc(S.joueurs[S.tour]) + '</b> · carte ' +
        (total - items.length + 1) + '/' + total +
        ' · <span class="mj-chrono-sec" id="mj-sec">⏱ ' + secondes + ' s</span>' +
        (series[S.tour] > 1 ? ' · série de ' + series[S.tour] + ' 🔥' : '') + '</p>' +
        '<div class="mj-panel"><div class="mj-gros" style="font-size:40px">' + esc(item[0]) + '</div></div>' +
        '<div class="mj-buzz">' + cats.map(function (c) {
          return '<button data-c="' + c + '">' + c + '</button>'; }).join('') + '</div><div id="mj-msg"></div>');
      var timer = intervalle(1000, function () {
        secondes--;
        var sec = d.querySelector('#mj-sec');
        if (!sec || !document.body.contains(d)) { clearInterval(timer); return; }
        sec.textContent = '⏱ ' + Math.max(0, secondes) + ' s';
        sec.classList.toggle('urgent', secondes <= 15);
        if (secondes <= 0) { clearInterval(timer);
          finPartie('🗂️ Le Grand Tri — temps écoulé.'); }
      });
      function trier(categorie) {
          clearInterval(timer);
          d.querySelectorAll('[data-c]').forEach(function (x) { x.disabled = true; });
          var bon = categorie === item[1];
          series[S.tour] = bon ? series[S.tour] + 1 : 0;
          var bonus = bon && series[S.tour] % 5 === 0 ? 20 : 0;
          pts(S.tour, bon ? 10 + bonus : -5, bon);
          items.shift();
          d.querySelector('#mj-msg').innerHTML =
            '<p role="status" class="mj-feedback ' + (bon ? 'bon' : 'mauvais') + '">' +
            (bon ? '✅ +10' + (bonus ? ' + bonus série 20' : '') + ' !'
                 : '❌ −5. C’était : ' + item[1] + '.') +
            '</p><button class="mj-btn" id="mj-suite">Au suivant →</button>';
          d.querySelector('#mj-suite').onclick = function () {
            S.tour = (S.tour + 1) % S.joueurs.length; tour(); };
      }
      d.querySelectorAll('[data-c]').forEach(function (b) {
        b.onclick = function () { trier(b.dataset.c); };
      });
      if (estBot(S.tour)) {
        verrouillerPourBot(d, S.tour, '[data-c]');
        var joueurBot = S.tour;
        botApres(joueurBot, function () {
          trier(cats[choixBot(joueurBot, cats.length,
            cats.indexOf(item[1]))]);
        });
      }
    }
    tour();
  }
  function sansDepasser(variante) {
    var SD = global.EMOVIE_SANS_DEPASSER;
    if (!SD) { /* jamais de faux jeu si le module n'a pas chargé */
      var dx = montrer('<h2>🚧 Sans Dépasser !</h2>' +
        '<p class="mj-note">Impossible de charger ce mode. Vérifie ta connexion, puis réessaie.</p>' +
        '<button class="mj-btn alt" id="mj-menu">Retour aux jeux</button>');
      dx.querySelector('#mj-menu').onclick = function () { ouvrir(PAR_ID[S.jeuId].univers, dispoCourant); };
      return;
    }
    var partie = SD.creer({ joueurs: S.joueurs, variante: variante,
      manches: Math.max(3, Math.min(10, S.manches || 5)) });
    var accent = '#FF2E4D'; /* 5c : accent unique néon, ACCENTS conservés non utilisés */
    function initiales(nom) {
      return String(nom || '?').split(/\s+/).map(function (m) { return m[0]; })
        .join('').slice(0, 2).toUpperCase();
    }
    function entete() {
      var cat = partie.categorie;
      return '<h2>🚧 Sans Dépasser !</h2>' + scoresHtml() +
        '<p class="mj-note">Manche ' + partie.manche + '/' + partie.manchesTotal +
        ' · ' + cat.icone + ' ' + esc(cat.nom) + '</p>' +
        '<div class="mj-sd-cible"><small>CIBLE — SANS DÉPASSER</small><b>' +
        partie.cible.toLocaleString('fr-FR') + '</b><span>' + esc(cat.unite) + '</span>' +
        (partie.multiplicateur > 1
          ? '<br><span class="mj-sd-mult">⭐ Manche x' + partie.multiplicateur + '</span>' : '') +
        '</div><p class="mj-question">' + esc(cat.consigne) + '</p>';
    }
    function demander() {
      var joueur = partie.tour;
      passeAppareil(joueur, function () {
        if (estBot(joueur)) {
          /* Choix secret : meilleur élément sans dépasser la cible,
             bruit selon le niveau (Normal peut dépasser = 0). */
          var element = meilleurBot(joueur, partie.propositions,
            function (x) { return SD.pointsPour(partie.cible, x.valeur); });
          SD.choisir(partie, joueur, element.id);
          if (partie.phase === 'choix') demander(); else reveler();
          return;
        }
        var d = montrer(entete() +
          '<p class="mj-note">🤫 Choix secret de <b>' + esc(S.joueurs[joueur]) +
          '</b> — les valeurs restent cachées jusqu’à la révélation.</p>' +
          '<label>🔎 Chercher<input id="mj-sd-rech" type="search" autocomplete="off" placeholder="Nom…"></label>' +
          '<div class="mj-sd-liste" style="--accent:' + accent + '">' +
          partie.propositions.map(function (x) {
            return '<button type="button" class="mj-sd-ligne" data-sd="' + esc(x.id) +
              '" data-nom="' + esc(norm(x.nom + ' ' + x.meta)) + '">' +
              '<span class="mj-sd-ini" aria-hidden="true">' + esc(initiales(x.nom)) + '</span>' +
              '<span class="mj-sd-texte"><b>' + esc(x.nom) + '</b><small>' + esc(x.meta) +
              '</small></span><span aria-hidden="true">→</span></button>';
          }).join('') + '</div><p class="mj-note" id="mj-sd-vide" hidden>Aucun élément trouvé.</p>');
        var rech = d.querySelector('#mj-sd-rech');
        rech.addEventListener('input', function () {
          var q = norm(rech.value), visibles = 0;
          d.querySelectorAll('[data-sd]').forEach(function (b) {
            var ok = !q || b.dataset.nom.indexOf(q) >= 0;
            b.style.display = ok ? '' : 'none'; if (ok) visibles++;
          });
          d.querySelector('#mj-sd-vide').hidden = visibles > 0;
        });
        d.querySelectorAll('[data-sd]').forEach(function (b) {
          b.onclick = function () {
            SD.choisir(partie, joueur, b.dataset.sd);
            if (partie.phase === 'choix') demander(); else reveler();
          };
        });
      }, 'Choix secret, les autres ne regardent pas.');
    }
    function reveler() {
      var lignes = partie.dernier.lignes.slice().sort(function (a, b) {
        return b.points - a.points || a.ecart - b.ecart; });
      lignes.forEach(function (l) {
        pts(l.joueur, l.points, l.depasse ? false : true);
      });
      var fini = partie.phase === 'fini';
      var d = montrer(entete() +
        '<div class="mj-sd-liste" style="--accent:' + accent + '">' +
        lignes.map(function (l) {
          return '<div class="mj-sd-ligne' + (l.exact ? ' mj-sd-exact' : '') +
            (l.depasse ? ' mj-sd-depasse' : '') + '">' +
            '<span class="mj-sd-ini" aria-hidden="true">' + esc(initiales(l.element.nom)) + '</span>' +
            '<span class="mj-sd-texte"><b>' + esc(l.nom) + ' · ' + esc(l.element.nom) + '</b>' +
            '<small>' + (l.depasse
              ? 'Dépassé de ' + Math.abs(l.ecart).toLocaleString('fr-FR')
              : l.exact ? 'Pile sur la cible !'
              : 'À ' + l.ecart.toLocaleString('fr-FR') + ' de la cible') + '</small></span>' +
            '<span class="mj-sd-val">' + l.valeur.toLocaleString('fr-FR') + '</span>' +
            '<span class="mj-sd-badge ' + (l.depasse ? '' : l.exact ? 'or' : 'ok') + '">' +
            (l.exact ? '🎯 EXACT ' : '') + '+' + l.points + ' pts</span></div>';
        }).join('') + '</div>' + scoresHtml() +
        '<button class="mj-btn" id="mj-suite">' +
        (fini ? '🏆 Voir le podium' : 'Manche suivante →') + '</button>');
      d.querySelector('#mj-suite').onclick = function () {
        if (fini) return finPartie('🚧 Sans Dépasser ! — ' + partie.verdict.texte);
        SD.mancheSuivante(partie); demander();
      };
    }
    demander();
  }

  function finaleGenies() {
    /* 4 épreuves : quiz, estimation, bluff, émojis (doublée).
       Classement provisoire avant la dernière, mort subite si égalité. */
    var quiz = melanger(QUIZ_CG.concat(QUIZ_LABO)).slice(0, 4);
    var estimations = melanger(ESTIMATIONS).slice(0, 2);
    var faits = melanger(FAITS).slice(0, 2);
    var emojis = melanger(EMOJI_HISTOIRE).slice(0, 2);
    function entete(epreuve, nom) {
      return '<h2>👑 Finale des Génies</h2>' + scoresHtml() +
        '<p class="mj-note">Épreuve ' + epreuve + '/4 · ' + nom + '</p>';
    }
    function classementProvisoire(suite) {
      var cl = classement(S.scores);
      var d = montrer('<div class="mj-podium-titre"><span class="mj-trophee">👑</span>' +
        '<h2>Classement provisoire</h2></div>' +
        '<div class="mj-choix mj-podium">' + cl.map(function (c, i) {
          return '<button disabled' + (i === 0 ? ' class="premier"' : '') + '>' +
            (i + 1) + '. ' + esc(S.joueurs[c.joueur]) + ' — ' + c.score + ' pts</button>';
        }).join('') + '</div>' +
        '<p class="mj-question">⭐ Dernière épreuve : émojis, points doublés !</p>' +
        '<button class="mj-btn" id="mj-suite">À la finale →</button>');
      d.querySelector('#mj-suite').onclick = suite;
    }
    function terminer() {
      var cl = classement(S.scores);
      if (cl.length > 1 && cl[0].score === cl[1].score) return mortSubite();
      return finPartie('👑 Finale des Génies — le titre de Génie de la soirée est attribué !');
    }
    function mortSubite() {
      var q = quiz[3];
      var d = montrer('<h2>⚡ Mort subite !</h2>' + scoresHtml() +
        '<p class="mj-question">' + esc(q[0]) + '</p>' +
        '<p class="mj-note">Premier buzzer, bonne réponse = vainqueur.</p>' +
        '<div class="mj-buzz">' + S.joueurs.slice(0, 2).map(function (j, i) {
          return '<button data-buzz="' + i + '">🔔 ' + esc(j) + '</button>'; }).join('') + '</div>' +
        (S.joueurs.length > 2 ? '<div class="mj-choix">' + S.joueurs.slice(2).map(function (j, i) {
          return '<button data-buzz="' + (i + 2) + '">🔔 ' + esc(j) + '</button>'; }).join('') + '</div>' : '') +
        '<div id="mj-zone"></div>');
      var bloque = {}, phase = 'buzz', jetonBuzz = 0;
      function programmerBots() {
        var jeton = ++jetonBuzz;
        programmerBuzzBots(S.joueurs.map(function (_, x) { return x; }),
          function (i) { return phase === 'buzz' && !bloque[i] &&
            jeton === jetonBuzz; },
          function (i) { buzzer(i); });
      }
      function buzzer(joueur) {
          if (bloque[joueur] || phase !== 'buzz') return;
          phase = 'reponse'; jetonBuzz++;
          d.querySelectorAll('[data-buzz]').forEach(function (x) { x.disabled = true; });
          var zone = d.querySelector('#mj-zone');
          zone.innerHTML = '<p class="mj-question">À ' + esc(S.joueurs[joueur]) + ' :</p>' +
            '<div class="mj-choix">' + q[1].map(function (c, i) {
              return '<button data-c="' + i + '">' + esc(c) + '</button>'; }).join('') + '</div>';
          function choisirMort(c) {
              if (phase !== 'reponse') return;
              if (c === q[2]) {
                phase = 'fini'; jetonBuzz++;
                pts(joueur, 1, true);
                finPartie('⚡ Mort subite gagnée par ' + S.joueurs[joueur] + ' !');
              } else {
                bloque[joueur] = true;
                if (S.stats) S.stats[joueur].mauvaises++;
                var restants = S.joueurs.filter(function (_, i) { return !bloque[i]; });
                if (restants.length === 1) {
                  phase = 'fini'; jetonBuzz++;
                  pts(restants[0], 1, true);
                  finPartie('⚡ Mort subite : il ne reste que ' + S.joueurs[restants[0]] + ' !');
                } else {
                  phase = 'buzz';
                  zone.innerHTML = '<p role="status" class="mj-feedback mauvais">❌ Raté ! Un autre peut buzzer.</p>';
                  d.querySelectorAll('[data-buzz]').forEach(function (x) {
                    x.disabled = !!bloque[Number(x.dataset.buzz)]; });
                  programmerBots();
                }
              }
          }
          zone.querySelectorAll('[data-c]').forEach(function (bb) {
            bb.onclick = function () {
              choisirMort(Number(bb.dataset.c)); };
          });
          if (estBot(joueur)) {
            zone.querySelectorAll('[data-c]').forEach(function (x) {
              x.disabled = true; });
            botApres(joueur, function () {
              choisirMort(choixBot(joueur, q[1].length, q[2]));
            }, 0.5);
          }
      }
      d.querySelectorAll('[data-buzz]').forEach(function (b) {
        b.onclick = function () { buzzer(Number(b.dataset.buzz)); };
      });
      programmerBots();
    }
    /* Épreuve 1 — quiz au buzzer, 3 questions */
    function epreuveQuiz(qi) {
      if (qi >= 3) return epreuveEstimation(0);
      var q = quiz[qi], bloque = {}, resolue = false;
      var phase = 'buzz', jetonBuzz = 0;
      function programmerBots() {
        var jeton = ++jetonBuzz;
        programmerBuzzBots(S.joueurs.map(function (_, x) { return x; }),
          function (i) { return phase === 'buzz' && !resolue &&
            !bloque[i] && jeton === jetonBuzz; },
          function (i) { buzzer(i); });
      }
      var d = montrer(entete(1, '🧠 Quiz') +
        '<p class="mj-question">' + esc(q[0]) + '</p>' +
        '<div class="mj-buzz">' + S.joueurs.slice(0, 2).map(function (j, i) {
          return '<button data-buzz="' + i + '">🔔 ' + esc(j) + '</button>'; }).join('') + '</div>' +
        (S.joueurs.length > 2 ? '<div class="mj-choix">' + S.joueurs.slice(2).map(function (j, i) {
          return '<button data-buzz="' + (i + 2) + '">🔔 ' + esc(j) + '</button>'; }).join('') + '</div>' : '') +
        '<div id="mj-zone"></div>');
      function buzzer(joueur) {
          if (resolue || bloque[joueur] || phase !== 'buzz') return;
          phase = 'reponse'; jetonBuzz++;
          d.querySelectorAll('[data-buzz]').forEach(function (x) { x.disabled = true; });
          var zone = d.querySelector('#mj-zone');
          zone.innerHTML = '<p class="mj-question">À ' + esc(S.joueurs[joueur]) + ' :</p>' +
            '<div class="mj-choix">' + q[1].map(function (c, i) {
              return '<button data-c="' + i + '">' + esc(c) + '</button>'; }).join('') + '</div>';
          function choisirFinale(c) {
              if (resolue || phase !== 'reponse') return;
              if (c === q[2]) {
                resolue = true; phase = 'fini'; jetonBuzz++;
                pts(joueur, 100, true);
                zone.innerHTML = '<p role="status" class="mj-feedback bon">✅ +100 ! ' + esc(q[3] || '') + '</p>' +
                  '<button class="mj-btn" id="mj-suite">Suivant →</button>';
                zone.querySelector('#mj-suite').onclick = function () { epreuveQuiz(qi + 1); };
              } else {
                bloque[joueur] = true; pts(joueur, -20, false);
                var restants = S.joueurs.filter(function (_, i) { return !bloque[i]; }).length;
                if (!restants) {
                  resolue = true; phase = 'fini'; jetonBuzz++;
                  zone.innerHTML = '<p role="status" class="mj-feedback mauvais">❌ Réponse : ' + esc(q[1][q[2]]) + '</p>' +
                    '<button class="mj-btn" id="mj-suite">Suivant →</button>';
                  zone.querySelector('#mj-suite').onclick = function () { epreuveQuiz(qi + 1); };
                } else {
                  phase = 'buzz';
                  zone.innerHTML = '<p role="status" class="mj-feedback mauvais">❌ −20, bloqué. Un autre peut voler.</p>';
                  d.querySelectorAll('[data-buzz]').forEach(function (x) {
                    x.disabled = !!bloque[Number(x.dataset.buzz)]; });
                  programmerBots();
                }
              }
          }
          zone.querySelectorAll('[data-c]').forEach(function (bb) {
            bb.onclick = function () {
              choisirFinale(Number(bb.dataset.c)); };
          });
          if (estBot(joueur)) {
            zone.querySelectorAll('[data-c]').forEach(function (x) {
              x.disabled = true; });
            botApres(joueur, function () {
              choisirFinale(choixBot(joueur, q[1].length, q[2]));
            }, 0.55);
          }
      }
      d.querySelectorAll('[data-buzz]').forEach(function (b) {
        b.onclick = function () { buzzer(Number(b.dataset.buzz)); };
      });
      programmerBots();
    }
    /* Épreuve 2 — estimation secrète, 2 questions */
    function epreuveEstimation(ei) {
      if (ei >= estimations.length) return epreuveBluff(0);
      var est = estimations[ei], reps = [], joueur = 0;
      (function demander() {
        if (joueur >= S.joueurs.length) {
          var ecarts = reps.map(function (r) { return Math.abs(r - est[1]); });
          var minE = Math.min.apply(null, ecarts);
          reps.forEach(function (r, i) {
            if (ecarts[i] === minE) pts(i, r === est[1] ? 150 : 100, true); });
          var d2 = montrer(entete(2, '🔢 Estimation') +
            '<p class="mj-question">Réponse : ' + est[1] + '</p>' +
            '<div class="mj-choix">' + reps.map(function (r, i) {
              return '<button disabled>' + (ecarts[i] === minE ? '⭐ ' : '') +
                esc(S.joueurs[i]) + ' : ' + r + '</button>'; }).join('') + '</div>' +
            scoresHtml() + '<button class="mj-btn" id="mj-suite">Suivant →</button>');
          d2.querySelector('#mj-suite').onclick = function () { epreuveEstimation(ei + 1); };
          return;
        }
        passeAppareil(joueur, function () {
          if (estBot(joueur)) {
            reps[joueur] = estimerBot(joueur, est[1]);
            joueur++; return demander();
          }
          var d3 = montrer(entete(2, '🔢 Estimation') +
            '<p class="mj-question">' + esc(est[0]) + '</p>' +
            '<input id="mj-num" type="number" inputmode="decimal" placeholder="Ton estimation secrète">' +
            '<button class="mj-btn" id="mj-val">Verrouiller</button>');
          d3.querySelector('#mj-val').onclick = function () {
            var champ = d3.querySelector('#mj-num');
            if (champ.value === '' || !isFinite(Number(champ.value))) return;
            reps[joueur] = Number(champ.value); joueur++; demander(); };
        });
      })();
    }
    /* Épreuve 3 — bluff : 1 vraie affirmation parmi 3, choix secret */
    function epreuveBluff(bi) {
      if (bi >= faits.length) return classementProvisoire(function () { epreuveEmojis(0); });
      var vrai = faits[bi][0];
      var leurres = melanger(FAITS.filter(function (f) { return f !== faits[bi]; }))
        .slice(0, 2).map(function (f) { return f[1]; });
      var options = melanger([vrai].concat(leurres));
      var choix = [], joueur = 0;
      (function demander() {
        if (joueur >= S.joueurs.length) {
          var lignes = S.joueurs.map(function (j, i) {
            var bon = options[choix[i]] === vrai;
            pts(i, bon ? 100 : 0, bon);
            return '<button disabled>' + (bon ? '🎯' : '😏') + ' ' + esc(j) +
              (bon ? ' +100' : ' piégé !') + '</button>';
          }).join('');
          var d2 = montrer(entete(3, '🤥 Bluff') +
            '<div class="mj-panel"><p class="mj-question">La vraie affirmation : ' + esc(vrai) + '</p></div>' +
            '<div class="mj-choix">' + lignes + '</div>' + scoresHtml() +
            '<button class="mj-btn" id="mj-suite">Suivant →</button>');
          d2.querySelector('#mj-suite').onclick = function () { epreuveBluff(bi + 1); };
          return;
        }
        passeAppareil(joueur, function () {
          if (estBot(joueur)) {
            choix[joueur] = choixBot(joueur, options.length,
              options.indexOf(vrai));
            joueur++; return demander();
          }
          var d3 = montrer(entete(3, '🤥 Bluff') +
            '<p class="mj-question">Laquelle est la vraie affirmation, ' +
            esc(S.joueurs[joueur]) + ' ?</p>' +
            '<div class="mj-choix">' + options.map(function (o, i) {
              return '<button data-o="' + i + '">' + esc(o) + '</button>'; }).join('') + '</div>');
          d3.querySelectorAll('[data-o]').forEach(function (b) {
            b.onclick = function () { choix[joueur] = Number(b.dataset.o); joueur++; demander(); }; });
        }, 'Choix secret, les autres ne regardent pas.');
      })();
    }
    /* Épreuve 4 — émojis, points doublés */
    function epreuveEmojis(ei) {
      if (ei >= emojis.length) return terminer();
      var carte = emojis[ei], bloque = {}, resolue = false;
      var phase = 'buzz', jetonBuzz = 0;
      function programmerBots() {
        var jeton = ++jetonBuzz;
        programmerBuzzBots(S.joueurs.map(function (_, x) { return x; }),
          function (i) { return phase === 'buzz' && !resolue &&
            !bloque[i] && jeton === jetonBuzz; },
          function (i) { buzzer(i); });
      }
      var d = montrer(entete(4, '🏛️ Émojis ⭐ points doublés') +
        '<div class="mj-panel"><div class="mj-gros">' + carte[0] + '</div></div>' +
        '<div class="mj-buzz">' + S.joueurs.slice(0, 2).map(function (j, i) {
          return '<button data-buzz="' + i + '">🔔 ' + esc(j) + '</button>'; }).join('') + '</div>' +
        (S.joueurs.length > 2 ? '<div class="mj-choix">' + S.joueurs.slice(2).map(function (j, i) {
          return '<button data-buzz="' + (i + 2) + '">🔔 ' + esc(j) + '</button>'; }).join('') + '</div>' : '') +
        '<div id="mj-zone"></div>');
      function buzzer(joueur) {
          if (resolue || bloque[joueur] || phase !== 'buzz') return;
          phase = 'reponse'; jetonBuzz++;
          d.querySelectorAll('[data-buzz]').forEach(function (x) { x.disabled = true; });
          var zone = d.querySelector('#mj-zone');
          zone.innerHTML = '<p class="mj-question">À ' + esc(S.joueurs[joueur]) + ' :</p>' +
            '<input id="mj-rep" placeholder="Ta réponse…" autocomplete="off">' +
            '<button class="mj-btn" id="mj-val">Valider</button>';
          function valider(repForcee) {
            if (resolue || phase !== 'reponse') return;
            var saisie = repForcee != null ? repForcee
              : zone.querySelector('#mj-rep').value;
            if (reponseOk(saisie, carte[1])) {
              resolue = true; phase = 'fini'; jetonBuzz++;
              pts(joueur, 200, true);
              zone.innerHTML = '<p role="status" class="mj-feedback bon">✅ ' + esc(carte[1]) + ' ! +200 pts</p>' +
                '<button class="mj-btn" id="mj-suite">Suivant →</button>';
              zone.querySelector('#mj-suite').onclick = function () { epreuveEmojis(ei + 1); };
            } else {
              bloque[joueur] = true; pts(joueur, -30, false);
              var restants = S.joueurs.filter(function (_, i) { return !bloque[i]; }).length;
              if (!restants) {
                resolue = true; phase = 'fini'; jetonBuzz++;
                zone.innerHTML = '<p role="status" class="mj-feedback mauvais">❌ C’était : ' + esc(carte[1]) + '</p>' +
                  '<button class="mj-btn" id="mj-suite">Suivant →</button>';
                zone.querySelector('#mj-suite').onclick = function () { epreuveEmojis(ei + 1); };
              } else {
                phase = 'buzz';
                zone.innerHTML = '<p role="status" class="mj-feedback mauvais">❌ −30, bloqué. Un autre peut buzzer.</p>';
                d.querySelectorAll('[data-buzz]').forEach(function (x) {
                  x.disabled = !!bloque[Number(x.dataset.buzz)]; });
                programmerBots();
              }
            }
          }
          zone.querySelector('#mj-val').onclick = function () { valider(); };
          zone.querySelector('#mj-rep').addEventListener('keydown', function (e) {
            if (e.key === 'Enter') { e.preventDefault(); valider(); } });
          if (estBot(joueur)) {
            zone.querySelector('#mj-rep').disabled = true;
            zone.querySelector('#mj-val').disabled = true;
            botApres(joueur, function () {
              var repBot;
              if (saitBot(joueur)) repBot = carte[1];
              else {
                var autres = EMOJI_HISTOIRE.map(function (c) { return c[1]; })
                  .filter(function (t) { return !reponseOk(t, carte[1]); });
                repBot = hasardBot(autres) || 'Je ne sais pas';
              }
              var champ = zone.querySelector('#mj-rep');
              if (champ) champ.value = repBot;
              valider(repBot);
            }, 0.6);
          }
      }
      d.querySelectorAll('[data-buzz]').forEach(function (b) {
        b.onclick = function () { buzzer(Number(b.dataset.buzz)); };
      });
      programmerBots();
    }
    epreuveQuiz(0);
  }

  var api = { JEUX: JEUX, PAR_ID: PAR_ID, ouvrir: ouvrir, fermer: fermer, ouvrirJeu: function (id) { if (PAR_ID[id]) lobby(id, false); },
    _test: { melanger: melanger, norm: norm, reponseOk: reponseOk, pointsGeo: pointsGeo,
      classement: classement, chaineValide: chaineValide, bombeValide: bombeValide,
      intrusFamille: intrusFamille, pointsCible: pointsCible,
      POINTS_CIBLE: POINTS_CIBLE, VARIANTES_CIBLE: VARIANTES_CIBLE,
      CIBLE_ACTUELS: CIBLE_ACTUELS, CIBLE_LEGENDES: CIBLE_LEGENDES,
      CIBLE_ANIME: CIBLE_ANIME, CIBLE_FILM: CIBLE_FILM, QUIZ_CG: QUIZ_CG, QUIZ_FOOT: QUIZ_FOOT,
      EVENEMENTS: EVENEMENTS, LIEUX: LIEUX, ESTIMATIONS: ESTIMATIONS, ANIMAUX: ANIMAUX,
      FAITS: FAITS, MYSTERES: MYSTERES, CHAINE: CHAINE, BUTS_CDM: BUTS_CDM,
      EMOJI_CINE: EMOJI_CINE, MOTS_INTERDITS: MOTS_INTERDITS, INTRUS: INTRUS,
      UNDERCOVER: UNDERCOVER, BOMBES: BOMBES, STYLES: STYLES,
      CAPITALES: CAPITALES, PERSONNAGES: PERSONNAGES, MOTS_MYSTERE: MOTS_MYSTERE,
      INTRUS_SAVANT: INTRUS_SAVANT, BOMBES_CG: BOMBES_CG, DUELS_CHIFFRES: DUELS_CHIFFRES,
      LIEUX_MYSTERE: LIEUX_MYSTERE, QUIZ_LABO: QUIZ_LABO, EMOJI_HISTOIRE: EMOJI_HISTOIRE,
      GRAND_TRI: GRAND_TRI, MOTS_INTERDITS_SAVANT: MOTS_INTERDITS_SAVANT,
      questionsCapitales: questionsCapitales, ACCENTS: ACCENTS, REGLES: REGLES,
      distanceKm: distanceKm, pointsGeoKm: pointsGeoKm, bonusEcart: bonusEcart,
      pointsSoiree: pointsSoiree, voisinsTerritoire: voisinsTerritoire,
      TOP10_VAINQUEURS: TOP10_VAINQUEURS, top10Trouver: top10Trouver,
      ANTIDRAFT: ANTIDRAFT, antidraftValide: antidraftValide, antidraftTrouver: antidraftTrouver, antidraftJackpot: antidraftJackpot,
      /* Spark : état + décisions, pour les tests navigateur. */
      etat: function () { return S; }, estBot: estBot,
      niveauBotDe: niveauBotDe, delaiBot: delaiBot, saitBot: saitBot,
      choixBot: choixBot, meilleurBot: meilleurBot, estimerBot: estimerBot,
      INDICES_MOT_BOT: INDICES_MOT_BOT,
      INDICES_UNDERCOVER_BOT: INDICES_UNDERCOVER_BOT,
      lancerAvecBots: function (id, joueurs, bots, manches) {
        S = { joueurs: joueurs, scores: joueurs.map(function () { return 0; }),
          tour: 0, soiree: null, manches: manches || 5, bots: bots || {} };
        S.stats = nouvellesStats();
        lancerJeu(id, false);
      } } };
  global.EMOVIE_MINIJEUX20 = api;
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
})(typeof window !== 'undefined' ? window : globalThis);
