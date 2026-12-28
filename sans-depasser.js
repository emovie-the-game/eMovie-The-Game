'use strict';
/* eMovie — Sans Dépasser ! (v1.0.1)
   Cible annoncée, chacun choisit EN SECRET un seul élément réel dont la
   valeur cachée s'approche de la cible SANS la dépasser. Dépassement = 0.
   Exact = bonus. Distinct des voisins, gardés tels quels :
   - Objectif : draft public de 3 joueurs, total le plus proche (dépasser
     peut encore gagner) — ici 1 élément, secret, dépasser = 0.
   - Le Juste Chiffre : estimation libre secrète + jetons sur les
     estimations — ici on choisit un élément réel, pas un nombre.
   - Duel des Chiffres : la plus grande des deux valeurs — ici une cible
     plafond à approcher par en dessous.
   Données réelles seulement, provenance interne (jamais à l'écran) :
   - Le stade : banques vérifiées d'objectif.js réutilisées telles quelles
     (Goal/Pass/Carton/Matchs/Sélections/Trophées).
   - Pop Culture : durées de films (version cinéma, minutes), épisodes de
     séries/anime terminés, années de tubes (mêmes valeurs vérifiées que
     data-musique.js). Valeurs sûres curatées, séries en cours exclues.
   - Connaissance générale : sommets, fleuves (longueurs environ),
     années d'événements (mêmes valeurs que la banque EVENEMENTS).
   - La soirée : mix des trois univers, avant-dernière manche x2,
     dernière x3. Local 2-6 passe l'appareil ; en ligne bientôt. */
