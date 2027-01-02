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
    { id: 'encheres', nom: 'Enchères visibles', aide: 'Chaque tour vise un poste précis de ta formation, affiché à l’écran. Enchère libre dès 0 M€, même négative. On ne passe pas : surenchéris, accepte, ou joue ton joker.' },
    { id: 'choix-force', nom: 'Choix forcé', aide: 'Premier et mystère : même poste précis, force comparable. Tu choisis, l’autre reçoit celui qui reste, ou joue ton joker pour écarter la paire.' },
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
    return appliquerValeursJoueurs(pool);
  }

  /* Base joueurs Gemini 2026-12-31 : lot de référence vérifié de 36
     fiches (le docx ne contenait pas les 700 demandés, seulement
     l'architecture + ce lot). Tuple : [id,nom,nomCourt,pays,poste,
     postesSecondaires,ligne,epoque,clubIconique,anneeNaissance,
     cdmJouee,popularite,valeurBrute,valeurPoste,valeurLien,
     valeurPrime,prixEncheres,rang]. Formules vérifiées 36/36 :
     prime=arrondi(.45*brute+.25*poste+.20*pop+.10*lien),
     prix=min(200,max(5,arrondi(prime*2))). Coût de jeu = prix/2
     (= prime) pour rester dans l'échelle budget existante : le prix
     brut 124-198 rendrait un XI injouable à 500-1000 M€. */
  /* v1.0.51 lot 1 base joueurs GPT (100 fiches reçues, 13 nouveaux
     seulement ajoutés : les 87 déjà présents gardent leurs valeurs en
     attendant la recalibration des lots 2-7, fiche Valentino
     Livramento rejetée). Label = nom usuel, jamais l'état civil.
     Visages des 13 via Wikipedia/Wikimedia, HTTP 200 vérifiés. */
  /* v1.0.52 lot 2 base joueurs GPT (100 fiches, 49 nouveaux ajoutés,
     51 déjà présents inchangés ; corrections factuelles : Marcelo/
     Tévez/Bravo legende, Cech/Vidic/Hossam Hassan cdmJouee true).
     Visages des 49 via Wikipedia PageImages EN, HTTP 200 vérifiés. */
  /* v1.0.54 complément manques (50 fiches vérifiées Wikidata/Wikipedia,
     DG/MG/MD ciblés d'après les comptes réels du pool 707). */
  var VALEURS_JOUEURS = [["lionel-messi","Lionel Messi","Messi","Argentine","AD",["MO","BU"],"ATT","actuel","FC Barcelone",1987,true,100,100,99,96,99,198,1],["pele","Pelé","Pelé","Brésil","MO",["BU"],"MIL","legende","Santos FC",1940,true,100,100,98,92,99,198,2],["cristiano-ronaldo","Cristiano Ronaldo","C. Ronaldo","Portugal","AG",["BU","AD"],"ATT","actuel","Real Madrid",1985,true,100,99,98,95,99,198,3],["diego-maradona","Diego Maradona","Maradona","Argentine","MO",["BU"],"MIL","legende","SSC Naples",1960,true,99,100,98,90,98,196,4],["ronaldo-nazario","Ronaldo","Ronaldo","Brésil","BU",[],"ATT","legende","Real Madrid",1976,true,97,99,97,95,98,196,5],["zinedine-zidane","Zinédine Zidane","Zidane","France","MO",["MC"],"MIL","legende","Real Madrid",1972,true,97,98,96,96,97,194,6],["johan-cruyff","Johan Cruyff","Cruyff","Pays-Bas","BU",["MO"],"ATT","legende","Ajax Amsterdam",1947,true,95,99,97,92,97,194,7],["franz-beckenbauer","Franz Beckenbauer","Beckenbauer","Allemagne","DC",["MDC"],"DEF","legende","Bayern Munich",1945,true,92,99,99,91,97,194,8],["kylian-mbappe","Kylian Mbappé","Mbappé","France","BU",["AG"],"ATT","actuel","Real Madrid",1998,true,98,96,95,96,96,192,9],["paolo-maldini","Paolo Maldini","Maldini","Italie","DG",["DC"],"DEF","legende","AC Milan",1968,true,92,98,99,90,96,192,10],["ronaldinho","Ronaldinho","Ronaldinho","Brésil","AG",["MO"],"ATT","legende","FC Barcelone",1980,true,97,95,94,95,95,190,11],["gianluigi-buffon","Gianluigi Buffon","Buffon","Italie","GB",[],"GB","legende","Juventus",1978,true,92,96,97,89,95,190,12],["xavi-hernandez","Xavi","Xavi","Espagne","MC",["MDC"],"MIL","legende","FC Barcelone",1980,true,92,96,95,96,95,190,13],["lev-yachine","Lev Yachine","Yachine","Russie","GB",[],"GB","legende","Dynamo Moscou",1929,true,90,99,100,74,95,190,14],["cafu","Cafu","Cafu","Brésil","DD",[],"DEF","legende","AC Milan",1970,true,89,95,99,92,95,190,15],["lamine-yamal","Lamine Yamal","Yamal","Espagne","AD",["MO"],"ATT","actuel","FC Barcelone",2007,true,95,93,93,95,94,188,16],["rodri","Rodri","Rodri","Espagne","MDC",["MC"],"MIL","actuel","Manchester City",1996,true,90,96,95,93,94,188,17],["manuel-neuer","Manuel Neuer","Neuer","Allemagne","GB",[],"GB","actuel","Bayern Munich",1986,true,90,96,97,90,94,188,18],["harry-kane","Harry Kane","Kane","Angleterre","BU",["MO"],"ATT","actuel","Bayern Munich",1993,true,93,94,92,89,93,186,19],["ousmane-dembele","Ousmane Dembélé","Dembélé","France","AD",["BU","AG"],"ATT","actuel","Paris Saint-Germain",1997,true,92,93,92,93,93,186,20],["erling-haaland","Erling Haaland","Haaland","Norvège","BU",[],"ATT","actuel","Manchester City",2000,true,94,93,91,86,92,184,21],["mohamed-salah","Mohamed Salah","Salah","Égypte","AD",["BU"],"ATT","actuel","Liverpool FC",1992,true,93,93,91,82,91,182,22],["george-weah","George Weah","Weah","Liberia","BU",[],"ATT","legende","AC Milan",1966,false,85,93,91,79,90,180,23],["achraf-hakimi","Achraf Hakimi","Hakimi","Maroc","DD",["AD"],"DEF","actuel","Paris Saint-Germain",1998,true,87,89,92,86,89,178,24],["pau-cubarsi","Pau Cubarsí","Cubarsí","Espagne","DC",[],"DEF","actuel","FC Barcelone",2007,true,82,86,86,92,86,172,25],["unai-simon","Unai Simón","Unai Simón","Espagne","GB",[],"GB","actuel","Athletic Bilbao",1997,true,79,87,89,82,85,170,26],["yoane-wissa","Yoane Wissa","Wissa","République démocratique du Congo","BU",["AG"],"ATT","heros-national","Newcastle United",1996,true,66,80,78,64,75,150,27],["abdukodir-khusanov","Abdukodir Khusanov","Khusanov","Ouzbékistan","DC",["DD"],"DEF","heros-national","Manchester City",2004,true,64,78,78,72,75,150,28],["emmanuel-sanon","Emmanuel Sanon","Sanon","Haïti","BU",[],"ATT","heros-national","Don Bosco FC",1951,true,62,76,74,46,70,140,29],["mousa-al-tamari","Mousa Al-Tamari","Al-Tamari","Jordanie","AD",[],"ATT","heros-national","Stade Rennais",1997,true,60,75,74,58,70,140,30],["eldor-shomurodov","Eldor Shomurodov","Shomurodov","Ouzbékistan","BU",[],"ATT","heros-national","İstanbul Başakşehir",1995,true,60,74,72,52,69,138,31],["wilson-isidor","Wilson Isidor","Isidor","Haïti","BU",[],"ATT","heros-national","Sunderland AFC",2000,true,56,73,71,54,67,134,32],["duckens-nazon","Duckens Nazon","Nazon","Haïti","BU",["MO"],"ATT","heros-national","CSKA Sofia",1994,true,58,72,70,48,66,132,33],["johny-placide","Johny Placide","Placide","Haïti","GB",[],"GB","heros-national","SC Bastia",1988,true,55,70,73,48,66,132,34],["leandro-bacuna","Leandro Bacuna","L. Bacuna","Curaçao","MC",["DD"],"MIL","heros-national","Iğdır FK",1991,true,50,68,68,44,62,124,35],["dailon-livramento","Dailon Livramento","Livramento","Cap-Vert","BU",[],"ATT","heros-national","Hellas Vérone",2001,true,48,69,67,42,62,124,36],["alessandro-nesta","Alessandro Nesta","Nesta","Italie","DC",[],"DEF","legende","AC Milan",1976,true,88,97,99,89,95,190,36],["daniel-alves-da-silva","Dani Alves","Dani Alves","Brésil","DD",["AD"],"DEF","legende","FC Barcelone",1983,true,91,94,96,90,94,188,51],["sergio-busquets-burgos","Sergio Busquets","Busquets","Espagne","MDC",["MC"],"MIL","legende","FC Barcelone",1988,true,90,95,97,93,94,188,54],["dennis-bergkamp","Dennis Bergkamp","Bergkamp","Pays-Bas","MO",["BU"],"MIL","legende","Arsenal",1969,true,89,96,95,88,94,188,55],["frank-lampard","Frank Lampard","Lampard","Angleterre","MC",["MO"],"MIL","legende","Chelsea",1978,true,91,94,93,91,93,186,62],["clarence-seedorf","Clarence Seedorf","Seedorf","Pays-Bas","MC",["MO","MDC"],"MIL","legende","AC Milan",1976,true,88,95,95,90,93,186,65],["paul-scholes","Paul Scholes","Scholes","Angleterre","MC",["MO"],"MIL","legende","Manchester United",1974,true,88,95,94,90,93,186,66],["roy-keane","Roy Keane","Keane","Irlande","MDC",["MC"],"MIL","legende","Manchester United",1971,true,88,94,96,88,93,186,67],["claude-makelele","Claude Makélélé","Makélélé","France","MDC",["MC"],"MIL","legende","Chelsea",1973,true,86,94,98,89,93,186,69],["hristo-stoichkov","Hristo Stoichkov","Stoichkov","Bulgarie","AG",["BU"],"ATT","legende","FC Barcelone",1966,true,88,95,94,85,92,184,74],["robin-van-persie","Robin van Persie","Van Persie","Pays-Bas","BU",["AG"],"ATT","legende","Arsenal",1983,true,88,94,93,88,92,184,75],["riyad-mahrez","Riyad Mahrez","Mahrez","Algérie","AD",["AG"],"ATT","actuel","Manchester City",1991,true,88,91,92,80,90,180,84],["asamoah-gyan","Asamoah Gyan","Gyan","Ghana","BU",[],"ATT","heros-national","Sunderland",1985,true,78,86,86,80,84,168,90],["alessandro-del-piero","Alessandro Del Piero","Del Piero","Italie","MO",["BU","AG"],"MIL","legende","Juventus",1974,true,92,96,95,92,95,190,106],["oliver-kahn","Oliver Kahn","Kahn","Allemagne","GB",[],"GB","legende","Bayern Munich",1969,true,91,97,99,88,95,190,110],["marcelo-vieira","Marcelo","Marcelo","Brésil","DG",["AG"],"DEF","legende","Real Madrid",1988,true,91,96,98,91,95,190,114],["gabriel-batistuta","Gabriel Batistuta","Batistuta","Argentine","BU",[],"ATT","legende","Fiorentina",1969,true,91,96,95,90,94,188,120],["casemiro","Casemiro","Casemiro","Brésil","MDC",["MC"],"MIL","actuel","Real Madrid",1992,true,91,95,97,88,94,188,121],["david-villa","David Villa","Villa","Espagne","BU",["AG"],"ATT","legende","FC Barcelone",1981,true,91,95,94,91,94,188,122],["franck-ribery","Franck Ribéry","Ribéry","France","AG",["MO"],"ATT","legende","Bayern Munich",1983,true,89,96,95,88,94,188,128],["petr-cech","Petr Čech","Čech","Tchéquie","GB",[],"GB","legende","Chelsea",1982,true,89,96,98,82,94,188,129],["john-terry","John Terry","Terry","Angleterre","DC",[],"DEF","legende","Chelsea",1980,true,88,96,98,88,94,188,131],["xabi-alonso","Xabi Alonso","Alonso","Espagne","MDC",["MC"],"MIL","legende","Real Madrid",1981,true,87,96,97,90,94,188,133],["carlos-tevez","Carlos Tévez","Tévez","Argentine","BU",["MO"],"ATT","legende","Juventus",1984,true,92,94,93,91,93,186,134],["fernando-torres","Fernando Torres","Torres","Espagne","BU",[],"ATT","legende","Liverpool",1984,true,92,94,93,90,93,186,135],["angel-di-maria","Ángel Di María","Di María","Argentine","AD",["AG","MO"],"ATT","actuel","Real Madrid",1988,true,92,94,94,91,93,186,136],["mesut-ozil","Mesut Özil","Özil","Allemagne","MO",["MC"],"MIL","legende","Real Madrid",1988,true,90,95,95,89,93,186,137],["edwin-van-der-sar","Edwin van der Sar","Van der Sar","Pays-Bas","GB",[],"GB","legende","Manchester United",1970,true,88,95,97,85,93,186,139],["rio-ferdinand","Rio Ferdinand","Ferdinand","Angleterre","DC",[],"DEF","legende","Manchester United",1978,true,87,95,97,87,93,186,142],["ashley-cole","Ashley Cole","Cole","Angleterre","DG",[],"DEF","legende","Chelsea",1980,true,86,95,98,86,93,186,144],["ronald-koeman","Ronald Koeman","Koeman","Pays-Bas","DC",["MDC"],"DEF","legende","FC Barcelone",1963,true,84,96,98,85,93,186,146],["james-rodriguez","James Rodríguez","James","Colombie","MO",["AD","MC"],"MIL","actuel","Real Madrid",1991,true,91,93,92,88,92,184,148],["radamel-falcao","Radamel Falcao","Falcao","Colombie","BU",[],"ATT","actuel","AS Monaco",1986,true,90,94,93,87,92,184,149],["david-alaba","David Alaba","Alaba","Autriche","DC",["DG","MDC"],"DEF","actuel","Bayern Munich",1992,false,88,94,96,84,92,184,151],["filippo-inzaghi","Filippo Inzaghi","Inzaghi","Italie","BU",[],"ATT","legende","AC Milan",1973,true,88,94,93,87,92,184,152],["hernan-crespo","Hernán Crespo","Crespo","Argentine","BU",[],"ATT","legende","Inter Milan",1975,true,87,94,93,87,92,184,154],["nemanja-vidic","Nemanja Vidić","Vidić","Serbie","DC",[],"DEF","legende","Manchester United",1981,true,85,95,97,82,92,184,155],["jaap-stam","Jaap Stam","Stam","Pays-Bas","DC",[],"DEF","legende","Manchester United",1972,true,83,95,97,82,92,184,157],["gaetano-scirea","Gaetano Scirea","Scirea","Italie","DC",["MDC"],"DEF","legende","Juventus",1953,true,80,96,98,82,92,184,158],["arturo-vidal","Arturo Vidal","Vidal","Chili","MC",["MDC"],"MIL","actuel","Juventus",1987,true,88,93,93,86,91,182,159],["emilio-butragueno","Emilio Butragueño","Butragueño","Espagne","BU",[],"ATT","legende","Real Madrid",1963,true,83,94,93,84,91,182,163],["michael-essien","Michael Essien","Essien","Ghana","MC",["MDC"],"MIL","legende","Chelsea",1982,true,82,93,95,83,90,180,170],["bixente-lizarazu","Bixente Lizarazu","Lizarazu","France","DG",[],"DEF","legende","Bayern Munich",1969,true,82,92,96,83,90,180,171],["djalma-santos","Djalma Santos","Djalma Santos","Brésil","DD",[],"DEF","legende","Palmeiras",1929,true,76,95,98,80,90,180,172],["mohamed-aboutrika","Mohamed Aboutrika","Aboutrika","Égypte","MO",["BU"],"MIL","heros-national","Al Ahly",1978,false,84,91,91,82,89,178,175],["ivan-zamorano","Iván Zamorano","Zamorano","Chili","BU",[],"ATT","heros-national","Inter Milan",1967,true,83,92,92,82,89,178,177],["claudio-bravo","Claudio Bravo","Bravo","Chili","GB",[],"GB","legende","FC Barcelone",1983,true,81,91,95,80,89,178,178],["gunter-netzer","Günter Netzer","Netzer","Allemagne","MO",["MC"],"MIL","legende","Borussia Mönchengladbach",1944,true,78,94,93,78,89,178,179],["marcelo-salas","Marcelo Salas","Salas","Chili","BU",[],"ATT","heros-national","Lazio",1974,true,81,91,91,80,88,176,181],["hossam-hassan","Hossam Hassan","Hossam Hassan","Égypte","BU",[],"ATT","heros-national","Al Ahly",1966,true,80,91,91,78,88,176,183],["jorge-campos","Jorge Campos","Campos","Mexique","GB",[],"GB","heros-national","UNAM Pumas",1966,true,80,91,94,80,88,176,184],["alvaro-recoba","Álvaro Recoba","Recoba","Uruguay","AG",["MO"],"ATT","legende","Inter Milan",1976,true,80,91,91,80,88,176,186],["shinji-kagawa","Shinji Kagawa","Kagawa","Japon","MO",["MC"],"MIL","actuel","Borussia Dortmund",1989,true,84,89,89,82,87,174,188],["tim-cahill","Tim Cahill","Cahill","Australie","MO",["BU"],"MIL","heros-national","Everton",1979,true,83,89,89,80,87,174,189],["clint-dempsey","Clint Dempsey","Dempsey","États-Unis","MO",["BU"],"MIL","heros-national","Fulham",1983,true,82,89,89,80,87,174,190],["samuel-kuffour","Samuel Kuffour","Kuffour","Ghana","DC",[],"DEF","heros-national","Bayern Munich",1976,true,75,89,94,76,86,172,192],["andriy-yarmolenko","Andriy Yarmolenko","Yarmolenko","Ukraine","AD",["BU"],"ATT","actuel","Dynamo Kyiv",1989,true,79,88,89,77,85,170,193],["cuauhtemoc-blanco","Cuauhtémoc Blanco","Blanco","Mexique","MO",["BU"],"MIL","heros-national","Club América",1973,true,78,88,89,77,85,170,194],["atiba-hutchinson","Atiba Hutchinson","Hutchinson","Canada","MC",["MDC"],"MIL","heros-national","Beşiktaş",1983,true,71,86,87,70,82,164,196],["didier-six","Didier Six","Six","France","AG",["BU"],"ATT","legende","VfB Stuttgart",1954,true,70,87,87,70,82,164,197],["dwayne-de-rosario","Dwayne De Rosario","De Rosario","Canada","MO",["AD"],"MIL","heros-national","Houston Dynamo",1978,false,70,85,86,69,81,162,198],["carlos-ruiz","Carlos Ruiz","Ruiz","Guatemala","BU",[],"ATT","heros-national","LA Galaxy",1979,false,69,84,85,68,80,160,199],["dida","Dida","Dida","Brésil","GB",[],"GB","legende","AC Milan",1973,true,85,91,94,88,90,180,201],["andre-onana","André Onana","Onana","Cameroun","GB",[],"GB","actuel","Inter Milan",1996,true,84,87,90,85,87,174,204],["yassine-bounou","Yassine Bounou","Bounou","Maroc","GB",[],"GB","actuel","Séville FC",1991,true,85,90,93,88,90,180,205],["essam-el-hadary","Essam El-Hadary","El-Hadary","Égypte","GB",[],"GB","legende","Al Ahly",1973,true,78,88,91,86,87,174,206],["bruce-grobbelaar","Bruce Grobbelaar","Grobbelaar","Zimbabwe","GB",[],"GB","legende","Liverpool",1957,false,77,87,90,85,86,172,207],["rinat-dasaev","Rinat Dasaev","Dasaev","Russie","GB",[],"GB","legende","Spartak Moscou",1957,true,75,88,90,84,86,172,208],["gary-neville","Gary Neville","Neville","Angleterre","DD",["DC"],"DEF","legende","Manchester United",1975,true,84,90,94,89,90,180,210],["kyle-walker","Kyle Walker","Walker","Angleterre","DD",["DC"],"DEF","actuel","Manchester City",1990,true,88,91,95,90,91,182,212],["joao-cancelo","João Cancelo","Cancelo","Portugal","DD",["DC"],"DEF","actuel","Manchester City",1994,true,88,91,94,89,91,182,213],["maicon","Maicon","Maicon","Brésil","DD",["DC"],"DEF","legende","Inter Milan",1981,true,84,92,95,89,91,182,214],["jordi-alba","Jordi Alba","Alba","Espagne","DG",["AG"],"DEF","actuel","FC Barcelone",1989,true,88,92,95,90,92,184,216],["andrew-robertson","Andrew Robertson","Robertson","Écosse","DG",["AG"],"DEF","actuel","Liverpool",1994,false,88,91,95,89,91,182,217],["theo-hernandez","Theo Hernández","Hernández","France","DG",["AG"],"DEF","actuel","AC Milan",1997,true,90,93,96,90,93,186,218],["patrice-evra","Patrice Evra","Evra","France","DG",["AG"],"DEF","legende","Manchester United",1981,true,86,92,95,90,91,182,219],["roberto-ayala","Roberto Ayala","Ayala","Argentine","DC",["DD"],"DEF","legende","Valence CF",1973,true,80,91,96,89,90,180,220],["gerard-pique","Gerard Piqué","Piqué","Espagne","DC",["DD"],"DEF","legende","FC Barcelone",1987,true,90,94,97,91,94,188,221],["thiago-silva","Thiago Silva","Silva","Brésil","DC",["DD"],"DEF","actuel","Paris Saint-Germain",1984,true,90,94,97,91,94,188,222],["ronald-araujo","Ronald Araújo","Araújo","Uruguay","DC",["DD"],"DEF","actuel","FC Barcelone",1999,true,87,91,95,88,91,182,224],["marcel-desailly","Marcel Desailly","Desailly","France","DC",["DD"],"DEF","legende","AC Milan",1968,true,85,94,97,90,93,186,225],["sol-campbell","Sol Campbell","Campbell","Angleterre","DC",["DD"],"DEF","legende","Arsenal",1974,true,82,92,96,89,91,182,226],["laurent-blanc","Laurent Blanc","Blanc","France","DC",["DD"],"DEF","legende","Manchester United",1965,true,84,93,97,90,92,184,227],["fernando-hierro","Fernando Hierro","Hierro","Espagne","DC",["DD"],"DEF","legende","Real Madrid",1968,true,86,94,97,90,93,186,228],["javier-mascherano","Javier Mascherano","Mascherano","Argentine","MDC",["MC"],"MIL","legende","Liverpool",1984,true,87,93,96,90,92,184,230],["david-silva","David Silva","Silva","Espagne","MO",["MC"],"MIL","legende","Manchester City",1986,true,89,94,97,91,93,186,238],["cesc-fabregas","Cesc Fàbregas","Fàbregas","Espagne","MC",["MDC"],"MIL","legende","Arsenal",1987,true,88,93,96,90,92,184,239],["eden-hazard","Eden Hazard","Hazard","Belgique","AG",["AD"],"ATT","legende","Chelsea",1991,true,94,95,98,92,95,190,241],["nani","Nani","Nani","Portugal","AG",["AD"],"ATT","legende","Manchester United",1986,true,87,91,94,89,91,182,242],["ruud-van-nistelrooy","Ruud van Nistelrooy","Nistelrooy","Pays-Bas","BU",["AG"],"ATT","legende","Manchester United",1976,true,89,95,98,91,94,188,245],["kalusha-bwalya","Kalusha Bwalya","Bwalya","Zambie","AG",["AD"],"ATT","heros-national","PSV Eindhoven",1963,false,74,87,91,88,86,172,247],["benni-mccarthy","Benni McCarthy","McCarthy","Afrique du Sud","BU",["AG"],"ATT","heros-national","Blackburn Rovers",1977,true,77,88,92,88,87,174,248],["michael-olunga","Michael Olunga","Olunga","Kenya","BU",["AG"],"ATT","heros-national","Al-Duhail",1994,false,72,84,88,85,83,166,250],["harry-kewell","Harry Kewell","Kewell","Australie","AG",["AD"],"ATT","heros-national","Liverpool",1978,true,83,90,93,90,89,178,252],["paolo-guerrero","Paolo Guerrero","Guerrero","Pérou","BU",["AG"],"ATT","heros-national","Bayern Munich",1984,true,86,91,94,91,91,182,254],["claudio-pizarro","Claudio Pizarro","Pizarro","Pérou","BU",["AG"],"ATT","heros-national","Bayern Munich",1978,false,84,90,93,90,90,180,255],["salvador-cabanas","Salvador Cabañas","Cabañas","Paraguay","BU",["AG"],"ATT","heros-national","Club América",1980,false,78,89,92,89,88,176,256],["roque-santa-cruz","Roque Santa Cruz","Cruz","Paraguay","BU",["AG"],"ATT","heros-national","Bayern Munich",1981,true,80,89,92,89,88,176,257],["tim-howard","Tim Howard","Howard","États-Unis","GB",[],"GB","heros-national","Everton",1979,true,87,91,95,91,91,182,259],["shunsuke-nakamura","Shunsuke Nakamura","Nakamura","Japon","MO",["MC"],"MIL","heros-national","Celtic",1978,true,80,89,92,89,88,176,260],["mehdi-mahdavikia","Mehdi Mahdavikia","Mahdavikia","Iran","DD",["DC"],"DEF","heros-national","Hambourg",1977,true,77,88,91,88,87,174,261],["sun-jihai","Sun Jihai","Jihai","Chine","DD",["DC"],"DEF","heros-national","Manchester City",1977,true,70,83,87,85,82,164,262],["bora-milutinovic","Bora Milutinović","Milutinović","Serbie","MC",["MDC"],"MIL","legende","Mexique",1944,false,70,84,88,85,82,164,263],["bashar-abdullah","Bashar Abdullah","Abdullah","Koweït","BU",["AG"],"ATT","heros-national","Al-Kuwait",1977,false,67,82,86,85,80,160,264],["ali-karimi","Ali Karimi","Karimi","Iran","MO",["MC"],"MIL","heros-national","Bayern Munich",1978,false,78,88,91,88,87,174,265],["ramon-vega","Ramon Vega","Vega","Suisse","DC",["DD"],"DEF","heros-national","Tottenham",1971,true,66,82,86,83,80,160,266],["george-hagi","George Hagi","Hagi","Roumanie","MO",["MC"],"MIL","heros-national","Galatasaray",1965,true,91,96,98,93,95,190,267],["gheorghe-popescu","Gheorghe Popescu","Popescu","Roumanie","DC",["DD"],"DEF","heros-national","FC Barcelone",1967,true,78,90,94,89,89,178,268],["zvonimir-boban","Zvonimir Boban","Boban","Croatie","MC",["MDC"],"MIL","heros-national","AC Milan",1968,true,83,92,95,90,91,182,270],["dejan-savicevic","Dejan Savićević","Savićević","Monténégro","MO",["MC"],"MIL","heros-national","AC Milan",1966,true,78,91,94,89,89,178,272],["predrag-mijatovic","Predrag Mijatović","Mijatović","Monténégro","BU",["AG"],"ATT","heros-national","Real Madrid",1969,true,77,90,93,88,88,176,273],["dimitar-berbatov","Dimitar Berbatov","Berbatov","Bulgarie","BU",["AG"],"ATT","heros-national","Manchester United",1981,false,89,92,95,91,92,184,274],["tomas-rosicky","Tomáš Rosický","Rosický","Tchéquie","MO",["MC"],"MIL","heros-national","Arsenal",1980,true,82,90,93,89,89,178,276],["goran-pandev","Goran Pandev","Pandev","Macédoine du Nord","BU",["AG"],"ATT","heros-national","Inter Milan",1983,false,78,88,91,88,87,174,278],["seydou-keita","Seydou Keita","Keita","Mali","MC",["MDC"],"MIL","heros-national","FC Barcelone",1980,false,76,88,91,87,86,172,279],["kolo-toure","Kolo Touré","Touré","Côte d’Ivoire","DC",["DD"],"DEF","heros-national","Arsenal",1981,true,81,90,93,90,89,178,280],["pierre-emerick-aubameyang","Pierre-Emerick Aubameyang","Aubameyang","Gabon","BU",["AG"],"ATT","heros-national","Arsenal",1989,false,90,93,96,92,93,186,281],["thomas-partey","Thomas Partey","Partey","Ghana","MDC",["MC"],"MIL","actuel","Arsenal",1993,true,83,89,92,87,88,176,283],["kalidou-koulibaly","Kalidou Koulibaly","Koulibaly","Sénégal","DC",["DD"],"DEF","actuel","Naples",1991,true,88,92,96,90,92,184,284],["sofyan-amrabat","Sofyan Amrabat","Amrabat","Maroc","MDC",["MC"],"MIL","actuel","Fiorentina",1996,false,85,89,92,88,89,178,285],["edgar-davids","Edgar Davids","Davids","Pays-Bas","MC",["MDC"],"MIL","legende","Juventus",1973,true,88,94,97,90,93,186,286],["rui-costa","Rui Costa","Costa","Portugal","MO",["MC"],"MIL","legende","AC Milan",1972,true,88,94,97,91,93,186,287],["deco","Deco","Deco","Portugal","MC",["MDC"],"MIL","legende","FC Barcelone",1977,true,87,93,96,90,92,184,288],["guti","Guti","Guti","Espagne","MO",["MC"],"MIL","legende","Real Madrid",1976,true,85,91,95,89,91,182,289],["gianluca-vialli","Gianluca Vialli","Vialli","Italie","BU",["AG"],"ATT","legende","Juventus",1964,true,85,93,96,90,92,184,290],["christian-vieri","Christian Vieri","Vieri","Italie","BU",["AG"],"ATT","legende","Inter Milan",1973,true,88,94,97,91,93,186,291],["francesco-toldo","Francesco Toldo","Toldo","Italie","GB",[],"GB","legende","Inter Milan",1971,true,80,90,94,88,89,178,292],["walter-zenga","Walter Zenga","Zenga","Italie","GB",[],"GB","legende","Inter Milan",1960,true,83,92,96,89,91,182,293],["peter-shilton","Peter Shilton","Shilton","Angleterre","GB",[],"GB","legende","Nottingham Forest",1949,true,83,94,97,90,92,184,295],["david-seaman","David Seaman","Seaman","Angleterre","GB",[],"GB","legende","Arsenal",1963,true,84,92,95,90,91,182,296],["ray-clemence","Ray Clemence","Clemence","Angleterre","GB",[],"GB","legende","Liverpool",1948,false,79,91,94,88,89,178,297],["fabien-barthez","Fabien Barthez","Barthez","France","GB",[],"GB","legende","Manchester United",1971,true,86,93,96,91,92,184,298],["bernard-lama","Bernard Lama","Lama","France","GB",[],"GB","legende","Paris Saint-Germain",1963,true,78,88,92,87,87,174,299],["basile-boli","Basile Boli","Boli","France","DC",["DD"],"DEF","legende","Olympique de Marseille",1967,false,80,89,93,88,88,176,300],["marius-tresor","Marius Trésor","Trésor","France","DC",["DD"],"DEF","legende","Girondins Bordeaux",1950,true,76,90,94,87,88,176,301],["patrick-battiston","Patrick Battiston","Battiston","France","DC",["DD"],"DEF","legende","Girondins Bordeaux",1957,true,74,87,91,86,85,170,302],["jean-tigana","Jean Tigana","Tigana","France","MC",["MDC"],"MIL","legende","Girondins Bordeaux",1955,true,82,92,95,89,90,180,303],["alain-giresse","Alain Giresse","Giresse","France","MO",["MC"],"MIL","legende","Girondins Bordeaux",1952,true,82,93,96,89,91,182,304],["youri-djorkaeff","Youri Djorkaeff","Djorkaeff","France","MO",["MC"],"MIL","legende","Inter Milan",1968,true,83,91,94,89,90,180,305],["david-trezeguet","David Trezeguet","Trezeguet","France","BU",["AG"],"ATT","legende","Juventus",1977,true,90,95,98,92,94,188,306],["djibril-cisse","Djibril Cissé","Cissé","France","BU",["AG"],"ATT","legende","Liverpool",1981,true,82,88,91,88,88,176,309],["ludovic-giuly","Ludovic Giuly","Giuly","France","AD",["AG"],"ATT","legende","FC Barcelone",1976,false,81,89,92,88,88,176,310],["nicolas-anelka","Nicolas Anelka","Anelka","France","BU",["AG"],"ATT","legende","Chelsea",1979,true,88,92,95,90,92,184,311],["robert-pires","Robert Pirès","Pirès","France","AG",["AD"],"ATT","legende","Arsenal",1973,true,88,93,96,91,93,186,312],["sylvain-wiltord","Sylvain Wiltord","Wiltord","France","AD",["AG"],"ATT","legende","Arsenal",1974,true,80,89,92,88,88,176,313],["claude-abbes","Claude Abbes","Abbes","France","GB",[],"GB","legende","Saint-Étienne",1927,true,60,82,86,80,78,156,314],["hugo-lloris","Hugo Lloris","Lloris","France","GB",[],"GB","actuel","Tottenham",1986,true,94,95,98,93,95,190,315],["jordan-pickford","Jordan Pickford","Pickford","Angleterre","GB",[],"GB","actuel","Everton",1994,true,88,91,94,90,91,182,321],["yann-sommer","Yann Sommer","Sommer","Suisse","GB",[],"GB","actuel","Inter Milan",1988,true,87,91,94,89,91,182,323],["guglielmo-vicario","Guglielmo Vicario","Vicario","Italie","GB",[],"GB","actuel","Tottenham",1996,false,82,87,90,86,87,174,324],["rogerio-ceni","Rogério Ceni","Ceni","Brésil","GB",[],"GB","legende","São Paulo",1973,false,78,91,94,88,89,178,325],["julio-cesar","Júlio César","César","Brésil","GB",[],"GB","legende","Inter Milan",1979,true,84,92,95,89,91,182,326],["marcos","Marcos","Marcos","Brésil","GB",[],"GB","legende","Palmeiras",1973,true,80,90,93,88,89,178,327],["fernando-muslera","Fernando Muslera","Muslera","Uruguay","GB",[],"GB","actuel","Galatasaray",1986,true,82,89,92,88,88,176,328],["oscar-cordoba","Óscar Córdoba","Córdoba","Colombie","GB",[],"GB","legende","Boca Juniors",1970,true,77,89,92,89,87,174,329],["faryd-mondragon","Faryd Mondragón","Mondragón","Colombie","GB",[],"GB","heros-national","Galatasaray",1971,true,77,88,91,89,87,174,330],["brad-friedel","Brad Friedel","Friedel","États-Unis","GB",[],"GB","heros-national","Blackburn Rovers",1971,true,78,89,92,88,87,174,331],["jens-lehmann","Jens Lehmann","Lehmann","Allemagne","GB",[],"GB","legende","Arsenal",1969,true,84,92,95,89,91,182,332],["sepp-maier","Sepp Maier","Maier","Allemagne","GB",[],"GB","legende","Bayern Munich",1944,true,82,94,97,89,92,184,333],["berti-vogts","Berti Vogts","Vogts","Allemagne","DD",["DC"],"DEF","legende","Borussia Mönchengladbach",1946,true,80,91,95,88,90,180,334],["jurgen-kohler","Jürgen Kohler","Kohler","Allemagne","DC",["DD"],"DEF","legende","Borussia Dortmund",1965,true,82,92,96,89,91,182,335],["andreas-brehme","Andreas Brehme","Brehme","Allemagne","DG",["AG"],"DEF","legende","Inter Milan",1960,true,83,93,96,89,91,182,336],["michael-ballack","Michael Ballack","Ballack","Allemagne","MC",["MDC"],"MIL","legende","Chelsea",1976,true,91,95,98,92,95,190,338],["bastian-schweinsteiger","Bastian Schweinsteiger","Schweinsteiger","Allemagne","MC",["MDC"],"MIL","legende","Bayern Munich",1984,true,93,96,99,93,96,192,339],["jurgen-klinsmann","Jürgen Klinsmann","Klinsmann","Allemagne","BU",["AG"],"ATT","legende","Bayern Munich",1964,true,90,95,98,92,94,188,341],["rudi-voller","Rudi Völler","Völler","Allemagne","BU",["AG"],"ATT","legende","AS Roma",1960,true,86,94,97,90,93,186,342],["uwe-seeler","Uwe Seeler","Seeler","Allemagne","BU",["AG"],"ATT","legende","Hambourg",1936,true,84,96,98,90,94,188,345],["alan-shearer","Alan Shearer","Shearer","Angleterre","BU",["AG"],"ATT","legende","Newcastle United",1970,true,94,97,99,94,97,194,346],["gary-lineker","Gary Lineker","Lineker","Angleterre","BU",["AG"],"ATT","legende","Tottenham",1960,true,90,96,98,92,95,190,347],["alan-hansen","Alan Hansen","Hansen","Écosse","DC",["DD"],"DEF","legende","Liverpool",1955,false,80,92,96,88,90,180,349],["graeme-souness","Graeme Souness","Souness","Écosse","MC",["MDC"],"MIL","legende","Liverpool",1953,false,81,92,96,89,91,182,352],["ian-rush","Ian Rush","Rush","Pays de Galles","BU",["AG"],"ATT","legende","Liverpool",1961,false,87,95,98,91,94,188,353],["gianfranco-zola","Gianfranco Zola","Zola","Italie","MO",["MC"],"MIL","legende","Chelsea",1966,true,88,93,96,90,92,184,355],["giuseppe-bergomi","Giuseppe Bergomi","Bergomi","Italie","DC",["DD"],"DEF","legende","Inter Milan",1963,true,83,93,96,89,91,182,356],["marco-tardelli","Marco Tardelli","Tardelli","Italie","MC",["MDC"],"MIL","legende","Juventus",1954,true,82,93,96,89,91,182,357],["gennaro-gattuso","Gennaro Gattuso","Gattuso","Italie","MDC",["MC"],"MIL","legende","AC Milan",1978,true,90,92,96,91,93,186,358],["daniele-de-rossi","Daniele De Rossi","Rossi","Italie","MDC",["MC"],"MIL","legende","AS Roma",1983,true,88,92,96,90,92,184,359],["andrea-barzagli","Andrea Barzagli","Barzagli","Italie","DC",["DD"],"DEF","legende","Juventus",1981,true,82,92,96,89,91,182,360],["giorgio-chiellini","Giorgio Chiellini","Chiellini","Italie","DC",["DD"],"DEF","legende","Juventus",1984,true,93,95,98,93,95,190,361],["leonardo-bonucci","Leonardo Bonucci","Bonucci","Italie","DC",["DD"],"DEF","legende","Juventus",1987,true,90,93,97,91,93,186,362],["antonio-di-natale","Antonio Di Natale","Natale","Italie","BU",["AG"],"ATT","legende","Udinese",1977,false,86,92,95,90,91,182,363],["mario-balotelli","Mario Balotelli","Balotelli","Italie","BU",["AG"],"ATT","actuel","Manchester City",1990,true,92,90,93,91,91,182,364],["gianluca-zambrotta","Gianluca Zambrotta","Zambrotta","Italie","DG",["AG"],"DEF","legende","FC Barcelone",1977,true,84,92,96,90,91,182,365],["christian-panucci","Christian Panucci","Panucci","Italie","DD",["DC"],"DEF","legende","Real Madrid",1973,true,78,90,94,88,88,176,366],["dani-carvajal","Dani Carvajal","Carvajal","Espagne","DD",["DC"],"DEF","actuel","Real Madrid",1992,true,90,94,97,91,94,188,367],["cesar-azpilicueta","César Azpilicueta","Azpilicueta","Espagne","DD",["DC"],"DEF","actuel","Chelsea",1989,true,87,91,95,90,91,182,368],["marcos-senna","Marcos Senna","Senna","Espagne","MDC",["MC"],"MIL","legende","Villarreal",1976,true,80,90,94,88,89,178,369],["juan-mata","Juan Mata","Mata","Espagne","MO",["MC"],"MIL","actuel","Chelsea",1988,true,88,91,94,90,91,182,370],["fernando-morientes","Fernando Morientes","Morientes","Espagne","BU",["AG"],"ATT","legende","Real Madrid",1976,true,84,92,95,89,91,182,371],["sergio-aguero","Sergio Agüero","Agüero","Argentine","BU",["AG"],"ATT","legende","Manchester City",1988,true,97,97,99,94,97,194,372],["juan-sebastian-veron","Juan Sebastián Verón","Verón","Argentine","MC",["MDC"],"MIL","legende","Manchester United",1975,true,86,93,96,90,92,184,373],["javier-saviola","Javier Saviola","Saviola","Argentine","BU",["AG"],"ATT","legende","FC Barcelone",1981,true,85,91,94,89,90,180,374],["ariel-ortega","Ariel Ortega","Ortega","Argentine","MO",["MC"],"MIL","legende","River Plate",1974,true,84,91,94,89,90,180,375],["esteban-cambiasso","Esteban Cambiasso","Cambiasso","Argentine","MDC",["MC"],"MIL","legende","Inter Milan",1980,true,84,92,96,89,91,182,376],["diego-simeone","Diego Simeone","Simeone","Argentine","MDC",["MC"],"MIL","legende","Atlético Madrid",1970,true,88,93,96,91,93,186,377],["angel-correa","Ángel Correa","Correa","Argentine","AD",["AG"],"ATT","actuel","Atlético Madrid",1995,true,84,88,91,88,88,176,378],["gary-medel","Gary Medel","Medel","Chili","DC",["DD"],"DEF","actuel","Inter Milan",1987,true,84,89,93,89,89,178,379],["juan-cuadrado","Juan Cuadrado","Cuadrado","Colombie","AD",["AG"],"ATT","actuel","Juventus",1988,true,88,91,94,90,91,182,380],["freddy-guarin","Freddy Guarín","Guarín","Colombie","MC",["MDC"],"MIL","heros-national","Inter Milan",1986,true,78,88,91,88,87,174,381],["enner-valencia","Enner Valencia","Valencia","Équateur","BU",["AG"],"ATT","heros-national","Fenerbahçe",1989,true,84,89,92,90,89,178,383],["christian-benitez","Christian Benítez","Benítez","Équateur","BU",["AG"],"ATT","heros-national","Club América",1986,false,77,88,91,88,87,174,384],["paolo-montero","Paolo Montero","Montero","Uruguay","DC",["DD"],"DEF","legende","Juventus",1971,true,82,92,96,89,91,182,385],["edinson-cavani","Edinson Cavani","Cavani","Uruguay","BU",["AG"],"ATT","actuel","Naples",1987,true,94,96,98,93,96,192,388],["diego-godin","Diego Godín","Godín","Uruguay","DC",["DD"],"DEF","legende","Atlético Madrid",1986,true,89,94,97,92,94,188,389],["shaka-hislop","Shaka Hislop","Hislop","Trinité-et-Tobago","GB",[],"GB","heros-national","Reading",1969,true,70,84,88,86,82,164,390],["joseph-yobo","Joseph Yobo","Yobo","Nigeria","DC",["DD"],"DEF","heros-national","Everton",1980,true,77,88,92,88,87,174,391],["stephen-appiah","Stephen Appiah","Appiah","Ghana","MC",["MDC"],"MIL","heros-national","Fenerbahçe",1980,true,76,87,91,88,86,172,392],["tony-yeboah","Tony Yeboah","Yeboah","Ghana","BU",["AG"],"ATT","heros-national","Eintracht Francfort",1966,false,81,91,94,90,90,180,393],["el-hadji-diouf","El Hadji Diouf","Diouf","Sénégal","AG",["AD"],"ATT","heros-national","Liverpool",1981,true,84,89,92,90,89,178,395],["sami-al-jaber","Sami Al-Jaber","Al-Jaber","Arabie saoudite","BU",["AG"],"ATT","heros-national","Al-Hilal",1972,true,76,88,91,90,87,174,396],["brett-emerton","Brett Emerton","Emerton","Australie","DD",["DC"],"DEF","heros-national","Blackburn Rovers",1979,true,75,86,90,87,85,170,397],["rashidi-yekini","Rashidi Yekini","Yekini","Nigeria","BU",["AG"],"ATT","heros-national","Olympiakos",1963,true,77,90,93,89,88,176,398],["mabrouk-zaid","Mabrouk Zaid","Zaid","Arabie saoudite","GB",[],"GB","heros-national","Al-Ittihad",1979,true,65,82,86,85,80,160,399],["sascha-riether","Sascha Riether","Riether","Allemagne","DD",["DC"],"DEF","actuel","SC Fribourg",1983,false,67,82,86,83,80,160,400],["rivelino","Rivelino","Rivelino","Brésil","MO",[],"MIL","legende","Corinthians",1946,true,82,96,97,89,93,186,402],["tostao","Tostão","Tostão","Brésil","BU",[],"ATT","legende","Cruzeiro",1947,true,76,94,95,85,90,180,403],["falcao","Falcão","Falcão","Brésil","MC",[],"MIL","legende","AS Roma",1953,true,78,94,96,87,91,182,404],["careca","Careca","Careca","Brésil","BU",[],"ATT","legende","Napoli",1960,true,78,94,95,86,90,180,405],["bebeto","Bebeto","Bebeto","Brésil","BU",[],"ATT","legende","Deportivo La Coruña",1964,true,84,93,94,89,91,182,406],["dunga","Dunga","Dunga","Brésil","MDC",[],"MIL","legende","Fiorentina",1963,true,80,92,96,88,90,180,407],["juninho-pernambucano","Juninho Pernambucano","Pernambucano","Brésil","MO",[],"MIL","heros-national","Olympique Lyonnais",1975,true,83,94,97,89,92,184,408],["adriano","Adriano","Adriano","Brésil","BU",[],"ATT","legende","Inter Milan",1982,true,88,94,95,91,93,186,409],["robinho","Robinho","Robinho","Brésil","AG",[],"ATT","legende","Real Madrid",1984,true,86,91,92,89,90,180,410],["djalminha","Djalminha","Djalminha","Brésil","MO",[],"MIL","heros-national","Deportivo La Coruña",1970,false,72,91,94,82,87,174,411],["ze-roberto","Zé Roberto","Roberto","Brésil","MC",[],"MIL","legende","Bayern Munich",1974,true,78,91,94,86,89,178,412],["juninho-paulista","Juninho Paulista","Paulista","Brésil","MO",[],"MIL","legende","Atlético Madrid",1973,true,75,91,93,84,88,176,413],["mario-jardel","Mário Jardel","Jardel","Brésil","BU",[],"ATT","heros-national","FC Porto",1973,false,76,93,94,85,89,178,414],["carlos-alberto-torres","Carlos Alberto Torres","Torres","Brésil","DD",[],"DEF","legende","Santos",1944,true,83,97,98,89,94,188,415],["nilton-santos","Nílton Santos","Santos","Brésil","DG",[],"DEF","legende","Botafogo",1925,true,77,96,98,86,92,184,416],["domingos-da-guia","Domingos da Guia","Guia","Brésil","DC",[],"DEF","heros-national","Flamengo",1912,true,68,92,96,78,87,174,417],["zizinho","Zizinho","Zizinho","Brésil","MO",[],"MIL","legende","Bangu",1921,true,70,94,96,80,88,176,418],["ademir-de-menezes","Ademir de Menezes","Menezes","Brésil","BU",[],"ATT","legende","Vasco da Gama",1922,true,70,93,95,80,88,176,419],["daniel-bertoni","Daniel Bertoni","Bertoni","Argentine","AG",[],"ATT","legende","Fiorentina",1955,true,72,91,93,82,87,174,420],["claudio-caniggia","Claudio Caniggia","Caniggia","Argentine","AG",[],"ATT","legende","Atalanta",1967,true,82,93,94,87,90,180,421],["pablo-aimar","Pablo Aimar","Aimar","Argentine","MO",[],"MIL","legende","Valencia",1979,true,84,93,96,89,92,184,423],["walter-samuel","Walter Samuel","Samuel","Argentine","DC",[],"DEF","legende","Inter Milan",1978,true,82,94,96,89,92,184,424],["oscar-ruggeri","Oscar Ruggeri","Ruggeri","Argentine","DC",[],"DEF","legende","Real Madrid",1962,true,78,94,96,86,91,182,425],["amadeo-carrizo","Amadeo Carrizo","Carrizo","Argentine","GB",[],"GB","heros-national","River Plate",1926,true,72,93,96,82,88,176,426],["obdulio-varela","Obdulio Varela","Varela","Uruguay","MDC",[],"MIL","legende","Peñarol",1917,true,75,96,98,84,91,182,427],["jose-nasazzi","José Nasazzi","Nasazzi","Uruguay","DC",[],"DEF","legende","Nacional",1901,true,70,95,97,80,89,178,428],["hector-scarone","Héctor Scarone","Scarone","Uruguay","BU",[],"ATT","legende","Nacional",1898,true,68,95,96,78,88,176,429],["hector-chumpitaz","Héctor Chumpitaz","Chumpitaz","Pérou","DC",[],"DEF","legende","Universitario",1943,true,72,93,96,82,88,176,430],["mario-yepes","Mario Yepes","Yepes","Colombie","DC",[],"DEF","legende","AC Milan",1976,true,78,89,93,85,87,174,431],["freddy-rincon","Freddy Rincón","Rincón","Colombie","MC",[],"MIL","legende","Real Madrid",1966,true,77,91,94,85,88,176,432],["hernan-medford","Hernán Medford","Medford","Costa Rica","BU",[],"ATT","legende","Pachuca",1968,true,70,87,90,79,84,168,433],["andres-guardado","Andrés Guardado","Guardado","Mexique","MC",[],"MIL","legende","Real Betis",1986,true,82,89,92,87,88,176,434],["cobi-jones","Cobi Jones","Jones","États-Unis","AD",[],"ATT","legende","LA Galaxy",1970,true,70,86,90,78,83,166,435],["jan-koller","Jan Koller","Koller","Tchéquie","BU",[],"ATT","legende","Borussia Dortmund",1973,true,78,89,91,84,87,174,436],["adrian-mutu","Adrian Mutu","Mutu","Roumanie","BU",[],"ATT","heros-national","Fiorentina",1979,false,80,90,92,86,88,176,437],["anatoliy-tymoshchuk","Anatoliy Tymoshchuk","Tymoshchuk","Ukraine","MDC",[],"MIL","legende","Bayern Munich",1979,true,70,87,91,78,84,168,438],["freddie-ljungberg","Freddie Ljungberg","Ljungberg","Suède","AD",[],"ATT","legende","Arsenal",1977,true,83,91,93,88,90,180,439],["tomas-brolin","Tomas Brolin","Brolin","Suède","BU",[],"ATT","legende","Parma",1969,true,77,91,94,84,88,176,440],["brian-laudrup","Brian Laudrup","Laudrup","Danemark","AG",[],"ATT","legende","Rangers",1969,true,84,94,96,89,92,184,442],["christian-eriksen","Christian Eriksen","Eriksen","Danemark","MO",[],"MIL","actuel","Tottenham Hotspur",1992,true,88,93,95,91,92,184,443],["john-arne-riise","John Arne Riise","Riise","Norvège","DG",[],"DEF","legende","Liverpool",1980,true,78,89,92,85,87,174,444],["ole-gunnar-solskjr","Ole Gunnar Solskjær","Solskjær","Norvège","BU",[],"ATT","legende","Manchester United",1973,true,88,92,94,90,92,184,445],["sami-hyypia","Sami Hyypiä","Hyypiä","Finlande","DC",[],"DEF","legende","Liverpool",1973,true,78,91,94,85,89,178,447],["shinji-ono","Shinji Ono","Ono","Japon","MC",[],"MIL","legende","Feyenoord",1979,true,73,88,91,80,85,170,448],["shinji-okazaki","Shinji Okazaki","Okazaki","Japon","BU",[],"ATT","legende","Leicester City",1986,true,76,87,90,82,85,170,449],["keisuke-honda","Keisuke Honda","Honda","Japon","MO",[],"MIL","legende","AC Milan",1986,true,82,90,92,87,89,178,450],["mark-viduka","Mark Viduka","Viduka","Australie","BU",[],"ATT","legende","Leeds United",1975,true,77,90,92,84,87,174,451],["sunday-oliseh","Sunday Oliseh","Oliseh","Nigeria","MDC",[],"MIL","legende","Ajax",1974,true,76,90,93,84,87,174,452],["justo-villar","Justo Villar","Villar","Paraguay","GB",[],"GB","legende","Colo-Colo",1977,true,70,87,91,78,84,168,453],["carlos-gamarra","Carlos Gamarra","Gamarra","Paraguay","DC",[],"DEF","legende","Inter Milan",1971,true,77,92,95,84,89,178,454],["pavel-pardo","Pavel Pardo","Pardo","Mexique","MDC",[],"MIL","legende","VfB Stuttgart",1976,true,75,89,92,82,86,172,455],["ferland-mendy","Ferland Mendy","Mendy","France","DG",[],"DEF","actuel","Real Madrid",1995,false,84,88,91,88,88,176,456],["lucas-digne","Lucas Digne","Digne","France","DG",[],"DEF","actuel","Aston Villa",1993,true,82,88,90,86,87,174,457],["luke-shaw","Luke Shaw","Shaw","Angleterre","DG",[],"DEF","actuel","Manchester United",1995,true,85,88,91,87,88,176,458],["alex-grimaldo","Álex Grimaldo","Grimaldo","Espagne","DG",["MG"],"DEF","actuel","Benfica",1995,true,86,91,93,88,90,180,459],["destiny-udogie","Destiny Udogie","Udogie","Italie","DG",[],"DEF","actuel","Tottenham",2002,false,80,87,89,84,86,172,460],["milos-kerkez","Milos Kerkez","Kerkez","Hongrie","DG",[],"DEF","actuel","Liverpool",2003,false,79,88,89,83,86,172,461],["antonee-robinson","Antonee Robinson","Robinson","États-Unis","DG",[],"DEF","actuel","Fulham",1997,true,78,87,88,82,85,170,462],["pervis-estupinan","Pervis Estupiñán","Estupiñán","Équateur","DG",[],"DEF","actuel","Brighton",1998,true,81,89,90,84,87,174,463],["oleksandr-zinchenko","Oleksandr Zinchenko","Zinchenko","Ukraine","DG",["MC"],"DEF","actuel","Manchester City",1996,false,83,87,90,86,87,174,464],["giacinto-facchetti","Giacinto Facchetti","Facchetti","Italie","DG",[],"DEF","legende","Inter Milan",1942,true,84,96,96,88,93,186,465],["paul-breitner","Paul Breitner","Breitner","Allemagne","DG",["MC"],"DEF","legende","Bayern Munich",1951,true,85,94,95,89,92,184,466],["giovanni-van-bronckhorst","Giovanni van Bronckhorst","Bronckhorst","Pays-Bas","DG",["MDC"],"DEF","legende","FC Barcelone",1975,true,82,91,92,87,89,178,467],["eric-abidal","Eric Abidal","Abidal","France","DG",["DC"],"DEF","legende","FC Barcelone",1979,true,86,90,93,89,90,180,468],["ezgjan-alioski","Ezgjan Alioski","Alioski","Macédoine du Nord","DG",["MG"],"DEF","heros-national","Leeds United",1992,false,70,84,83,76,80,160,469],["denzel-dumfries","Denzel Dumfries","Dumfries","Pays-Bas","DD",["AD"],"DEF","actuel","Inter Milan",1996,true,85,90,92,87,89,178,470],["noussair-mazraoui","Noussair Mazraoui","Mazraoui","Maroc","DD",["DG"],"DEF","actuel","Ajax",1997,true,80,87,89,84,86,172,471],["aaron-wan-bissaka","Aaron Wan-Bissaka","Wan-Bissaka","République démocratique du Congo","DD",[],"DEF","actuel","Manchester United",1997,true,82,85,88,83,85,170,472],["branislav-ivanovic","Branislav Ivanović","Ivanović","Serbie","DD",["DC"],"DEF","legende","Chelsea",1984,true,83,92,93,88,90,180,473],["pablo-zabaleta","Pablo Zabaleta","Zabaleta","Argentine","DD",[],"DEF","legende","Manchester City",1985,true,81,90,91,87,88,176,474],["michael-amir-murillo","Michael Amir Murillo","Murillo","Panama","DD",[],"DEF","heros-national","Olympique de Marseille",1996,true,72,86,85,78,82,164,475],["john-barnes","John Barnes","Barnes","Angleterre","MG",["AG"],"MIL","legende","Liverpool",1963,true,86,92,94,88,91,182,476],["florent-malouda","Florent Malouda","Malouda","France","MG",["AG"],"MIL","legende","Chelsea",1980,true,83,89,91,86,88,176,477],["filip-kostic","Filip Kostić","Kostić","Serbie","MG",["DG"],"MIL","actuel","Eintracht Francfort",1992,true,80,89,90,84,87,174,478],["thomas-lemar","Thomas Lemar","Lemar","France","MG",["MO"],"MIL","actuel","AS Monaco",1995,true,82,87,89,84,86,172,479],["dwight-mcneil","Dwight McNeil","McNeil","Angleterre","MG",["AG"],"MIL","actuel","Burnley",1999,false,76,87,87,81,84,168,480],["stuart-dallas","Stuart Dallas","Dallas","Irlande du Nord","MG",["DG"],"MIL","heros-national","Leeds United",1991,false,68,85,83,76,80,160,481],["damien-duff","Damien Duff","Duff","Irlande","MG",["AG"],"MIL","legende","Chelsea",1979,true,79,90,90,84,87,174,482],["stewart-downing","Stewart Downing","Downing","Angleterre","MG",["AG"],"MIL","legende","Middlesbrough",1984,true,77,88,88,82,85,170,483],["bernardo-silva","Bernardo Silva","Silva","Portugal","MD",["MO"],"MIL","actuel","Manchester City",1994,true,92,92,96,92,93,186,484],["jesus-navas","Jesús Navas","Navas","Espagne","MD",["DD"],"MIL","legende","Séville FC",1985,true,83,89,91,87,88,176,485],["joaquin","Joaquín","Joaquín","Espagne","MD",["AD"],"MIL","legende","Real Betis",1981,true,84,90,92,87,89,178,486],["dirk-kuyt","Dirk Kuyt","Kuyt","Pays-Bas","MD",["BU"],"MIL","legende","Liverpool",1980,true,84,90,92,88,89,178,487],["ashley-young","Ashley Young","Young","Angleterre","MD",["DG"],"MIL","legende","Manchester United",1985,true,82,88,90,85,87,174,488],["rodrigo-de-paul","Rodrigo De Paul","Paul","Argentine","MD",["MC"],"MIL","actuel","Atlético Madrid",1994,true,88,89,93,89,90,180,489],["ritsu-doan","Ritsu Dōan","Dōan","Japon","MD",["AD"],"MIL","actuel","SC Fribourg",1998,true,80,88,89,83,86,172,490],["lee-kang-in","Lee Kang-in","Kang-in","Corée du Sud","MD",["MO"],"MIL","actuel","Paris Saint-Germain",2001,true,84,87,90,85,87,174,491],["fabinho","Fabinho","Fabinho","Brésil","MDC",["DC"],"MIL","actuel","Liverpool",1993,true,86,89,92,88,89,178,492],["fernandinho","Fernandinho","Fernandinho","Brésil","MDC",["MC"],"MIL","legende","Manchester City",1985,true,85,91,93,89,90,180,493],["fernando-redondo","Fernando Redondo","Redondo","Argentine","MDC",[],"MIL","legende","Real Madrid",1969,true,83,95,95,89,92,184,494],["gilberto-silva","Gilberto Silva","Silva","Brésil","MDC",[],"MIL","legende","Arsenal",1976,true,82,92,93,89,90,180,495],["didier-deschamps","Didier Deschamps","Deschamps","France","MDC",[],"MIL","legende","Juventus",1968,true,86,90,93,90,90,180,496],["pep-guardiola","Pep Guardiola","Guardiola","Espagne","MDC",[],"MIL","legende","FC Barcelone",1971,true,88,91,94,91,91,182,497],["joao-palhinha","João Palhinha","Palhinha","Portugal","MDC",[],"MIL","actuel","Fulham",1995,true,81,88,90,85,87,174,498],["wilfred-ndidi","Wilfred Ndidi","Ndidi","Nigeria","MDC",[],"MIL","actuel","Leicester City",1996,true,79,88,89,83,86,172,499],["victor-wanyama","Victor Wanyama","Wanyama","Kenya","MDC",[],"MIL","heros-national","Tottenham",1991,false,74,88,87,80,84,168,500],["ellyes-skhiri","Ellyes Skhiri","Skhiri","Tunisie","MDC",[],"MIL","heros-national","FC Cologne",1995,true,75,89,88,81,85,170,501],["hakim-ziyech","Hakim Ziyech","Ziyech","Maroc","AD",["MO"],"ATT","actuel","Ajax",1993,true,85,88,91,85,88,176,502],["jarrod-bowen","Jarrod Bowen","Bowen","Angleterre","AD",["BU"],"ATT","actuel","West Ham United",1996,false,83,88,90,84,87,174,503],["domenico-berardi","Domenico Berardi","Berardi","Italie","AD",[],"ATT","actuel","Sassuolo",1994,false,80,89,90,83,87,174,504],["florian-thauvin","Florian Thauvin","Thauvin","France","AD",["AG"],"ATT","actuel","Olympique de Marseille",1993,true,82,87,89,83,86,172,505]];
  /* Visages héros (Research Report 2026-12-31, cascade Wikipedia
     PageImages EN, identité naissance/pays vérifiée, HTTP 200) :
     les 9 absents du pool n'avaient aucun portrait. */
  var VISAGES_HEROS = {"yoane-wissa": "https://upload.wikimedia.org/wikipedia/commons/9/9b/CAN_2023RD_Congo_2-1_Guin%C3%A9e_9939_%28cropped%29.jpg", "abdukodir-khusanov": "https://upload.wikimedia.org/wikipedia/commons/5/53/Abdukodir_Khusanov_%28cropped%29.jpg", "mousa-al-tamari": "https://upload.wikimedia.org/wikipedia/commons/4/40/Al_taamari_asse_mhsc_2425.png", "eldor-shomurodov": "https://upload.wikimedia.org/wikipedia/commons/1/15/Eldor_Shomurodov_14_%C4%B0stanbul_Ba%C5%9Fak%C5%9Fehir_FK_20250731_%2810%29_%28cropped%29.jpg", "wilson-isidor": "https://upload.wikimedia.org/wikipedia/commons/3/38/Wilson_Isidor_2022.jpg", "duckens-nazon": "https://upload.wikimedia.org/wikipedia/commons/8/89/2025_Iran_Football_Premier_League_Esteghlal_and_Zob_Ahan_football_match_3_Mehr_%28cropped%29.jpg", "johny-placide": "https://upload.wikimedia.org/wikipedia/commons/5/55/Johny_Placide_in_Tsarsko_selo.jpg", "leandro-bacuna": "https://upload.wikimedia.org/wikipedia/commons/8/85/Leandro_Bacuna.jpg", "dailon-livramento": "https://upload.wikimedia.org/wikipedia/commons/2/22/Dailon_Livramento.jpg", "alessandro-nesta": "https://upload.wikimedia.org/wikipedia/commons/thumb/0/0f/Alessandro_Nesta_as_Miami_FC_Manager.jpg/250px-Alessandro_Nesta_as_Miami_FC_Manager.jpg", "daniel-alves-da-silva": "https://upload.wikimedia.org/wikipedia/commons/thumb/e/e1/Dani_Alves_-_2011_-_Scotland_v_Brazil_%28edited%29.jpg/250px-Dani_Alves_-_2011_-_Scotland_v_Brazil_%28edited%29.jpg", "sergio-busquets-burgos": "https://upload.wikimedia.org/wikipedia/commons/thumb/7/71/Sergio_Busquets_2018_%28cropped%29.jpg/250px-Sergio_Busquets_2018_%28cropped%29.jpg", "dennis-bergkamp": "https://upload.wikimedia.org/wikipedia/commons/thumb/9/93/Dennis_Bergkamp_1989%2C_Bestanddeelnr_934-4782.jpg/250px-Dennis_Bergkamp_1989%2C_Bestanddeelnr_934-4782.jpg", "frank-lampard": "https://upload.wikimedia.org/wikipedia/commons/f/fa/Frank_Lampard_2008.jpg", "clarence-seedorf": "https://upload.wikimedia.org/wikipedia/commons/c/ce/Clarence_Seedorf_2021.jpg", "paul-scholes": "https://upload.wikimedia.org/wikipedia/commons/thumb/c/c3/Paul_Scholes_2017.jpg/250px-Paul_Scholes_2017.jpg", "roy-keane": "https://upload.wikimedia.org/wikipedia/commons/thumb/0/0a/Roy_keane_2014.jpg/330px-Roy_keane_2014.jpg", "claude-makelele": "https://upload.wikimedia.org/wikipedia/commons/thumb/a/ac/Claude_Mak%C3%A9l%C3%A9l%C3%A9_%2853557564951%29_%28cropped%29.jpg/250px-Claude_Mak%C3%A9l%C3%A9l%C3%A9_%2853557564951%29_%28cropped%29.jpg", "hristo-stoichkov": "https://upload.wikimedia.org/wikipedia/commons/thumb/f/f3/Stoichkov_in_2016.jpg/250px-Stoichkov_in_2016.jpg", "robin-van-persie": "https://upload.wikimedia.org/wikipedia/commons/thumb/4/49/Van_Persie_%2815300483040%29_%28crop%29.jpg/250px-Van_Persie_%2815300483040%29_%28crop%29.jpg", "riyad-mahrez": "https://upload.wikimedia.org/wikipedia/commons/thumb/4/45/Mahrez_2021.jpg/250px-Mahrez_2021.jpg", "asamoah-gyan": "https://upload.wikimedia.org/wikipedia/commons/thumb/2/2a/Gyan_AfCON_2015.jpg/250px-Gyan_AfCON_2015.jpg", "alessandro-del-piero": "https://thumb.wikimedia.org/wikipedia/commons/thumb/9/95/25th_Laureus_World_Sports_Awards_-_Alessandro_Del_Piero_-_240421_155220_%28cropped%29_%28cropped%29.jpg/250px-25th_Laureus_World_Sports_Awards_-_Alessandro_Del_Piero_-_240421_155220_%28cropped%29_%28cropped%29.jpg", "oliver-kahn": "https://thumb.wikimedia.org/wikipedia/commons/thumb/4/4b/2022-07-30_Fu%C3%9Fball%2C_M%C3%A4nner%2C_DFL-Supercup%2C_RB_Leipzig_-_FC_Bayern_M%C3%BCnchen_1DX_3179_by_Stepro.jpg/250px-2022-07-30_Fu%C3%9Fball%2C_M%C3%A4nner%2C_DFL-Supercup%2C_RB_Leipzig_-_FC_Bayern_M%C3%BCnchen_1DX_3179_by_Stepro.jpg", "marcelo-vieira": "https://thumb.wikimedia.org/wikipedia/commons/thumb/c/c6/Marcelo_Vieira_in_2022.jpg/250px-Marcelo_Vieira_in_2022.jpg", "gabriel-batistuta": "https://thumb.wikimedia.org/wikipedia/commons/thumb/1/13/Omar_Batistuta_%282%29.jpg/250px-Omar_Batistuta_%282%29.jpg", "casemiro": "https://thumb.wikimedia.org/wikipedia/commons/thumb/2/2f/Casemiro_Brazil_V_Morocco_13_June_2026-76_%28cropped%29.jpg/250px-Casemiro_Brazil_V_Morocco_13_June_2026-76_%28cropped%29.jpg", "david-villa": "https://thumb.wikimedia.org/wikipedia/commons/thumb/a/a4/Spain-Tahiti%2C_Confederations_Cup_2013_%2802%29_%28Villa_crop%29.jpg/250px-Spain-Tahiti%2C_Confederations_Cup_2013_%2802%29_%28Villa_crop%29.jpg", "franck-ribery": "https://thumb.wikimedia.org/wikipedia/commons/thumb/b/bc/Franck_Ribery_2019_%28cropped%29.jpg/250px-Franck_Ribery_2019_%28cropped%29.jpg", "petr-cech": "https://thumb.wikimedia.org/wikipedia/commons/thumb/7/75/Arsenal_players_training_before_2019_UEFA_Europa_League_final_07_%28cropped%29.jpg/250px-Arsenal_players_training_before_2019_UEFA_Europa_League_final_07_%28cropped%29.jpg", "john-terry": "https://thumb.wikimedia.org/wikipedia/commons/thumb/c/c3/John_Terry_at_pro-am_Wentworth_golf_course_September_2023_%28cropped%29.jpg/250px-John_Terry_at_pro-am_Wentworth_golf_course_September_2023_%28cropped%29.jpg", "xabi-alonso": "https://thumb.wikimedia.org/wikipedia/commons/thumb/b/b6/Los_Caminos_del_f%C3%BAtbol._Xabi_Alonso_%2839666778464%29_%28cropped%29.jpg/250px-Los_Caminos_del_f%C3%BAtbol._Xabi_Alonso_%2839666778464%29_%28cropped%29.jpg", "carlos-tevez": "https://thumb.wikimedia.org/wikipedia/commons/thumb/3/31/Carlos_Tevez_with_Argentina_November_2014_%28cropped%29.jpg/250px-Carlos_Tevez_with_Argentina_November_2014_%28cropped%29.jpg", "fernando-torres": "https://thumb.wikimedia.org/wikipedia/commons/thumb/5/57/Fernando_Torres_2017.jpg/250px-Fernando_Torres_2017.jpg", "angel-di-maria": "https://thumb.wikimedia.org/wikipedia/commons/thumb/8/8c/NIG-ARG_%285%29.jpg/250px-NIG-ARG_%285%29.jpg", "mesut-ozil": "https://thumb.wikimedia.org/wikipedia/commons/thumb/1/12/Mesut_%C3%96zil_at_Baku_before_2019_UEFA_Europe_League_Final.jpg/250px-Mesut_%C3%96zil_at_Baku_before_2019_UEFA_Europe_League_Final.jpg", "edwin-van-der-sar": "https://thumb.wikimedia.org/wikipedia/commons/thumb/f/fc/Van_der_Sar.png/250px-Van_der_Sar.png", "rio-ferdinand": "https://thumb.wikimedia.org/wikipedia/commons/thumb/4/4c/Web_Summit_2015_-_Dublin%2C_Ireland_-_22183056474_%28cropped%29.jpg/250px-Web_Summit_2015_-_Dublin%2C_Ireland_-_22183056474_%28cropped%29.jpg", "ashley-cole": "https://thumb.wikimedia.org/wikipedia/commons/thumb/d/d5/ACole.JPG/250px-ACole.JPG", "ronald-koeman": "https://thumb.wikimedia.org/wikipedia/commons/thumb/2/29/%D0%9C%D0%B0%D1%82%D1%87_%C2%AB%D0%94%D0%B8%D0%BD%D0%B0%D0%BC%D0%BE%C2%BB_-_%C2%AB%D0%91%D0%B0%D1%80%D1%81%D0%B5%D0%BB%D0%BE%D0%BD%D0%B0%C2%BB_0-4._24_%D0%BD%D0%BE%D1%8F%D0%B1%D1%80%D1%8F_2020_%D0%B3%D0%BE%D0%B4%D0%B0_%E2%80%94_1166990_%28Ronald_Koeman%29.jpg/250px-%D0%9C%D0%B0%D1%82%D1%87_%C2%AB%D0%94%D0%B8%D0%BD%D0%B0%D0%BC%D0%BE%C2%BB_-_%C2%AB%D0%91%D0%B0%D1%80%D1%81%D0%B5%D0%BB%D0%BE%D0%BD%D0%B0%C2%BB_0-4._24_%D0%BD%D0%BE%D1%8F%D0%B1%D1%80%D1%8F_2020_%D0%B3%D0%BE%D0%B4%D0%B0_%E2%80%94_1166990_%28Ronald_Koeman%29.jpg", "james-rodriguez": "https://thumb.wikimedia.org/wikipedia/commons/thumb/0/04/Argentina_-_Colombia_2022_%2828%29_%28cropped_2%29.jpg/250px-Argentina_-_Colombia_2022_%2828%29_%28cropped_2%29.jpg", "radamel-falcao": "https://thumb.wikimedia.org/wikipedia/commons/thumb/8/87/Radamel_Falcao_Garc%C3%ADa_en_Millonarios.jpg/250px-Radamel_Falcao_Garc%C3%ADa_en_Millonarios.jpg", "david-alaba": "https://thumb.wikimedia.org/wikipedia/commons/thumb/f/f4/20180610_FIFA_Friendly_Match_Austria_vs._Brazil_David_Alaba_850_1632.jpg/250px-20180610_FIFA_Friendly_Match_Austria_vs._Brazil_David_Alaba_850_1632.jpg", "filippo-inzaghi": "https://thumb.wikimedia.org/wikipedia/commons/thumb/3/39/Filippo_Inzaghi_2011.jpg/250px-Filippo_Inzaghi_2011.jpg", "hernan-crespo": "https://thumb.wikimedia.org/wikipedia/commons/thumb/9/9f/Chelsea_Legends_1_Inter_Forever_4_%2827457022797%29.jpg/250px-Chelsea_Legends_1_Inter_Forever_4_%2827457022797%29.jpg", "nemanja-vidic": "https://thumb.wikimedia.org/wikipedia/commons/thumb/6/63/Vidi%C4%87_%28cropped%29.jpg/250px-Vidi%C4%87_%28cropped%29.jpg", "jaap-stam": "https://thumb.wikimedia.org/wikipedia/commons/thumb/1/18/Jaap_Stam_-_1.jpg/250px-Jaap_Stam_-_1.jpg", "gaetano-scirea": "https://thumb.wikimedia.org/wikipedia/commons/thumb/5/5e/1975%E2%80%9376_Juventus_FC_-_Gaetano_Scirea.jpg/250px-1975%E2%80%9376_Juventus_FC_-_Gaetano_Scirea.jpg", "arturo-vidal": "https://thumb.wikimedia.org/wikipedia/commons/thumb/0/0d/Arturo_Vidal_Copiap%C3%B3_v_Colo-Colo_20241110_13.jpg/250px-Arturo_Vidal_Copiap%C3%B3_v_Colo-Colo_20241110_13.jpg", "emilio-butragueno": "https://thumb.wikimedia.org/wikipedia/commons/thumb/8/8d/25th_Laureus_World_Sports_Awards_-_Red_Carpet_-_Emilio_Butrague%C3%B1o_-_240422_191751-2_%28cropped%29.jpg/250px-25th_Laureus_World_Sports_Awards_-_Red_Carpet_-_Emilio_Butrague%C3%B1o_-_240422_191751-2_%28cropped%29.jpg", "michael-essien": "https://thumb.wikimedia.org/wikipedia/commons/thumb/e/ea/Chelsea_Legends_1_Inter_Forever_4_%2828453496098%29_%28cropped%29.jpg/250px-Chelsea_Legends_1_Inter_Forever_4_%2828453496098%29_%28cropped%29.jpg", "bixente-lizarazu": "https://thumb.wikimedia.org/wikipedia/commons/thumb/9/98/Bixente_Lizarazu_%28cropped%29.jpg/250px-Bixente_Lizarazu_%28cropped%29.jpg", "djalma-santos": "https://thumb.wikimedia.org/wikipedia/commons/thumb/e/eb/Djalma_Santos%2C_Pel%C3%A9_and_Gilmar_1958.jpg/250px-Djalma_Santos%2C_Pel%C3%A9_and_Gilmar_1958.jpg", "mohamed-aboutrika": "https://upload.wikimedia.org/wikipedia/commons/f/f4/Aboutrika2011.jpg", "ivan-zamorano": "https://thumb.wikimedia.org/wikipedia/commons/thumb/4/4b/Iv%C3%A1n_Zamorano.jpg/250px-Iv%C3%A1n_Zamorano.jpg", "claudio-bravo": "https://thumb.wikimedia.org/wikipedia/commons/thumb/8/8e/Claudio_Bravo_Footballteam_of_Chile_-_Spain_vs._Chile%2C_10th_September_2013_%28cropped%29.jpg/250px-Claudio_Bravo_Footballteam_of_Chile_-_Spain_vs._Chile%2C_10th_September_2013_%28cropped%29.jpg", "gunter-netzer": "https://upload.wikimedia.org/wikipedia/commons/9/9b/G%C3%BCnter_Netzer.jpg", "marcelo-salas": "https://thumb.wikimedia.org/wikipedia/commons/thumb/6/61/Marcelo_Salas_2015.jpg/250px-Marcelo_Salas_2015.jpg", "hossam-hassan": "https://thumb.wikimedia.org/wikipedia/commons/thumb/b/b7/Hossam_Hassan.png/250px-Hossam_Hassan.png", "jorge-campos": "https://thumb.wikimedia.org/wikipedia/commons/thumb/7/75/Jorge_Campos_in_2016.jpg/250px-Jorge_Campos_in_2016.jpg", "alvaro-recoba": "https://thumb.wikimedia.org/wikipedia/commons/thumb/7/75/%C3%81lvaro_Chino_Recoba_120520-1175-jikatu_%28cropped%29.jpg/250px-%C3%81lvaro_Chino_Recoba_120520-1175-jikatu_%28cropped%29.jpg", "shinji-kagawa": "https://thumb.wikimedia.org/wikipedia/commons/thumb/8/81/Shinji_Kagawa_2018_%28cropped%29.jpg/250px-Shinji_Kagawa_2018_%28cropped%29.jpg", "tim-cahill": "https://thumb.wikimedia.org/wikipedia/commons/thumb/d/dc/Tim_Cahill_%2853557484101%29.jpg/250px-Tim_Cahill_%2853557484101%29.jpg", "clint-dempsey": "https://thumb.wikimedia.org/wikipedia/commons/thumb/e/e3/Clint_Dempsey_%2826347615912%29_%28cropped%29.jpg/250px-Clint_Dempsey_%2826347615912%29_%28cropped%29.jpg", "samuel-kuffour": "https://thumb.wikimedia.org/wikipedia/commons/thumb/b/bd/Samuel-Kuffour.jpg/250px-Samuel-Kuffour.jpg", "andriy-yarmolenko": "https://thumb.wikimedia.org/wikipedia/commons/thumb/a/ae/Hertha_BSC_vs._West_Ham_United_20190731_%28210%29.jpg/250px-Hertha_BSC_vs._West_Ham_United_20190731_%28210%29.jpg", "cuauhtemoc-blanco": "https://thumb.wikimedia.org/wikipedia/commons/thumb/2/25/Cuauht%C3%A9moc_Blanco_MORELOS_%28cropped%29.jpg/250px-Cuauht%C3%A9moc_Blanco_MORELOS_%28cropped%29.jpg", "atiba-hutchinson": "https://thumb.wikimedia.org/wikipedia/commons/thumb/4/43/Atiba_Hutchinson_20230607.jpg/250px-Atiba_Hutchinson_20230607.jpg", "didier-six": "https://thumb.wikimedia.org/wikipedia/commons/thumb/b/b8/Didier_Six_%281974%2C_US_Valenciennes%29.jpg/250px-Didier_Six_%281974%2C_US_Valenciennes%29.jpg", "dwayne-de-rosario": "https://thumb.wikimedia.org/wikipedia/commons/thumb/5/52/Dwayne_De_Rosario_in_2023.jpg/250px-Dwayne_De_Rosario_in_2023.jpg", "carlos-ruiz": "https://thumb.wikimedia.org/wikipedia/commons/thumb/6/6d/Carlos_Ruiz.JPG/250px-Carlos_Ruiz.JPG",
"dida": "https://upload.wikimedia.org/wikipedia/commons/0/0c/Dida-wikipedia_%28cropped_2%29.png",
"andre-onana": "https://thumb.wikimedia.org/wikipedia/commons/thumb/6/67/Andr%C3%A9_Onana.jpg/500px-Andr%C3%A9_Onana.jpg",
"yassine-bounou": "https://thumb.wikimedia.org/wikipedia/commons/thumb/1/19/Yassine_Bounou_Brazil_V_Morocco_13_June_2026-169.jpg/500px-Yassine_Bounou_Brazil_V_Morocco_13_June_2026-169.jpg",
"essam-el-hadary": "https://thumb.wikimedia.org/wikipedia/commons/thumb/c/c1/Essam_El-Hadary.jpg/500px-Essam_El-Hadary.jpg",
"bruce-grobbelaar": "https://thumb.wikimedia.org/wikipedia/commons/thumb/d/d4/Bruce_Grobbelaar.png/500px-Bruce_Grobbelaar.png",
"rinat-dasaev": "https://thumb.wikimedia.org/wikipedia/commons/thumb/a/a0/Rinat_Dasaev.jpg/500px-Rinat_Dasaev.jpg",
"gary-neville": "https://thumb.wikimedia.org/wikipedia/commons/thumb/c/c9/Gary_Neville_2014_%28cropped%29.jpg/500px-Gary_Neville_2014_%28cropped%29.jpg",
"kyle-walker": "https://thumb.wikimedia.org/wikipedia/commons/thumb/0/01/Kyle_Walker.jpg/500px-Kyle_Walker.jpg",
"joao-cancelo": "https://thumb.wikimedia.org/wikipedia/commons/thumb/9/90/Joao_Cancelo_Croatia_v_Portugal_2_July_2026-220.jpg/500px-Joao_Cancelo_Croatia_v_Portugal_2_July_2026-220.jpg",
"maicon": "https://thumb.wikimedia.org/wikipedia/commons/thumb/1/17/Maicon_Douglas_Sisenando_-_Inter_Mailand_%282%29.jpg/500px-Maicon_Douglas_Sisenando_-_Inter_Mailand_%282%29.jpg",
"jordi-alba": "https://thumb.wikimedia.org/wikipedia/commons/thumb/5/52/Jordi_Alba_NE_Revolution_Inter_Miami_7.9.25-047_%28cropped%29.jpg/500px-Jordi_Alba_NE_Revolution_Inter_Miami_7.9.25-047_%28cropped%29.jpg",
"andrew-robertson": "https://thumb.wikimedia.org/wikipedia/commons/thumb/9/9a/Andy_Robertson_Scotland_v_Bolivia_6_June_2026-43.jpg/500px-Andy_Robertson_Scotland_v_Bolivia_6_June_2026-43.jpg",
"theo-hernandez": "https://thumb.wikimedia.org/wikipedia/commons/thumb/a/a6/Theo_Hernandez_France_v_Sweden_6.30.26-245.jpg/500px-Theo_Hernandez_France_v_Sweden_6.30.26-245.jpg",
"patrice-evra": "https://thumb.wikimedia.org/wikipedia/commons/thumb/c/cd/Patrice_Evra_%2852472689279%29_%28cropped%29.jpg/500px-Patrice_Evra_%2852472689279%29_%28cropped%29.jpg",
"roberto-ayala": "https://thumb.wikimedia.org/wikipedia/commons/thumb/1/1f/018_Summer_Youth_Olympics_%2830382602628%29_%28cropped%29.jpg/500px-018_Summer_Youth_Olympics_%2830382602628%29_%28cropped%29.jpg",
"gerard-pique": "https://upload.wikimedia.org/wikipedia/commons/f/f2/Gerard_Piqu%C3%A9_Euro_2012_vs_France_01.jpg",
"thiago-silva": "https://thumb.wikimedia.org/wikipedia/commons/thumb/c/c8/20180610_FIFA_Friendly_Match_Austria_vs._Brazil_Thiago_Silva_850_1582.jpg/500px-20180610_FIFA_Friendly_Match_Austria_vs._Brazil_Thiago_Silva_850_1582.jpg",
"ronald-araujo": "https://thumb.wikimedia.org/wikipedia/commons/thumb/3/3f/FC_Red_Bull_Salzburg_gegen_CF_Barcelona_%28Testspiel_4._August_2021%29_45_%28cropped%29.jpg/500px-FC_Red_Bull_Salzburg_gegen_CF_Barcelona_%28Testspiel_4._August_2021%29_45_%28cropped%29.jpg",
"marcel-desailly": "https://thumb.wikimedia.org/wikipedia/commons/thumb/c/c7/25th_Laureus_World_Sports_Awards_-_Red_Carpet_-_Marcel_Desailly_-_240422_192752-3_%28cropped%29.jpg/500px-25th_Laureus_World_Sports_Awards_-_Red_Carpet_-_Marcel_Desailly_-_240422_192752-3_%28cropped%29.jpg",
"sol-campbell": "https://thumb.wikimedia.org/wikipedia/commons/thumb/1/1f/Sol_Campbell_%2854921202604%29_%28cropped%29.jpg/500px-Sol_Campbell_%2854921202604%29_%28cropped%29.jpg",
"laurent-blanc": "https://thumb.wikimedia.org/wikipedia/commons/thumb/b/be/Laurent_blanc_11_11_2013_reves_de_Clara.jpg/500px-Laurent_blanc_11_11_2013_reves_de_Clara.jpg",
"fernando-hierro": "https://upload.wikimedia.org/wikipedia/commons/2/29/Fernando_Hierro_in_Spain-Iran_press_conference_2018-06-19.jpg",
"javier-mascherano": "https://thumb.wikimedia.org/wikipedia/commons/thumb/9/9a/Javier_Mascherano_NE_Revolution_Inter_Miami_7.9.25-040_%28cropped%29.jpg/500px-Javier_Mascherano_NE_Revolution_Inter_Miami_7.9.25-040_%28cropped%29.jpg",
"david-silva": "https://thumb.wikimedia.org/wikipedia/commons/thumb/a/a6/David_Silva_2017.jpg/500px-David_Silva_2017.jpg",
"cesc-fabregas": "https://thumb.wikimedia.org/wikipedia/commons/thumb/5/5b/2023_-_Cesc_Fabregas_%28cropped%29.jpg/500px-2023_-_Cesc_Fabregas_%28cropped%29.jpg",
"eden-hazard": "https://upload.wikimedia.org/wikipedia/commons/4/46/Eden_Hazard_at_Baku_before_2019_UEFA_Europe_League_Final.jpg",
"nani": "https://thumb.wikimedia.org/wikipedia/commons/thumb/3/3a/New_Zealand-Portugal_Nani.jpg/500px-New_Zealand-Portugal_Nani.jpg",
"ruud-van-nistelrooy": "https://thumb.wikimedia.org/wikipedia/commons/thumb/9/9d/Ruud_van_Nistelrooy_2017.jpg/500px-Ruud_van_Nistelrooy_2017.jpg",
"benni-mccarthy": "https://thumb.wikimedia.org/wikipedia/commons/thumb/1/13/BenniMcCarthy.jpg/500px-BenniMcCarthy.jpg",
"harry-kewell": "https://thumb.wikimedia.org/wikipedia/commons/thumb/b/b2/HarryKewell.jpg/500px-HarryKewell.jpg",
"paolo-guerrero": "https://upload.wikimedia.org/wikipedia/commons/6/6d/Paolo_Guerrero_Mundial_2018.jpg",
"claudio-pizarro": "https://thumb.wikimedia.org/wikipedia/commons/thumb/6/64/Pizarro_training_FC_Bayern_%28cropped%29.jpg/500px-Pizarro_training_FC_Bayern_%28cropped%29.jpg",
"salvador-cabanas": "https://thumb.wikimedia.org/wikipedia/commons/thumb/a/ae/Salvador_Caba%C3%B1as.jpg/500px-Salvador_Caba%C3%B1as.jpg",
"roque-santa-cruz": "https://upload.wikimedia.org/wikipedia/commons/c/ce/Roque_Santa_Cruz_2025_%28cropped%29.jpg",
"tim-howard": "https://thumb.wikimedia.org/wikipedia/commons/thumb/2/26/Tim_Howard_2023.jpg/500px-Tim_Howard_2023.jpg",
"shunsuke-nakamura": "https://thumb.wikimedia.org/wikipedia/commons/thumb/e/e4/Shunsuke2_20080622.png/500px-Shunsuke2_20080622.png",
"mehdi-mahdavikia": "https://upload.wikimedia.org/wikipedia/commons/8/80/Mehdi_Mahdavikia_02_%28cropped%29.jpg",
"sun-jihai": "https://upload.wikimedia.org/wikipedia/commons/8/87/SunJihai.JPG",
"bora-milutinovic": "https://thumb.wikimedia.org/wikipedia/commons/thumb/1/18/Bora_Milutinovic_2012_5_%28cropped%29.jpg/500px-Bora_Milutinovic_2012_5_%28cropped%29.jpg",
"ali-karimi": "https://thumb.wikimedia.org/wikipedia/commons/thumb/2/23/Ali_Karimi_in_Mashhad.jpg/500px-Ali_Karimi_in_Mashhad.jpg",
"george-hagi": "https://thumb.wikimedia.org/wikipedia/commons/thumb/4/49/Lansarea_candidaturii_Gabrielei_Szabo_pentru_Camera_Deputatilor%2C_Voluntari_-_04.05_%2848%29_%2814270956179%29_%28cropped%29.jpg/500px-Lansarea_candidaturii_Gabrielei_Szabo_pentru_Camera_Deputatilor%2C_Voluntari_-_04.05_%2848%29_%2814270956179%29_%28cropped%29.jpg",
"gheorghe-popescu": "https://thumb.wikimedia.org/wikipedia/commons/thumb/1/18/Genera%C8%9Bia_de_Aur_vs_Barcelona_Legends_%280-2%29_2018_Sports_Festival_-_meciul_amintirilor._%2852809831697%29.jpg/500px-Genera%C8%9Bia_de_Aur_vs_Barcelona_Legends_%280-2%29_2018_Sports_Festival_-_meciul_amintirilor._%2852809831697%29.jpg",
"zvonimir-boban": "https://thumb.wikimedia.org/wikipedia/commons/thumb/c/cb/Zvonimir_Boban_in_2018.jpg/500px-Zvonimir_Boban_in_2018.jpg",
"dejan-savicevic": "https://upload.wikimedia.org/wikipedia/commons/6/69/Dejan_Savi%C4%87evi%C4%87.jpg",
"predrag-mijatovic": "https://thumb.wikimedia.org/wikipedia/commons/thumb/3/35/Predrag_Mijatovi%C4%87_2007_b.jpg/500px-Predrag_Mijatovi%C4%87_2007_b.jpg",
"dimitar-berbatov": "https://thumb.wikimedia.org/wikipedia/commons/thumb/3/3f/Dimitar_Berbatov_-_53689576017.jpg/500px-Dimitar_Berbatov_-_53689576017.jpg",
"tomas-rosicky": "https://thumb.wikimedia.org/wikipedia/commons/thumb/9/91/Arsenal_Vs_Burnley_%2824618630252%29.jpg/500px-Arsenal_Vs_Burnley_%2824618630252%29.jpg",
"goran-pandev": "https://upload.wikimedia.org/wikipedia/commons/e/e6/Goran_Pandev.JPG",
"seydou-keita": "https://upload.wikimedia.org/wikipedia/commons/6/6a/Keita_August_2008_Joan_Gamper_Trophy.jpg",
"kolo-toure": "https://thumb.wikimedia.org/wikipedia/commons/thumb/b/b6/Kolo_Toure_8932.JPG/500px-Kolo_Toure_8932.JPG",
"pierre-emerick-aubameyang": "https://thumb.wikimedia.org/wikipedia/commons/thumb/3/37/1_Pierre-Emerick_Aubameyang_%28cropped%29.jpg/500px-1_Pierre-Emerick_Aubameyang_%28cropped%29.jpg",
"thomas-partey": "https://thumb.wikimedia.org/wikipedia/commons/thumb/b/b7/Thomas_Partey_5_England_v_Ghana_at_2026_Fifa_World_Cup_by_YantsImages_02_%28cropped%29.jpg/500px-Thomas_Partey_5_England_v_Ghana_at_2026_Fifa_World_Cup_by_YantsImages_02_%28cropped%29.jpg",
"kalidou-koulibaly": "https://thumb.wikimedia.org/wikipedia/commons/thumb/b/ba/Kalidou_Koulibaly_France_v_Senegal_16_June_2026-370_%28cropped%29.jpg/500px-Kalidou_Koulibaly_France_v_Senegal_16_June_2026-370_%28cropped%29.jpg",
"sofyan-amrabat": "https://thumb.wikimedia.org/wikipedia/commons/thumb/9/9f/Sofyan_Amrabat_Brazil_V_Morocco_13_June_2026-63.jpg/500px-Sofyan_Amrabat_Brazil_V_Morocco_13_June_2026-63.jpg",
"edgar-davids": "https://thumb.wikimedia.org/wikipedia/commons/thumb/e/ee/Edgar_Davids_%28cropped%29.jpg/500px-Edgar_Davids_%28cropped%29.jpg",
"rui-costa": "https://thumb.wikimedia.org/wikipedia/commons/thumb/9/92/Rui_Costa_2026.jpg/500px-Rui_Costa_2026.jpg",
"deco": "https://thumb.wikimedia.org/wikipedia/commons/thumb/f/fa/Deco_com_o_Fluminense_em_2013_%28cropped%29.jpg/500px-Deco_com_o_Fluminense_em_2013_%28cropped%29.jpg",
"guti": "https://thumb.wikimedia.org/wikipedia/commons/thumb/6/62/JM_Guti.jpg/500px-JM_Guti.jpg",
"gianluca-vialli": "https://thumb.wikimedia.org/wikipedia/commons/thumb/f/f5/Gianluca_Vialli.jpg/500px-Gianluca_Vialli.jpg",
"christian-vieri": "https://upload.wikimedia.org/wikipedia/commons/4/42/Christian_Vieri_%28cropped%29.jpg",
"francesco-toldo": "https://thumb.wikimedia.org/wikipedia/commons/thumb/8/8f/Francesco_Toldo_-_Inter_Mailand_%281%29.jpg/500px-Francesco_Toldo_-_Inter_Mailand_%281%29.jpg",
"walter-zenga": "https://upload.wikimedia.org/wikipedia/commons/b/b4/WalterZenga.jpg",
"peter-shilton": "https://thumb.wikimedia.org/wikipedia/commons/thumb/4/43/Peter_Shilton.png/500px-Peter_Shilton.png",
"david-seaman": "https://thumb.wikimedia.org/wikipedia/commons/thumb/c/ca/David_Seaman.jpg/500px-David_Seaman.jpg",
"ray-clemence": "https://thumb.wikimedia.org/wikipedia/commons/thumb/e/e2/Ray_Clemence_%281981%29.jpg/500px-Ray_Clemence_%281981%29.jpg",
"fabien-barthez": "https://upload.wikimedia.org/wikipedia/commons/f/f5/Fabien_Barthez_at_OM.jpg",
"bernard-lama": "https://upload.wikimedia.org/wikipedia/commons/7/73/Bernard_Lama_%28cropped%29.jpg",
"basile-boli": "https://upload.wikimedia.org/wikipedia/commons/a/a7/Basile_Boli.jpg",
"marius-tresor": "https://thumb.wikimedia.org/wikipedia/commons/thumb/3/37/Marius_Tr%C3%A9sor_en_1974.jpg/500px-Marius_Tr%C3%A9sor_en_1974.jpg",
"jean-tigana": "https://upload.wikimedia.org/wikipedia/commons/5/59/Jean_Tigana_cropped.jpg",
"alain-giresse": "https://upload.wikimedia.org/wikipedia/commons/a/a6/Alain_Giresse.jpg",
"youri-djorkaeff": "https://upload.wikimedia.org/wikipedia/commons/7/7a/Youri_Djorkaeff_2011.jpg",
"david-trezeguet": "https://thumb.wikimedia.org/wikipedia/commons/thumb/1/15/David_Trezeguet_became_Save_the_Dream_Ambassador%2C_2017_%28cropped%29.jpg/500px-David_Trezeguet_became_Save_the_Dream_Ambassador%2C_2017_%28cropped%29.jpg",
"djibril-cisse": "https://thumb.wikimedia.org/wikipedia/commons/thumb/d/d9/Djibril_Ciss%C3%A9_1.jpg/500px-Djibril_Ciss%C3%A9_1.jpg",
"ludovic-giuly": "https://thumb.wikimedia.org/wikipedia/commons/thumb/5/56/Ludovic_GIULY_-_AS_Monaco_%28cropped%29.jpg/500px-Ludovic_GIULY_-_AS_Monaco_%28cropped%29.jpg",
"nicolas-anelka": "https://upload.wikimedia.org/wikipedia/commons/3/36/Nicolas_Anelka_4720.jpg",
"robert-pires": "https://thumb.wikimedia.org/wikipedia/commons/thumb/7/7f/Robert_Pires_2011.jpg/500px-Robert_Pires_2011.jpg",
"sylvain-wiltord": "https://upload.wikimedia.org/wikipedia/commons/a/ac/Sylvain_Wiltord_Rennes_081229.jpg",
"claude-abbes": "https://thumb.wikimedia.org/wikipedia/commons/thumb/4/42/6.5.69._Foot._Anciens_de_Su%C3%A8de_%281969%29_-_53Fi6509.jpg/500px-6.5.69._Foot._Anciens_de_Su%C3%A8de_%281969%29_-_53Fi6509.jpg",
"hugo-lloris": "https://thumb.wikimedia.org/wikipedia/commons/thumb/b/b0/Hugo_Lloris_NYCFC_v_LAFC_17_October_2026-053_%28cropped%29.jpg/500px-Hugo_Lloris_NYCFC_v_LAFC_17_October_2026-053_%28cropped%29.jpg",
"jordan-pickford": "https://thumb.wikimedia.org/wikipedia/commons/thumb/4/4f/Jordan_Pickford_England_v_Ghana_23_June_2026-316_%28cropped%29.jpg/500px-Jordan_Pickford_England_v_Ghana_23_June_2026-316_%28cropped%29.jpg",
"yann-sommer": "https://thumb.wikimedia.org/wikipedia/commons/thumb/5/5a/FC_Salzburg_gegen_Inter_Mailand_%28Testspiel_2023-08-09%29_69.jpg/500px-FC_Salzburg_gegen_Inter_Mailand_%28Testspiel_2023-08-09%29_69.jpg",
"guglielmo-vicario": "https://upload.wikimedia.org/wikipedia/commons/f/f1/Guglielmo_Vicario.png",
"rogerio-ceni": "https://thumb.wikimedia.org/wikipedia/commons/thumb/4/4e/Rogerio-Ceni-Sao-Paulo-Juventude-jun-2022_%28cropped%29.jpg/500px-Rogerio-Ceni-Sao-Paulo-Juventude-jun-2022_%28cropped%29.jpg",
"julio-cesar": "https://thumb.wikimedia.org/wikipedia/commons/thumb/a/a8/J%C3%BAlio_C%C3%A9sar_FC_Internazionale.jpg/500px-J%C3%BAlio_C%C3%A9sar_FC_Internazionale.jpg",
"marcos": "https://upload.wikimedia.org/wikipedia/commons/7/7f/Marcos-history-channel-3_%28cropped%29.png",
"fernando-muslera": "https://thumb.wikimedia.org/wikipedia/commons/thumb/3/38/Fernando_Muslera_in_2021.jpg/500px-Fernando_Muslera_in_2021.jpg",
"oscar-cordoba": "https://upload.wikimedia.org/wikipedia/commons/4/42/Arquero_colombiano_%C3%93scar_C%C3%B3rdoba_2014-07-09_04-14.jpg",
"faryd-mondragon": "https://thumb.wikimedia.org/wikipedia/commons/thumb/f/fc/Faryd_Mondragon_2.jpg/500px-Faryd_Mondragon_2.jpg",
"brad-friedel": "https://thumb.wikimedia.org/wikipedia/commons/thumb/8/8d/Brad_Friedel_entrance_Brighton_v_Spurs_Amex_Opening_30711.jpg/500px-Brad_Friedel_entrance_Brighton_v_Spurs_Amex_Opening_30711.jpg",
"jens-lehmann": "https://thumb.wikimedia.org/wikipedia/commons/thumb/7/74/Jens_Lehmann_-_2019202184453_2019-07-21_Champions_for_Charity_-_3017_-_B70I3052_%28cropped%29.jpg/500px-Jens_Lehmann_-_2019202184453_2019-07-21_Champions_for_Charity_-_3017_-_B70I3052_%28cropped%29.jpg",
"sepp-maier": "https://thumb.wikimedia.org/wikipedia/commons/thumb/5/51/6137Sepp_Maier_Torwart-Legende.JPG/500px-6137Sepp_Maier_Torwart-Legende.JPG",
"berti-vogts": "https://thumb.wikimedia.org/wikipedia/commons/thumb/7/7c/Berti_Vogts_1_%28cropped%29.JPG/500px-Berti_Vogts_1_%28cropped%29.JPG",
"jurgen-kohler": "https://upload.wikimedia.org/wikipedia/commons/1/10/J%C3%BCrgen_Kohler_2005.jpg",
"andreas-brehme": "https://upload.wikimedia.org/wikipedia/commons/6/65/Andreas_Brehme_2008.jpg",
"michael-ballack": "https://thumb.wikimedia.org/wikipedia/commons/thumb/5/5d/10._Tag_der_Legenden_2014_69.jpg/500px-10._Tag_der_Legenden_2014_69.jpg",
"bastian-schweinsteiger": "https://thumb.wikimedia.org/wikipedia/commons/thumb/a/ac/Re-publica_23_-_Tag_3_%2852957826298%29_%28cropped%29.jpg/500px-Re-publica_23_-_Tag_3_%2852957826298%29_%28cropped%29.jpg",
"jurgen-klinsmann": "https://thumb.wikimedia.org/wikipedia/commons/thumb/a/af/J%C3%BCrgen_Klinsmann_14021113000678638425063004371092_64131.jpg/500px-J%C3%BCrgen_Klinsmann_14021113000678638425063004371092_64131.jpg",
"rudi-voller": "https://thumb.wikimedia.org/wikipedia/commons/thumb/4/4e/Rudi_V%C3%B6ller_B%C3%BChne_%28cropped%29.jpg/500px-Rudi_V%C3%B6ller_B%C3%BChne_%28cropped%29.jpg",
"uwe-seeler": "https://thumb.wikimedia.org/wikipedia/commons/thumb/4/42/Uwe_Seeler_1966_%28cropped%29.jpg/500px-Uwe_Seeler_1966_%28cropped%29.jpg",
"alan-shearer": "https://upload.wikimedia.org/wikipedia/commons/b/ba/Alan_Shearer_2008.jpg",
"gary-lineker": "https://thumb.wikimedia.org/wikipedia/commons/thumb/c/c1/Prime_Minister_Keir_Starmer_hosts_St_George%27s_Day_Reception_%2854470857860%29_%28cropped%29.jpg/500px-Prime_Minister_Keir_Starmer_hosts_St_George%27s_Day_Reception_%2854470857860%29_%28cropped%29.jpg",
"alan-hansen": "https://thumb.wikimedia.org/wikipedia/commons/thumb/1/1b/Kees_Kist_in_aktie%2C_Bestanddeelnr_931-7561_%28cropped%29.jpg/500px-Kees_Kist_in_aktie%2C_Bestanddeelnr_931-7561_%28cropped%29.jpg",
"graeme-souness": "https://thumb.wikimedia.org/wikipedia/commons/thumb/0/09/Souness_%28retouched%29.jpg/500px-Souness_%28retouched%29.jpg",
"ian-rush": "https://upload.wikimedia.org/wikipedia/commons/6/67/Ian_Rush_in_Singapore.jpg",
"gianfranco-zola": "https://thumb.wikimedia.org/wikipedia/commons/thumb/e/e5/Zola_2018_%28cropped%29.jpg/500px-Zola_2018_%28cropped%29.jpg",
"giuseppe-bergomi": "https://upload.wikimedia.org/wikipedia/commons/c/cd/Giuseppe_Bergomi.jpg",
"marco-tardelli": "https://thumb.wikimedia.org/wikipedia/commons/thumb/a/a9/Marco_Tardelli-0282.jpg/500px-Marco_Tardelli-0282.jpg",
"gennaro-gattuso": "https://thumb.wikimedia.org/wikipedia/commons/thumb/0/01/Lausanne_vs_Sion_27_february_2013_-_Gennaro_Gattuso.jpg/500px-Lausanne_vs_Sion_27_february_2013_-_Gennaro_Gattuso.jpg",
"daniele-de-rossi": "https://upload.wikimedia.org/wikipedia/commons/7/7d/Daniele_De_Rossi_BGR-ITA_2012.jpg",
"andrea-barzagli": "https://upload.wikimedia.org/wikipedia/commons/8/8e/Andrea_Barzagli_BGR-ITA_2012.jpg",
"giorgio-chiellini": "https://upload.wikimedia.org/wikipedia/commons/3/30/Chiellini_Mancini_Gravina_Mattarella_2021_%28Giorgio_Chiellini%29.jpg",
"leonardo-bonucci": "https://upload.wikimedia.org/wikipedia/commons/6/6b/20150616_-_Portugal_-_Italie_-_Gen%C3%A8ve_-_Leonardo_Bonucci_%28cropped_2%29.jpg",
"antonio-di-natale": "https://upload.wikimedia.org/wikipedia/commons/3/37/Antonio_di_natale.JPG",
"mario-balotelli": "https://thumb.wikimedia.org/wikipedia/commons/thumb/6/6e/Mario-Balotelli-Al-Ittifaq-2026.jpg/500px-Mario-Balotelli-Al-Ittifaq-2026.jpg",
"gianluca-zambrotta": "https://thumb.wikimedia.org/wikipedia/commons/thumb/2/24/Gianluca_Zambrotta_2019_%28cropped%29.jpg/500px-Gianluca_Zambrotta_2019_%28cropped%29.jpg",
"christian-panucci": "https://thumb.wikimedia.org/wikipedia/commons/thumb/e/ec/Panuccochristian.jpg/500px-Panuccochristian.jpg",
"dani-carvajal": "https://thumb.wikimedia.org/wikipedia/commons/thumb/b/b6/UEFA_EURO_qualifiers_Sweden_vs_Spain_20191015_Dani_Carvajal_10_%28cropped%29.jpg/500px-UEFA_EURO_qualifiers_Sweden_vs_Spain_20191015_Dani_Carvajal_10_%28cropped%29.jpg",
"cesar-azpilicueta": "https://thumb.wikimedia.org/wikipedia/commons/thumb/7/7f/C%C3%A9sar_Azpilicueta%2C_Al_Hilal_SFC_vs_Chelsea_F.C.%2C_9_February_2022.jpg/500px-C%C3%A9sar_Azpilicueta%2C_Al_Hilal_SFC_vs_Chelsea_F.C.%2C_9_February_2022.jpg",
"marcos-senna": "https://thumb.wikimedia.org/wikipedia/commons/thumb/d/d9/Marcos_senna_neustift_080606_%28cropped%29.jpg/500px-Marcos_senna_neustift_080606_%28cropped%29.jpg",
"juan-mata": "https://thumb.wikimedia.org/wikipedia/commons/thumb/5/57/Juan_Mata_Melbourne_Victory_Signing_Press_Conference_%28cropped%29.png/500px-Juan_Mata_Melbourne_Victory_Signing_Press_Conference_%28cropped%29.png",
"fernando-morientes": "https://thumb.wikimedia.org/wikipedia/commons/thumb/7/7e/Fernando_Morientes_-_53822470816.jpg/500px-Fernando_Morientes_-_53822470816.jpg",
"sergio-aguero": "https://thumb.wikimedia.org/wikipedia/commons/thumb/7/7b/Ag%C3%BCero_in_2018.jpg/500px-Ag%C3%BCero_in_2018.jpg",
"juan-sebastian-veron": "https://thumb.wikimedia.org/wikipedia/commons/thumb/2/27/Juan_Sebastian_Veron_2017.jpg/500px-Juan_Sebastian_Veron_2017.jpg",
"javier-saviola": "https://upload.wikimedia.org/wikipedia/commons/c/c6/Javier_Saviola_-_S.L._Benfica_player.jpg",
"ariel-ortega": "https://upload.wikimedia.org/wikipedia/commons/0/04/Ariel_Ortega_%28cropped%29.jpg",
"esteban-cambiasso": "https://thumb.wikimedia.org/wikipedia/commons/thumb/0/08/Esteban_Cambiasso_FC_Internazionale.jpg/500px-Esteban_Cambiasso_FC_Internazionale.jpg",
"diego-simeone": "https://thumb.wikimedia.org/wikipedia/commons/thumb/9/9b/25th_Laureus_World_Sports_Awards_-_Red_Carpet_-_Diego_Simeone_-_240422_192621-2_%28cropped%29.jpg/500px-25th_Laureus_World_Sports_Awards_-_Red_Carpet_-_Diego_Simeone_-_240422_192621-2_%28cropped%29.jpg",
"angel-correa": "https://upload.wikimedia.org/wikipedia/commons/f/fc/Argentina_national_football_team_-_2_-_2022_%28%C3%81ngel_Correa%29.jpg",
"gary-medel": "https://upload.wikimedia.org/wikipedia/commons/5/59/Gary_Medel_Footballteam_of_Chile_-_Spain_vs._Chile%2C_10th_September_2013_%28cropped%29.jpg",
"juan-cuadrado": "https://upload.wikimedia.org/wikipedia/commons/b/b6/Juan_Cuadrado_2019_%28cropped%29.jpg",
"freddy-guarin": "https://thumb.wikimedia.org/wikipedia/commons/thumb/5/57/Metalist-Inter_%2812%29.jpg/500px-Metalist-Inter_%2812%29.jpg",
"enner-valencia": "https://thumb.wikimedia.org/wikipedia/commons/thumb/4/4f/Enner_Valencia_Cote_D%27Ivoire_v_Ecuador_14_June_2026-95.jpg/500px-Enner_Valencia_Cote_D%27Ivoire_v_Ecuador_14_June_2026-95.jpg",
"christian-benitez": "https://thumb.wikimedia.org/wikipedia/commons/thumb/4/4d/Benitez-America.jpg/500px-Benitez-America.jpg",
"paolo-montero": "https://upload.wikimedia.org/wikipedia/commons/4/45/Paolo_Montero.jpg",
"edinson-cavani": "https://thumb.wikimedia.org/wikipedia/commons/thumb/0/0d/PALMEIRAS_X_BOCA_JUNIORS_-_COPA_LIBERTADORES_2023_-_53286889335_%28cropped_2%29.jpg/500px-PALMEIRAS_X_BOCA_JUNIORS_-_COPA_LIBERTADORES_2023_-_53286889335_%28cropped_2%29.jpg",
"diego-godin": "https://upload.wikimedia.org/wikipedia/commons/c/c6/Diego_God%C3%ADn_2018_%28cropped%29.jpg",
"shaka-hislop": "https://thumb.wikimedia.org/wikipedia/en/thumb/1/10/Shaka_Hislop_%28ESPN_Soccer_analyst%2C_former_Trinidad_%26_Tobago_goalkeeper%29_celebrates_the_one_year_mark_before_the_FIFA_World_Cup_matches_in_Boston_during_June_11%2C_2025_event_at_Nickerson_Field_at_Boston_University_%2854617742148-1%29.jpg/500px-thumbnail.jpg",
"joseph-yobo": "https://thumb.wikimedia.org/wikipedia/commons/thumb/6/66/JosephYobo%2713_%28cropped%29.JPG/500px-JosephYobo%2713_%28cropped%29.JPG",
"stephen-appiah": "https://upload.wikimedia.org/wikipedia/commons/0/06/StephenAppiah.jpg",
"el-hadji-diouf": "https://thumb.wikimedia.org/wikipedia/commons/thumb/f/f8/El_Hadji_Diouf.jpg/500px-El_Hadji_Diouf.jpg",
"sami-al-jaber": "https://upload.wikimedia.org/wikipedia/commons/e/e5/Sami09.JPG",
"brett-emerton": "https://thumb.wikimedia.org/wikipedia/commons/thumb/c/c1/Brett_Emerton_-_Sydney_FC.jpg/500px-Brett_Emerton_-_Sydney_FC.jpg",
"sascha-riether": "https://upload.wikimedia.org/wikipedia/commons/3/34/Sascha_Riether_2018.jpg",
"rivelino": "https://thumb.wikimedia.org/wikipedia/commons/thumb/e/ea/Rivellino_1970.jpg/500px-Rivellino_1970.jpg",
"tostao": "https://thumb.wikimedia.org/wikipedia/commons/thumb/4/4d/Tost%C3%A3o_1970.jpg/500px-Tost%C3%A3o_1970.jpg",
"falcao": "https://upload.wikimedia.org/wikipedia/commons/7/73/Paulo_Roberto_Falc%C3%A3o%2C_Roma_1983-84.jpg",
"careca": "https://upload.wikimedia.org/wikipedia/commons/7/7a/Antonio_de_Oliveira_Filho_%28Careca%29_01.jpg",
"bebeto": "https://upload.wikimedia.org/wikipedia/commons/d/d2/2024_BEBETO_TETRA_CANDIDATO_VEREADOR_RIO_DE_JANEIRO_RJ_%28190002022960%29.jpg",
"dunga": "https://thumb.wikimedia.org/wikipedia/commons/thumb/6/66/Aecio_Neves_e_Dunga_-_17-06-2008_%288368243127%29_%28cropped%29.jpg/500px-Aecio_Neves_e_Dunga_-_17-06-2008_%288368243127%29_%28cropped%29.jpg",
"juninho-pernambucano": "https://upload.wikimedia.org/wikipedia/commons/e/ef/Juninho_Pernambucano.JPG",
"adriano": "https://thumb.wikimedia.org/wikipedia/commons/thumb/d/d6/Adriano_2009_%28cropped%29.jpg/500px-Adriano_2009_%28cropped%29.jpg",
"robinho": "https://thumb.wikimedia.org/wikipedia/commons/thumb/7/78/Robinho061115-2_%28cropped_2%29.jpg/500px-Robinho061115-2_%28cropped_2%29.jpg",
"djalminha": "https://thumb.wikimedia.org/wikipedia/commons/thumb/9/9e/Djalminha2.jpg/500px-Djalminha2.jpg",
"ze-roberto": "https://thumb.wikimedia.org/wikipedia/commons/thumb/4/46/ZE_ROBERTO-PALMEIRAS_%2834911500643%29_%28cropped%29.jpg/500px-ZE_ROBERTO-PALMEIRAS_%2834911500643%29_%28cropped%29.jpg",
"juninho-paulista": "https://upload.wikimedia.org/wikipedia/commons/8/8f/Juninho_Paulista_2026.png",
"mario-jardel": "https://upload.wikimedia.org/wikipedia/commons/b/b7/MarioJardel.jpg",
"carlos-alberto-torres": "https://thumb.wikimedia.org/wikipedia/commons/thumb/9/9b/Carlos_alberto_cosmos.jpg/500px-Carlos_alberto_cosmos.jpg",
"nilton-santos": "https://thumb.wikimedia.org/wikipedia/commons/thumb/2/2e/Nilton_Santos_1_%281956%29.tif/lossy-page1-500px-Nilton_Santos_1_%281956%29.tif.jpg",
"domingos-da-guia": "https://thumb.wikimedia.org/wikipedia/commons/thumb/5/5a/Daguia_boca.jpg/500px-Daguia_boca.jpg",
"zizinho": "https://thumb.wikimedia.org/wikipedia/commons/thumb/8/88/Zizinho%2C_Fundo_Correio_da_Manh%C3%A3_-_2.tif/lossy-page1-500px-Zizinho%2C_Fundo_Correio_da_Manh%C3%A3_-_2.tif.jpg",
"ademir-de-menezes": "https://upload.wikimedia.org/wikipedia/commons/4/4a/Ademir_de_Menezes.jpg",
"daniel-bertoni": "https://upload.wikimedia.org/wikipedia/commons/f/fc/Daniel_Bertoni_2006.jpg",
"claudio-caniggia": "https://thumb.wikimedia.org/wikipedia/commons/thumb/1/17/Caniggia_sonriente_1988.jpg/500px-Caniggia_sonriente_1988.jpg",
"pablo-aimar": "https://thumb.wikimedia.org/wikipedia/commons/thumb/d/da/Pablo_Aimar_Argentina_v_Egypt_7_July_2026-080.jpg/500px-Pablo_Aimar_Argentina_v_Egypt_7_July_2026-080.jpg",
"walter-samuel": "https://thumb.wikimedia.org/wikipedia/commons/thumb/9/9a/Walter_Samuel_FC_Internazionale.jpg/500px-Walter_Samuel_FC_Internazionale.jpg",
"oscar-ruggeri": "https://upload.wikimedia.org/wikipedia/commons/6/6b/Ruggeri_1986_%28cropped%29.jpg",
"amadeo-carrizo": "https://thumb.wikimedia.org/wikipedia/commons/thumb/0/0a/AmadeoCarrizo.jpg/500px-AmadeoCarrizo.jpg",
"obdulio-varela": "https://upload.wikimedia.org/wikipedia/commons/9/9e/Obdulio_varela_uruguay.jpg",
"jose-nasazzi": "https://upload.wikimedia.org/wikipedia/commons/1/16/Jose_nasazzi_urug.jpg",
"hector-scarone": "https://thumb.wikimedia.org/wikipedia/commons/thumb/2/20/Hector_scarone_nacional.jpg/500px-Hector_scarone_nacional.jpg",
"hector-chumpitaz": "https://upload.wikimedia.org/wikipedia/commons/c/c5/H%C3%A9ctor_Chumpitaz.png",
"mario-yepes": "https://thumb.wikimedia.org/wikipedia/commons/thumb/8/87/Yepes_at_skbo.jpg/500px-Yepes_at_skbo.jpg",
"freddy-rincon": "https://thumb.wikimedia.org/wikipedia/commons/thumb/5/53/Freddy_Rincon.jpg/500px-Freddy_Rincon.jpg",
"hernan-medford": "https://thumb.wikimedia.org/wikipedia/commons/thumb/a/a6/Hernan_Medford_Bryan_%28cropped%29.jpg/500px-Hernan_Medford_Bryan_%28cropped%29.jpg",
"andres-guardado": "https://upload.wikimedia.org/wikipedia/commons/4/40/Mex-Kor_%2825%29_%28cropped%29.jpg",
"cobi-jones": "https://upload.wikimedia.org/wikipedia/commons/8/84/Cobi_Jones_%28cropped%29.jpg",
"jan-koller": "https://thumb.wikimedia.org/wikipedia/commons/thumb/4/47/Jan_Koller_2019.jpg/500px-Jan_Koller_2019.jpg",
"adrian-mutu": "https://upload.wikimedia.org/wikipedia/commons/e/e1/Adrian_Mutu_at_Sports_Festival_2025_%282%29.jpg",
"anatoliy-tymoshchuk": "https://thumb.wikimedia.org/wikipedia/commons/thumb/b/ba/Anatoliy_Tymoshchuk_2017.jpg/500px-Anatoliy_Tymoshchuk_2017.jpg",
"freddie-ljungberg": "https://thumb.wikimedia.org/wikipedia/commons/thumb/3/3a/Football_against_poverty_2014_-_Fredrik_Ljungberg.jpg/500px-Football_against_poverty_2014_-_Fredrik_Ljungberg.jpg",
"tomas-brolin": "https://thumb.wikimedia.org/wikipedia/commons/thumb/0/0a/Tomas_Brolin.jpg/500px-Tomas_Brolin.jpg",
"brian-laudrup": "https://upload.wikimedia.org/wikipedia/commons/1/15/Brian-Laudrup-Darren-Laver-Lars-Hogh_%28cropped%29.jpg",
"christian-eriksen": "https://upload.wikimedia.org/wikipedia/commons/d/d8/EriksenTottenham2016%28cropped%29_2.jpg",
"john-arne-riise": "https://thumb.wikimedia.org/wikipedia/commons/thumb/b/bb/John_Arne_Riise_-_53492829703.jpg/500px-John_Arne_Riise_-_53492829703.jpg",
"ole-gunnar-solskjr": "https://upload.wikimedia.org/wikipedia/commons/6/69/Ole_Gunnar_Solskjaer_Trondheim2011-1_crop.jpg",
"sami-hyypia": "https://upload.wikimedia.org/wikipedia/commons/2/21/Sami_Hyypia_2012_%28cropped%29.jpg",
"shinji-ono": "https://upload.wikimedia.org/wikipedia/commons/a/a6/Shinji_Ono_WSW.jpg",
"shinji-okazaki": "https://thumb.wikimedia.org/wikipedia/commons/thumb/b/b9/Shinji_Okazaki_Japan_2018.jpg/500px-Shinji_Okazaki_Japan_2018.jpg",
"keisuke-honda": "https://thumb.wikimedia.org/wikipedia/commons/thumb/7/79/Keisuke_Honda_2018_%28cropped%29_%28cropped%29.jpg/500px-Keisuke_Honda_2018_%28cropped%29_%28cropped%29.jpg",
"mark-viduka": "https://upload.wikimedia.org/wikipedia/commons/f/fa/Mark_Viduka_2005_WCQ.jpg",
"justo-villar": "https://upload.wikimedia.org/wikipedia/commons/1/1f/NDEPENDIENTE_vs_COLO_COLO_%2812%29.jpg",
"carlos-gamarra": "https://upload.wikimedia.org/wikipedia/commons/7/7e/Carlos-gamarra-2019.jpg",
"pavel-pardo": "https://upload.wikimedia.org/wikipedia/commons/a/a4/P%C3%A1vel_Pardo.png",
"ferland-mendy": "https://thumb.wikimedia.org/wikipedia/commons/thumb/a/a3/Ofrenda_de_la_Liga_y_la_Champions-49-L.Mill%C3%A1n_%2852109311048%29_%28Ferland_Mendy%29.jpg/500px-Ofrenda_de_la_Liga_y_la_Champions-49-L.Mill%C3%A1n_%2852109311048%29_%28Ferland_Mendy%29.jpg",
"lucas-digne": "https://thumb.wikimedia.org/wikipedia/commons/thumb/2/21/Lucas_Digne_France_v_Norway_26_June_26-043.jpg/500px-Lucas_Digne_France_v_Norway_26_June_26-043.jpg",
"luke-shaw": "https://thumb.wikimedia.org/wikipedia/commons/thumb/2/24/Luke_Shaw%2C_2026_%28cropped%29.jpg/500px-Luke_Shaw%2C_2026_%28cropped%29.jpg",
"alex-grimaldo": "https://thumb.wikimedia.org/wikipedia/commons/thumb/8/87/Alex_Grimaldo_Argentina_v_Spain_19_July_2026-314.jpg/500px-Alex_Grimaldo_Argentina_v_Spain_19_July_2026-314.jpg",
"destiny-udogie": "https://thumb.wikimedia.org/wikipedia/commons/thumb/e/e5/Norway_Italy_-_June_2025_A_29_%28cropped%29.jpg/500px-Norway_Italy_-_June_2025_A_29_%28cropped%29.jpg",
"milos-kerkez": "https://thumb.wikimedia.org/wikipedia/commons/thumb/e/e5/Milot_Kerkez_%28cropped%29.png/500px-Milot_Kerkez_%28cropped%29.png",
"antonee-robinson": "https://thumb.wikimedia.org/wikipedia/commons/thumb/3/3a/Antonee_Robinson_Australia_v_USA_19_June_2026-24_%28cropped%29.jpg/500px-Antonee_Robinson_Australia_v_USA_19_June_2026-24_%28cropped%29.jpg",
"pervis-estupinan": "https://thumb.wikimedia.org/wikipedia/commons/thumb/5/54/Pervis_Estupinan_Cote_D%27Ivoire_v_Ecuador_14_June_2026-73.jpg/500px-Pervis_Estupinan_Cote_D%27Ivoire_v_Ecuador_14_June_2026-73.jpg",
"giacinto-facchetti": "https://thumb.wikimedia.org/wikipedia/commons/thumb/1/15/1966%E2%80%9367_Inter_Milan_-_Giacinto_Facchetti.jpg/500px-1966%E2%80%9367_Inter_Milan_-_Giacinto_Facchetti.jpg",
"oleksandr-zinchenko": "https://thumb.wikimedia.org/wikipedia/commons/thumb/6/6f/Oleksandr_Zinchenko_%28footballer%29_2023_%28cropped%29.jpg/500px-Oleksandr_Zinchenko_%28footballer%29_2023_%28cropped%29.jpg",
"paul-breitner": "https://upload.wikimedia.org/wikipedia/commons/5/55/Paul_Breitner.jpg",
"giovanni-van-bronckhorst": "https://thumb.wikimedia.org/wikipedia/commons/thumb/0/0e/Giovanni_van_Brocnkhorst_20240803.jpg/500px-Giovanni_van_Brocnkhorst_20240803.jpg",
"eric-abidal": "https://thumb.wikimedia.org/wikipedia/commons/thumb/c/c8/%C3%89ric_Abidal_-_001.jpg/500px-%C3%89ric_Abidal_-_001.jpg",
"ezgjan-alioski": "https://upload.wikimedia.org/wikipedia/commons/9/98/Ukro-Maki_%2817%29.jpg",
"denzel-dumfries": "https://upload.wikimedia.org/wikipedia/commons/b/b7/Edison_ndreca_inter_egnati_%28cropped_Denzel_Dumfries%29.jpg",
"noussair-mazraoui": "https://thumb.wikimedia.org/wikipedia/commons/thumb/5/52/Noussair_Mazraoui_France_v_Morocco_9_July_2026-125_%28cropped%29.jpg/500px-Noussair_Mazraoui_France_v_Morocco_9_July_2026-125_%28cropped%29.jpg",
"aaron-wan-bissaka": "https://thumb.wikimedia.org/wikipedia/commons/thumb/5/55/Aaron_Wan-Bissaka_of_West_Ham_United.jpeg/500px-Aaron_Wan-Bissaka_of_West_Ham_United.jpeg",
"branislav-ivanovic": "https://thumb.wikimedia.org/wikipedia/commons/thumb/3/3a/Branislav_Ivanovi%C4%87_FC_Chelsea_Captain.jpg/500px-Branislav_Ivanovi%C4%87_FC_Chelsea_Captain.jpg",
"pablo-zabaleta": "https://thumb.wikimedia.org/wikipedia/commons/thumb/9/9e/Hertha_BSC_vs._West_Ham_United_20190731_%28127%29.jpg/500px-Hertha_BSC_vs._West_Ham_United_20190731_%28127%29.jpg",
"michael-amir-murillo": "https://thumb.wikimedia.org/wikipedia/commons/thumb/0/02/Amir_Murillo_England_v_Panama_27_June_26-002_%28cropped%29.jpg/500px-Amir_Murillo_England_v_Panama_27_June_26-002_%28cropped%29.jpg",
"john-barnes": "https://thumb.wikimedia.org/wikipedia/commons/thumb/e/e4/John_Barnes_in_Singapore%2C_2023_01.jpg/500px-John_Barnes_in_Singapore%2C_2023_01.jpg",
"florent-malouda": "https://upload.wikimedia.org/wikipedia/commons/5/51/Malouda2012.JPG",
"filip-kostic": "https://thumb.wikimedia.org/wikipedia/commons/thumb/5/54/2022128173937_2022-05-08_Fussball_Eintracht_Frankfurt_vs_Borussia_M%C3%B6nchengladbach_-_Sven_-_1D_X_MK_II_-_2399_-_B70I8510_%28Filip_Kosti%C4%87_cropped%29.jpg/500px-2022128173937_2022-05-08_Fussball_Eintracht_Frankfurt_vs_Borussia_M%C3%B6nchengladbach_-_Sven_-_1D_X_MK_II_-_2399_-_B70I8510_%28Filip_Kosti%C4%87_cropped%29.jpg",
"thomas-lemar": "https://thumb.wikimedia.org/wikipedia/commons/thumb/3/38/Thomas_Lemar.jpg/500px-Thomas_Lemar.jpg",
"dwight-mcneil": "https://thumb.wikimedia.org/wikipedia/commons/thumb/f/fc/Dwight_McNeil_controls_the_ball.jpg/500px-Dwight_McNeil_controls_the_ball.jpg",
"stuart-dallas": "https://thumb.wikimedia.org/wikipedia/commons/thumb/5/56/DallasPreSeason18.jpg/500px-DallasPreSeason18.jpg",
"damien-duff": "https://thumb.wikimedia.org/wikipedia/commons/thumb/d/d7/Damien_Duff_2025.png/500px-Damien_Duff_2025.png",
"stewart-downing": "https://thumb.wikimedia.org/wikipedia/commons/thumb/9/94/Stewart_Downing_2016.jpg/500px-Stewart_Downing_2016.jpg",
"bernardo-silva": "https://thumb.wikimedia.org/wikipedia/commons/thumb/d/d2/Bernardo_Silva_Croatia_v_Portugal_2_July_2026-238.jpg/500px-Bernardo_Silva_Croatia_v_Portugal_2_July_2026-238.jpg",
"jesus-navas": "https://upload.wikimedia.org/wikipedia/commons/7/7e/Jes%C3%BAs_Navas.jpg",
"joaquin": "https://thumb.wikimedia.org/wikipedia/commons/thumb/f/ff/Joaquin_2022_%28cropped%29.jpg/500px-Joaquin_2022_%28cropped%29.jpg",
"dirk-kuyt": "https://thumb.wikimedia.org/wikipedia/commons/thumb/1/13/Dirk_Kuyt_Fenerbah%C3%A7e_20261103_%282%29.JPG/500px-Dirk_Kuyt_Fenerbah%C3%A7e_20261103_%282%29.JPG",
"ashley-young": "https://thumb.wikimedia.org/wikipedia/commons/thumb/b/bf/Ashley_Young_2018-06-13_1.jpg/500px-Ashley_Young_2018-06-13_1.jpg",
"rodrigo-de-paul": "https://thumb.wikimedia.org/wikipedia/commons/thumb/a/a8/Rodrigo_De_Paul_Argentina_v_Spain_19_July_2026-159.jpg/500px-Rodrigo_De_Paul_Argentina_v_Spain_19_July_2026-159.jpg",
"ritsu-doan": "https://thumb.wikimedia.org/wikipedia/commons/thumb/1/17/Ritsu_Doan%2C_2019_AFC_Asian_Cup_1.jpg/500px-Ritsu_Doan%2C_2019_AFC_Asian_Cup_1.jpg",
"lee-kang-in": "https://thumb.wikimedia.org/wikipedia/commons/thumb/1/13/Lee_Kang-in_-_2022_%2852551771501%29_%28cropped%29.jpg/500px-Lee_Kang-in_-_2022_%2852551771501%29_%28cropped%29.jpg",
"fabinho": "https://thumb.wikimedia.org/wikipedia/commons/thumb/d/d0/Fabinho_Brazil_V_Morocco_13_June_2026-70.jpg/500px-Fabinho_Brazil_V_Morocco_13_June_2026-70.jpg",
"fernandinho": "https://upload.wikimedia.org/wikipedia/commons/d/dc/20141118_AUTBRA_5080.jpg",
"fernando-redondo": "https://upload.wikimedia.org/wikipedia/commons/3/3e/%D0%A4%D0%B5%D1%80%D0%BD%D0%B0%D0%BD%D0%B4%D0%BE_%D0%A0%D0%B5%D0%B4%D0%BE%D0%BD%D0%B4%D0%BE_2019.png",
"gilberto-silva": "https://thumb.wikimedia.org/wikipedia/commons/thumb/c/c0/2021_-_Press_conferences_SM7_0168_%2851649502936%29_%28cropped%29.jpg/500px-2021_-_Press_conferences_SM7_0168_%2851649502936%29_%28cropped%29.jpg",
"didier-deschamps": "https://thumb.wikimedia.org/wikipedia/commons/thumb/8/8f/Didier_Deschamps_France_v_Senegal_16_June_2026-519_%28cropped%29.jpg/500px-Didier_Deschamps_France_v_Senegal_16_June_2026-519_%28cropped%29.jpg",
"pep-guardiola": "https://thumb.wikimedia.org/wikipedia/commons/thumb/6/60/Josep_Guardiola_2023-10-04_Fu%C3%9Fball%2C_M%C3%A4nner%2C_UEFA_Champions_League%2C_RB_Leipzig_-_Manchester_City_FC_1DX_2797_%28cropped%29.jpg/500px-Josep_Guardiola_2023-10-04_Fu%C3%9Fball%2C_M%C3%A4nner%2C_UEFA_Champions_League%2C_RB_Leipzig_-_Manchester_City_FC_1DX_2797_%28cropped%29.jpg",
"joao-palhinha": "https://thumb.wikimedia.org/wikipedia/commons/thumb/4/47/Joaopalhinha.jpg/500px-Joaopalhinha.jpg",
"wilfred-ndidi": "https://upload.wikimedia.org/wikipedia/commons/f/fb/Wilfred_Ndidi-Nigeria.jpg",
"victor-wanyama": "https://upload.wikimedia.org/wikipedia/commons/9/96/Victor_Wanyama_20170820.jpg",
"ellyes-skhiri": "https://thumb.wikimedia.org/wikipedia/commons/thumb/b/bf/2021-08-08_FC_Carl_Zeiss_Jena_gegen_1._FC_K%C3%B6ln_%28DFB-Pokal%29_by_Sandro_Halank%E2%80%93182_%28cropped2%29.jpg/500px-2021-08-08_FC_Carl_Zeiss_Jena_gegen_1._FC_K%C3%B6ln_%28DFB-Pokal%29_by_Sandro_Halank%E2%80%93182_%28cropped2%29.jpg",
"hakim-ziyech": "https://upload.wikimedia.org/wikipedia/commons/e/e1/Hakim_Ziyech_2021.jpg",
"jarrod-bowen": "https://thumb.wikimedia.org/wikipedia/commons/thumb/3/31/JarrodBowen2023_%28cropped%29.jpeg/500px-JarrodBowen2023_%28cropped%29.jpeg",
"domenico-berardi": "https://upload.wikimedia.org/wikipedia/commons/c/c8/Domenico_Berardi%2C_Palazzo_Chigi%2C_2021.jpg",
"florian-thauvin": "https://thumb.wikimedia.org/wikipedia/commons/thumb/4/44/FRA-ARG_%286%29.jpg/500px-FRA-ARG_%286%29.jpg"
};
  var ALIAS_VALEURS = { 'ronaldo': 'ronaldo nazario', 'xavi': 'xavi hernandez' };
  function appliquerValeursJoueurs(pool) {
    var parNom = {};
    VALEURS_JOUEURS.forEach(function (r) {
      var v = { id: r[0], nom: r[1], nomCourt: r[2], pays: r[3], poste: r[4],
        postesSecondaires: r[5], ligne: r[6], epoque: r[7], clubIconique: r[8],
        anneeNaissance: r[9], cdmJouee: r[10], popularite: r[11],
        valeurBrute: r[12], valeurPoste: r[13], valeurLien: r[14],
        valeurPrime: r[15], prixEncheres: r[16], rang: r[17] };
      parNom[norm(ALIAS_VALEURS[norm(v.nom)] || v.nom)] = v;
    });
    var vus = {};
    pool.forEach(function (e) {
      var v = parNom[norm(e.label)];
      if (!v) return;
      vus[v.id] = 1;
      e.valeurs = v; e.forceJeu = v.valeurPrime; e.cout = Math.round(v.prixEncheres / 2);
      e.poste = v.poste === 'MDC' ? 'MDF' : v.poste;
      e.ligne = { GB: 'Gardiens', DEF: 'Défense', MIL: 'Milieu', ATT: 'Attaque' }[v.ligne] || e.ligne;
      e.popularite = v.popularite; e.rangBase = v.rang;
      if (v.epoque === 'heros-national') e.herosNational = true;
    });
    var LIGNE_LABEL = { GB: 'Gardiens', DEF: 'Défense', MIL: 'Milieu', ATT: 'Attaque' };
    var POSTE_LABEL = { GB: 'Gardien de but', DD: 'Défenseur droit', DC: 'Défenseur central',
      DG: 'Défenseur gauche', MDC: 'Milieu défensif', MC: 'Milieu central',
      MO: 'Milieu offensif', MG: 'Milieu gauche', MD: 'Milieu droit', AD: 'Ailier droit', AG: 'Ailier gauche', BU: 'Buteur / avant-centre' };
    Object.keys(parNom).forEach(function (k) {
      var v = parNom[k];
      if (vus[v.id]) return;
      pool.push({ id: 'base-' + v.id, label: v.nom, poste: v.poste === 'MDC' ? 'MDF' : v.poste,
        posteLabel: POSTE_LABEL[v.poste] || v.poste, ligne: LIGNE_LABEL[v.ligne] || 'Milieu',
        club: v.clubIconique, ligue: v.epoque === 'heros-national' ? 'Héros nationaux' : 'Légendes',
        nationalite: v.pays, age: null, epoque: 'legende', herosNational: v.epoque === 'heros-national',
        forceJeu: v.valeurPrime, cout: Math.round(v.prixEncheres / 2), valeurs: v,
        popularite: v.popularite, rangBase: v.rang, imageAtlas: null, imageV48: null, imageSrc: VISAGES_HEROS[v.id] || null,
        indicesCourts: [v.pays, v.clubIconique],
        socle5: v.ligne === 'DEF', socle3: ['DEF', 'MIL', 'GB'].indexOf(v.ligne) >= 0,
        _norm: norm(v.nom + ' ' + v.clubIconique + ' ' + v.poste) });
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
    /* 'Légendes' et 'Héros nationaux' ne sont pas des championnats :
       proposés comme ligue, le filtre époque actifs les viderait
       (pool 0, partie impossible — déclenché en v1.0.51 quand Gyan a
       fait passer les héros nationaux à 10). */
    var vues = {}; pool.forEach(function (e) { if (e.ligue && e.ligue !== 'Légendes' && e.ligue !== 'Héros nationaux' && e.ligue.indexOf('non précisé') < 0) vues[e.ligue] = (vues[e.ligue] || 0) + 1; });
    /* ligue trop petite après purge v55 (ex. Belgique) : pas proposée, sinon partie impossible */
    return Object.keys(vues).filter(function (l) { return vues[l] >= 10; }).sort();
  }
  function estDefenseur(e) { return e.ligne === 'Défense'; }
  function aSocle(e) { return e.ligne === 'Défense' || e.ligne === 'Milieu' || e.ligne === 'Gardiens'; }

  /* Logique de postes stricte (prompt Dawells 2026-12-30) :
     chaque tour vise un poste précis de la formation choisie et
     seuls les joueurs compatibles avec ce poste sont proposés.
     Table unique poste du terrain -> codes joueur acceptés, à
     partir des codes réels des données. Aucune polyvalence
     inventée : un GB ne joue qu'en GB, un DD qu'en DD, etc.
     Les slots génériques DEF/MIL/ATT/MILAIL n'existent qu'en
     Trio/Five, où le prompt les définit ainsi. */
  var FORMATIONS = {
    3: [
      { id: '1-1-1', nom: '1-1-1 · DEF → MIL → ATT', slots: ['DEF', 'MIL', 'ATT'] },
      { id: '1-2', nom: '1-2 · DEF → ATT → ATT', slots: ['DEF', 'ATT', 'ATT'] },
      { id: '2-1', nom: '2-1 · MIL → MIL → ATT', slots: ['MIL', 'MIL', 'ATT'] }
    ],
    5: [
      { id: '1-1-2-1', nom: '1-1-2-1 · GB → DEF → 2 MIL/ailiers → ATT',
        slots: ['GB', 'DEF', 'MILAIL', 'MILAIL', 'ATT'] },
      { id: '2-2-1', nom: '2-2-1 · 2 DEF → 2 MIL → ATT',
        slots: ['DEF', 'DEF', 'MIL', 'MIL', 'ATT'] },
      { id: '1-2-1-1', nom: '1-2-1-1 · GB → 2 DEF → MIL → ATT',
        slots: ['GB', 'DEF', 'DEF', 'MIL', 'ATT'] },
      { id: '1-3-1', nom: '1-3-1 · DEF → 3 MIL → ATT',
        slots: ['DEF', 'MIL', 'MIL', 'MIL', 'ATT'] }
    ],
    11: [
      { id: '4-3-3', nom: '4-3-3 · GB → DD DC DC DG → MDF MC MO → AD BU AG',
        slots: ['GB', 'DD', 'DC', 'DC', 'DG', 'MDF', 'MC', 'MO', 'AD', 'BU', 'AG'] },
      { id: '4-4-2', nom: '4-4-2 · GB → DD DC DC DG → MD MC MC MG → BU BU',
        slots: ['GB', 'DD', 'DC', 'DC', 'DG', 'MD', 'MC', 'MC', 'MG', 'BU', 'BU'] },
      { id: '3-5-2', nom: '3-5-2 · GB → DC DC DC → MD MDF MC MO MG → BU BU',
        slots: ['GB', 'DC', 'DC', 'DC', 'MD', 'MDF', 'MC', 'MO', 'MG', 'BU', 'BU'] },
      { id: '4-2-3-1', nom: '4-2-3-1 · GB → DD DC DC DG → MDF MDF → MG MO MD → BU',
        slots: ['GB', 'DD', 'DC', 'DC', 'DG', 'MDF', 'MDF', 'MG', 'MO', 'MD', 'BU'] }
    ]
  };
  var COMPAT_POSTES = {
    GB: ['GB'], DD: ['DD'], DC: ['DC'], DG: ['DG'],
    DEF: ['DD', 'DC', 'DG'],
    MDF: ['MDF'], MC: ['MC'], MO: ['MO'], MG: ['MG'], MD: ['MD'],
    MIL: ['MDF', 'MC', 'MO', 'MG', 'MD'],
    MILAIL: ['MDF', 'MC', 'MO', 'MG', 'MD', 'AG', 'AD'],
    AG: ['AG'], AD: ['AD'], BU: ['BU'], SA: ['SA'],
    ATT: ['AG', 'AD', 'BU', 'BU']
  };
  var NOMS_POSTES = { GB: 'Gardien', DD: 'Défenseur droit', DC: 'Défenseur central',
    DG: 'Défenseur gauche', DEF: 'Défenseur', MDF: 'Milieu défensif',
    MC: 'Milieu central', MO: 'Milieu offensif', MG: 'Milieu gauche',
    MD: 'Milieu droit', MIL: 'Milieu', MILAIL: 'Milieu ou ailier',
    AG: 'Ailier gauche', AD: 'Ailier droit', BU: 'Buteur', SA: 'Second attaquant',
    ATT: 'Attaquant' };
  function formationCompose(taille, id) {
    var liste = FORMATIONS[taille] || FORMATIONS[5];
    return liste.filter(function (f) { return f.id === id; })[0] || liste[0];
  }
  function compatiblePoste(slot, e) {
    return !!e && (COMPAT_POSTES[slot] || []).indexOf(e.poste) >= 0;
  }
  /* Affectation composition -> slots (backtracking, exact d'abord) :
     renvoie les slots encore libres, dans l'ordre de remplissage. */
  function slotsRestants(comp, cfg) {
    var slots = formationCompose(cfg.taille, cfg.formation).slots;
    var entites = (comp || []).filter(Boolean);
    var memo = {};
    function chercher(i, masque) {
      if (i >= entites.length) return { pris: 0, masque: masque };
      var cle = i + ':' + masque;
      if (memo[cle]) return memo[cle];
      var meilleur = chercher(i + 1, masque);
      for (var k = 0; k < slots.length; k++) {
        if (masque & (1 << k)) continue;
        if (!compatiblePoste(slots[k], entites[i])) continue;
        var suite = chercher(i + 1, masque | (1 << k));
        var pris = suite.pris + 1 + (slots[k] === entites[i].poste ? 0.001 : 0);
        if (pris > meilleur.pris) meilleur = { pris: pris, masque: suite.masque };
      }
      memo[cle] = meilleur; return meilleur;
    }
    var solution = chercher(0, 0);
    return slots.filter(function (_, k) { return !(solution.masque & (1 << k)); });
  }
  function posteCible(comp, cfg) {
    if (!cfg || cfg.univers !== 'football') return null;
    return slotsRestants(comp, cfg)[0] || null;
  }
  function besoinPoste(comp, cfg, e) {
    if (!cfg || cfg.univers !== 'football') return true;
    return slotsRestants(comp, cfg).some(function (slot) {
      return compatiblePoste(slot, e); });
  }
  function quotasPostes(taille, formation) {
    var quotas = {};
    formationCompose(taille, formation).slots.forEach(function (slot) {
      var ligne = slot === 'GB' ? 'Gardiens'
        : ['DD', 'DC', 'DG', 'DEF'].indexOf(slot) >= 0 ? 'Défense'
        : ['AG', 'AD', 'BU', 'SA', 'ATT'].indexOf(slot) >= 0 ? 'Attaque' : 'Milieu';
      quotas[ligne] = (quotas[ligne] || 0) + 1;
    });
    return quotas;
  }
  function ligneQuota(e, taille) { return e ? e.ligne : null; }
  function besoinsPostes(comp, cfg) {
    var besoins = {};
    slotsRestants(comp, cfg).forEach(function (slot) {
      besoins[slot] = (besoins[slot] || 0) + 1; });
    return besoins;
  }
  function besoinLigne(comp, cfg, e) { return besoinPoste(comp, cfg, e); }
  function texteBesoins(comp, cfg) {
    var restants = slotsRestants(comp, cfg);
    return restants.length ? restants.join(' · ') : 'formation complète';
  }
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
      formation: formationCompose(taille, opts.formation).id,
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
  var cacheFaisable = typeof WeakMap !== 'undefined' ? new WeakMap() : null;
  function verifierFaisable(pool, cfg, poolSource) {
    var cleCache = [cfg.taille, cfg.formation, cfg.joueurs.length, cfg.univers,
      cfg.epoque, cfg.ligue, cfg.mode, cfg.defenseurMin, cfg.pasDoublonClub,
      cfg.budget].join('|');
    if (cacheFaisable && poolSource) {
      var parPool = cacheFaisable.get(poolSource);
      if (parPool && parPool[cleCache]) return;
    }
    var besoin = cfg.taille * cfg.joueurs.length;
    if (pool.length < besoin)
      throw new Error('Pas assez de joueurs dans ce pool (' + pool.length + ' pour ' + besoin +
        ' places) : élargis le championnat ou l’époque');
    if (cfg.univers === 'football') {
      /* Assez de joueurs compatibles pour chaque poste, toutes
         équipes : appariement slots requis -> pool, sinon message
         clair, jamais de complétion incompatible. */
      var requis = [];
      for (var j = 0; j < cfg.joueurs.length; j++)
        requis = requis.concat(formationCompose(cfg.taille, cfg.formation).slots);
      var attribue = {};
      function apparier(i, vus) {
        if (i >= requis.length) return true;
        for (var k = 0; k < pool.length; k++) {
          if (vus[k] || !compatiblePoste(requis[i], pool[k])) continue;
          vus[k] = true;
          if (attribue[k] == null || apparier(attribue[k], vus)) {
            attribue[k] = i; return true;
          }
        }
        return false;
      }
      for (var r = 0; r < requis.length; r++) {
        if (!apparier(r, {})) throw new Error('Pas assez de joueurs compatibles au poste ' +
          requis[r] + ' (' + (NOMS_POSTES[requis[r]] || requis[r]) + ') pour la formation ' +
          cfg.formation + ' : élargis le championnat ou l’époque, ou change de formation');
      }
    }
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
    if (cacheFaisable && poolSource) {
      var parPool2 = cacheFaisable.get(poolSource) || {};
      parPool2[cleCache] = true; cacheFaisable.set(poolSource, parPool2);
    }
  }

  function creerPartie(opts) {
    var cfg = normaliserConfig(opts);
    var pool = poolFiltre(opts.pool || [], cfg).slice()
      .sort(function (a, b) { return b.forceJeu - a.forceJeu || a.label.localeCompare(b.label); });
    verifierFaisable(pool, cfg, opts.pool);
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
        var joker = melange.filter(function (e) { return s.pris[e.id] == null &&
          (cfg.univers !== 'football' || besoinPoste([], cfg, e)); })[0];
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
  function parId(s, id) { if (!s.parIdMap) { s.parIdMap = {}; s.pool.forEach(function (e) { s.parIdMap[e.id] = e; }); } return s.parIdMap[id] || null; }
  function composition(s, j) { return s.compositions[j].map(function (id) { return parId(s, id); }).filter(Boolean); }
  function joueurActuel(s) { return s.ordre[s.tour]; }
  function coutComposition(s, j) {
    if (s.config.surenchere || s.config.mode === 'budget' || s.config.mode === 'encheres')
      return s.depenses[j] || 0;
    return composition(s, j).reduce(function (t, e) { return t + e.cout; }, 0);
  }
  function budgetActif(s) { return s.config.mode === 'budget' || s.config.mode === 'encheres' || s.config.surenchere; }
  function raisonRefus(s, j, e, prix, pre) {
    var cfg = s.config, comp = pre ? pre.comp : composition(s, j);
    if (!e) return 'Joueur introuvable dans le pool';
    if (s.pris[e.id] != null) return e.label + ' est déjà pris';
    if (comp.length >= cfg.taille) return 'Composition déjà complète';
    /* Postes selon les besoins, dans tous les modes football :
       on ne peut jamais prendre une ligne déjà complète. */
    if (cfg.univers === 'football') {
      var cible = pre ? pre.cible : posteCible(comp, cfg);
      var modesTour = ['aveugle', 'draft', 'budget', 'theme', 'joker'];
      if (modesTour.indexOf(cfg.mode) >= 0 && cible && !compatiblePoste(cible, e))
        return 'Ce tour vise le poste ' + cible + ' (' + (NOMS_POSTES[cible] || cible) +
          ') : ' + e.label + ' (' + e.poste + ') n’y est pas compatible';
      if (!(pre ? pre.restants.some(function (slot) { return compatiblePoste(slot, e); })
        : besoinPoste(comp, cfg, e)))
        return 'Poste déjà rempli (' + e.poste + ') : il te faut encore ' +
          texteBesoins(comp, cfg);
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
    var comp = composition(s, j);
    var restants = s.config.univers === 'football' ? slotsRestants(comp, s.config) : [];
    var cible = s.config.univers === 'football' &&
      ['aveugle','draft','budget','theme','joker'].indexOf(s.config.mode) >= 0
      ? restants[0] || null : null;
    var pre = { comp: comp, cible: cible, restants: restants };
    return s.pool.filter(function (e) { return s.pris[e.id] == null &&
        (!cible || q || compatiblePoste(cible, e)); })
      .filter(function (e) { return !q || (e._norm || norm(e.label)).indexOf(q) >= 0; })
      .map(function (e) { return { entite: e, refus: raisonRefus(s, j, e, null, pre) }; });
  }
  function preparerTour(s) {
    s.candidats = [];
    if (s.phase !== 'jeu' || s.config.mode !== 'aveugle') return;
    var j = joueurActuel(s);
    var compT = composition(s, j), restantsT = slotsRestants(compT, s.config);
    var preT = { comp: compT, cible: restantsT[0] || null, restants: restantsT };
    var valides = s.pool.filter(function (e) {
      return s.pris[e.id] == null &&
        (s.config.univers !== 'football' || compatiblePoste(preT.cible, e)) &&
        !raisonRefus(s, j, e, null, preT); });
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
    /* Équipe complète : plus d'enchère/choix pour elle. L'autre reçoit
       automatiquement uniquement les lignes qui lui manquent encore,
       dans l'ordre de la file (GB/DEF, puis MIL, puis ATT). */
    if (s.config.joueurs.length === 2) {
      var plein = s.compositions.findIndex(function (c) { return c.length >= s.config.taille; });
      if (plein >= 0) {
        var autre = 1 - plein, restants = s.config.taille - s.compositions[autre].length;
        s.autoAttributions = s.autoAttributions || [];
        var candidates = s.file.slice(s.cibleIndex).concat(s.file.slice(0, s.cibleIndex))
          .concat(s.pool).filter(function (e, i, a) {
            return s.pris[e.id] == null && a.findIndex(function (x) { return x.id === e.id; }) === i; });
        var choisis = [];
        if (s.config.univers === 'football') {
          slotsRestants(composition(s, autre), s.config).forEach(function (slot) {
            var e = candidates.filter(function (x) {
              return compatiblePoste(slot, x) && choisis.indexOf(x) < 0; })[0];
            if (e) choisis.push(e);
          });
        } else choisis = candidates.slice(0, restants);
        if (choisis.length < restants) throw new Error('Pool épuisé avant compositions complètes');
        choisis.forEach(function (e) {
          attribuer(s, autre, e.id, 0);
          s.autoAttributions.push({ id: e.id, joueur: autre, raison: 'equipe-adverse-complete' });
        });
        s.phase = 'vente';
        s.vente = { id: choisis[choisis.length - 1].id, gagnant: autre, prix: 0,
          automatique: true, ids: choisis.map(function (e) { return e.id; }) };
        return s;
      }
    }
    var designe = s.config.joueurs.length === 1 ? 0 : s.designation % 2;
    if (s.compositions[designe].length >= s.config.taille) designe = 1 - designe;
    var comps = s.config.joueurs.map(function (_, j) { return composition(s, j); });
    function utile(e) { return s.pris[e.id] == null; }
    /* File circulaire : on saute définitivement les lignes dont plus
       personne n'a besoin, au lieu de les proposer puis de bloquer. */
    var ordreFile = s.file.slice(s.cibleIndex).concat(s.file.slice(0, s.cibleIndex));
    /* Poste précis du tour : premier slot encore libre commun aux
       deux équipes (sinon celui du désigné en fin de partie). */
    var cibleTour = null;
    if (s.config.univers === 'football') {
      var restantsParJoueur = comps.map(function (comp) {
        return slotsRestants(comp, s.config); });
      cibleTour = restantsParJoueur[designe].filter(function (slot) {
        return s.config.joueurs.length === 1 ||
          restantsParJoueur[1 - designe].indexOf(slot) >= 0; })[0] ||
        restantsParJoueur[designe][0] || null;
    }
    function compatibleCible(e) {
      return !cibleTour || compatiblePoste(cibleTour, e);
    }
    if (s.config.mode === 'choix-force') {
      var premier = null, mystere = null, sansReceveur = false;
      var compatibles = ordreFile.filter(function (e) {
        return s.pris[e.id] == null && compatibleCible(e) &&
          besoinPoste(comps[designe], s.config, e); });
      if (s.config.joueurs.length === 2) {
        var communs = compatibles.filter(function (e) {
          return besoinPoste(comps[1 - designe], s.config, e); });
        if (communs.length >= 2) compatibles = communs;
        else sansReceveur = true;
      }
      /* Force comparable : première paire à écart <= 8, sinon la
         paire la plus proche en force parmi les compatibles. */
      for (var i = 0; i < compatibles.length && !premier; i++) {
        var partenaire = compatibles.filter(function (e) {
          return e.id !== compatibles[i].id &&
            Math.abs(e.forceJeu - compatibles[i].forceJeu) <= 8; })[0];
        if (partenaire) { premier = compatibles[i]; mystere = partenaire; }
      }
      if (!premier && compatibles.length >= 2) {
        var meilleurEcart = Infinity;
        compatibles.forEach(function (a) { compatibles.forEach(function (b) {
          if (a.id >= b.id) return;
          var ecart = Math.abs(a.forceJeu - b.forceJeu);
          if (ecart < meilleurEcart) { meilleurEcart = ecart; premier = a; mystere = b; }
        }); });
      }
      if (!premier || !mystere) throw new Error('Pas assez de joueurs compatibles au poste ' +
        (cibleTour || '?') + ' : élargis le championnat ou l’époque');
      s.cibleIndex = s.file.indexOf(premier);
      s.paire = { premier: premier.id, mystere: mystere.id, designe: designe,
        devoilement: s.config.devoilementForce, sansReceveur: sansReceveur,
        posteCible: cibleTour };
      s.phase = 'choix-force';
    } else {
      var e = ordreFile.filter(function (x) {
        return utile(x) && compatibleCible(x); })[0];
      if (!e) throw new Error('Pas assez de joueurs compatibles au poste ' +
        (cibleTour || '?') + ' : élargis le championnat ou l’époque');
      s.cibleIndex = s.file.indexOf(e);
      var receveurs = comps.map(function (comp, j) { return j; }).filter(function (j) {
        return s.compositions[j].length < s.config.taille &&
          besoinPoste(comps[j], s.config, e); });
      if (receveurs.length === 1) designe = receveurs[0];
      s.enchere = { id: e.id, prix: null, meneur: null,
        repondant: designe, proposeur: designe, depart: 0, posteCible: cibleTour };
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
    if (s.config.univers === 'football') {
      var entiteEnchere = parId(s, s.enchere.id);
      if (prix >= 0 && !besoinLigne(composition(s, j), s.config, entiteEnchere))
        return 'Poste déjà rempli chez toi : il te faut encore ' +
          texteBesoins(composition(s, j), s.config);
      if (prix < 0 && s.config.joueurs.length === 2 &&
          !besoinLigne(composition(s, 1 - j), s.config, entiteEnchere))
        return 'L’autre équipe n’a plus besoin de ce poste : prix négatif impossible';
    }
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
    if (!besoinLigne(composition(s, preneur), s.config, parId(s, c.id)))
      throw new Error('Poste déjà rempli : il faut encore ' +
        texteBesoins(composition(s, preneur), s.config));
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
  function utiliserJokerForce(s, j) {
    if (s.phase !== 'choix-force' || !s.paire) throw new Error('Aucun choix forcé en cours');
    if (s.paire.designe !== j) throw new Error('Ce n’est pas à toi de choisir');
    if (!s.jokersEnchere[j]) throw new Error('Joker déjà utilisé');
    s.jokersEnchere[j]--;
    s.pris[s.paire.premier] = -1; s.pris[s.paire.mystere] = -1;
    s.vente = { id: s.paire.premier, gagnant: null, prix: null,
      jokerPar: j, paire: true, mystere: s.paire.mystere };
    s.paire = null; s.phase = 'vente'; return s;
  }
  /* Joker des anciens modes : à l'aveugle, nouveau tirage de profils
     du poste nécessaire ; en draft/budget/thème, tu passes ce choix
     et tu repiocheras à la fin (l'ordre gagne un tour pour toi). */
  function utiliserJokerCompose(s, j) {
    if (s.phase === 'enchere') return utiliserJokerEnchere(s, j);
    if (s.phase === 'choix-force') return utiliserJokerForce(s, j);
    if (s.phase !== 'jeu') throw new Error('Joker impossible dans cette phase');
    if (joueurActuel(s) !== j) throw new Error('Ce n’est pas ton tour');
    if (!s.jokersEnchere[j]) throw new Error('Joker déjà utilisé');
    s.jokersEnchere[j]--;
    if (s.config.mode === 'aveugle') {
      var anciens = s.candidats.slice();
      preparerTour(s);
      if (s.candidats.join() === anciens.join()) {
        var valides = s.pool.filter(function (e) {
          return anciens.indexOf(e.id) < 0 && !raisonRefus(s, j, e); });
        if (valides.length) s.candidats = melanger(valides, s.rng).slice(0, 3)
          .map(function (e) { return e.id; });
      }
      return s;
    }
    s.ordre.push(j); s.tour++; avancerTour(s); return s;
  }
  function passerEnchere(s, j) {
    throw new Error('On ne passe pas un joueur : surenchéris, accepte l’offre ou joue ton joker');
  }
  function continuerVente(s) {
    if (s.phase !== 'vente') throw new Error('Aucune vente en cours');
    var auto = s.vente && s.vente.automatique, paire = s.vente && s.vente.paire;
    s.vente = null;
    if (auto || compositionsPleines(s)) { terminer(s); return s; }
    if (paire) { s.cibleIndex += 2; s.designation++; return preparerCible(s); }
    return cibleSuivante(s);
  }
  function choisirForce(s, j, choix) {
    if (s.phase !== 'choix-force' || !s.paire) throw new Error('Aucun choix forcé en cours');
    if (s.paire.designe !== j) throw new Error('Ce n’est pas à toi de choisir');
    if (choix !== 'premier' && choix !== 'mystere') throw new Error('Choisis le premier ou le mystère');
    var id = choix === 'premier' ? s.paire.premier : s.paire.mystere;
    var autre = choix === 'premier' ? s.paire.mystere : s.paire.premier;
    if (!besoinLigne(composition(s, j), s.config, parId(s, id)))
      throw new Error('Poste déjà rempli : il te faut encore ' +
        texteBesoins(composition(s, j), s.config));
    attribuer(s, j, id, 0);
    if (s.config.joueurs.length === 2 &&
        besoinLigne(composition(s, 1 - j), s.config, parId(s, autre)))
      attribuer(s, 1 - j, autre, 0);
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
    if (cfg.univers === 'football' && comp.length) {
      var besoinsVal = besoinsPostes(comp, cfg);
      var manquants = Object.keys(besoinsVal).filter(function (l) { return besoinsVal[l] > 0; });
      if (manquants.length) faute('Formation incomplète par postes : il manque ' +
        texteBesoins(comp, cfg), Math.min(24, manquants.reduce(function (t, l) {
          return t + besoinsVal[l] * 6; }, 0)), comp.length === cfg.taille);
    }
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
    var liensValeurs = comp.filter(function (e) { return e.valeurs; });
    var bonusLien = liensValeurs.length >= Math.ceil(comp.length / 2)
      ? clamp((liensValeurs.reduce(function (t, e) { return t + e.valeurs.valeurLien; }, 0) / liensValeurs.length - 65) * .15, -5, 5) : 0;
    var coherence = clamp(42 + bonusLien + (paires ? liensPaires / paires * 42 : 0)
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
        'On propose seulement les postes encore nécessaires, prix libre dès 0 M€.',
        'Positif = tu paies pour le prendre. Négatif = tu paies l’autre pour le prendre (-10 → -20).',
        'On ne passe pas : surenchéris, accepte ou joker (1 chacun).'],
        exemple: 'Ex. −10 M€ : « Prends-le, je te donne 10. »' },
      { icone: '⚔️', nom: 'Choix forcé', lignes: [
        'Premier et mystère selon les postes encore nécessaires.',
        'Tu choisis l’un, l’autre va à l’adversaire s’il en a besoin.',
        '🃏 1 joker chacun pour écarter la paire.'],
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
        'Formation : Trio 1/1/1, Five 2/2/1, XI 1 GB + 4/3/3.',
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

  var api = { MODES: MODES, CRITERES: CRITERES, THEMES: THEMES, VALEURS_JOUEURS: VALEURS_JOUEURS,
    construirePool: construirePool,
    construirePoolUnivers: construirePoolUnivers, THEMES_PAR_UNIVERS: THEMES_PAR_UNIVERS, liguesDisponibles: liguesDisponibles,
    creerPartie: creerPartie, choixPossibles: choixPossibles, choisir: choisir,
    voter: voter, surencherir: surencherir, proposerPrix: proposerPrix,
    passerEnchere: passerEnchere, accepterEnchere: accepterEnchere,
    utiliserJokerEnchere: utiliserJokerEnchere, utiliserJokerForce: utiliserJokerForce,
    utiliserJokerCompose: utiliserJokerCompose, quotasPostes: quotasPostes,
    besoinsPostes: besoinsPostes, texteBesoins: texteBesoins, raisonPrix: raisonPrix,
    FORMATIONS: FORMATIONS, COMPAT_POSTES: COMPAT_POSTES, NOMS_POSTES: NOMS_POSTES,
    formationCompose: formationCompose, compatiblePoste: compatiblePoste,
    slotsRestants: slotsRestants, posteCible: posteCible, besoinPoste: besoinPoste,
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
