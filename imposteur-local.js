'use strict';
/* eMovie — Imposteur local, passe-téléphone (un seul appareil, 3 à 12).
   Distribution, votes et dernière chance sont secrets : écran neutre
   « Passe à X », révélation au tap, masquage avant de passer au suivant.
   Jamais deux rôles ensemble (sauf double-agent : l'imposteur voit le
   nom de ses complices, sur son seul écran). Aucun mot secret sur les
   écrans publics (indices, discussion, égalité, classement).
   Moteur pur exporté pour Node (module.exports), global navigateur
   EMOVIE_IMPOSTEUR_LOCAL = { ouvrir }. Le parent branche le bouton. */
(function (global) {

  /* ================= Banques de mots communs =================
     Entrée : [mot, indice secret vague, mot proche (mode aveugle)].
     L'indice ne contient jamais le mot ; le mot proche est différent. */
  var BANQUES = {
    football: { nom: 'Football', icone: '⚽', mots: [
      ['Kylian Mbappé', 'Un attaquant français très rapide', 'Erling Haaland'],
      ['Cristiano Ronaldo', 'Une légende portugaise obsédée par les records', 'Lionel Messi'],
      ['Lionel Messi', 'Un génie argentin au pied gauche magique', 'Cristiano Ronaldo'],
      ['Real Madrid', 'Un club espagnol tout en blanc', 'FC Barcelone'],
      ['FC Barcelone', 'Un club catalan bleu et grenat', 'Real Madrid'],
      ['Coupe du monde', 'Le tournoi que toute la planète regarde', 'Ligue des champions'],
      ['Ligue des champions', 'Les soirées européennes des grands clubs', 'Coupe du monde'],
      ['Penalty', 'Un tir de réparation face au gardien', 'Coup franc'],
      ['Gardien de but', 'Le seul qui peut toucher le ballon des mains', 'Arbitre'],
      ['Arbitre', 'Il siffle et distribue les cartons', 'Gardien de but'],
      ['Carton rouge', 'Il envoie un joueur aux vestiaires', 'Carton jaune'],
      ['Hors-jeu', 'La règle qui piège les attaquants trop pressés', 'Corner'],
      ['Corner', 'Un coup de pied depuis le coin du terrain', 'Hors-jeu'],
      ['Ballon d\u2019or', 'La récompense du meilleur joueur de l\u2019année', 'Soulier d\u2019or'],
      ['Neymar', 'Un dribbleur brésilien très spectaculaire', 'Vinícius Júnior'],
      ['Erling Haaland', 'Un buteur norvégien, machine à marquer', 'Kylian Mbappé'],
      ['Mohamed Salah', 'Une star égyptienne de Liverpool', 'Sadio Mané'],
      ['Équipe de France', 'Les Bleus, champions du monde en 2018', 'Équipe d\u2019Argentine'],
      ['Manchester City', 'Un club anglais en bleu ciel', 'Liverpool'],
      ['Liverpool', 'Un club anglais en rouge, Anfield', 'Manchester City'],
      ['Paris Saint-Germain', 'Le club de la capitale française', 'Olympique de Marseille'],
      ['Coup franc', 'Un tir arrêté après une faute', 'Penalty'],
      ['Tacle', 'Un geste défensif au sol, risqué', 'Dribble'],
      ['Tribunes', 'Là où les supporters chantent', 'Vestiaire'],
      ['Dribble', 'Passer un défenseur balle au pied', 'Tacle'],
      ['Vestiaire', 'La pièce où l\u2019équipe se prépare', 'Tribunes']
    ] },
    films: { nom: 'Films', icone: '🎬', mots: [
      ['Titanic', 'Un paquebot, un iceberg, une histoire d\u2019amour', 'Avatar'],
      ['Avatar', 'Des géants bleus sur une autre planète', 'Titanic'],
      ['Le Roi Lion', 'Un lionceau devient roi de la savane', 'Madagascar'],
      ['Harry Potter', 'Un jeune sorcier à lunettes', 'Le Seigneur des Anneaux'],
      ['Star Wars', 'Des sabres laser et une galaxie lointaine', 'Star Trek'],
      ['Avengers', 'Les super-héros Marvel réunis', 'Justice League'],
      ['Joker', 'Un clown devient le méchant de Gotham', 'Batman'],
      ['Matrix', 'La pilule rouge ou la pilule bleue', 'Inception'],
      ['Inception', 'Des rêves dans des rêves', 'Matrix'],
      ['Shrek', 'Un ogre vert qui aime son marais', 'Kung Fu Panda'],
      ['Toy Story', 'Des jouets qui vivent quand on ne regarde pas', 'Monstres et Cie'],
      ['Coco', 'Un garçon, une guitare et le monde des morts', 'Encanto'],
      ['La Reine des neiges', 'Deux sœurs et un bonhomme de neige', 'Raiponce'],
      ['Jurassic Park', 'Des dinosaures ramenés à la vie', 'King Kong'],
      ['Spider-Man', 'Un héros qui grimpe aux murs de New York', 'Batman'],
      ['Batman', 'Un justicier masqué de Gotham', 'Spider-Man'],
      ['Fast and Furious', 'Des voitures, de la vitesse, une famille', 'John Wick'],
      ['Le Seigneur des Anneaux', 'Un anneau à détruire en Mordor', 'Harry Potter'],
      ['Pirates des Caraïbes', 'Un capitaine pirate un peu fou', 'Indiana Jones'],
      ['Forrest Gump', 'Un homme simple qui traverse l\u2019histoire', 'Rocky'],
      ['Gladiator', 'Un général romain devient combattant d\u2019arène', 'Troie'],
      ['Interstellar', 'Un voyage dans l\u2019espace pour sauver la Terre', 'Gravity'],
      ['Les Indestructibles', 'Une famille de super-héros', 'Toy Story'],
      ['Madagascar', 'Des animaux de zoo perdus sur une île', 'Le Roi Lion'],
      ['Kung Fu Panda', 'Un panda maladroit devient guerrier', 'Shrek'],
      ['John Wick', 'Un tueur à gages qu\u2019il ne fallait pas énerver', 'Fast and Furious']
    ] },
    anime: { nom: 'Animés', icone: '🍥', mots: [
      ['Naruto', 'Un ninja blond qui rêve de devenir Hokage', 'Boruto'],
      ['Dragon Ball', 'Des boules de cristal et des Saiyans', 'Naruto'],
      ['One Piece', 'Des pirates à la recherche du trésor ultime', 'Fairy Tail'],
      ['Monkey D. Luffy', 'Un capitaine pirate en caoutchouc', 'Naruto Uzumaki'],
      ['Son Goku', 'Un Saiyan qui adore se battre et manger', 'Vegeta'],
      ['Pikachu', 'Une souris électrique jaune', 'Évoli'],
      ['Pokémon', 'Attrapez-les tous', 'Digimon'],
      ['Demon Slayer', 'Un garçon chasse les démons au katana', 'Jujutsu Kaisen'],
      ['L\u2019Attaque des Titans', 'Des géants derrière de grands murs', 'Death Note'],
      ['Death Note', 'Un cahier qui tue quand on y écrit un nom', 'L\u2019Attaque des Titans'],
      ['Sailor Moon', 'Une justicière au nom de la Lune', 'Cardcaptor Sakura'],
      ['Doraemon', 'Un chat robot venu du futur', 'Astro Boy'],
      ['My Hero Academia', 'Une école de super-héros', 'One Punch Man'],
      ['Jujutsu Kaisen', 'Des exorcistes contre des fléaux', 'Demon Slayer'],
      ['Bleach', 'Un shinigami au grand sabre', 'Naruto'],
      ['Hunter x Hunter', 'Un garçon cherche son père chasseur', 'One Piece'],
      ['Fairy Tail', 'Une guilde de mages très bruyante', 'One Piece'],
      ['Digimon', 'Des monstres numériques partenaires', 'Pokémon'],
      ['Yu-Gi-Oh!', 'Des duels de cartes de monstres', 'Pokémon'],
      ['Totoro', 'Un gros esprit de la forêt tout doux', 'Le Voyage de Chihiro'],
      ['Le Voyage de Chihiro', 'Une fillette dans un bain pour esprits', 'Totoro'],
      ['Your Name', 'Deux ados échangent leurs corps', 'A Silent Voice'],
      ['One Punch Man', 'Un héros qui gagne en un seul coup de poing', 'My Hero Academia'],
      ['Vegeta', 'Le prince des Saiyans, très fier', 'Son Goku'],
      ['Évoli', 'Un petit Pokémon aux mille évolutions', 'Pikachu'],
      ['Astro Boy', 'Un petit robot héros très ancien', 'Doraemon']
    ] },
    musique: { nom: 'Musique', icone: '🎵', mots: [
      ['Guitare', 'Six cordes qu\u2019on gratte ou pince', 'Violon'],
      ['Piano', 'Des touches noires et blanches', 'Orgue'],
      ['Beyoncé', 'Queen B, star mondiale du R&B', 'Rihanna'],
      ['Michael Jackson', 'Le roi de la pop, moonwalk', 'Prince'],
      ['Shakira', 'Une chanteuse colombienne qui danse', 'Jennifer Lopez'],
      ['Rihanna', 'Une star de la Barbade, Umbrella', 'Beyoncé'],
      ['Drake', 'Un rappeur canadien très populaire', 'Eminem'],
      ['Eminem', 'Un rappeur américain très rapide', 'Drake'],
      ['Bob Marley', 'Le roi du reggae jamaïcain', 'Alpha Blondy'],
      ['Madonna', 'La reine de la pop des années 80', 'Michael Jackson'],
      ['Justin Bieber', 'Une star pop découverte sur internet', 'Ed Sheeran'],
      ['Taylor Swift', 'Une chanteuse country devenue pop star', 'Ariana Grande'],
      ['The Beatles', 'Quatre garçons de Liverpool', 'Queen'],
      ['Rap', 'Des paroles rythmées sur un beat', 'Reggae'],
      ['Jazz', 'Une musique improvisée, saxophone et contrebasse', 'Blues'],
      ['Reggae', 'Un rythme jamaïcain tranquille', 'Rap'],
      ['Batterie', 'L\u2019instrument qui donne le rythme', 'Percussions'],
      ['Violon', 'Un instrument à cordes frottées, sous le menton', 'Guitare'],
      ['Microphone', 'On chante dedans pour être entendu', 'Haut-parleur'],
      ['Concert', 'La musique en direct devant un public', 'Festival'],
      ['Album', 'Un ensemble de chansons sorties ensemble', 'Single'],
      ['Chorale', 'Un groupe qui chante ensemble', 'Orchestre'],
      ['DJ', 'Il mixe les morceaux en soirée', 'Producteur'],
      ['Saxophone', 'Un instrument à vent doré, star du jazz', 'Trompette'],
      ['Trompette', 'Un instrument à vent qui sonne fort', 'Saxophone'],
      ['Orchestre', 'Beaucoup de musiciens dirigés ensemble', 'Chorale']
    ] },
    animaux: { nom: 'Animaux', icone: '🦁', mots: [
      ['Lion', 'Le roi de la savane', 'Tigre'],
      ['Éléphant', 'Le plus gros animal terrestre, avec une trompe', 'Hippopotame'],
      ['Girafe', 'Un très long cou pour manger les feuilles', 'Zèbre'],
      ['Pingouin', 'Un oiseau qui nage dans le froid', 'Phoque'],
      ['Kangourou', 'Il saute et porte son bébé dans une poche', 'Koala'],
      ['Panda', 'Un ours noir et blanc qui mange du bambou', 'Koala'],
      ['Loup', 'Il hurle à la lune en meute', 'Renard'],
      ['Renard', 'Roux et rusé', 'Loup'],
      ['Hibou', 'Il voit la nuit et tourne la tête', 'Aigle'],
      ['Dauphin', 'Un mammifère marin intelligent qui saute', 'Requin'],
      ['Requin', 'Le prédateur aux dents pointues des océans', 'Dauphin'],
      ['Tortue', 'Lente, avec une carapace', 'Escargot'],
      ['Cheval', 'On le monte, il galope', 'Âne'],
      ['Chat', 'Il ronronne et chasse les souris', 'Chien'],
      ['Chien', 'Le meilleur ami de l\u2019humain', 'Chat'],
      ['Singe', 'Il grimpe aux arbres et fait des grimaces', 'Gorille'],
      ['Crocodile', 'Un reptile aux grandes mâchoires dans les rivières', 'Alligator'],
      ['Hippopotame', 'Énorme, il vit dans l\u2019eau des fleuves', 'Éléphant'],
      ['Zèbre', 'Un cheval rayé noir et blanc', 'Girafe'],
      ['Ours polaire', 'Un ours blanc des glaces', 'Pingouin'],
      ['Araignée', 'Huit pattes et une toile', 'Scorpion'],
      ['Papillon', 'Une chenille devenue ailée et colorée', 'Abeille'],
      ['Grenouille', 'Elle coasse et saute près des mares', 'Crapaud'],
      ['Aigle', 'Un rapace qui vole très haut', 'Hibou'],
      ['Tigre', 'Un grand félin rayé orange', 'Lion'],
      ['Koala', 'Il dort dans les eucalyptus en Australie', 'Panda']
    ] },
    nourriture: { nom: 'Nourriture', icone: '🍕', mots: [
      ['Pizza', 'Une pâte ronde au fromage, venue d\u2019Italie', 'Burger'],
      ['Burger', 'Un sandwich rond avec un steak', 'Pizza'],
      ['Sushi', 'Du riz et du poisson cru, venu du Japon', 'Ramen'],
      ['Chocolat', 'Doux, brun, fait de cacao', 'Bonbon'],
      ['Banane', 'Un fruit jaune qu\u2019on épluche', 'Mangue'],
      ['Fromage', 'Il fond sur les plats, les souris l\u2019adorent', 'Beurre'],
      ['Pâtes', 'Spaghetti, penne et compagnie', 'Riz'],
      ['Glace', 'Un dessert froid qui fond vite', 'Sorbet'],
      ['Café', 'Une boisson chaude qui réveille', 'Thé'],
      ['Pain', 'On le tranche pour les tartines', 'Croissant'],
      ['Riz', 'Des petits grains blancs, base de beaucoup de plats', 'Pâtes'],
      ['Poulet', 'Une volaille qu\u2019on rôtit ou frit', 'Dinde'],
      ['Tacos', 'Une tortilla mexicaine bien garnie', 'Burrito'],
      ['Crêpe', 'Fine et ronde, au sucre ou au chocolat', 'Gaufre'],
      ['Miel', 'Doré et sucré, fait par les abeilles', 'Confiture'],
      ['Citron', 'Jaune et très acide', 'Orange'],
      ['Fraise', 'Un petit fruit rouge de printemps', 'Cerise'],
      ['Avocat', 'Vert, crémeux, star des toasts', 'Mangue'],
      ['Soupe', 'Un plat liquide et chaud à la cuillère', 'Salade'],
      ['Gâteau', 'On souffle ses bougies dessus', 'Tarte'],
      ['Pop-corn', 'Du maïs éclaté pour le cinéma', 'Chips'],
      ['Frites', 'Des bâtonnets de pomme de terre dorés', 'Chips'],
      ['Mangue', 'Un fruit tropical orange et sucré', 'Banane'],
      ['Noix de coco', 'Une grosse noix tropicale pleine d\u2019eau', 'Ananas'],
      ['Croissant', 'Une viennoiserie française en forme de lune', 'Pain'],
      ['Ananas', 'Un fruit tropical à couronne de feuilles', 'Noix de coco']
    ] },
    lieux: { nom: 'Lieux', icone: '📍', mots: [
      ['Paris', 'La capitale de la France', 'Londres'],
      ['Tour Eiffel', 'La dame de fer parisienne', 'Statue de la Liberté'],
      ['Plage', 'Du sable, la mer et le soleil', 'Île'],
      ['Désert', 'Du sable à perte de vue, très chaud', 'Savane'],
      ['Montagne', 'Un sommet qu\u2019on grimpe', 'Volcan'],
      ['Forêt', 'Pleine d\u2019arbres et d\u2019animaux', 'Jungle'],
      ['École', 'Là où les enfants apprennent', 'Bibliothèque'],
      ['Hôpital', 'Là où on soigne les malades', 'Pharmacie'],
      ['Aéroport', 'Les avions décollent et atterrissent là', 'Gare'],
      ['Bibliothèque', 'Des rayons pleins de livres à emprunter', 'Musée'],
      ['Marché', 'Des étals de fruits, légumes et tissus', 'Supermarché'],
      ['Cinéma', 'Un grand écran et des fauteuils rouges', 'Théâtre'],
      ['Restaurant', 'On y commande un plat à table', 'Café'],
      ['Île', 'Une terre entourée d\u2019eau', 'Plage'],
      ['Volcan', 'Une montagne qui peut cracher de la lave', 'Montagne'],
      ['Château', 'La demeure des rois et des princesses', 'Palais'],
      ['Gare', 'Les trains partent et arrivent là', 'Aéroport'],
      ['Musée', 'On y regarde des œuvres et des objets anciens', 'Bibliothèque'],
      ['Ferme', 'Vaches, poules et champs', 'Village'],
      ['Port', 'Les bateaux y accostent', 'Phare'],
      ['New York', 'La ville qui ne dort jamais', 'Paris'],
      ['Haïti', 'La première république noire libre', 'Jamaïque'],
      ['Tokyo', 'La capitale du Japon', 'Séoul'],
      ['Phare', 'Il guide les bateaux la nuit', 'Port'],
      ['Village', 'Petit, tout le monde se connaît', 'Ferme'],
      ['Théâtre', 'Des acteurs jouent sur scène', 'Cinéma']
    ] },
    objets: { nom: 'Objets', icone: '🎒', mots: [
      ['Téléphone', 'On appelle et on écrit avec', 'Tablette'],
      ['Lunettes', 'Elles aident à mieux voir', 'Loupe'],
      ['Clé', 'Elle ouvre les portes', 'Cadenas'],
      ['Montre', 'Elle donne l\u2019heure au poignet', 'Réveil'],
      ['Sac à dos', 'On le porte sur les deux épaules', 'Valise'],
      ['Vélo', 'Deux roues et des pédales', 'Moto'],
      ['Voiture', 'Quatre roues pour rouler en famille', 'Bus'],
      ['Avion', 'Il vole avec des passagers', 'Hélicoptère'],
      ['Bateau', 'Il flotte et navigue', 'Sous-marin'],
      ['Chaise', 'On s\u2019assoit dessus à table', 'Canapé'],
      ['Table', 'On mange et on travaille dessus', 'Bureau'],
      ['Lampe', 'Elle éclaire la pièce le soir', 'Bougie'],
      ['Miroir', 'On s\u2019y regarde le matin', 'Fenêtre'],
      ['Parapluie', 'Il protège de la pluie', 'Imperméable'],
      ['Ciseaux', 'Ils coupent le papier', 'Couteau'],
      ['Livre', 'Des pages à lire', 'Cahier'],
      ['Stylo', 'Il écrit à l\u2019encre', 'Crayon'],
      ['Ballon', 'Rond, on joue avec au pied ou à la main', 'Balle'],
      ['Casque audio', 'On écoute la musique sans déranger', 'Écouteurs'],
      ['Appareil photo', 'Il capture les souvenirs en image', 'Caméra'],
      ['Brosse à dents', 'Indispensable matin et soir', 'Dentifrice'],
      ['Oreiller', 'On pose la tête dessus pour dormir', 'Couverture'],
      ['Réfrigérateur', 'Il garde les aliments au froid', 'Congélateur'],
      ['Télévision', 'Un écran pour regarder films et matchs', 'Ordinateur'],
      ['Valise', 'On la remplit pour voyager', 'Sac à dos'],
      ['Bougie', 'Une petite flamme pour éclairer', 'Lampe']
    ] }
  };
  var CATEGORIES = Object.keys(BANQUES).concat(['melange']);
  var MODES = {
    'classique': { nom: 'Classique', icone: '🕵️',
      desc: 'Les civils connaissent le mot, l\u2019imposteur bluffe.' },
    'double-agent': { nom: 'Double agent', icone: '👥',
      desc: 'Au moins 2 imposteurs, et ils se connaissent.' },
    'aveugle': { nom: 'Aveugle', icone: '🙈',
      desc: 'Personne ne sait son rôle : l\u2019imposteur a un mot proche.' },
    'indice-secret': { nom: 'Indice secret', icone: '🤫',
      desc: 'L\u2019imposteur reçoit un indice secret sur le mot.' },
    'rapide': { nom: 'Rapide', icone: '⚡',
      desc: '1 seul tour d\u2019indices, discussion de 30 s max.' },
    'survie': { nom: 'Survie', icone: '💀',
      desc: 'Un éliminé reste éliminé aux manches suivantes.' },
    'chaos': { nom: 'Chaos', icone: '🌀',
      desc: 'Une règle surprise différente à chaque manche.' }
  };
  var REGLES_CHAOS = [
    { id: 'mot-unique', nom: 'Un seul mot', desc: 'Chaque indice fait un seul mot. Pas un de plus !' },
    { id: 'mime', nom: 'Mime', desc: 'Les indices se miment, sans parler.' },
    { id: 'question', nom: 'En question', desc: 'Chaque indice est posé comme une question.' },
    { id: 'chrono-express', nom: 'Chrono express', desc: 'Discussion de 30 secondes seulement.' },
    { id: 'tour-inverse', nom: 'Tour inversé', desc: 'L\u2019ordre des indices est inversé.' },
    { id: 'imposteur-indice', nom: 'Fuite', desc: 'Cette manche, l\u2019imposteur a reçu un indice secret.' },
    { id: 'sans-noms', nom: 'Sans noms propres', desc: 'Interdit de citer un nom propre dans les indices.' },
    { id: 'voix-basse', nom: 'Voix basse', desc: 'Indices et discussion en chuchotant.' }
  ];
  var DISCUSSIONS = [0, 30, 60, 90, 120, 180];
  var DIFFICULTES = ['facile', 'normal', 'difficile'];

  /* ================= Moteur pur ================= */
  function borne(v, min, max, defaut) {
    var n = Math.round(Number(v));
    if (!isFinite(n)) n = defaut;
    return Math.min(max, Math.max(min, n));
  }
  function norm(s) {
    return String(s == null ? '' : s).toLowerCase()
      .normalize('NFD').replace(/[\u0300-\u036f]/g, '')
      .replace(/[^a-z0-9 ]+/g, ' ').replace(/\s+/g, ' ').trim();
  }
  function maxImposteurs(nbJoueurs) {
    /* Toujours moins d'imposteurs que de civils au départ. */
    return Math.min(3, Math.floor((nbJoueurs - 1) / 2));
  }
  function normaliserConfig(cfg) {
    cfg = cfg || {};
    var mode = MODES[cfg.mode] ? cfg.mode : 'classique';
    var minJoueurs = mode === 'double-agent' ? 5 : 3;
    var nb = borne(cfg.nbJoueurs, minJoueurs, 12, Math.max(4, minJoueurs));
    var nomsBruts = Array.isArray(cfg.noms) ? cfg.noms : [];
    var noms = [], vus = {};
    for (var i = 0; i < nb; i++) {
      var nom = String(nomsBruts[i] == null ? '' : nomsBruts[i]).trim().slice(0, 20);
      if (!nom) nom = 'Joueur ' + (i + 1);
      var base = nom, k = 2;
      while (vus[norm(nom)]) { nom = base + ' (' + k + ')'; k++; }
      vus[norm(nom)] = true;
      noms.push(nom);
    }
    var minImp = mode === 'double-agent' ? 2 : 1;
    var discussion = DISCUSSIONS.indexOf(Number(cfg.discussion)) >= 0
      ? Number(cfg.discussion) : 60;
    return {
      nbJoueurs: nb, noms: noms, mode: mode,
      nbImposteurs: borne(cfg.nbImposteurs, minImp, maxImposteurs(nb), minImp),
      categorie: CATEGORIES.indexOf(cfg.categorie) >= 0 ? cfg.categorie : 'melange',
      manches: borne(cfg.manches, 1, 10, 3),
      toursIndices: borne(cfg.toursIndices, 1, 5, 2),
      discussion: discussion,
      difficulte: DIFFICULTES.indexOf(cfg.difficulte) >= 0 ? cfg.difficulte : 'normal',
      secondeChance: cfg.secondeChance !== false,
      eliminesParlent: cfg.eliminesParlent === true,
      indicesEcrits: cfg.indicesEcrits === true
    };
  }
  function melanger(arr, rng) {
    var a = arr.slice();
    for (var i = a.length - 1; i > 0; i--) {
      var j = Math.floor(rng() * (i + 1));
      var t = a[i]; a[i] = a[j]; a[j] = t;
    }
    return a;
  }
  function creerPartie(cfg) {
    var config = normaliserConfig(cfg);
    return {
      config: config,
      joueurs: config.noms.map(function (nom, i) {
        return { id: 'j' + (i + 1), nom: nom, score: 0 };
      }),
      mancheNumero: 0, motsUtilises: [], eliminesDefinitifs: [], _debutXp: Date.now(),
      manche: null, terminee: false
    };
  }
  function joueur(partie, id) {
    for (var i = 0; i < partie.joueurs.length; i++)
      if (partie.joueurs[i].id === id) return partie.joueurs[i];
    return null;
  }
  function poolMots(categorie) {
    var cats = categorie === 'melange' ? Object.keys(BANQUES) : [categorie];
    var out = [];
    cats.forEach(function (c) {
      BANQUES[c].mots.forEach(function (m) {
        out.push({ mot: m[0], indice: m[1], proche: m[2], categorie: c });
      });
    });
    return out;
  }
  /* choix (tests / déterminisme) : { mot, categorie, imposteurs:[ids],
     regleChaos:id }. Sans choix, tout est tiré au hasard (rng). */
  function demarrerManche(partie, rng, choix) {
    rng = typeof rng === 'function' ? rng : Math.random;
    choix = choix || {};
    var cfg = partie.config;
    partie.mancheNumero += 1;

    var vivants = partie.joueurs.map(function (j) { return j.id; })
      .filter(function (id) { return partie.eliminesDefinitifs.indexOf(id) < 0; });
    var reinitialisationSurvie = false;
    if (cfg.mode === 'survie' &&
        (vivants.length < 3 || maxImposteurs(vivants.length) < cfg.nbImposteurs)) {
      partie.eliminesDefinitifs = [];
      vivants = partie.joueurs.map(function (j) { return j.id; });
      reinitialisationSurvie = true;
    }
    if (cfg.mode !== 'survie') vivants = partie.joueurs.map(function (j) { return j.id; });
    var nbImp = Math.min(cfg.nbImposteurs, maxImposteurs(vivants.length));

    var pool = poolMots(choix.categorie || cfg.categorie);
    var libres = pool.filter(function (m) {
      return partie.motsUtilises.indexOf(norm(m.mot)) < 0;
    });
    if (!libres.length) { libres = pool; partie.motsUtilises = []; }
    var entree = null;
    if (choix.mot) {
      for (var i = 0; i < pool.length; i++)
        if (norm(pool[i].mot) === norm(choix.mot)) entree = pool[i];
    }
    if (!entree) entree = libres[Math.floor(rng() * libres.length)];
    partie.motsUtilises.push(norm(entree.mot));

    var imposteurs;
    if (Array.isArray(choix.imposteurs) && choix.imposteurs.length) {
      imposteurs = choix.imposteurs.filter(function (id) {
        return vivants.indexOf(id) >= 0;
      }).slice(0, nbImp);
    }
    if (!imposteurs || imposteurs.length < nbImp)
      imposteurs = melanger(vivants, rng).slice(0, nbImp);
    var roles = {};
    vivants.forEach(function (id) {
      roles[id] = imposteurs.indexOf(id) >= 0 ? 'imposteur' : 'civil';
    });

    var regle = null;
    if (cfg.mode === 'chaos') {
      regle = REGLES_CHAOS.filter(function (r) { return r.id === choix.regleChaos; })[0] ||
        REGLES_CHAOS[Math.floor(rng() * REGLES_CHAOS.length)];
    }
    var tours = cfg.toursIndices, discussion = cfg.discussion;
    if (cfg.mode === 'rapide') {
      tours = 1;
      discussion = discussion === 0 ? 30 : Math.min(discussion, 30);
    }
    if (regle && regle.id === 'chrono-express') discussion = 30;

    var manche = {
      numero: partie.mancheNumero,
      categorie: entree.categorie, mot: entree.mot,
      indice: entree.indice, motImposteur: entree.proche,
      roles: roles, participants: vivants.slice(), vivants: vivants.slice(),
      eliminesManche: [], regleChaos: regle,
      toursIndices: tours, discussion: discussion,
      reinitialisationSurvie: reinitialisationSurvie,
      decouverteEnAttente: false, terminee: false, gagnant: null,
      pointsManche: {}, historique: []
    };
    partie.manche = manche;
    return manche;
  }
  /* Ce que voit UN joueur, sur son seul écran de révélation. */
  function revelationPour(partie, manche, id) {
    var cfg = partie.config, role = manche.roles[id];
    if (!role) return null;
    var cat = BANQUES[manche.categorie].nom;
    var indiceSecret = cfg.mode === 'indice-secret' ||
      (manche.regleChaos && manche.regleChaos.id === 'imposteur-indice');
    if (cfg.mode === 'aveugle') {
      /* Même format pour tous : personne ne sait son rôle. */
      return {
        role: null,
        mot: role === 'imposteur' ? manche.motImposteur : manche.mot,
        categorie: cfg.difficulte === 'difficile' ? null : cat,
        indice: null, /* aveugle : même format pour tous, aucun indice */
        complices: []
      };
    }
    if (role === 'civil')
      return { role: 'civil', mot: manche.mot, categorie: cat,
        indice: null, complices: [] };
    var complices = [];
    if (cfg.mode === 'double-agent')
      complices = manche.participants.filter(function (autre) {
        return autre !== id && manche.roles[autre] === 'imposteur';
      }).map(function (autre) { return joueur(partie, autre).nom; });
    return {
      role: 'imposteur', mot: null,
      categorie: cfg.difficulte === 'difficile' ? null : cat,
      indice: (cfg.difficulte === 'facile' || indiceSecret) ? manche.indice : null,
      complices: complices
    };
  }
  /* Ordre de parole des indices : départ tournant par manche,
     éliminés de la manche inclus seulement si l'option est active. */
  function ordreIndices(partie, manche) {
    var base = manche.participants.filter(function (id) {
      return manche.vivants.indexOf(id) >= 0 ||
        (partie.config.eliminesParlent && manche.eliminesManche.indexOf(id) >= 0);
    });
    if (base.length > 1) {
      var depart = (manche.numero - 1) % base.length;
      base = base.slice(depart).concat(base.slice(0, depart));
    }
    if (manche.regleChaos && manche.regleChaos.id === 'tour-inverse')
      base = base.slice().reverse();
    return base;
  }
  function depouillerVote(votes, candidats) {
    var comptes = {};
    (candidats || []).forEach(function (id) { comptes[id] = 0; });
    var liste = Array.isArray(votes) ? votes
      : Object.keys(votes || {}).map(function (v) {
          return { votant: v, cible: votes[v] };
        });
    liste.forEach(function (v) {
      if (!v || v.cible == null) return;
      if (candidats && candidats.indexOf(v.cible) < 0) return;
      comptes[v.cible] = (comptes[v.cible] || 0) + 1;
    });
    var max = 0;
    Object.keys(comptes).forEach(function (id) {
      if (comptes[id] > max) max = comptes[id];
    });
    var tete = Object.keys(comptes).filter(function (id) {
      return comptes[id] === max && max > 0;
    });
    return {
      comptes: comptes, max: max,
      exAequo: tete.length > 1 ? tete : [],
      elimine: tete.length === 1 ? tete[0] : null
    };
  }
  function ajouterPoints(partie, manche, points, id, n) {
    var j = joueur(partie, id);
    if (!j || !n) return;
    j.score += n;
    manche.pointsManche[id] = (manche.pointsManche[id] || 0) + n;
    points[id] = (points[id] || 0) + n;
  }
  function vivantsParRole(manche, role) {
    return manche.vivants.filter(function (id) { return manche.roles[id] === role; });
  }
  function finDeManche(partie, manche, gagnant, points) {
    manche.terminee = true;
    manche.gagnant = gagnant;
    if (gagnant === 'imposteurs')
      vivantsParRole(manche, 'imposteur').forEach(function (id) {
        ajouterPoints(partie, manche, points, id, 4); /* survit */
      });
    if (partie.mancheNumero >= partie.config.manches) partie.terminee = true;
    return gagnant;
  }
  function verifierFin(partie, manche, points) {
    if (!vivantsParRole(manche, 'imposteur').length)
      return finDeManche(partie, manche, 'civils', points);
    if (vivantsParRole(manche, 'imposteur').length >=
        vivantsParRole(manche, 'civil').length)
      return finDeManche(partie, manche, 'imposteurs', points);
    return null;
  }
  function decouverte(partie, manche, points) {
    manche.participants.forEach(function (id) {
      if (manche.roles[id] === 'civil')
        ajouterPoints(partie, manche, points, id, 3); /* découvert */
    });
  }
  /* Élimination après un vote tranché. Scores de la spec :
     civil +3 imposteur découvert, +1 si son vote était dans la majorité
     qui a éliminé l'imposteur ; imposteur +1 s'il trompe la majorité
     (un innocent éliminé), +4 s'il survit jusqu'à la fin de la manche,
     +3 s'il devine le mot en dernière chance. */
  function appliquerElimination(partie, manche, elimineId, votes) {
    if (manche.terminee) throw new Error('Manche déjà terminée');
    if (manche.vivants.indexOf(elimineId) < 0)
      throw new Error('Joueur déjà éliminé');
    var role = manche.roles[elimineId];
    var points = {};
    manche.vivants = manche.vivants.filter(function (id) { return id !== elimineId; });
    manche.eliminesManche.push(elimineId);
    manche.historique.push({ id: elimineId, role: role });
    if (partie.config.mode === 'survie' &&
        partie.eliminesDefinitifs.indexOf(elimineId) < 0)
      partie.eliminesDefinitifs.push(elimineId);

    var liste = Array.isArray(votes) ? votes
      : Object.keys(votes || {}).map(function (v) {
          return { votant: v, cible: votes[v] };
        });
    if (role === 'imposteur') {
      liste.forEach(function (v) {
        if (v.cible === elimineId && manche.roles[v.votant] === 'civil')
          ajouterPoints(partie, manche, points, v.votant, 1); /* vote majorité */
      });
      if (partie.config.secondeChance) {
        /* Le +3 « découvert » attend la dernière chance : si
           l'imposteur devine le mot, il vole la manche. */
        manche.decouverteEnAttente = true;
        return { elimine: elimineId, role: role, points: points,
          derniereChance: true, fin: null };
      }
      decouverte(partie, manche, points);
    } else {
      vivantsParRole(manche, 'imposteur').forEach(function (id) {
        ajouterPoints(partie, manche, points, id, 1); /* trompe la majorité */
      });
    }
    var fin = verifierFin(partie, manche, points);
    return { elimine: elimineId, role: role, points: points,
      derniereChance: false, fin: fin };
  }
  function devinerOk(proposition, mot) {
    var p = norm(proposition), m = norm(mot);
    if (!p || !m) return false;
    if (p === m) return true;
    var tp = p.split(' '), tm = m.split(' ');
    var significatifs = function (t) { return t.length >= 3; };
    var sousEnsemble = function (a, b) {
      return a.length && a.every(function (t) {
        return !significatifs(t) || b.indexOf(t) >= 0;
      }) && a.some(significatifs);
    };
    return sousEnsemble(tp, tm) || sousEnsemble(tm, tp);
  }
  function appliquerDerniereChance(partie, manche, id, proposition) {
    if (!manche.decouverteEnAttente) throw new Error('Pas de dernière chance en cours');
    manche.decouverteEnAttente = false;
    var points = {};
    var correct = devinerOk(proposition, manche.mot);
    var fin;
    if (correct) {
      ajouterPoints(partie, manche, points, id, 3); /* devine */
      fin = finDeManche(partie, manche, 'imposteurs', points);
    } else {
      decouverte(partie, manche, points);
      fin = verifierFin(partie, manche, points);
    }
    return { correct: correct, points: points, fin: fin };
  }
  function classement(partie) {
    return partie.joueurs.slice().sort(function (a, b) {
      return b.score - a.score || a.nom.localeCompare(b.nom);
    });
  }

  /* ================= Interface passe-téléphone ================= */
  var ecran = null, contenu = null, partie = null, cfg = normaliserConfig({
    nbJoueurs: 4, categorie: 'melange', manches: 3, toursIndices: 2,
    discussion: 60, difficulte: 'normal', secondeChance: true });
  var chronoInt = null, chronoRestant = 0, chronoPause = false;
  var botsIndices = {}; /* index joueur -> niveau Spark */
  function niveauBot(id) {
    return (partie && partie.bots && partie.bots[id]) || null;
  }
  function botReflechit(id, suite) {
    var BOT = global.EMOVIE_BOT_SUPERI;
    var niveau = niveauBot(id) || 'normal';
    montrer('<p class="partie-etape">🤖 ' + esc(nom(id)) + '</p>' +
      '<h2>' + esc(nom(id)) + ' réfléchit…</h2>' +
      bouton('imp-quitter', 'Quitter la partie', true));
    brancherQuitter();
    setTimeout(function () { if (partie) suite(); },
      BOT ? BOT.delai(niveau) : 900);
  }
  /* Indice du bot : civil = indice vague de la banque (jamais le mot) ;
     imposteur = bluff vague nourri des indices déjà écrits. */
  function indiceBot(id, ecrits) {
    var manche = partie.manche;
    var r = revelationPour(partie, manche, id);
    var BOT = global.EMOVIE_BOT_SUPERI;
    if (r && r.mot) {
      var pool = poolMots(manche.categorie);
      var entree = pool.filter(function (m) { return m.mot === r.mot; })[0];
      var dejaDit = (ecrits || []).some(function (e) {
        return e.id === id && entree && e.texte === entree.indice;
      });
      if (entree && entree.indice && !dejaDit &&
          norm(entree.indice).indexOf(norm(manche.mot)) < 0)
        return entree.indice;
      if (dejaDit) return 'Je reste sur la même idée, ' +
        'mais sans en dire plus.';
    }
    if (r && r.indice) return r.indice;
    /* Bluff : jamais recopier l'indice d'un autre (ça dénonce).
       Phrase vague de catégorie, nourrie du thème public. */
    return BOT ? BOT.indiceBot() : 'C’est connu de tout le monde.';
  }
  /* Vote du bot : civil = soupçonne l’indice le moins lié au mot ;
     imposteur = vote un civil au hasard (jamais un complice connu). */
  function voteBot(id, candidats, ecrits) {
    var manche = partie.manche;
    var choix = candidats.filter(function (c) { return c !== id; });
    if (!choix.length) return candidats[0];
    var BOT = global.EMOVIE_BOT_SUPERI;
    var niveau = niveauBot(id) || 'normal';
    var complices = manche.participants.filter(function (x) {
      return x !== id && manche.roles[x] === 'imposteur'; });
    var estImposteur = manche.roles[id] === 'imposteur';
    if (BOT && BOT.cerveau && ecrits && ecrits.length) {
      /* Suspicion graduée : lien avec le mot connu (civil),
         indice creux, copie d'un indice précédent. L'imposteur
         vote le civil le plus suspect pour se fondre, jamais un
         complice ; ex æquo départagés au hasard. */
      var reference = estImposteur ? ''
        : (manche.mot + ' ' + (manche.indice || ''));
      var sauf = [id].concat(estImposteur ? complices : []);
      var probas = BOT.cerveau.suspicions(
        ecrits.filter(function (e) {
          return choix.indexOf(e.id) >= 0; }),
        reference, sauf);
      var cible = BOT.avecBot ? BOT.avecBot(nom(id), function () {
        return BOT.cerveau.voter(niveau, probas); })
        : BOT.cerveau.voter(niveau, probas);
      if (cible != null && choix.indexOf(Number(cible)) >= 0)
        return Number(cible);
      if (cible != null && choix.indexOf(cible) >= 0) return cible;
    }
    var cibles = estImposteur
      ? choix.filter(function (c) { return complices.indexOf(c) < 0; })
      : choix;
    return (cibles.length ? cibles : choix)[
      Math.floor(Math.random() * (cibles.length ? cibles : choix).length)];
  }
  /* Dernière chance : deviner depuis les indices écrits + catégorie. */
  function devineBot(id, ecrits) {
    var manche = partie.manche;
    var BOT = global.EMOVIE_BOT_SUPERI;
    var niveau = niveauBot(id) || 'normal';
    var pool = poolMots(manche.categorie);
    var texte = (ecrits || []).map(function (e) {
      return norm(e.texte); }).join(' ');
    var notes = pool.map(function (m) {
      return { mot: m.mot, score: norm(m.mot + ' ' + m.indice).split(' ')
        .filter(function (w) {
          return w.length > 3 && texte.indexOf(w) >= 0; }).length };
    });
    var meilleurScore = Math.max.apply(null,
      notes.map(function (n) { return n.score; }).concat([0]));
    var meilleurs = notes.filter(function (n) {
      return n.score === meilleurScore; });
    var meilleurMot = meilleurs.length
      ? meilleurs[Math.floor(Math.random() * meilleurs.length)].mot : null;
    if (BOT && Math.random() < BOT.NIVEAUX[niveau].precision &&
        meilleurMot && meilleurScore > 0) return meilleurMot;
    return pool[Math.floor(Math.random() * pool.length)].mot;
  }
  var ecranSecret = null; /* { reprendre: fn } si un secret est affiché */
  try {
    var sauve = JSON.parse(localStorage.getItem('emovie-imposteur-local') || 'null');
    if (sauve) cfg = normaliserConfig(sauve);
  } catch (e) { /* session seule */ }

  function esc(s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;',
        "'": '&#39;' }[c];
    });
  }
  function nom(id) { var j = partie && joueur(partie, id); return j ? j.nom : id; }
  function montrer(html) {
    ecran = document.getElementById('ecran-partie');
    contenu = document.getElementById('partie-contenu');
    if (!ecran || !contenu) return false;
    contenu.innerHTML = html;
    ecran.classList.add('ouvert');
    ecran.scrollTop = 0;
    return true;
  }
  function arreterChrono() {
    if (chronoInt) { clearInterval(chronoInt); chronoInt = null; }
  }
  function fermer() {
    arreterChrono();
    ecranSecret = null;
    partie = null;
    if (ecran) ecran.classList.remove('ouvert');
  }
  function bouton(id, texte, secondaire) {
    return '<button class="btn-partie' + (secondaire ? ' secondaire' : '') +
      '" type="button" id="' + id + '" style="min-height:56px">' + texte + '</button>';
  }
  function brancher(id, fn) {
    var el = document.getElementById(id);
    if (!el) return;
    var fait = false;
    el.addEventListener('click', function () {
      if (fait) return; fait = true; el.disabled = true; fn();
    });
  }
  function brancherQuitter() { brancher('imp-quitter', fermer); }
  /* Si l'écran se verrouille / l'app passe en arrière-plan pendant un
     secret affiché, on revient à l'écran neutre du même joueur. */
  if (typeof document !== 'undefined' && document.addEventListener)
    document.addEventListener('visibilitychange', function () {
      if (document.hidden && ecranSecret) {
        var reprendre = ecranSecret.reprendre;
        ecranSecret = null;
        reprendre();
      }
    });

  function ouvrir() {
    if (typeof document === 'undefined') return;
    partie = null;
    ecranConfig();
  }

  /* ---------- Configuration ---------- */
  function lireNoms() {
    var inputs = contenu ? contenu.querySelectorAll('[data-imp-nom]') : [];
    var noms = cfg.noms.slice();
    inputs.forEach(function (inp) {
      noms[Number(inp.getAttribute('data-imp-nom'))] = inp.value;
    });
    cfg.noms = noms;
  }
  function majCfg(patch) {
    lireNoms();
    Object.keys(patch).forEach(function (k) { cfg[k] = patch[k]; });
    cfg = normaliserConfig(cfg);
    ecranConfig();
  }
  function stepper(id, label, valeur, min, max) {
    return '<div style="display:flex;align-items:center;gap:10px">' +
      '<span style="flex:1;font-weight:800">' + label + '</span>' +
      '<button class="btn-partie secondaire" type="button" data-imp-pas="' + id +
      ':-1" ' + (valeur <= min ? 'disabled' : '') +
      ' style="width:52px;min-height:52px;flex:0 0 auto" aria-label="Moins">−</button>' +
      '<b style="min-width:34px;text-align:center;font-size:20px">' + valeur + '</b>' +
      '<button class="btn-partie secondaire" type="button" data-imp-pas="' + id +
      ':1" ' + (valeur >= max ? 'disabled' : '') +
      ' style="width:52px;min-height:52px;flex:0 0 auto" aria-label="Plus">+</button></div>';
  }
  function choixGrille(attr, options, valeur) {
    return '<div class="choix-partie">' + options.map(function (o) {
      return '<button type="button" data-' + attr + '="' + esc(o[0]) + '"' +
        (o[0] === valeur ? ' class="choisi" aria-pressed="true"' : ' aria-pressed="false"') +
        ' style="min-height:52px;text-align:left">' + o[1] +
        (o[2] ? '<br><small style="font-weight:600;opacity:.85">' + o[2] + '</small>' : '') +
        '</button>';
    }).join('') + '</div>';
  }
  function bascule(id, label, actif, desc) {
    return '<button type="button" data-imp-bascule="' + id + '"' +
      (actif ? ' class="choisi" aria-pressed="true"' : ' aria-pressed="false"') +
      ' style="min-height:52px;text-align:left">' +
      (actif ? '✓ ' : '○ ') + label +
      '<br><small style="font-weight:600;opacity:.85">' + desc + '</small></button>';
  }
  function ecranConfig() {
    arreterChrono(); ecranSecret = null;
    var minJoueurs = cfg.mode === 'double-agent' ? 5 : 3;
    var maxImp = maxImposteurs(cfg.nbJoueurs);
    var nomsHtml = cfg.noms.map(function (n, i) {
      return '<label style="display:flex;align-items:center;gap:10px">' +
        '<span style="font-weight:800;min-width:26px">' + (i + 1) + '.</span>' +
        '<input type="text" data-imp-nom="' + i + '" value="' + esc(n) +
        '" maxlength="20" autocomplete="off" style="flex:1;min-width:0;min-height:52px"' +
        ' aria-label="Nom du joueur ' + (i + 1) + '"></label>';
    }).join('');
    var modes = Object.keys(MODES).map(function (id) {
      return [id, MODES[id].icone + ' ' + MODES[id].nom, MODES[id].desc];
    });
    var cats = Object.keys(BANQUES).map(function (id) {
      return [id, BANQUES[id].icone + ' ' + BANQUES[id].nom];
    }).concat([['melange', '🎲 Mélange']]);
    if (!montrer(
      '<p class="partie-etape">🕵️ Imposteur local · passe le téléphone</p>' +
      '<h2>Qui est l\u2019imposteur ?</h2>' +
      '<p class="partie-note">Un mot secret pour les civils, un bluffeur ' +
      'parmi vous. Indices, discussion, vote secret : démasquez-le !</p>' +
      stepper('nbJoueurs', '👥 Joueurs', cfg.nbJoueurs, minJoueurs, 12) +
      '<div style="display:grid;gap:8px">' + nomsHtml + '</div>' +
      (global.EMOVIE_BOT_SUPERI && cfg.nbJoueurs < 12
        ? '<div class="superi-ajout">' +
          bouton('imp-ajouter-bot', (window.EMOVIE_PHOTO ? EMOVIE_PHOTO.imgSpark() : '🤖') + ' Ajouter Spark (joue tout seul)', true) +
          bouton('imp-ajouter-werd', (window.EMOVIE_PHOTO && EMOVIE_PHOTO.imgWerd ? EMOVIE_PHOTO.imgWerd() : '🕶️') + ' Ajouter Werd (joue tout seul)', true) +
          '<div class="rech-chips" role="group" aria-label="Niveau des bots">' +
          Object.keys(global.EMOVIE_BOT_SUPERI.NIVEAUX).map(function (idN) {
            var n = global.EMOVIE_BOT_SUPERI.NIVEAUX[idN];
            var actif = global.EMOVIE_BOT_SUPERI.choixNiveau() === idN;
            return '<button class="rech-chip' + (actif ? ' actif' : '') +
              '" type="button" data-imp-niveau-bot="' + idN + '">' +
              n.icone + ' ' + n.nom + '</button>';
          }).join('') + '</div></div>'
        : '') +
      stepper('nbImposteurs', '🕵️ Imposteurs', cfg.nbImposteurs,
        cfg.mode === 'double-agent' ? 2 : 1, maxImp) +
      '<p class="partie-note">Maximum ' + maxImp + ' imposteur' +
      (maxImp > 1 ? 's' : '') + ' à ' + cfg.nbJoueurs + ' joueurs.</p>' +
      '<p class="partie-etape">Mode</p>' + choixGrille('imp-mode', modes, cfg.mode) +
      '<p class="partie-etape">Catégorie</p>' + choixGrille('imp-cat', cats, cfg.categorie) +
      stepper('manches', '🏁 Manches', cfg.manches, 1, 10) +
      stepper('toursIndices', '💬 Tours d\u2019indices', cfg.toursIndices, 1, 5) +
      '<p class="partie-etape">Discussion</p>' +
      choixGrille('imp-discussion', DISCUSSIONS.map(function (s) {
        return [String(s), s === 0 ? '♾️ Libre' : '⏱️ ' + s + ' s'];
      }), String(cfg.discussion)) +
      '<p class="partie-etape">Difficulté (aide à l\u2019imposteur)</p>' +
      choixGrille('imp-difficulte', [
        ['facile', '🟢 Facile', 'Catégorie + indice secret'],
        ['normal', '🟡 Normal', 'Catégorie seulement'],
        ['difficile', '🔴 Difficile', 'Aucune aide']
      ], cfg.difficulte) +
      '<div class="choix-partie">' +
      bascule('secondeChance', 'Dernière chance', cfg.secondeChance,
        'L\u2019imposteur éliminé peut deviner le mot pour voler la manche.') +
      bascule('eliminesParlent', 'Les éliminés parlent', cfg.eliminesParlent,
        'Ils donnent encore des indices (mais ne votent plus).') +
      bascule('indicesEcrits', 'Indices écrits', cfg.indicesEcrits,
        'Chacun écrit son indice sur le téléphone au lieu de le dire.') +
      '</div>' +
      bouton('imp-lancer', '▶️ Lancer la partie') +
      bouton('imp-quitter', 'Quitter', true))) return;
    contenu.querySelectorAll('[data-imp-pas]').forEach(function (b) {
      b.addEventListener('click', function () {
        var parts = b.getAttribute('data-imp-pas').split(':');
        var patch = {};
        patch[parts[0]] = cfg[parts[0]] + Number(parts[1]);
        majCfg(patch);
      });
    });
    contenu.querySelectorAll('[data-imp-mode]').forEach(function (b) {
      b.addEventListener('click', function () {
        majCfg({ mode: b.getAttribute('data-imp-mode') });
      });
    });
    contenu.querySelectorAll('[data-imp-cat]').forEach(function (b) {
      b.addEventListener('click', function () {
        majCfg({ categorie: b.getAttribute('data-imp-cat') });
      });
    });
    contenu.querySelectorAll('[data-imp-discussion]').forEach(function (b) {
      b.addEventListener('click', function () {
        majCfg({ discussion: Number(b.getAttribute('data-imp-discussion')) });
      });
    });
    contenu.querySelectorAll('[data-imp-difficulte]').forEach(function (b) {
      b.addEventListener('click', function () {
        majCfg({ difficulte: b.getAttribute('data-imp-difficulte') });
      });
    });
    contenu.querySelectorAll('[data-imp-bascule]').forEach(function (b) {
      b.addEventListener('click', function () {
        var id = b.getAttribute('data-imp-bascule');
        var patch = {}; patch[id] = !cfg[id];
        majCfg(patch);
      });
    });
    contenu.querySelectorAll('[data-imp-niveau-bot]').forEach(function (b) {
      b.addEventListener('click', function () {
        var niveau = b.getAttribute('data-imp-niveau-bot');
        if (global.EMOVIE_BOT_SUPERI)
          global.EMOVIE_BOT_SUPERI.sauverNiveau(niveau);
        Object.keys(botsIndices).forEach(function (i) {
          botsIndices[i] = niveau;
        });
        majCfg({});
      });
    });
    var ajouterBotImp = function (base) {
      lireNoms();
      var nomBot = global.EMOVIE_BOT_SUPERI
        ? global.EMOVIE_BOT_SUPERI.nomLibre(base, cfg.noms) : base;
      cfg.noms[cfg.nbJoueurs] = nomBot;
      botsIndices[cfg.nbJoueurs] = global.EMOVIE_BOT_SUPERI
        ? global.EMOVIE_BOT_SUPERI.choixNiveau() : 'normal';
      majCfg({ nbJoueurs: cfg.nbJoueurs + 1 });
    };
    var btnBot = document.getElementById('imp-ajouter-bot');
    if (btnBot) btnBot.addEventListener('click', function () {
      ajouterBotImp('Spark'); });
    var btnWerd = document.getElementById('imp-ajouter-werd');
    if (btnWerd) btnWerd.addEventListener('click', function () {
      ajouterBotImp('Werd'); });
    brancher('imp-lancer', function () {
      lireNoms();
      cfg = normaliserConfig(cfg);
      try { localStorage.setItem('emovie-imposteur-local', JSON.stringify(cfg)); }
      catch (e) { /* session seule */ }
      partie = creerPartie(cfg);
      partie.bots = {};
      Object.keys(botsIndices).forEach(function (i) {
        if (partie.joueurs[i]) partie.bots[partie.joueurs[i].id] =
          botsIndices[i];
      });
      mancheSuivante();
    });
    brancherQuitter();
  }

  /* ---------- Écrans neutres / secrets ---------- */
  function ecranPasse(id, action, suite) {
    arreterChrono(); ecranSecret = null;
    montrer('<p class="partie-etape">📱 Passe le téléphone à</p>' +
      '<h2 style="font-size:34px">' + esc(nom(id)) + '</h2>' +
      '<p class="partie-note">' + esc(action) +
      ' Les autres ne regardent pas. 👀</p>' +
      bouton('imp-pret', 'Je suis ' + esc(nom(id)) + ', je suis prêt'));
    brancher('imp-pret', suite);
  }
  function mancheSuivante() {
    var manche = demarrerManche(partie);
    var mode = MODES[partie.config.mode];
    montrer('<p class="partie-etape">Manche ' + manche.numero + ' / ' +
      partie.config.manches + ' · ' + mode.icone + ' ' + mode.nom + '</p>' +
      '<h2>Distribution secrète</h2>' +
      (manche.regleChaos
        ? '<p class="partie-note">🌀 Règle chaos : <b>' + esc(manche.regleChaos.nom) +
          '</b> — ' + esc(manche.regleChaos.desc) + '</p>' : '') +
      (manche.reinitialisationSurvie
        ? '<p class="partie-note">💀 Trop peu de survivants : tout le monde revient !</p>'
        : '') +
      '<p class="partie-note">En jeu : ' +
      manche.participants.map(function (id) { return esc(nom(id)); }).join(', ') +
      '.<br>Chacun regarde son rôle en secret, puis masque avant de passer.</p>' +
      bouton('imp-distribuer', '📱 Commencer la distribution') +
      bouton('imp-quitter', 'Quitter la partie', true));
    brancher('imp-distribuer', function () { distribution(0); });
    brancherQuitter();
  }
  function distribution(index) {
    var manche = partie.manche;
    if (index >= manche.participants.length) { indices(true, []); return; }
    var id = manche.participants[index];
    if (niveauBot(id)) {
      botReflechit(id, function () { distribution(index + 1); });
      return;
    }
    ecranPasse(id, 'Regarde ton rôle en secret.', function () {
      var r = revelationPour(partie, manche, id);
      var html;
      if (r.role === 'imposteur') {
        html = '<p class="partie-etape">🤫 Ton rôle secret</p>' +
          '<h2 style="font-size:34px">🕵️ Tu es l\u2019imposteur !</h2>' +
          '<p class="partie-note">Tu ne connais pas le mot. Écoute les ' +
          'indices, bluffe, et ne te fais pas démasquer.</p>' +
          (r.categorie ? '<p class="partie-note">Catégorie : <b>' +
            esc(r.categorie) + '</b></p>' : '') +
          (r.indice ? '<p class="partie-note">🤫 Indice secret : ' +
            esc(r.indice) + '</p>' : '') +
          (r.complices.length ? '<p class="partie-note">👥 Tes complices : <b>' +
            r.complices.map(esc).join(', ') + '</b></p>' : '');
      } else if (r.role === 'civil') {
        html = '<p class="partie-etape">🤫 Ton rôle secret</p>' +
          '<h2 style="font-size:34px">✅ Tu es civil</h2>' +
          '<p class="partie-note">Le mot secret est :</p>' +
          '<h2 style="font-size:36px">' + esc(r.mot) + '</h2>' +
          '<p class="partie-note">Catégorie : ' + esc(r.categorie) +
          '.<br>Donne des indices sans jamais dire le mot !</p>';
      } else { /* aveugle : même format pour tous */
        html = '<p class="partie-etape">🤫 Ton mot secret</p>' +
          '<h2 style="font-size:36px">' + esc(r.mot) + '</h2>' +
          (r.categorie ? '<p class="partie-note">Catégorie : ' +
            esc(r.categorie) + '</p>' : '') +
          (r.indice ? '<p class="partie-note">🤫 Indice : ' + esc(r.indice) + '</p>' : '') +
          '<p class="partie-note">Personne ne sait qui est l\u2019imposteur… ' +
          'peut-être toi ! Donne des indices sans dire ton mot.</p>';
      }
      montrer(html + bouton('imp-masquer',
        index + 1 < manche.participants.length
          ? '🙈 Masquer et passer au suivant' : '🙈 Masquer, on joue !'));
      ecranSecret = { reprendre: function () { distribution(index); } };
      brancher('imp-masquer', function () {
        ecranSecret = null;
        distribution(index + 1);
      });
    });
  }

  /* ---------- Indices ---------- */
  function indicesEcritsHtml(ecrits) {
    if (!ecrits.length) return '';
    return '<div class="choix-partie">' + ecrits.map(function (e) {
      return '<button type="button" disabled style="min-height:52px;text-align:left">' +
        '<b>' + esc(nom(e.id)) + '</b> : ' + esc(e.texte) + '</button>';
    }).join('') + '</div>';
  }
  function indices(premierTour, ecrits) {
    var manche = partie.manche;
    var ordre = ordreIndices(partie, manche);
    var totalTours = premierTour ? manche.toursIndices : 1;
    var pas = function (i, t) {
      if (i >= ordre.length) {
        if (t < totalTours) { pas(0, t + 1); return; }
        discussion(ecrits);
        return;
      }
      var id = ordre[i];
      var regle = manche.regleChaos
        ? '<p class="partie-note">🌀 ' + esc(manche.regleChaos.nom) + ' : ' +
          esc(manche.regleChaos.desc) + '</p>' : '';
      if (partie.config.indicesEcrits) {
        if (niveauBot(id)) {
          botReflechit(id, function () {
            ecrits.push({ id: id, texte: indiceBot(id, ecrits) });
            pas(i + 1, t);
          });
          return;
        }
        ecranPasse(id, 'Écris ton indice en secret.', function () {
          montrer('<p class="partie-etape">💬 Tour ' + t + ' / ' + totalTours +
            ' · ' + esc(nom(id)) + '</p>' +
            '<h2>Écris ton indice</h2>' + regle +
            '<p class="partie-note">Sans écrire le mot secret ! ' +
            'Il sera montré à tout le monde.</p>' +
            '<input type="text" id="imp-indice" maxlength="60" autocomplete="off" ' +
            'placeholder="Ton indice…" style="width:100%;min-height:56px;font-size:18px">' +
            '<p class="partie-note" id="imp-indice-erreur" role="alert"></p>' +
            bouton('imp-indice-ok', '✓ Valider mon indice'));
          ecranSecret = { reprendre: function () { pas(i, t); } };
          var input = document.getElementById('imp-indice');
          if (input) input.focus();
          var validerIndice = function () {
            var texte = input ? input.value.trim() : '';
            var interdit = norm(texte) &&
              (norm(texte).indexOf(norm(manche.mot)) >= 0 ||
               norm(texte).indexOf(norm(manche.motImposteur)) >= 0);
            if (!texte || interdit) {
              var err = document.getElementById('imp-indice-erreur');
              if (err) err.textContent = !texte
                ? 'Écris un indice d\u2019abord.'
                : '⛔ Indice interdit : ne dis pas le mot secret !';
              return; /* bouton toujours actif : nouvel essai possible */
            }
            ecranSecret = null;
            ecrits.push({ id: id, texte: texte });
            pas(i + 1, t);
          };
          var btnIndice = document.getElementById('imp-indice-ok');
          if (btnIndice) btnIndice.addEventListener('click', validerIndice);
        });
        return;
      }
      if (niveauBot(id)) {
        var texteBot = indiceBot(id, ecrits);
        ecrits.push({ id: id, texte: texteBot });
        montrer('<p class="partie-etape">💬 Indices · tour ' + t + ' / ' +
          totalTours + '</p><h2>🤖 ' + esc(nom(id)) + ' dit :</h2>' +
          '<p class="partie-note" style="font-size:22px">« ' +
          esc(texteBot) + ' »</p>' + indicesEcritsHtml(ecrits) +
          bouton('imp-suivant', i + 1 < ordre.length || t < totalTours
            ? '➡️ Indice suivant' : '🗣️ Place à la discussion') +
          bouton('imp-quitter', 'Quitter la partie', true));
        brancher('imp-suivant', function () { pas(i + 1, t); });
        brancherQuitter();
        return;
      }
      montrer('<p class="partie-etape">💬 Indices · tour ' + t + ' / ' + totalTours + '</p>' +
        '<h2>Au tour de ' + esc(nom(id)) + '</h2>' + regle +
        '<p class="partie-note">Donne ton indice à voix haute, ' +
        '<b>sans dire le mot secret</b>. Les autres écoutent. 👂</p>' +
        indicesEcritsHtml(ecrits) +
        bouton('imp-suivant', i + 1 < ordre.length || t < totalTours
          ? '➡️ Indice suivant' : '🗣️ Place à la discussion') +
        bouton('imp-quitter', 'Quitter la partie', true));
      brancher('imp-suivant', function () { pas(i + 1, t); });
      brancherQuitter();
    };
    pas(0, 1);
  }

  /* ---------- Discussion ---------- */
  function discussion(ecrits) {
    var manche = partie.manche;
    var secondes = manche.discussion;
    var elimines = manche.eliminesManche.length
      ? '<p class="partie-note">' +
        manche.eliminesManche.map(function (id) { return esc(nom(id)); }).join(', ') +
        (partie.config.eliminesParlent
          ? ' (éliminé, mais peut encore parler)' : ' (éliminé : silence 🤐)') +
        '</p>' : '';
    montrer('<p class="partie-etape">🗣️ Discussion</p>' +
      '<h2>Qui bluffe ?</h2>' + elimines +
      (manche.regleChaos ? '<p class="partie-note">🌀 ' +
        esc(manche.regleChaos.nom) + ' : ' + esc(manche.regleChaos.desc) + '</p>' : '') +
      indicesEcritsHtml(ecrits) +
      (secondes > 0
        ? '<h2 id="imp-chrono" role="timer" style="font-size:44px;text-align:center">' +
          formatTemps(secondes) + '</h2>' +
          bouton('imp-pause', '⏸️ Pause', true)
        : '<p class="partie-note">Discussion libre, prenez votre temps.</p>') +
      bouton('imp-vote', '🗳️ Passer au vote secret') +
      bouton('imp-quitter', 'Quitter la partie', true));
    brancher('imp-vote', function () { vote(manche.vivants.slice(), null, ecrits); });
    brancherQuitter();
    if (secondes > 0) {
      chronoRestant = secondes; chronoPause = false;
      var pauseBtn = document.getElementById('imp-pause');
      if (pauseBtn) pauseBtn.addEventListener('click', function () {
        chronoPause = !chronoPause;
        pauseBtn.textContent = chronoPause ? '▶️ Reprendre' : '⏸️ Pause';
      });
      arreterChrono();
      chronoInt = setInterval(function () {
        if (chronoPause) return;
        chronoRestant -= 1;
        var el = document.getElementById('imp-chrono');
        if (!el) { arreterChrono(); return; }
        el.textContent = formatTemps(Math.max(0, chronoRestant));
        if (chronoRestant <= 0) {
          arreterChrono();
          el.textContent = '⏰ Temps écoulé !';
        }
      }, 1000);
    }
  }
  function formatTemps(s) {
    return Math.floor(s / 60) + ':' + ('0' + (s % 60)).slice(-2);
  }

  /* ---------- Vote secret ---------- */
  function vote(candidats, revote, ecrits) {
    var manche = partie.manche;
    var votants = manche.vivants.slice();
    var votes = {};
    var pas = function (i) {
      if (i >= votants.length) {
        var res = depouillerVote(votes, candidats);
        if (res.exAequo.length && !revote) {
          montrer('<p class="partie-etape">🗳️ Vote secret</p>' +
            '<h2>Égalité !</h2>' +
            '<p class="partie-note">' +
            res.exAequo.map(function (id) { return esc(nom(id)); }).join(' et ') +
            ' sont à égalité (' + res.max + ' voix). Second vote, ' +
            'seulement entre eux.</p>' +
            bouton('imp-revote', '🗳️ Second vote'));
          brancher('imp-revote', function () { vote(res.exAequo, true, ecrits); });
          return;
        }
        if (res.exAequo.length) {
          montrer('<p class="partie-etape">🗳️ Vote secret</p>' +
            '<h2>Encore égalité !</h2>' +
            '<p class="partie-note">Personne n\u2019est éliminé. ' +
            'Un tour d\u2019indices de plus, puis on revote.</p>' +
            bouton('imp-continuer', '💬 Tour d\u2019indices'));
          brancher('imp-continuer', function () { indices(false, ecrits); });
          return;
        }
        elimination(res, votes, ecrits);
        return;
      }
      var id = votants[i];
      if (niveauBot(id)) {
        botReflechit(id, function () {
          votes[id] = voteBot(id, candidats, ecrits);
          pas(i + 1);
        });
        return;
      }
      ecranPasse(id, 'Vote en secret pour le joueur que tu soupçonnes.',
        function () {
          var choix = candidats.filter(function (c) { return c !== id; });
          montrer('<p class="partie-etape">🗳️ Vote secret · ' + esc(nom(id)) + '</p>' +
            '<h2>Qui est l\u2019imposteur ?</h2>' +
            '<div class="choix-partie">' + choix.map(function (c) {
              return '<button type="button" data-imp-vote="' + c +
                '" style="min-height:56px;text-align:left">🕵️ ' + esc(nom(c)) + '</button>';
            }).join('') + '</div>' +
            '<p class="partie-note">Ton vote reste caché.</p>');
          ecranSecret = { reprendre: function () { pas(i); } };
          contenu.querySelectorAll('[data-imp-vote]').forEach(function (b) {
            b.addEventListener('click', function () {
              if (votes[id]) return;
              votes[id] = b.getAttribute('data-imp-vote');
              ecranSecret = null;
              pas(i + 1);
            });
          });
        });
    };
    pas(0);
  }
  function pointsHtml(points) {
    var ids = Object.keys(points);
    if (!ids.length) return '';
    return '<ul class="classement-partie">' + ids.map(function (id) {
      return '<li><span>' + esc(nom(id)) + '</span><b>+' + points[id] + '</b></li>';
    }).join('') + '</ul>';
  }
  function elimination(res, votes, ecrits) {
    var manche = partie.manche;
    var out = appliquerElimination(partie, manche, res.elimine, votes);
    var roleTexte = out.role === 'imposteur'
      ? '🕵️ C\u2019était un imposteur !' : '😱 C\u2019était un civil innocent !';
    var suite;
    if (out.derniereChance) suite = bouton('imp-suite', '🎲 Dernière chance…');
    else if (out.fin) suite = bouton('imp-suite', '🏁 Résultat de la manche');
    else suite = bouton('imp-suite', '💬 Continuer : tour d\u2019indices');
    montrer('<p class="partie-etape">🗳️ Résultat du vote</p>' +
      '<h2>' + esc(nom(out.elimine)) + ' est éliminé</h2>' +
      '<p class="partie-note">' + roleTexte + ' (' + res.max + ' voix)</p>' +
      pointsHtml(out.points) + suite);
    brancher('imp-suite', function () {
      if (out.derniereChance) derniereChance(out.elimine, ecrits);
      else if (out.fin) finManche();
      else indices(false, ecrits);
    });
  }
  function derniereChance(id, ecrits) {
    var manche = partie.manche;
    if (niveauBot(id)) {
      botReflechit(id, function () {
        var out = appliquerDerniereChance(partie, manche, id,
          devineBot(id, ecrits));
        montrer('<p class="partie-etape">🎲 Dernière chance</p>' +
          '<h2>' + (out.correct
            ? '🎉 ' + esc(nom(id)) + ' a trouvé le mot !'
            : '❌ Raté, ce n’était pas ça.') + '</h2>' +
          pointsHtml(out.points) +
          bouton('imp-suite', out.fin
            ? '🏁 Résultat de la manche' : '💬 Continuer : tour d’indices'));
        brancher('imp-suite', function () {
          if (out.fin) finManche(); else indices(false, ecrits);
        });
      });
      return;
    }
    ecranPasse(id, 'Dernière chance : devine le mot secret pour voler la manche.',
      function () {
        montrer('<p class="partie-etape">🎲 Dernière chance · ' + esc(nom(id)) + '</p>' +
          '<h2>Quel était le mot secret ?</h2>' +
          '<p class="partie-note">Une seule proposition. Si tu trouves, ' +
          'tu voles la manche (+3).</p>' +
          '<input type="text" id="imp-devine" maxlength="60" autocomplete="off" ' +
          'placeholder="Le mot secret…" style="width:100%;min-height:56px;font-size:18px">' +
          bouton('imp-devine-ok', '🎲 Je propose ce mot'));
        ecranSecret = { reprendre: function () { derniereChance(id, ecrits); } };
        var input = document.getElementById('imp-devine');
        if (input) input.focus();
        brancher('imp-devine-ok', function () {
          ecranSecret = null;
          var out = appliquerDerniereChance(partie, manche, id,
            input ? input.value : '');
          montrer('<p class="partie-etape">🎲 Dernière chance</p>' +
            '<h2>' + (out.correct
              ? '🎉 ' + esc(nom(id)) + ' a trouvé le mot !'
              : '❌ Raté, ce n\u2019était pas ça.') + '</h2>' +
            pointsHtml(out.points) +
            bouton('imp-suite', out.fin
              ? '🏁 Résultat de la manche' : '💬 Continuer : tour d\u2019indices'));
          brancher('imp-suite', function () {
            if (out.fin) finManche(); else indices(false, ecrits);
          });
        });
      });
  }

  /* ---------- Fin de manche / partie ---------- */
  function classementHtml() {
    return '<ol class="classement-partie">' + classement(partie).map(function (j, i) {
      return '<li><span>' + (i + 1) + '. ' + esc(j.nom) + '</span>' +
        '<b>' + j.score + ' pts</b></li>';
    }).join('') + '</ol>';
  }
  function finManche() {
    var manche = partie.manche;
    var imposteurs = manche.participants.filter(function (id) {
      return manche.roles[id] === 'imposteur';
    });
    var derniere = partie.mancheNumero >= partie.config.manches;
    montrer('<p class="partie-etape">🏁 Manche ' + manche.numero + ' / ' +
      partie.config.manches + ' terminée</p>' +
      '<h2>' + (manche.gagnant === 'civils'
        ? '✅ Les civils gagnent la manche !'
        : '🕵️ Les imposteurs gagnent la manche !') + '</h2>' +
      '<p class="partie-note">Le mot secret était <b>' + esc(manche.mot) +
      '</b> (' + esc(BANQUES[manche.categorie].nom) + ').<br>' +
      'Imposteur' + (imposteurs.length > 1 ? 's' : '') + ' : ' +
      imposteurs.map(function (id) { return esc(nom(id)); }).join(', ') + '.</p>' +
      '<p class="partie-etape">Points de la manche</p>' +
      pointsHtml(manche.pointsManche) +
      '<p class="partie-etape">Classement général</p>' + classementHtml() +
      (derniere
        ? bouton('imp-final', '🏆 Classement final')
        : bouton('imp-manche-suivante', '▶️ Manche suivante')) +
      bouton('imp-quitter', 'Quitter la partie', true));
    if (derniere) brancher('imp-final', finPartie);
    else brancher('imp-manche-suivante', mancheSuivante);
    brancherQuitter();
  }
  function finPartie() {
    var rang = classement(partie);
    if (!partie._xpCredite) {
      partie._xpCredite = true;
      try {
        var pseudoProfil = global.QIDUEL_SOCIAL && global.QIDUEL_SOCIAL.etat
          ? global.QIDUEL_SOCIAL.etat().profil.pseudo : '';
        var humains = partie.joueurs.filter(function (j) {
          return !(partie.bots && partie.bots[j.id]); });
        var moi = partie.joueurs.find(function (j) {
          return norm(j.nom) === norm(pseudoProfil); }) ||
          (humains.length === 1 ? humains[0] : null);
        if (moi && global.QIDUEL_PROG) {
          var egal = rang.length > 1 && rang[0].score === rang[1].score;
          global.QIDUEL_PROG.finDePartie({
            id: 'imposteur-local-' + (partie._debutXp || Date.now()),
            jeu: 'imposteur', mode: 'local', univers: 'soiree',
            resultat: egal && moi.score === rang[0].score ? 'egalite'
              : moi.score === rang[0].score ? 'victoire' : 'defaite',
            score: moi.score, joueurs: partie.joueurs.length,
            difficulte: Object.values(partie.bots || {})[0] });
        }
      } catch (e) { /* progression jamais bloquante */ }
    }
    var vainqueurs = rang.filter(function (j) { return j.score === rang[0].score; });
    montrer('<p class="partie-etape">🏆 Fin de la partie</p>' +
      '<h2>' + (vainqueurs.length > 1 ? 'Égalité en tête !'
        : '🎉 ' + esc(rang[0].nom) + ' gagne !') + '</h2>' +
      classementHtml() +
      bouton('imp-recommencer', '🔁 Recommencer (mêmes réglages)') +
      bouton('imp-reglages', '⚙️ Modifier les réglages', true) +
      bouton('imp-quitter', 'Quitter', true));
    brancher('imp-recommencer', function () {
      var bots = partie.bots;
      partie = creerPartie(partie.config);
      partie.bots = bots;
      mancheSuivante();
    });
    brancher('imp-reglages', function () { partie = null; ecranConfig(); });
    brancherQuitter();
  }

  var api = {
    ouvrir: ouvrir,
    _test: {
      BANQUES: BANQUES, CATEGORIES: CATEGORIES, MODES: MODES,
      REGLES_CHAOS: REGLES_CHAOS, DISCUSSIONS: DISCUSSIONS,
      normaliserConfig: normaliserConfig, maxImposteurs: maxImposteurs,
      creerPartie: creerPartie, demarrerManche: demarrerManche,
      revelationPour: revelationPour, ordreIndices: ordreIndices,
      depouillerVote: depouillerVote,
      appliquerElimination: appliquerElimination,
      appliquerDerniereChance: appliquerDerniereChance,
      devinerOk: devinerOk, classement: classement, norm: norm
    }
  };
  global.EMOVIE_IMPOSTEUR_LOCAL = { ouvrir: ouvrir };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
})(typeof window !== 'undefined' ? window : globalThis);
