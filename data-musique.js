'use strict';
/* eMovie — pack musique Pop Culture (v83, 2026-12-27).
   Artistes et tubes les plus populaires uniquement, faits simples et
   vérifiés un par un (artiste, tube, année de sortie, pays, genre).
   Aucun extrait audio, aucune image : le blind test reste masqué.
   Questions générées de façon déterministe depuis la table ci-dessous,
   dans les formats des moteurs existants (codes P001–P100, sauf
   M14 image et M15 son, sans droits). */
(function (global) {
  /* [artiste, tube culte, année, pays, genre] */
  var ARTISTES = [
    ['Michael Jackson', 'Thriller', 1982, 'États-Unis', 'Pop'],
    ['Madonna', 'Like a Prayer', 1989, 'États-Unis', 'Pop'],
    ['Beyoncé', 'Crazy in Love', 2003, 'États-Unis', 'R&B'],
    ['Rihanna', 'Umbrella', 2007, 'Barbade', 'Pop'],
    ['Shakira', 'Waka Waka', 2010, 'Colombie', 'Pop'],
    ['Adele', 'Hello', 2015, 'Royaume-Uni', 'Pop'],
    ['Ed Sheeran', 'Shape of You', 2017, 'Royaume-Uni', 'Pop'],
    ['Taylor Swift', 'Shake It Off', 2014, 'États-Unis', 'Pop'],
    ['Bruno Mars', 'Just the Way You Are', 2010, 'États-Unis', 'Pop'],
    ['Justin Bieber', 'Baby', 2010, 'Canada', 'Pop'],
    ['Ariana Grande', '7 Rings', 2019, 'États-Unis', 'Pop'],
    ['Billie Eilish', 'Bad Guy', 2019, 'États-Unis', 'Pop'],
    ['Dua Lipa', 'Levitating', 2020, 'Royaume-Uni', 'Pop'],
    ['The Weeknd', 'Blinding Lights', 2019, 'Canada', 'R&B'],
    ['Drake', "God's Plan", 2018, 'Canada', 'Rap'],
    ['Eminem', 'Lose Yourself', 2002, 'États-Unis', 'Rap'],
    ['Jay-Z', 'Empire State of Mind', 2009, 'États-Unis', 'Rap'],
    ['Soprano', 'Le Coach', 2015, 'France', 'Rap'],
    ['Wyclef Jean', 'Gone Till November', 1997, 'Haïti', 'Rap'],
    ['Bob Marley', 'Three Little Birds', 1977, 'Jamaïque', 'Reggae'],
    ['Sean Paul', 'Temperature', 2006, 'Jamaïque', 'Reggae'],
    ['Shaggy', "It Wasn't Me", 2000, 'Jamaïque', 'Reggae'],
    ['Alpha Blondy', 'Cocody Rock', 1984, "Côte d'Ivoire", 'Reggae'],
    ['Queen', 'Bohemian Rhapsody', 1975, 'Royaume-Uni', 'Rock'],
    ['The Beatles', 'Hey Jude', 1968, 'Royaume-Uni', 'Rock'],
    ['Johnny Hallyday', 'Allumer le feu', 1998, 'France', 'Rock'],
    ['David Bowie', 'Heroes', 1977, 'Royaume-Uni', 'Rock'],
    ['Prince', 'Purple Rain', 1984, 'États-Unis', 'Rock'],
    ['Elvis Presley', 'Jailhouse Rock', 1957, 'États-Unis', 'Rock'],
    ['ABBA', 'Dancing Queen', 1976, 'Suède', 'Pop'],
    ['Daft Punk', 'Get Lucky', 2013, 'France', 'Électro'],
    ['Stromae', 'Alors on danse', 2009, 'Belgique', 'Électro'],
    ['David Guetta', 'Titanium', 2011, 'France', 'Électro'],
    ['Calvin Harris', 'Summer', 2014, 'Royaume-Uni', 'Électro'],
    ['Aya Nakamura', 'Djadja', 2018, 'France', 'R&B'],
    ['Dadju', 'Reine', 2017, 'France', 'R&B'],
    ['Whitney Houston', 'I Will Always Love You', 1992, 'États-Unis', 'R&B'],
    ['Céline Dion', 'My Heart Will Go On', 1997, 'Canada', 'Pop'],
    ['Mariah Carey', 'All I Want for Christmas Is You', 1994, 'États-Unis', 'Pop'],
    ['Elton John', 'Your Song', 1970, 'Royaume-Uni', 'Pop'],
    ['Stevie Wonder', 'Superstition', 1972, 'États-Unis', 'Funk'],
    ['James Brown', 'I Got You (I Feel Good)', 1965, 'États-Unis', 'Funk'],
    ['Earth, Wind & Fire', 'September', 1978, 'États-Unis', 'Funk'],
    ['Aretha Franklin', 'Respect', 1967, 'États-Unis', 'Soul'],
    ['Marvin Gaye', "What's Going On", 1971, 'États-Unis', 'Soul'],
    ['Otis Redding', '(Sittin’ On) The Dock of the Bay', 1968, 'États-Unis', 'Soul'],
    ['Frank Sinatra', 'My Way', 1969, 'États-Unis', 'Jazz'],
    ['Louis Armstrong', 'What a Wonderful World', 1967, 'États-Unis', 'Jazz'],
    ['Nina Simone', 'Feeling Good', 1965, 'États-Unis', 'Jazz'],
    ['Miles Davis', 'So What', 1959, 'États-Unis', 'Jazz'],
    ['BTS', 'Dynamite', 2020, 'Corée du Sud', 'K-pop'],
    ['BLACKPINK', 'How You Like That', 2020, 'Corée du Sud', 'K-pop'],
    ['PSY', 'Gangnam Style', 2012, 'Corée du Sud', 'K-pop'],
    ['TWICE', 'Fancy', 2019, 'Corée du Sud', 'K-pop'],
    ['Bad Bunny', 'Tití Me Preguntó', 2022, 'Porto Rico', 'Reggaeton'],
    ['Daddy Yankee', 'Gasolina', 2004, 'Porto Rico', 'Reggaeton'],
    ['Luis Fonsi', 'Despacito', 2017, 'Porto Rico', 'Reggaeton'],
    ['J Balvin', 'Mi Gente', 2017, 'Colombie', 'Reggaeton'],
    ['Wizkid', 'Essence', 2020, 'Nigéria', 'Afrobeat'],
    ['Burna Boy', 'Last Last', 2022, 'Nigéria', 'Afrobeat'],
    ['Davido', 'Fall', 2017, 'Nigéria', 'Afrobeat'],
    ['Tems', 'Free Mind', 2021, 'Nigéria', 'Afrobeat'],
    ['Jason Derulo', 'Talk Dirty', 2013, 'États-Unis', 'Pop'],
    ['Indochine', "L'Aventurier", 1982, 'France', 'Rock'],
    ['Mylène Farmer', 'Désenchantée', 1991, 'France', 'Pop'],
    ['Jean-Jacques Goldman', 'Je te donne', 1985, 'France', 'Pop'],
  ].map(function (a, i) {
    return { id: 'mus-' + i, nom: a[0], tube: a[1], annee: a[2], pays: a[3], genre: a[4] };
  });

  var DRAPEAUX = {
    'États-Unis': '🇺🇸', 'Barbade': '🇧🇧', 'Colombie': '🇨🇴', 'Royaume-Uni': '🇬🇧',
    'Canada': '🇨🇦', 'Haïti': '🇭🇹', 'Jamaïque': '🇯🇲', "Côte d'Ivoire": '🇨🇮',
    'Suède': '🇸🇪', 'France': '🇫🇷', 'Belgique': '🇧🇪', 'Corée du Sud': '🇰🇷',
    'Porto Rico': '🇵🇷', 'Nigéria': '🇳🇬',
  };
  var EMOJIS_GENRE = {
    'Pop': '🎤✨', 'R&B': '🎙️💜', 'Rap': '🎧🔥', 'Reggae': '🌴☀️', 'Rock': '🎸⚡',
    'Électro': '🎛️🪩', 'Funk': '🕺🎺', 'Soul': '🎷❤️', 'Jazz': '🎺🌙',
    'K-pop': '💖🎀', 'Reggaeton': '🌶️💃', 'Afrobeat': '🥁🌍',
  };

  /* Tirage déterministe : mêmes questions à chaque chargement. */
  function rngSeed(seed) {
    var h = 2166136261, s = String(seed), i;
    for (i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); }
    var a = h >>> 0;
    return function () {
      a |= 0; a = (a + 0x6D2B79F5) | 0;
      var t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }
  function melanger(a, rng) {
    a = a.slice();
    for (var i = a.length - 1; i > 0; i--) {
      var j = Math.floor(rng() * (i + 1)), t = a[i]; a[i] = a[j]; a[j] = t;
    }
    return a;
  }
  function tirer(pool, n, rng, exclure) {
    var out = [], vus = {};
    melanger(pool, rng).forEach(function (x) {
      var cle = typeof x === 'string' ? x : x.nom;
      if (out.length < n && !vus[cle] && cle !== exclure) { vus[cle] = 1; out.push(x); }
    });
    return out;
  }
  function parGenre(g) { return ARTISTES.filter(function (a) { return a.genre === g; }); }
  function parPays(p) { return ARTISTES.filter(function (a) { return a.pays === p; }); }
  var GENRES = Object.keys(EMOJIS_GENRE).filter(function (g) { return parGenre(g).length >= 3; });
  var PAYS = Object.keys(DRAPEAUX).filter(function (p) { return parPays(p).length >= 3; });
  function decennie(a) { return Math.floor(a.annee / 10) * 10; }
  function initiales(nom) {
    return nom.split(/\s+/).map(function (m) { return m[0].toUpperCase() + '.'; }).join(' ');
  }
  function genrePhrase(g) {
    return ({ 'Pop': 'de la pop', 'Soul': 'de la soul', 'K-pop': 'de la K-pop',
      'Électro': "de l'électro", 'Afrobeat': "de l'afrobeat" })[g] || ('du ' + g.toLowerCase());
  }
  function expl(a) { return a.nom + ' — « ' + a.tube + ' » (' + a.annee + ').'; }

  var questions = {};
  function ajouter(code, liste) {
    questions[code] = liste.slice(0, 24).map(function (q, i) {
      q.id = code + '-' + (i + 1); q.code = code;
      if (!q.explication && q._a) q.explication = expl(q._a);
      delete q._a;
      return q;
    });
  }
  function choixArtistes(a, rng) {
    return melanger([a.nom].concat(tirer(ARTISTES, 3, rng, a.nom)
      .map(function (x) { return x.nom; })), rng);
  }

  /* M01 — indices progressifs (P001–P005) */
  [1, 2, 3, 4, 5].forEach(function (v) {
    var rng = rngSeed('P00' + v);
    var liste = tirer(ARTISTES, 24, rng).map(function (a) {
      if (v % 2 === 0) return { _a: a, question: 'Quel est ce tube ? Révèle les indices un par un, ou réponds dès que tu sais.',
        reponse: a.tube, valides: [a.tube],
        indices: ['Genre : ' + a.genre, 'Artiste de : ' + a.pays, 'Sorti en ' + a.annee,
          'Initiale du titre : ' + a.tube[0].toUpperCase(), 'Chanté par : ' + a.nom] };
      return { _a: a, question: 'Qui est cet artiste ? Révèle les indices un par un, ou réponds dès que tu sais.',
        reponse: a.nom, valides: [a.nom],
        indices: ['Genre : ' + a.genre, 'Pays : ' + a.pays, 'Tube culte sorti en ' + a.annee,
          'Initiales : ' + initiales(a.nom), 'Tube culte : « ' + a.tube + ' »'] };
    });
    ajouter('P00' + v, liste);
  });

  /* M02 — QCM éclair (P006–P010) */
  [6, 7, 8, 9, 10].forEach(function (v) {
    var rng = rngSeed('P0' + v);
    var liste = tirer(ARTISTES, 24, rng).map(function (a) {
      if (v === 6) return { _a: a, question: 'Qui chante « ' + a.tube + ' » ?',
        reponse: a.nom, choix: choixArtistes(a, rng) };
      if (v === 7) return { _a: a, question: 'De quel pays vient ' + a.nom + ' ?',
        reponse: a.pays, choix: melanger([a.pays].concat(
          tirer(PAYS.concat(['Japon', 'Brésil', 'Espagne', 'Italie']), 3, rng, a.pays)), rng) };
      if (v === 8) return { _a: a, question: 'Quel est le genre de ' + a.nom + ' ?',
        reponse: a.genre, choix: melanger([a.genre].concat(tirer(GENRES, 3, rng, a.genre)), rng) };
      if (v === 9) return { _a: a, question: 'Quel est le tube culte de ' + a.nom + ' ?',
        reponse: a.tube, choix: melanger([a.tube].concat(tirer(ARTISTES, 3, rng, a.nom)
          .map(function (x) { return x.tube; })), rng) };
      var d = decennie(a);
      return { _a: a, question: '« ' + a.tube + ' » de ' + a.nom + ' est sorti dans quelle décennie ?',
        reponse: 'Années ' + d, choix: melanger(['Années ' + d,
          'Années ' + (d - 10), 'Années ' + (d + 10), 'Années ' + (d + 20)], rng) };
    });
    ajouter('P0' + (v < 10 ? '0' : '') + v, liste);
  });

  /* M03 — vrai ou faux (P011–P015) */
  [11, 12, 13, 14, 15].forEach(function (v) {
    var rng = rngSeed('P0' + v);
    var liste = tirer(ARTISTES, 24, rng).map(function (a, i) {
      var vrai = i % 2 === 0, autre = tirer(ARTISTES, 1, rng, a.nom)[0];
      var texte, fait;
      if (v === 11) { texte = '« ' + a.tube + ' » est chanté par ' + (vrai ? a.nom : autre.nom) + '.';
        fait = '« ' + a.tube + ' » est chanté par ' + a.nom + '.'; }
      else if (v === 12) { texte = a.nom + ' vient de : ' + (vrai ? a.pays : autre.pays) + '.';
        if (!vrai && autre.pays === a.pays) texte = a.nom + ' vient de : Japon.';
        fait = a.nom + ' vient de : ' + a.pays + '.'; }
      else if (v === 13) { texte = a.nom + ' fait ' + genrePhrase(vrai ? a.genre : autre.genre) + '.';
        if (!vrai && autre.genre === a.genre) texte = a.nom + ' fait du classique.';
        fait = a.nom + ' fait ' + genrePhrase(a.genre) + '.'; }
      else if (v === 14) { texte = '« ' + a.tube + ' » est sorti en ' + (vrai ? a.annee : a.annee + 7) + '.';
        fait = '« ' + a.tube + ' » est sorti en ' + a.annee + '.'; }
      else { texte = 'Le tube culte de ' + a.nom + ' est « ' + (vrai ? a.tube : autre.tube) + ' ».';
        fait = 'Le tube culte de ' + a.nom + ' est « ' + a.tube + ' ».'; }
      return { _a: a, question: texte, reponse: vrai ? 'vrai' : 'faux',
        choix: ['vrai', 'faux'], explication: fait };
    });
    ajouter('P0' + v, liste);
  });

  /* M04 — plus ou moins, années (P016–P020) */
  [16, 17, 18, 19, 20].forEach(function (v) {
    var rng = rngSeed('P0' + v), liste = [], garde = 0;
    while (liste.length < 24 && garde++ < 400) {
      var paire = tirer(ARTISTES, 2, rng);
      if (paire[0].annee === paire[1].annee) continue;
      var a = paire[0], b = paire[1];
      liste.push({ _a: b, question: '« ' + a.tube + ' » de ' + a.nom + ' est sorti en ' + a.annee +
          '. « ' + b.tube + ' » de ' + b.nom + ' est-il sorti plus tard ou plus tôt ?',
        reponse: b.annee > a.annee ? 'Plus tard' : 'Plus tôt',
        choix: ['Plus tard', 'Plus tôt'],
        explication: '« ' + b.tube + ' » : ' + b.annee + ' · « ' + a.tube + ' » : ' + a.annee + '.' });
    }
    ajouter('P0' + v, liste);
  });

  /* M05 — nombre le plus proche, année (P021–P025) */
  [21, 22, 23, 24, 25].forEach(function (v) {
    var rng = rngSeed('P0' + v);
    ajouter('P0' + v, tirer(ARTISTES, 24, rng).map(function (a) {
      return { _a: a, question: 'En quelle année est sorti « ' + a.tube + ' » de ' + a.nom + ' ? Tape ton estimation.',
        reponse: a.annee, valeur: a.annee, unite: '',
        explication: '« ' + a.tube + ' » est sorti en ' + a.annee + '.' };
    }));
  });

  /* M06 — l’intrus, genre (P026–P030) */
  [26, 27, 28, 29, 30].forEach(function (v) {
    var rng = rngSeed('P0' + v), liste = [];
    for (var i = 0; i < 24; i++) {
      var g = GENRES[(i + v) % GENRES.length];
      var trois = tirer(parGenre(g), 3, rng);
      var intrus = tirer(ARTISTES.filter(function (a) { return a.genre !== g; }), 1, rng)[0];
      liste.push({ _a: intrus, question: 'Trois de ces artistes font ' + genrePhrase(g) + '. Touche l’intrus.',
        reponse: intrus.nom,
        choix: melanger(trois.map(function (a) { return a.nom; }).concat([intrus.nom]), rng),
        explication: intrus.nom + ' fait ' + genrePhrase(intrus.genre) + ', pas ' + genrePhrase(g) + '.' });
    }
    ajouter('P0' + v, liste);
  });

  /* M07 — frise chronologique (P031–P035) */
  [31, 32, 33, 34, 35].forEach(function (v) {
    var rng = rngSeed('P0' + v), liste = [], garde = 0;
    while (liste.length < 24 && garde++ < 600) {
      var quatre = tirer(ARTISTES, 4, rng);
      var annees = quatre.map(function (a) { return a.annee; });
      if (new Set(annees).size !== 4) continue;
      var ordre = quatre.slice().sort(function (x, y) { return x.annee - y.annee; });
      liste.push({ question: 'Remets ces tubes dans l’ordre de sortie, du plus ancien au plus récent.',
        elements: melanger(quatre.map(function (a) { return '« ' + a.tube + ' »'; }), rng),
        ordre: ordre.map(function (a) { return '« ' + a.tube + ' »'; }),
        reponse: ordre.map(function (a) { return '« ' + a.tube + ' »'; }),
        explication: ordre.map(function (a) { return a.tube + ' (' + a.annee + ')'; }).join(' → ') + '.' });
    }
    ajouter('P0' + v, liste);
  });

  /* M08 — parcours mystère (P036–P040) */
  [36, 37, 38, 39, 40].forEach(function (v) {
    var rng = rngSeed('P0' + v);
    ajouter('P0' + v, tirer(ARTISTES, 24, rng).map(function (a) {
      return { _a: a, question: 'Parcours mystère : ' + a.genre + ' · ' + a.pays +
          ' · tube culte en ' + a.annee + ' · initiales ' + initiales(a.nom) + '. De qui s’agit-il ?',
        reponse: a.nom, choix: choixArtistes(a, rng) };
    }));
  });

  /* M09 — morpion à critères, pays × genre (P041–P045) */
  [41, 42, 43, 44, 45].forEach(function (v) {
    var rng = rngSeed('P0' + v), liste = [], garde = 0;
    while (liste.length < 24 && garde++ < 600) {
      var a = tirer(ARTISTES, 1, rng)[0];
      var valides = ARTISTES.filter(function (x) {
        return x.pays === a.pays && x.genre === a.genre; }).map(function (x) { return x.nom; });
      if (!valides.length) continue;
      liste.push({ _a: a, question: 'Cite un artiste qui fait ' + genrePhrase(a.genre) + ' et vient de ce pays : ' + a.pays + '.',
        reponse: valides, valides: valides });
    }
    ajouter('P0' + v, liste);
  });

  /* M10 — liste à retrouver, 8 artistes (P046–P050) */
  [46, 47, 48, 49, 50].forEach(function (v) {
    var rng = rngSeed('P0' + v), liste = [];
    for (var i = 0; i < 24; i++) {
      var g = GENRES[(i + v) % GENRES.length];
      var pool = parGenre(g);
      var cible = tirer(pool.length >= 8 ? pool : ARTISTES, 8, rng);
      liste.push({ question: pool.length >= 8
          ? 'Retrouve 8 artistes qui font ' + genrePhrase(g) + ', un par un.'
          : 'Retrouve 8 artistes cultes de la sélection, un par un.',
        reponse: cible.map(function (a) { return a.nom; }),
        valides: cible.map(function (a) { return a.nom; }) });
    }
    ajouter('P0' + v, liste);
  });

  /* M11 — liste en rafale (P051–P055) */
  [51, 52, 53, 54, 55].forEach(function (v) {
    var rng = rngSeed('P0' + v), liste = [];
    for (var i = 0; i < 24; i++) {
      if (v % 2 === 0) {
        var p = PAYS[(i + v) % PAYS.length];
        var vp = parPays(p).map(function (a) { return a.nom; });
        liste.push({ question: 'Cite un artiste de ce pays : ' + p + ', sans répéter un nom déjà donné.',
          reponse: vp, valides: vp });
      } else {
        var g = GENRES[(i + v) % GENRES.length];
        var vg = parGenre(g).map(function (a) { return a.nom; });
        liste.push({ question: 'Cite un artiste qui fait ' + genrePhrase(g) + ', sans répéter un nom déjà donné.',
          reponse: vg, valides: vg });
      }
    }
    ajouter('P0' + v, liste);
  });

  /* M12 — la chaîne, même genre (P056–P060) */
  [56, 57, 58, 59, 60].forEach(function (v) {
    var rng = rngSeed('P0' + v);
    ajouter('P0' + v, tirer(ARTISTES, 24, rng).map(function (a) {
      var valides = parGenre(a.genre).filter(function (x) { return x.nom !== a.nom; })
        .map(function (x) { return x.nom; });
      return { _a: a, question: 'Chaîne musique : départ ' + a.nom + ' (' + a.genre +
          '). Cite un autre artiste qui fait ' + genrePhrase(a.genre) + ', sans répéter un nom déjà donné.',
        reponse: valides, valides: valides };
    }));
  });

  /* M13 — de A à Z, lettre imposée (P061–P065) */
  [61, 62, 63, 64, 65].forEach(function (v) {
    var rng = rngSeed('P0' + v), liste = [];
    var lettres = {};
    ARTISTES.forEach(function (a) {
      var l = a.nom.normalize('NFD').replace(/[̀-ͯ]/g, '')[0].toUpperCase();
      (lettres[l] = lettres[l] || []).push(a.nom);
    });
    var bonnes = Object.keys(lettres).filter(function (l) { return lettres[l].length >= 2; });
    for (var i = 0; i < 24; i++) {
      var l = bonnes[(i + v) % bonnes.length];
      liste.push({ question: 'Lettre imposée : ' + l + '. Cite un artiste culte dont le nom commence par ' + l + ', sans répéter.',
        reponse: lettres[l].slice(), valides: lettres[l].slice() });
    }
    ajouter('P0' + v, liste);
  });

  /* M16 — code emojis (P076–P080) */
  [76, 77, 78, 79, 80].forEach(function (v) {
    var rng = rngSeed('P0' + v);
    ajouter('P0' + v, tirer(ARTISTES, 24, rng).map(function (a) {
      return { _a: a, question: 'Code emojis ' + (EMOJIS_GENRE[a.genre] || '🎵') + ' ' +
          (DRAPEAUX[a.pays] || '') + ' · tube culte en ' + a.annee + ' · initiale ' +
          a.nom[0].toUpperCase() + '. Qui est-ce ?',
        reponse: a.nom, choix: choixArtistes(a, rng) };
    }));
  });

  /* M17 — paires artiste ↔ tube (P081–P085) */
  [81, 82, 83, 84, 85].forEach(function (v) {
    var rng = rngSeed('P0' + v), liste = [];
    for (var i = 0; i < 24; i++) {
      var quatre = tirer(ARTISTES, 4, rng);
      var paires = quatre.map(function (a) { return [a.nom, '« ' + a.tube + ' »']; });
      liste.push({ question: 'Associe chaque artiste à son tube culte. Touche deux cartes pour former une paire.',
        reponse: paires, paires: paires });
    }
    ajouter('P0' + v, liste);
  });

  /* M18 — blind ranking, années (P086–P090) */
  [86, 87, 88, 89, 90].forEach(function (v) {
    var rng = rngSeed('P0' + v), liste = [], garde = 0;
    while (liste.length < 24 && garde++ < 600) {
      var cinq = tirer(ARTISTES, 5, rng);
      if (new Set(cinq.map(function (a) { return a.annee; })).size !== 5) continue;
      var ordre = cinq.slice().sort(function (x, y) { return x.annee - y.annee; });
      liste.push({ question: 'Place ces tubes un par un, sans voir la suite, du plus ancien au plus récent.',
        elements: melanger(cinq.map(function (a) { return '« ' + a.tube + ' »'; }), rng),
        ordre: ordre.map(function (a) { return '« ' + a.tube + ' »'; }),
        reponse: ordre.map(function (a) { return '« ' + a.tube + ' »'; }),
        explication: ordre.map(function (a) { return a.tube + ' (' + a.annee + ')'; }).join(' → ') + '.' });
    }
    ajouter('P0' + v, liste);
  });

  /* M19 — draft à budget, valeurs de jeu étiquetées (P091–P095) */
  [91, 92, 93, 94, 95].forEach(function (v) {
    var rng = rngSeed('P0' + v), liste = [];
    for (var i = 0; i < 24; i++) {
      var huit = tirer(ARTISTES, 8, rng);
      var propositions = huit.map(function (a, j) {
        var force = 55 + ((ARTISTES.indexOf(a) * 7 + j * 3) % 45);
        return { nom: a.nom, role: a.genre, poste: 'libre', anime: a.pays,
          force: force, cout: Math.round(force * 0.9) };
      });
      var moinsChers = propositions.slice().sort(function (x, y) { return x.cout - y.cout; }).slice(0, 5);
      var budget = moinsChers.reduce(function (t, x) { return t + x.cout; }, 0) + 40;
      liste.push({ question: 'Compose ton groupe de stars : 5 artistes sous le budget. ' +
          'Force et coût sont des valeurs de jeu étiquetées, pas des chiffres officiels.',
        propositions: propositions, budget: budget, postes: ['libre'],
        exemple: moinsChers.map(function (p) { return p.nom; }),
        reponse: moinsChers.map(function (p) { return p.nom; }) });
    }
    ajouter('P0' + v, liste);
  });

  /* M20 — rôles secrets, mot secret (P096–P100) */
  [96, 97, 98, 99, 100].forEach(function (v) {
    var rng = rngSeed('P' + v);
    ajouter(v === 100 ? 'P100' : 'P0' + v, tirer(ARTISTES, 24, rng).map(function (a) {
      var leurre = tirer(parGenre(a.genre), 1, rng, a.nom)[0] ||
        tirer(ARTISTES, 1, rng, a.nom)[0];
      if (v % 2 === 0) return { _a: a, question: 'Mot secret (tube culte) : tous le connaissent sauf l’imposteur. Discutez si vous voulez, puis votez.',
        reponse: a.tube, motLeurre: leurre.tube,
        choixMots: melanger([a.tube, leurre.tube].concat(
          tirer(ARTISTES, 2, rng, a.nom).map(function (x) { return x.tube; })), rng) };
      return { _a: a, question: 'Mot secret (artiste) : tous le connaissent sauf l’imposteur. Discutez si vous voulez, puis votez.',
        reponse: a.nom, motLeurre: leurre.nom, choixMots: choixArtistes(a, rng) };
    }));
  });

  var variantes = {}, total = 0;
  Object.keys(questions).forEach(function (c) {
    variantes[c] = questions[c].length; total += questions[c].length;
  });

  var pack = {
    meta: { titre: 'eMovie — données musique Pop Culture',
      genereLe: '2026-12-27',
      source: 'Sélection d’artistes et tubes cultes, faits vérifiés un par un le 2026-12-27',
      licence: 'Faits (noms, titres, années) ; aucun extrait audio ni image' },
    comptes: { artistes: ARTISTES.length, questions: total },
    variantes: variantes,
    questions: questions,
    images: {}, credits: {},
    artistes: ARTISTES,
  };
  global.EMOVIE_DATA_MUSIQUE = pack;
  if (typeof module !== 'undefined' && module.exports) module.exports = pack;
})(typeof window !== 'undefined' ? window : globalThis);