(function (global) {
  function e(nom, meta, valeur) { return { id: nom, nom: nom, meta: meta, valeur: valeur }; }

  var POP = [
    { id: 'pop-durees', nom: 'Durées de films cultes', icone: '🎬',
      unite: 'minutes de film', consigne: 'Choisis le film dont la durée approche la cible sans la dépasser.',
      elements: [
        e('Titanic', 'Film culte', 194), e('Avatar', 'Film culte', 162),
        e('Avengers : Endgame', 'Marvel', 181),
        e('Le Seigneur des Anneaux : Le Retour du roi', 'Fantasy', 201),
        e("Harry Potter à l'école des sorciers", 'Fantasy', 152),
        e('Star Wars : Un nouvel espoir', 'Science-fiction', 121),
        e('Le Roi Lion', 'Animation', 88), e('Toy Story', 'Animation', 81),
        e('Shrek', 'Animation', 90), e('Matrix', 'Science-fiction', 136),
        e('Inception', 'Science-fiction', 148), e('Interstellar', 'Science-fiction', 169),
        e('Joker', 'Drame', 122), e('Parasite', 'Thriller', 132),
        e('Spider-Man : No Way Home', 'Marvel', 148),
        e('La Reine des neiges', 'Animation', 102), e('Coco', 'Animation', 105),
        e('Vaiana', 'Animation', 107), e('Ratatouille', 'Animation', 111),
        e('Les Indestructibles', 'Animation', 115) ] },
    { id: 'pop-episodes', nom: 'Épisodes de séries cultes', icone: '📺',
      unite: 'épisodes au total', consigne: 'Choisis la série dont le nombre d’épisodes approche la cible sans la dépasser.',
      elements: [
        e('Breaking Bad', 'Série', 62), e('Game of Thrones', 'Série', 73),
        e('Friends', 'Série', 236), e('The Office (US)', 'Série', 201),
        e('The Big Bang Theory', 'Série', 279),
        e('How I Met Your Mother', 'Série', 208), e('Prison Break', 'Série', 90),
        e('Lost', 'Série', 121), e('Peaky Blinders', 'Série', 36),
        e('La Casa de Papel', 'Série', 41), e('Chernobyl', 'Mini-série', 5),
        e('Death Note', 'Animé', 37),
        e('Fullmetal Alchemist : Brotherhood', 'Animé', 64),
        e('Cowboy Bebop', 'Animé', 26), e('Neon Genesis Evangelion', 'Animé', 26),
        e('Dragon Ball Z', 'Animé', 291), e('Naruto', 'Animé', 220),
        e('Hunter x Hunter (2011)', 'Animé', 148) ] },
    { id: 'pop-annees', nom: 'Années de tubes cultes', icone: '🎵',
      unite: 'année de sortie du tube', consigne: 'Choisis le tube sorti au plus près de l’année cible, sans la dépasser.',
      elements: [
        e('Thriller — Michael Jackson', 'Tube culte', 1982),
        e('Like a Prayer — Madonna', 'Tube culte', 1989),
        e('Crazy in Love — Beyoncé', 'Tube culte', 2003),
        e('Umbrella — Rihanna', 'Tube culte', 2007),
        e('Waka Waka — Shakira', 'Tube culte', 2010),
        e('Hello — Adele', 'Tube culte', 2015),
        e('Shape of You — Ed Sheeran', 'Tube culte', 2017),
        e('Shake It Off — Taylor Swift', 'Tube culte', 2014),
        e('Just the Way You Are — Bruno Mars', 'Tube culte', 2010),
        e('Baby — Justin Bieber', 'Tube culte', 2010),
        e('7 Rings — Ariana Grande', 'Tube culte', 2019),
        e('Bad Guy — Billie Eilish', 'Tube culte', 2019),
        e('Levitating — Dua Lipa', 'Tube culte', 2020),
        e('Blinding Lights — The Weeknd', 'Tube culte', 2019),
        e("God's Plan — Drake", 'Tube culte', 2018),
        e('Lose Yourself — Eminem', 'Tube culte', 2002),
        e('Three Little Birds — Bob Marley', 'Tube culte', 1977),
        e('Temperature — Sean Paul', 'Tube culte', 2006),
        e('Bohemian Rhapsody — Queen', 'Tube culte', 1975),
        e('Hey Jude — The Beatles', 'Tube culte', 1968),
        e('Allumer le feu — Johnny Hallyday', 'Tube culte', 1998),
        e('Heroes — David Bowie', 'Tube culte', 1977),
        e('Purple Rain — Prince', 'Tube culte', 1984),
        e('Jailhouse Rock — Elvis Presley', 'Tube culte', 1957),
        e('Dancing Queen — ABBA', 'Tube culte', 1976),
        e('Get Lucky — Daft Punk', 'Tube culte', 2013),
        e('Alors on danse — Stromae', 'Tube culte', 2009),
        e('Titanium — David Guetta', 'Tube culte', 2011),
        e('Djadja — Aya Nakamura', 'Tube culte', 2018),
        e('Reine — Dadju', 'Tube culte', 2017) ] }
  ];
  var CG = [
    { id: 'cg-sommets', nom: 'Hauteurs de sommets', icone: '🏔️',
      unite: 'mètres d’altitude', consigne: 'Choisis le sommet dont la hauteur approche la cible sans la dépasser.',
      elements: [
        e('Everest', 'Himalaya', 8849), e('Aconcagua', 'Andes', 6961),
        e('Denali', 'Alaska', 6190), e('Kilimandjaro', 'Tanzanie', 5895),
        e('Elbrouz', 'Caucase', 5642), e('Mont Kenya', 'Kenya', 5199),
        e('Vinson', 'Antarctique', 4892), e('Mont Blanc', 'Alpes', 4808),
        e('Mont Fuji', 'Japon', 3776), e('Mont Kosciuszko', 'Australie', 2228),
        e('Mont Cameroun', 'Cameroun', 4040), e('Toubkal', 'Maroc', 4167) ] },
    { id: 'cg-fleuves', nom: 'Longueurs de fleuves', icone: '🌊',
      unite: 'km de longueur (environ)', consigne: 'Choisis le fleuve dont la longueur approche la cible sans la dépasser.',
      elements: [
        e('Nil', 'Afrique', 6650), e('Amazone', 'Amérique du Sud', 6400),
        e('Yangtsé', 'Asie', 6300), e('Congo', 'Afrique', 4700),
        e('Mékong', 'Asie', 4350), e('Niger', 'Afrique', 4200),
        e('Mississippi', 'Amérique du Nord', 3730), e('Volga', 'Europe', 3530),
        e('Danube', 'Europe', 2850), e('Gange', 'Asie', 2525),
        e('Paraná', 'Amérique du Sud', 4880), e('Léna', 'Sibérie', 4400) ] },
    { id: 'cg-annees', nom: 'Années d’événements', icone: '🗓️',
      unite: 'année de l’événement', consigne: 'Choisis l’événement arrivé au plus près de l’année cible, sans la dépasser.',
      elements: [
        e('Premier pas sur la Lune', 'Histoire', 1969),
        e('Chute du mur de Berlin', 'Histoire', 1989),
        e('Fin de la Seconde Guerre mondiale', 'Histoire', 1945),
        e('Premier vol des frères Wright', 'Histoire', 1903),
        e('Prise de la Bastille', 'Histoire', 1789),
        e('Indépendance d’Haïti', 'Histoire', 1804),
        e('Première Coupe du monde de football', 'Histoire', 1930),
        e('Premier iPhone', 'Histoire', 2007),
        e('Découverte de la pénicilline', 'Histoire', 1928),
        e('Premier satellite Spoutnik', 'Histoire', 1957),
        e('Ouverture du canal de Suez', 'Histoire', 1869),
        e('Création de l’ONU', 'Histoire', 1945),
        e('Première ascension de l’Everest', 'Histoire', 1953),
        e('Lancement de Facebook', 'Histoire', 2004),
        e('Arrivée de Christophe Colomb aux Amériques', 'Histoire', 1492),
        e('Chute de Constantinople', 'Histoire', 1453),
        e('Début de la Première Guerre mondiale', 'Histoire', 1914),
        e('Premier homme dans l’espace', 'Histoire', 1961) ] }
  ];

  function categoriesStade() {
    var O = global.EMOVIE_OBJECTIF ||
      (typeof require !== 'undefined' ? require('./objectif.js') : null);
    if (!O) return [];
    return O.ORDRE.map(function (id) {
      var v = O.VARIANTES[id];
      return { id: 'stade-' + id, nom: v.nom.replace('Objectif ', 'Sans Dépasser — '),
        icone: v.icone, unite: v.unite,
        consigne: 'Choisis le joueur dont la valeur approche la cible sans la dépasser.',
        elements: v.joueurs };
    });
  }
  function categories(variante) {
    if (variante === 'stade') return categoriesStade();
    if (variante === 'pop') return POP;
    if (variante === 'connaissance') return CG;
    if (variante === 'soiree') return categoriesStade().concat(POP, CG);
    return [];
  }

  function rngSeed(seed) { var h = 2166136261, s = String(seed == null ? Date.now() : seed), i;
    for (i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); }
    var a = h >>> 0; return function () { a |= 0; a = a + 0x6D2B79F5 | 0;
      var t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t;
      return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
  function melanger(a, rng) { a = a.slice(); for (var i = a.length - 1; i > 0; i--) {
    var k = Math.floor(rng() * (i + 1)), t = a[i]; a[i] = a[k]; a[k] = t; } return a; }

  /* Barème : dépassement 0 ; exact 150 (bonus) ; sinon proximité relative. */
  function pointsPour(cible, valeur) {
    if (valeur > cible) return 0;
    if (valeur === cible) return 150;
    var r = (cible - valeur) / Math.abs(cible || 1);
    if (r <= 0.02) return 120;
    if (r <= 0.05) return 100;
    if (r <= 0.10) return 80;
    if (r <= 0.20) return 50;
    if (r <= 0.40) return 25;
    return 10;
  }
  function multiplicateur(s) {
    if (s.variante !== 'soiree') return 1;
    if (s.manche >= s.manchesTotal) return 3;
    if (s.manche === s.manchesTotal - 1) return 2;
    return 1;
  }

  function nouvelleManche(s) {
    var cats = categories(s.variante);
    if (!cats.length) throw new Error('Banque indisponible.');
    /* Évite de répéter la même catégorie deux manches de suite si possible. */
    var pool = cats.length > 1
      ? cats.filter(function (c) { return c.id !== s._derniereCategorie; }) : cats;
    var cat = pool[Math.floor(s.rng() * pool.length)];
    s._derniereCategorie = cat.id;
    /* Cible = valeur réelle d'un élément tiré : l'exact est toujours
       atteignable, jamais un nombre impossible. */
    var exact = cat.elements[Math.floor(s.rng() * cat.elements.length)];
    s.categorie = cat;
    s.cible = exact.valeur;
    var autres = melanger(cat.elements.filter(function (x) { return x.id !== exact.id; }), s.rng);
    s.propositions = melanger([exact].concat(autres.slice(0, 11)), s.rng);
    s.choix = s.joueurs.map(function () { return null; });
    s.tour = 0;
    s.phase = 'choix';
    s.dernier = null;
    s.multiplicateur = multiplicateur(s);
  }
  function creer(opts) {
    opts = opts || {};
    var joueurs = (opts.joueurs || []).map(function (n) { return String(n || '').trim(); }).filter(Boolean);
    if (joueurs.length < 2 || joueurs.length > 6) throw new Error('Il faut 2 à 6 joueurs.');
    var variante = ['stade', 'pop', 'connaissance', 'soiree'].indexOf(opts.variante) >= 0
      ? opts.variante : 'soiree';
    var total = Math.max(1, Math.min(10, Number(opts.manches) || 6));
    var s = { joueurs: joueurs, variante: variante, points: joueurs.map(function () { return 0; }),
      manche: 1, manchesTotal: total, rng: rngSeed(opts.seed), phase: 'choix', verdict: null };
    nouvelleManche(s);
    return s;
  }
  function choisir(s, joueur, id) {
    if (s.phase !== 'choix') throw new Error('Manche terminée.');
    if (joueur !== s.tour) throw new Error('Ce n’est pas ton tour.');
    var x = s.propositions.filter(function (y) { return y.id === id; })[0];
    if (!x) throw new Error('Élément inconnu.');
    /* Choix secret simultané : le même élément peut être choisi par
       plusieurs joueurs, aucun avantage au premier. */
    s.choix[joueur] = x;
    if (s.tour >= s.joueurs.length - 1) reveler(s);
    else s.tour++;
    return s;
  }
  function reveler(s) {
    var mult = s.multiplicateur;
    var lignes = s.joueurs.map(function (nom, j) {
      var x = s.choix[j];
      var depasse = x.valeur > s.cible;
      var base = pointsPour(s.cible, x.valeur);
      return { joueur: j, nom: nom, element: x, valeur: x.valeur,
        ecart: s.cible - x.valeur, depasse: depasse, exact: x.valeur === s.cible,
        points: base * mult };
    });
    lignes.forEach(function (l) { s.points[l.joueur] += l.points; });
    s.dernier = { cible: s.cible, multiplicateur: mult, lignes: lignes };
    if (s.manche >= s.manchesTotal) {
      s.phase = 'fini';
      var max = Math.max.apply(null, s.points);
      var gagnants = s.joueurs.filter(function (_, j) { return s.points[j] === max; });
      s.verdict = { gagnants: gagnants, egalite: gagnants.length > 1,
        texte: gagnants.length > 1
          ? 'Égalité : ' + gagnants.join(' et ') + ' — ' + max + ' pts !'
          : gagnants[0] + ' gagne avec ' + max + ' pts !' };
    } else s.phase = 'reveal';
  }
  function mancheSuivante(s) {
    if (s.phase !== 'reveal') throw new Error('Pas de manche suivante maintenant.');
    s.manche++; nouvelleManche(s); return s;
  }
  var api = { POP: POP, CG: CG, categories: categories, creer: creer,
    choisir: choisir, mancheSuivante: mancheSuivante, pointsPour: pointsPour };
  global.EMOVIE_SANS_DEPASSER = api;
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
})(typeof window !== 'undefined' ? window : globalThis);
