'use strict';
/* eMovie — mini-jeux multijoueurs (v88 animations premium).
   Connaissance générale : 20 jeux (Duel des Savoirs → Finale des Génies,
   Bombe à Catégories comprise, aussi visible en Soirée). Football (7)
   dans Le stade, Pop Culture (8). Total catalogue : 35 formats.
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
    { id:'emoji-cine', nom:'Émoji Ciné', icone:'🎬', univers:'culture', min:2, max:4, duree:'4 min', regle:'Des émojis, un film culte. Buzze et écris le titre.' },
    { id:'pixel-mystere', nom:'Pixel Mystère', icone:'🖼️', univers:'culture', min:2, max:4, duree:'3 min', regle:'L’image se dépixelise : réponds tôt pour marquer plus.' },
    { id:'blind-test-retro', nom:'Blind Test Rétro', icone:'🎧', univers:'culture', min:2, max:4, duree:'4 min', regle:'Écoute le motif original et identifie le style musical.' },
    { id:'mot-interdit', nom:'Mot Interdit', icone:'🚫', univers:'culture', min:2, max:4, duree:'5 min', regle:'Fais deviner sans dire les 5 mots interdits. Bouton Faute pour l’arbitre.' },
    { id:'intrus', nom:'L’Intrus', icone:'🧩', univers:'culture', min:2, max:4, duree:'5 min', regle:'16 éléments, 4 familles cachées. 4 erreurs et la manche s’arrête.' },
    { id:'undercover-pop', nom:'Undercover Pop', icone:'🎭', univers:'culture', min:2, max:8, duree:'5 min', regle:'Même mot pour tous, sauf l’imposteur. Indices, puis vote.' },
    { id:'cible-anime', nom:'5 Indices, 1 Cible — Animé', icone:'🎯', univers:'culture', min:2, max:8, duree:'4 min', regle:'5 indices, 1 héros d’animé. Trouve dès le 1er indice : 100 pts, puis 80, 60, 40, 20.' },
    { id:'cible-film', nom:'5 Indices, 1 Cible — Film', icone:'🎯', univers:'culture', min:2, max:8, duree:'4 min', regle:'5 indices, 1 film ou personnage culte. Trouve dès le 1er indice : 100 pts, puis 80, 60, 40, 20.' }
  ];
  var PAR_ID = {}; JEUX.forEach(function (j) { PAR_ID[j.id] = j; });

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
    ['Chute de l’Empire romain d’Occident',476]
  ];
  var LIEUX = [ /* nom, x% (lon), y% (lat inversée), repère */
    ['Paris',49,32],['Le Caire',57,40],['Tokyo',84,38],['New York',26,36],['Rio de Janeiro',34,68],
    ['Sydney',88,78],['Port-au-Prince',24,46],['Londres',48,29],['Moscou',60,26],['Delhi',68,43],
    ['Le Cap',53,80],['Reykjavik',42,22],['Mexico',19,45],['Pékin',78,37],['Nairobi',58,58],['Toronto',25,32]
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
    ['Papillon','Insecte'],['Abeille','Insecte'],['Fourmi','Insecte'],
    ['Pieuvre','Mollusque'],['Escargot','Mollusque'],['Moule','Mollusque']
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
  var GRAND_TRI = [ /* [élément, catégorie] */
    ['Chien','Vivant'],['Pierre','Non vivant'],['Arbre','Vivant'],['Voiture','Non vivant'],
    ['Poisson','Vivant'],['Sable','Non vivant'],['Oiseau','Vivant'],['Plastique','Non vivant'],
    ['Rivière','Naturel'],['Pont','Artificiel'],['Montagne','Naturel'],['Immeuble','Artificiel'],
    ['Forêt','Naturel'],['Autoroute','Artificiel'],['Océan','Naturel'],['Barrage','Artificiel'],
    ['France','Europe'],['Japon','Hors Europe'],['Italie','Europe'],['Brésil','Hors Europe'],
    ['Espagne','Europe'],['Canada','Hors Europe'],['Allemagne','Europe'],['Égypte','Hors Europe']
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
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
    return { '&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;' }[c]; }); }
  function el() { return document.getElementById('mj20'); }
  function montrer(html) {
    if (window.fermerAutresEcrans) window.fermerAutresEcrans('mj20');
    document.querySelectorAll('#mj20').forEach(function (x, i) { if (i) x.remove(); });
    var d = el();
    if (!d) {
      d = document.createElement('section'); d.id = 'mj20';
      d.setAttribute('aria-label', 'Mini-jeux');
      document.body.appendChild(d);
      var st = document.createElement('style');
      st.textContent = '#mj20{position:fixed;inset:0;z-index:120;overflow:auto;background:linear-gradient(180deg,#160B2E,#241047);color:#FFF7ED;padding:18px 14px 90px;font-family:inherit}' +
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
        '#mj20 .mj-buzz button:nth-child(1){background:linear-gradient(135deg,#2563EB,#7C3AED)}#mj20 .mj-buzz button:nth-child(2){background:linear-gradient(135deg,#DC2626,#F59E0B)}' +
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
        'body.anim-reduites #mj20 *,body.anim-reduites #mj20 *::before,body.anim-reduites #mj20 *::after{transition:none!important;animation:none!important}';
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
            '#mj-envoyer,#mj-question,#mj-val,[data-m],[data-mj-filtre],#mj-online')) return;
        if (b.dataset.mjClique) { e.preventDefault(); e.stopPropagation(); return; }
        b.dataset.mjClique = '1';
      }, true);
    }
    d.innerHTML = '<div class="mj-wrap">' + html + '</div>';
    d.scrollTop = 0;
    d._mjPretA = Date.now() + 220;
    return d;
  }
  function fermer() { document.querySelectorAll('#mj20').forEach(function (d) { d.remove(); }); S = null; }
  function nomsLocaux() {
    try { var n = JSON.parse(global.localStorage.getItem('qiduel-joueurs-locaux') || '[]');
      if (Array.isArray(n) && n.length) return n; } catch (e) {}
    return ['Joueur 1', 'Joueur 2'];
  }
  function scoresHtml() {
    return '<div class="mj-scores">' + S.joueurs.map(function (j, i) {
      return '<span class="' + (S.tour === i ? 'actif' : '') + '">' + esc(j) + ' · ' + S.scores[i] + '</span>';
    }).join('') + '</div>';
  }
  function ouvrir(filtre) {
    filtre = filtre || 'tous';
    var titres = { tous:'🎮 Mini-jeux multijoueurs', connaissance:'🧠 Connaissance générale',
      football:'⚽ Le stade — mini-jeux', culture:'🍿 Pop Culture — mini-jeux', soiree:'🎉 La soirée — mini-jeux' };
    var filtres = [['tous','Tous'],['connaissance','🧠 Connaissance générale'],['football','⚽ Le stade'],['culture','🍿 Pop Culture'],['soiree','🎉 La soirée']];
    var liste = JEUX.filter(function (j) {
      return filtre === 'tous' || j.univers === filtre ||
        (filtre === 'soiree' && j.id === 'bombe-categories'); });
    var d = montrer('<h2>' + titres[filtre] + '</h2>' +
      '<div class="mj-meta"><span>🎮 ' + liste.length + ' jeux</span><span>👥 2+ joueurs</span><span>📱 Un téléphone</span></div>' +
      '<div class="mj-filtres">' + filtres.map(function (f) {
        return '<button class="mj-btn ' + (f[0] === filtre ? '' : 'alt') + '" data-mj-filtre="' + f[0] + '">' + f[1] + '</button>';
      }).join('') + '</div>' +
      '<button class="mj-btn" id="mj-soiree5">' + (filtre === 'connaissance'
        ? '🧠 Soirée Connaissance générale · 5 jeux au sort'
        : '🎉 Soirée jeux · 5 jeux au sort') + '</button>' +
      '<div class="mj-cartes">' + liste.map(function (j) {
        return '<button class="mj-carte" data-mj-jeu="' + j.id + '"><span class="mj-ic">' + j.icone + '</span><b>' +
          esc(j.nom) + '</b><small>' + esc(j.regle) + '</small><small class="mj-carte-meta">👥 ' + j.min + '–' + j.max +
          ' · ⏱ ' + j.duree + '</small></button>';
      }).join('') + '</div>' +
      '<button class="mj-btn alt" id="mj-fermer">Fermer</button>');
    d.querySelector('#mj-fermer').onclick = fermer;
    d.querySelector('#mj-soiree5').onclick = function () { lobby(null, true, filtre); };
    d.querySelectorAll('[data-mj-filtre]').forEach(function (b) {
      b.onclick = function () { ouvrir(b.dataset.mjFiltre); }; });
    d.querySelectorAll('[data-mj-jeu]').forEach(function (b) {
      b.onclick = function () { lobby(b.dataset.mjJeu, false); }; });
  }
  function lobby(jeuId, soiree5, filtreSoiree) {
    var jeu = jeuId ? PAR_ID[jeuId] : null;
    var noms = nomsLocaux();
    var max = jeu ? jeu.max : 4, min = jeu ? jeu.min : 2;
    while (noms.length < min) noms.push('Joueur ' + (noms.length + 1));
    var d = montrer('<h2>' + (soiree5 ? '🎉 Soirée jeux' : jeu.icone + ' ' + esc(jeu.nom)) + '</h2>' +
      '<p class="mj-note">' + (soiree5 ? '5 mini-jeux tirés au sort, classement cumulé.' : esc(jeu.regle)) + '</p>' +
      '<div class="mj-meta"><span>📱 Un téléphone</span><span>👥 ' + min + '–' + max + ' joueurs</span></div>' +
      '<div id="mj-joueurs">' + noms.slice(0, Math.max(min, Math.min(max, noms.length))).map(function (n, i) {
        return '<label>Joueur ' + (i + 1) + '<input class="mj-nom" maxlength="20" value="' + esc(n) + '"></label>';
      }).join('') + '</div>' +
      '<button class="mj-btn alt" id="mj-ajouter">＋ Ajouter un joueur</button>' +
      '<label>Manches<select id="mj-manches"><option value="3">3 — éclair</option>' +
      '<option value="5" selected>5 — classique</option><option value="10">10 — longue</option></select></label>' +
      '<br><button class="mj-btn" id="mj-lancer">▶ Lancer</button>' +
      '<button class="mj-btn alt" id="mj-retour">Retour</button>');
    d.querySelector('#mj-retour').onclick = function () { ouvrir(jeu ? jeu.univers : 'tous'); };
    d.querySelector('#mj-ajouter').onclick = function () {
      var z = d.querySelector('#mj-joueurs');
      if (z.children.length >= max) return;
      var l = document.createElement('label');
      l.innerHTML = 'Joueur ' + (z.children.length + 1) +
        '<input class="mj-nom" maxlength="20" value="Joueur ' + (z.children.length + 1) + '">';
      z.appendChild(l);
    };
    d.querySelector('#mj-lancer').onclick = function () {
      var joueurs = Array.prototype.map.call(d.querySelectorAll('.mj-nom'),
        function (i) { return i.value.trim(); }).filter(Boolean);
      if (joueurs.length < min) joueurs = joueurs.concat(noms.slice(joueurs.length, min));
      try { global.localStorage.setItem('qiduel-joueurs-locaux', JSON.stringify(joueurs)); } catch (e) {}
      var manches = Number(d.querySelector('#mj-manches').value);
      if (soiree5) {
        var pool = JEUX.filter(function (j) {
          return j.min <= joueurs.length && j.max >= joueurs.length &&
            (filtreSoiree !== 'connaissance' || j.univers === 'connaissance'); });
        S = { joueurs: joueurs, scores: joueurs.map(function () { return 0; }), tour: 0,
          soiree: melanger(pool).slice(0, 5), soireeIdx: 0, manches: 3 };
        lancerJeu(S.soiree[0].id, true);
      } else {
        S = { joueurs: joueurs, scores: joueurs.map(function () { return 0; }), tour: 0,
          soiree: null, manches: manches };
        lancerJeu(jeuId, false);
      }
    };
  }
  function finPartie(titre) {
    var cl = classement(S.scores);
    var egalite = cl.length > 1 && cl[0].score === cl[1].score;
    var d = montrer('<div class="mj-podium-titre"><span class="mj-trophee">' +
      (egalite ? '🤝' : '🏆') + '</span><h2>' +
      (egalite ? 'Égalité officielle !' : esc(S.joueurs[cl[0].joueur]) + ' gagne !') + '</h2></div>' +
      (egalite ? '' : '<div class="mj-etincelles" aria-hidden="true"><span>✨</span><span>⭐</span><span>🎉</span><span>⭐</span><span>✨</span></div>') +
      '<p class="mj-note">' + esc(titre || '') + '</p>' +
      '<div class="mj-choix mj-podium">' + cl.map(function (c, i) {
        var medaille = i === 0 ? '🥇' : i === 1 ? '🥈' : i === 2 ? '🥉' : (i + 1) + '.';
        return '<button disabled' + (i === 0 && !egalite ? ' class="premier"' : '') + '>' +
          medaille + ' ' + esc(S.joueurs[c.joueur]) + ' — ' + c.score + ' pts</button>';
      }).join('') + '</div>' +
      (S.soiree && S.soireeIdx < S.soiree.length - 1
        ? '<button class="mj-btn" id="mj-suivant">Jeu suivant : ' + esc(S.soiree[S.soireeIdx + 1].nom) + ' →</button>'
        : '<button class="mj-btn" id="mj-revanche">🔁 Revanche</button>') +
      '<button class="mj-btn alt" id="mj-menu">Menu mini-jeux</button>');
    var suiv = d.querySelector('#mj-suivant');
    if (suiv) suiv.onclick = function () {
      S.soireeIdx++; S.tour = 0; lancerJeu(S.soiree[S.soireeIdx].id, true); };
    var rev = d.querySelector('#mj-revanche');
    if (rev) rev.onclick = function () {
      S.scores = S.joueurs.map(function () { return 0; }); S.tour = 0;
      if (S.soiree) { S.soireeIdx = 0; lancerJeu(S.soiree[0].id, true); }
      else lancerJeu(S.jeuId, false);
    };
    d.querySelector('#mj-menu').onclick = function () { ouvrir('tous'); };
  }
  function passeAppareil(joueur, suite, texte) {
    var d = montrer('<div class="mj-secret"><div class="mj-gros">📱</div>' +
      '<h2>Passe l’appareil à ' + esc(S.joueurs[joueur]) + '</h2>' +
      '<p class="mj-note">' + esc(texte || 'Les autres ne regardent pas !') + '</p>' +
      '<button class="mj-btn" id="mj-pret">C’est moi, je suis prêt</button></div>');
    d.querySelector('#mj-pret').onclick = suite;
  }
  function lancerJeu(id, garderScores) {
    S.jeuId = id;
    if (!garderScores) S.scores = S.joueurs.map(function () { return 0; });
    var moteurs = {
      'duel-savoirs': function () { quizBuzzer(QUIZ_CG, '🧠 Le Duel des Savoirs'); },
      'frise-temps': frise, 'geopointeur': geo, 'conquete-monde': conquete,
      'juste-chiffre': justeChiffre, 'arbre-vivant': arbre, 'vrai-faux-bluff': bluff,
      'penalty-quiz': penalty, 'cible-actuels': function () { cinqIndices('actuels'); },
      'cible-legendes': function () { cinqIndices('legendes'); }, 'chaine-transferts': chaine,
      'onze-legende': onze, 'plus-moins-foot': plusMoins, 'coach-tactique': coach,
      'emoji-cine': emojiCine, 'pixel-mystere': pixel, 'blind-test-retro': blind,
      'mot-interdit': function () { motInterdit(MOTS_INTERDITS, '🚫 Mot Interdit'); },
      'intrus': function () { intrus(INTRUS, '🧩 L’Intrus'); },
      'undercover-pop': undercover,
      'bombe-categories': function () { bombe(BOMBES_CG.concat(BOMBES), '💣 La Bombe à Catégories'); },
      'capitale-express': function () { quizBuzzer(questionsCapitales(), '🏙️ Capitale Express'); },
      'cible-personnages': function () { cinqIndices('personnages'); },
      'avant-apres': avantApres,
      'cible-mots': function () { cinqIndices('mots'); },
      'intrus-savant': function () { intrus(INTRUS_SAVANT, '🧩 Intrus Savant'); },
      'duel-chiffres': duelChiffres,
      'cible-lieux': function () { cinqIndices('lieux'); },
      'cible-anime': function () { cinqIndices('anime'); },
      'cible-film': function () { cinqIndices('film'); },
      'laboratoire-express': function () { quizBuzzer(QUIZ_LABO, '🧪 Laboratoire Express'); },
      'histoire-emojis': function () { emojiJeu(EMOJI_HISTOIRE, '🏛️ Histoire en Émojis', 'Ta réponse…'); },
      'grand-tri': grandTri,
      'mot-interdit-savant': function () { motInterdit(MOTS_INTERDITS_SAVANT, '🚫 Mot Interdit Savant'); },
      'finale-genies': finaleGenies
    };
    moteurs[id]();
  }

  /* ---------- Moteurs ---------- */
  function quizBuzzer(banque, titre) {
    var questions = melanger(banque).slice(0, Math.min(10, S.manches * 2));
    var qi = 0;
    function manche() {
      if (qi >= questions.length) return finPartie(titre);
      var q = questions[qi], debut = Date.now(), bloque = {};
      var d = montrer('<h2>' + titre + '</h2>' + scoresHtml() +
        '<p class="mj-note">Question ' + (qi + 1) + '/' + questions.length + ' · buzzez !</p>' +
        '<p class="mj-question">' + esc(q[0]) + '</p>' +
        '<div class="mj-buzz">' + S.joueurs.slice(0, 2).map(function (j, i) {
          return '<button data-buzz="' + i + '">🔔 ' + esc(j) + '</button>'; }).join('') + '</div>' +
        (S.joueurs.length > 2 ? '<div class="mj-choix">' + S.joueurs.slice(2).map(function (j, i) {
          return '<button data-buzz="' + (i + 2) + '">🔔 ' + esc(j) + '</button>'; }).join('') + '</div>' : '') +
        '<div id="mj-zone"></div>');
      d.querySelectorAll('[data-buzz]').forEach(function (b) {
        b.onclick = function () { repondre(Number(b.dataset.buzz)); }; });
      function repondre(joueur) {
        if (bloque[joueur]) return;
        var zone = d.querySelector('#mj-zone');
        zone.innerHTML = '<p class="mj-question">À ' + esc(S.joueurs[joueur]) + ' de répondre :</p>' +
          '<div class="mj-choix">' + q[1].map(function (c, i) {
            return '<button data-choix="' + i + '">' + esc(c) + '</button>'; }).join('') + '</div>';
        zone.querySelectorAll('[data-choix]').forEach(function (b) {
          b.onclick = function () {
            var i = Number(b.dataset.choix);
            zone.querySelectorAll('[data-choix]').forEach(function (x) { x.disabled = true; });
            if (i === q[2]) {
              var bonus = Math.max(0, 50 - Math.floor((Date.now() - debut) / 200));
              S.scores[joueur] += 100 + bonus;
              b.classList.add('bon');
              zone.innerHTML += '<p class="mj-feedback bon">✅ Bonne réponse ! +' + (100 + bonus) + ' pts. ' + esc(q[3] || '') + '</p>' +
                '<button class="mj-btn" id="mj-suite">Suivant →</button>';
            } else {
              bloque[joueur] = true; b.classList.add('mauvais');
              var restants = S.joueurs.map(function (_, x) { return x; })
                .filter(function (x) { return !bloque[x]; });
              if (!restants.length) {
                zone.innerHTML += '<p class="mj-feedback mauvais">❌ Personne n’a trouvé. Réponse : <b>' + esc(q[1][q[2]]) + '</b>. ' + esc(q[3] || '') + '</p>' +
                  '<button class="mj-btn" id="mj-suite">Suivant →</button>';
              } else {
                zone.innerHTML += '<p class="mj-feedback mauvais">❌ Bloqué ! Un autre peut voler la question en buzzant.</p>';
                d.querySelectorAll('[data-buzz]').forEach(function (bb) {
                  bb.disabled = !!bloque[Number(bb.dataset.buzz)]; });
                return;
              }
            }
            d.querySelector('#mj-suite').onclick = function () { qi++; manche(); };
          };
        });
      }
    }
    manche();
  }
  function frise() {
    var cartes = melanger(EVENEMENTS);
    var friseArr = [cartes.pop()];
    var mains = S.joueurs.map(function () { return [cartes.pop(), cartes.pop(), cartes.pop()]; });
    S.tour = 0;
    function tour() {
      if (!mains[S.tour].length) { S.scores[S.tour] += 300; return finPartie('🗓️ La Frise du Temps — main vide !'); }
      if (!cartes.length && mains.every(function (m) { return m.length; })) {
        var min = Math.min.apply(null, mains.map(function (m) { return m.length; }));
        mains.forEach(function (m, i) { if (m.length === min) S.scores[i] += 300; });
        return finPartie('🗓️ La Frise du Temps — pioche vide, plus petite main gagne.');
      }
      var main = mains[S.tour];
      var d = montrer('<h2>🗓️ La Frise du Temps</h2>' + scoresHtml() +
        '<p class="mj-note">À ' + esc(S.joueurs[S.tour]) + ' · cartes en main : ' +
        mains.map(function (m, i) { return esc(S.joueurs[i]) + ' ' + m.length; }).join(' · ') + '</p>' +
        '<div class="mj-choix">' + friseArr.map(function (e, i) {
          return '<button data-pos="' + i + '">⬅ Placer avant « ' + esc(e[0]) + ' » (' + e[1] + ')</button>';
        }).join('') + '<button data-pos="' + friseArr.length + '">Placer après tout ➡</button></div>' +
        '<p class="mj-question">Ta carte : ' + esc(main[0][0]) + '</p><div id="mj-msg"></div>');
      d.querySelectorAll('[data-pos]').forEach(function (b) {
        b.onclick = function () {
          var pos = Number(b.dataset.pos), carte = main[0];
          var avantOk = pos === 0 || friseArr[pos - 1][1] <= carte[1];
          var apresOk = pos === friseArr.length || carte[1] <= friseArr[pos][1];
          if (avantOk && apresOk) {
            friseArr.splice(pos, 0, carte); main.shift(); S.scores[S.tour] += 100;
            d.querySelector('#mj-msg').innerHTML = '<p>✅ Bien placé (' + carte[1] + ') ! +100</p>';
          } else {
            if (cartes.length) main.push(cartes.pop());
            main.push(main.shift());
            d.querySelector('#mj-msg').innerHTML = '<p>❌ Raté, c’était ' + carte[1] + '. Tu pioches.</p>';
          }
          d.querySelector('#mj-msg').innerHTML += '<button class="mj-btn" id="mj-suite">Au suivant →</button>';
          d.querySelector('#mj-suite').onclick = function () {
            S.tour = (S.tour + 1) % S.joueurs.length; tour(); };
        };
      });
    }
    tour();
  }
  function geo() {
    var lieux = melanger(LIEUX).slice(0, S.manches);
    var li = 0;
    function manche() {
      if (li >= lieux.length) return finPartie('📍 GéoPointeur');
      var lieu = lieux[li], pins = [], joueur = 0;
      function placer() {
        if (joueur >= S.joueurs.length) return reveler();
        passeAppareil(joueur, function () {
          var d = montrer('<h2>📍 GéoPointeur</h2>' + scoresHtml() +
            '<p class="mj-question">Où se trouve : ' + esc(lieu[0]) + ' ?' +
            (li === lieux.length - 1 ? ' (dernière manche : points doublés !)' : '') + '</p>' +
            '<div class="mj-carte-map" id="mj-map" role="button" aria-label="Carte muette du monde"></div>' +
            '<p class="mj-note">Touche la carte pour poser ton épingle, ' + esc(S.joueurs[joueur]) + '.</p>');
          d.querySelector('#mj-map').onclick = function (e) {
            var r = e.currentTarget.getBoundingClientRect();
            pins[joueur] = [(e.clientX - r.left) / r.width * 100, (e.clientY - r.top) / r.height * 100];
            joueur++; placer();
          };
        }, 'Épingle secrète, les autres ne regardent pas.');
      }
      function reveler() {
        var mult = li === lieux.length - 1 ? 2 : 1;
        var lignes = pins.map(function (p, i) {
          var dist = Math.hypot(p[0] - lieu[1], p[1] - lieu[2]);
          var pts = pointsGeo(dist) * mult; S.scores[i] += pts;
          return '<button disabled>' + esc(S.joueurs[i]) + ' : +' + pts + ' pts</button>';
        }).join('');
        var d = montrer('<h2>📍 ' + esc(lieu[0]) + '</h2>' +
          '<div class="mj-carte-map">' + pins.map(function (p) {
            return '<span class="mj-pin" style="left:' + p[0] + '%;top:' + p[1] + '%">📍</span>'; }).join('') +
          '<span class="mj-pin" style="left:' + lieu[1] + '%;top:' + lieu[2] + '%">⭐</span></div>' +
          '<div class="mj-choix">' + lignes + '</div>' + scoresHtml() +
          '<button class="mj-btn" id="mj-suite">Suivant →</button>');
        d.querySelector('#mj-suite').onclick = function () { li++; manche(); };
      }
      placer();
    }
    manche();
  }
  function conquete() {
    var noms = ['Nord','Est','Sud','Ouest','Centre','Îles','Montagnes','Désert','Forêt','Plaine','Côte','Capitale'];
    var proprio = noms.map(function () { return -1; });
    var questions = melanger(QUIZ_CG), qi = 0, tours = 0, maxTours = 12;
    S.tour = 0;
    function plateau() {
      return '<div class="mj-territoires">' + noms.map(function (n, i) {
        return '<div style="' + (proprio[i] >= 0 ? 'background:hsl(' + (proprio[i] * 90) + ',70%,35%)' : '') + '">' +
          n + (proprio[i] >= 0 ? '<br>' + esc(S.joueurs[proprio[i]]) : '') + '</div>';
      }).join('') + '</div>';
    }
    function tour() {
      if (tours >= maxTours || proprio.every(function (p) { return p >= 0; })) {
        proprio.forEach(function (p) { if (p >= 0) S.scores[p] += 100; });
        return finPartie('🗺️ Conquête du Monde — 100 pts par territoire.');
      }
      var q = questions[qi++ % questions.length];
      var d = montrer('<h2>🗺️ Conquête du Monde</h2>' + scoresHtml() + plateau() +
        '<p class="mj-note">Tour ' + (tours + 1) + '/' + maxTours + ' · à ' + esc(S.joueurs[S.tour]) + '</p>' +
        '<p class="mj-question">' + esc(q[0]) + '</p><div class="mj-choix">' +
        q[1].map(function (c, i) { return '<button data-c="' + i + '">' + esc(c) + '</button>'; }).join('') +
        '</div><div id="mj-msg"></div>');
      d.querySelectorAll('[data-c]').forEach(function (b) {
        b.onclick = function () {
          var msg = d.querySelector('#mj-msg');
          if (Number(b.dataset.c) !== q[2]) {
            msg.innerHTML = '<p>❌ Raté. Réponse : ' + esc(q[1][q[2]]) + '</p>' +
              '<button class="mj-btn" id="mj-suite">Au suivant →</button>';
          } else {
            var libres = proprio.map(function (p, i) { return p < 0 ? i : -1; }).filter(function (i) { return i >= 0; });
            var ennemis = proprio.map(function (p, i) { return p >= 0 && p !== S.tour ? i : -1; }).filter(function (i) { return i >= 0; });
            msg.innerHTML = '<p>✅ Choisis un territoire :</p><div class="mj-choix">' +
              libres.map(function (i) { return '<button data-t="' + i + '">Prendre ' + noms[i] + '</button>'; }).join('') +
              ennemis.map(function (i) { return '<button data-atk="' + i + '">⚔️ Attaquer ' + noms[i] + ' (' + esc(S.joueurs[proprio[i]]) + ')</button>'; }).join('') + '</div>';
            msg.querySelectorAll('[data-t]').forEach(function (bb) {
              bb.onclick = function () { proprio[Number(bb.dataset.t)] = S.tour; avancer(); }; });
            msg.querySelectorAll('[data-atk]').forEach(function (bb) {
              bb.onclick = function () { duelEstimation(Number(bb.dataset.atk)); }; });
            return;
          }
          d.querySelector('#mj-suite').onclick = avancer;
        };
      });
      function avancer() { tours++; S.tour = (S.tour + 1) % S.joueurs.length; tour(); }
      function duelEstimation(cible) {
        var est = ESTIMATIONS[Math.floor(Math.random() * ESTIMATIONS.length)];
        var defenseur = proprio[cible], attaquant = S.tour, reponses = {};
        function demander(joueur, suite) {
          passeAppareil(joueur, function () {
            var d2 = montrer('<h2>⚔️ Duel pour ' + noms[cible] + '</h2>' +
              '<p class="mj-question">' + esc(est[0]) + '</p>' +
              '<input id="mj-num" type="number" inputmode="decimal" placeholder="Ton estimation">' +
              '<button class="mj-btn" id="mj-val">Valider en secret</button>');
            d2.querySelector('#mj-val').onclick = function () {
              reponses[joueur] = Number(d2.querySelector('#mj-num').value); suite(); };
          });
        }
        demander(attaquant, function () { demander(defenseur, function () {
          var da = Math.abs(reponses[attaquant] - est[1]), dd = Math.abs(reponses[defenseur] - est[1]);
          var gagne = da < dd;
          if (gagne) proprio[cible] = attaquant;
          var d3 = montrer('<h2>⚔️ ' + noms[cible] + '</h2>' + plateau() +
            '<p class="mj-question">Réponse : ' + est[1] + '</p>' +
            '<p>' + esc(S.joueurs[attaquant]) + ' : ' + reponses[attaquant] + ' · ' +
            esc(S.joueurs[defenseur]) + ' : ' + reponses[defenseur] + '</p>' +
            '<p>' + (gagne ? '🏴 Territoire conquis !' : '🛡️ Défense réussie.') + '</p>' +
            '<button class="mj-btn" id="mj-suite">Continuer →</button>');
          d3.querySelector('#mj-suite').onclick = avancer;
        }); });
      }
    }
    tour();
  }
  function justeChiffre() {
    var qs = melanger(ESTIMATIONS).slice(0, S.manches), qi = 0;
    function manche() {
      if (qi >= qs.length) return finPartie('🔢 Le Juste Chiffre');
      var q = qs[qi], estimations = [], joueur = 0;
      function demander() {
        if (joueur >= S.joueurs.length) return miser();
        passeAppareil(joueur, function () {
          var d = montrer('<h2>🔢 Le Juste Chiffre</h2>' + scoresHtml() +
            '<p class="mj-question">' + esc(q[0]) + '</p>' +
            '<input id="mj-num" type="number" inputmode="decimal" placeholder="Ton estimation secrète">' +
            '<button class="mj-btn" id="mj-val">Valider</button>');
          d.querySelector('#mj-val').onclick = function () {
            estimations[joueur] = Number(d.querySelector('#mj-num').value); joueur++; demander(); };
        });
      }
      function miser() {
        var mises = S.joueurs.map(function () { return []; }), j = 0;
        function tourMise() {
          if (j >= S.joueurs.length) return reveler(mises);
          passeAppareil(j, function () {
            var jetons = 2, choix = [];
            var d = montrer('<h2>🎰 Mise tes jetons</h2>' +
              '<p class="mj-question">' + esc(q[0]) + '</p>' +
              '<p class="mj-note">' + esc(S.joueurs[j]) + ' : 2 jetons sur l’estimation la plus proche (la tienne ou une autre).</p>' +
              '<div class="mj-choix">' + estimations.map(function (e, i) {
                return '<button data-m="' + i + '">' + esc(S.joueurs[i]) + ' : ' + e + '</button>'; }).join('') + '</div>' +
              '<p id="mj-msg"></p>');
            d.querySelectorAll('[data-m]').forEach(function (b) {
              b.onclick = function () {
                choix.push(Number(b.dataset.m)); jetons--;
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
        var meilleur = ecarts.indexOf(Math.min.apply(null, ecarts));
        mises.forEach(function (m, i) {
          m.forEach(function (cible) { if (cible === meilleur) S.scores[i] += 100; }); });
        S.scores[meilleur] += 50;
        var d = montrer('<h2>🔢 Réponse : ' + q[1] + '</h2>' +
          '<div class="mj-choix">' + estimations.map(function (e, i) {
            return '<button disabled>' + (i === meilleur ? '⭐ ' : '') + esc(S.joueurs[i]) + ' : ' + e + '</button>';
          }).join('') + '</div>' + scoresHtml() +
          '<button class="mj-btn" id="mj-suite">Suivant →</button>');
        d.querySelector('#mj-suite').onclick = function () { qi++; manche(); };
      }
      demander();
    }
    manche();
  }
  function arbre() {
    var animaux = melanger(ANIMAUX).slice(0, S.manches * 4);
    var familles = ['Mammifère','Reptile','Amphibien','Oiseau','Poisson','Insecte','Mollusque'];
    S.tour = 0;
    function tour() {
      if (!animaux.length) return finPartie('🦉 Arbre du Vivant');
      var a = animaux[0], debut = Date.now();
      var d = montrer('<h2>🦉 Arbre du Vivant</h2>' + scoresHtml() +
        '<p class="mj-note">À ' + esc(S.joueurs[S.tour]) + ' · reste ' + animaux.length + '</p>' +
        '<div class="mj-gros">' + esc(a[0]) + '</div><div class="mj-choix">' +
        familles.map(function (f) { return '<button data-f="' + f + '">' + f + '</button>'; }).join('') +
        '</div><div id="mj-msg"></div>');
      d.querySelectorAll('[data-f]').forEach(function (b) {
        b.onclick = function () {
          var bon = b.dataset.f === a[1];
          var pts = bon ? Math.max(20, 100 - Math.floor((Date.now() - debut) / 100)) : 0;
          S.scores[S.tour] += pts; animaux.shift();
          d.querySelector('#mj-msg').innerHTML = '<p>' + (bon ? '✅ +' + pts : '❌ C’était : ' + a[1]) + '</p>' +
            '<button class="mj-btn" id="mj-suite">Au suivant →</button>';
          d.querySelector('#mj-suite').onclick = function () {
            S.tour = (S.tour + 1) % S.joueurs.length; tour(); };
        };
      });
    }
    tour();
  }
  function bluff() {
    var faits = melanger(FAITS).slice(0, Math.min(8, S.manches + 3)), fi = 0;
    function manche() {
      if (fi >= faits.length) return finPartie('🤥 Vrai, Faux ou Bluff');
      var narrateur = fi % S.joueurs.length;
      var devineur = (narrateur + 1) % S.joueurs.length;
      passeAppareil(narrateur, function () {
        var fait = faits[fi];
        var d = montrer('<h2>🤥 À toi d’annoncer</h2>' +
          '<p class="mj-note">Lis une version à voix haute, sans montrer l’écran.</p>' +
          '<div class="mj-choix"><button data-v="0">✅ Version vraie : ' + esc(fait[0]) + '</button>' +
          '<button data-v="1">🤥 Version bluff : ' + esc(fait[1]) + '</button></div>');
        d.querySelectorAll('[data-v]').forEach(function (b) {
          b.onclick = function () {
            var estBluff = b.dataset.v === '1';
            passeAppareil(devineur, function () {
              var d2 = montrer('<h2>🤥 Vrai ou Bluff ?</h2>' + scoresHtml() +
                '<p class="mj-question">' + esc(S.joueurs[narrateur]) + ' vient d’annoncer un fait. Tu y crois ?</p>' +
                '<div class="mj-buzz"><button id="mj-vrai">✅ Vrai</button><button id="mj-bluff">🤥 Bluff</button></div>');
              function juger(ditBluff) {
                var devine = ditBluff === estBluff;
                if (devine) S.scores[devineur] += estBluff ? 150 : 100;
                else S.scores[narrateur] += estBluff ? 200 : 50;
                var d3 = montrer('<h2>' + (devine ? '🎯 Bien vu !' : '😏 Piégé !') + '</h2>' +
                  '<p class="mj-question">Le vrai fait : ' + esc(fait[0]) + '</p>' + scoresHtml() +
                  '<button class="mj-btn" id="mj-suite">Manche suivante →</button>');
                d3.querySelector('#mj-suite').onclick = function () { fi++; manche(); };
              }
              d2.querySelector('#mj-vrai').onclick = function () { juger(false); };
              d2.querySelector('#mj-bluff').onclick = function () { juger(true); };
            }, 'À toi de juger, sans avoir vu l’écran précédent.');
          };
        });
      });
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
      var debut = Date.now();
      d.querySelector('#mj-val').onclick = function () {
        var rep = d.querySelector('#mj-rep').value.trim();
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
      };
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
      d.querySelectorAll('[data-n]').forEach(function (b) {
        b.onclick = function () { equipes[joueur].push(b.dataset.n); tourDraft++; draft(); }; });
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
  function emojiJeu(banque, titre, placeholder) {
    var cartes = melanger(banque).slice(0, S.manches * 2), ci = 0;
    function manche() {
      if (ci >= cartes.length) return finPartie(titre);
      var carte = cartes[ci], bloque = {};
      var d = montrer('<h2>' + titre + '</h2>' + scoresHtml() +
        '<div class="mj-gros">' + carte[0] + '</div>' +
        '<div class="mj-buzz">' + S.joueurs.slice(0, 2).map(function (j, i) {
          return '<button data-buzz="' + i + '">🔔 ' + esc(j) + '</button>'; }).join('') + '</div>' +
        (S.joueurs.length > 2 ? '<div class="mj-choix">' + S.joueurs.slice(2).map(function (j, i) {
          return '<button data-buzz="' + (i + 2) + '">🔔 ' + esc(j) + '</button>'; }).join('') + '</div>' : '') +
        '<div id="mj-zone"></div>');
      d.querySelectorAll('[data-buzz]').forEach(function (b) {
        b.onclick = function () { repondre(Number(b.dataset.buzz)); }; });
      function repondre(joueur) {
        if (bloque[joueur]) return;
        var zone = d.querySelector('#mj-zone');
        zone.innerHTML = '<p class="mj-question">À ' + esc(S.joueurs[joueur]) + ' :</p>' +
          '<input id="mj-rep" placeholder="' + placeholder + '"><button class="mj-btn" id="mj-val">Valider</button>';
        zone.querySelector('#mj-val').onclick = function () {
          if (reponseOk(zone.querySelector('#mj-rep').value, carte[1])) {
            S.scores[joueur] += 100;
            zone.innerHTML = '<p>✅ ' + esc(carte[1]) + ' ! +100</p><button class="mj-btn" id="mj-suite">Suivant →</button>';
            zone.querySelector('#mj-suite').onclick = function () { ci++; manche(); };
          } else {
            bloque[joueur] = true;
            var restants = S.joueurs.filter(function (_, i) { return !bloque[i]; }).length;
            zone.innerHTML = '<p>❌ Non.' + (restants ? ' Un autre peut buzzer.' :
              ' C’était : <b>' + esc(carte[1]) + '</b>') + '</p>' +
              (restants ? '' : '<button class="mj-btn" id="mj-suite">Suivant →</button>');
            if (!restants) zone.querySelector('#mj-suite').onclick = function () { ci++; manche(); };
            d.querySelectorAll('[data-buzz]').forEach(function (bb) {
              bb.disabled = !!bloque[Number(bb.dataset.buzz)]; });
          }
        };
      }
    }
    manche();
  }
  function pixel() {
    var cartes = melanger(PIXEL).slice(0, S.manches * 2), ci = 0;
    function manche() {
      if (ci >= cartes.length) return finPartie('🖼️ Pixel Mystère');
      var carte = cartes[ci], flou = 24, bloque = {};
      var d = montrer('<h2>🖼️ Pixel Mystère</h2>' + scoresHtml() +
        '<div class="mj-gros" id="mj-img" style="filter:blur(' + flou + 'px);font-size:120px">' + carte[0] + '</div>' +
        '<p class="mj-note">Plus tu réponds tôt, plus tu marques. Erreur = bloqué pour cette carte.</p>' +
        '<div class="mj-choix">' + S.joueurs.map(function (j, i) {
          return '<button data-buzz="' + i + '">🔔 ' + esc(j) + '</button>'; }).join('') + '</div>' +
        '<button class="mj-btn alt" id="mj-net">Dépixeliser un peu</button><div id="mj-zone"></div>');
      d.querySelector('#mj-net').onclick = function () {
        flou = Math.max(0, flou - 6);
        d.querySelector('#mj-img').style.filter = 'blur(' + flou + 'px)'; };
      d.querySelectorAll('[data-buzz]').forEach(function (b) {
        b.onclick = function () {
          var joueur = Number(b.dataset.buzz);
          if (bloque[joueur]) return;
          var zone = d.querySelector('#mj-zone');
          var options = melanger([carte[1]].concat(melanger(PIXEL)
            .filter(function (p) { return p[1] !== carte[1]; }).slice(0, 3)
            .map(function (p) { return p[1]; })));
          zone.innerHTML = '<p class="mj-question">À ' + esc(S.joueurs[joueur]) + ' :</p><div class="mj-choix">' +
            options.map(function (o) { return '<button data-o="' + esc(o) + '">' + esc(o) + '</button>'; }).join('') + '</div>';
          zone.querySelectorAll('[data-o]').forEach(function (bb) {
            bb.onclick = function () {
              if (bb.dataset.o === carte[1]) {
                var pts = 40 + flou * 4; S.scores[joueur] += pts;
                d.querySelector('#mj-img').style.filter = 'none';
                zone.innerHTML = '<p>✅ ' + esc(carte[1]) + ' ! +' + pts + '</p>' +
                  '<button class="mj-btn" id="mj-suite">Suivant →</button>';
                zone.querySelector('#mj-suite').onclick = function () { ci++; manche(); };
              } else {
                bloque[joueur] = true;
                zone.innerHTML = '<p>❌ Bloqué 1 tour de dépixelisation pour ' + esc(S.joueurs[joueur]) + '.</p>';
                d.querySelectorAll('[data-buzz]').forEach(function (x) {
                  x.disabled = !!bloque[Number(x.dataset.buzz)]; });
              }
            };
          });
        };
      });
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
  function motInterdit(banque, titre) {
    var cartes = melanger(banque).slice(0, S.manches * 2), ci = 0;
    function manche() {
      if (ci >= cartes.length) return finPartie(titre);
      var descripteur = ci % S.joueurs.length;
      var devineur = (descripteur + 1) % S.joueurs.length;
      var carte = cartes[ci];
      passeAppareil(descripteur, function () {
        var fautes = 0, fini = false;
        var d = montrer('<h2>🚫 Fais deviner à ' + esc(S.joueurs[devineur]) + '</h2>' +
          '<div class="mj-gros" style="font-size:40px">' + esc(carte[0]) + '</div>' +
          '<p class="mj-note">Mots interdits : <b>' + carte[1].map(esc).join(' · ') + '</b></p>' +
          '<p class="mj-note">Décris à voix haute ou écris des indices (filtrés). 60 secondes.</p>' +
          '<input id="mj-indice" placeholder="Indice écrit (optionnel)">' +
          '<button class="mj-btn alt" id="mj-envoyer">Envoyer l’indice</button>' +
          '<p id="mj-indices"></p>' +
          '<input id="mj-rep" placeholder="Réponse de ' + esc(S.joueurs[devineur]) + '">' +
          '<button class="mj-btn" id="mj-val">Valider la réponse</button>' +
          '<button class="mj-btn alt" id="mj-faute">🚨 Faute (mot interdit dit)</button>' +
          '<p id="mj-msg"></p>');
        var timer = setTimeout(function () { if (!fini) conclure(false, '⏰ Temps écoulé !'); }, 60000);
        function conclure(gagne, texte) {
          if (fini) return; fini = true; clearTimeout(timer);
          if (gagne) { S.scores[descripteur] += 50; S.scores[devineur] += 50; }
          d.querySelector('#mj-msg').innerHTML = texte + ' C’était : <b>' + esc(carte[0]) + '</b>' +
            '<br><button class="mj-btn" id="mj-suite">Carte suivante →</button>';
          d.querySelector('#mj-suite').onclick = function () { ci++; manche(); };
        }
        d.querySelector('#mj-envoyer').onclick = function () {
          var txt = d.querySelector('#mj-indice').value;
          var interdit = carte[1].concat([carte[0]]).some(function (m) {
            return norm(txt).indexOf(norm(m)) >= 0; });
          if (interdit) { fautes++; d.querySelector('#mj-msg').textContent = '🚨 Indice filtré : mot interdit ! Fautes : ' + fautes;
            if (fautes >= 2) conclure(false, '🚨 Deux fautes !'); return; }
          d.querySelector('#mj-indices').innerHTML += '<br>💡 ' + esc(txt);
          d.querySelector('#mj-indice').value = '';
        };
        d.querySelector('#mj-faute').onclick = function () {
          fautes++;
          d.querySelector('#mj-msg').textContent = '🚨 Faute signalée ! Fautes : ' + fautes;
          if (fautes >= 2) conclure(false, '🚨 Deux fautes !');
        };
        d.querySelector('#mj-val').onclick = function () {
          if (reponseOk(d.querySelector('#mj-rep').value, carte[0])) conclure(true, '✅ Trouvé ! +50 chacun.');
          else d.querySelector('#mj-msg').textContent = '❌ Non, continue !';
        };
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
        d.querySelector('#mj-val').onclick = function () {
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
        };
      }
      dessiner('');
    }
    manche();
  }
  function undercover() {
    var paires = melanger(UNDERCOVER).slice(0, Math.max(1, Math.ceil(S.manches / 2))), pi = 0;
    function manche() {
      if (pi >= paires.length) return finPartie('🎭 Undercover Pop');
      var paire = paires[pi];
      if (S.joueurs.length === 2) {
        /* Duel de déduction : chacun a un mot, questions oui/non à voix haute. */
        var mots = melanger(paire), questions = [0, 0];
        passeAppareil(0, function () {
          var d = montrer('<div class="mj-secret"><h2>Ton mot secret</h2><div class="mj-gros" style="font-size:44px">' +
            esc(mots[0]) + '</div><button class="mj-btn" id="mj-ok">Compris</button></div>');
          d.querySelector('#mj-ok').onclick = function () {
            passeAppareil(1, function () {
              var d2 = montrer('<div class="mj-secret"><h2>Ton mot secret</h2><div class="mj-gros" style="font-size:44px">' +
                esc(mots[1]) + '</div><button class="mj-btn" id="mj-ok">Compris</button></div>');
              d2.querySelector('#mj-ok').onclick = duel;
            });
          };
        });
        function duel() {
          S.tour = 0;
          var d = montrer('<h2>🎭 Duel de déduction</h2>' + scoresHtml() +
            '<p class="mj-note">Posez-vous des questions oui/non à voix haute. Quand tu penses savoir le mot de l’autre, propose-le : moins de questions = plus de points.</p>' +
            '<p class="mj-question">À ' + esc(S.joueurs[S.tour]) + ' de proposer (questions posées : ' + questions[S.tour] + ')</p>' +
            '<button class="mj-btn alt" id="mj-question">J’ai posé une question (+1)</button>' +
            '<input id="mj-rep" placeholder="Le mot secret de l’autre…">' +
            '<button class="mj-btn" id="mj-val">Proposer</button><p id="mj-msg"></p>');
          d.querySelector('#mj-question').onclick = function () { questions[S.tour]++; duel(); };
          d.querySelector('#mj-val').onclick = function () {
            if (reponseOk(d.querySelector('#mj-rep').value, mots[1 - S.tour])) {
              S.scores[S.tour] += Math.max(20, 200 - questions[S.tour] * 20);
              pi++; manche();
            } else {
              d.querySelector('#mj-msg').textContent = '❌ Non ! Au tour de l’autre.';
              S.tour = 1 - S.tour;
              setTimeout(duel, 900);
            }
          };
        }
        return;
      }
      var imposteur = Math.floor(Math.random() * S.joueurs.length);
      var joueur = 0;
      function revelerMot() {
        if (joueur >= S.joueurs.length) return indices();
        passeAppareil(joueur, function () {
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
    var categories = melanger(banque), ci = 0;
    function manche() {
      var vivants = vies.map(function (v, i) { return v > 0 ? i : -1; }).filter(function (i) { return i >= 0; });
      if (vivants.length <= 1) {
        if (vivants.length) S.scores[vivants[0]] += 300;
        return finPartie(titre);
      }
      var cat = categories[ci++ % categories.length];
      var dits = [], explosion = Date.now() + 30000 + Math.random() * 30000, fini = false;
      S.tour = vivants[0];
      function tour() {
        if (fini) return;
        var d = montrer('<h2>💣 ' + esc(cat[0]) + '</h2>' + scoresHtml() +
          '<p class="mj-note">Vies : ' + S.joueurs.map(function (j, i) {
            return esc(j) + ' ' + '❤️'.repeat(Math.max(0, vies[i])); }).join(' · ') + '</p>' +
          '<div class="mj-gros">💣</div>' +
          '<p class="mj-question">À ' + esc(S.joueurs[S.tour]) + ' ! Réponds et passe la bombe.</p>' +
          '<input id="mj-rep" placeholder="Ta réponse">' +
          '<button class="mj-btn" id="mj-val">Valider et passer</button><p id="mj-msg"></p>');
        var timer = setInterval(function () {
          if (Date.now() >= explosion && !fini) { fini = true; clearInterval(timer); explose(); }
        }, 250);
        function explose() {
          vies[S.tour]--;
          var d2 = montrer('<h2>💥 BOUM !</h2>' +
            '<p class="mj-question">' + esc(S.joueurs[S.tour]) + ' tenait la bombe : −1 vie.</p>' +
            '<button class="mj-btn" id="mj-suite">Nouvelle bombe →</button>');
          d2.querySelector('#mj-suite').onclick = manche;
        }
        d.querySelector('#mj-val').onclick = function () {
          if (fini) return;
          var rep = d.querySelector('#mj-rep').value;
          var v = bombeValide(rep, cat, dits);
          if (!v.ok) {
            d.querySelector('#mj-msg').textContent = v.raison === 'repetition'
              ? '❌ Déjà dit ! Vite, autre chose.' : '❌ Pas dans la liste vérifiée. Vite !';
            return;
          }
          clearInterval(timer);
          dits.push(rep); S.scores[S.tour] += 20;
          do { S.tour = (S.tour + 1) % S.joueurs.length; } while (!vies[S.tour]);
          tour();
        };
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
      '<p class="mj-note">5 indices un par un. Trouve tôt, marque plus : ' +
      '<b>100 · 80 · 60 · 40 · 20 pts</b>. Mauvaise réponse = bloqué sur cet indice.</p>' +
      '<div class="mj-choix">' + VARIANTES_CIBLE.map(function (v) {
        return '<button data-var="' + v[0] + '"' + (v[0] === variante[0] ? ' class="bon"' : '') +
          '>' + v[1] + '</button>'; }).join('') + '</div>' +
      '<button class="mj-btn" id="mj-jouer">▶ Jouer en local</button>' +
      '<button class="mj-btn alt" id="mj-online">🌐 En ligne</button><div id="mj-msg"></div>');
    d.querySelectorAll('[data-var]').forEach(function (b) {
      b.onclick = function () { cinqIndices(b.dataset.var); }; });
    d.querySelector('#mj-online').onclick = function () {
      d.querySelector('#mj-msg').innerHTML =
        '<p class="mj-note">🌐 En ligne bientôt — joue en local pour l’instant.</p>'; };
    d.querySelector('#mj-jouer').onclick = function () { partie(); };
    function partie() {
      var banque = variante[2]();
      var cartes = melanger(banque).slice(0, Math.min(S.manches, banque.length)), ci = 0;
      function manche() {
        if (ci >= cartes.length) return finPartie('🎯 5 Indices, 1 Cible — ' + variante[1]);
        var cible = cartes[ci], indice = 0, bloques = {};
        S.tour = ci % S.joueurs.length;
        function reveler(gagnant) {
          var pts = gagnant == null ? 0 : pointsCible(indice);
          if (gagnant != null) S.scores[gagnant] += pts;
          var d2 = montrer('<div class="mj-cible-hero"><span class="mj-trophee">' +
            (gagnant == null ? '🎯' : '🏆') + '</span><h2>C’était : ' + esc(cible[0]) + '</h2></div>' +
            (gagnant == null ? '' : '<div class="mj-etincelles" aria-hidden="true"><span>✨</span><span>⭐</span><span>🎉</span><span>⭐</span><span>✨</span></div>') +
            scoresHtml() +
            '<p class="mj-question mj-feedback ' + (gagnant == null ? 'mauvais' : 'bon') + '">' + (gagnant == null
              ? 'Personne n’a trouvé cette fois.'
              : '🏆 ' + esc(S.joueurs[gagnant]) + ' marque +' + pts + ' pts (indice ' + (indice + 1) + '/5)') + '</p>' +
            '<div class="mj-indices mj-revelation">' + cible[1].slice(0, indice + 1).map(function (x, i) {
              return '<div class="mj-indice">💡 ' + (i + 1) + '. ' + esc(x) + '</div>'; }).join('') + '</div>' +
            '<button class="mj-btn" id="mj-suite">' +
            (ci + 1 >= cartes.length ? 'Podium →' : 'Cible suivante →') + '</button>' +
            '<button class="mj-btn alt" id="mj-variante">Changer de variante</button>');
          d2.querySelector('#mj-suite').onclick = function () { ci++; manche(); };
          d2.querySelector('#mj-variante').onclick = function () { cinqIndices(variante[0]); };
        }
        function tour() {
          if (indice >= 5) return reveler(null);
          var restants = S.joueurs.map(function (_, x) { return x; })
            .filter(function (x) { return !bloques[x]; });
          if (!restants.length) { indice++; bloques = {}; return tour(); }
          if (bloques[S.tour]) { S.tour = (S.tour + 1) % S.joueurs.length; return tour(); }
          var secondes = 30;
          var d3 = montrer('<h2>🎯 5 Indices, 1 Cible</h2>' + scoresHtml() +
            '<p class="mj-note">Manche ' + (ci + 1) + '/' + cartes.length + ' · ' + variante[1] +
            ' · à <b>' + esc(S.joueurs[S.tour]) + '</b></p>' +
            '<p><span class="mj-cible-pts">Indice ' + (indice + 1) + '/5 · vaut ' + pointsCible(indice) +
            ' pts</span> · <span class="mj-chrono-sec" id="mj-sec">⏱ 30 s</span></p>' +
            '<div class="mj-chrono"><i id="mj-barre"></i></div>' +
            '<div class="mj-indices">' + cible[1].map(function (x, i) {
              return i <= indice
                ? '<div class="mj-indice ' + (i === indice ? 'nouveau' : 'ancien') + '">💡 ' + (i + 1) + '. ' + esc(x) + '</div>'
                : '<div class="mj-indice verrou">🔒 Indice ' + (i + 1) + ' · ' + pointsCible(i) + ' pts</div>';
            }).join('') + '</div>' +
            '<input id="mj-rep" placeholder="' + variante[3] + '" list="mj-liste" autocomplete="off">' +
            '<datalist id="mj-liste">' + banque.map(function (c) {
              return '<option value="' + esc(c[0]) + '">'; }).join('') + '</datalist>' +
            '<button class="mj-btn" id="mj-val">🎯 Proposer</button>' +
            '<button class="mj-btn alt" id="mj-passe">Passer cet indice</button><div id="mj-msg"></div>');
          var termine = false;
          var timer = setInterval(function () {
            if (termine) { clearInterval(timer); return; }
            secondes--;
            var barre = d3.querySelector('#mj-barre');
            var sec = d3.querySelector('#mj-sec');
            if (!barre || !document.body.contains(d3)) { clearInterval(timer); return; }
            barre.style.transform = 'scaleX(' + Math.max(0, secondes / 30) + ')';
            barre.classList.toggle('urgent', secondes <= 10);
            if (sec) { sec.textContent = '⏱ ' + Math.max(0, secondes) + ' s';
              sec.classList.toggle('urgent', secondes <= 10); }
            if (secondes <= 0) { termine = true; clearInterval(timer);
              indice++; bloques = {}; tour(); }
          }, 1000);
          function verrouiller() {
            termine = true; clearInterval(timer);
            ['#mj-val', '#mj-passe', '#mj-rep'].forEach(function (sel) {
              var x = d3.querySelector(sel); if (x) x.disabled = true; });
          }
          function bloquer(message, classe) {
            if (termine) return;
            verrouiller();
            bloques[S.tour] = true;
            d3.querySelector('#mj-msg').innerHTML =
              '<p class="mj-feedback ' + (classe || 'mauvais') + '">' + message + '</p>' +
              '<button class="mj-btn" id="mj-suite">Continuer →</button>';
            d3.querySelector('#mj-suite').onclick = function () {
              S.tour = (S.tour + 1) % S.joueurs.length; tour(); };
          }
          d3.querySelector('#mj-passe').onclick = function () {
            bloquer('⏭️ ' + esc(S.joueurs[S.tour]) + ' passe cet indice.', ''); };
          function proposer() {
            if (termine) return;
            var rep = d3.querySelector('#mj-rep').value;
            if (!rep.trim()) return;
            if (reponseOk(rep, cible[0])) { verrouiller(); reveler(S.tour); }
            else bloquer('❌ Non, ce n’est pas ça. ' + esc(S.joueurs[S.tour]) +
              ' est bloqué sur cet indice.');
          }
          d3.querySelector('#mj-val').onclick = proposer;
          d3.querySelector('#mj-rep').addEventListener('keydown', function (e) {
            if (e.key === 'Enter') { e.preventDefault(); proposer(); } });
        }
        tour();
      }
      manche();
    }
  }
  function avantApres() {
    var paires = [], essais = 0;
    while (paires.length < S.manches * 2 && essais++ < 500) {
      var a = EVENEMENTS[Math.floor(Math.random() * EVENEMENTS.length)];
      var b = EVENEMENTS[Math.floor(Math.random() * EVENEMENTS.length)];
      if (a !== b && a[1] !== b[1]) paires.push([a, b]);
    }
    var pi = 0; S.tour = 0;
    function manche() {
      if (pi >= paires.length) return finPartie('⏳ Avant ou Après ?');
      var paire = paires[pi], premier = paire[0][1] < paire[1][1] ? 0 : 1;
      var ecart = Math.abs(paire[0][1] - paire[1][1]);
      var d = montrer('<h2>⏳ Avant ou Après ?</h2>' + scoresHtml() +
        '<p class="mj-note">À ' + esc(S.joueurs[S.tour]) + ' : lequel est arrivé en premier ?</p>' +
        '<div class="mj-choix">' + paire.map(function (e, i) {
          return '<button data-e="' + i + '">' + esc(e[0]) + '</button>'; }).join('') + '</div><div id="mj-msg"></div>');
      d.querySelectorAll('[data-e]').forEach(function (btn) {
        btn.onclick = function () {
          var bon = Number(btn.dataset.e) === premier;
          if (bon) S.scores[S.tour] += 100;
          var msg = d.querySelector('#mj-msg');
          msg.innerHTML = '<p>' + (bon ? '✅ +100 ! ' : '❌ Raté. ') + esc(paire[0][0]) + ' : ' + paire[0][1] +
            ' · ' + esc(paire[1][0]) + ' : ' + paire[1][1] + '</p>' +
            '<p class="mj-question">Bonus : l’écart est de…</p><div class="mj-choix">' +
            ['Moins de 10 ans','10 à 49 ans','50 à 99 ans','100 ans ou plus'].map(function (t, i) {
              return '<button data-g="' + i + '">' + t + '</button>'; }).join('') + '</div>';
          var bonneTranche = ecart < 10 ? 0 : ecart < 50 ? 1 : ecart < 100 ? 2 : 3;
          msg.querySelectorAll('[data-g]').forEach(function (bb) {
            bb.onclick = function () {
              if (Number(bb.dataset.g) === bonneTranche) S.scores[S.tour] += 50;
              msg.innerHTML = '<p>Écart réel : ' + ecart + ' an' + (ecart > 1 ? 's' : '') + '.</p>' + scoresHtml() +
                '<button class="mj-btn" id="mj-suite">Au suivant →</button>';
              msg.querySelector('#mj-suite').onclick = function () {
                pi++; S.tour = (S.tour + 1) % S.joueurs.length; manche(); };
            };
          });
        };
      });
    }
    manche();
  }
  function duelChiffres() {
    var duels = melanger(DUELS_CHIFFRES).slice(0, S.manches * 2), di = 0;
    var series = S.joueurs.map(function () { return 0; });
    function manche() {
      if (di >= duels.length) return finPartie('⚖️ Duel des Chiffres');
      var duel = duels[di], choix = [], joueur = 0;
      function demander() {
        if (joueur >= S.joueurs.length) return reveler();
        passeAppareil(joueur, function () {
          var d = montrer('<h2>⚖️ Duel des Chiffres</h2>' + scoresHtml() +
            '<p class="mj-question">Lequel a la plus grande valeur ?</p><div class="mj-choix">' +
            '<button data-c="0">' + esc(duel[0]) + '</button>' +
            '<button data-c="1">' + esc(duel[2]) + '</button></div>');
          d.querySelectorAll('[data-c]').forEach(function (b) {
            b.onclick = function () { choix[joueur] = Number(b.dataset.c); joueur++; demander(); }; });
        }, 'Choix secret, les autres ne regardent pas.');
      }
      function reveler() {
        var gagnant = duel[1] > duel[3] ? 0 : 1;
        var lignes = S.joueurs.map(function (j, i) {
          var bon = choix[i] === gagnant;
          series[i] = bon ? series[i] + 1 : 0;
          var pts = bon ? 100 + Math.min(50, (series[i] - 1) * 25) : 0;
          S.scores[i] += pts;
          return '<button disabled>' + (bon ? '✅' : '❌') + ' ' + esc(j) + ' +' + pts +
            (series[i] > 1 ? ' (série de ' + series[i] + ' 🔥)' : '') + '</button>';
        }).join('');
        var d = montrer('<h2>⚖️ Révélation</h2>' +
          '<p class="mj-question">' + esc(duel[0]) + ' : ' + duel[1] + ' ' + esc(duel[4]) + '<br>' +
          esc(duel[2]) + ' : ' + duel[3] + ' ' + esc(duel[4]) + '</p>' +
          '<div class="mj-choix">' + lignes + '</div>' + scoresHtml() +
          '<button class="mj-btn" id="mj-suite">Suivant →</button>');
        d.querySelector('#mj-suite').onclick = function () { di++; manche(); };
      }
      demander();
    }
    manche();
  }
  function grandTri() {
    var items = melanger(GRAND_TRI).slice(0, S.manches * 4);
    var series = S.joueurs.map(function () { return 0; });
    S.tour = 0;
    function tour() {
      if (!items.length) return finPartie('🗂️ Le Grand Tri');
      var item = items[0], debut = Date.now();
      var cats = item[1] === 'Vivant' || item[1] === 'Non vivant' ? ['Vivant','Non vivant']
        : item[1] === 'Naturel' || item[1] === 'Artificiel' ? ['Naturel','Artificiel']
        : ['Europe','Hors Europe'];
      var d = montrer('<h2>🗂️ Le Grand Tri</h2>' + scoresHtml() +
        '<p class="mj-note">À ' + esc(S.joueurs[S.tour]) + ' · reste ' + items.length +
        (series[S.tour] > 1 ? ' · série de ' + series[S.tour] + ' 🔥' : '') + '</p>' +
        '<div class="mj-gros" style="font-size:44px">' + esc(item[0]) + '</div>' +
        '<div class="mj-buzz">' + cats.map(function (c) {
          return '<button data-c="' + c + '">' + c + '</button>'; }).join('') + '</div><div id="mj-msg"></div>');
      d.querySelectorAll('[data-c]').forEach(function (b) {
        b.onclick = function () {
          var bon = b.dataset.c === item[1];
          series[S.tour] = bon ? series[S.tour] + 1 : 0;
          var pts = bon ? Math.max(20, 100 - Math.floor((Date.now() - debut) / 100)) +
            Math.min(50, (series[S.tour] - 1) * 10) : 0;
          S.scores[S.tour] += pts; items.shift();
          d.querySelector('#mj-msg').innerHTML = '<p>' + (bon ? '✅ +' + pts : '❌ C’était : ' + item[1]) + '</p>' +
            '<button class="mj-btn" id="mj-suite">Au suivant →</button>';
          d.querySelector('#mj-suite').onclick = function () {
            S.tour = (S.tour + 1) % S.joueurs.length; tour(); };
        };
      });
    }
    tour();
  }
  function finaleGenies() {
    /* 8 manches mixtes, points doublés sur les 2 dernières. */
    var quiz = melanger(QUIZ_CG.concat(QUIZ_LABO));
    var estimations = melanger(ESTIMATIONS);
    var faits = melanger(FAITS), emojis = melanger(EMOJI_HISTOIRE);
    var capitales = questionsCapitales(), animaux = melanger(ANIMAUX);
    var manche = 0, total = 8;
    function mult() { return manche >= total - 2 ? 2 : 1; }
    function suite() { manche++; jouer(); }
    function jouer() {
      if (manche >= total) return finPartie('👑 Finale des Génies — le titre de Génie de la soirée est attribué !');
      var type = manche % 6;
      var entete = '<h2>👑 Finale des Génies</h2>' + scoresHtml() +
        '<p class="mj-note">Manche ' + (manche + 1) + '/' + total +
        (mult() === 2 ? ' · ⭐ points doublés !' : '') + '</p>';
      if (type === 0 || type === 3) { /* QCM à tour de rôle */
        var q = type === 0 ? quiz[manche] : capitales[manche];
        S.tour = manche % S.joueurs.length;
        var d = montrer(entete + '<p class="mj-note">À ' + esc(S.joueurs[S.tour]) + '</p>' +
          '<p class="mj-question">' + esc(q[0]) + '</p><div class="mj-choix">' +
          q[1].map(function (c, i) { return '<button data-c="' + i + '">' + esc(c) + '</button>'; }).join('') +
          '</div><div id="mj-msg"></div>');
        d.querySelectorAll('[data-c]').forEach(function (b) {
          b.onclick = function () {
            var bon = Number(b.dataset.c) === q[2];
            if (bon) S.scores[S.tour] += 100 * mult();
            d.querySelector('#mj-msg').innerHTML = '<p>' + (bon ? '✅ +' + 100 * mult() : '❌ Réponse : ' + esc(q[1][q[2]])) +
              '</p><button class="mj-btn" id="mj-suite">Suivant →</button>';
            d.querySelector('#mj-suite').onclick = suite;
          };
        });
      } else if (type === 1) { /* estimation secrète, le plus proche marque */
        var est = estimations[manche], reps = [], joueur = 0;
        (function demander() {
          if (joueur >= S.joueurs.length) {
            var ecarts = reps.map(function (r) { return Math.abs(r - est[1]); });
            var meilleur = ecarts.indexOf(Math.min.apply(null, ecarts));
            S.scores[meilleur] += 150 * mult();
            var d2 = montrer(entete + '<p class="mj-question">Réponse : ' + est[1] + '</p>' +
              '<div class="mj-choix">' + reps.map(function (r, i) {
                return '<button disabled>' + (i === meilleur ? '⭐ ' : '') + esc(S.joueurs[i]) + ' : ' + r + '</button>';
              }).join('') + '</div>' + scoresHtml() + '<button class="mj-btn" id="mj-suite">Suivant →</button>');
            d2.querySelector('#mj-suite').onclick = suite;
            return;
          }
          passeAppareil(joueur, function () {
            var d3 = montrer(entete + '<p class="mj-question">' + esc(est[0]) + '</p>' +
              '<input id="mj-num" type="number" inputmode="decimal" placeholder="Ton estimation secrète">' +
              '<button class="mj-btn" id="mj-val">Valider</button>');
            d3.querySelector('#mj-val').onclick = function () {
              reps[joueur] = Number(d3.querySelector('#mj-num').value); joueur++; demander(); };
          });
        })();
      } else if (type === 2) { /* vrai ou bluff, fait annoncé par l’écran */
        var fait = faits[manche], estBluff = Math.random() < 0.5;
        S.tour = manche % S.joueurs.length;
        var d4 = montrer(entete + '<p class="mj-note">À ' + esc(S.joueurs[S.tour]) + ' de juger :</p>' +
          '<p class="mj-question">« ' + esc(estBluff ? fait[1] : fait[0]) + ' »</p>' +
          '<div class="mj-buzz"><button id="mj-vrai">✅ Vrai</button><button id="mj-bluff">🤥 Bluff</button></div><div id="mj-msg"></div>');
        function juger(ditBluff) {
          var bon = ditBluff === estBluff;
          if (bon) S.scores[S.tour] += 100 * mult();
          d4.querySelector('#mj-msg').innerHTML = '<p>' + (bon ? '✅ Bien vu !' : '❌ Piégé !') +
            ' Le vrai fait : ' + esc(fait[0]) + '</p><button class="mj-btn" id="mj-suite">Suivant →</button>';
          d4.querySelector('#mj-suite').onclick = suite;
        }
        d4.querySelector('#mj-vrai').onclick = function () { juger(false); };
        d4.querySelector('#mj-bluff').onclick = function () { juger(true); };
      } else if (type === 4) { /* classement animal */
        var animal = animaux[manche];
        S.tour = manche % S.joueurs.length;
        var familles = ['Mammifère','Reptile','Amphibien','Oiseau','Poisson','Insecte','Mollusque'];
        var d5 = montrer(entete + '<p class="mj-note">À ' + esc(S.joueurs[S.tour]) + ' : dans quelle famille ?</p>' +
          '<div class="mj-gros" style="font-size:44px">' + esc(animal[0]) + '</div><div class="mj-choix">' +
          familles.map(function (f) { return '<button data-f="' + f + '">' + f + '</button>'; }).join('') +
          '</div><div id="mj-msg"></div>');
        d5.querySelectorAll('[data-f]').forEach(function (b) {
          b.onclick = function () {
            var bon = b.dataset.f === animal[1];
            if (bon) S.scores[S.tour] += 100 * mult();
            d5.querySelector('#mj-msg').innerHTML = '<p>' + (bon ? '✅ +' + 100 * mult() : '❌ C’était : ' + animal[1]) +
              '</p><button class="mj-btn" id="mj-suite">Suivant →</button>';
            d5.querySelector('#mj-suite').onclick = suite;
          };
        });
      } else { /* émojis histoire, saisie à tour de rôle */
        var carte = emojis[manche];
        S.tour = manche % S.joueurs.length;
        var d6 = montrer(entete + '<p class="mj-note">À ' + esc(S.joueurs[S.tour]) + '</p>' +
          '<div class="mj-gros">' + carte[0] + '</div>' +
          '<input id="mj-rep" placeholder="Ta réponse…"><button class="mj-btn" id="mj-val">Valider</button><div id="mj-msg"></div>');
        d6.querySelector('#mj-val').onclick = function () {
          var bon = reponseOk(d6.querySelector('#mj-rep').value, carte[1]);
          if (bon) S.scores[S.tour] += 150 * mult();
          d6.querySelector('#mj-msg').innerHTML = '<p>' + (bon ? '✅ +' + 150 * mult() : '❌ C’était : ' + esc(carte[1])) +
            '</p><button class="mj-btn" id="mj-suite">Suivant →</button>';
          d6.querySelector('#mj-suite').onclick = suite;
        };
      }
    }
    jouer();
  }

  var api = { JEUX: JEUX, PAR_ID: PAR_ID, ouvrir: ouvrir, fermer: fermer,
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
      questionsCapitales: questionsCapitales } };
  global.EMOVIE_MINIJEUX20 = api;
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
})(typeof window !== 'undefined' ? window : globalThis);
