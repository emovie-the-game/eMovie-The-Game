'use strict';
/* eMovie — Compose ton Trio / Five / XI.
   Un seul moteur configurable, trois entrées joueur. Données : base
   football vérifiée existante (football.js). Force et coût sont des
   valeurs de jeu eMovie étiquetées, jamais des notes officielles ni
   des valeurs marchandes. Aucune statistique inventée. */
(function (global) {
  var TJ = global.EMOVIE_TEXTE_JOUEUR || (typeof require !== 'undefined' ? require('./texte-joueur.js') : null);
  function texteJoueur(x) { return TJ ? TJ.nettoyer(x) : x; }
  function norm(s) { return String(s == null ? '' : s).toLowerCase().normalize('NFD')
    .replace(/[̀-ͯ]/g, '').replace(/[^a-z0-9 ]/g, ' ').replace(/\s+/g, ' ').trim(); }
  function clamp(v, a, b) { return Math.max(a, Math.min(b, v)); }
  function rngSeed(seed) { var h = 2166136261, s = String(seed == null ? Date.now() : seed), i;
    for (i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); }
    var a = h >>> 0; return function () { a |= 0; a = a + 0x6D2B79F5 | 0;
      var t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t;
      return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
  function melanger(a, rng) { a = a.slice(); for (var i = a.length - 1; i > 0; i--) {
    var j = Math.floor(rng() * (i + 1)), t = a[i]; a[i] = a[j]; a[j] = t; } return a; }

  var MODES = [
    { id: 'encheres', nom: 'Enchères visibles', aide: 'Un nom apparaît. Enchère libre dès 0 M€, même négative si le joueur est pété. On ne passe pas : surenchéris, accepte, ou joue ton joker.' },
    { id: 'choix-force', nom: 'Choix forcé', aide: 'Un premier joueur, un mystère. Tu choisis le premier ou le mystère, l’autre reçoit automatiquement celui qui reste.' },
    { id: 'aveugle', nom: 'À l’aveugle', aide: 'Trois profils cachés par slot : indices poste, nationalité, âge et championnat. Tu choisis, puis le nom se révèle.' },
    { id: 'draft', nom: 'Duel draft croisé', aide: 'Pool commun visible. Ordre serpent : J1, J2, J2, J1… Un joueur pris disparaît pour l’autre.' },
    { id: 'budget', nom: 'Budget-Cap', aide: 'Pool visible, plafond de points de jeu. Chaque choix affiche son coût et ce qu’il te reste.' },
    { id: 'theme', nom: 'Thème-Prime', aide: 'Un thème donne une prime de notation à chaque joueur qui le respecte.' },
    { id: 'joker', nom: 'Joker imposé', aide: 'Un joueur imposé différent par composition, puis tu complètes autour de lui.' },
  ];
  var CRITERES = [
    { id: 'coherence', nom: 'Cohérence tactique' },
    { id: 'niveau', nom: 'Niveau brut' },
    { id: 'vote', nom: 'Vote public' },
    { id: 'duel', nom: 'Duel direct' },
  ];
  var THEMES = [
    { id: 'ligue', nom: 'Même championnat', aide: 'Prime si tes joueurs partagent le championnat de ton premier choix.' },
    { id: 'nationalite', nom: 'Même nationalité', aide: 'Prime si tes joueurs partagent la nationalité de ton premier choix.' },
    { id: 'jeunesse', nom: 'Jeunesse', aide: 'Prime pour chaque joueur de 23 ans ou moins dans la base.' },
    { id: 'experience', nom: 'Expérience', aide: 'Prime pour chaque joueur de 30 ans ou plus, légendes comprises.' },
  ];
  var LIGNES = { GB: 'Gardiens', DG: 'Défense', DC: 'Défense', DD: 'Défense',
    MDF: 'Milieu', MC: 'Milieu', MO: 'Milieu', MG: 'Milieu', MD: 'Milieu',
    AG: 'Attaque', AD: 'Attaque', SA: 'Attaque', BU: 'Attaque' };
  var LIGUES = { english: 'Angleterre', spanish: 'Espagne', italian: 'Italie',
    german: 'Allemagne', ligue1: 'France (Ligue 1)', portugal: 'Portugal',
    eredivisie: 'Pays-Bas', scotland: 'Écosse', belgium: 'Belgique',
    turkey: 'Turquie', brazil: 'Brésil', argentina: 'Argentine',
    american: 'États-Unis / Canada', japan: 'Japon', korea: 'Corée du Sud' };

  function construirePool(F) {
    if (!F || !F.JOUEURS) throw new Error('Base football non chargée');
    var clubs = {}; (F.CLUBS || []).forEach(function (c) { clubs[c.id] = c; });
    var portraits = {};
    ((global.EMOVIE_VISUELS_DATA || {}).joueurs || []).forEach(function (j, i) { portraits[j[0]] = i; });
    var pool = F.JOUEURS.filter(function (j) { return j.nom && j.club && clubs[j.club]; }).map(function (j) {
      var club = clubs[j.club];
      var force = clamp(Math.round((club.force || 3) * 13 +
        (j.age >= 24 && j.age <= 30 ? 18 : 8) + ((j.numero || 0) % 7)), 35, 99);
      var ligueId = String(j.championnat || '').replace(/^ligue-/, '');
      return { id: j.id, label: j.nom, poste: j.poste, posteLabel: j.posteLabel || j.poste,
        ligne: LIGNES[j.poste] || 'Milieu', club: club.nom, ligue: LIGUES[ligueId] || club.pays || '—',
        nationalite: j.nationalite || '—', age: j.age || null, epoque: 'actuel',
        forceJeu: force, cout: Math.round(force * 1.2),
        imageAtlas: portraits[j.nom] != null ? portraits[j.nom] : null,
        imageV48: (global.EMOVIE_FOOT_PORTRAITS_V48 || {}).map ? global.EMOVIE_FOOT_PORTRAITS_V48.map[j.id] || null : null,
        indicesCourts: [j.nationalite || 'Nationalité non précisée', LIGUES[ligueId] || club.pays || 'Championnat non précisé'],
        socle5: LIGNES[j.poste] === 'Défense',
        socle3: ['Défense', 'Milieu', 'Gardiens'].indexOf(LIGNES[j.poste]) >= 0, _norm: norm(j.nom + ' ' + club.nom + ' ' + (j.posteLabel || j.poste)) };
    });
    (F.LEGENDES || []).forEach(function (j) {
      pool.push({ id: j.id, label: j.nom, poste: j.poste,
        posteLabel: (F.POSTES || []).filter(function (p) { return p.code === j.poste; })
          .map(function (p) { return p.label; })[0] || j.poste,
        ligne: LIGNES[j.poste] || 'Milieu',
        club: (j.clubsHistoriques || ['Légende'])[0] + ' (historique)',
        ligue: 'Légendes', nationalite: j.nationalite || '—', age: null,
        epoque: 'legende', periode: j.epoque, palmares: j.palmares,
        forceJeu: j.herosNational ? 84 : 90, cout: j.herosNational ? 65 : 75, herosNational: !!j.herosNational, imageAtlas: portraits[j.nom] != null ? portraits[j.nom] : null,
        imageV48: (global.EMOVIE_FOOT_PORTRAITS_V48 || {}).map ? global.EMOVIE_FOOT_PORTRAITS_V48.map[j.id] || null : null,
        indicesCourts: [j.nationalite || 'Nationalité non précisée', j.epoque || 'Légende'],
        socle5: LIGNES[j.poste] === 'Défense',
        socle3: ['Défense', 'Milieu', 'Gardiens'].indexOf(LIGNES[j.poste]) >= 0, _norm: norm(j.nom + ' ' + (j.clubsHistoriques || [''])[0] + ' ' + j.poste) });
    });
    return pool;
  }

  var THEMES_PAR_UNIVERS = {
    football: THEMES,
    anime: [
      { id: 'groupe', nom: 'Même œuvre', aide: 'Prime si tes personnages viennent de la même œuvre que ton premier choix.' },
      { id: 'categorie', nom: 'Même genre', aide: 'Prime si tes personnages partagent le genre de ton premier choix.' },
      { id: 'heros', nom: 'Que des héros', aide: 'Prime pour chaque personnage principal.' },
      { id: 'soutien', nom: 'Force du soutien', aide: 'Prime pour chaque personnage secondaire ou antagoniste.' },
    ],
    cinema: [
      { id: 'nationalite', nom: 'Même nationalité', aide: 'Prime si tes acteurs partagent la nationalité de ton premier choix.' },
      { id: 'poste', nom: 'Même poste de braquage', aide: 'Prime si tes acteurs partagent le poste de ton premier choix.' },
      { id: 'experience', nom: 'Expérience', aide: 'Prime pour chaque acteur né avant 1975 dans la base.' },
      { id: 'jeunesse', nom: 'Nouvelle génération', aide: 'Prime pour chaque acteur né en 1990 ou après dans la base.' },
    ],
    /* v78 fusion : thèmes génériques films/séries/animés cultes. */
    culture: [
      { id: 'groupe', nom: 'Même œuvre ou saga', aide: 'Prime si tes noms viennent de la même œuvre que ton premier choix.' },
      { id: 'categorie', nom: 'Même genre ou rôle', aide: 'Prime si tes noms partagent le genre ou le rôle de ton premier choix.' },
      { id: 'heros', nom: 'Que des héros', aide: 'Prime pour chaque héros ou personnage principal.' },
      { id: 'soutien', nom: 'Force du soutien', aide: 'Prime pour chaque soutien, antagoniste ou spécialiste.' },
    ],
  };
  function hashNom(nom) { var h = 0; for (var i = 0; i < nom.length; i++) h = (h * 31 + nom.charCodeAt(i)) >>> 0; return h; }
  function construirePoolAnime(pack) {
    if (!pack || !pack.questions) throw new Error('Base anime non chargée');
    var genres = {};
    (pack.questions.A002 || []).forEach(function (q) {
      var g = (q.indices || []).filter(function (i) { return i.indexOf('Genres :') === 0; })[0];
      if (g) genres[q.reponse] = g.replace('Genres : ', '').split(',')[0].trim();
    });
    var parNom = {}, imagesParNom = {};
    Object.keys(pack.questions || {}).forEach(function (code) {
      (pack.questions[code] || []).forEach(function (q) {
        if (q.image && typeof q.reponse === 'string') imagesParNom[q.reponse] = q.image; }); });
    function ajouter(nom, oeuvre, ligne, force) {
      if (!nom || parNom[nom]) { if (parNom[nom] && ligne) parNom[nom].ligne = ligne; return; }
      var f = force || 68 + hashNom(nom) % 18;
      parNom[nom] = { id: 'anime-' + norm(nom).replace(/ /g, '-'), label: nom,
        poste: ligne || 'personnage',
        posteLabel: ligne === 'principal' ? 'Personnage principal'
          : ligne === 'secondaire' ? 'Personnage secondaire'
          : ligne === 'antagoniste' ? 'Antagoniste' : 'Personnage',
        ligne: ligne || 'personnage', club: oeuvre || 'Anime du lot',
        ligue: genres[oeuvre] || 'Genre non précisé', nationalite: '—', age: null,
        epoque: 'actuel', forceJeu: Math.round(f), cout: Math.round(f * 1.1),
        image: imagesParNom[nom] || null, indicesCourts: [oeuvre || 'Anime', genres[oeuvre] || 'Genre non précisé'],
        socle5: ligne !== 'principal', socle3: ligne !== 'principal',
        _norm: norm(nom + ' ' + (oeuvre || '') + ' ' + (ligne || '')) };
    }
    (pack.questions.A091 || []).forEach(function (q) {
      (q.propositions || []).forEach(function (p) {
        ajouter(p.nom, p.anime, p.ligne, p.force * 10); });
    });
    (pack.questions.A003 || []).forEach(function (q) {
      var m = String(q.explication || '').match(/présent dans ([^.]+)/);
      ajouter(q.reponse, m ? m[1].replace(/ \(Wikidata.*$/, '') : null, 'antagoniste', 88);
    });
    (pack.questions.A046 || []).forEach(function (q) {
      var m = String(q.question || '').match(/personnages de (.+)\./);
      (q.reponse || []).forEach(function (nom) { ajouter(nom, m ? m[1] : null, null, null); });
    });
    var packImg = global.EMOVIE_ANIME_IMAGES_V48;
    return Object.keys(parNom).map(function (k) { var e = parNom[k];
      if (packImg && packImg.images) { var cle = norm(e.label) + '|' + norm(e.club);
        var chemin = (packImg.parNomOeuvre || {})[cle];
        if (!chemin) { var prefixe = norm(e.label) + '|';
          Object.keys(packImg.parNomOeuvre || {}).some(function (c) {
            if (c.indexOf(prefixe) === 0) { chemin = packImg.parNomOeuvre[c]; return true; } return false; }); }
        if (chemin && packImg.images[chemin]) e.imageSrc = packImg.images[chemin]; }
      return e; });
  }
  function construirePoolCinema(pack) {
    if (!pack || !pack.questions) throw new Error('Base cinéma non chargée');
    var infos = {};
    (pack.questions.C001 || []).forEach(function (q) {
      var nat = (q.indices || []).filter(function (i) { return i.indexOf('Nationalité :') === 0; })[0];
      var nai = (q.indices || []).filter(function (i) { return i.indexOf('Naissance :') === 0; })[0];
      infos[q.reponse] = { nationalite: nat ? nat.replace('Nationalité : ', '') : '—',
        naissance: nai ? Number(nai.replace('Naissance : ', '')) : null };
    });
    var parNom = {}, imagesParNom = {};
    Object.keys(pack.questions || {}).forEach(function (code) {
      (pack.questions[code] || []).forEach(function (q) {
        if (q.image && typeof q.reponse === 'string') imagesParNom[q.reponse] = q.image; }); });
    (pack.questions.C091 || []).forEach(function (q) {
      (q.elements || []).forEach(function (p) {
        if (!p.nom || parNom[p.nom]) return;
        var info = infos[p.nom] || {};
        parNom[p.nom] = { id: 'cinema-' + norm(p.nom).replace(/ /g, '-'), label: p.nom,
          poste: p.poste, posteLabel: 'Poste de braquage : ' + p.poste,
          ligne: p.poste, club: p.poste, ligue: info.nationalite || 'Nationalité non précisée',
          nationalite: info.nationalite || '—',
          age: info.naissance ? 2026 - info.naissance : null, naissance: info.naissance || null,
          epoque: 'actuel', forceJeu: Math.round(p.force), cout: Math.round(p.cout * 2),
          image: imagesParNom[p.nom] || null, indicesCourts: [p.poste, info.nationalite || 'Cinéma'],
          socle5: ['spécialiste', 'pilote', 'négociateur'].indexOf(p.poste) >= 0,
          socle3: ['spécialiste', 'pilote', 'négociateur'].indexOf(p.poste) >= 0,
          _norm: norm(p.nom + ' ' + p.poste + ' ' + (info.nationalite || '')) };
      });
    });
    var packImgC = global.EMOVIE_IMAGES_CINEMA_V48;
    return Object.keys(parNom).map(function (k) { var e = parNom[k];
      if (packImgC && packImgC.parNom && packImgC.parNom[e.label])
        e.imageSrc = packImgC.images[packImgC.parNom[e.label]];
      else if (pack && pack.images && pack.credits) Object.keys(pack.credits).some(function (c) {
        if (pack.credits[c].nom === e.label && pack.images[c]) { e.imageSrc = pack.images[c]; return true; }
        return false; });
      return e; });
  }
  function construirePoolUnivers(univers, sources) {
    sources = sources || {};
    if (univers === 'anime') return construirePoolAnime(sources.anime || global.EMOVIE_DATA_ANIME);
    if (univers === 'cinema') return construirePoolCinema(sources.cinema || global.EMOVIE_DATA_CINEMA);
    if (univers === 'culture') {
      /* Mélange réel : héros d’animés + stars/personnages de films et
         séries, entrelacés, doublons de nom retirés. */
      var pa = construirePoolAnime(sources.anime || global.EMOVIE_DATA_ANIME);
      var pc = construirePoolCinema(sources.cinema || global.EMOVIE_DATA_CINEMA);
      var vus = {}, out = [], i = 0;
      while (i < pa.length || i < pc.length) {
        [pa[i], pc[i]].forEach(function (e) {
          if (!e || vus[norm(e.label)]) return;
          vus[norm(e.label)] = 1; out.push(e); });
        i++;
      }
      return out;
    }
    return construirePool(sources.football || global.QIDUEL_FOOT);
  }
  function liguesDisponibles(pool) {
    var vues = {}; pool.forEach(function (e) { if (e.ligue && e.ligue !== 'Légendes' && e.ligue.indexOf('non précisé') < 0) vues[e.ligue] = (vues[e.ligue] || 0) + 1; });
    /* ligue trop petite après purge v55 (ex. Belgique) : pas proposée, sinon partie impossible */
    return Object.keys(vues).filter(function (l) { return vues[l] >= 10; }).sort();
  }
  function estDefenseur(e) { return e.ligne === 'Défense'; }
  function aSocle(e) { return e.ligne === 'Défense' || e.ligne === 'Milieu' || e.ligne === 'Gardiens'; }

  function miseDepart(cfg) { return 0; } /* aucune mise préétablie : enchère libre */
  function normaliserConfig(opts) {
    opts = opts || {};
    var taille = [3,5,11].indexOf(opts.taille) >= 0 ? opts.taille : 5;
    var joueurs = (opts.joueurs || []).map(function (n) { return String(n).trim(); }).filter(Boolean);
    if (joueurs.length < 1 || joueurs.length > 2)
      throw new Error('Compose ton ' + (taille === 11 ? 'XI' : taille === 5 ? 'Five' : 'Trio') + ' : 1 ou 2 joueurs');
    var mode = MODES.some(function (m) { return m.id === opts.mode; }) ? opts.mode : 'encheres';
    var critere = CRITERES.some(function (c) { return c.id === opts.critere; }) ? opts.critere : 'niveau';
    if (critere === 'vote' && joueurs.length < 2)
      throw new Error('Le vote public demande 2 compositions : choisis 2 joueurs ou un autre critère');
    if (critere === 'duel' && joueurs.length < 2)
      throw new Error('Le duel direct demande 2 joueurs');
    var univers = opts.univers === 'football' ? 'football'
      : (opts.univers === 'culture' || opts.univers === 'anime' ||
         opts.univers === 'cinema') ? 'culture' : 'football';
    return { taille: taille, joueurs: joueurs, mode: mode, critere: critere, univers: univers,
      ligue: opts.ligue || 'toutes',
      epoque: ['actifs', 'legendes', 'mixte'].indexOf(opts.epoque) >= 0 ? opts.epoque
        : (mode === 'encheres' || mode === 'choix-force') && univers === 'football' ? 'mixte' : 'actifs',
      defenseurMin: opts.defenseurMin != null ? !!opts.defenseurMin
        : !(mode === 'encheres' || mode === 'choix-force'),
      pasDoublonClub: !!opts.pasDoublonClub,
      devoilementForce: opts.devoilementForce === 'indices' ? 'indices' : 'devoile',
      theme: (THEMES_PAR_UNIVERS[univers] || THEMES).some(function (t) { return t.id === opts.theme; })
        ? opts.theme : (THEMES_PAR_UNIVERS[univers] || THEMES)[0].id,
      surenchere: opts.surenchere !== false && joueurs.length === 2 &&
        (mode === 'draft' || mode === 'budget'),
      budget: mode === 'encheres' ? clamp(Math.round(opts.budgetTotal || (taille === 11 ? 1000 : 500)), 100, 5000)
        : mode === 'draft' ? (taille === 11 ? 1150 : taille === 5 ? 560 : 340) : (taille === 11 ? 1000 : taille === 5 ? 460 : 280) };
  }
  function poolFiltre(pool, cfg) {
    return pool.filter(function (e) {
      if (cfg.epoque === 'actifs' && e.epoque !== 'actuel') return false;
      if (cfg.epoque === 'legendes' && e.epoque !== 'legende') return false;
      if (cfg.ligue !== 'toutes' && e.ligue !== cfg.ligue) return false;
      return true;
    });
  }
  function verifierFaisable(pool, cfg) {
    var besoin = cfg.taille * cfg.joueurs.length;
    if (pool.length < besoin)
      throw new Error('Pas assez de joueurs dans ce pool (' + pool.length + ' pour ' + besoin +
        ' places) : élargis le championnat ou l’époque');
    if (cfg.defenseurMin) {
      var ok = pool.filter(function (e) { return cfg.taille >= 5 ? e.socle5 : e.socle3; });
      if (ok.length < cfg.joueurs.length)
        throw new Error('Pas assez de ' + (cfg.taille >= 5 ? 'défenseurs' : 'profils défensifs/milieux') +
          ' dans ce pool : élargis les contraintes');
    }
    if (cfg.pasDoublonClub) {
      var clubs = {}; pool.forEach(function (e) { clubs[e.club] = 1; });
      if (Object.keys(clubs).length < cfg.taille)
        throw new Error('Pas assez de clubs différents pour la contrainte sans doublon de club');
    }
    if (cfg.mode === 'budget' || cfg.surenchere) {
      var moinsChers = pool.slice().sort(function (a, b) { return a.cout - b.cout; })
        .slice(0, cfg.taille).reduce(function (s, e) { return s + e.cout; }, 0);
      if (moinsChers > cfg.budget)
        throw new Error('Budget impossible avec ce pool : élargis les contraintes');
    }
  }

  function creerPartie(opts) {
    var cfg = normaliserConfig(opts);
    var pool = poolFiltre(opts.pool || [], cfg).slice()
      .sort(function (a, b) { return b.forceJeu - a.forceJeu || a.label.localeCompare(b.label); });
    verifierFaisable(pool, cfg);
    var rng = rngSeed(opts.seed);
    var s = { config: cfg, pool: pool, rng: rng,
      compositions: cfg.joueurs.map(function () { return []; }),
      pris: {}, tour: 0, phase: 'jeu', candidats: [], verdict: null, notes: null,
      depenses: cfg.joueurs.map(function () { return 0; }), prixPayes: {}, contestation: null,
      jokers: cfg.joueurs.map(function () { return null; }),
      jokersEnchere: cfg.joueurs.map(function () { return 1; }) };
    if (cfg.mode === 'encheres' || cfg.mode === 'choix-force') {
      s.file = melanger(pool, rng); /* pool naturel : aucun équilibrage forcé */
      s.cibleIndex = 0; s.designation = 0; s.enchere = null; s.paire = null;
      preparerCible(s);
      return s;
    }
    var ordre = [];
    var toursParJoueur = cfg.taille;
    if (cfg.mode === 'joker') {
      var melange = melanger(pool, rng);
      cfg.joueurs.forEach(function (_, j) {
        var joker = melange.filter(function (e) { return s.pris[e.id] == null; })[0];
        s.jokers[j] = joker.id; s.pris[joker.id] = j; s.compositions[j].push(joker.id);
      });
      toursParJoueur = cfg.taille - 1;
    }
    for (var r = 0; r < toursParJoueur; r++) {
      if (cfg.joueurs.length === 1) ordre.push(0);
      else if (cfg.mode === 'draft' && r % 2 === 1) ordre.push(1, 0);
      else ordre.push(0, 1);
    }
    s.ordre = ordre;
    preparerTour(s);
    return s;
  }
  function parId(s, id) { return s.pool.filter(function (e) { return e.id === id; })[0] || null; }
  function composition(s, j) { return s.compositions[j].map(function (id) { return parId(s, id); }).filter(Boolean); }
  function joueurActuel(s) { return s.ordre[s.tour]; }
  function coutComposition(s, j) {
    if (s.config.surenchere || s.config.mode === 'budget' || s.config.mode === 'encheres')
      return s.depenses[j] || 0;
    return composition(s, j).reduce(function (t, e) { return t + e.cout; }, 0);
  }
  function budgetActif(s) { return s.config.mode === 'budget' || s.config.mode === 'encheres' || s.config.surenchere; }
  function raisonRefus(s, j, e, prix) {
    var cfg = s.config, comp = composition(s, j);
    if (!e) return 'Joueur introuvable dans le pool';
    if (s.pris[e.id] != null) return e.label + ' est déjà pris';
    if (comp.length >= cfg.taille) return 'Composition déjà complète';
    /* Postes idéaux Dawells : Trio 1 DEF/1 MIL/1 ATT, Five 2/2/1,
       XI 1 GB/4 DEF/3 MIL/3 ATT. En choix libre, on ne propose pas
       un DEF de trop quand un MIL/ATT est encore requis. */
    if (cfg.univers === 'football' && ['draft','budget','aveugle','theme'].indexOf(cfg.mode) >= 0) {
      var quotas = cfg.taille === 11 ? { Gardiens: 1, Défense: 4, Milieu: 3, Attaque: 3 }
        : cfg.taille === 5 ? { Défense: 2, Milieu: 2, Attaque: 1 }
        : { Défense: 1, Milieu: 1, Attaque: 1 };
      var ligneQuota = cfg.taille < 11 && e.ligne === 'Gardiens' ? 'Défense' : e.ligne;
      var dejaLigne = comp.filter(function (x) {
        return (cfg.taille < 11 && x.ligne === 'Gardiens' ? 'Défense' : x.ligne) === ligneQuota; }).length;
      if (quotas[ligneQuota] != null && dejaLigne >= quotas[ligneQuota]) {
        var manquantes = Object.keys(quotas).filter(function (l) {
          return comp.filter(function (x) {
            return (cfg.taille < 11 && x.ligne === 'Gardiens' ? 'Défense' : x.ligne) === l;
          }).length < quotas[l]; });
        return 'Poste déjà rempli (' + ligneQuota + ') : il te faut encore ' +
          manquantes.join(' / ');
      }
    }
    if (cfg.pasDoublonClub && comp.some(function (x) { return x.club === e.club; }))
      return 'Doublon de club interdit : ' + e.club + ' est déjà dans ta composition';
    var restantesApres = cfg.taille - comp.length - 1;
    if (cfg.defenseurMin) {
      var test = function (e) { return cfg.taille >= 5 ? e.socle5 : e.socle3; };
      var deja = comp.some(test);
      if (!deja && !test(e) && restantesApres === 0)
        return 'Il te faut au moins un profil de socle : dernier slot réservé';
      /* Ne pas voler le dernier défenseur dont l’autre a encore besoin. */
      if (test(e) && deja) {
        var libres = s.pool.filter(function (x) { return test(x) && s.pris[x.id] == null && x.id !== e.id; }).length;
        var besoins = cfg.joueurs.filter(function (_, jj) {
          return jj !== j && !composition(s, jj).some(test) &&
            s.compositions[jj].length < cfg.taille; }).length;
        if (libres < besoins)
          return 'Profil de socle réservé : l’autre composition en a encore besoin';
      }
    }
    if (budgetActif(s)) {
      var cout = coutComposition(s, j) + (prix != null ? prix : e.cout);
      if (cout > cfg.budget) return 'Budget dépassé : ' + cout + ' / ' + cfg.budget + ' points de jeu';
      if (!s.parCout) s.parCout = s.pool.slice().sort(function (a, b) { return a.cout - b.cout; });
      var reserve = 0, trouves = 0;
      for (var i = 0; i < s.parCout.length && trouves < restantesApres; i++) {
        var x = s.parCout[i];
        if (s.pris[x.id] != null || x.id === e.id) continue;
        if (cfg.pasDoublonClub && comp.concat([e]).some(function (y) { return y.club === x.club; })) continue;
        reserve += s.config.mode === 'encheres' ? 0 : x.cout; trouves++;
      }
      if (trouves < restantesApres || cout + reserve > cfg.budget)
        return 'Ce choix te laisserait sans budget pour finir : garde de quoi compléter';
    }
    return null;
  }
  function choixPossibles(s, recherche) {
    var j = joueurActuel(s), q = norm(recherche || '');
    return s.pool.filter(function (e) { return s.pris[e.id] == null; })
      .filter(function (e) { return !q || (e._norm || norm(e.label)).indexOf(q) >= 0; })
      .map(function (e) { return { entite: e, refus: raisonRefus(s, j, e) }; });
  }
  function preparerTour(s) {
    s.candidats = [];
    if (s.phase !== 'jeu' || s.config.mode !== 'aveugle') return;
    var j = joueurActuel(s);
    var valides = s.pool.filter(function (e) { return !raisonRefus(s, j, e); });
    s.candidats = melanger(valides, s.rng).slice(0, 3).map(function (e) { return e.id; });
    if (!s.candidats.length) throw new Error('Aucun profil valide pour ce slot : recommence avec des contraintes plus larges');
  }
  function indicesAveugle(e) {
    return ['Profil : ' + e.posteLabel,
      e.nationalite && e.nationalite !== '—' ? 'Nationalité : ' + e.nationalite : 'Catégorie : ' + e.ligue,
      e.age ? 'Âge dans la base : ' + e.age + ' ans' : 'Époque : ' + (e.periode || 'base eMovie'),
      'Catégorie : ' + e.ligue];
  }
  function avancerTour(s) {
    while (s.tour < s.ordre.length &&
      s.compositions[s.ordre[s.tour]].length >= s.config.taille) s.tour++;
    if (s.compositions.every(function (c) { return c.length >= s.config.taille; }) ||
      s.tour >= s.ordre.length) terminer(s);
    else { s.phase = 'jeu'; preparerTour(s); }
  }
  function attribuer(s, j, id, prix) {
    s.compositions[j].push(id); s.pris[id] = j;
    s.depenses[j] += prix; s.prixPayes[id] = prix;
  }
  function choisir(s, j, id) {
    if (s.phase === 'surenchere') throw new Error('Surenchère en cours : surenchéris ou passe');
    if (s.phase !== 'jeu') throw new Error('La composition est terminée');
    if (joueurActuel(s) !== j) throw new Error('Ce n’est pas ton tour');
    if (s.config.mode === 'aveugle' && s.candidats.indexOf(id) < 0)
      throw new Error('Choisis un des trois profils cachés proposés');
    var e = parId(s, id), refus = raisonRefus(s, j, e);
    if (refus) throw new Error(refus);
    if (s.config.surenchere) {
      /* Joueur contesté : l’autre peut surenchérir ou laisser. */
      s.contestation = { id: id, prix: e.cout, meneur: j, repondant: 1 - j, proposeur: j };
      s.phase = 'surenchere';
      return s;
    }
    attribuer(s, j, id, e.cout); s.tour++;
    avancerTour(s);
    return s;
  }
  function raisonSurenchere(s, j, palier) {
    var c = s.contestation;
    if (!c) return 'Aucune surenchère en cours';
    if (c.repondant !== j) return 'Ce n’est pas à toi de répondre';
    if ([10, 25].indexOf(palier) < 0) return 'Palier invalide : +10 ou +25';
    return raisonRefus(s, j, parId(s, c.id), c.prix + palier);
  }
  function surencherir(s, j, palier) {
    if (s.phase !== 'surenchere') throw new Error('Aucune surenchère en cours');
    var refus = raisonSurenchere(s, j, palier);
    if (refus) throw new Error(refus);
    s.contestation.prix += palier;
    s.contestation.meneur = j;
    s.contestation.repondant = 1 - j;
    return s;
  }
  function passerSurenchere(s, j) {
    if (s.phase !== 'surenchere') throw new Error('Aucune surenchère en cours');
    var c = s.contestation;
    if (c.repondant !== j) throw new Error('Ce n’est pas à toi de répondre');
    var gagnant = c.meneur;
    attribuer(s, gagnant, c.id, c.prix);
    s.contestation = null;
    /* Si le proposeur gagne, le tour avance. Si le contestataire gagne,
       le perdant choisit un autre joueur sur le même slot. */
    if (gagnant === c.proposeur) s.tour++;
    avancerTour(s);
    return s;
  }

  /* ---------- Enchères visibles / Choix forcé ---------- */
  function compositionsPleines(s) {
    return s.compositions.every(function (c) { return c.length >= s.config.taille; });
  }
  function preparerCible(s) {
    s.enchere = null; s.paire = null;
    if (compositionsPleines(s)) { terminer(s); return s; }
    /* Règle Dawells : équipe complète = plus aucune enchère/choix.
       Tous les joueurs suivants entrent automatiquement, dans l'ordre
       de la file, dans l'autre équipe (3, 4, 5 ou 11 selon la tactique
       qui a laissé l'adversaire prendre les premiers). */
    if (s.config.joueurs.length === 2) {
      var plein = s.compositions.findIndex(function (c) { return c.length >= s.config.taille; });
      if (plein >= 0) {
        var autre = 1 - plein, restants = s.config.taille - s.compositions[autre].length;
        s.autoAttributions = s.autoAttributions || [];
        var candidates = s.file.slice(s.cibleIndex).concat(s.file.slice(0, s.cibleIndex))
          .concat(s.pool).filter(function (e, i, a) {
            return s.pris[e.id] == null && a.findIndex(function (x) { return x.id === e.id; }) === i; });
        if (candidates.length < restants) throw new Error('Pool épuisé avant compositions complètes');
        candidates.slice(0, restants).forEach(function (e) {
          attribuer(s, autre, e.id, 0);
          s.autoAttributions.push({ id: e.id, joueur: autre, raison: 'equipe-adverse-complete' });
        });
        s.phase = 'vente';
        s.vente = { id: candidates[restants - 1].id, gagnant: autre, prix: 0,
          automatique: true, ids: candidates.slice(0, restants).map(function (e) { return e.id; }) };
        return s;
      }
    }
    while (s.cibleIndex < s.file.length && s.pris[s.file[s.cibleIndex].id] != null) s.cibleIndex++;
    if (s.cibleIndex >= s.file.length) throw new Error('Pool épuisé avant compositions complètes');
    var designe = s.config.joueurs.length === 1 ? 0 : s.designation % 2;
    if (s.compositions[designe].length >= s.config.taille) designe = 1 - designe;
    if (s.config.mode === 'choix-force') {
      var a = s.file[s.cibleIndex], b = null, i = s.cibleIndex + 1;
      while (i < s.file.length && s.pris[s.file[i].id] != null) i++;
      if (i >= s.file.length) throw new Error('Pool épuisé avant compositions complètes');
      b = s.file[i];
      s.paire = { premier: a.id, mystere: b.id, designe: designe, devoilement: s.config.devoilementForce };
      s.phase = 'choix-force';
    } else {
      var e = s.file[s.cibleIndex];
      s.enchere = { id: e.id, prix: null, meneur: null, repondant: designe,
        proposeur: designe, depart: 0 };
      s.phase = 'enchere';
    }
    return s;
  }
  function cibleSuivante(s) {
    s.cibleIndex++;
    s.designation++;
    return preparerCible(s);
  }
  function prixMaxEnchere(s, j) {
    return s.config.budget - s.depenses[j];
  }
  function prixMinEnchere(s, j) {
    if (s.config.joueurs.length === 1) return 0;
    /* Prix négatif = JE paie l'adversaire pour qu'il prenne le joueur.
       Borné par MON budget restant. Ex. -10, contre-offre -20. */
    return -(s.config.budget - s.depenses[j]);
  }
  function raisonPrix(s, j, prix) {
    if (!s.enchere) return 'Aucune enchère en cours';
    if (s.enchere.repondant !== j) return 'Ce n’est pas à toi de répondre';
    if (!isFinite(prix) || Math.round(prix) !== prix) return 'Prix invalide : nombre entier de M€';
    if (s.compositions[j].length >= s.config.taille)
      return 'Composition déjà complète : tu ne peux plus enchérir, les suivants vont automatiquement à l’autre équipe';
    if (s.enchere.prix != null && s.enchere.prix < 0 && prix >= s.enchere.prix)
      return 'Contre-offre négative : ' + (s.enchere.prix - 1) + ' M€ ou moins (ex. -10 → -20)';
    if (s.enchere.prix != null && s.enchere.prix >= 0 && prix <= s.enchere.prix)
      return 'Surenchère minimum : ' + (s.enchere.prix + 1) + ' M€';
    if (prix < prixMinEnchere(s, j))
      return s.config.joueurs.length === 1 ? 'En solo, le prix minimum est 0 M€'
        : 'Compensation maximum : ' + (-prixMinEnchere(s, j)) + ' M€ (ton budget restant)';
    if (prix > prixMaxEnchere(s, j))
      return 'Budget restant : maximum ' + prixMaxEnchere(s, j) + ' M€ sur ce nom';
    return null;
  }
  function proposerPrix(s, j, prix) {
    if (s.phase !== 'enchere') throw new Error('Aucune enchère en cours');
    prix = Number(prix);
    var refus = raisonPrix(s, j, prix);
    if (refus) throw new Error(refus);
    s.enchere.prix = prix; s.enchere.meneur = j;
    s.enchere.repondant = s.config.joueurs.length === 1 ? j : 1 - j;
    if (s.config.joueurs.length === 1) {
      attribuer(s, j, s.enchere.id, prix);
      s.vente = { id: s.enchere.id, gagnant: j, prix: prix };
      s.phase = 'vente'; return s;
    }
    return s;
  }
  function accepterEnchere(s, j) {
    if (s.phase !== 'enchere') throw new Error('Aucune enchère en cours');
    var c = s.enchere;
    if (c.repondant !== j) throw new Error('Ce n’est pas à toi de répondre');
    if (c.prix == null)
      throw new Error('On ne passe pas un joueur : propose un prix (0, positif ou négatif) ou joue ton joker');
    /* Positif : le meneur prend et paie. Négatif : CELUI QUI ACCEPTE
       prend le joueur + l'argent, le meneur paie la compensation. */
    var preneur = c.prix < 0 ? j : c.meneur;
    if (s.compositions[preneur].length >= s.config.taille)
      throw new Error('Composition déjà complète : les suivants vont automatiquement à l’autre équipe');
    attribuer(s, preneur, c.id, c.prix);
    if (c.prix < 0) s.depenses[c.meneur] += -c.prix;
    s.vente = { id: c.id, gagnant: preneur, prix: c.prix, accepteur: j };
    s.phase = 'vente'; return s;
  }
  function utiliserJokerEnchere(s, j) {
    if (s.phase !== 'enchere') throw new Error('Aucune enchère en cours');
    var c = s.enchere;
    if (c.repondant !== j) throw new Error('Ce n’est pas à toi de répondre');
    if (s.compositions[j].length >= s.config.taille) throw new Error('Composition déjà complète : tu ne peux plus agir sur les enchères');
    if (!s.jokersEnchere[j]) throw new Error('Joker déjà utilisé');
    s.jokersEnchere[j]--;
    s.pris[c.id] = -1;
    s.vente = { id: c.id, gagnant: null, prix: null, jokerPar: j };
    s.phase = 'vente'; return s;
  }
  function passerEnchere(s, j) {
    throw new Error('On ne passe pas un joueur : surenchéris, accepte l’offre ou joue ton joker');
  }
  function continuerVente(s) {
    if (s.phase !== 'vente') throw new Error('Aucune vente en cours');
    var auto = s.vente && s.vente.automatique;
    s.vente = null;
    if (auto || compositionsPleines(s)) { terminer(s); return s; }
    return cibleSuivante(s);
  }
  function choisirForce(s, j, choix) {
    if (s.phase !== 'choix-force' || !s.paire) throw new Error('Aucun choix forcé en cours');
    if (s.paire.designe !== j) throw new Error('Ce n’est pas à toi de choisir');
    if (choix !== 'premier' && choix !== 'mystere') throw new Error('Choisis le premier ou le mystère');
    var id = choix === 'premier' ? s.paire.premier : s.paire.mystere;
    var autre = choix === 'premier' ? s.paire.mystere : s.paire.premier;
    attribuer(s, j, id, 0);
    if (s.config.joueurs.length === 2) attribuer(s, 1 - j, autre, 0);
    else s.pris[autre] = -1;
    s.revelation = { premier: s.paire.premier, mystere: s.paire.mystere,
      designe: j, choix: choix };
    s.paire = null;
    s.phase = 'revelation-force';
    return s;
  }
  function continuerForce(s) {
    if (s.phase !== 'revelation-force') throw new Error('Aucune révélation en cours');
    s.revelation = null;
    s.cibleIndex += 2; s.designation++;
    return preparerCible(s);
  }

  /* ---------- Jugement officiel Compose 3 / 5 / 11 ----------
     Grille unique, reproductible, sans IA ni statistique inventée :
     seules les données déjà dans la base (poste/ligne, club, ligue,
     nationalité, époque, palmarès quand il existe) et les valeurs de
     jeu eMovie étiquetées sont utilisées. Donnée absente = signalée,
     jamais remplacée par un chiffre inventé. */
  var PONDERATIONS_JUGEMENT = {
    3: { qualite: 40, equilibre: 20, theme: 20, originalite: 10, coherence: 10 },
    5: { qualite: 35, equilibre: 25, theme: 20, originalite: 10, coherence: 10 },
    11: { qualite: 30, equilibre: 30, theme: 20, originalite: 10, coherence: 10 }
  };
  var CRITERES_JUGEMENT = [
    { id: 'qualite', nom: 'Qualité individuelle' },
    { id: 'equilibre', nom: 'Équilibre de l’équipe' },
    { id: 'theme', nom: 'Respect du thème' },
    { id: 'originalite', nom: 'Originalité' },
    { id: 'coherence', nom: 'Cohérence globale' }
  ];
  function arrondi1(v) { return Math.round(v * 10) / 10; }
  function forceEntite(e) {
    if (e && isFinite(e.forceJeu)) return Number(e.forceJeu);
    if (e && isFinite(e.valeur)) return clamp(Number(e.valeur), 0, 100);
    if (e && isFinite(e.noteJeu)) return clamp(Number(e.noteJeu) * 10, 0, 100);
    return null;
  }
  function compterPar(comp, cle) {
    var out = {}; comp.forEach(function (e) { var k = e && e[cle]; if (k) out[k] = (out[k] || 0) + 1; }); return out;
  }
  function partMax(comp, cle) {
    var c = compterPar(comp, cle), vals = Object.keys(c).map(function (k) { return c[k]; });
    return comp.length && vals.length ? Math.max.apply(null, vals) / comp.length : 0;
  }
  function themeRespecte(e, cfg, ref) {
    if (!e || !ref) return false;
    if (cfg.theme === 'ligue' || cfg.theme === 'categorie') return e.ligue === ref.ligue;
    if (cfg.theme === 'groupe' || cfg.theme === 'poste') return e.club === ref.club;
    if (cfg.theme === 'nationalite') return e.nationalite && e.nationalite !== '—' && e.nationalite === ref.nationalite;
    if (cfg.theme === 'heros') return e.ligne === 'principal';
    if (cfg.theme === 'soutien') return e.ligne !== 'principal';
    if (cfg.theme === 'jeunesse') return cfg.univers === 'cinema'
      ? (e.naissance != null && e.naissance >= 1990) : (e.age != null && e.age <= 23);
    if (cfg.theme === 'experience') return cfg.univers === 'cinema'
      ? (e.naissance != null && e.naissance < 1975)
      : (e.epoque === 'legende' || (e.age != null && e.age >= 30));
    return false;
  }
  function validerComposition(comp, cfg, opts) {
    opts = opts || {}; comp = comp || [];
    var erreurs = [], penalites = [], invalide = false;
    function faute(texte, points, bloquante) {
      erreurs.push(texte); penalites.push({ texte: texte, points: points });
      if (bloquante) invalide = true;
    }
    if (comp.length !== cfg.taille)
      faute('Composition incomplète : ' + comp.length + '/' + cfg.taille, 25, true);
    var vus = {}, doublons = 0;
    comp.forEach(function (e) {
      var cle = e && (e.id || norm(e.label || ''));
      if (!e || !e.label) faute('Joueur manquant ou donnée incomplète', 10, true);
      else if (vus[cle]) doublons++; else vus[cle] = 1;
      if (e && forceEntite(e) == null) erreurs.push('Valeur de jeu absente pour ' + e.label + ' (non inventée)');
      if (e && cfg.ligue && cfg.ligue !== 'toutes' && e.ligue !== cfg.ligue)
        faute(e.label + ' hors championnat imposé', 10, true);
      if (e && cfg.epoque === 'actifs' && e.epoque && e.epoque !== 'actuel')
        faute(e.label + ' hors époque imposée', 10, true);
      if (e && cfg.epoque === 'legendes' && e.epoque && e.epoque !== 'legende')
        faute(e.label + ' hors époque imposée', 10, true);
    });
    if (doublons) faute(doublons + ' doublon(s) dans la composition', 15 * doublons, true);
    if (cfg.pasDoublonClub && Object.keys(compterPar(comp, 'club')).length < comp.length)
      faute('Doublon de groupe interdit', 8, false);
    if (cfg.defenseurMin && comp.length && !comp.some(function (e) {
        return cfg.taille >= 5 ? e.socle5 || e.ligne === 'Défense'
          : e.socle3 || ['Défense','Milieu','Gardiens'].indexOf(e.ligne) >= 0; }))
      faute('Socle défensif/milieu absent', 8, false);
    var depense = opts.depense != null ? opts.depense
      : comp.reduce(function (t, e) { return t + (e.cout || 0); }, 0);
    if ((cfg.mode === 'budget' || cfg.mode === 'encheres' || cfg.surenchere) &&
        cfg.budget != null && depense > cfg.budget)
      faute('Budget dépassé : ' + depense + ' / ' + cfg.budget, 10, true);
    return { valide: !invalide, erreurs: erreurs, penalites: penalites,
      penalite: Math.min(40, penalites.reduce(function (t, x) { return t + x.points; }, 0)),
      depense: depense };
  }
  function jugerComposition(comp, cfg, opts) {
    opts = opts || {}; comp = (comp || []).filter(Boolean);
    var pond = PONDERATIONS_JUGEMENT[cfg.taille] || PONDERATIONS_JUGEMENT[5];
    var validation = validerComposition(comp, cfg, opts);
    var forces = comp.map(forceEntite).filter(function (f) { return f != null; });
    var moy = forces.length ? forces.reduce(function (a, b) { return a + b; }, 0) / forces.length : 0;
    var ecart = forces.length ? Math.sqrt(forces.reduce(function (t, f) {
      return t + Math.pow(f - moy, 2); }, 0) / forces.length) : 0;
    var palmares = comp.filter(function (e) { return e.palmares || e.epoque === 'legende'; }).length;
    var qualite = clamp((moy - 35) / 64 * 82 + Math.min(10, palmares / Math.max(1, comp.length) * 10)
      + clamp(8 - ecart / 4, 0, 8), 0, 100);
    var lignes = compterPar(comp, 'ligne');
    if (cfg.taille < 11 && lignes.Gardiens) {
      lignes['Défense'] = (lignes['Défense'] || 0) + lignes.Gardiens;
      delete lignes.Gardiens;
    }
    var ideales = cfg.taille === 11 ? { Gardiens: 1/11, Défense: 4/11, Milieu: 3/11, Attaque: 3/11 }
      : cfg.taille === 5 ? { Défense: .4, Milieu: .4, Attaque: .2 }
      : { Défense: 1/3, Milieu: 1/3, Attaque: 1/3 };
    var distance = 0, lignesIdeales = Object.keys(ideales);
    var foot = cfg.univers === 'football' || comp.some(function (e) { return ideales[e.ligne] != null; });
    if (foot) {
      lignesIdeales.forEach(function (l) {
        distance += Math.abs((lignes[l] || 0) / Math.max(1, comp.length) - ideales[l]); });
      Object.keys(lignes).forEach(function (l) {
        if (ideales[l] == null) distance += lignes[l] / Math.max(1, comp.length); });
    } else {
      distance = 1 - Object.keys(lignes).length / Math.max(1, Math.min(comp.length, 4));
    }
    var postes = compterPar(comp, 'poste');
    var doublonPoste = Object.keys(postes).reduce(function (t, k) {
      return t + Math.max(0, postes[k] - (cfg.taille === 11 ? 2 : 1)); }, 0);
    var lignesManquantes = foot ? lignesIdeales.filter(function (l) { return !lignes[l]; }).length : 0;
    var equilibre = clamp(100 - distance * 70 - doublonPoste * (cfg.taille === 11 ? 7 : 4)
      - lignesManquantes * 10, 0, 100);
    var theme;
    if (cfg.mode === 'theme' && comp.length) {
      theme = comp.filter(function (e) { return themeRespecte(e, cfg, comp[0]); }).length / comp.length * 100;
    } else {
      var liens = Math.max(partMax(comp, 'club'), partMax(comp, 'ligue'), partMax(comp, 'nationalite'));
      theme = clamp(55 + liens * 45, 0, 100);
      if (cfg.ligue && cfg.ligue !== 'toutes')
        theme = comp.filter(function (e) { return e.ligue === cfg.ligue; }).length / Math.max(1, comp.length) * 100;
    }
    if ((cfg.mode === 'budget' || cfg.mode === 'encheres') && cfg.budget)
      theme = clamp(theme * .8 + (validation.depense <= cfg.budget ? 20 : 0), 0, 100);
    var clubs = Object.keys(compterPar(comp, 'club')).length;
    var malins = comp.filter(function (e) { var f = forceEntite(e); return f != null && f >= 65 && f <= 88; }).length;
    var originalite = clamp(clubs / Math.max(1, comp.length) * 45
      + malins / Math.max(1, comp.length) * 40
      + Object.keys(lignes).length / Math.max(1, Math.min(comp.length, 4)) * 15
      - (moy > 92 ? 18 : moy > 89 ? 8 : 0), 0, 100);
    var paires = 0, liensPaires = 0, i, k;
    for (i = 0; i < comp.length; i++) for (k = i + 1; k < comp.length; k++) {
      paires++;
      if (comp[i].club && comp[i].club === comp[k].club) liensPaires += 1;
      else if (comp[i].ligue && comp[i].ligue === comp[k].ligue) liensPaires += .55;
      else if (comp[i].nationalite && comp[i].nationalite !== '—' &&
               comp[i].nationalite === comp[k].nationalite) liensPaires += .45;
      if (comp[i].epoque && comp[i].epoque === comp[k].epoque) liensPaires += .15;
    }
    var coherence = clamp(42 + (paires ? liensPaires / paires * 42 : 0)
      + Object.keys(lignes).length / Math.max(1, Math.min(comp.length, 4)) * 16
      - (foot ? distance * 18 + lignesManquantes * 7 : 0), 0, 100);
    var bruts = { qualite: qualite, equilibre: equilibre, theme: theme,
      originalite: originalite, coherence: coherence };
    var criteres = {}, total = 0;
    CRITERES_JUGEMENT.forEach(function (c) {
      criteres[c.id] = arrondi1(bruts[c.id] / 100 * pond[c.id]);
      total += criteres[c.id];
    });
    total = arrondi1(clamp(total - validation.penalite, 0, 100));
    var tries = CRITERES_JUGEMENT.slice().sort(function (a, b) {
      return bruts[b.id] / pond[b.id] - bruts[a.id] / pond[a.id]; });
    var decisifs = comp.slice().sort(function (a, b) {
      return (forceEntite(b) || 0) - (forceEntite(a) || 0); }).slice(0, 2)
      .map(function (e) { return e.label; });
    return { total: total, criteres: criteres, bruts: Object.keys(bruts).reduce(function (o, k) {
        o[k] = arrondi1(bruts[k]); return o; }, {}),
      ponderations: pond, validation: validation, valide: validation.valide,
      force: forces.reduce(function (a, b) { return a + b; }, 0),
      forceMoyenne: arrondi1(moy), cout: validation.depense,
      pointsForts: tries.slice(0, 2).map(function (c) { return c.nom; }),
      faiblesses: tries.slice(-2).reverse().map(function (c) { return c.nom; }),
      decisifs: decisifs,
      /* Compatibilité anciennes grilles /10, sans les utiliser pour gagner. */
      coherence: Math.round(bruts.coherence / 10), niveau: Math.round(bruts.qualite / 10),
      troisieme: Math.round(bruts.theme / 10), prime: 0 };
  }
  function jugerPartie(compositions, cfg, opts) {
    opts = opts || {};
    var entrees = compositions.map(function (comp, j) {
      var note = jugerComposition(comp, cfg, { depense: (opts.depenses || [])[j] });
      return Object.assign({ joueur: cfg.joueurs[j], index: j,
        composition: comp.map(function (e) { return e.label; }) }, note);
    });
    var classement = entrees.slice().sort(function (a, b) {
      return (b.valide - a.valide) || b.total - a.total ||
        b.criteres.qualite - a.criteres.qualite ||
        b.criteres.equilibre - a.criteres.equilibre ||
        b.criteres.theme - a.criteres.theme || a.index - b.index;
    });
    classement.forEach(function (e, i) {
      var avant = classement[i - 1];
      e.rang = avant && avant.valide === e.valide && avant.total === e.total &&
        avant.criteres.qualite === e.criteres.qualite &&
        avant.criteres.equilibre === e.criteres.equilibre &&
        avant.criteres.theme === e.criteres.theme ? avant.rang : i + 1;
    });
    var premier = classement[0], second = classement[1];
    var egalite = !!(second && premier.rang === second.rang);
    var gagnant = premier && premier.valide && !egalite ? premier.index : null;
    var differences = [];
    if (second) CRITERES_JUGEMENT.forEach(function (c) {
      var d = arrondi1(premier.criteres[c.id] - second.criteres[c.id]);
      if (d) differences.push(c.nom + ' ' + (d > 0 ? '+' : '') + d); });
    var texte;
    if (!premier || !premier.valide) texte = 'Aucune composition valide : pas de vainqueur officiel.';
    else if (egalite) texte = 'Égalité officielle à ' + premier.total + '/100 après les départages. Revanche obligatoire.';
    else if (!second) texte = premier.joueur + ' termine à ' + premier.total + '/100. ' +
      'Points forts : ' + premier.pointsForts.join(', ') + '.';
    else texte = premier.joueur + ' remporte cette manche ' + premier.total +
      '/100 contre ' + second.total + '/100. Différences : ' +
      (differences.join(', ') || 'départage aux critères') +
      '. Joueurs décisifs : ' + premier.decisifs.join(', ') + '.';
    return { classement: classement, notes: entrees, gagnant: gagnant,
      egalite: egalite, texte: texte, explication: texte,
      differences: differences, ponderations: PONDERATIONS_JUGEMENT[cfg.taille] };
  }
  function noter(comp, cfg, opts) { return jugerComposition(comp, cfg, opts); }
  function terminer(s) {
    s.jugement = jugerPartie(s.config.joueurs.map(function (_, j) {
      return composition(s, j); }), s.config, { depenses: s.depenses });
    s.notes = s.jugement.notes;
    if (s.config.critere === 'vote' && s.config.joueurs.length === 2) {
      s.phase = 'vote'; return s;
    }
    s.phase = 'fini'; s.verdict = verdict(s); return s;
  }
  function verdict(s) {
    var j = s.jugement || jugerPartie(s.config.joueurs.map(function (_, x) {
      return composition(s, x); }), s.config, { depenses: s.depenses });
    s.jugement = j; s.notes = j.notes;
    return { gagnant: j.gagnant, egalite: j.egalite, texte: j.texte,
      explication: j.explication, classement: j.classement,
      differences: j.differences };
  }
  function voter(s, j) {
    if (s.phase !== 'vote') throw new Error('Aucun vote en cours');
    if (j !== 0 && j !== 1) throw new Error('Vote invalide');
    s.phase = 'fini';
    s.verdict = { gagnant: j, texte: s.config.joueurs[j] +
      ' gagne au vote public. Jugement officiel : ' + s.jugement.texte,
      explication: s.jugement.explication, classement: s.jugement.classement,
      differences: s.jugement.differences, votePublic: true };
    return s;
  }
  function exemples(pool, univers) {
    if (univers === 'anime' || univers === 'cinema' || univers === 'culture') {
      var parGroupe = {};
      pool.forEach(function (e) { (parGroupe[e.club] = parGroupe[e.club] || []).push(e); });
      var groupe = Object.keys(parGroupe).sort(function (a, b) {
        return parGroupe[b].length - parGroupe[a].length; })[0];
      var synergie = (parGroupe[groupe] || []).slice(0, 5);
      var stars = pool.slice().sort(function (a, b) { return b.forceJeu - a.forceJeu; }).slice(0, 5);
      return [
        { titre: univers === 'cinema' ? 'Casting équilibré, postes variés' : 'Synergie collective, même œuvre',
          joueurs: univers !== 'cinema' ? synergie
            : ['cerveau', 'bras droit', 'spécialiste', 'pilote', 'négociateur'].map(function (poste) {
                return pool.filter(function (e) { return e.ligne === poste; })
                  .sort(function (a, b) { return b.forceJeu - a.forceJeu; })[0]; }).filter(Boolean),
          faille: univers === 'cinema'
            ? '⚠️ Équilibré, mais moins de stars.'
            : '⚠️ Même œuvre partout : peu de variété.' },
        { titre: 'Empilement de stars', joueurs: stars,
          faille: '⚠️ Stars partout : budget qui explose.' },
      ];
    }
    function trouver(nom) { return pool.filter(function (e) { return e.label === nom; })[0] || null; }
    var synergieF = ['Jurriën Timber', 'Declan Rice', 'Martin Ødegaard', 'Bukayo Saka', 'Gabriel Martinelli']
      .map(trouver).filter(Boolean);
    var starsF = ['Virgil van Dijk', 'Jude Bellingham', 'Lamine Yamal', 'Kylian Mbappé', 'Erling Haaland']
      .map(trouver).filter(Boolean);
    return [
      { titre: 'Synergie collective', joueurs: synergieF,
        faille: '⚠️ Même club partout, aucun avant-centre pur.' },
      { titre: 'Empilement de stars', joueurs: starsF,
        faille: '⚠️ Deux finisseurs, budget qui explose.' },
    ];
  }
  function guide(taille, univers) {
    var nom = taille === 11 ? 'XI' : taille === 5 ? 'Five' : 'Trio';
    var modes = [
      { icone: '🔨', nom: 'Enchères', lignes: [
        'Un nom apparaît, prix libre dès 0 M€.',
        'Positif = tu paies pour le prendre. Négatif = tu paies l’autre pour le prendre (-10 → -20).',
        'On ne passe pas : surenchéris, accepte ou joker.'],
        exemple: 'Ex. −10 M€ : « Prends-le, je te donne 10. »' },
      { icone: '⚔️', nom: 'Choix forcé', lignes: [
        'Premier dévoilé ou indices, second mystère.',
        'Tu choisis l’un, l’autre va à l’adversaire.',
        'Le joueur qui choisit alterne.'],
        exemple: 'Ex. sûr connu… ou mystère qui peut tout changer ?' },
      { icone: '🕵️', nom: 'À l’aveugle', lignes: [
        '3 profils cachés par place.',
        univers === 'culture' ? 'Indices : œuvre, genre, rôle.'
          : 'Indices : poste, pays, âge, championnat.',
        'Le nom se révèle après ton choix.'],
        exemple: univers === 'culture' ? 'Ex. héros culte, grande saga : tu tentes ?'
          : 'Ex. attaquant, 24 ans, Espagne : tu tentes ?' },
      { icone: '🐍', nom: 'Draft croisé', lignes: [
        'Pool commun, ordre serpent J1-J2-J2-J1.',
        'Un nom pris disparaît pour l’autre.',
        'Surenchère possible si elle est activée.'],
        exemple: 'Ex. tu prends la star, il prend les deux suivants.' },
      { icone: '💰', nom: 'Budget-Cap', lignes: [
        'Plafond : ' + (taille === 11 ? '1000' : taille === 5 ? '460' : '280') + ' points de jeu.',
        'Chaque choix affiche son coût.',
        'Impossible de finir = choix refusé.'],
        exemple: 'Ex. une star… puis des choix malins pas chers.' },
      { icone: '⭐', nom: 'Thème-Prime', lignes: [
        'Un thème est choisi avant la partie.',
        'Chaque nom dans le thème donne un bonus.',
        'Le bonus compte dans la note finale.'],
        exemple: 'Ex. même pays partout = prime à chaque place.' },
      { icone: '🃏', nom: 'Joker imposé', lignes: [
        'Un nom imposé différent pour chacun.',
        'Il compte dans tes ' + taille + ' places.',
        'Tu construis le reste autour de lui.'],
        exemple: 'Ex. un défenseur imposé, à toi de l’entourer.' },
      { icone: '🏆', nom: 'Verdict', lignes: [
        'Note /100 : qualité, équilibre, thème, originalité, cohérence.',
        'Équipe complète : plus d’enchère, les suivants vont à l’autre.',
        'Égalité après départages : égalité officielle.'],
        exemple: 'Ex. moins de stars, mais équipe plus cohérente.' },
    ];
    return { titre: 'Compose ton ' + nom + ' — en 30 secondes', modes: modes,
      lignes: modes.map(function (m) { return m.nom + ' : ' + m.lignes.join(' '); }) };
  }
  function actionAuto(s) {
    if (s.phase === 'enchere') return s.enchere.prix == null
      ? { prix: 0, joueur: s.enchere.repondant }
      : { accepterEnchere: true, joueur: s.enchere.repondant };
    if (s.phase === 'choix-force') return { choixForce: 'premier', joueur: s.paire.designe };
    if (s.phase === 'revelation-force') return { continuerForce: true };
    if (s.phase === 'vente') return { continuerVente: true };
    if (s.phase === 'vote') return { vote: 0 };
    if (s.phase === 'surenchere') return { passer: true, joueur: s.contestation.repondant };
    var j = joueurActuel(s);
    if (s.config.mode === 'aveugle') return { choix: s.candidats[0] };
    var possibles = choixPossibles(s, '').filter(function (x) { return !x.refus; });
    /* Choix auto prudent : le moins cher valide en budget, sinon le plus fort. */
    possibles.sort(function (a, b) { return budgetActif(s)
      ? a.entite.cout - b.entite.cout : b.entite.forceJeu - a.entite.forceJeu; });
    return { choix: possibles[0].entite.id, joueur: j };
  }


  /* ---------- Rapproche du Zéro ---------- */
  function questionsZero(univers, sources) {
    sources = sources || {};
    var out = [];
    function ajouter(liste, question, valeur, unite, explication, image, label) {
      if (!isFinite(valeur)) return;
      liste.push({ id: 'zero-' + univers + '-' + liste.length, question: texteJoueur(question),
        valeur: Number(valeur), unite: unite || '', explication: texteJoueur(explication || ''),
        image: image || null, label: label || '' });
    }
    if (univers === 'football') {
      var extra = sources.footExtra || global.EMOVIE_DATA_FOOT_EXTRA;
      var F = sources.football || global.QIDUEL_FOOT;
      if (extra && extra.questions) {
        (extra.questions.F021 || []).forEach(function (q) {
          ajouter(out, q.question, q.valeur, 'buts', q.explication); });
        (extra.questions.F025 || []).forEach(function (q) {
          ajouter(out, q.question, q.valeur, 'sélections', q.explication); });
      }
      ((F && F.CLUBS) || []).forEach(function (c) {
        if (c.palmares) ajouter(out,
          'Combien de titres de champion compte ' + c.nom + ' ?',
          c.palmares.championnats, 'titres', c.nom + ' : ' + c.palmares.championnats + ' titre(s) de champion.', null, c.nom);
      });
      return out;
    }
    if (univers === 'culture') {
      /* Mélange réel des questions nombres animés + films/séries. */
      var qa = questionsZero('anime', sources);
      var qc = questionsZero('cinema', sources);
      var melange = [], i2 = 0;
      while (i2 < qa.length || i2 < qc.length) {
        if (i2 < qa.length) melange.push(qa[i2]);
        if (i2 < qc.length) melange.push(qc[i2]);
        i2++;
      }
      melange.forEach(function (q, i) { q.id = 'zero-culture-' + i; });
      return melange;
    }
    var pack = univers === 'anime' ? (sources.anime || global.EMOVIE_DATA_ANIME)
      : (sources.cinema || global.EMOVIE_DATA_CINEMA);
    if (!pack || !pack.questions) throw new Error('Base ' + univers + ' non chargée');
    var codes = univers === 'anime' ? ['A021', 'A024', 'A022'] : ['C024', 'C025', 'C021', 'C022'];
    codes.forEach(function (code) {
      (pack.questions[code] || []).forEach(function (q) {
        ajouter(out, q.question, q.valeur, q.unite, q.explication, q.image); });
    });
    return out;
  }
  /* IA honnête : réponse générée autour du vrai nombre avec un écart
     aléatoire (0 à ~40 % de la valeur, plus un petit bruit absolu pour
     les petits nombres), étiquetée IA partout. Ce n’est pas un faux
     joueur et elle ne « sait » rien d’autre que ce tirage. */
  function reponseIAZero(valeur, rng) {
    valeur = Number(valeur) || 0;
    rng = rng || Math.random;
    var ecart = valeur * rng() * 0.4 + Math.max(1, valeur * 0.05) * rng();
    var signe = rng() < 0.5 ? -1 : 1;
    return Math.max(0, Math.round(valeur + signe * ecart));
  }
  function creerPartieZero(opts) {
    opts = opts || {};
    /* Modes : 'duel' (2 joueurs, réponses secrètes simultanées sur la
       même question), 'ia' (solo contre l’IA étiquetée), 'solo'
       (ancien 1 joueur seul, gardé pour compatibilité). */
    var mode = opts.mode === 'ia' || opts.ia ? 'ia'
      : opts.mode === 'solo' ? 'solo' : 'duel';
    var joueurs = (opts.joueurs || []).map(function (n) { return String(n).trim(); }).filter(Boolean);
    if (mode === 'ia') joueurs = [joueurs[0] || 'Joueur 1', 'IA 🤖'];
    if (joueurs.length < 1 || joueurs.length > 2) throw new Error('Rapproche du Zéro : 1 ou 2 joueurs');
    if (mode === 'duel' && joueurs.length !== 2 && opts.mode === 'duel')
      throw new Error('Rapproche du Zéro duel : 2 joueurs');
    var tours = clamp(Math.round(opts.tours || opts.manches || 3), 1, 10);
    var questions = melanger(opts.questions || [], rngSeed(opts.seed)).slice(0, tours);
    if (questions.length < tours) throw new Error('Pas assez de nombres vérifiés pour ' + tours + ' tours');
    return { joueurs: joueurs, univers: opts.univers || 'football', tours: tours,
      manches: tours, mode: mode, ia: mode === 'ia' ? 1 : null,
      questions: questions, tour: 0, repondant: 0, reponses: [],
      scores: joueurs.map(function () { return 0; }),
      points: joueurs.map(function () { return 0; }),
      phase: 'reponse', dernier: null, verdict: null,
      _rngIa: rngSeed(opts.seed != null ? String(opts.seed) + '-ia'
        : Date.now() + '-ia') };
  }
  function repondreZero(s, j, valeur) {
    if (s.phase !== 'reponse') throw new Error('Révélation en cours');
    if (s.repondant !== j) throw new Error('Ce n’est pas à toi de répondre');
    valeur = Number(valeur);
    if (!isFinite(valeur) || valeur < 0) throw new Error('Entre un nombre positif');
    s.reponses[j] = valeur;
    if (j + 1 < s.joueurs.length) {
      s.repondant = j + 1;
      /* Solo contre IA : l’IA répond tout de suite, en secret, puis
         révélation immédiate (rythme rapide, pas d’écran d’attente). */
      if (s.ia != null && s.repondant === s.ia)
        return repondreZero(s, s.ia,
          reponseIAZero(s.questions[s.tour].valeur, s._rngIa));
      return s;
    }
    var q = s.questions[s.tour];
    var ecarts = s.reponses.map(function (r) { return Math.abs(r - q.valeur); });
    ecarts.forEach(function (e, i) { s.scores[i] += e; });
    /* Point de manche : le plus proche marque 1 point ; égalité
       d’écart = 1 point chacun (règle unique, local comme en ligne
       où le serveur renvoie points_manche). */
    var meilleur = Math.min.apply(null, ecarts);
    var pointsManche = ecarts.map(function (e) {
      return s.joueurs.length > 1 && e === meilleur ? 1 : 0; });
    pointsManche.forEach(function (p, i) { s.points[i] += p; });
    var gagnants = pointsManche.map(function (p, i) { return p ? i : -1; })
      .filter(function (i) { return i >= 0; });
    s.dernier = { question: q, reponses: s.reponses.slice(), ecarts: ecarts,
      points: pointsManche.slice(), pointManche: pointsManche.slice(),
      pointsManche: pointsManche.slice(), gagnants: gagnants,
      egalite: gagnants.length > 1 };
    s.phase = 'reveal';
    return s;
  }
  function tourSuivantZero(s) {
    if (s.phase !== 'reveal') throw new Error('Réponds d’abord');
    s.tour++; s.repondant = 0; s.reponses = [];
    if (s.tour >= s.tours) {
      s.phase = 'fini';
      /* Verdict : d’abord les points de manche, l’écart total départage
         à égalité de points. Les deux compteurs restent affichés. */
      if (s.joueurs.length === 1) s.verdict = { gagnant: 0,
        texte: s.joueurs[0] + ' termine à ' + s.scores[0] + ' d’écart total. Plus c’est proche de zéro, mieux c’est.' };
      else if (s.points[0] === s.points[1] && s.scores[0] === s.scores[1])
        s.verdict = { gagnant: null,
          texte: 'Égalité parfaite : ' + s.points[0] + ' point(s) et ' +
            s.scores[0] + ' d’écart total chacun. Revanche obligatoire.' };
      else { var g = s.points[0] !== s.points[1]
            ? (s.points[0] > s.points[1] ? 0 : 1)
            : (s.scores[0] < s.scores[1] ? 0 : 1);
        s.verdict = { gagnant: g, texte: s.joueurs[g] + ' gagne : ' +
          s.points[g] + ' point(s) contre ' + s.points[1 - g] +
          ', écart total ' + s.scores[g] + ' contre ' + s.scores[1 - g] + '.' }; }
    } else s.phase = 'reponse';
    return s;
  }

  var api = { MODES: MODES, CRITERES: CRITERES, THEMES: THEMES,
    construirePool: construirePool,
    construirePoolUnivers: construirePoolUnivers, THEMES_PAR_UNIVERS: THEMES_PAR_UNIVERS, liguesDisponibles: liguesDisponibles,
    creerPartie: creerPartie, choixPossibles: choixPossibles, choisir: choisir,
    voter: voter, surencherir: surencherir, proposerPrix: proposerPrix,
    passerEnchere: passerEnchere, accepterEnchere: accepterEnchere,
    utiliserJokerEnchere: utiliserJokerEnchere, raisonPrix: raisonPrix,
    prixMaxEnchere: prixMaxEnchere, prixMinEnchere: prixMinEnchere,
    choisirForce: choisirForce, continuerForce: continuerForce, continuerVente: continuerVente, miseDepart: miseDepart,
    passerSurenchere: passerSurenchere, raisonSurenchere: raisonSurenchere, noter: noter,
    jugerComposition: jugerComposition, jugerPartie: jugerPartie,
    validerComposition: validerComposition, PONDERATIONS_JUGEMENT: PONDERATIONS_JUGEMENT,
    CRITERES_JUGEMENT: CRITERES_JUGEMENT, composition: composition, joueurActuel: joueurActuel,
    coutComposition: coutComposition, indicesAveugle: indicesAveugle,
    exemples: exemples, guide: guide, actionAuto: actionAuto, parId: parId,
    questionsZero: questionsZero, creerPartieZero: creerPartieZero,
    repondreZero: repondreZero, tourSuivantZero: tourSuivantZero,
    reponseIAZero: reponseIAZero };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  global.EMOVIE_COMPOSE = api;
})(typeof window !== 'undefined' ? window : globalThis);
