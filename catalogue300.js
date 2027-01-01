'use strict';
/* eMovie : The Game — Catalogue de jeux.
   v78 fusion : 2 univers catalogue × 20 moteurs (M01–M20) × 5 variantes
   = 200 fiches affichées : F001–F100 (Le stade) et 100 fiches
   « Pop Culture » (films, séries, animés et musique cultes mélangés).
   Chaque fiche culture garde le code canonique Axxx (ou Cxxx quand seul
   le cinéma avait des données) ; le doublon Cxxx/Axxx de même numéro
   (même mécanique) est supprimé de l’affichage et aliasé vers la fiche
   mixte, pour que les anciens liens/salons atterrissent au bon endroit.
   Local : questions anime + cinéma mélangées, populaires d’abord,
   niveau facile par défaut. Online : banque serveur encore séparée
   par code A/C, donc un seul côté par salon pour l’instant — dit
   honnêtement au joueur, aucun faux mélange en ligne.
   Noms des moteurs et des variantes : PDF « Catalogue de 300 jeux »
   (fait foi), sauf F006–F015 dont les noms décrivent les questions
   M02/M03 réellement implémentées et prouvées en ligne.
   M01–M03 (F001–F015) : LOCAL + ONLINE prouvé (salon par code, serveur
   Supabase autorité, supabase/moteurs.sql).
   M04–M20 football : LOCAL générique réutilisant la même partie/UI,
   formats choix / nombre / nom / ordre séquentiel / liste / paires /
   draft / rôles selon le moteur, sur les données vérifiées de
   football.js uniquement (plus portraits/logos existants de visuels.js
   pour M14, droits fan assumés, chargés à la demande). Variantes sans
   données vérifiées (buts en carrière, transferts, sélections, sons
   sans droits…) : masquées avec la raison précise affichée.
   Aucune base anime/cinéma vérifiée : A001–C100 masquées, aucun contenu
   fabriqué. Online : 56 fiches locales M01–M13/M16–M19 prouvées par
   tests-moteurs-online.mjs (245 assertions API réelles, banque 1 902) ;
   M14/M15 exclus online (droits images/sons),
   M20 sans salon moteurs (imposteur séparé), masqué sinon.
   Anime/cinéma (v25) : 12 variantes A + 15 variantes C démasquées en
   LOCAL + ONLINE, au seuil de 20 questions vérifiées (454 questions
   anime Kitsu, FAIR_USE_REVIEW/internal/commercial:false ; 360 questions
   cinéma Wikidata CC0, images Commons libres vérifiées). Packs
   data-anime.js / data-cinema.js chargés à la demande à l'ouverture
   d'une fiche A/C, jamais au démarrage ni dans le précache. Online A/C
   prouvé (v27) : banque serveur 2 716 questions appliquée (814 questions
   texte A/C, whitelist 27 variantes, garde univers côté RPC), tests API
   réels verts (341 assertions) — 27 fiches A/C en salon en ligne.
   Aucun débat
   ni vote d'opinion : toucher,
   nombre, ou nom en autocomplétion avec tolérance aux fautes ; M19 score
   sur des valeurs de jeu étiquetées « force », jamais un vote.
   Chargé à la demande (football.js puis defis-foot.js puis ce fichier). */
(function (global) {
  var TJ = global.EMOVIE_TEXTE_JOUEUR || (typeof require !== 'undefined' ? require('./texte-joueur.js') : null);
  function texteJoueur(x) { return TJ ? TJ.nettoyer(x) : x; }
  var F = global.QIDUEL_FOOT || null;
  var D = global.QIDUEL_DEFIS_FOOT || null;
  if (!F && typeof require !== 'undefined') { try { F = require('./football.js'); } catch (e) { F = null; } }
  if (!D && typeof require !== 'undefined') { try { D = require('./defis-foot.js'); } catch (e) { D = null; } }

  /* ---------- utilitaires ---------- */
  function norm(s) {
    return String(s == null ? '' : s).toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '')
      .replace(/['’`]/g, ' ').replace(/[^a-z0-9 ]/g, ' ').replace(/\s+/g, ' ').trim();
  }
  function distance(a, b) {
    if (Math.abs(a.length - b.length) > 3) return 99;
    var d = [], i, j;
    for (i = 0; i <= a.length; i++) { d.push([i]); for (j = 1; j <= b.length; j++) d[i].push(0); }
    for (j = 0; j <= b.length; j++) d[0][j] = j;
    for (i = 1; i <= a.length; i++) for (j = 1; j <= b.length; j++)
      d[i][j] = Math.min(d[i - 1][j] + 1, d[i][j - 1] + 1, d[i - 1][j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
    return d[a.length][b.length];
  }
  function rngSeed(seed) {
    var h = 2166136261, s = String(seed == null ? Date.now() : seed), i;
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
    for (var i = a.length - 1; i > 0; i--) { var j = Math.floor(rng() * (i + 1)), t = a[i]; a[i] = a[j]; a[j] = t; }
    return a;
  }
  function choix(a, rng) { return a.length ? a[Math.floor(rng() * a.length)] : null; }
  function esc(s) {
    return String(s == null ? '—' : s).replace(/[&<>"]/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c];
    });
  }

  /* ---------- les 20 moteurs ---------- */
  var MOTEURS = [
    ['M01', 'Indices progressifs', 'nom', 'Les indices tombent un par un ; on tape le nom. Moins d’indices, plus de points.'],
    ['M02', 'QCM éclair', 'toucher', 'Quatre choix, un seul bon, quelques secondes.'],
    ['M03', 'Vrai ou faux', 'toucher', 'Swipe à droite si c’est vrai, à gauche si c’est faux ; les séries de bonnes réponses multiplient les points.'],
    ['M04', 'Plus ou moins', 'toucher', 'Deux fiches ; la seconde valeur est-elle plus haute ou plus basse que la première ?'],
    ['M05', 'Le nombre le plus proche', 'nombre', 'Chacun tape un nombre ; le plus proche de la valeur vérifiée gagne le plus de points.'],
    ['M06', 'L’intrus', 'toucher', 'Quatre éléments ; touche celui qui n’a pas le point commun avec les trois autres.'],
    ['M07', 'Frise chronologique', 'ordre', 'Remets les cartes dans le bon ordre, en les touchant une par une.'],
    ['M08', 'Parcours mystère', 'toucher', 'Une suite d’étapes s’affiche ; trouve de qui ou de quoi il s’agit.'],
    ['M09', 'Morpion à critères', 'nom', 'Cite un nom qui croise les deux critères annoncés (ligne × colonne).'],
    ['M10', 'Top caché', 'liste', 'Retrouve les éléments d’un classement sourcé et daté ; trois erreurs maximum.'],
    ['M11', 'La liste en rafale', 'nom', 'Chacun son tour, un nom valide avant la fin du chrono, sans répéter ; une erreur élimine de la partie (hors solo).'],
    ['M12', 'La chaîne', 'nom', 'Chaque nom doit être lié au précédent ; le jeu vérifie le lien dans la bibliothèque.'],
    ['M13', 'De A à Z', 'nom', 'Trouve des noms selon la lettre imposée.'],
    ['M14', 'Image qui se dévoile', 'toucher', 'L’image s’éclaircit par étapes ; répondre tôt rapporte plus. Portraits et logos existants uniquement, droits fan assumés.'],
    ['M15', 'Blind test', 'son', 'Écouter un court extrait et identifier la source. Masqué : aucun extrait audio avec droits d’utilisation.'],
    ['M16', 'Code emojis', 'toucher', 'Décode une suite d’emojis construite sur les attributs vérifiés de la fiche.'],
    ['M17', 'Memory et paires', 'paires', 'Retourne les cartes et associe les bonnes paires.'],
    ['M18', 'Blind ranking', 'ordre', 'Les éléments arrivent un par un ; place-les dans le classement sans voir la suite, selon une valeur vérifiable.'],
    ['M19', 'Draft et enchères', 'draft', 'Compose une équipe avec un budget ; le score vient de valeurs de jeu étiquetées « force », sans vote.'],
    ['M20', 'Rôles secrets', 'roles', 'Trois joueurs minimum. Rôle secret pour chacun sur le même téléphone, puis vote en touchant un nom ; discussions facultatives et hors application.'],
  ].map(function (m) { return { code: m[0], nom: m[1], interaction: m[2], description: m[3] }; });

  var UNIVERS = {
    F: { cle: 'football', nom: 'Football', icone: '⚽' },
    G: { cle: 'culture', nom: 'Pop Culture', icone: '🍿' },
    /* A/C : sources internes des packs et de la banque serveur, plus
       des univers affichés depuis la fusion v78. */
    A: { cle: 'anime', nom: 'Anime & Manga', icone: '★' },
    C: { cle: 'cinema', nom: 'Cinéma & Séries', icone: '🎬' },
  };
  function universFusion(u) {
    return (u === 'anime' || u === 'cinema' || u === 'culture' ||
      u === 'connaissance' || u === 'general') ? 'culture' : u;
  }
  /* 5 variantes (sujets) par univers. Les sujets anime/cinéma sont des
     étiquettes de catalogue uniquement : aucun contenu derrière, fiches
     masquées tant qu'aucune base vérifiée n'existe. */
  var SUJETS = {
    F: ['Joueurs', 'Clubs', 'Entraîneurs', 'Stades', 'Sélections'],
    G: ['Personnages', 'Œuvres', 'Héros et méchants', 'Lieux', 'Pouvoirs et rôles'],
    A: ['Personnages', 'Œuvres', 'Pouvoirs', 'Organisations', 'Arcs'],
    C: ['Films', 'Personnages', 'Acteurs', 'Réalisateurs', 'Séries'],
  };
  /* Noms globaux des 100 fiches Pop Culture (même ordre que
     les codes 001–100) : un seul jeu par mécanique, films, séries et
     animés mélangés. Textes courts, aucun jargon. */
  var VARIANTES_CULTURE = [
    'Personnage ou star mystère', 'Œuvre ou tube mystère', 'Méchant, série ou artiste ?', 'Lieu, réalisateur ou tube ?', 'Pouvoir, rôle ou artiste ?',
    'D’où ça vient ?', 'Clan, rôle ou pays ?', 'Technique, réalisateur ou genre ?', 'Studio, année ou tube ?', 'Créateur, plateforme ou décennie ?',
    'Vrai ou faux : faits cultes', 'Vrai ou faux : qui est où ?', 'Vrai ou faux : ennemis et prix', 'Vrai ou faux : succès et dates', 'Vrai ou faux : origines et saisons',
    'Plus ou moins : épisodes et recettes', 'Plus ou moins : années et budgets', 'Plus ou moins : tomes et durée', 'Plus ou moins : prime et année', 'Plus ou moins : taille et saisons',
    'Combien d’épisodes ou d’entrées ?', 'Âge ou budget ?', 'Quelle année ?', 'Tomes ou durée ?', 'Prime ou épisodes ?',
    'Même œuvre ou même genre ?', 'Clan, acteur ou genre ?', 'Point commun ?', 'Studio ou genre ?', 'Même arc, décennie ou genre ?',
    'Arcs, films ou tubes dans l’ordre', 'Transformations, saga ou tubes', 'Sorties cultes', 'Apparitions, films ou tubes', 'Épisodes ou tubes dans l’ordre',
    'Parcours culte', 'Adversaires, réalisateur ou artiste', 'Équipes, rôles ou artiste', 'Lieux d’intrigue ou artiste', 'Maîtres, partenaires ou artiste',
    'Croise les critères', 'Clan, réalisateur ou genre × pays', 'Studio, saga ou genre × pays', 'Genre × décennie ou pays', 'Studio, trophée ou genre × pays',
    'Personnages, recettes ou artistes', 'Longs formats, prix ou artistes', 'Primes, budgets ou genres', 'Mieux notés ou artistes cultes', 'Studios, box-office ou artistes',
    'Liste en rafale', 'Cite le clan, la saga ou le pays', 'Pouvoirs, genres ou artistes en rafale', 'Studios, réalisateurs ou pays en rafale', 'Méchants, plateformes ou genres en rafale',
    'Lié au départ : même univers', 'Lié au départ : nom commun', 'Dernière lettre ou même genre', 'Pouvoir, réalisateur ou genre', 'Relie les deux ou même genre',
    'Alphabet des personnages, films et artistes', 'Alphabet des œuvres et artistes', 'Lettre imposée : personnage, film ou artiste', 'Initiales ou lettre culte', 'Lettre culte',
    'Visage pixelisé', 'Yeux ou affiche zoomée', 'Silhouette culte', 'Objet culte', 'Décor ou scène floutée',
    'Générique mystère', 'Musique mystère', 'Réplique en VF', 'Réplique en VO', 'Son culte',
    'Personnage, film ou artiste en emojis', 'Œuvre ou artiste en emojis', 'Combat, scène ou artiste en emojis', 'Technique, titre ou artiste en emojis', 'Arc, acteur ou artiste en emojis',
    'Paires cultes', 'Héros, réalisateur ou tube à associer', 'Pouvoir, année ou tube à associer', 'Technique, réplique ou tube à associer', 'Studio, ennemi ou tube à associer',
    'Classement aveugle : épisodes et recettes', 'Classement aveugle : prime et budget', 'Classement aveugle : tomes et durée', 'Classement aveugle : années', 'Classement aveugle : taille et saisons',
    'Cinq stars à budget', 'Enchères pop', 'Cinq liés par un univers', 'Cinq de survie', 'Casting culte à budget',
    'Imposteur culte', 'Imposteur d’œuvre ou d’artiste', 'Undercover pop', 'Le fantôme pop', 'Mot secret guidé'
  ];
  /* Œuvres, héros et stars les plus populaires : en local, les
     questions qui les citent passent d’abord (facile = presque que
     celles-là quand le jeu en a assez). Sélection de noms réels déjà
     présents dans les packs, aucune donnée inventée. */
  var POPULAIRES = ('naruto one piece dragon ball attack on titan shingeki death note demon slayer kimetsu ' +
    'jujutsu kaisen my hero academia boku no hero bleach hunter x hunter fullmetal one punch man fairy tail ' +
    'black clover tokyo ghoul sword art online haikyuu chainsaw man spy x family pokemon yu gi oh saint seiya ' +
    'jojo evangelion cowboy bebop mob psycho vinland re zero sailor moon inuyasha gintama slam dunk captain tsubasa ' +
    'boruto blue lock solo leveling frieren oshi no ko promised neverland dr stone fire force mashle dandadan ' +
    'ghibli mappa ufotable toei madhouse bones wit studio pierrot sunrise cloverworks shaft trigger ' +
    'goku vegeta luffy zoro sanji ichigo saitama eren livai levi mikasa armin gojo itadori tanjiro nezuko ' +
    'midoriya deku bakugo all might light yagami killua gon edward elric natsu erza asta sasuke kakashi sakura ' +
    'ace shanks hisoka kurapika senku denji makima anya yor loid hinata kageyama kirito asuna kaneki shinji ' +
    'spike spiegel reigen thorfinn emilia rem subaru jotaro dio giorno josuke saber pikachu sacha yugi seiya ' +
    'usagi kagome gintoki lelouch suzaku kamina simon alucard aizen rukia orihime ishida chad renji byakuya ' +
    'avengers spider man batman star wars harry potter james bond john wick titanic avatar jurassic matrix ' +
    'seigneur des anneaux hobbit pirates des caraibes indiana jones rocky terminator alien shrek toy story ' +
    'roi lion reine des neiges frozen minions mario barbie oppenheimer joker deadpool iron man captain america ' +
    'thor black panther gardiens de la galaxie doctor strange wonder woman superman aquaman hunger games ' +
    'twilight forrest gump pulp fiction inception interstellar gladiator braveheart scarface parrain godfather ' +
    'fight club shutter island django inglourious kill bill mad max mission impossible transformers men in black ' +
    'ghostbusters retour vers le futur dents de la mer scream halloween conjuring stranger things breaking bad ' +
    'game of thrones walking dead casa de papel money heist squid game mercredi wednesday lupin peaky blinders ' +
    'narcos witcher house of the dragon last of us chernobyl sherlock doctor who simpson south park rick et morty ' +
    'arcane the boys loki wandavision mandalorian true detective fargo dexter prison break big bang how i met ' +
    'modern family brooklyn nine crown vikings black mirror westworld severance ted lasso succession euphoria ' +
    'the bear fallout shogun dune wonka kung fu panda vice versa inside out coco vaiana moana encanto zootopie ' +
    'indestructibles incredibles monstres ratatouille wall e nemo finding nemo up la haut ' +
    'dicaprio brad pitt tom cruise will smith dwayne johnson scarlett johansson robert downey chris hemsworth ' +
    'chris evans tom holland zendaya emma watson daniel radcliffe morgan freeman samuel jackson denzel washington ' +
    'keanu reeves johnny depp angelina jolie jennifer lawrence margot robbie ryan reynolds hugh jackman ' +
    'christian bale heath ledger joaquin phoenix cillian murphy timothee chalamet florence pugh ana de armas ' +
    'jenna ortega millie bobby brown henry cavill jason momoa gal gadot brie larson chadwick boseman ' +
    'michael jordan omar sy jean dujardin marion cotillard lea seydoux vincent cassel louis de funes bourvil ' +
    'jean gabin alain delon brigitte bardot catherine deneuve audrey tautou sophie marceau monica bellucci ' +
    'penelope cruz javier bardem antonio banderas salma hayek jackie chan bruce lee jet li michelle yeoh ' +
    'shah rukh khan aamir khan salman khan priyanka chopra deepika padukone alia bhatt hrithik roshan ' +
    'spielberg nolan tarantino scorsese cameron ridley scott tim burton wes anderson villeneuve bong joon ' +
    'miyazaki makoto shinkai luc besson jeunet audiard fincher peter jackson george lucas zack snyder james gunn ' +
    'taika waititi greta gerwig jordan peele ' +
    'michael jackson thriller madonna beyonce rihanna shakira adele ed sheeran taylor swift bruno mars ' +
    'justin bieber ariana grande billie eilish dua lipa the weeknd drake eminem jay-z soprano wyclef jean ' +
    'bob marley sean paul shaggy alpha blondy queen beatles johnny hallyday david bowie prince elvis presley ' +
    'abba daft punk stromae david guetta calvin harris aya nakamura dadju whitney houston celine dion ' +
    'mariah carey elton john stevie wonder james brown aretha franklin marvin gaye frank sinatra ' +
    'louis armstrong nina simone miles davis bts blackpink psy twice bad bunny daddy yankee luis fonsi ' +
    'j balvin wizkid burna boy davido tems jason derulo indochine mylene farmer goldman desenchantee ' +
    'despacito gangnam style dynamite umbrella halo waka shape of you shake it off levitating blinding lights').split(' ');
  var POPULAIRES_SET = {};
  POPULAIRES.forEach(function (m) { POPULAIRES_SET[m] = 1; });
  function scorePopulaire(q) {
    var texte = norm([q.question, q.explication,
      typeof q.reponse === 'string' ? q.reponse : '',
      (q.indices || []).join(' '), (q.choix || []).join(' '),
      (Array.isArray(q.valides) ? q.valides.join(' ') : ''),
      (Array.isArray(q.elements) ? q.elements.map(function (e) {
        return typeof e === 'string' ? e : (e.label || e.nom || ''); }).join(' ') : ''),
      (Array.isArray(q.propositions) ? q.propositions.map(function (e) {
        return e.nom || ''; }).join(' ') : '')
    ].join(' '));
    var mots = texte.split(' '), score = 0;
    mots.forEach(function (m) { if (POPULAIRES_SET[m]) score++; });
    /* Phrases cultes de plusieurs mots : bonus. */
    ['one piece', 'dragon ball', 'attack on titan', 'death note', 'demon slayer',
     'jujutsu kaisen', 'my hero academia', 'hunter x hunter', 'one punch man',
     'fairy tail', 'black clover', 'tokyo ghoul', 'sword art online',
     'chainsaw man', 'spy x family', 'saint seiya', 'cowboy bebop',
     'mob psycho', 'sailor moon', 'slam dunk', 'captain tsubasa', 'blue lock',
     'solo leveling', 'oshi no ko', 'dr stone', 'fire force',
     'spider man', 'star wars', 'harry potter', 'james bond', 'john wick',
     'seigneur des anneaux', 'pirates des caraibes', 'indiana jones',
     'toy story', 'roi lion', 'reine des neiges', 'kung fu panda',
     'captain america', 'black panther', 'doctor strange', 'wonder woman',
     'hunger games', 'forrest gump', 'pulp fiction', 'fight club',
     'shutter island', 'kill bill', 'mad max', 'mission impossible',
     'men in black', 'stranger things', 'breaking bad', 'game of thrones',
     'walking dead', 'casa de papel', 'squid game', 'peaky blinders',
     'last of us', 'doctor who', 'rick et morty', 'black mirror',
     'ted lasso', 'vice versa', 'inside out', 'wall e', 'finding nemo'
    ].forEach(function (ph) { if (texte.indexOf(ph) >= 0) score += 3; });
    return score;
  }
  /* Registre léger anime/cinéma : comptes vérifiés le 2026-12-23, sans
     charger les packs. Démasquage local seulement si >= 20 questions.
     Le pack (questions + images + crédits) arrive à la demande. */
  var SEUIL_QUESTIONS = 20;
  var DATA_AC = { A001: 40, A002: 40, A006: 40, A009: 40, A010: 40, A012: 40, A015: 40, A016: 40, A017: 40, A018: 40, A020: 40, A021: 40, A022: 40, A023: 40, A024: 40, A026: 40, A029: 26, A033: 40, A041: 40, A043: 40, A046: 40, A047: 32, A049: 32, A050: 32, A051: 40, A054: 40, A061: 36, A062: 33, A063: 40, A064: 40, A065: 24, A066: 24, A067: 24, A068: 24, A076: 24, A077: 24, A081: 40, A085: 40, A086: 40, A088: 40, A089: 40, A090: 40, A096: 40, A097: 40, A098: 31, A003: 24, A004: 24, A005: 24, A007: 24, A008: 24, A011: 24, A013: 24, A027: 24, A028: 24, A032: 24, A034: 24, A036: 24, A037: 24, A038: 24, A040: 24, A042: 24, A052: 24, A053: 24, A055: 24, A059: 24, A069: 24, A070: 24, A078: 24, A079: 24, A082: 20, A083: 20, A084: 20, A099: 24, A100: 24, A014: 24, A019: 24, A025: 20, A030: 24, A031: 24, A048: 24, A056: 24, A057: 24, A058: 24, A060: 24, A080: 24, A087: 24, A091: 20, A092: 20, A093: 20, A094: 20, A095: 20, C001: 24, C002: 24, C003: 24, C004: 24, C005: 24, C006: 24, C007: 24, C008: 24, C009: 24, C010: 24, C011: 24, C012: 24, C013: 24, C014: 24, C015: 24, C016: 24, C017: 24, C018: 24, C019: 24, C020: 24, C021: 24, C022: 24, C023: 24, C024: 24, C025: 24, C026: 24, C027: 24, C028: 24, C029: 24, C030: 24, C031: 24, C032: 24, C033: 24, C034: 24, C036: 24, C037: 24, C038: 24, C040: 24, C041: 24, C042: 24, C044: 24, C046: 24, C047: 24, C048: 24, C050: 22, C051: 24, C052: 24, C053: 24, C054: 24, C055: 24, C061: 24, C062: 24, C063: 24, C064: 24, C065: 24, C066: 24, C068: 24, C076: 24, C077: 20, C079: 24, C080: 24, C081: 24, C082: 24, C083: 24, C086: 24, C087: 24, C088: 24, C089: 24, C090: 24, C096: 24, C097: 24, C098: 24, C099: 24, C100: 24, C035: 24, C039: 24, C043: 24, C045: 24, C049: 24, C056: 24, C057: 24, C058: 24, C059: 24, C060: 24, C067: 24, C069: 24, C070: 24, C078: 24, C084: 24, C085: 24, C091: 24, C092: 24, C093: 24, C094: 24, C095: 24, P001: 24, P002: 24, P003: 24, P004: 24, P005: 24, P006: 24, P007: 24, P008: 24, P009: 24, P010: 24, P011: 24, P012: 24, P013: 24, P014: 24, P015: 24, P016: 24, P017: 24, P018: 24, P019: 24, P020: 24, P021: 24, P022: 24, P023: 24, P024: 24, P025: 24, P026: 24, P027: 24, P028: 24, P029: 24, P030: 24, P031: 24, P032: 24, P033: 24, P034: 24, P035: 24, P036: 24, P037: 24, P038: 24, P039: 24, P040: 24, P041: 24, P042: 24, P043: 24, P044: 24, P045: 24, P046: 24, P047: 24, P048: 24, P049: 24, P050: 24, P051: 24, P052: 24, P053: 24, P054: 24, P055: 24, P056: 24, P057: 24, P058: 24, P059: 24, P060: 24, P061: 24, P062: 24, P063: 24, P064: 24, P065: 24, P076: 24, P077: 24, P078: 24, P079: 24, P080: 24, P081: 24, P082: 24, P083: 24, P084: 24, P085: 24, P086: 24, P087: 24, P088: 24, P089: 24, P090: 24, P091: 24, P092: 24, P093: 24, P094: 24, P095: 24, P096: 24, P097: 24, P098: 24, P099: 24, P100: 24 };
  /* Pack football extra (lot 2026-12-23, data-foot-extra.js à la demande) :
     buts/sélections/transferts/titres datés Wikidata CC0 + stades Commons. */
  var DATA_F_EXTRA = { F016: 24, F017: 24, F018: 24, F021: 24, F022: 24, F023: 24, F025: 24, F030: 24, F032: 24, F033: 24, F035: 24, F037: 24, F040: 24, F043: 24, F045: 24, F046: 24, F047: 24, F048: 24, F050: 24, F070: 24, F079: 24, F080: 24, F084: 24, F086: 24, F087: 24, F090: 24, F038: 21, F039: 24, F067: 24, F068: 24, F074: 24, F078: 23, F095: 24 };
  /* Online prouvé : banque 6 371 appliquée. Lots v31/v34/v36 prouvés
     par API réelle (total 226 en v37), puis lot v38 prouvé par API
     réelle (représentatives A003/A007/A011/A027/A032/A037/A042/A052/
     A059/A078/A082, rotation des hôtes, 122 assertions vertes) : les
     25 fiches alors en branchement passent online en v39, total 251. */
  var ONLINE_PROUVE = {};
  ('F001 F002 F003 F004 F005 F006 F007 F008 F009 F010 F011 F012 F013 F014 F015 ' +
   'F019 F020 F024 F026 F027 F028 F029 F031 F034 F036 F041 F042 F044 F049 F051 ' +
   'F052 F053 F054 F055 F056 F057 F058 F059 F060 F061 F062 F063 F064 F065 F076 ' +
   'F077 F081 F082 F083 F085 F088 F089 F091 F092 F093 F094 ' +
   'A001 A002 A006 A009 A010 A012 A015 A016 A017 A021 A023 A046 ' +
   'C001 C002 C003 C004 C005 C006 C007 C008 C009 C010 C011 C012 C013 C014 C015 ' +
   'F016 F017 F018 F021 F022 F023 F025 F030 F032 F033 F035 F037 F038 F040 F043 ' +
   'F045 F046 F047 F048 F050 F079 F080 F084 F086 F087 F090 ' +
   'A018 A020 A022 A024 A026 A029 A033 A041 A043 A047 A049 A050 A051 A054 A061 ' +
   'A062 A063 A064 A081 A085 A086 A088 A089 A090 ' +
   'C016 C017 C018 C019 C020 C021 C022 C023 C024 C025 C026 C027 C028 C029 C030 ' +
   'C046 C047 C048 C050 C051 C052 C053 C054 C055 C061 C063 C064 C081 C082 C083 ' +
   'C086 C087 C088 C089 C090 ' +
   'A065 A076 A077 C031 C032 C033 C034 C036 C037 C038 C040 C041 C042 C044 ' +
   'C062 C065 C076 C077 C079 C080 ' +
   'F039 F078 F095 A014 A019 A025 A030 A031 A048 A056 A057 A058 A060 A080 A087 ' +
   'A091 A092 A093 A094 A095 C035 C039 C043 C045 C049 C056 C057 C058 C059 C060 ' +
   'C078 C084 C085 C091 C092 C093 C094 C095 ' +
   'A003 A004 A005 A007 A008 A011 A013 A027 A028 A032 A034 A036 A037 A038 A040 A042 A052 A053 A055 A059 A078 A079 A082 A083 A084')
    .split(' ').forEach(function (c) { ONLINE_PROUVE[c] = 1; });
  /* Modes absorbés par un jeu plus complet : masqués du catalogue
     et de la recherche joueur, moteur et banque serveur conservés
     (anciens salons/liens ne cassent pas). F060 club × nationalité
     est absorbé par Five Roulette (v1.0.55). */
  var ABSORBES = { F060: 'Five Roulette' };
  var RAISONS_AC = {
    A003: 'Masquée : aucune source structurée n’expose un rôle de méchant (main/supporting seulement).',
    A004: 'Masquée : aucune entité lieu structurée dans les sources anime vérifiées.',
    A005: 'Masquée : aucune entité pouvoir structurée dans les sources anime vérifiées.',
    A007: 'Masquée : aucune entité clan/équipage structurée dans les sources anime vérifiées.',
    A008: 'Masquée : aucune entité technique structurée dans les sources anime vérifiées.',
    A011: 'Masquée : dépend des pouvoirs, aucune donnée structurée vérifiée.',
    A013: 'Masquée : aucune donnée combats structurée vérifiée.',
    A014: 'Masquée : aucune donnée arcs structurée vérifiée.',
    A026: 'Masquée : 18 questions vérifiées seulement, sous le seuil de 20.',
    A029: 'Masquée : 6 questions vérifiées seulement, sous le seuil de 20.',
    A049: 'Masquée : 6 questions vérifiées seulement, sous le seuil de 20.',
    A099: 'Masquée : aucun équipage fictif structuré vérifié (proxy distribution refusé).',
    A071: 'Masquée : aucun extrait audio avec droits d’utilisation (opening).',
    A072: 'Masquée : aucun extrait audio avec droits d’utilisation (ending).',
    A073: 'Masquée : aucun extrait audio avec droits d’utilisation (réplique VF).',
    A074: 'Masquée : aucun extrait audio avec droits d’utilisation (réplique VO).',
    A075: 'Masquée : aucun extrait audio avec droits d’utilisation (cri d’attaque).',
    A035: 'Masquée : 10 combats structurés au total, aucun ensemble de 4 datés d’une même série (Wikidata).',
    A039: 'Masquée : 1 seul arc structuré dans Wikidata, 0 personnage rattaché.',
    A044: 'Masquée : 10 combinaisons arme × camp vérifiées, sous le seuil de 20 (Wikidata).',
    A045: 'Masquée : 1 seul arc structuré dans Wikidata, 0 personnage rattaché.',
    C071: 'Masquée : aucun générique avec droits d’utilisation vérifiés.',
    C072: 'Masquée : aucune musique de film avec droits d’utilisation vérifiés.',
    C073: 'Masquée : aucun extrait audio avec droits d’utilisation (réplique VF).',
    C074: 'Masquée : aucun extrait audio avec droits d’utilisation (réplique VO).',
    C075: 'Masquée : aucun bruitage célèbre avec droits vérifiés au seuil.'
  };
  var CODES_V38_WIKIDATA = {};
  ('A003 A004 A005 A007 A008 A011 A013 A027 A028 A032 A034 A036 A037 A038 A040 ' +
   'A042 A052 A053 A055 A059 A078 A079 A082 A083 A084 A099 A100')
    .split(' ').forEach(function (c) { CODES_V38_WIKIDATA[c] = 1; });
  function provenanceAC(code) {
    if (CODES_V38_WIKIDATA[code])
      return 'Source : Wikidata (CC0), vérifié le 2026-12-23 · pouvoirs, clans, ' +
        'organisations, ennemis et techniques structurés, formulations explicites.';
    if (code === 'A069' || code === 'A070')
      return 'Images libres vérifiées une par une (Met Open Access / Cleveland ' +
        'Museum CC0), vérifié le 2026-12-23 · photo réelle ou estampe japonaise, ' +
        'pas une capture d’anime, dit dans la question.';
    if (code[0] === 'P')
      return 'Musique : artistes et tubes cultes, faits vérifiés le 2026-12-27 · aucun extrait audio ni image.';
    return code[0] === 'A'
      ? 'Source : Kitsu API, vérifié le 2026-12-23 · licence FAIR_USE_REVIEW, ' +
        'usage interne non commercial (commercial: false), revue droits requise ' +
        'avant monétisation, retrait sur demande.'
      : 'Source : Wikidata (CC0), vérifié le 2026-12-23 · images Wikimedia ' +
        'Commons libres vérifiées une par une, attribution dans la fiche. ' +
        'TMDB non utilisé (aucune clé).';
  }
  /* Variantes football de l'étape 1 : noms précis et source de données. */
  var VARIANTES_FOOT = {
    F001: ['Joueur mystère', 'Indices progressifs sur un joueur actuel de la bibliothèque : nationalité, poste, championnat, âge et numéro, puis club.'],
    F002: ['Club mystère', 'Indices progressifs sur un club : pays, compétition, ville, effectif dans la bibliothèque, puis palmarès ou initiales.'],
    F003: ['Entraîneur mystère', 'Indices progressifs sur un entraîneur : nationalité, formation, statut, résumé, puis initiales.'],
    F004: ['Stade mystère', 'Indices progressifs sur un stade : pays, ville, capacité, inauguration, puis club résident.'],
    F005: ['Sélection mystère', 'Indices progressifs sur une sélection nationale : confédération, joueurs dans la bibliothèque, exemples, puis fédération.'],
    F006: ['Le club du joueur', 'QCM éclair : dans quel club joue ce joueur ?'],
    F007: ['La nationalité du joueur', 'QCM éclair : quelle est la nationalité de ce joueur ?'],
    F008: ['Le poste du joueur', 'QCM éclair : à quel poste joue ce joueur ?'],
    F009: ['La ville du club', 'QCM éclair : dans quelle ville ce club est-il basé ?'],
    F010: ['La compétition du club', 'QCM éclair : dans quelle compétition ce club joue-t-il ?'],
    F011: ['Joueur et club : vrai ou faux ?', 'Swipe : ce joueur joue-t-il vraiment dans ce club ?'],
    F012: ['Nationalité : vrai ou faux ?', 'Swipe : cette nationalité est-elle bien celle du joueur ?'],
    F013: ['Poste : vrai ou faux ?', 'Swipe : ce poste est-il bien celui du joueur ?'],
    F014: ['Ville du club : vrai ou faux ?', 'Swipe : ce club est-il vraiment basé dans cette ville ?'],
    F015: ['Palmarès : vrai ou faux ?', 'Swipe : ce nombre de titres de champion est-il exact (palmarès vérifié fin 2025-26) ?'],
  };
  /* Noms des variantes du PDF, dans l'ordre des codes 001–100.
     F006–F015 gardent leurs noms d'implémentation (voir en-tête). */
  var VARIANTES_PDF = {
    F: ['Joueur mystère', 'Club mystère', 'Entraîneur mystère', 'Stade mystère', 'Sélection mystère',
      'À quel club ?', 'Quelle nationalité ?', 'Quel poste ?', 'Quel vainqueur cette année-là ?', 'Quel numéro porté ?',
      'Records', 'Transferts', 'Finales', 'Palmarès', 'Carrières',
      'Buts : plus ou moins', 'Sélections : plus ou moins', 'Transfert : plus ou moins', 'Trophées : plus ou moins', 'Stades : plus ou moins',
      'Combien de buts ?', 'Quel prix de transfert ?', 'Premier titre européen', 'Capacité du stade', 'Nombre de matchs',
      'Intrus : club commun', 'Intrus : même pays', 'Intrus : même trophée', 'Intrus : même poste', 'Intrus : même entraîneur',
      'Clubs d’un joueur', 'Transferts célèbres', 'Vainqueurs d’une coupe', 'Âges des joueurs', 'Ballons d’or',
      'Suite de clubs', 'Bancs d’un entraîneur', 'Numéros portés', 'Route vers un titre', 'Coéquipiers successifs',
      'Joueur commun à deux clubs', 'Club × pays', 'Joueur du titre', 'Poste × pays', 'Qui entraîne ce club ?',
      'Buteurs d’un club', 'Buteurs d’une sélection', 'Transferts les plus chers', 'Clubs les plus titrés', 'Joueurs les plus capés',
      'Joueurs d’un club', 'Joueurs d’un pays', 'Vainqueurs d’un trophée', 'Clubs d’un championnat', 'Gardiens célèbres',
      'Coéquipiers', 'Clubs avec joueur commun', 'Dernière lettre, joueurs', 'Pays puis club', 'Club × nationalité, en rafale',
      'Alphabet des joueurs', 'Alphabet des clubs', 'Lettre imposée et pays', 'Initiales d’un joueur', 'Petit bac foot',
      'Joueur pixelisé', 'Maillot zoomé', 'Silhouette de célébration', 'Logo de club en puzzle', 'Stade flouté',
      'Hymne de compétition', 'Chant de supporters', 'Commentaire de but', 'Hymne national', 'Nom de joueur scandé',
      'Joueur en emojis', 'Club en emojis', 'Finale en emojis', 'Surnom en emojis', 'Transfert en emojis',
      'Joueur et club', 'Club et stade', 'Joueur et pays', 'Surnom et club', 'Entraîneur et équipe',
      'Classement aveugle : buts', 'Classement aveugle : transferts', 'Classement aveugle : trophées', 'Classement aveugle : âge', 'Classement aveugle : sélections',
      'Cinq à budget', 'Enchères de stars foot', 'Cinq avec liens communs', 'Tirage au sort, 5 contre 5', 'Complète le XI FIFPRO',
      'Imposteur joueur', 'Imposteur club', 'Undercover foot', 'Fantôme foot : sans indice', 'Mot secret à faire deviner en un mot'],
    A: ['Personnage mystère', 'Anime mystère', 'Méchant mystère', 'Lieu mystère', 'Pouvoir mystère',
      'De quel anime ?', 'Quel clan ou équipage ?', 'Quelle technique ?', 'Quel studio ?', 'Quel auteur ?',
      'Pouvoirs', 'Liens entre personnages', 'Combats', 'Arcs', 'Mangas d’origine',
      'Nombre d’épisodes', 'Année de début', 'Tomes publiés', 'Prime ou niveau officiel', 'Taille des personnages',
      'Combien d’épisodes ?', 'Quel âge a le personnage ?', 'Année de diffusion', 'Nombre de tomes', 'Prime du personnage',
      'Même anime', 'Même clan', 'Même type de pouvoir', 'Même studio', 'Même arc',
      'Arcs d’un anime', 'Transformations', 'Sorties d’animes', 'Apparitions de personnages', 'Combats d’une série',
      'Suite de transformations', 'Adversaires affrontés', 'Équipes rejointes', 'Arcs traversés', 'Maîtres et élèves',
      'Anime × rôle', 'Clan × pouvoir', 'Studio × genre', 'Arme × camp', 'Arc × personnage',
      'Mangas les plus vendus', 'Plus longs animes', 'Plus hautes primes', 'Animes les mieux notés', 'Studios les plus productifs',
      'Personnages d’un anime', 'Membres d’un équipage', 'Utilisateurs d’un pouvoir', 'Animes d’un studio', 'Méchants',
      'Même anime ou auteur', 'Personnages liés', 'Dernière lettre, personnages', 'Pouvoir puis personnage', 'Relier deux personnages',
      'Alphabet des personnages', 'Alphabet des animes', 'Lettre imposée et anime', 'Initiales d’un personnage', 'Petit bac animé',
      'Personnage pixelisé', 'Yeux zoomés', 'Silhouette noire', 'Arme ou objet', 'Décor flouté',
      'Opening', 'Ending', 'Réplique en VF', 'Réplique en VO', 'Cri d’attaque',
      'Personnage', 'Anime', 'Combat', 'Technique', 'Arc',
      'Personnage et anime', 'Héros et rival', 'Personnage et pouvoir', 'Technique et utilisateur', 'Anime et studio',
      'Par épisodes', 'Par prime', 'Par tomes', 'Par année de début', 'Par taille',
      'Équipage à budget', 'Enchères de combattants', 'Escouade d’un même univers', 'Tournoi par statistiques', 'Équipe par rôles',
      'Imposteur personnage', 'Imposteur anime', 'Undercover animé', 'Traître de l’équipage', 'Technique secrète en un mot'],
    C: ['Acteur mystère', 'Film mystère', 'Série mystère', 'Réalisateur mystère', 'Rôle culte mystère',
      'Dans quel film ?', 'Qui joue ce rôle ?', 'Qui a réalisé ?', 'Quelle année de sortie ?', 'Quelle plateforme ou chaîne d’origine ?',
      'Tournages', 'Castings', 'Récompenses', 'Box-office', 'Séries et saisons',
      'Recettes', 'Budget', 'Durée', 'Année de sortie', 'Nombre de saisons',
      'Combien d’entrées ?', 'Quel budget ?', 'Année de sortie', 'Durée en minutes', 'Nombre d’épisodes',
      'Même saga', 'Même acteur', 'Même réalisateur', 'Même genre', 'Même décennie',
      'Films d’un acteur', 'Films d’une saga', 'Sorties de films', 'Films d’un réalisateur', 'Événements d’une série',
      'Filmographie', 'Films d’un réalisateur', 'Rôles successifs', 'Lieux d’une intrigue', 'Partenaires à l’écran',
      'Acteur × genre', 'Réalisateur × acteur', 'Saga × rôle', 'Genre × décennie', 'Studio × récompense',
      'Plus grosses recettes', 'Films les plus primés', 'Plus gros budgets', 'Séries les mieux notées', 'Acteurs au plus gros box-office',
      'Films d’un acteur', 'Acteurs d’une saga', 'Films d’un genre', 'Films d’un réalisateur', 'Séries d’une plateforme',
      'Acteurs d’un même film', 'Films avec acteur commun', 'Dernière lettre, films', 'Réalisateur puis film', 'Relier deux acteurs',
      'Alphabet des films', 'Alphabet des séries', 'Lettre imposée et genre', 'Initiales d’un acteur', 'Petit bac ciné',
      'Acteur pixelisé', 'Affiche zoomée', 'Silhouette de héros', 'Objet culte', 'Scène floutée',
      'Générique de série', 'Musique de film', 'Réplique en VF', 'Réplique en VO', 'Bruitage célèbre',
      'Film', 'Série', 'Scène culte', 'Titre traduit mot à mot', 'Acteur',
      'Acteur et rôle', 'Film et réalisateur', 'Film et année', 'Réplique et film', 'Héros et méchant',
      'Par recettes', 'Par budget', 'Par durée', 'Par année de sortie', 'Par nombre de saisons',
      'Équipe de braquage', 'Enchères d’acteurs', 'Casting lié', 'Équipe de survie', 'Affiche au plus gros box-office',
      'Imposteur film', 'Imposteur série', 'Undercover ciné', 'Espion sur le plateau', 'Titre secret en un mot'],
  };
  /* Définitions football M04–M20 : [description, raison de masquage ou null].
     Masquée = donnée vérifiée absente de football.js (ou droits absents),
     jamais un contenu fabriqué pour remplir la fiche. */
  var DEFINITIONS_F = {
    F016: ['Plus ou moins sur les buts en carrière.', 'Masquée : aucun total de buts en carrière vérifié par joueur dans football.js.'],
    F017: ['Plus ou moins sur les sélections.', 'Masquée : aucun nombre de sélections vérifié par joueur dans football.js.'],
    F018: ['Plus ou moins sur les montants de transfert.', 'Masquée : aucun montant de transfert vérifié dans football.js.'],
    F019: ['Le premier club affiche ses titres de champion (palmarès vérifié fin 2025-26) ; le second en compte-t-il plus ou moins ?', null],
    F020: ['Le premier stade affiche sa capacité usuelle ; le second est-il plus grand ou plus petit ?', null],
    F021: ['Estimer un nombre de buts.', 'Masquée : aucun total de buts vérifié par joueur dans football.js.'],
    F022: ['Estimer un prix de transfert.', 'Masquée : aucun prix de transfert vérifié dans football.js.'],
    F023: ['Estimer l’année d’un titre.', 'Masquée : aucune année de titre vérifiée par club ou joueur dans football.js.'],
    F024: ['Tape ton estimation de la capacité usuelle du stade ; le plus proche marque le plus.', null],
    F025: ['Estimer un nombre de matchs.', 'Masquée : aucun nombre de matchs vérifié par joueur dans football.js.'],
    F026: ['Trois joueurs du même club, un intrus d’un autre club : touche l’intrus.', null],
    F027: ['Trois joueurs de la même nationalité, un intrus d’un autre pays : touche l’intrus.', null],
    F028: ['Trois clubs ayant gagné la Ligue des champions (palmarès vérifié), un qui ne l’a jamais gagnée : touche l’intrus.', null],
    F029: ['Trois joueurs au même poste, un intrus à un autre poste : touche l’intrus.', null],
    F030: ['Intrus selon l’entraîneur commun.', 'Masquée : aucun entraîneur actuel structuré par club dans football.js (statut des entraîneurs partiel et historique).'],
    F031: ['Replace les clubs d’une légende dans l’ordre de sa carrière.', null],
    F032: ['Frise des transferts célèbres.', 'Masquée : aucun transfert daté vérifié dans football.js.'],
    F033: ['Frise des vainqueurs d’une coupe.', 'Masquée : aucune liste de vainqueurs par année vérifiée dans football.js.'],
    F034: ['Replace quatre joueurs du plus âgé au plus jeune, âges (dates de naissance exactes absentes, âges tous différents).', null],
    F035: ['Frise des Ballons d’or.', 'Masquée : aucune liste des Ballons d’or par année vérifiée dans football.js.'],
    F036: ['Une suite de clubs s’affiche dans l’ordre : de quelle légende s’agit-il ?', null],
    F037: ['Parcours des bancs d’un entraîneur.', 'Masquée : aucun parcours de clubs vérifié par entraîneur dans football.js.'],
    F038: ['Parcours des numéros portés.', 'Masquée : seul le numéro existe, aucun historique de numéros.'],
    F039: ['Parcours en phase à élimination directe de la Ligue des champions, tour par tour : quel club a suivi cette route vers le titre ?', null],
    F040: ['Coéquipiers successifs.', 'Masquée : aucun historique de coéquipiers vérifié ; seuls les effectifs existent.'],
    F041: ['Cite une légende de la bibliothèque ayant joué dans les deux clubs annoncés.', null],
    F042: ['Cite un joueur du club annoncé et de la nationalité annoncée.', null],
    F043: ['Morpion club × trophée.', 'Masquée : aucun palmarès individuel vérifié par joueur dans football.js.'],
    F044: ['Cite un joueur au poste annoncé et de la nationalité annoncée.', null],
    F045: ['Morpion entraîneur × club.', 'Masquée : aucun lien entraîneur–club actuel structuré et vérifié dans football.js.'],
    F046: ['Top des buteurs d’un club.', 'Masquée : aucun classement de buteurs vérifié dans football.js.'],
    F047: ['Top des buteurs d’une sélection.', 'Masquée : aucun classement de buteurs vérifié dans football.js.'],
    F048: ['Top des transferts les plus chers.', 'Masquée : aucun montant de transfert vérifié dans football.js.'],
    F049: ['Retrouve les 8 clubs les plus titrés en championnat parmi les palmarès vérifiés de la bibliothèque ; trois erreurs maximum.', null],
    F050: ['Top des joueurs les plus capés.', 'Masquée : aucun nombre de sélections vérifié par joueur dans football.js.'],
    F051: ['Cite, chacun son tour et sans répéter, un joueur du club annoncé.', null],
    F052: ['Cite, chacun son tour et sans répéter, un joueur de la nationalité annoncée.', null],
    F053: ['Cite, chacun son tour et sans répéter, un club ayant gagné la Ligue des champions (palmarès vérifié).', null],
    F054: ['Cite, chacun son tour et sans répéter, un club du championnat annoncé.', null],
    F055: ['Cite, chacun son tour et sans répéter, un gardien de but de la bibliothèque.', null],
    F056: ['Chaîne de coéquipiers : chaque joueur cité doit jouer dans le même club que le précédent, sans répétition.', null],
    F057: ['Chaîne de clubs : chaque club cité doit partager une légende de la bibliothèque avec le club précédent, sans répétition.', null],
    F058: ['Chaîne alphabétique : chaque joueur cité commence par la dernière lettre du joueur précédent, sans répétition.', null],
    F059: ['Chaîne pays puis club : un club du pays, puis un joueur de ce club, puis sa nationalité, puis un club de ce pays…', null],
    F060: ['Relie les deux joueurs : cite un joueur du club du premier et de la nationalité du second, sans répétition.', null],
    F061: ['Cite un joueur de la bibliothèque dont le nom commence par la lettre imposée, sans répétition.', null],
    F062: ['Cite un club de la bibliothèque dont le nom commence par la lettre imposée, sans répétition.', null],
    F063: ['Cite un joueur commençant par la lettre imposée et de la nationalité imposée, sans répétition.', null],
    F064: ['Des initiales s’affichent, avec un indice de poste et de club : cite le joueur qui porte ces initiales.', null],
    F065: ['Petit bac foot : un joueur, un club, une nationalité et un stade commençant par la lettre imposée.', null],
    F066: ['Portrait existant pixelisé puis dévoilé par étapes (droits fan assumés) : qui est ce joueur ?', null],
    F067: ['Photo libre d’un maillot, dévoilée par étapes : à quelle équipe appartient-il ?', null],
    F068: ['Photo libre d’une célébration en silhouette, dévoilée par étapes, avec l’indice du match : qui célèbre ?', null],
    F069: ['Logo de club existant masqué puis dévoilé par étapes (droits fan assumés) : quel est ce club ?', null],
    F070: ['Stade flouté en image.', 'Masquée : aucune photo de stade dans la base visuelle, seulement des replis dessinés.'],
    F071: ['Blind test : hymne de compétition.', 'Masquée : aucun extrait audio avec droits d’utilisation (hymne de compétition).'],
    F072: ['Blind test : chant de supporters.', 'Masquée : aucun extrait audio avec droits d’utilisation (chant de supporters).'],
    F073: ['Blind test : commentaire de but.', 'Masquée : aucun extrait audio avec droits d’utilisation (commentaire de but).'],
    F074: ['Écoute l’hymne national : de quel pays vient-il ?', null],
    F075: ['Blind test : nom de joueur scandé.', 'Masquée : aucun extrait audio avec droits d’utilisation (nom scandé).'],
    F076: ['Décode les emojis : drapeau de la nationalité, ligne de poste et numéro désignent un joueur parmi quatre.', null],
    F077: ['Décode les emojis : drapeau du pays, couleur du club et titres de champion désignent un club parmi quatre.', null],
    F078: ['Décode les emojis d’une finale de Coupe du monde : affiche, score et année vérifiés.', null],
    F079: ['Code emojis d’un surnom.', 'Masquée : aucun surnom vérifié par joueur ou club dans football.js.'],
    F080: ['Code emojis d’un transfert.', 'Masquée : aucun transfert vérifié dans football.js.'],
    F081: ['Associe chaque joueur à son club, quatre paires.', null],
    F082: ['Associe chaque club résident à son stade, quatre paires.', null],
    F083: ['Associe chaque joueur à sa nationalité, quatre paires.', null],
    F084: ['Paires surnom et joueur.', 'Masquée : aucun surnom vérifié par joueur dans football.js.'],
    F085: ['Associe chaque entraîneur à l’équipe associée dans sa fiche (club ou sélection du statut), quatre paires.', null],
    F086: ['Blind ranking par buts.', 'Masquée : aucun total de buts vérifié par joueur dans football.js.'],
    F087: ['Blind ranking par valeur de transfert.', 'Masquée : aucune valeur de transfert vérifiée dans football.js.'],
    F088: ['Place cinq clubs un par un, sans voir la suite, du plus titré en championnat au moins titré (palmarès vérifié).', null],
    F089: ['Place cinq joueurs un par un, sans voir la suite, du plus âgé au plus jeune .', null],
    F090: ['Blind ranking par sélections.', 'Masquée : aucun nombre de sélections vérifié par joueur dans football.js.'],
    F091: ['Draft : choisis 5 joueurs (gardien, défenseur, milieu, attaquant + un libre) sous le budget ; score sur la force étiquetée et les liens.', null],
    F092: ['Enchères : mise tes points sur la star proposée ; si ta mise atteint son coût caché, tu marques sa force étiquetée moins ta mise.', null],
    F093: ['Draft à liens communs : 5 joueurs dont au moins trois partagent un club ou une nationalité ; score sur la force étiquetée et les liens.', null],
    F094: ['Draft 5 contre 5 : compose ton cinq, l’équipe tirée au sort est cachée ; la somme des forces étiquetées tranche.', null],
    F095: ['XI FIFPRO World 11 officiel d’une année : quel joueur complète le onze ? Valeur de jeu étiquetée = sélections FIFPRO cumulées.', null],
    F096: ['Un joueur secret pour tous, sauf l’imposteur qui ne le connaît pas ; votez pour le démasquer. 3 joueurs minimum.', null],
    F097: ['Un club secret pour tous, sauf l’imposteur qui ne le connaît pas ; votez pour le démasquer. 3 joueurs minimum.', null],
    F098: ['Undercover : presque tous ont le même joueur secret, un joueur a un joueur proche mais différent ; votez. 3 joueurs minimum.', null],
    F099: ['Carte fantôme : tous connaissent le joueur secret sauf le fantôme, sans aucun indice ; votez. 3 joueurs minimum.', null],
    F100: ['Un guide connaît le joueur secret et donne un seul mot d’indice à voix haute ; les autres votent parmi quatre noms. 3 joueurs minimum.', null],
  };
  var POINTS_TEXTE = {
    M01: '150 points avec 1 indice, −25 par indice supplémentaire (minimum 50). Pas de bonus de rapidité : moins d’indices, plus de points.',
    M02: '100 points par bonne réponse + bonus de rapidité jusqu’à +50 selon le chrono restant.',
    M03: '100 points + rapidité jusqu’à +50, multipliés par la série : ×1, puis +0,25 par bonne réponse d’affilée, jusqu’à ×2. Une erreur remet la série à zéro.',
    M04: '100 points par bonne réponse + bonus de rapidité jusqu’à +50.',
    M05: 'Selon l’écart avec la valeur vérifiée : 150 pts à 1 % près, 100 à 5 %, 75 à 10 %, 50 à 25 %, 25 à 50 %, sinon 0.',
    M06: '100 points par intrus trouvé + bonus de rapidité jusqu’à +50.',
    M07: '100 points pour l’ordre exact + bonus de rapidité jusqu’à +50 ; ordre partiel : points au prorata des positions exactes.',
    M08: '100 points par bonne réponse + bonus de rapidité jusqu’à +50.',
    M09: '100 points par nom qui croise les deux critères + bonus de rapidité jusqu’à +50.',
    M10: '15 points par élément retrouvé, trois erreurs maximum. Le nombre à retrouver est annoncé dans la question.',
    M11: '100 points par nom valide + bonus de rapidité jusqu’à +50 ; une erreur ou une répétition élimine (hors solo).',
    M12: '100 points par lien valide + bonus de rapidité jusqu’à +50 ; une répétition casse la chaîne pour ce tour.',
    M13: '100 points par nom valide + bonus de rapidité jusqu’à +50 ; petit bac : 25 points par catégorie valide.',
    M14: '150 points à l’image la plus masquée, −25 par dévoilement supplémentaire (minimum 50).',
    M15: '100 points par bonne réponse + bonus de rapidité jusqu’à +50 (hymne national).',
    M16: '100 points par bonne réponse + bonus de rapidité jusqu’à +50.',
    M17: '25 points par paire retrouvée, −5 par erreur (minimum 0).',
    M18: '100 points pour le classement exact + bonus de rapidité jusqu’à +50 ; sinon au prorata des paires dans le bon ordre relatif.',
    M19: 'Score sur les valeurs de jeu étiquetées « force » (force du club, estimation du jeu, pas une donnée officielle) et les liens entre joueurs ; aucun vote.',
    M20: 'Imposteur démasqué : +100 pour les autres. Imposteur qui survit au vote : +150 pour lui, +25 pour ceux qui l’avaient visé.',
  };

  /* ---------- pools de données football vérifiées ---------- */
  function clubDe(j) { return F && j.club ? F.parId(j.club) : null; }
  function ligueDeClub(c) { var l = c && F ? F.parId(c.ligue) : null; return l ? l.nom : null; }
  function forceClub(j) { var c = clubDe(j); return c ? c.force : 0; }
  function poolJoueurs(niveau) {
    if (!F) return [];
    /* Base v79 déjà curée : facile = 240 vedettes, autres niveaux =
       vedettes + 10 profils challenge. Numéro non exigé (inconnu = omis). */
    return F.JOUEURS.filter(function (j) {
      return j.nom && j.club && clubDe(j) && j.nationalite && j.poste && j.age != null
        && (niveau !== 'facile' || j.vedette !== false);
    });
  }
  /* Tous les joueurs complets, sans filtre de force : listes de réponses
     valides (rafale, chaîne, morpion, A-Z) pour ne pas refuser un nom
     factuellement valide d'un club de force 4. */
  function poolJoueursTous() {
    if (!F) return [];
    return F.JOUEURS.filter(function (j) {
      return j.nom && j.club && clubDe(j) && j.nationalite && j.poste;
    });
  }
  function poolClubs(niveau) {
    if (!F) return [];
    /* Tous les clubs restent utilisables en challenge, même sans joueur
       gardé ; facile privilégie top 20 UEFA et clubs populaires. */
    return F.CLUBS.filter(function (c) {
      return c.nom && c.ville && c.pays && ligueDeClub(c)
        && (niveau !== 'facile' || c.uefaRang != null || c.force >= 4.5);
    });
  }
  function poolClubsPalmares() {
    if (!F) return [];
    return F.CLUBS.filter(function (c) { return c.nom && c.palmares && c.palmares.championnats != null; });
  }
  function poolEntraineurs() {
    if (!F) return [];
    return F.ENTRAINEURS.filter(function (c) { return c.nom && c.nationalite && c.formation && c.resume; });
  }
  function poolStades() {
    if (!F) return [];
    return F.STADES.filter(function (s) { return s.nom && s.ville && s.pays && s.capacite && s.inauguration && s.clubResident; });
  }
  /* F005 du catalogue = Sélection mystère (pas Légende) : les 24 sélections
     vérifiées ont chacune confédération + fédération unique, et les joueurs
     de la bibliothèque fournissent les indices intermédiaires. */
  function poolSelections() {
    if (!F) return [];
    return F.SELECTIONS.filter(function (x) { return x.nom && x.confederation && x.federation; });
  }
  function joueursSelection(sel) {
    return F.JOUEURS.filter(function (j) { return norm(j.nationalite) === norm(sel.nom); });
  }
  function visuels() { return global.EMOVIE_VISUELS || null; }
  function poolLegendes(minClubs) {
    if (!F) return [];
    return F.LEGENDES.filter(function (l) {
      return l.nom && l.clubsHistoriques && l.clubsHistoriques.length >= (minClubs || 2);
    });
  }
  function poolStadesResident() {
    if (!F) return [];
    return F.STADES.filter(function (x) { return x.nom && x.clubResident; });
  }
  /* Équipe associée à un entraîneur, extraite de son statut vérifié :
     club de la bibliothèque nommé dans le statut, ou sélection nommée.
     Étiquetée comme telle dans les questions, jamais « club actuel »
     quand le statut est une carte historique. */
  function equipeEntraineur(e) {
    if (!F || !e.statut) return null;
    var club = F.CLUBS.filter(function (c) { return e.statut.indexOf(c.nom) >= 0; })[0];
    if (club) return club.nom;
    var m = e.statut.match(/Sélection (?:de |des |d’|d'|du )([^/]+)/);
    return m ? 'Sélection ' + m[1].trim() : null;
  }
  function poolEntraineursEquipe() {
    if (!F) return [];
    return F.ENTRAINEURS.filter(function (e) { return e.nom && equipeEntraineur(e); });
  }
  /* Drapeaux emoji par pays/nationalité (encodage M16 uniquement). */
  var DRAPEAUX = {
    'Espagne': '🇪🇸', 'Angleterre': '🏴󠁧󠁢󠁥󠁮󠁧󠁿', 'France': '🇫🇷', 'Allemagne': '🇩🇪',
    'Italie': '🇮🇹', 'Portugal': '🇵🇹', 'Pays-Bas': '🇳🇱', 'Brésil': '🇧🇷',
    'Belgique': '🇧🇪', 'Turquie': '🇹🇷', 'Argentine': '🇦🇷', 'Danemark': '🇩🇰',
    'Maroc': '🇲🇦', 'Écosse': '🏴󠁧󠁢󠁳󠁣󠁴󠁿', 'États-Unis': '🇺🇸', 'Sénégal': '🇸🇳',
    'Suisse': '🇨🇭', 'Suède': '🇸🇪', 'Côte d’Ivoire': '🇨🇮', 'Serbie': '🇷🇸',
    'Croatie': '🇭🇷', 'Japon': '🇯🇵', 'Pologne': '🇵🇱', 'Nigéria': '🇳🇬',
    'Norvège': '🇳🇴', 'Autriche': '🇦🇹', 'Uruguay': '🇺🇾', 'Colombie': '🇨🇴',
    'Mexique': '🇲🇽', 'Canada': '🇨🇦', 'Corée du Sud': '🇰🇷', 'Ghana': '🇬🇭',
    'Cameroun': '🇨🇲', 'Algérie': '🇩🇿', 'Égypte': '🇪🇬', 'Grèce': '🇬🇷',
    'Ukraine': '🇺🇦', 'Hongrie': '🇭🇺', 'Irlande': '🇮🇪', 'Finlande': '🇫🇮',
    'Islande': '🇮🇸', 'Slovaquie': '🇸🇰', 'Slovénie': '🇸🇮', 'Roumanie': '🇷🇴',
    'Albanie': '🇦🇱', 'Géorgie': '🇬🇪', 'Mali': '🇲🇱', 'Guinée': '🇬🇳',
    'Angola': '🇦🇴', 'Tunisie': '🇹🇳', 'Haïti': '🇭🇹', 'Jamaïque': '🇯🇲',
    'Paraguay': '🇵🇾', 'Chili': '🇨🇱', 'Pérou': '🇵🇪', 'Venezuela': '🇻🇪',
    'Équateur': '🇪🇨', 'Australie': '🇦🇺', 'Nouvelle-Zélande': '🇳🇿',
    'Iran': '🇮🇷', 'Irak': '🇮🇶', 'Arabie saoudite': '🇸🇦', 'Qatar': '🇶🇦'
  };
  /* Suffisance réelle des données par variante jouable.
     Seuil : au moins 12 entités complètes (10 manches sans répétition). */
  function verifierDonnees(code) {
    if (code && (code[0] === 'A' || code[0] === 'C' || code[0] === 'P')) {
      var nq = DATA_AC[code] || 0;
      if (nq >= SEUIL_QUESTIONS)
        return { ok: true, pool: nq, raison: nq + ' questions vérifiées (seuil ' +
          SEUIL_QUESTIONS + '), jouable en local. ' + provenanceAC(code) };
      return { ok: false, pool: nq, raison: RAISONS_AC[code] ||
        'Masquée : pas encore ' + SEUIL_QUESTIONS + ' questions vérifiées pour cette variante.' };
    }
    if (DATA_F_EXTRA[code] >= SEUIL_QUESTIONS)
      return { ok: true, pool: DATA_F_EXTRA[code], raison: DATA_F_EXTRA[code] +
        ' questions vérifiées (seuil ' + SEUIL_QUESTIONS + '), jouable en local. ' +
        'Source : Wikidata (CC0) et listes citées, vérifié le 2026-12-23' +
        (code === 'F070' ? ' · photos de stades Wikimedia Commons libres vérifiées, attribution dans la fiche.'
        : code === 'F074' ? ' · hymnes du domaine public (United States Navy Band), extraits 15 s.'
        : code === 'F067' || code === 'F068' ? ' · photos Wikimedia Commons libres vérifiées, attribution dans la fiche.' : '.') };
    if (!F) return { ok: false, pool: 0, raison: 'Bibliothèque football non chargée.' };
    var def = DEFINITIONS_F[code];
    if (def && def[1]) return { ok: false, pool: 0, raison: def[1] };
    var joueurs = poolJoueurs('expert'), clubs = poolClubs('expert');
    var pools = {
      F001: poolJoueurs('expert'), F002: poolClubs('expert'), F003: poolEntraineurs(),
      F004: poolStades(), F005: poolSelections(),
      F006: poolJoueurs('expert'), F007: poolJoueurs('expert'), F008: poolJoueurs('expert'),
      F009: poolClubs('expert'), F010: poolClubs('expert'),
      F011: poolJoueurs('expert'), F012: poolJoueurs('expert'), F013: poolJoueurs('expert'),
      F014: poolClubs('expert'), F015: poolClubsPalmares(),
      F019: poolClubsPalmares(), F020: poolStades(), F024: poolStades(),
      F026: joueurs, F027: joueurs, F028: poolClubsPalmares(), F029: joueurs,
      F031: poolLegendes(3), F034: joueurs, F036: poolLegendes(2),
      F041: poolLegendes(2), F042: joueurs, F044: joueurs, F049: poolClubsPalmares(),
      F051: joueurs, F052: joueurs, F053: poolClubsPalmares(), F054: clubs, F055: joueurs,
      F056: joueurs, F057: poolLegendes(2), F058: joueurs, F059: joueurs, F060: joueurs,
      F061: joueurs, F062: clubs, F063: joueurs, F064: joueurs, F065: joueurs,
      F076: joueurs.filter(function (j) { return DRAPEAUX[j.nationalite]; }),
      F077: clubs.filter(function (c) { return DRAPEAUX[c.pays]; }),
      F081: joueurs, F082: poolStadesResident(), F083: joueurs, F085: poolEntraineursEquipe(),
      F088: poolClubsPalmares(), F089: joueurs,
      F091: joueurs, F092: joueurs, F093: joueurs, F094: joueurs,
      F096: joueurs, F097: clubs, F098: joueurs, F099: joueurs, F100: joueurs,
    };
    if (code === 'F066' || code === 'F069') {
      var V = visuels();
      var categorie = code === 'F066' ? 'joueur' : 'club';
      var n = V && V.utilisables ? V.utilisables(categorie).length
        : (code === 'F066' ? 145 : 64);
      return { ok: n >= 12, pool: n,
        raison: n + ' ' + (code === 'F066' ? 'portraits de joueurs' : 'logos de clubs') +
          ' existants (base visuelle, droits fan assumés), chargés à la demande à l’ouverture de la partie.' };
    }
    var pool = pools[code];
    if (!pool) return { ok: false, pool: 0, raison: 'Variante sans données vérifiées dans football.js.' };
    if (pool.length < 12)
      return { ok: false, pool: pool.length, raison: 'Données vérifiées insuffisantes : ' + pool.length + ' entités complètes (12 minimum).' };
    return { ok: true, pool: pool.length, raison: pool.length + ' entités.' };
  }

  /* ---------- génération des 300 fiches ---------- */
  function construireFiches() {
    var fiches = [];
    /* Le stade : inchangé. */
    MOTEURS.forEach(function (moteur, mi) {
      for (var v = 0; v < 5; v++) {
        var numero = mi * 5 + v + 1;
        var code = 'F' + String(numero).padStart(3, '0');
        var speciale = VARIANTES_FOOT[code] || null;
        var def = DEFINITIONS_F[code];
        var nom = speciale ? speciale[0] : VARIANTES_PDF.F[numero - 1];
        var sujet = numero <= 15 ? SUJETS.F[v] : nom;
        var description = speciale ? speciale[1]
          : def ? def[0]
          : moteur.description + ' Variante « ' + nom + ' » (Football).';
        var statut = 'masquee', raison = '', statutOnline = 'masquee', raisonOnline = '';
        var verif = verifierDonnees(code);
        if (verif.ok) { statut = 'local'; raison = verif.raison; }
        else raison = verif.raison;
        if (statut === 'local' && ONLINE_PROUVE[code]) {
          statutOnline = 'online';
          raisonOnline = 'En ligne réel : salon par code, chacun son téléphone.';
        } else if (moteur.code === 'M14') {
          statutOnline = 'masquee';
          raisonOnline = 'Local seulement : images non détenues en ligne.';
        } else if (moteur.code === 'M15') {
          statutOnline = 'masquee';
          raisonOnline = code === 'F074'
            ? 'Local seulement : hymnes jouables sur ce téléphone.'
            : 'Local seulement : aucun son avec droits.';
        } else if (moteur.code === 'M20') {
          statutOnline = 'masquee';
          raisonOnline = 'Local seulement : rôles secrets sur un téléphone.';
        } else if (statut === 'local') {
          statutOnline = 'branchement';
          raisonOnline = 'En ligne bientôt. Local jouable maintenant.';
        } else {
          raisonOnline = 'Bientôt.';
        }
        if (ABSORBES[code]) {
          statut = 'masquee'; statutOnline = 'masquee';
          raison = 'Remplacé par ' + ABSORBES[code] + '.';
          raisonOnline = raison;
        }
        fiches.push({
          code: code, nom: nom, univers: 'football', universNom: 'Le stade',
          absorbe: ABSORBES[code] || null,
          icone: '⚽', moteur: moteur.code, moteurNom: moteur.nom,
          interaction: moteur.interaction, variante: v + 1, sujet: sujet,
          description: texteJoueur(description), statut: statut, raison: texteJoueur(raison),
          statutOnline: statutOnline, raisonOnline: texteJoueur(raisonOnline),
          points: texteJoueur(POINTS_TEXTE[moteur.code] || 'Points du moteur, annoncés avant la partie.'),
          codesSources: [code],
        });
      }
    });
    /* Pop Culture : une fiche mixte par numéro, le doublon
       anime/cinéma de même mécanique est supprimé de l’affichage. */
    MOTEURS.forEach(function (moteur, mi) {
      for (var v = 0; v < 5; v++) {
        var numero = mi * 5 + v + 1;
        var suffixe = String(numero).padStart(3, '0');
        var codeA = 'A' + suffixe, codeC = 'C' + suffixe, codeP = 'P' + suffixe;
        var okA = verifierDonnees(codeA).ok, okC = verifierDonnees(codeC).ok,
          /* Musique dédupliquée v84 : mêmes 66 artistes régénérés sur
             les 5 variantes = doublons. Une variante par moteur. */
          okP = v === 0 && verifierDonnees(codeP).ok;
        var code = okA ? codeA : codeC;
        var sources = [];
        if (okA) sources.push(codeA);
        if (okC) sources.push(codeC);
        if (okP) sources.push(codeP);
        if (!sources.length) sources = [codeA, codeC];
        var nom = VARIANTES_CULTURE[numero - 1];
        var statut = (okA || okC || okP) ? 'local' : 'masquee';
        var totalQ = (okA ? (DATA_AC[codeA] || 0) : 0) + (okC ? (DATA_AC[codeC] || 0) : 0) +
          (okP ? (DATA_AC[codeP] || 0) : 0);
        var raison = statut === 'local'
          ? totalQ + ' questions cultes mélangées en local.'
          : 'Bientôt : aucun son avec droits pour ce jeu.';
        var statutOnline = 'masquee', raisonOnline = 'Local seulement pour l’instant.';
        if (statut === 'local' && ONLINE_PROUVE[code]) {
          statutOnline = 'online';
          raisonOnline = 'En ligne réel, un côté à la fois pour l’instant ' +
            '(' + (code[0] === 'A' ? 'animés' : 'films et séries') +
            '). En local, tout est mélangé.';
        } else if (statut === 'local' && moteur.code === 'M14') {
          raisonOnline = 'Local seulement : images non détenues en ligne.';
        } else if (statut === 'local' && moteur.code === 'M20') {
          raisonOnline = 'Local seulement : rôles secrets sur un téléphone.';
        } else if (statut !== 'local') {
          raisonOnline = 'Bientôt.';
        }
        fiches.push({
          code: code, nom: nom, univers: 'culture',
          universNom: 'Pop Culture', icone: '🍿',
          moteur: moteur.code, moteurNom: moteur.code === 'M12' ? 'Liens à trouver' : moteur.nom,
          interaction: moteur.interaction, variante: v + 1, sujet: nom,
          description: texteJoueur(nom + ' — ' + moteur.description +
            (sources.indexOf(codeP) >= 0 ? ' Animés, films, séries et musique cultes mélangés.' : ' Animés, films et séries cultes mélangés.')),
          statut: statut, raison: texteJoueur(raison),
          statutOnline: statutOnline, raisonOnline: texteJoueur(raisonOnline),
          points: texteJoueur(moteur.code === 'M13' ? '100 points par nom valide + bonus de rapidité jusqu’à +50.' : (POINTS_TEXTE[moteur.code] || 'Points du moteur, annoncés avant la partie.')),
          codesSources: sources,
        });
      }
    });
    return fiches;
  }
  var FICHES = construireFiches();
  var PAR_CODE = {};
  FICHES.forEach(function (f) { PAR_CODE[f.code] = f; });
  /* Anciens codes anime/cinéma + futur code G : alias vers la fiche
     mixte du même numéro (anciens liens, salons et recherches). */
  FICHES.forEach(function (f) {
    if (f.univers !== 'culture') return;
    var suffixe = f.code.slice(1);
    ['A', 'C', 'G', 'P'].forEach(function (l) {
      if (!PAR_CODE[l + suffixe]) PAR_CODE[l + suffixe] = f;
    });
  });


  /* v91 Le stade restructuré : 100 fiches/modes regroupés en
     15 expériences. Codes, moteurs, données et salons inchangés :
     chaque mode reste directement jouable, anciens liens valides. */
  function codesFoot(a,b){var r=[];for(var i=a;i<=b;i++)r.push('F'+String(i).padStart(3,'0'));return r;}
  var EXPERIENCES_FOOT=[
   {id:'mystere',nom:'Mystère Foot',icone:'🕵️',accent:'#22c55e',desc:'Indices progressifs, une cible à démasquer.',regle:'Trouve tôt, marque plus : les indices font baisser la récompense.',codes:codesFoot(1,5)},
   {id:'quiz',nom:'Quiz Football',icone:'⚡',accent:'#38bdf8',desc:'QCM éclair et vrai ou faux sous chrono.',regle:'10 questions, rapidité récompensée, séries à protéger.',codes:codesFoot(6,15)},
   {id:'estimation',nom:'Estimation Football',icone:'🎯',accent:'#f59e0b',desc:'Plus ou moins, chiffres et dates à estimer.',regle:'Le plus proche de la vraie valeur marque le plus.',codes:codesFoot(16,25)},
   {id:'intrus',nom:'Intrus Football',icone:'🧩',accent:'#FF2E4D',desc:'Trois se ressemblent, un seul casse la famille.',regle:'Trouve l’intrus avant les autres.',codes:codesFoot(26,30)},
   {id:'carrieres',nom:'Carrières et chronologies',icone:'🛤️',accent:'#fb7185',desc:'Parcours, transferts, âges et routes vers les titres.',regle:'Remets chaque histoire dans le bon ordre.',codes:codesFoot(31,40)},
   {id:'connexions',nom:'Connexions Football',icone:'🕸️',accent:'#2dd4bf',desc:'Coéquipiers, clubs et ponts entre joueurs.',regle:'Chaque lien doit être réel, aucun doublon.',codes:codesFoot(41,45).concat(['F056','F057','F059'])},
   {id:'records',nom:'Records et palmarès',icone:'🏆',accent:'#facc15',desc:'Buteurs, capés, trophées et listes légendaires.',regle:'Retrouve les noms avant tes trois erreurs.',codes:codesFoot(46,52).concat(['F054','F055'])},
   {id:'lettres',nom:'Défis de lettres',icone:'🔤',accent:'#f472b6',desc:'Dernière lettre, alphabet et petit bac foot.',regle:'Un nom valide, jamais deux fois le même.',codes:['F058','F061','F062','F063','F065']},
   {id:'identite',nom:'Identité cachée',icone:'👤',accent:'#818cf8',desc:'Pixel, puzzle, flou et initiales à dévoiler.',regle:'Plus tu attends, moins tu marques.',codes:['F064'].concat(codesFoot(66,70))},
   {id:'hymnes',nom:'Hymnes et sons',icone:'🎵',accent:'#34d399',desc:'Reconnais le pays à son hymne.',regle:'Écoute, réponds, ne laisse pas l’indice aux autres.',codes:codesFoot(71,75)},
   {id:'emojis',nom:'Football en émojis',icone:'😀',accent:'#fbbf24',desc:'Joueurs, clubs, finales et surnoms codés.',regle:'Décode la suite avant la fin du chrono.',codes:codesFoot(76,80)},
   {id:'associations',nom:'Associations Football',icone:'🃏',accent:'#60a5fa',desc:'Retrouve les bonnes paires de cartes.',regle:'Bonne paire : elle reste. Erreur : elle se retourne.',codes:codesFoot(81,85)},
   {id:'aveugle',nom:'Classement aveugle',icone:'🙈',accent:'#e879f9',desc:'Place chaque nom sans voir la suite.',regle:'Choix définitif : anticipe le classement final.',codes:codesFoot(86,90)},
   {id:'equipe',nom:'Construis ton équipe',icone:'👕',accent:'#4ade80',desc:'Budget, enchères, liens et XI de légende.',regle:'Compose le cinq le plus cohérent.',codes:codesFoot(91,95)},
   {id:'deduction',nom:'Déduction Football',icone:'🤫',accent:'#fb923c',desc:'Imposteur, undercover et mot secret.',regle:'Discute, bluffe, vote pour démasquer.',codes:codesFoot(96,100)}
  ];
  EXPERIENCES_FOOT.forEach(function(e){e.univers='football';e.type=e.id;});
  /* v93 Pop Culture restructurée comme Le stade : 100 fiches/modes
     regroupés en 15 expériences. Codes, moteurs, données et salons
     inchangés ; chaque mode reste jouable, anciens liens valides.
     Films, séries, animés et musique restent mélangés en local ;
     en ligne, un côté à la fois (dit honnêtement sur la fiche). */
  function codesPop(a,b){var r=[];for(var i=a;i<=b;i++)r.push('A'+String(i).padStart(3,'0'));return r;}
  var EXPERIENCES_POP=[
   {id:'pop-mystere',type:'mystere',nom:'Mystère Pop',icone:'🕵️',accent:'#f472b6',desc:'Indices progressifs, une cible culte à démasquer.',regle:'Trouve tôt, marque plus : les indices font baisser la récompense.',codes:codesPop(1,5)},
   {id:'pop-quiz',type:'quiz',nom:'Quiz Pop Culture',icone:'⚡',accent:'#38bdf8',desc:'QCM éclair et vrai ou faux cultes sous chrono.',regle:'10 questions, rapidité récompensée, séries à protéger.',codes:codesPop(6,15)},
   {id:'pop-estimation',type:'estimation',nom:'Estimation Pop',icone:'🎯',accent:'#f59e0b',desc:'Épisodes, budgets, années et recettes à estimer.',regle:'Le plus proche de la vraie valeur marque le plus.',codes:codesPop(16,25)},
   {id:'pop-intrus',type:'intrus',nom:'Intrus Pop',icone:'🧩',accent:'#FF2E4D',desc:'Trois se ressemblent, un seul casse la famille.',regle:'Trouve l’intrus avant les autres.',codes:codesPop(26,30)},
   {id:'pop-chronologies',type:'carrieres',nom:'Sagas et chronologies',icone:'🛤️',accent:'#fb7185',desc:'Arcs, sorties, parcours et tubes dans l’ordre.',regle:'Remets chaque histoire dans le bon ordre.',codes:codesPop(31,40)},
   {id:'pop-connexions',type:'connexions',nom:'Connexions Pop',icone:'🕸️',accent:'#2dd4bf',desc:'Critères croisés et chaînes de noms liés.',regle:'Chaque lien doit être réel, aucun doublon.',codes:codesPop(41,45).concat(['A056','A057','A059','A060'])},
   {id:'pop-records',type:'records',nom:'Tops et listes cultes',icone:'🏆',accent:'#facc15',desc:'Classements cachés et listes en rafale.',regle:'Retrouve les noms avant tes trois erreurs.',codes:codesPop(46,55)},
   {id:'pop-lettres',type:'lettres',nom:'Défis de lettres pop',icone:'🔤',accent:'#e879f9',desc:'Alphabet, dernière lettre et lettre culte.',regle:'Un nom valide, jamais deux fois le même.',codes:['A058','A061','A062','A063','A065']},
   {id:'pop-identite',type:'identite',nom:'Identité cachée pop',icone:'👤',accent:'#818cf8',desc:'Pixel, silhouette, objet et décor à dévoiler.',regle:'Plus tu attends, moins tu marques.',codes:['A064'].concat(codesPop(66,70))},
   {id:'pop-sons',type:'hymnes',nom:'Sons cultes',icone:'🎵',accent:'#34d399',desc:'Génériques, répliques et musiques mystères.',regle:'Écoute, réponds, ne laisse pas l’indice aux autres.',codes:codesPop(71,75)},
   {id:'pop-emojis',type:'emojis',nom:'Pop Culture en émojis',icone:'😀',accent:'#fbbf24',desc:'Personnages, œuvres, scènes et artistes codés.',regle:'Décode la suite avant la fin du chrono.',codes:codesPop(76,80)},
   {id:'pop-associations',type:'associations',nom:'Associations Pop',icone:'🃏',accent:'#60a5fa',desc:'Retrouve les bonnes paires cultes.',regle:'Bonne paire : elle reste. Erreur : elle se retourne.',codes:codesPop(81,85)},
   {id:'pop-aveugle',type:'aveugle',nom:'Classement aveugle pop',icone:'🙈',accent:'#c084fc',desc:'Place chaque nom sans voir la suite.',regle:'Choix définitif : anticipe le classement final.',codes:codesPop(86,90)},
   {id:'pop-casting',type:'equipe',nom:'Casting culte',icone:'🌟',accent:'#4ade80',desc:'Budget, enchères et cinq stars liées.',regle:'Compose le cinq le plus cohérent.',codes:codesPop(91,95)},
   {id:'pop-deduction',type:'deduction',nom:'Déduction Pop',icone:'🤫',accent:'#fb923c',desc:'Imposteur, undercover et mot secret.',regle:'Discute, bluffe, vote pour démasquer.',codes:codesPop(96,100)}
  ];
  EXPERIENCES_POP.forEach(function(e){e.univers='culture';});
  var EXPERIENCES=EXPERIENCES_FOOT.concat(EXPERIENCES_POP);
  EXPERIENCES.forEach(function(e){e.modes=e.codes.map(function(c){return PAR_CODE[c];}).filter(Boolean);
    e.modes.forEach(function(f){f.experienceId=e.id;f.experienceNom=e.nom;f.experienceType=e.type;});});

  /* Compteurs accueil, calculés depuis les fiches réelles. */
  function compteursUnivers() {
    var c = { football: { local: 0, online: 0, masquees: 0, total: 0 },
      culture: { local: 0, online: 0, masquees: 0, total: 0 } };
    FICHES.forEach(function (f) {
      c[f.univers].total++;
      if (f.statut === 'local') c[f.univers].local++;
      else c[f.univers].masquees++;
      if (f.statutOnline === 'online') c[f.univers].online++;
    });
    return c;
  }

  function rechercher(q, filtres) {
    filtres = filtres || {};
    if (filtres.univers) filtres = Object.assign({}, filtres,
      { univers: universFusion(filtres.univers) });
    var nq = norm(q).replace(/ /g, '');
    var qmots = norm(q).split(' ').filter(Boolean);
    var base = FICHES.filter(function (f) {
      return !f.absorbe &&
        (!filtres.univers || f.univers === filtres.univers) &&
        (!filtres.moteur || f.moteur === filtres.moteur) &&
        (!filtres.statut || (filtres.statut === 'online' || filtres.statut === 'branchement' ? f.statutOnline === filtres.statut : f.statut === filtres.statut));
    });
    if (!nq) return base;
    if (/^[facgp]\d{3}$/.test(nq)) {
      var exacte = PAR_CODE[nq.toUpperCase()];
      return exacte && base.indexOf(exacte) >= 0 ? [exacte] : [];
    }
    var notes = base.map(function (f) {
      var codeN = norm(f.code);
      var texte = norm(f.code + ' ' + (f.codesSources || []).join(' ') + ' ' + f.nom + ' ' + f.moteur + ' ' + f.moteurNom + ' ' + f.universNom + ' ' + f.sujet + ' ' + (f.experienceNom||'') +
        (f.univers === 'culture' ? ' culture anime cinema film serie musique chanson artiste chanteur connaissance generale' : ''));
      var score = 0;
      if (codeN === nq) score = 1000;
      else if (codeN.indexOf(nq) === 0) score = 800;
      else if (/^[facgp]\d{1,3}$/.test(nq) &&
        (f.codesSources || [f.code]).concat(['G' + f.code.slice(1)])
          .indexOf((nq[0] + nq.slice(1).padStart(3, '0')).toUpperCase()) >= 0) score = 1000;
      else if (texte.replace(/ /g, '').indexOf(nq) >= 0) score = 500;
      else {
        var mots = texte.split(' ');
        var ok = qmots.every(function (mot) {
          return mots.some(function (m) { return m.indexOf(mot) === 0 || distance(mot, m) <= (mot.length > 5 ? 2 : 1); });
        });
        if (ok) score = 200;
      }
      return { f: f, score: score };
    }).filter(function (x) { return x.score > 0; });
    notes.sort(function (a, b) { return b.score - a.score || a.f.code.localeCompare(b.f.code); });
    return notes.map(function (x) { return x.f; });
  }

  function validerCatalogue() {
    var erreurs = [], codes = {};
    if (FICHES.length !== 200) erreurs.push('total ' + FICHES.length + ' ≠ 200');
    FICHES.forEach(function (f) {
      if (codes[f.code]) erreurs.push('code en double ' + f.code);
      codes[f.code] = 1;
      if (!/^[FAC]\d{3}$/.test(f.code)) erreurs.push('code invalide ' + f.code);
      if (f.univers === 'culture' && (!f.codesSources || !f.codesSources.length))
        erreurs.push('fiche culture sans source ' + f.code);
      if (!f.nom || !f.description || !f.raison) erreurs.push('fiche incomplète ' + f.code);
      if (f.statut !== 'local' && f.statut !== 'masquee') erreurs.push('statut inconnu ' + f.code);
      if (f.statut === 'local' && !verifierDonnees(f.code).ok) erreurs.push('jouable sans données ' + f.code);
      if (['online', 'branchement', 'masquee'].indexOf(f.statutOnline) < 0)
        erreurs.push('statutOnline inconnu ' + f.code);
      if (f.statut === 'local' && f.univers === 'culture' &&
          !(f.codesSources || []).some(function (c) {
            return (DATA_AC[c] || 0) >= SEUIL_QUESTIONS; }))
        erreurs.push('local culture sous le seuil de questions ' + f.code);
      if (f.statutOnline === 'online' && (f.statut !== 'local' ||
          ['M14', 'M15', 'M20'].indexOf(f.moteur) >= 0))
        erreurs.push('online annoncé hors fiches locales prouvées ' + f.code);
      if (f.statutOnline === 'branchement' && f.statut !== 'local')
        erreurs.push('branchement sans local jouable ' + f.code);
      if (f.statutOnline === 'branchement' &&
          ['M14', 'M15', 'M20'].indexOf(f.moteur) >= 0)
        erreurs.push('branchement sur moteur exclu ' + f.code);
      if (f.statutOnline === 'branchement' && f.univers === 'culture')
        erreurs.push('branchement culture non honnête ' + f.code);
      if (['M14', 'M15', 'M20'].indexOf(f.moteur) >= 0 && f.statutOnline !== 'masquee')
        erreurs.push('moteur exclu online annoncé ' + f.code);
      if (f.statut === 'local' && f.statutOnline === 'masquee' &&
          ['M14', 'M15', 'M20'].indexOf(f.moteur) < 0)
        erreurs.push('local jouable sans statut online honnête ' + f.code);
      if (!f.raisonOnline) erreurs.push('raisonOnline manquante ' + f.code);
    });
    ['football', 'culture'].forEach(function (u) {
      var n = FICHES.filter(function (f) { return f.univers === u; }).length;
      if (n !== 100) erreurs.push('univers ' + u + ' : ' + n + ' ≠ 100');
    });
    MOTEURS.forEach(function (m) {
      var n = FICHES.filter(function (f) { return f.moteur === m.code; }).length;
      if (n !== 10) erreurs.push('moteur ' + m.code + ' : ' + n + ' ≠ 10');
    });
    return erreurs;
  }

  /* ---------- nom en autocomplétion, tolérance aux fautes ---------- */
  function nomsPool(code) {
    if (code && (code[0] === 'A' || code[0] === 'C' || code[0] === 'G' || code[0] === 'P' || DATA_F_EXTRA[code])) {
      var fichePool = PAR_CODE[code];
      var lettres = fichePool && fichePool.univers === 'culture'
        ? ['A', 'C', 'P'] : [code[0]];
      var noms = {}, trouve = false;
      lettres.forEach(function (lettre) {
        var pack = packAC(lettre);
        if (!pack) return;
        trouve = true;
        Object.keys(pack.questions).forEach(function (c) {
          pack.questions[c].forEach(function (q) {
            (q.valides || []).forEach(function (v) { noms[v] = 1; });
            if (typeof q.reponse === 'string' && ['vrai', 'faux'].indexOf(q.reponse) < 0)
              noms[q.reponse] = 1;
            if (Array.isArray(q.reponse)) q.reponse.forEach(function (v) { noms[v] = 1; });
          });
        });
      });
      return trouve ? Object.keys(noms) : [];
    }
    if (!F) return [];
    var joueurs = poolJoueursTous().map(function (e) { return e.nom; });
    var clubs = poolClubs('expert').map(function (e) { return e.nom; });
    var legendes = poolLegendes(2).map(function (e) { return e.nom; });
    var clubsLegendes = [];
    poolLegendes(2).forEach(function (l) {
      l.clubsHistoriques.forEach(function (c) {
        if (clubsLegendes.indexOf(c) < 0) clubsLegendes.push(c);
      });
    });
    var pools = { F001: joueurs, F002: clubs,
      F003: poolEntraineurs().map(function (e) { return e.nom; }),
      F004: poolStades().map(function (e) { return e.nom; }),
      F005: poolSelections().map(function (e) { return e.nom; }),
      F041: legendes, F049: poolClubsPalmares().map(function (e) { return e.nom; }),
      F053: poolClubsPalmares().map(function (e) { return e.nom; }),
      F054: clubs, F057: clubsLegendes, F059: clubs.concat(joueurs)
        .concat(Object.keys(DRAPEAUX)), F062: clubs, F065: joueurs.concat(clubs) };
    if (pools[code]) return pools[code];
    var fiche = PAR_CODE[code];
    if (fiche && ['M09', 'M11', 'M12', 'M13'].indexOf(fiche.moteur) >= 0) return joueurs;
    return [];
  }
  function suggererNoms(code, saisie, limite) {
    var nq = norm(saisie);
    if (nq.length < 2) return [];
    var res = nomsPool(code).map(function (nom) {
      var n = norm(nom), score = 0;
      if (n.indexOf(nq) === 0) score = 100;
      else if (n.split(' ').some(function (m) { return m.indexOf(nq) === 0; })) score = 80;
      else if (n.indexOf(nq) >= 0) score = 60;
      else if (distance(nq, n) <= 2 || n.split(' ').some(function (m) { return distance(nq, m) <= 1; })) score = 40;
      return { nom: nom, score: score };
    }).filter(function (x) { return x.score > 0; });
    res.sort(function (a, b) { return b.score - a.score || a.nom.localeCompare(b.nom); });
    return res.slice(0, limite || 8).map(function (x) { return x.nom; });
  }
  /* Vrai si la saisie désigne la réponse : exact, alias connu, nom de
     famille unique, ou faute de frappe proche ET sans ambiguïté avec un
     autre nom du pool (deux noms proches distincts ne fusionnent jamais). */
  function correspondNom(saisie, reponse, candidats) {
    var s = norm(saisie), r = norm(reponse);
    if (!s) return false;
    if (s === r) return true;
    var alias = D && D.aliasesPour ? D.aliasesPour(reponse).map(norm) : [r];
    /* Un alias partagé avec un autre nom du pool (ex. « Ronaldo » pour
       Cristiano Ronaldo et Ronaldo Nazário, « Real » pour Real Madrid et
       Real Sociedad) est ambigu : refusé, il faut préciser. */
    var aliasAmbigu = (candidats || []).some(function (c) {
      var n = norm(c);
      return n !== r && (n === s || n.split(' ').indexOf(s) >= 0);
    });
    if (alias.indexOf(s) >= 0) return !aliasAmbigu;
    var seuil = r.length <= 6 ? 1 : 2;
    var dRep = Math.min.apply(null, alias.concat([r]).map(function (a) { return distance(s, a); }));
    if (dRep > seuil) return false;
    var ambigu = (candidats || []).some(function (c) {
      var n = norm(c);
      return n !== r && distance(s, n) <= dRep;
    });
    return !ambigu;
  }

  /* ---------- points ---------- */
  function pointsM01(indicesReveles) {
    return Math.max(50, 150 - 25 * Math.max(0, (indicesReveles || 1) - 1));
  }
  function bonusRapidite(restantMs, totalSec) {
    if (!totalSec || restantMs == null) return 0;
    return Math.max(0, Math.min(50, Math.round(50 * restantMs / (totalSec * 1000))));
  }
  function pointsM02(correct, restantMs, totalSec) {
    return correct ? 100 + bonusRapidite(restantMs, totalSec) : 0;
  }
  function multiplicateurSerie(serieAvant) {
    return 1 + Math.min(Math.max(0, serieAvant || 0), 4) * 0.25;
  }
  function pointsM03(correct, restantMs, totalSec, serieAvant) {
    if (!correct) return 0;
    return Math.round((100 + bonusRapidite(restantMs, totalSec)) * multiplicateurSerie(serieAvant));
  }
  function pointsChoix(correct, restantMs, totalSec) {
    return correct ? 100 + bonusRapidite(restantMs, totalSec) : 0;
  }
  function pointsNombre(valeur, cible) {
    if (valeur == null || !isFinite(valeur) || !cible) return 0;
    /* Années : écart absolu, pas en pourcentage (2019 ±20 ans ≠ exact). */
    if (cible >= 1800 && cible <= 2035 && valeur >= 1700 && valeur <= 2100) {
      var dAn = Math.abs(valeur - cible);
      return dAn === 0 ? 150 : dAn <= 2 ? 100 : dAn <= 5 ? 75 : dAn <= 10 ? 50 : dAn <= 20 ? 25 : 0;
    }
    var ecart = Math.abs(valeur - cible) / cible;
    if (ecart <= 0.01) return 150;
    if (ecart <= 0.05) return 100;
    if (ecart <= 0.10) return 75;
    if (ecart <= 0.25) return 50;
    if (ecart <= 0.50) return 25;
    return 0;
  }
  function pointsImage(etape) {
    return Math.max(50, 150 - 25 * Math.max(0, (etape || 1) - 1));
  }

  /* ---------- génération des manches (données vérifiées uniquement) ---------- */
  function sourceDe(e) {
    return e && e.source ? { nom: e.source.nom, date: e.source.date || e.maj || null } : null;
  }
  function distracteurs(valeur, pool, n, rng) {
    var vus = {}, out = [];
    melanger(pool, rng).forEach(function (x) {
      if (out.length < n && norm(x) !== norm(valeur) && !vus[norm(x)]) { vus[norm(x)] = 1; out.push(x); }
    });
    return out;
  }
  function initiales(nom) {
    return nom.split(/\s+/).map(function (m) { return m[0].toUpperCase() + '.'; }).join(' ');
  }
  /* ---------- packs anime/cinéma, chargés à la demande ---------- */
  function packAC(lettre) {
    var nom = lettre === 'A' ? 'EMOVIE_DATA_ANIME'
      : lettre === 'C' ? 'EMOVIE_DATA_CINEMA'
      : lettre === 'P' ? 'EMOVIE_DATA_MUSIQUE' : 'EMOVIE_DATA_FOOT_EXTRA';
    if (global[nom]) return global[nom];
    if (typeof require !== 'undefined') {
      try { return require(lettre === 'A' ? './data-anime.js'
        : lettre === 'C' ? './data-cinema.js'
        : lettre === 'P' ? './data-musique.js' : './data-foot-extra.js'); }
      catch (e) { return null; }
    }
    return null;
  }
  function packPourCode(code) {
    if (code[0] === 'F' && !DATA_F_EXTRA[code]) return null;
    return packAC(code[0]);
  }
  function sourceAC(code, q) {
    if (code[0] === 'A') {
      var src = q.source || {};
      return { nom: (src.source || 'Kitsu API') + ' · ' + (src.licence || 'FAIR_USE_REVIEW') +
          (src.commercial ? ' · libre vérifié' : ' · interne non commercial'),
        date: src.verifieLe || '2026-12-23', url: src.sourceUrl || null,
        licence: src.licence || 'FAIR_USE_REVIEW' };
    }
    if (code[0] === 'P')
      return { nom: 'Sélection musique eMovie, faits vérifiés', date: '2026-12-27',
        url: null, licence: 'Faits (noms, titres, années)' };
    return { nom: q.provenance || 'Wikidata (CC0)', date: q.verifie_le || '2026-12-23',
      url: (q.sources && q.sources[0]) || null,
      licence: code[0] === 'F' ? 'CC0 / CC BY-SA cité / Commons libre' : 'CC0 (données)' };
  }
  function imageAC(code, q) {
    var pack = packAC(code[0]);
    if (!pack) return null;
    var chemin = q.image && pack.images[q.image] ? q.image : null;
    if (!chemin && typeof q.reponse === 'string') {
      if (code[0] === 'C' && global.EMOVIE_IMAGES_CINEMA_V48 &&
          global.EMOVIE_IMAGES_CINEMA_V48.parNom[q.reponse])
        chemin = global.EMOVIE_IMAGES_CINEMA_V48.parNom[q.reponse];
      else if (code[0] === 'A' && global.EMOVIE_ANIME_IMAGES_V48) {
        var prefixe = norm(q.reponse) + '|';
        Object.keys(global.EMOVIE_ANIME_IMAGES_V48.parNomOeuvre || {}).some(function (c) {
          if (c.indexOf(prefixe) === 0) { chemin = global.EMOVIE_ANIME_IMAGES_V48.parNomOeuvre[c]; return true; }
          return false; });
        if (chemin && global.EMOVIE_ANIME_IMAGES_V48.images[chemin])
          return { chemin: chemin, src: global.EMOVIE_ANIME_IMAGES_V48.images[chemin],
            nom: q.reponse, licence: '', auteur: '', credit: '', page: '' };
        chemin = null;
      }
      if (!chemin) Object.keys(pack.credits || {}).some(function (c) {
        if (pack.credits[c].nom === q.reponse && pack.images[c]) { chemin = c; return true; }
        return false; });
    }
    if (!chemin) return null;
    var src = pack.images[chemin] ||
      (global.EMOVIE_IMAGES_CINEMA_V48 && global.EMOVIE_IMAGES_CINEMA_V48.images[chemin]);
    if (!src) return null;
    var credit = pack.credits[chemin] ||
      (global.EMOVIE_IMAGES_CINEMA_V48 && global.EMOVIE_IMAGES_CINEMA_V48.credits[chemin]) || {};
    return { chemin: chemin, src: src, nom: credit.nom || q.reponse || '',
      licence: credit.licence || '', auteur: credit.auteur || '',
      credit: credit.credit || '', page: credit.pageCommons || credit.sourceUrl || '',
      attributionRequise: !!credit.attributionRequise };
  }
  function choisirQuestionPopulaire(liste, niveau, rng) {
    if (!liste.length) return null;
    var notees = liste.map(function (q) {
      return { q: q, score: scorePopulaire(q) }; });
    var populaires = notees.filter(function (x) { return x.score > 0; });
    /* Facile : que des populaires quand le jeu en a assez pour varier.
       Sinon tirage pondéré : populaires d’abord, reste en appoint. */
    if (niveau === 'facile' && populaires.length >= 8)
      return choix(populaires, rng).q;
    var part = niveau === 'facile' ? 0.85 : niveau === 'expert' ? 0.45 : 0.7;
    if (populaires.length && rng() < part) return choix(populaires, rng).q;
    return choix(liste, rng);
  }
  function genererAC(code, rng, niveau, brutChoisi) {
    var pack = packAC(code[0]);
    if (!pack || !pack.questions[code] || pack.questions[code].length < SEUIL_QUESTIONS)
      return null;
    var brut = brutChoisi || choisirQuestionPopulaire(pack.questions[code], niveau, rng);
    if (!brut) return null;
    var fiche = PAR_CODE[code];
    var q = { entiteId: code[0] + ':' + (brut.entiteId || brut.id || (code + '-' + brut.question)),
      question: brut.question, source: sourceAC(code, brut),
      explication: brut.explication || null, imageAC: imageAC(code, brut) };
    if (fiche.moteur === 'M01') {
      q.indices = (brut.indices || []).slice();
      q.reponse = brut.reponse;
      q.valides = (brut.valides || [brut.reponse]).slice();
      if (!q.explication) q.explication = 'C’était : ' + brut.reponse + '.';
    } else if (['M02', 'M04', 'M06', 'M08', 'M16'].indexOf(fiche.moteur) >= 0) {
      q.format = 'choix';
      q.choix = melanger((brut.choix || []).slice(), rng);
      q.reponse = brut.reponse;
      if (brut.indices && brut.indices.length) q.indicesChoix = brut.indices.slice();
      if (!q.explication) q.explication = 'Bonne réponse : ' + brut.reponse + '.';
    } else if (fiche.moteur === 'M03') {
      q.reponse = brut.reponse;
      if (!q.explication)
        q.explication = 'C’était ' + brut.reponse + ' : ' + brut.question;
    } else if (fiche.moteur === 'M05') {
      q.format = 'nombre';
      q.valeur = brut.valeur != null ? brut.valeur : brut.reponse;
      q.reponse = q.valeur;
      q.unite = brut.unite || '';
      if (!q.explication) q.explication = 'Valeur vérifiée : ' + q.valeur + ' ' + q.unite + '.';
    } else if (fiche.moteur === 'M10') {
      q.format = 'liste';
      q.valides = (Array.isArray(brut.valides) ? brut.valides
        : Array.isArray(brut.reponse) ? brut.reponse : []).slice();
      q.cible = q.valides.length;
      q.erreursMax = 3;
      q.reponse = q.valides.join(', ');
      q.question = brut.question + ' Cite-les un par un, trois erreurs maximum.';
      if (!q.explication) q.explication = 'Liste vérifiée : ' + q.reponse + '.';
    } else if (fiche.moteur === 'M12') {
      /* Chaîne pack : maillons valides du départ vérifié, sans répétition
         (rafale sur le pool du départ, lien dynamique non recalculé). */
      q.format = 'nom';
      q.valides = (Array.isArray(brut.valides) ? brut.valides
        : Array.isArray(brut.reponse) ? brut.reponse : [brut.reponse]).slice();
      q.reponse = q.valides[0];
      q.rafale = q.valides.length >= 4;
      if (!q.explication) q.explication = 'Maillons valides : ' + q.valides.join(', ') + '.';
    } else if (fiche.moteur === 'M15') {
      /* Blind test audio : seulement extraits libres vérifiés du pack. */
      var packAudio = global.EMOVIE_DATA_AUDIO_FOOT || packAC(code[0]);
      if (!brut.audio || !packAudio.audios || !packAudio.audios[brut.audio]) {
        if (typeof require !== 'undefined') {
          try { packAudio = require('./data-audio-foot.js'); } catch (e) {}
        }
      }
      if (!brut.audio || !packAudio.audios || !packAudio.audios[brut.audio]) return null;
      q.format = 'audio';
      q.audioSrc = packAudio.audios[brut.audio];
      q.choix = melanger((brut.choix || []).slice(), rng);
      q.reponse = brut.reponse;
      q.indices = (brut.indices || []).slice();
      if (!q.explication) q.explication = 'C’était : ' + brut.reponse + '.';
    } else if (fiche.moteur === 'M19' && brut.choix && brut.choix.length) {
      q.format = 'choix';
      q.choix = melanger(brut.choix.slice(), rng);
      q.reponse = brut.reponse;
      if (brut.indices && brut.indices.length) q.indicesChoix = brut.indices.slice();
      if (!q.explication) q.explication = 'Bonne réponse : ' + brut.reponse + '.';
    } else if (fiche.moteur === 'M19') {
      var propsBrutes = brut.propositions || brut.elements || [];
      if (propsBrutes.length < 5) return null;
      if (brut.format === 'encheres' || code === 'A092') {
        var star = brut.star || propsBrutes[0];
        q.format = 'encheres';
        q.star = { nom: star.nom, poste: star.role || star.poste || '',
          club: star.anime || star.club || '', nationalite: '',
          force: star.force, cout: star.cout };
        q.miseMax = brut.miseMax || 60;
        q.seuil = brut.seuil != null ? brut.seuil : star.cout;
        q.reponse = star.nom;
        if (!q.explication) q.explication = 'Coût caché : ' + q.seuil + ' points (valeur de jeu étiquetée).';
      } else {
        q.format = 'draft';
        q.propositions = propsBrutes.map(function (pr) {
          return { nom: pr.nom, poste: pr.poste || pr.role || '',
            ligne: pr.ligne || pr.poste || 'libre',
            club: pr.anime || (pr.sagas && pr.sagas[0]) || '',
            nationalite: '', role: pr.role || null,
            sagas: pr.sagas || null, force: pr.force, cout: pr.cout };
        });
        q.budget = brut.budget || null;
        q.liensRequis = code === 'A093' || code === 'C093';
        q.lignesRequises = (brut.postes || []).filter(function (x) {
          return x !== 'libre' && x !== 'affiche'; });
        if (code === 'A095') q.regleRoles = { main: 2, supporting: 2 };
        q.forceAdversaire = code === 'A094'
          ? Math.round(((brut.valeurs && brut.valeurs.forceExemple) || 45) * 0.92 * 10) / 10
          : null;
        q.exemple = (brut.exemple || brut.reponse || []).slice();
        q.reponse = q.exemple.join(', ');
        if (!q.explication) q.explication = 'Score sur les valeurs de jeu étiquetées, aucun vote.';
      }
    } else if (['M09', 'M11', 'M13'].indexOf(fiche.moteur) >= 0) {
      q.format = 'nom';
      q.valides = (Array.isArray(brut.valides) ? brut.valides
        : Array.isArray(brut.reponse) ? brut.reponse : [brut.reponse]).slice();
      q.reponse = q.valides[0];
      q.rafale = fiche.moteur !== 'M09' && q.valides.length >= 4;
      if (!q.explication) q.explication = 'Réponses valides : ' + q.valides.join(', ') + '.';
    } else if (fiche.moteur === 'M07' || fiche.moteur === 'M18') {
      var ordrePack = (Array.isArray(brut.ordre) ? brut.ordre
        : Array.isArray(brut.reponse) ? brut.reponse : []).slice();
      var elementsPack = (brut.elements || []).map(function (e) {
        return typeof e === 'string' ? e : e.label; });
      if (!ordrePack.length || elementsPack.length !== ordrePack.length) return null;
      q.format = fiche.moteur === 'M18' ? 'blind' : 'ordre';
      q.elements = melanger(elementsPack, rng);
      q.ordre = ordrePack;
      q.reponse = ordrePack.join(fiche.moteur === 'M18' ? ' > ' : ' → ');
      if (!q.explication) q.explication = 'Ordre vérifié : ' + q.reponse + '.';
    } else if (fiche.moteur === 'M17') {
      var pairesPack = (brut.paires || brut.reponse || []).map(function (pr) {
        return Array.isArray(pr) ? pr : [pr.gauche, pr.droite]; });
      if (!Array.isArray(pairesPack) || pairesPack.length < 2) return null;
      var cartesPack = [];
      pairesPack.forEach(function (pr) {
        cartesPack.push({ texte: pr[0], cote: 'gauche' });
        cartesPack.push({ texte: pr[1], cote: 'droite' });
      });
      q.format = 'paires';
      q.paires = pairesPack;
      q.elements = melanger(cartesPack, rng);
      q.reponse = pairesPack.map(function (pr) { return pr.join(' ↔ '); }).join(' · ');
      if (!q.explication) q.explication = 'Paires vérifiées : ' + q.reponse + '.';
    } else if (fiche.moteur === 'M14') {
      if (!q.imageAC) return null;
      q.format = 'image';
      q.image = { categorie: 'stade', ressourceId: brut.image,
        entiteNom: brut.reponse, transform: brut.transform || 'floue' };
      q.choix = melanger((brut.choix || []).slice(), rng);
      q.reponse = brut.reponse;
      q.indices = ['Photo très floue', 'Photo floue', 'Photo voilée',
        'Photo presque nette', 'Photo nette'];
      if (!q.explication) q.explication = 'C’était : ' + brut.reponse + '.';
    } else if (fiche.moteur === 'M20') {
      q.format = 'roles';
      q.motSecret = Array.isArray(brut.reponse) ? brut.reponse[0] : brut.reponse;
      q.motLeurre = brut.motLeurre || null;
      q.choixMots = brut.choixMots || null;
      q.categorieMot = code[0] === 'A' ? 'personnage' : code[0] === 'C' ? 'film' : code[0] === 'P' ? 'artiste' : 'joueur';
      q.reponse = q.motSecret;
      q.question = brut.question;
      if (!q.explication) q.explication = 'Le mot secret était : ' + q.motSecret + '.';
    } else return null;
    return q;
  }
  /* Fiche culture : mélange réel anime + cinéma + musique en local.
     On tire d’abord le côté (à parts égales entre les sources
     disponibles), puis une question populaire de ce côté. */
  function genererCulture(fiche, niveau, rng) {
    var sources = (fiche.codesSources || [fiche.code]).filter(function (c) {
      var pack = packAC(c[0]);
      return pack && pack.questions[c] &&
        pack.questions[c].length >= SEUIL_QUESTIONS;
    });
    if (!sources.length) return null;
    var code = sources[Math.floor(rng() * sources.length)];
    var q = genererAC(code, rng, niveau || 'facile');
    if (q) q.codeSource = code;
    return q;
  }
  function genererManche(code, niveau, rng, eviter) {
    eviter = eviter || {};
    for (var essai = 0; essai < 60; essai++) {
      var q = genererUne(code, niveau, rng);
      if (q && Array.isArray(q.choix) && q.reponse && !q.choix.includes(q.reponse)) {
        var cle = function (x) { return String(x).toLowerCase().replace(/[^a-z0-9]+/g, ''); };
        var trouve = q.choix.find(function (c) { return cle(c) === cle(q.reponse); });
        if (trouve) q.reponse = trouve; else q = null;
      }
      if (q && !eviter[q.entiteId]) return q;
      if (q && essai > 40) return q; /* pool épuisé : répétition assumée plutôt que blocage */
    }
    return null;
  }
  function genererUneBrute(code, niveau, rng) {
    if (code[0] === 'A' || code[0] === 'C' || code[0] === 'G' || code[0] === 'P' || DATA_F_EXTRA[code]) {
      var ficheGen = PAR_CODE[code];
      if (ficheGen && ficheGen.univers === 'culture')
        return genererCulture(ficheGen, niveau, rng);
      return genererAC(code, rng, niveau);
    }
    var j, c, e, s, l, vrai, affiche, autre;
    switch (code) {
      case 'F001':
        j = choix(poolJoueurs(niveau), rng); if (!j) return null;
        return { entiteId: j.id, reponse: j.nom, source: sourceDe(j),
          question: 'Qui est ce joueur ? Révèle les indices un par un, ou réponds dès que tu sais.',
          indices: ['Nationalité : ' + j.nationalite, 'Poste : ' + (j.posteLabel || j.poste),
            'Championnat : ' + ligueDeClub(clubDe(j)), 'Âge : ' + j.age + ' ans' + (j.numero != null ? ' · numéro ' + j.numero : ''),
            'Club : ' + clubDe(j).nom] };
      case 'F002':
        c = choix(poolClubs(niveau), rng); if (!c) return null;
        return { entiteId: c.id, reponse: c.nom, source: sourceDe(c),
          question: 'Quel est ce club ? Révèle les indices un par un, ou réponds dès que tu sais.',
          indices: ['Pays : ' + c.pays, 'Compétition : ' + ligueDeClub(c), 'Ville : ' + c.ville,
            c.uefaRang ? 'Top 20 UEFA : n°' + c.uefaRang : 'Couleur du club : ' + c.couleur,
            c.palmares ? 'Titres de champion : ' + c.palmares.championnats + ' · coupes nationales : ' + c.palmares.coupes
              : 'Initiales du club : ' + initiales(c.nom)] };
      case 'F003':
        e = choix(poolEntraineurs(), rng); if (!e) return null;
        return { entiteId: e.id, reponse: e.nom, source: sourceDe(e),
          question: 'Quel est cet entraîneur ? Révèle les indices un par un, ou réponds dès que tu sais.',
          indices: ['Nationalité : ' + e.nationalite, 'Formation de prédilection : ' + e.formation,
            'Statut : ' + e.statut, e.resume, 'Initiales : ' + initiales(e.nom)] };
      case 'F004':
        s = choix(poolStades(), rng); if (!s) return null;
        return { entiteId: s.id, reponse: s.nom, source: sourceDe(s),
          question: 'Quel est ce stade ? Révèle les indices un par un, ou réponds dès que tu sais.',
          indices: ['Pays : ' + s.pays, 'Ville : ' + s.ville,
            'Capacité usuelle : environ ' + s.capacite.toLocaleString('fr-FR') + ' spectateurs',
            'Inauguré en ' + s.inauguration, 'Club résident : ' + s.clubResident] };
      case 'F005':
        l = choix(poolSelections(), rng); if (!l) return null;
        var jsSel = joueursSelection(l);
        var clubsSel = {};
        jsSel.forEach(function (j) { if (j.club) clubsSel[j.club] = 1; });
        var exemples = melanger(jsSel, rng).slice(0, 3).map(function (j) { return j.nom; });
        return { entiteId: l.id, reponse: l.nom, source: sourceDe(l),
          question: 'Quelle est cette sélection ? Révèle les indices un par un, ou réponds dès que tu sais.',
          indices: ['Confédération : ' + l.confederation,
            jsSel.length
              ? 'Joueurs de cette sélection dans la bibliothèque : ' + jsSel.length +
                ' (répartis dans ' + Object.keys(clubsSel).length + ' clubs)'
              : 'Aucun joueur de cette sélection dans l’échantillon de la bibliothèque',
            exemples.length ? 'Exemples de joueurs dans la bibliothèque : ' + exemples.join(', ')
              : 'Aucun exemple de joueur dans l’échantillon de la bibliothèque',
            'Fédération : ' + l.federation,
            'Première lettre : ' + l.nom[0].toUpperCase() + ' · ' + l.nom.replace(/[^A-Za-zÀ-ÿ]/g, '').length + ' lettres'] };
      case 'F006':
        j = choix(poolJoueurs(niveau), rng); if (!j) return null;
        return qcm(j, 'Dans quel club joue ' + j.nom + ' ?', clubDe(j).nom,
          F.CLUBS.map(function (x) { return x.nom; }), rng);
      case 'F007':
        j = choix(poolJoueurs(niveau), rng); if (!j) return null;
        return qcm(j, 'Quelle est la nationalité de ' + j.nom + ' ?', j.nationalite,
          F.JOUEURS.map(function (x) { return x.nationalite; }), rng);
      case 'F008':
        j = choix(poolJoueurs(niveau), rng); if (!j) return null;
        return qcm(j, 'À quel poste joue ' + j.nom + ' ?', j.posteLabel || j.poste,
          F.POSTES.map(function (x) { return x.label; }), rng);
      case 'F009':
        c = choix(poolClubs(niveau), rng); if (!c) return null;
        return qcm(c, 'Dans quelle ville ' + c.nom + ' est-il basé ?', c.ville,
          F.CLUBS.map(function (x) { return x.ville; }), rng);
      case 'F010':
        c = choix(poolClubs(niveau), rng); if (!c) return null;
        return qcm(c, 'Dans quelle compétition joue ' + c.nom + ' ?', ligueDeClub(c),
          F.COMPETITIONS.map(function (x) { return x.nom; }), rng);
      case 'F011':
        j = choix(poolJoueurs(niveau), rng); if (!j) return null;
        vrai = rng() < 0.5;
        affiche = vrai ? clubDe(j).nom : choix(F.CLUBS.filter(function (x) { return x.id !== j.club; }), rng).nom;
        return vf(j, j.nom + ' joue à ' + affiche + '.', vrai,
          j.nom + ' joue à ' + clubDe(j).nom + '.');
      case 'F012':
        j = choix(poolJoueurs(niveau), rng); if (!j) return null;
        vrai = rng() < 0.5;
        autre = choix(F.JOUEURS.filter(function (x) { return norm(x.nationalite) !== norm(j.nationalite); }), rng);
        affiche = vrai ? j.nationalite : autre.nationalite;
        return vf(j, j.nom + ' est de nationalité ' + affiche + '.', vrai,
          'La nationalité de ' + j.nom + ' est : ' + j.nationalite + '.');
      case 'F013':
        j = choix(poolJoueurs(niveau), rng); if (!j) return null;
        vrai = rng() < 0.5;
        autre = choix(F.POSTES.filter(function (x) { return x.label !== (j.posteLabel || j.poste); }), rng);
        affiche = vrai ? (j.posteLabel || j.poste) : autre.label;
        return vf(j, j.nom + ' joue au poste de ' + affiche.toLowerCase() + '.', vrai,
          'Le poste de ' + j.nom + ' est : ' + (j.posteLabel || j.poste) + '.');
      case 'F014':
        c = choix(poolClubs(niveau), rng); if (!c) return null;
        vrai = rng() < 0.5;
        autre = choix(F.CLUBS.filter(function (x) { return norm(x.ville) !== norm(c.ville); }), rng);
        affiche = vrai ? c.ville : autre.ville;
        return vf(c, c.nom + ' est basé à ' + affiche + '.', vrai,
          c.nom + ' est basé à ' + c.ville + ' (' + c.pays + ').');
      case 'F015':
        c = choix(poolClubsPalmares(), rng); if (!c) return null;
        vrai = rng() < 0.5;
        var delta = choix([1, 2, 3, 5, 10].filter(function (d) { return c.palmares.championnats + d > 0; }), rng);
        var fauxNombre = c.palmares.championnats + (rng() < 0.5 ? delta : -delta);
        if (fauxNombre < 0 || fauxNombre === c.palmares.championnats) fauxNombre = c.palmares.championnats + delta;
        affiche = vrai ? c.palmares.championnats : fauxNombre;
        return vf(c, c.nom + ' compte ' + affiche + ' titre(s) de champion (palmarès vérifié fin 2025-26).', vrai,
          c.nom + ' compte ' + c.palmares.championnats + ' titre(s) de champion (palmarès vérifié fin 2025-26).');
    }
    return genererM04M20(code, niveau, rng);
  }
  function qcm(entite, question, bonne, pool, rng) {
    var choixRep = melanger([bonne].concat(distracteurs(bonne, pool, 3, rng)), rng);
    if (choixRep.length < 4) return null;
    return { entiteId: entite.id, question: question, choix: choixRep, reponse: bonne,
      explication: 'Bonne réponse : ' + bonne + '.', source: sourceDe(entite) };
  }
  function vf(entite, affirmation, vrai, explication) {
    return { entiteId: entite.id, question: affirmation, reponse: vrai ? 'vrai' : 'faux',
      explication: explication, source: sourceDe(entite) };
  }

  /* ---------- génération M04–M20 (football local, données vérifiées) ---------- */
  function groupesPar(pool, cleFn) {
    var m = {};
    pool.forEach(function (e) {
      var k = cleFn(e);
      if (k) { if (!m[k]) m[k] = []; m[k].push(e); }
    });
    return m;
  }
  function groupeAleatoire(pool, cleFn, min, rng) {
    var g = groupesPar(pool, cleFn);
    var cles = Object.keys(g).filter(function (k) { return g[k].length >= min; });
    if (!cles.length) return null;
    var cle = choix(cles, rng);
    return { cle: cle, membres: g[cle] };
  }
  function distincts(pool, n, rng, cleFn) {
    var vus = {}, out = [];
    melanger(pool, rng).forEach(function (e) {
      var k = cleFn ? cleFn(e) : (e.id || e.nom);
      if (out.length < n && k != null && !vus[k]) { vus[k] = 1; out.push(e); }
    });
    return out;
  }
  function ligneDe(j) {
    var p = F.POSTES.filter(function (x) { return x.code === j.poste; })[0];
    return p ? p.ligne : '';
  }
  function forceJoueur(j) { return forceClub(j); }
  /* Coût de draft : valeur de jeu dérivée de la force étiquetée du club
     et du statut de titulaire (numéro ≤ 11), jamais une donnée officielle. */
  function coutDraft(j) {
    return 30 + Math.round((forceJoueur(j) - 4) * 20) + (j.numero != null && j.numero <= 11 ? 5 : 0);
  }
  function propositionDraft(j) {
    return { nom: j.nom, poste: j.posteLabel || j.poste, ligne: ligneDe(j),
      club: clubDe(j) ? clubDe(j).nom : '', nationalite: j.nationalite,
      force: forceJoueur(j), cout: coutDraft(j) };
  }
  function propositionsDraft(niveau, rng) {
    var pool = poolJoueurs(niveau);
    var parLigne = { 'Gardiens': 3, 'Défense': 4, 'Milieu': 4, 'Attaque': 4 };
    var out = [];
    Object.keys(parLigne).forEach(function (ligne) {
      out = out.concat(distincts(pool.filter(function (j) { return ligneDe(j) === ligne; }),
        parLigne[ligne], rng, function (j) { return j.nom; }));
    });
    if (out.length < 12) return null;
    return melanger(out.map(propositionDraft), rng);
  }
  /* Exemple de draft valide (tests + aide interne, jamais affiché) :
     un par ligne + un libre, sous budget si demandé, liens si demandé. */
  function exempleDraft(propositions, budget, liensRequis) {
    var n = propositions.length, meilleur = null, meilleureForce = -1;
    for (var a = 0; a < n; a++) for (var b = a + 1; b < n; b++)
      for (var c = b + 1; c < n; c++) for (var d = c + 1; d < n; d++)
        for (var e = d + 1; e < n; e++) {
          var cinq = [propositions[a], propositions[b], propositions[c], propositions[d], propositions[e]];
          var lignes = {};
          cinq.forEach(function (x) { lignes[x.ligne] = 1; });
          if (!lignes['Gardiens'] || !lignes['Défense'] || !lignes['Milieu'] || !lignes['Attaque']) continue;
          if (budget && cinq.reduce(function (t, x) { return t + x.cout; }, 0) > budget) continue;
          if (liensRequis) {
            var parClub = groupesPar(cinq, function (x) { return x.club; });
            var parPays = groupesPar(cinq, function (x) { return x.nationalite; });
            var maxGroupe = Math.max.apply(null, Object.keys(parClub).map(function (k) { return parClub[k].length; })
              .concat(Object.keys(parPays).map(function (k) { return parPays[k].length; })));
            if (maxGroupe < 3) continue;
          }
          var somme = cinq.reduce(function (t, x) { return t + x.force; }, 0);
          if (somme > meilleureForce) {
            meilleureForce = somme;
            meilleur = cinq.map(function (x) { return x.nom; });
          }
        }
    return meilleur;
  }
  function emojiCouleur(hex) {
    var m = /^#([0-9a-f]{6})$/i.exec(hex || '');
    if (!m) return '⬜';
    var r = parseInt(m[1].slice(0, 2), 16), g = parseInt(m[1].slice(2, 4), 16), b = parseInt(m[1].slice(4, 6), 16);
    var max = Math.max(r, g, b), min = Math.min(r, g, b);
    if (max > 220 && min > 200) return '⬜';
    if (max < 60) return '⬛';
    if (max - min < 35) return '⬜';
    if (r === max && g > 180) return '🟨';
    if (r === max && g > 140 && b < 110) return '🟧';
    if (r === max) return '🟥';
    if (g === max) return '🟩';
    if (b === max && r > 110) return '🟪';
    return '🟦';
  }
  function emojiNombre(n) {
    return String(n).split('').map(function (d) { return d + '️⃣'; }).join('');
  }
  function questionChoix(entiteId, question, bonne, distracteursNoms, rng, extra) {
    var choixRep = melanger([bonne].concat(distracteursNoms), rng);
    var q = { format: 'choix', entiteId: entiteId, question: question,
      choix: choixRep, reponse: bonne, explication: 'Bonne réponse : ' + bonne + '.' };
    if (extra) Object.keys(extra).forEach(function (k) { q[k] = extra[k]; });
    return q;
  }
  function questionNom(entiteId, question, valides, extra) {
    var q = { format: 'nom', entiteId: entiteId, question: question,
      reponse: valides[0], valides: valides.slice(),
      explication: 'Réponse valide vérifiée .' };
    if (extra) Object.keys(extra).forEach(function (k) { q[k] = extra[k]; });
    return q;
  }
  function genererM04M20(code, niveau, rng) {
    var joueurs = poolJoueurs(niveau), clubs = poolClubs(niveau);
    var joueursTous = poolJoueursTous();
    var a, b, g, cible, autres, liste, i;
    switch (code) {
      /* M04 Plus ou moins */
      case 'F019': {
        var palm = poolClubsPalmares();
        a = choix(palm, rng);
        b = choix(palm.filter(function (c) {
          return c.id !== a.id && c.palmares.championnats !== a.palmares.championnats;
        }), rng);
        if (!a || !b) return null;
        var plus = b.palmares.championnats > a.palmares.championnats;
        return questionChoix(a.id + '/' + b.id,
          a.nom + ' compte ' + a.palmares.championnats + ' titre(s) de champion. ' +
          b.nom + ' en compte-t-il plus ou moins ? (palmarès vérifié fin 2025-26)',
          plus ? 'Plus' : 'Moins', [plus ? 'Moins' : 'Plus'], rng,
          { explication: b.nom + ' compte ' + b.palmares.championnats + ' titre(s) de champion, contre ' +
              a.palmares.championnats + ' pour ' + a.nom + ' (palmarès vérifié fin 2025-26).',
            source: sourceDe(a) });
      }
      case 'F020': {
        var stades = poolStades();
        a = choix(stades, rng);
        b = choix(stades.filter(function (x) { return x.id !== a.id && x.capacite !== a.capacite; }), rng);
        if (!a || !b) return null;
        var plusGrand = b.capacite > a.capacite;
        return questionChoix(a.id + '/' + b.id,
          a.nom + ' (' + a.ville + ') accueille environ ' + a.capacite.toLocaleString('fr-FR') +
          ' spectateurs. ' + b.nom + ' (' + b.ville + ') est-il plus grand ou plus petit ?',
          plusGrand ? 'Plus grand' : 'Plus petit', [plusGrand ? 'Plus petit' : 'Plus grand'], rng,
          { explication: b.nom + ' accueille environ ' + b.capacite.toLocaleString('fr-FR') +
              ' spectateurs, contre ' + a.capacite.toLocaleString('fr-FR') + ' pour ' + a.nom + '.',
            source: sourceDe(a) });
      }
      /* M05 Nombre le plus proche */
      case 'F024': {
        cible = choix(poolStades(), rng);
        if (!cible) return null;
        return { format: 'nombre', entiteId: cible.id,
          question: 'Quelle est la capacité usuelle de ' + cible.nom + ' à ' + cible.ville +
            ' (' + cible.pays + ') ? Tape ton estimation en nombre de spectateurs.',
          reponse: cible.capacite, valeur: cible.capacite, unite: 'spectateurs',
          explication: cible.nom + ' accueille environ ' + cible.capacite.toLocaleString('fr-FR') + ' spectateurs.',
          source: sourceDe(cible) };
      }
      /* M06 L'intrus */
      case 'F026': case 'F027': case 'F029': {
        var cleFn = code === 'F026' ? function (j) { return clubDe(j).nom; }
          : code === 'F027' ? function (j) { return j.nationalite; }
          : function (j) { return j.posteLabel || j.poste; };
        g = groupeAleatoire(joueurs, cleFn, 3, rng);
        if (!g) return null;
        var trois = distincts(g.membres, 3, rng, function (j) { return j.nom; });
        var intrus = choix(joueurs.filter(function (j) { return cleFn(j) !== g.cle; }), rng);
        if (trois.length < 3 || !intrus) return null;
        var libelle = code === 'F026' ? 'jouent à ' + g.cle + ''
          : code === 'F027' ? 'sont de nationalité ' + g.cle
          : 'jouent au poste de ' + g.cle.toLowerCase();
        return questionChoix(intrus.id,
          'Trois de ces joueurs ' + libelle + '. Touche l’intrus.',
          intrus.nom, trois.map(function (j) { return j.nom; }), rng,
          { explication: 'L’intrus est ' + intrus.nom + ' (' +
              (code === 'F026' ? clubDe(intrus).nom : code === 'F027' ? intrus.nationalite
                : (intrus.posteLabel || intrus.poste)) + ') ; les trois autres ' + libelle + '.',
            source: sourceDe(intrus) });
      }
      case 'F028': {
        var vainqueurs = poolClubsPalmares().filter(function (c) { return c.palmares.ligueDesChampions > 0; });
        var jamais = poolClubsPalmares().filter(function (c) { return c.palmares.ligueDesChampions === 0; });
        var troisClubs = distincts(vainqueurs, 3, rng, function (c) { return c.nom; });
        var intrusClub = choix(jamais, rng);
        if (troisClubs.length < 3 || !intrusClub) return null;
        return questionChoix(intrusClub.id,
          'Trois de ces clubs ont gagné la Ligue des champions (palmarès vérifié). Touche l’intrus, celui qui ne l’a jamais gagnée.',
          intrusClub.nom, troisClubs.map(function (c) { return c.nom; }), rng,
          { explication: intrusClub.nom + ' compte 0 Ligue des champions au palmarès vérifié ; les trois autres l’ont gagnée.',
            source: sourceDe(intrusClub) });
      }
      /* M07 Frise chronologique */
      case 'F031': {
        cible = choix(poolLegendes(3), rng);
        if (!cible) return null;
        return { format: 'ordre', entiteId: cible.id,
          question: 'Replace les clubs de ' + cible.nom + ' dans l’ordre de sa carrière (bibliothèque des légendes), en les touchant un par un.',
          elements: melanger(cible.clubsHistoriques, rng), ordre: cible.clubsHistoriques.slice(),
          reponse: cible.clubsHistoriques.join(' → '),
          explication: 'Ordre de la bibliothèque : ' + cible.clubsHistoriques.join(' → ') + '.',
          source: sourceDe(cible) };
      }
      case 'F034': {
        liste = distincts(joueurs, 4, rng, function (j) { return j.age; });
        if (liste.length < 4) return null;
        var ordreAge = liste.slice().sort(function (x, y) { return y.age - x.age; });
        return { format: 'ordre', entiteId: ordreAge.map(function (j) { return j.id; }).join('/'),
          question: 'Replace ces joueurs du plus âgé au plus jeune , en les touchant un par un.',
          elements: melanger(liste.map(function (j) { return j.nom; }), rng),
          ordre: ordreAge.map(function (j) { return j.nom; }),
          reponse: ordreAge.map(function (j) { return j.nom; }).join(' → '),
          explication: 'Âges : ' + ordreAge.map(function (j) {
            return j.nom + ' (' + j.age + ' ans)'; }).join(', ') + '.',
          source: sourceDe(liste[0]) };
      }
      /* M08 Parcours mystère */
      case 'F036': {
        cible = choix(poolLegendes(2), rng);
        if (!cible) return null;
        autres = distincts(poolLegendes(2).filter(function (l) { return l.nom !== cible.nom; }),
          3, rng, function (l) { return l.nom; });
        if (autres.length < 3) return null;
        return questionChoix(cible.id,
          'Parcours de clubs, dans l’ordre : ' + cible.clubsHistoriques.join(' → ') +
          '. De quelle légende s’agit-il ?',
          cible.nom, autres.map(function (l) { return l.nom; }), rng,
          { explication: 'C’est ' + cible.nom + ' (' + cible.nationalite + ', ' + cible.epoque + ').',
            source: sourceDe(cible) });
      }
      /* M09 Morpion à critères */
      case 'F041': {
        cible = choix(poolLegendes(2), rng);
        if (!cible) return null;
        var deuxClubs = distincts(cible.clubsHistoriques, 2, rng, function (c) { return c; });
        var valides041 = poolLegendes(2).filter(function (l) {
          return deuxClubs.every(function (c) { return l.clubsHistoriques.indexOf(c) >= 0; });
        }).map(function (l) { return l.nom; });
        if (!valides041.length) return null;
        return questionNom(cible.id,
          'Morpion club × club : cite une légende de la bibliothèque ayant joué à ' +
          deuxClubs[0] + ' ET à ' + deuxClubs[1] + '.', valides041,
          { source: sourceDe(cible) });
      }
      case 'F042': {
        cible = choix(joueurs, rng);
        if (!cible) return null;
        var valides042 = joueursTous.filter(function (j) {
          return j.club === cible.club && j.nationalite === cible.nationalite;
        }).map(function (j) { return j.nom; });
        return questionNom(cible.id,
          'Morpion club × pays : cite un joueur de ' + clubDe(cible).nom +
          ' de nationalité ' + cible.nationalite + '.', valides042,
          { source: sourceDe(cible) });
      }
      case 'F044': {
        cible = choix(joueurs, rng);
        if (!cible) return null;
        var valides044 = joueursTous.filter(function (j) {
          return (j.posteLabel || j.poste) === (cible.posteLabel || cible.poste) &&
            j.nationalite === cible.nationalite;
        }).map(function (j) { return j.nom; });
        return questionNom(cible.id,
          'Morpion poste × pays : cite un joueur au poste de ' +
          (cible.posteLabel || cible.poste).toLowerCase() + ' de nationalité ' +
          cible.nationalite + '.', valides044,
          { source: sourceDe(cible) });
      }
      /* M10 Top caché */
      case 'F049': {
        var top = poolClubsPalmares().slice().sort(function (x, y) {
          return y.palmares.championnats - x.palmares.championnats || x.nom.localeCompare(y.nom);
        }).slice(0, 8);
        if (top.length < 8) return null;
        return { format: 'liste', entiteId: 'top-titres',
          question: 'Top caché : retrouve les 8 clubs les plus titrés en championnat parmi les palmarès vérifiés de la bibliothèque (fin 2025-26). Trois erreurs maximum.',
          valides: top.map(function (c) { return c.nom; }), cible: 8, erreursMax: 3,
          reponse: top.map(function (c) { return c.nom; }).join(', '),
          explication: 'Top 8 des titres de champion : ' + top.map(function (c) {
            return c.nom + ' (' + c.palmares.championnats + ')'; }).join(', ') + '.',
          source: sourceDe(top[0]) };
      }
      /* M11 La liste en rafale */
      case 'F051': case 'F052': case 'F053': case 'F054': case 'F055': {
        var valides, question, entiteId;
        if (code === 'F051') {
          g = groupeAleatoire(joueursTous, function (j) { return clubDe(j).nom; }, 8, rng);
          if (!g) return null;
          valides = g.membres.map(function (j) { return j.nom; });
          question = 'Rafale : cite un joueur de ' + g.cle + ', sans répéter un nom déjà donné dans cette manche.';
          entiteId = 'club-' + norm(g.cle);
        } else if (code === 'F052') {
          g = groupeAleatoire(joueursTous, function (j) { return j.nationalite; }, 8, rng);
          if (!g) return null;
          valides = g.membres.map(function (j) { return j.nom; });
          question = 'Rafale : cite un joueur de nationalité ' + g.cle + ', sans répéter un nom déjà donné dans cette manche.';
          entiteId = 'pays-' + norm(g.cle);
        } else if (code === 'F053') {
          valides = poolClubsPalmares().filter(function (c) {
            return c.palmares.ligueDesChampions > 0;
          }).map(function (c) { return c.nom; });
          question = 'Rafale : cite un club ayant gagné la Ligue des champions (palmarès vérifié), sans répéter un nom déjà donné dans cette manche.';
          entiteId = 'vainqueurs-ldc';
        } else if (code === 'F054') {
          g = groupeAleatoire(clubs, function (c) { return ligueDeClub(c); }, 4, rng);
          if (!g) return null;
          valides = g.membres.map(function (c) { return c.nom; });
          question = 'Rafale : cite un club de ' + g.cle + ', sans répéter un nom déjà donné dans cette manche.';
          entiteId = 'ligue-' + norm(g.cle);
        } else {
          valides = joueursTous.filter(function (j) { return j.poste === 'GB'; })
            .map(function (j) { return j.nom; });
          question = 'Rafale : cite un gardien de but de la bibliothèque, sans répéter un nom déjà donné dans cette manche.';
          entiteId = 'gardiens';
        }
        if (valides.length < 3) return null;
        return questionNom(entiteId, question, valides, { rafale: true });
      }
      /* M12 La chaîne */
      case 'F056': case 'F057': case 'F058': case 'F059': case 'F060': {
        var depart, regle, entiteChaine;
        if (code === 'F056') {
          cible = choix(joueurs, rng);
          depart = { type: 'joueur', nom: cible.nom, club: clubDe(cible).nom };
          regle = 'Chaque joueur cité doit jouer dans le même club que le joueur précédent, sans répétition.';
          entiteChaine = cible.id;
        } else if (code === 'F057') {
          var clubsLeg = [];
          poolLegendes(2).forEach(function (l) {
            l.clubsHistoriques.forEach(function (c) {
              if (clubsLeg.indexOf(c) < 0) clubsLeg.push(c);
            });
          });
          var degreClub = function (nomClub) {
            var lies = {};
            poolLegendes(2).forEach(function (l) {
              if (l.clubsHistoriques.indexOf(nomClub) >= 0)
                l.clubsHistoriques.forEach(function (c) {
                  if (c !== nomClub) lies[c] = 1; });
            });
            return Object.keys(lies).length;
          };
          var clubDepart = choix(clubsLeg.filter(function (c) {
            return degreClub(c) >= 4; }), rng) || choix(clubsLeg.filter(function (c) {
              return degreClub(c) >= 3; }), rng) || choix(clubsLeg, rng);
          depart = { type: 'club', nom: clubDepart };
          regle = 'Chaque club cité doit partager une légende de la bibliothèque avec le club précédent, sans répétition.';
          entiteChaine = 'club-legende-' + norm(clubDepart);
        } else if (code === 'F058') {
          cible = choix(joueurs, rng);
          depart = { type: 'joueur', nom: cible.nom };
          regle = 'Chaque joueur cité doit commencer par la dernière lettre du joueur précédent, sans répétition.';
          entiteChaine = cible.id;
        } else if (code === 'F059') {
          var paysClubs = clubs.filter(function (c) {
              return joueursTous.some(function (j) { return j.club === c.id; });
            }).map(function (c) { return c.pays; })
            .filter(function (p, idx, arr) { return arr.indexOf(p) === idx && DRAPEAUX[p]; });
          var paysDepart = choix(paysClubs, rng);
          depart = { type: 'pays', nom: paysDepart };
          regle = 'Chaîne pays puis club : un club du pays, puis un joueur de ce club, puis sa nationalité, puis un club de ce pays, et ainsi de suite. Sans répétition.';
          entiteChaine = 'pays-' + norm(paysDepart);
        } else {
          a = choix(joueurs, rng);
          var candidatsB = joueursTous.filter(function (j) {
            return j.id !== a.id && joueursTous.filter(function (x) {
              return x.club === a.club && x.nationalite === j.nationalite &&
                x.id !== a.id && x.id !== j.id;
            }).length >= 4;
          });
          b = choix(candidatsB, rng);
          if (!b) return null;
          depart = { type: 'duo', nom: a.nom + ' + ' + b.nom,
            clubA: clubDe(a).nom, clubAId: a.club, paysB: b.nationalite,
            nomsExclus: [a.nom, b.nom] };
          regle = 'Relie les deux joueurs : cite un joueur de ' + clubDe(a).nom +
            ' (club de ' + a.nom + ') et de nationalité ' + b.nationalite +
            ' (celle de ' + b.nom + '), sans répétition.';
          entiteChaine = a.id + '/' + b.id;
        }
        return { format: 'chaine', entiteId: entiteChaine,
          question: 'Chaîne — départ : ' + depart.nom + '. ' + regle,
          depart: depart, regle: regle, reponse: depart.nom,
          explication: 'Lien vérifié  (snapshot 2026/27 et légendes).' };
      }
      /* M13 De A à Z */
      case 'F061': case 'F062': case 'F063': case 'F064': {
        if (code === 'F064') {
          var parInitiales = groupesPar(joueursTous, function (j) { return initiales(j.nom); });
          cible = choix(joueurs.filter(function (j) {
            return parInitiales[initiales(j.nom)].length >= 4; }), rng);
          if (!cible) return null;
          var ini = initiales(cible.nom);
          return questionNom(cible.id,
            'Initiales : ' + ini + ' — poste : ' + (cible.posteLabel || cible.poste) +
            ', club : ' + clubDe(cible).nom + '. Qui est ce joueur ?',
            [cible.nom], { source: sourceDe(cible) });
        }
        var poolLettre = code === 'F062' ? clubs : joueursTous;
        var parLettre = groupesPar(poolLettre, function (e) {
          return norm(e.nom).charAt(0).toUpperCase();
        });
        var lettres = Object.keys(parLettre).filter(function (l) { return parLettre[l].length >= (code === 'F062' ? 4 : 8); });
        var lettre = choix(lettres, rng);
        if (!lettre) return null;
        if (code === 'F063') {
          var duLettre = parLettre[lettre];
          g = groupeAleatoire(duLettre, function (j) { return j.nationalite; }, 4, rng);
          if (!g) return null;
          return questionNom('lettre-' + lettre + '-' + norm(g.cle),
            'Lettre imposée et pays : cite un joueur commençant par « ' + lettre +
            ' » et de nationalité ' + g.cle + ', sans répétition.',
            g.membres.map(function (j) { return j.nom; }), { rafale: true });
        }
        return questionNom('lettre-' + lettre + '-' + code,
          'Alphabet : cite ' + (code === 'F062' ? 'un club' : 'un joueur') +
          ' de la bibliothèque commençant par « ' + lettre + ' », sans répétition.',
          parLettre[lettre].map(function (e) { return e.nom; }), { rafale: true });
      }
      case 'F065': {
        var champsDef = [
          { cle: 'joueur', label: 'Un joueur', pool: joueursTous.map(function (j) { return j.nom; }) },
          { cle: 'club', label: 'Un club', pool: clubs.map(function (c) { return c.nom; }) },
          { cle: 'nationalite', label: 'Une nationalité', pool: Object.keys(groupesPar(joueursTous, function (j) { return j.nationalite; })) },
          { cle: 'stade', label: 'Un stade', pool: poolStades().map(function (x) { return x.nom; }) },
        ];
        var lettresBac = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ'.split('').filter(function (l) {
          return champsDef.every(function (ch) {
            return ch.pool.some(function (n) { return norm(n).charAt(0).toUpperCase() === l; });
          });
        });
        var lettreBac = choix(lettresBac, rng);
        if (!lettreBac) return null;
        return { format: 'petit-bac', entiteId: 'bac-' + lettreBac,
          question: 'Petit bac foot, lettre « ' + lettreBac + ' » : un joueur, un club, une nationalité et un stade de la bibliothèque commençant par cette lettre.',
          lettre: lettreBac,
          champs: champsDef.map(function (ch) {
            return { cle: ch.cle, label: ch.label,
              valides: ch.pool.filter(function (n) {
                return norm(n).charAt(0).toUpperCase() === lettreBac;
              }) };
          }),
          reponse: lettreBac,
          explication: 'Chaque catégorie valide et commençant par « ' + lettreBac + ' » rapporte 25 points.' };
      }
      /* M14 Image qui se dévoile (portraits/logos existants uniquement) */
      case 'F066': case 'F069': {
        var V = visuels();
        var categorie = code === 'F066' ? 'joueur' : 'club';
        var ressources = V && V.utilisables ? V.utilisables(categorie) : [];
        var nomCible, ressourceId = null, sourceImage, joueurIdV48 = null;
        if (code === 'F066' && global.EMOVIE_FOOT_PORTRAITS_V48 && joueurs.length >= 12) {
          cible = choix(joueurs, rng); nomCible = cible.nom; joueurIdV48 = cible.id;
          sourceImage = { nom: 'Portrait joueur', date: '2026-12-24' };
          autres = distincts(joueurs.filter(function (j) { return j.nom !== nomCible; }),
            3, rng, function (j) { return j.nom; }).map(function (j) { return j.nom; });
        } else
        if (ressources.length >= 12) {
          var ressource = choix(ressources, rng);
          nomCible = ressource.entiteNom;
          ressourceId = ressource.id;
          sourceImage = { nom: ressource.source + ' · ' + ressource.licence, date: ressource.dateVerification };
          autres = distincts(ressources.filter(function (r) { return r.entiteNom !== nomCible; }),
            3, rng, function (r) { return r.entiteNom; })
            .map(function (r) { return r.entiteNom; });
        } else if (code === 'F069') {
          /* Logos existants pour les 64 clubs : la partie charge la base
             visuelle avant de commencer, l'image est branchée à l'écran. */
          cible = choix(clubs, rng);
          nomCible = cible.nom;
          sourceImage = { nom: 'football-logos.cc via iFutiball · usage fan gratuit assumé, retrait sur demande', date: '2026-12-23' };
          autres = distincts(clubs.filter(function (c) { return c.nom !== nomCible; }),
            3, rng, function (c) { return c.nom; }).map(function (c) { return c.nom; });
        } else {
          return null; /* sans base visuelle chargée, aucun portrait à garantir */
        }
        if (autres.length < 3) return null;
        return questionChoix(ressourceId || ('image-' + norm(nomCible)),
          code === 'F066' ? 'Portrait pixelisé qui se dévoile : qui est ce joueur ?'
            : 'Logo de club masqué qui se dévoile : quel est ce club ?',
          nomCible, autres, rng,
          { format: 'image',
            image: { categorie: categorie, ressourceId: ressourceId, entiteNom: nomCible, joueurId: joueurIdV48 },
            explication: 'C’est ' + nomCible + '. Image existante de la base visuelle, droits fan assumés.',
            source: sourceImage });
      }
      /* M16 Code emojis */
      case 'F076': {
        var poolEmoji = joueurs.filter(function (j) { return DRAPEAUX[j.nationalite] && j.numero != null; });
        cible = choix(poolEmoji, rng);
        if (!cible) return null;
        var emojiLigne = { 'Gardiens': '🧤', 'Défense': '🛡️', 'Milieu': '🎯', 'Attaque': '⚽' }[ligneDe(cible)] || '⚽';
        var codeEmoji = DRAPEAUX[cible.nationalite] + ' ' + emojiLigne + ' ' + emojiNombre(cible.numero);
        var signature = function (j) {
          return j.nationalite + '|' + ligneDe(j) + '|' + j.numero;
        };
        autres = distincts(poolEmoji.filter(function (j) {
          return signature(j) !== signature(cible);
        }), 3, rng, function (j) { return j.nom; }).map(function (j) { return j.nom; });
        if (autres.length < 3) return null;
        return questionChoix(cible.id,
          'Décode les emojis : ' + codeEmoji + ' — drapeau de la nationalité, ligne de poste, numéro. Qui est ce joueur ?',
          cible.nom, autres, rng,
          { explication: codeEmoji + ' = ' + cible.nom + ' (' + cible.nationalite + ', ' +
              (cible.posteLabel || cible.poste) + ', numéro ' + cible.numero + ' à ' + clubDe(cible).nom + ').',
            source: sourceDe(cible) });
      }
      case 'F077': {
        var poolClubEmoji = clubs.filter(function (c) { return DRAPEAUX[c.pays] && c.palmares; });
        cible = choix(poolClubEmoji, rng);
        if (!cible) return null;
        var signatureClub = function (c) {
          return c.pays + '|' + emojiCouleur(c.couleur) + '|' +
            (c.palmares ? c.palmares.championnats : '?');
        };
        var codeClub = DRAPEAUX[cible.pays] + ' ' + emojiCouleur(cible.couleur) +
          ' 🏆' + emojiNombre(cible.palmares.championnats);
        autres = distincts(poolClubEmoji.filter(function (c) {
          return signatureClub(c) !== signatureClub(cible);
        }), 3, rng, function (c) { return c.nom; }).map(function (c) { return c.nom; });
        if (autres.length < 3) return null;
        return questionChoix(cible.id,
          'Décode les emojis : ' + codeClub + ' — drapeau du pays, couleur du club, titres de champion. Quel est ce club ?',
          cible.nom, autres, rng,
          { explication: codeClub + ' = ' + cible.nom + ' (' + cible.ville + ', ' + cible.pays +
              ', ' + cible.palmares.championnats + ' titre(s) de champion).',
            source: sourceDe(cible) });
      }
      /* M17 Memory et paires */
      case 'F081': case 'F082': case 'F083': case 'F085': {
        var paires;
        if (code === 'F081') {
          liste = distincts(joueurs, 4, rng, function (j) { return j.club; });
          paires = liste.map(function (j) { return [j.nom, clubDe(j).nom]; });
        } else if (code === 'F083') {
          liste = distincts(joueurs, 4, rng, function (j) { return j.nationalite; });
          paires = liste.map(function (j) { return [j.nom, j.nationalite]; });
        } else if (code === 'F082') {
          liste = distincts(poolStadesResident(), 4, rng, function (x) { return x.clubResident; });
          paires = liste.map(function (x) { return [x.clubResident, x.nom]; });
        } else {
          liste = distincts(poolEntraineursEquipe(), 4, rng, function (e) { return equipeEntraineur(e); });
          paires = liste.map(function (e) { return [e.nom, equipeEntraineur(e)]; });
        }
        if (!liste || liste.length < 4) return null;
        var cartes = [];
        paires.forEach(function (pr) {
          cartes.push({ texte: pr[0], cote: 'gauche' });
          cartes.push({ texte: pr[1], cote: 'droite' });
        });
        var questionPaires = code === 'F081' ? 'Associe chaque joueur à son club.'
          : code === 'F083' ? 'Associe chaque joueur à sa nationalité.'
          : code === 'F082' ? 'Associe chaque club résident à son stade.'
          : 'Associe chaque entraîneur à l’équipe associée dans sa fiche (statut vérifié).';
        return { format: 'paires', entiteId: paires.map(function (pr) { return pr[0]; }).join('/'),
          question: questionPaires + ' Touche deux cartes pour former une paire.',
          paires: paires, elements: melanger(cartes, rng),
          reponse: paires.map(function (pr) { return pr.join(' ↔ '); }).join(' · '),
          explication: 'Paires vérifiées : ' + paires.map(function (pr) {
            return pr.join(' ↔ '); }).join(' · ') + '.',
          source: sourceDe(liste[0]) };
      }
      /* M18 Blind ranking */
      case 'F088': case 'F089': {
        var cinq, ordreBlind, questionBlind, explicationBlind;
        if (code === 'F088') {
          cinq = distincts(poolClubsPalmares(), 5, rng, function (c) { return c.palmares.championnats; });
          if (cinq.length < 5) return null;
          ordreBlind = cinq.slice().sort(function (x, y) {
            return y.palmares.championnats - x.palmares.championnats;
          });
          questionBlind = 'Blind ranking : place les clubs un par un, sans voir la suite, du plus titré en championnat (place 1) au moins titré (place 5). Palmarès vérifié fin 2025-26.';
          explicationBlind = 'Classement des titres : ' + ordreBlind.map(function (c) {
            return c.nom + ' (' + c.palmares.championnats + ')'; }).join(' > ') + '.';
        } else {
          cinq = distincts(joueurs, 5, rng, function (j) { return j.age; });
          if (cinq.length < 5) return null;
          ordreBlind = cinq.slice().sort(function (x, y) { return y.age - x.age; });
          questionBlind = 'Blind ranking : place les joueurs un par un, sans voir la suite, du plus âgé (place 1) au plus jeune (place 5). Âge 2026/27.';
          explicationBlind = 'Classement des âges : ' + ordreBlind.map(function (j) {
            return j.nom + ' (' + j.age + ' ans)'; }).join(' > ') + '.';
        }
        return { format: 'blind', entiteId: ordreBlind.map(function (e) { return e.id; }).join('/'),
          question: questionBlind,
          elements: melanger(cinq.map(function (e) { return e.nom; }), rng),
          ordre: ordreBlind.map(function (e) { return e.nom; }),
          reponse: ordreBlind.map(function (e) { return e.nom; }).join(' > '),
          explication: explicationBlind, source: sourceDe(cinq[0]) };
      }
      /* M19 Draft et enchères (force = valeur de jeu étiquetée) */
      case 'F091': case 'F093': case 'F094': {
        var propositions = propositionsDraft(niveau, rng);
        if (!propositions) return null;
        var budget = code === 'F091' ? 200 : null;
        var liensRequis = code === 'F093';
        var exemple = exempleDraft(propositions, budget, liensRequis);
        if (!exemple) return null;
        var adversaire = null;
        if (code === 'F094') {
          var cinqAdv = distincts(joueurs, 5, rng, function (j) { return j.nom; });
          adversaire = Math.round(cinqAdv.reduce(function (t, j) { return t + forceJoueur(j); }, 0) * 10) / 10;
        }
        return { format: 'draft', entiteId: 'draft-' + code + '-' + propositions[0].nom,
          question: code === 'F091'
            ? 'Draft XI à budget : choisis 5 joueurs (gardien, défenseur, milieu, attaquant + un libre) pour 200 points de budget maximum. Force = valeur de jeu étiquetée (force du club), coût de draft affiché.'
            : code === 'F093'
            ? 'Draft à liens communs : choisis 5 joueurs (gardien, défenseur, milieu, attaquant + un libre) dont au moins trois partagent un club ou une nationalité. Force = valeur de jeu étiquetée.'
            : 'Draft 5 contre 5 : choisis 5 joueurs (gardien, défenseur, milieu, attaquant + un libre). L’équipe tirée au sort est cachée ; la somme des forces étiquetées tranche.',
          propositions: propositions, budget: budget, liensRequis: liensRequis,
          forceAdversaire: adversaire, exemple: exemple,
          reponse: exemple.join(', '),
          explication: 'Score calculé sur les forces étiquetées et les liens (même club ou même nationalité), aucun vote.' };
      }
      case 'F092': {
        var stars = joueurs.filter(function (j) { return forceJoueur(j) >= 4.5; });
        cible = choix(stars, rng);
        if (!cible) return null;
        var star = propositionDraft(cible);
        return { format: 'encheres', entiteId: cible.id,
          question: 'Enchères de stars : ' + star.nom + ' (' + star.poste + ', ' + star.club +
            ', ' + star.nationalite + '), force étiquetée ' + String(star.force).replace('.', ',') +
            '. Mise de 0 à 60 points : si ta mise atteint son coût caché, tu marques force × 20 − mise.',
          star: star, miseMax: 60, seuil: star.cout,
          reponse: star.nom,
          explication: 'Coût caché de ' + star.nom + ' : ' + star.cout +
            ' points (valeur de jeu étiquetée, force du club).',
          source: sourceDe(cible) };
      }
      /* M20 Rôles secrets */
      case 'F096': case 'F097': case 'F098': case 'F099': case 'F100': {
        var mot, leurre = null, choixMots = null, categorieMot;
        if (code === 'F097') {
          cible = choix(clubs, rng);
          mot = cible.nom; categorieMot = 'club';
        } else {
          cible = choix(joueurs, rng);
          mot = cible.nom; categorieMot = 'joueur';
        }
        if (code === 'F098') {
          var proches = joueurs.filter(function (j) {
            return j.nom !== mot && (j.club === cible.club || j.nationalite === cible.nationalite);
          });
          var proche = choix(proches, rng);
          if (!proche) return null;
          leurre = proche.nom;
        }
        if (code === 'F100') {
          autres = distincts(joueurs.filter(function (j) { return j.nom !== mot; }),
            3, rng, function (j) { return j.nom; }).map(function (j) { return j.nom; });
          choixMots = melanger([mot].concat(autres), rng);
        }
        var questionRoles = code === 'F096'
          ? 'Imposteur joueur : tous connaissent le joueur secret sauf l’imposteur. Discutez hors application si vous voulez, puis votez.'
          : code === 'F097'
          ? 'Imposteur club : tous connaissent le club secret sauf l’imposteur. Discutez hors application si vous voulez, puis votez.'
          : code === 'F098'
          ? 'Undercover foot : presque tous ont le même joueur secret, un joueur en a un proche mais différent. Discutez hors application si vous voulez, puis votez.'
          : code === 'F099'
          ? 'Carte fantôme : tous connaissent le joueur secret sauf le fantôme, qui n’a aucun indice. Discutez hors application si vous voulez, puis votez.'
          : 'Mot secret : le guide connaît le joueur secret et donne un seul mot d’indice à voix haute ; les autres votent parmi quatre noms.';
        return { format: 'roles', entiteId: cible.id, question: questionRoles,
          motSecret: mot, motLeurre: leurre, choixMots: choixMots,
          categorieMot: categorieMot, reponse: mot,
          explication: 'Le mot secret était : ' + mot + '.',
          source: sourceDe(cible) };
      }
    }
    return null;
  }

  function genererUne(code, niveau, rng) {
    var q = genererUneBrute(code, niveau, rng);
    if (q && q.explication && q.explication.length > 240) {
      var morceaux = q.explication.split(', ');
      q.explication = morceaux.length > 4
        ? morceaux.slice(0, 3).join(', ') + '… (' + morceaux.length + ' réponses au total).'
        : q.explication.slice(0, 237) + '…';
    }
    if (q) {
      var qid = /^Q\d+$/;
      if (Array.isArray(q.valides)) q.valides = q.valides.filter(function (x) { return !qid.test(String(x).trim()); });
      if (Array.isArray(q.choix)) q.choix = q.choix.filter(function (x) { return !qid.test(String(x).trim()); });
      if (typeof q.reponse === 'string' && qid.test(q.reponse.trim())) return null;
      if (q.format === 'liste' && (!q.valides || q.valides.length < 3)) return null;
      if (q.question) q.question = q.question.replace(/#[0-9a-fA-F]{6}\b/g, 'couleur du club');
      if (q.indices) q.indices = q.indices.map(function (x) { return String(x).replace(/#[0-9a-fA-F]{6}\b/g, 'couleur du club'); });
    }
    if (q && q.question && q.question.length > 320)
      q.question = q.question.slice(0, 317) + '…';
    return q && TJ ? TJ.nettoyerObjet(q) : q;
  }

  /* ---------- partie locale : état, tours, points, fin, revanche ---------- */
  var MODES = ['solo', 'tour', 'simultane', 'equipes'];
  /* Réglages numériques libres (demande Dawells 2026-12-29 : plus de
     valeurs pré-installées) : manches 1 à 20, chrono 0 = sans chrono
     ou 5 à 120 s. Toute saisie est bornée, jamais rejetée en silence. */
  function bornerManches(valeur, defaut) {
    if (valeur === '' || valeur == null) return defaut || 5;
    var n = Math.round(Number(valeur));
    if (!isFinite(n)) return defaut || 5;
    return Math.max(1, Math.min(20, n));
  }
  function bornerChrono(valeur, defaut) {
    if (valeur === '' || valeur == null) return defaut || 0;
    var n = Math.round(Number(valeur));
    if (!isFinite(n)) return defaut || 0;
    if (n <= 0) return 0;
    return Math.max(5, Math.min(120, n));
  }
  function creerPartie(config) {
    config = config || {};
    var fiche = PAR_CODE[config.code];
    if (!fiche) throw new Error('Code inconnu : ' + config.code);
    if (fiche.statut !== 'local') throw new Error(fiche.code + ' masquée : ' + fiche.raison);
    if (fiche.univers === 'culture') {
      var packsManquants = (fiche.codesSources || []).some(function (c) {
        return !packAC(c[0]); });
      if (packsManquants)
        throw new Error('Les questions ' + fiche.universNom + ' ne sont pas encore ' +
          'chargées sur cet appareil. Reviens à la fiche du jeu pour les charger.');
    } else if ((fiche.code[0] !== 'F' || DATA_F_EXTRA[fiche.code]) && !packAC(fiche.code[0]))
      throw new Error('Les questions ' + fiche.universNom + ' ne sont pas encore ' +
        'chargées sur cet appareil. Reviens à la fiche du jeu pour les charger.');
    var manches = bornerManches(config.manches, 5);
    var niveau = ['facile', 'normal', 'expert'].indexOf(config.niveau) >= 0 ? config.niveau
      : (fiche.univers === 'culture' ? 'facile' : 'normal');
    var mode = MODES.indexOf(config.mode) >= 0 ? config.mode : 'tour';
    var chronoSec = bornerChrono(config.chronoSec, 0);
    var joueurs = (config.joueurs || []).map(function (n) { return String(n).trim().slice(0, 20); }).filter(Boolean);
    /* Spark natif : bots éphémères (jamais sauvés comme humains
       locaux), config.bots = { nom: niveau } ou [{nom, niveau}]. */
    var botsConfig = {};
    (Array.isArray(config.bots) ? config.bots
      : Object.keys(config.bots || {}).map(function (n) {
          return { nom: n, niveau: config.bots[n] }; })
    ).forEach(function (b) {
      if (b && b.nom && ['normal', 'expert', 'dieu'].indexOf(b.niveau) >= 0)
        botsConfig[String(b.nom).trim().slice(0, 20)] = b.niveau;
    });
    var aDesBots = Object.keys(botsConfig).some(function (n) {
      return joueurs.indexOf(n) >= 0; });
    if (mode === 'solo' && aDesBots && joueurs.length > 1) mode = 'tour';
    if (fiche.moteur === 'M20') {
      /* Rôles secrets : participants individuels, vote de tous à chaque
         manche, 3 joueurs minimum (PDF) ; solo/équipes/simultané sans objet. */
      mode = 'tour';
      if (joueurs.length < 3)
        throw new Error('Rôles secrets : il faut au moins 3 joueurs (ajoute-les dans le Mode local ou ajoute 🤖 Spark sur la fiche), chacun reçoit son rôle secret sur le même téléphone.');
      if (joueurs.length > 12) joueurs = joueurs.slice(0, 12);
    }
    if (mode === 'solo' && !joueurs.length) joueurs = ['Solo'];
    if (mode !== 'solo' && joueurs.length < 2)
      throw new Error('Il faut au moins 2 joueurs pour ce mode (ajoute-les dans le Mode local ou ajoute 🤖 Spark sur la fiche).');
    var participants;
    if (mode === 'solo') participants = [{ id: 'p0', nom: joueurs[0], membres: [joueurs[0]] }];
    else if (mode === 'equipes') {
      var eq = [[], []];
      joueurs.forEach(function (n, i) { eq[i % 2].push(n); });
      participants = eq.map(function (membres, i) {
        return { id: 'eq' + i, nom: 'Équipe ' + (i + 1) + ' (' + membres.join(', ') + ')', membres: membres };
      });
    } else participants = joueurs.map(function (n, i) { return { id: 'p' + i, nom: n, membres: [n] }; });
    participants.forEach(function (p) {
      p.score = 0; p.bonnes = 0; p.mauvaises = 0; p.serie = 0; p.meilleureSerie = 0;
      var membresBot = p.membres.filter(function (n) { return botsConfig[n]; });
      p.estBot = membresBot.length > 0 && membresBot.length === p.membres.length;
      p.botMixte = membresBot.length > 0 && !p.estBot;
      p.botNiveau = membresBot.length ? botsConfig[membresBot[0]] : null;
    });

    var rng = rngSeed(config.seed);
    var questions = [], eviter = {};
    for (var m = 0; m < manches; m++) {
      var q = genererManche(fiche.code, niveau, rng, eviter);
      if (!q) throw new Error('Données insuffisantes pour générer la manche ' + (m + 1) + ' de ' + fiche.code + '.');
      eviter[q.entiteId] = 1;
      questions.push(q);
    }
    /* Ordre des tours : solo/simultané = tous à chaque manche (réponses
       secrètes en se passant le téléphone), tour/équipes = un participant
       par manche, à tour de rôle. */
    var tours = [];
    for (var mm = 0; mm < manches; mm++) {
      if (mode === 'simultane' || mode === 'solo' || fiche.moteur === 'M20' ||
          fiche.moteur === 'M11' || fiche.moteur === 'M12' ||
          (fiche.moteur === 'M13' && fiche.code !== 'F065'))
        participants.forEach(function (p) { tours.push({ manche: mm, participantId: p.id }); });
      else tours.push({ manche: mm, participantId: participants[mm % participants.length].id });
    }
    var etat = {
      fiche: fiche, config: { code: fiche.code, manches: manches, niveau: niveau, mode: mode,
        chronoSec: chronoSec, joueurs: joueurs.slice(), seed: config.seed,
        bots: botsConfig },
      participants: participants, questions: questions, tours: tours,
      tourIdx: 0, indicesReveles: 1, fini: false, historique: [], debut: Date.now(),
      utilisesParManche: {}, chaineParManche: {}, votesParManche: {}, elimines: {},
      roleParManche: questions.map(function (q) {
        return q.format === 'roles'
          ? { specialId: participants[Math.floor(rng() * participants.length)].id } : null;
      }),
    };
    function participant(id) { return participants.filter(function (p) { return p.id === id; })[0] || null; }
    function tourActuel() {
      /* Rafale M11 : un participant éliminé saute ses tours restants. */
      while (!etat.fini && tours[etat.tourIdx] && fiche.moteur === 'M11' &&
             mode !== 'solo' && etat.elimines[tours[etat.tourIdx].participantId]) {
        etat.tourIdx++;
        if (etat.tourIdx >= tours.length) etat.fini = true;
      }
      return etat.fini ? null : tours[etat.tourIdx] || null;
    }
    function indicesMax() {
      if (fiche.moteur === 'M14') return 5;
      var q = questions[tourActuel().manche];
      var total = (q.indices || []).length;
      return niveau === 'facile' ? total : niveau === 'expert' ? Math.min(3, total) : Math.min(4, total);
    }
    /* ----- évaluation générique M04–M20 (formats) ----- */
    function formatDe(q) {
      return q.format || (fiche.moteur === 'M01' ? 'nom'
        : fiche.moteur === 'M02' ? 'choix' : 'vrai-faux');
    }
    function resoudreNom(valeur, noms) {
      if (valeur == null) return null;
      var s = norm(valeur);
      if (!s) return null;
      var exact = noms.filter(function (n) { return norm(n) === s; })[0];
      if (exact) return exact;
      var proches = noms.filter(function (n) { return correspondNom(valeur, n, noms); });
      return proches.length === 1 ? proches[0] : null;
    }
    function nomValide(valeur, valides, pool) {
      if (valeur == null) return null;
      var s = norm(valeur);
      var exact = valides.filter(function (n) { return norm(n) === s; })[0];
      if (exact) return exact;
      var proches = valides.filter(function (n) { return correspondNom(valeur, n, pool || valides); });
      return proches.length === 1 ? proches[0] : null;
    }
    function etatChaine(manche, q) {
      if (!etat.chaineParManche[manche]) {
        var utilises = {};
        if (q.depart.type === 'joueur' || q.depart.type === 'club')
          utilises[norm(q.depart.nom)] = 1;
        etat.chaineParManche[manche] = { dernier: q.depart, utilises: utilises,
          attendu: fiche.code === 'F059' ? 'club' : null };
      }
      return etat.chaineParManche[manche];
    }
    function exempleChaine(q, chaine) {
      var joueursPool = poolJoueursTous(), clubsPool = poolClubs(niveau), trouve = null;
      var libre = function (nom) { return !chaine.utilises[norm(nom)]; };
      if (fiche.code === 'F056') {
        trouve = joueursPool.filter(function (j) {
          return clubDe(j).nom === chaine.dernier.club && libre(j.nom); })[0];
        return trouve ? trouve.nom : null;
      }
      if (fiche.code === 'F057') {
        var lies057 = {};
        poolLegendes(2).forEach(function (l) {
          if (l.clubsHistoriques.indexOf(chaine.dernier.nom) < 0) return;
          l.clubsHistoriques.forEach(function (c) {
            if (c !== chaine.dernier.nom && libre(c)) lies057[c] = 1; });
        });
        var candidats057 = Object.keys(lies057);
        var suite057 = function (c) {
          var lies = {};
          poolLegendes(2).forEach(function (l) {
            if (l.clubsHistoriques.indexOf(c) < 0) return;
            l.clubsHistoriques.forEach(function (x) {
              if (x !== c && libre(x)) lies[x] = 1; });
          });
          return Object.keys(lies).length;
        };
        candidats057.sort(function (x, y) { return suite057(y) - suite057(x); });
        trouve = candidats057[0] || null;
        return trouve;
      }
      if (fiche.code === 'F058') {
        var lettre = norm(chaine.dernier.nom).replace(/[^a-z]/g, '').slice(-1);
        var candidats058 = joueursPool.filter(function (j) {
          return norm(j.nom).charAt(0) === lettre && libre(j.nom); });
        trouve = candidats058.filter(function (j) {
          var fin = norm(j.nom).replace(/[^a-z]/g, '').slice(-1);
          return joueursPool.some(function (x) {
            return norm(x.nom).charAt(0) === fin && libre(x.nom) &&
              norm(x.nom) !== norm(j.nom); });
        })[0] || candidats058[0];
        return trouve ? trouve.nom : null;
      }
      if (fiche.code === 'F059') {
        if (chaine.attendu === 'club') {
          trouve = clubsPool.filter(function (c) {
            return c.pays === chaine.dernier.nom && libre(c.nom) &&
              joueursPool.some(function (j) { return clubDe(j).nom === c.nom; });
          })[0];
          return trouve ? trouve.nom : null;
        }
        if (chaine.attendu === 'joueur') {
          trouve = joueursPool.filter(function (j) {
            return clubDe(j).nom === chaine.dernier.nom && libre(j.nom); })[0];
          return trouve ? trouve.nom : null;
        }
        return chaine.dernier.nationalite || null;
      }
      if (fiche.code === 'F060') {
        trouve = joueursPool.filter(function (j) {
          return j.club === q.depart.clubAId && j.nationalite === q.depart.paysB &&
            q.depart.nomsExclus.indexOf(j.nom) < 0 && libre(j.nom); })[0];
        return trouve ? trouve.nom : null;
      }
      return null;
    }
    function validerChaine(q, chaine, valeur) {
      var joueursPool = poolJoueursTous(), clubsPool = poolClubs(niveau);
      var canonique = null, entite = null;
      if (fiche.code === 'F059' && chaine.attendu === 'pays') {
        canonique = resoudreNom(valeur, Object.keys(DRAPEAUX).concat(
          joueursPool.map(function (j) { return j.nationalite; })));
        if (!canonique || norm(canonique) !== norm(chaine.dernier.nationalite)) return null;
        return { type: 'pays', nom: canonique };
      }
      if (fiche.code === 'F057' || (fiche.code === 'F059' && chaine.attendu === 'club')) {
        var nomsClubs = fiche.code === 'F057' ? nomsPool('F057')
          : clubsPool.map(function (c) { return c.nom; });
        canonique = resoudreNom(valeur, nomsClubs);
        if (!canonique || chaine.utilises[norm(canonique)]) return null;
        if (fiche.code === 'F057') {
          var lie = poolLegendes(2).some(function (l) {
            return l.clubsHistoriques.indexOf(chaine.dernier.nom) >= 0 &&
              l.clubsHistoriques.indexOf(canonique) >= 0;
          });
          if (!lie) return null;
          return { type: 'club', nom: canonique };
        }
        var club = clubsPool.filter(function (c) { return c.nom === canonique; })[0];
        if (!club || club.pays !== chaine.dernier.nom) return null;
        if (!joueursPool.some(function (j) { return clubDe(j).nom === club.nom; }))
          return null; /* club sans joueur dans la bibliothèque : chaîne bloquée */
        return { type: 'club', nom: club.nom };
      }
      canonique = resoudreNom(valeur, joueursPool.map(function (j) { return j.nom; }));
      if (!canonique || chaine.utilises[norm(canonique)]) return null;
      var joueur = joueursPool.filter(function (j) { return j.nom === canonique; })[0];
      if (!joueur) return null;
      entite = { type: 'joueur', nom: joueur.nom, club: clubDe(joueur).nom,
        nationalite: joueur.nationalite };
      if (fiche.code === 'F056' && entite.club !== chaine.dernier.club) return null;
      if (fiche.code === 'F058') {
        var lettre = norm(chaine.dernier.nom).replace(/[^a-z]/g, '').slice(-1);
        if (norm(joueur.nom).charAt(0) !== lettre) return null;
      }
      if (fiche.code === 'F059' && entite.club !== chaine.dernier.nom) return null;
      if (fiche.code === 'F060' && (joueur.club !== q.depart.clubAId ||
          joueur.nationalite !== q.depart.paysB ||
          q.depart.nomsExclus.indexOf(joueur.nom) >= 0)) return null;
      return entite;
    }
    function evaluer(q, t, p, valeur, opts) {
      var format = formatDe(q);
      var bonus = bonusRapidite(opts.tempsRestantMs, chronoSec);
      var rapide = bonus ? '100 + ' + bonus + ' de rapidité' : '100 pts';
      if (fiche.moteur === 'M01') {
        var poolM01 = nomsPool(fiche.code);
        var okM01 = valeur != null && String(valeur).trim() !== '' &&
          (q.valides || [q.reponse]).some(function (v) {
            return String(valeur).trim() === String(v).trim() ||
              correspondNom(valeur, v, poolM01.length ? poolM01 : (q.valides || []));
          });
        return { correct: okM01, points: okM01 ? pointsM01(etat.indicesReveles) : 0,
          detail: okM01 ? pointsM01(etat.indicesReveles) + ' pts (' + etat.indicesReveles + ' indice(s))' : '0 pt',
          explication: q.explication || ('C’était : ' + q.reponse + '.') };
      }
      if (fiche.moteur === 'M02') {
        var okM02 = valeur != null && norm(valeur) === norm(q.reponse);
        return { correct: okM02, points: pointsM02(okM02, opts.tempsRestantMs, chronoSec),
          detail: okM02 ? rapide : '0 pt', explication: q.explication };
      }
      if (fiche.moteur === 'M03') {
        var okM03 = valeur != null && norm(valeur) === norm(q.reponse);
        var serieAvant = p.serie;
        return { correct: okM03,
          points: pointsM03(okM03, opts.tempsRestantMs, chronoSec, serieAvant),
          detail: okM03 ? '(100 + ' + bonus + ') × ' +
            multiplicateurSerie(serieAvant).toFixed(2).replace('.', ',') +
            ' (série ' + serieAvant + ')' : '0 pt, série remise à zéro',
          explication: q.explication };
      }
      switch (format) {
        case 'choix': case 'audio': {
          var okChoix = valeur != null && norm(valeur) === norm(q.reponse);
          return { correct: okChoix, points: pointsChoix(okChoix, opts.tempsRestantMs, chronoSec),
            detail: okChoix ? rapide : '0 pt', explication: q.explication };
        }
        case 'image': {
          var okImage = valeur != null && norm(valeur) === norm(q.reponse);
          return { correct: okImage,
            points: okImage ? pointsImage(etat.indicesReveles) : 0,
            detail: okImage ? pointsImage(etat.indicesReveles) + ' pts (étape de dévoilement ' +
              etat.indicesReveles + '/5)' : '0 pt',
            explication: q.explication };
        }
        case 'nombre': {
          var nombre = valeur == null ? NaN
            : Number(String(valeur).replace(/\s/g, '').replace(',', '.'));
          var ptsNombre = pointsNombre(nombre, q.valeur);
          var ecart = isFinite(nombre) && q.valeur
            ? Math.round(Math.abs(nombre - q.valeur) / q.valeur * 1000) / 10 : null;
          return { correct: ptsNombre >= 50, points: ptsNombre,
            detail: ptsNombre + ' pts' + (ecart != null ? ' (écart de ' +
              String(ecart).replace('.', ',') + ' %)' : ' (aucun nombre valide)'),
            explication: q.explication };
        }
        case 'nom': {
          var canoniqueNom = nomValide(valeur, q.valides || [], nomsPool(fiche.code));
          var utilises = etat.utilisesParManche[t.manche] ||
            (etat.utilisesParManche[t.manche] = {});
          var repete = q.rafale && canoniqueNom && utilises[norm(canoniqueNom)];
          var okNom = !!canoniqueNom && !repete;
          if (okNom && q.rafale) utilises[norm(canoniqueNom)] = 1;
          return { correct: okNom, points: okNom ? 100 + bonus : 0,
            detail: okNom ? rapide : repete ? '0 pt, nom déjà donné dans cette manche' : '0 pt, nom non valide ici',
            explication: q.explication };
        }
        case 'chaine': {
          var chaine = etatChaine(t.manche, q);
          var entite = validerChaine(q, chaine, valeur);
          if (entite) {
            chaine.utilises[norm(entite.nom)] = 1;
            chaine.dernier = entite;
            if (fiche.code === 'F059')
              chaine.attendu = entite.type === 'club' ? 'joueur'
                : entite.type === 'joueur' ? 'pays' : 'club';
          }
          return { correct: !!entite, points: entite ? 100 + bonus : 0,
            detail: entite ? rapide + ' — chaîne : ' + entite.nom : '0 pt, lien non vérifié ou répétition',
            explication: q.explication };
        }
        case 'ordre': {
          var soumis = Array.isArray(valeur) ? valeur.map(String) : [];
          var positions = q.ordre.filter(function (nom, idx) {
            return norm(soumis[idx] || '') === norm(nom); }).length;
          var exactOrdre = positions === q.ordre.length && soumis.length === q.ordre.length;
          var ptsOrdre = exactOrdre ? 100 + bonus
            : Math.round(100 * positions / q.ordre.length);
          return { correct: exactOrdre, points: ptsOrdre,
            detail: ptsOrdre + ' pts (' + positions + '/' + q.ordre.length + ' positions exactes)',
            explication: mode === 'simultane'
              ? 'Ordre vérifié dans la bibliothèque ; révélé à la fin de la manche pour ne pas aider les suivants.'
              : q.explication };
        }
        case 'blind': {
          var soumisBlind = Array.isArray(valeur) ? valeur.map(String) : [];
          var pos = {};
          soumisBlind.forEach(function (nom, idx) { pos[norm(nom)] = idx; });
          var pairesOk = 0, pairesTotal = 0;
          for (var i1 = 0; i1 < q.ordre.length; i1++)
            for (var i2 = i1 + 1; i2 < q.ordre.length; i2++) {
              pairesTotal++;
              if (pos[norm(q.ordre[i1])] != null && pos[norm(q.ordre[i2])] != null &&
                  pos[norm(q.ordre[i1])] < pos[norm(q.ordre[i2])]) pairesOk++;
            }
          var exactBlind = pairesOk === pairesTotal && soumisBlind.length === q.ordre.length;
          var ptsBlind = exactBlind ? 100 + bonus : Math.round(100 * pairesOk / pairesTotal);
          return { correct: exactBlind, points: ptsBlind,
            detail: ptsBlind + ' pts (' + pairesOk + '/' + pairesTotal + ' paires dans le bon ordre relatif)',
            explication: mode === 'simultane'
              ? 'Classement vérifié dans la bibliothèque ; révélé à la fin de la manche pour ne pas aider les suivants.'
              : q.explication };
        }
        case 'liste': {
          var proposes = Array.isArray(valeur) ? valeur : [];
          var trouves = {}, nbTrouves = 0;
          proposes.forEach(function (v) {
            var poolListe = nomsPool(fiche.code);
            var c = nomValide(v, q.valides, poolListe.length ? poolListe : q.valides);
            if (c && !trouves[norm(c)]) { trouves[norm(c)] = 1; nbTrouves++; }
          });
          return { correct: nbTrouves >= Math.ceil(q.cible / 2),
            points: nbTrouves * 15,
            detail: nbTrouves * 15 + ' pts (' + nbTrouves + '/' + q.cible + ' éléments du top retrouvés)',
            explication: mode === 'simultane'
              ? 'Top vérifié dans la bibliothèque ; liste révélée à la fin de la manche pour ne pas aider les suivants.'
              : q.explication };
        }
        case 'paires': {
          var soumises = Array.isArray(valeur) ? valeur
            : (valeur && Array.isArray(valeur.paires) ? valeur.paires : []);
          var erreurs = valeur && !Array.isArray(valeur) ? Number(valeur.erreurs) || 0 : 0;
          var clePaire = function (pr) {
            return [norm(pr[0]), norm(pr[1])].sort().join('|'); };
          var attendues = {};
          q.paires.forEach(function (pr) { attendues[clePaire(pr)] = 1; });
          var vues = {}, nbPaires = 0;
          soumises.forEach(function (pr) {
            if (!Array.isArray(pr) || pr.length < 2) return;
            var k = clePaire(pr);
            if (attendues[k] && !vues[k]) { vues[k] = 1; nbPaires++; }
          });
          var ptsPaires = Math.max(0, nbPaires * 25 - erreurs * 5);
          return { correct: nbPaires === q.paires.length, points: ptsPaires,
            detail: ptsPaires + ' pts (' + nbPaires + '/' + q.paires.length +
              ' paires, ' + erreurs + ' erreur(s))',
            explication: q.explication };
        }
        case 'petit-bac': {
          var reponsesBac = Array.isArray(valeur) ? valeur : [];
          var validesBac = 0;
          q.champs.forEach(function (ch, idx) {
            if (nomValide(reponsesBac[idx], ch.valides, ch.valides)) validesBac++;
          });
          return { correct: validesBac === q.champs.length, points: validesBac * 25,
            detail: validesBac * 25 + ' pts (' + validesBac + '/' + q.champs.length + ' catégories valides)',
            explication: q.explication };
        }
        case 'draft': {
          var nomsDraft = Array.isArray(valeur) ? valeur
            : (valeur && Array.isArray(valeur.noms) ? valeur.noms : []);
          var choisis = [], vusDraft = {};
          nomsDraft.forEach(function (nom) {
            var prop = q.propositions.filter(function (x) {
              return norm(x.nom) === norm(nom); })[0];
            if (prop && !vusDraft[norm(prop.nom)]) { vusDraft[norm(prop.nom)] = 1; choisis.push(prop); }
          });
          var lignesDraft = {};
          choisis.forEach(function (x) { lignesDraft[x.ligne] = 1; });
          var coutTotal = choisis.reduce(function (tt, x) { return tt + x.cout; }, 0);
          var sommeForce = choisis.reduce(function (tt, x) { return tt + x.force; }, 0);
          var probleme = null;
          var lignesReq = q.lignesRequises && q.lignesRequises.length
            ? q.lignesRequises : (q.propositions.some(function (x) {
                return x.ligne === 'Gardiens'; })
              ? ['Gardiens', 'Défense', 'Milieu', 'Attaque'] : []);
          if (choisis.length !== 5) probleme = 'il faut exactement 5 choix';
          else if (lignesReq.some(function (l) { return !lignesDraft[l]; }))
            probleme = 'il faut un choix par poste : ' + lignesReq.join(', ');
          else if (q.regleRoles && Object.keys(q.regleRoles).some(function (r) {
              return choisis.filter(function (x) { return x.role === r; }).length
                < q.regleRoles[r]; }))
            probleme = 'il faut au moins 2 principaux et 2 secondaires';
          else if (q.budget && coutTotal > q.budget)
            probleme = 'budget dépassé (' + coutTotal + '/' + q.budget + ')';
          else if (q.liensRequis) {
            var parClub = groupesPar(choisis, function (x) { return x.club; });
            var parPays = groupesPar(choisis, function (x) { return x.nationalite; });
            var maxGroupe = Math.max.apply(null, [0].concat(
              Object.keys(parClub).map(function (k) { return parClub[k].length; }),
              Object.keys(parPays).map(function (k) { return parPays[k].length; })));
            var parSaga = {};
            choisis.forEach(function (x) { (x.sagas || []).forEach(function (sg) {
              parSaga[sg] = (parSaga[sg] || 0) + 1; }); });
            Object.keys(parSaga).forEach(function (sg) {
              if (parSaga[sg] > maxGroupe) maxGroupe = parSaga[sg]; });
            if (maxGroupe < 3) probleme = 'au moins trois choix doivent partager un lien vérifié';
          }
          if (probleme)
            return { correct: false, points: 0, detail: '0 pt, draft invalide : ' + probleme,
              explication: q.explication };
          var liens = 0;
          for (var d1 = 0; d1 < choisis.length; d1++)
            for (var d2 = d1 + 1; d2 < choisis.length; d2++)
              if (choisis[d1].club === choisis[d2].club ||
                  choisis[d1].nationalite === choisis[d2].nationalite) liens++;
          var bonusLiens = Math.min(20, liens * 5);
          if (q.forceAdversaire != null) {
            var marge = Math.round((sommeForce - q.forceAdversaire) * 10) / 10;
            var ptsDuel = marge > 0 ? 100 + Math.min(50, Math.round(marge * 20))
              : marge === 0 ? 50 : 25;
            return { correct: marge > 0, points: ptsDuel,
              detail: ptsDuel + ' pts (force étiquetée de ton cinq : ' +
                String(Math.round(sommeForce * 10) / 10).replace('.', ',') +
                ' contre ' + String(q.forceAdversaire).replace('.', ',') +
                ' pour l’équipe tirée au sort)',
              explication: q.explication };
          }
          var forceMaxProp = Math.max.apply(null, q.propositions.map(function (x) { return x.force || 0; }).concat([1]));
          var ptsDraft = Math.round(100 * sommeForce / (5 * forceMaxProp)) + bonusLiens;
          return { correct: true, points: ptsDraft,
            detail: ptsDraft + ' pts (force étiquetée totale ' +
              String(Math.round(sommeForce * 10) / 10).replace('.', ',') +
              ' × 4 + ' + bonusLiens + ' de liens' +
              (q.budget ? ', coût ' + coutTotal + '/' + q.budget : '') + ')',
            explication: q.explication };
        }
        case 'encheres': {
          var mise = valeur && typeof valeur === 'object' ? Number(valeur.mise)
            : Number(String(valeur == null ? '' : valeur).replace(',', '.'));
          if (!isFinite(mise)) mise = 0;
          mise = Math.max(0, Math.min(q.miseMax, Math.round(mise)));
          var gagne = mise >= q.seuil;
          var ptsEnchere = gagne ? Math.max(0, Math.round(Math.min(100, q.star.force > 20 ? q.star.force : q.star.force * 10) * 1.5) - mise) : 0;
          return { correct: gagne, points: ptsEnchere,
            detail: gagne ? ptsEnchere + ' pts (mise ' + mise + ' ≥ coût caché ' + q.seuil +
                ', force étiquetée ' + String(q.star.force).replace('.', ',') + ', points rapportés à 150 − mise)'
              : '0 pt (mise ' + mise + ' < coût caché ' + q.seuil + ')',
            explication: q.explication };
        }
      }
      return { correct: false, points: 0, detail: '0 pt', explication: q.explication || '' };
    }
    function secretPour(q, manche, p) {
      var special = etat.roleParManche[manche] &&
        etat.roleParManche[manche].specialId === p.id;
      if (fiche.code.slice(1) === '100')
        return special
          ? { role: 'guide', texte: 'Tu es le guide. Mot secret : ' + q.motSecret +
              '. Donne un seul mot d’indice à voix haute, sans le dire.' }
          : { role: 'devineur', texte: 'Écoute le mot d’indice du guide, puis vote pour le mot secret parmi les choix.' };
      if (fiche.code.slice(1) === '099')
        return special
          ? { role: 'fantome', texte: 'Fantôme : tu ne connais pas le mot secret, aucun indice. Bluffe et vote.' }
          : { role: 'joueur', texte: 'Mot secret : ' + q.motSecret + '. Ne le montre pas, démasque le fantôme.' };
      if (fiche.code.slice(1) === '098' && q.motLeurre)
        return { role: special ? 'undercover' : 'joueur',
          texte: 'Ton mot secret : ' + (special ? q.motLeurre : q.motSecret) +
            '. Ne le montre pas ; un joueur a un mot proche mais différent.' };
      return special
        ? { role: 'imposteur', texte: 'Tu es l’imposteur : tu ne connais pas le mot secret. Bluffe et vote.' }
        : { role: 'joueur', texte: 'Mot secret : ' + q.motSecret + '. Ne le montre pas, démasque l’imposteur.' };
    }
    function distribuerVotes(q, manche) {
      var votes = etat.votesParManche[manche] || {};
      var special = participant(etat.roleParManche[manche].specialId);
      var resultats = {};
      if (fiche.code.slice(1) === '100') {
        var devineurs = participants.filter(function (x) { return x.id !== special.id; });
        var bonnesVotes = devineurs.filter(function (x) {
          return norm(votes[x.id] || '') === norm(q.motSecret); }).length;
        var majorite = bonnesVotes * 2 > devineurs.length;
        participants.forEach(function (x) {
          if (x.id === special.id)
            resultats[x.id] = { correct: majorite, points: majorite ? 100 : 0 };
          else {
            var ok = norm(votes[x.id] || '') === norm(q.motSecret);
            resultats[x.id] = { correct: ok, points: ok ? (majorite ? 100 : 50) : 0 };
          }
        });
        return { resultats: resultats,
          detail: (majorite ? 'Majorité trouvée' : 'Majorité ratée') +
            ' (' + bonnesVotes + '/' + devineurs.length + ' devineurs), guide : ' + special.nom + '.' };
      }
      var comptes = {};
      participants.forEach(function (x) {
        var v = votes[x.id];
        if (v) comptes[norm(v)] = (comptes[norm(v)] || 0) + 1;
      });
      var maxVotes = Math.max.apply(null, [0].concat(Object.keys(comptes).map(function (k) {
        return comptes[k]; })));
      var enTete = participants.filter(function (x) {
        return comptes[norm(x.nom)] === maxVotes && maxVotes > 0; });
      var elimine = enTete.length === 1 ? enTete[0] : null;
      var demasque = !!elimine && elimine.id === special.id;
      var roleNom = fiche.code.slice(1) === '098' ? 'undercover'
        : fiche.code.slice(1) === '099' ? 'fantôme' : 'imposteur';
      participants.forEach(function (x) {
        if (x.id === special.id)
          resultats[x.id] = { correct: !demasque, points: demasque ? 0 : 150 };
        else {
          var vise = norm(votes[x.id] || '') === norm(special.nom);
          resultats[x.id] = { correct: vise, points: demasque ? 100 : vise ? 25 : 0 };
        }
      });
      return { resultats: resultats,
        detail: 'Le ' + roleNom + ' était ' + special.nom + ' ; ' +
          (demasque ? 'démasqué par le vote.' : elimine
            ? 'le vote a éliminé ' + elimine.nom + ', le ' + roleNom + ' survit.'
            : 'vote partagé, personne n’est éliminé, le ' + roleNom + ' survit.') };
    }
    var api = {
      etat: etat,
      actuel: function () {
        var t = tourActuel(); if (!t) return null;
        var q = questions[t.manche], p = participant(t.participantId);
        var format = formatDe(q);
        var chaine = format === 'chaine' ? etatChaine(t.manche, q) : null;
        var utilises = etat.utilisesParManche[t.manche] || {};
        var exemple = null;
        if (format === 'chaine') exemple = exempleChaine(q, chaine);
        else if (format === 'nom' && q.valides)
          exemple = q.valides.filter(function (n) { return !utilises[norm(n)]; })[0] || null;
        else if (format === 'draft') exemple = q.exemple;
        else if (format === 'encheres') exemple = q.miseMax;
        else if (format === 'petit-bac')
          exemple = q.champs.map(function (ch) { return ch.valides[0]; });
        else if (format === 'liste') exemple = q.valides.slice();
        else if (format === 'paires') exemple = q.paires;
        else if (format === 'ordre' || format === 'blind') exemple = q.ordre.slice();
        else if (format === 'nombre') exemple = q.valeur;
        else if (format === 'roles')
          exemple = fiche.code.slice(1) === '100' ? q.motSecret
            : participant(etat.roleParManche[t.manche].specialId).nom;
        else exemple = q.reponse;
        return { manche: t.manche + 1, totalManches: manches, participant: p,
          format: format, question: q.question, choix: q.choix || null,
          elements: q.elements || null, propositions: q.propositions || null,
          champs: q.champs ? q.champs.map(function (ch) {
            return { cle: ch.cle, label: ch.label }; }) : null,
          depart: q.depart || null, regle: q.regle || null,
          chaineDernier: chaine ? chaine.dernier : null,
          attendu: chaine ? chaine.attendu : null,
          cible: q.cible || null, erreursMax: q.erreursMax || null,
          budget: q.budget || null, liensRequis: !!q.liensRequis,
          star: q.star || null, miseMax: q.miseMax || null,
          image: q.image ? { categorie: q.image.categorie,
            ressourceId: q.image.ressourceId, joueurId: q.image.joueurId || null, etape: etat.indicesReveles,
            src: q.imageAC ? q.imageAC.src : null,
            transform: q.image.transform || 'floue',
            licence: q.imageAC ? q.imageAC.licence : null } : null,
          imageRevelation: q.imageAC || null,
          secret: format === 'roles' ? secretPour(q, t.manche, p) : null,
          voteOptions: format === 'roles'
            ? (q.choixMots && q.choixMots.length ? q.choixMots.slice()
              : participants.filter(function (x) { return x.id !== p.id; })
                  .map(function (x) { return x.nom; }))
            : null,
          indices: (q.indices || []).slice(0, etat.indicesReveles),
          indicesReveles: etat.indicesReveles,
          indicesRestants: (fiche.moteur === 'M01' || fiche.moteur === 'M14')
            ? Math.max(0, indicesMax() - etat.indicesReveles) : 0,
          pointsSiReponse: fiche.moteur === 'M01' ? pointsM01(etat.indicesReveles)
            : fiche.moteur === 'M14' ? pointsImage(etat.indicesReveles) : null,
          serie: p.serie, multiplicateur: multiplicateurSerie(p.serie),
          _reponse: q.reponse, _question: q, _exempleValide: exemple };
      },
      revelerIndice: function (participantId) {
        var t = tourActuel();
        if (!t) return { ok: false, raison: 'partie terminée' };
        if (participantId !== t.participantId) return { ok: false, raison: 'pas ton tour' };
        if (fiche.moteur !== 'M01' && fiche.moteur !== 'M14')
          return { ok: false, raison: 'pas d’indices ni de dévoilement dans ce moteur' };
        if (etat.indicesReveles >= indicesMax())
          return { ok: false, raison: fiche.moteur === 'M14'
            ? 'image entièrement dévoilée' : 'plus d’indice disponible à ce niveau' };
        etat.indicesReveles++;
        return { ok: true, indicesReveles: etat.indicesReveles,
          pointsSiReponse: fiche.moteur === 'M14'
            ? pointsImage(etat.indicesReveles) : pointsM01(etat.indicesReveles) };
      },
      repondre: function (participantId, valeur, opts) {
        opts = opts || {};
        var t = tourActuel();
        if (!t) return { ok: false, raison: 'partie terminée' };
        if (participantId !== t.participantId) return { ok: false, raison: 'pas ton tour' };
        var q = questions[t.manche], p = participant(t.participantId);
        var valeurTexte = valeur == null ? null
          : (typeof valeur === 'object' ? JSON.stringify(valeur) : String(valeur));

        /* M20 : vote secret de chacun, points distribués quand tous ont voté. */
        if (formatDe(q) === 'roles') {
          var votes = etat.votesParManche[t.manche] ||
            (etat.votesParManche[t.manche] = {});
          votes[p.id] = valeur == null ? null : String(valeur);
          var tousVotes = participants.every(function (x) {
            return Object.prototype.hasOwnProperty.call(votes, x.id); });
          var entreeVote = { manche: t.manche + 1, participantId: p.id, participant: p.nom,
            valeur: valeurTexte, correct: false, points: 0,
            detail: 'Vote enregistré.', reponse: null,
            explication: 'Vote secret enregistré ; verdict quand tout le monde a voté.',
            source: q.source || null, indicesReveles: etat.indicesReveles };
          etat.historique.push(entreeVote);
          etat.tourIdx++;
          etat.indicesReveles = 1;
          if (etat.tourIdx >= tours.length) etat.fini = true;
          if (!tousVotes)
            return { ok: true, correct: false, points: 0, detail: entreeVote.detail,
              reponse: null, explication: entreeVote.explication, source: entreeVote.source,
              fini: etat.fini, voteEnregistre: true,
              prochain: tourActuel() ? participant(tourActuel().participantId) : null };
          var distribution = distribuerVotes(q, t.manche);
          participants.forEach(function (x) {
            var r = distribution.resultats[x.id];
            x.score += r.points;
            if (r.correct) { x.bonnes++; x.serie++; x.meilleureSerie = Math.max(x.meilleureSerie, x.serie); }
            else { x.mauvaises++; x.serie = 0; }
            etat.historique.forEach(function (h) {
              if (h.manche === t.manche + 1 && h.participantId === x.id) {
                h.correct = r.correct; h.points = r.points;
                h.detail = distribution.detail; h.reponse = q.reponse;
                h.explication = q.explication + ' ' + distribution.detail;
              }
            });
          });
          var monResultat = distribution.resultats[p.id];
          return { ok: true, correct: monResultat.correct, points: monResultat.points,
            detail: distribution.detail, reponse: q.reponse,
            explication: q.explication + ' ' + distribution.detail,
            source: q.source || null, fini: etat.fini, voteEnregistre: true,
            prochain: tourActuel() ? participant(tourActuel().participantId) : null };
        }

        var verdict = evaluer(q, t, p, valeur, opts);
        var correct = verdict.correct, points = verdict.points, detail = verdict.detail;
        if (fiche.moteur === 'M11' && !correct && mode !== 'solo') {
          etat.elimines[p.id] = true;
          detail += ' Éliminé de la partie (rafale).';
        }
        p.score += points;
        if (correct) { p.bonnes++; p.serie++; p.meilleureSerie = Math.max(p.meilleureSerie, p.serie); }
        else { p.mauvaises++; p.serie = 0; }
        var entree = { manche: t.manche + 1, participantId: p.id, participant: p.nom,
          valeur: valeurTexte, correct: correct, points: points,
          detail: detail, reponse: q.reponse,
          explication: verdict.explication || ('C’était : ' + q.reponse + '.'),
          source: q.source || null, indicesReveles: etat.indicesReveles };
        etat.historique.push(entree);
        etat.tourIdx++;
        etat.indicesReveles = 1;
        if (etat.tourIdx >= tours.length) etat.fini = true;
        return { ok: true, correct: correct, points: points, detail: detail, reponse: q.reponse,
          explication: entree.explication, source: entree.source, fini: etat.fini,
          imageRevelation: q.imageAC || null,
          prochain: tourActuel() ? participant(tourActuel().participantId) : null };
      },
      classement: function () {
        var tries = participants.slice().sort(function (a, b) {
          return b.score - a.score || b.bonnes - a.bonnes || a.nom.localeCompare(b.nom);
        });
        var rang = 0, precedent = null;
        return tries.map(function (p, i) {
          if (precedent === null || p.score !== precedent) rang = i + 1;
          precedent = p.score;
          return { rang: rang, id: p.id, pseudo: p.nom, membres: p.membres.slice(),
            estBot: !!p.estBot, botNiveau: p.botNiveau || null,
            score: p.score, bonnes: p.bonnes, mauvaises: p.mauvaises, meilleureSerie: p.meilleureSerie };
        });
      },
      resultat: function () {
        var cl = api.classement();
        var egalite = cl.length > 1 && cl[0].score === cl[1].score;
        return { code: fiche.code,
          jeuNom: fiche.univers === 'culture' ? fiche.nom : fiche.code + ' · ' + fiche.nom,
          univers: fiche.univers,
          mode: mode, niveau: niveau, manches: manches, egalite: egalite,
          vainqueur: egalite ? null : cl[0], classement: cl,
          dureeMs: Date.now() - etat.debut, historique: etat.historique.slice() };
      },
      revanche: function (seed) {
        return creerPartie({ code: fiche.code, manches: manches, niveau: niveau, mode: mode,
          chronoSec: chronoSec, joueurs: joueurs.slice(), bots: botsConfig,
          seed: seed == null ? String(Date.now()) + '-' + Math.random() : seed });
      },
    };
    return api;
  }

  /* ---------- Spark natif catalogue (M01–M20, Stade + Pop) ----------
     Produit une action valide du moteur local pour le participant bot.
     Précision/délai viennent de bot-superi.js ; sans lui, repli sobre
     (le bot ne doit jamais bloquer la partie). */
  function botSuperI() { return global.EMOVIE_BOT_SUPERI || null; }
  function actionSuperICatalogue(actuel, fiche, niveauBot, rng) {
    var BOT = botSuperI();
    var hasard = typeof rng === 'function' ? rng : Math.random;
    var sait = BOT ? BOT.sait(niveauBot, hasard) : hasard() < 0.68;
    var q = actuel._question || {};
    var exemple = actuel._exempleValide;
    var format = actuel.format;
    var reveler = 0;
    if (fiche.moteur === 'M01' || fiche.moteur === 'M14') {
      var restants = actuel.indicesRestants || 0;
      reveler = sait
        ? (niveauBot === 'normal' && hasard() < 0.3 ? 1 : 0)
        : (niveauBot === 'dieu' ? 0 : niveauBot === 'expert' ? 1 : 2);
      reveler = Math.min(restants, reveler);
    }
    function auHasard(liste) {
      return liste && liste.length
        ? liste[Math.floor(hasard() * liste.length)] : null;
    }
    function mauvaisNom() {
      var valides = {};
      (q.valides || []).concat([q.reponse]).forEach(function (v) {
        if (v != null) valides[norm(v)] = 1; });
      var pool = nomsPool(fiche.code).filter(function (n) {
        return !valides[norm(n)]; });
      return auHasard(pool);
    }
    function permuter(ordre, nb) {
      var out = ordre.slice();
      for (var i = 0; i < nb && out.length > 1; i++) {
        var k = Math.floor(hasard() * (out.length - 1));
        var x = out[k]; out[k] = out[k + 1]; out[k + 1] = x;
      }
      return out;
    }
    var valeur;
    if (format === 'roles') {
      var options = actuel.voteOptions || [];
      var role = actuel.secret && actuel.secret.role;
      if (role === 'guide') {
        var mot = q.motSecret || exemple || '';
        return { valeur: mot, reveler: 0,
          indiceGuide: 'Ça commence par « ' +
            String(mot).charAt(0).toUpperCase() + ' »' +
            (q.categorieMot ? ' (' + q.categorieMot + ')' : '') + '.' };
      }
      if (role === 'imposteur' || role === 'fantome' || role === 'undercover') {
        /* Le bot spécial ne connaît pas la cible : bluff, vote plausible. */
        valeur = auHasard(options);
      } else if (sait && options.indexOf(exemple) >= 0) valeur = exemple;
      else valeur = auHasard(options.filter(function (o) {
        return norm(o) !== norm(exemple); })) || auHasard(options);
      return { valeur: valeur, reveler: 0 };
    }
    if (format === 'choix' || format === 'audio' || format === 'image' ||
        fiche.moteur === 'M02' || fiche.moteur === 'M03') {
      var choixListe = actuel.choix && actuel.choix.length
        ? actuel.choix : ['vrai', 'faux'];
      var idxBon = choixListe.findIndex(function (c) {
        return norm(c) === norm(exemple); });
      if (idxBon < 0) idxBon = 0;
      var idx = BOT ? BOT.choisir(niveauBot, choixListe.length, idxBon, hasard)
        : (sait ? idxBon : Math.floor(hasard() * choixListe.length));
      return { valeur: choixListe[idx], reveler: reveler };
    }
    switch (format) {
      case 'nombre':
        valeur = BOT ? BOT.estimer(niveauBot, Number(exemple), hasard)
          : Number(exemple);
        break;
      case 'nom': case 'chaine':
        valeur = sait ? exemple : (mauvaisNom() || null);
        if (!valeur && sait) valeur = exemple;
        break;
      case 'ordre': case 'blind': {
        var ordre = Array.isArray(exemple) ? exemple : (actuel.elements || []);
        valeur = sait ? ordre.slice()
          : permuter(ordre, niveauBot === 'normal' ? 2 : 1);
        break;
      }
      case 'liste': {
        var tous = Array.isArray(exemple) ? exemple : [];
        var cible = actuel.cible || tous.length;
        var part = sait ? 1 : niveauBot === 'expert' ? 0.8
          : niveauBot === 'dieu' ? 0.95 : 0.55;
        var nb = Math.max(1, Math.min(cible, Math.round(cible * part)));
        valeur = melanger(tous, hasard).slice(0, nb);
        break;
      }
      case 'paires': {
        var paires = Array.isArray(exemple) ? exemple : [];
        var gardees = sait ? paires.length
          : Math.max(1, Math.round(paires.length *
              (niveauBot === 'expert' ? 0.85 : 0.6)));
        valeur = { paires: melanger(paires, hasard).slice(0, gardees),
          erreurs: sait ? 0 : (niveauBot === 'normal' ? 2 : 1) };
        break;
      }
      case 'petit-bac': {
        var champs = Array.isArray(exemple) ? exemple : [];
        valeur = champs.map(function (v) {
          return (BOT ? BOT.sait(niveauBot, hasard) : hasard() < 0.68)
            ? v : ''; });
        break;
      }
      case 'draft': {
        var props = actuel.propositions || q.propositions || [];
        var candidats = [];
        var lignesReq = q.lignesRequises && q.lignesRequises.length
          ? q.lignesRequises
          : (props.some(function (x) { return x.ligne === 'Gardiens'; })
            ? ['Gardiens', 'Défense', 'Milieu', 'Attaque'] : []);
        var combine = function (debut, choisis) {
          if (choisis.length === 5) {
            var lignes = {}, cout = 0, force = 0;
            choisis.forEach(function (x) {
              lignes[x.ligne] = 1; cout += x.cout || 0; force += x.force || 0; });
            if (lignesReq.some(function (l) { return !lignes[l]; })) return;
            if (q.budget && cout > q.budget) return;
            if (q.regleRoles && Object.keys(q.regleRoles).some(function (r) {
              return choisis.filter(function (x) {
                return x.role === r; }).length < q.regleRoles[r]; })) return;
            var liens = 0;
            for (var a = 0; a < 5; a++) for (var b = a + 1; b < 5; b++)
              if ((choisis[a].club && choisis[a].club === choisis[b].club) ||
                  (choisis[a].nationalite &&
                   choisis[a].nationalite === choisis[b].nationalite) ||
                  (choisis[a].sagas || []).some(function (s) {
                    return (choisis[b].sagas || []).indexOf(s) >= 0; })) liens++;
            if (q.liensRequis) {
              var groupes = {};
              choisis.forEach(function (x) {
                [x.club, x.nationalite].concat(x.sagas || []).forEach(
                  function (g) { if (g) groupes[g] = (groupes[g] || 0) + 1; });
              });
              if (Math.max.apply(null, [0].concat(
                  Object.values(groupes))) < 3) return;
            }
            candidats.push({ noms: choisis.map(function (x) { return x.nom; }),
              score: force * 10 + liens * 5 - cout * 0.02 });
            return;
          }
          for (var i = debut; i < props.length; i++) {
            if (props.length - i < 5 - choisis.length) break;
            choisis.push(props[i]); combine(i + 1, choisis); choisis.pop();
          }
        };
        if (props.length >= 5 && props.length <= 18) combine(0, []);
        var meilleurDraft = candidats.length && BOT
          ? BOT.meilleur(niveauBot, candidats, function (c) {
              return c.score; }, hasard)
          : candidats.sort(function (a, b) {
              return b.score - a.score; })[0];
        valeur = meilleurDraft ? meilleurDraft.noms : exemple;
        break;
      }
      case 'encheres': {
        var seuil = q.seuil != null ? q.seuil : actuel.miseMax;
        var mise = sait ? seuil
          : (BOT ? BOT.estimer(niveauBot, seuil, hasard) : seuil);
        valeur = Math.max(0, Math.min(actuel.miseMax || 60, Math.round(mise)));
        break;
      }
      default:
        /* M01 nom et formats futurs : exemple valide si sait, sinon
           nom plausible ou passe — jamais de blocage. */
        valeur = sait ? exemple : (mauvaisNom() || null);
    }
    return { valeur: valeur, reveler: reveler };
  }

  /* ---------- interface catalogue + partie locale ---------- */
  var ui = { feuille: null, partie: null, chronoInt: null, deadline: 0, affiches: 30,
    bots: [], botTimer: null, botGen: 0, indiceGuide: null,
    filtres: { q: '', univers: '', moteur: '', statut: '' }, experienceId: null };
  function feuille() {
    if (!ui.feuille) {
      ui.feuille = document.createElement('section');
      ui.feuille.className = 'feuille feuille-large';
      ui.feuille.id = 'feuille-catalogue300';
      ui.feuille.setAttribute('aria-label', 'Catalogue 300 jeux');
      document.body.appendChild(ui.feuille);
    }
    return ui.feuille;
  }
  /* Re-rendu même écran (poll salon) : préserver scroll, focus,
     saisie et sélection texte — un autre joueur qui répond ne doit
     jamais renvoyer ce joueur en haut de page. */
  function montrer(html, preserver) {
    var f = feuille();
    var etatAvant = null;
    if (preserver && f.classList.contains('ouvert')) {
      var actif = document.activeElement;
      etatAvant = { scrollTop: f.scrollTop, scrollLeft: f.scrollLeft,
        valeurs: {}, actifId: null, debut: null, fin: null };
      f.querySelectorAll('input[id], textarea[id], select[id]').forEach(function (el) {
        etatAvant.valeurs[el.id] = el.type === 'checkbox' || el.type === 'radio'
          ? el.checked : el.value;
      });
      if (actif && actif.id && f.contains(actif)) {
        etatAvant.actifId = actif.id;
        try { etatAvant.debut = actif.selectionStart; etatAvant.fin = actif.selectionEnd; } catch (e) {}
      }
    }
    f.innerHTML = html;
    f.classList.add('ouvert');
    var fond = document.querySelector('#fond'); if (fond) fond.classList.add('ouvert');
    if (etatAvant) {
      Object.keys(etatAvant.valeurs).forEach(function (id) {
        var el = f.querySelector('#' + CSS.escape(id));
        if (!el) return;
        if (el.type === 'checkbox' || el.type === 'radio') el.checked = !!etatAvant.valeurs[id];
        else if (el.value !== etatAvant.valeurs[id]) el.value = etatAvant.valeurs[id];
      });
      if (etatAvant.actifId) {
        var cible = f.querySelector('#' + CSS.escape(etatAvant.actifId));
        if (cible) { cible.focus({ preventScroll: true });
          if (etatAvant.debut != null) try {
            cible.setSelectionRange(etatAvant.debut, etatAvant.fin); } catch (e) {} }
      }
      f.scrollTop = etatAvant.scrollTop; f.scrollLeft = etatAvant.scrollLeft;
    } else f.scrollTop = 0;
    return f;
  }
  function annulerBotCatalogue() {
    ui.botGen++;
    if (ui.botTimer) clearTimeout(ui.botTimer);
    ui.botTimer = null;
  }
  function fermer() {
    annulerBotCatalogue();
    arreterChrono();
    if (typeof arreterOnline === 'function') arreterOnline();
    if (ui.feuille) ui.feuille.classList.remove('ouvert');
    var fond = document.querySelector('#fond'); if (fond) fond.classList.remove('ouvert');
    ui.partie = null;
    ui.experienceStatut = ''; ui.experienceStatutRetour = '';
  }
  function joueursLocaux() {
    try { return JSON.parse(global.localStorage.getItem('qiduel-joueurs-locaux') || '[]'); }
    catch (e) { return []; }
  }
  function sauverJoueursLocaux(noms) {
    try { global.localStorage.setItem('qiduel-joueurs-locaux', JSON.stringify(noms.slice(0, 12))); } catch (e) {}
  }
  /* Lobby Spark catalogue : bots de session seulement, jamais
     écrits dans qiduel-joueurs-locaux. */
  function htmlAjoutBotCatalogue() {
    var BOT = botSuperI();
    if (!BOT) return '';
    var niveauBot = BOT.choixNiveau();
    return '<div class="superi-ajout">' +
      '<button class="suggestion" type="button" id="c300-ajouter-bot">' +
      (window.EMOVIE_PHOTO ? EMOVIE_PHOTO.imgSpark() : '🤖') + ' Ajouter Spark</button>' +
      '<button class="suggestion" type="button" id="c300-ajouter-bot-werd">' +
      (window.EMOVIE_PHOTO && EMOVIE_PHOTO.imgWerd ? EMOVIE_PHOTO.imgWerd() : '🕶️') + ' Ajouter Werd</button>' +
      '<div class="rech-chips" role="group" aria-label="Niveau des bots">' +
      Object.keys(BOT.NIVEAUX).map(function (id) {
        var n = BOT.NIVEAUX[id];
        return '<button class="rech-chip' + (niveauBot === id ? ' actif' : '') +
          '" type="button" data-c300-niveau-bot="' + id + '">' +
          n.icone + ' ' + n.nom + '</button>';
      }).join('') + '</div>' +
      '<p class="c300-meta" id="c300-bots-liste"></p></div>';
  }
  function majBotsFiche(f) {
    var zone = f.querySelector('#c300-bots-liste');
    if (!zone) return;
    var BOT = botSuperI();
    zone.innerHTML = ui.bots.length
      ? ui.bots.map(function (b, i) {
          var n = BOT && BOT.NIVEAUX[b.niveau];
          return '🤖 ' + esc(b.nom) + (n ? ' ' + n.icone + ' ' + n.nom : '') +
            ' <button class="suggestion" type="button" data-c300-retirer-bot="' +
            i + '" aria-label="Retirer ' + esc(b.nom) + '">✕</button>';
        }).join(' · ')
      : 'Spark et Werd jouent tout seuls, sans passer le téléphone.';
    zone.querySelectorAll('[data-c300-retirer-bot]').forEach(function (b) {
      b.onclick = function () {
        ui.bots.splice(Number(b.dataset.c300RetirerBot), 1);
        majBotsFiche(f);
      };
    });
  }
  function brancherBotsFiche(f) {
    var BOT = botSuperI();
    if (!BOT) return;
    majBotsFiche(f);
    f.querySelectorAll('[data-c300-niveau-bot]').forEach(function (b) {
      b.onclick = function () {
        BOT.sauverNiveau(b.dataset.c300NiveauBot);
        ui.bots.forEach(function (bot) {
          bot.niveau = b.dataset.c300NiveauBot; });
        f.querySelectorAll('[data-c300-niveau-bot]').forEach(function (x) {
          x.classList.toggle('actif', x === b); });
        majBotsFiche(f);
      };
    });
    var ajouterBot = function (base) {
      var pris = joueursLocaux().concat(ui.bots.map(function (b) {
        return b.nom; }));
      if (pris.length >= 12) {
        f.querySelector('#c300-erreur').textContent =
          '12 joueurs maximum, Spark compris.';
        return;
      }
      var nom = BOT.nomLibre(base, pris);
      ui.bots.push({ nom: nom, niveau: BOT.choixNiveau() });
      majBotsFiche(f);
    };
    var btn = f.querySelector('#c300-ajouter-bot');
    if (btn) btn.onclick = function () { ajouterBot('Spark'); };
    var btnW = f.querySelector('#c300-ajouter-bot-werd');
    if (btnW) btnW.onclick = function () { ajouterBot('Werd'); };
  }
  function badgeStatut(f) {
    return f.statut === 'local'
      ? '<span class="c300-badge c300-ok">📱 Local</span>'
      : '<span class="c300-badge c300-masque">Bientôt</span>';
  }
  /* Bouton salon moteurs : uniquement fiches locales online prouvées.
     M14/M15 (droits) et M20 (imposteur séparé) exclus,
     même si une fiche locale existe. */
  function peutSalonOnline(f) {
    return !!f && f.statut === 'local' &&
      f.statutOnline === 'online' &&
      ['M14', 'M15', 'M20'].indexOf(f.moteur) < 0;
  }
  function badgeOnline(f) {
    if (f.statutOnline === 'online')
      return ' <span class="c300-badge c300-online-badge">🌐 En ligne</span>';
    if (f.statut === 'local' && f.moteur === 'M14')
      return '';
    if (f.statut === 'local' && f.moteur === 'M20')
      return '';
    if (f.statut === 'local' && f.code[0] !== 'F')
      return '';
    return '';
  }
  var LIBELLES_INTERACTION = { nom: 'nom en autocomplétion', toucher: 'au toucher',
    nombre: 'nombre à taper', ordre: 'ordre séquentiel au toucher', liste: 'liste à retrouver',
    paires: 'paires au toucher', draft: 'draft au toucher', roles: 'rôles secrets + vote',
    son: 'son (masqué)' };
  function descriptionCourte(f) {
    var d = String(f.description || '').replace(/\s*Variante «[^»]*» \([^)]*\).*$/, '');
    var phrases = d.split('. ');
    return phrases[0] + (phrases[0].endsWith('.') ? '' : '.');
  }
  function carteFiche(f) {
    /* Même tuile compacte premium que Mode Soirée (v74) */
    return '<article class="c300-carte soiree-jeu soiree-jeu-' + f.univers + ' c300-' + f.univers + (f.statut === 'local' ? '' : ' c300-indispo') + '">' +
      '<div class="soiree-jeu-tete"><span class="soiree-jeu-ic" aria-hidden="true">' + esc(f.icone) + '</span>' +
      '<span class="c300-badges">' +
      (f.statut === 'local' ? '<span class="c300-badge c300-ok" title="Local">📱</span>' : '<span class="c300-badge c300-masque">Bientôt</span>') +
      (peutSalonOnline(f) ? '<span class="c300-badge c300-online-badge" title="En ligne">🌐</span>' : (f.statut === 'local' ? '<span class="c300-badge c300-masque">Local seul</span>' : '')) +
      '</span></div>' +
      '<h3>' + esc(f.nom) + '</h3>' +
      '<p class="soiree-jeu-desc">' + esc(descriptionCourte(f)) + '</p>' +
      (f.statut === 'local'
        ? '<div class="c300-actions-compact"><button class="btn btn-local soiree-jeu-btn" type="button" data-c300-jouer="' + f.code + '">Jouer →</button>' +
          (peutSalonOnline(f)
            ? '<button class="btn btn-online soiree-jeu-btn c300-btn-online" type="button" data-c300-online="' + f.code + '" aria-label="Jouer en ligne" title="En ligne">🌐</button>'
            : '') + '</div>'
        : '<button class="btn soiree-jeu-btn" type="button" disabled>Bientôt</button>') +
      '</article>';
  }

  /* Étape 5a univers : favoris + filtres de disponibilité.
     Vérité online = peutSalonOnline (jamais statutOnline brut). */
  function favoris() { return global.EMOVIE_FAVORIS || null; }
  function etoileHtml(cle, nom) {
    var F = favoris();
    return F ? F.htmlEtoile(cle, nom) : '';
  }
  function avisHtml(cle, nom, icone, univers) {
    var A = global.EMOVIE_AVIS;
    return A ? A.html(cle, { nom: nom, icone: icone, univers: univers }) : '';
  }
  function estFavori(cle) {
    var F = favoris();
    return !!(F && F.contient(cle));
  }
  var FILTRES_DISPO = [
    ['', 'Tous'], ['online', '🌐 En ligne'], ['local', '📱 Local'],
    ['favoris', '⭐ Favoris'], ['masquee', 'Bientôt']];
  function statutValide(s) {
    return FILTRES_DISPO.some(function (x) { return x[0] === s; }) ? s : '';
  }
  function libelleFiltre(s) {
    var f = FILTRES_DISPO.filter(function (x) { return x[0] === s; })[0];
    return f ? f[1] : 'Tous';
  }
  /* Un mode passe-t-il le filtre ? Favoris : le mode ou son expérience. */
  function modePasseFiltre(f, statut) {
    if (!statut) return true;
    if (statut === 'online') return peutSalonOnline(f);
    if (statut === 'favoris')
      return estFavori('mode:' + f.code) ||
        (f.experienceId && estFavori('exp:' + f.experienceId));
    return f.statut === statut;
  }
  /* Sous-ensemble affiché d'une expérience. Favoris : les modes
     favoris ; si seule l'expérience est favorite, tous ses modes. */
  function modesExperience(e, statut) {
    if (statut === 'favoris') {
      var favs = e.modes.filter(function (f) {
        return estFavori('mode:' + f.code); });
      if (favs.length) return favs;
      return estFavori('exp:' + e.id) ? e.modes.slice() : [];
    }
    return e.modes.filter(function (f) {
      return modePasseFiltre(f, statut); });
  }
  /* Compteurs des chips, calculés depuis les données, dans
     l'univers courant (ou les deux). Favoris = expériences +
     modes favoris de ce périmètre. */
  function compteursDispo(univers) {
    var fiches = univers
      ? FICHES.filter(function (f) { return f.univers === univers; })
      : FICHES;
    var exps = univers
      ? EXPERIENCES.filter(function (e) { return e.univers === univers; })
      : EXPERIENCES;
    return {
      '': fiches.length,
      online: fiches.filter(peutSalonOnline).length,
      local: fiches.filter(function (f) {
        return f.statut === 'local'; }).length,
      favoris: exps.filter(function (e) {
          return estFavori('exp:' + e.id); }).length +
        fiches.filter(function (f) {
          return estFavori('mode:' + f.code); }).length,
      masquee: fiches.filter(function (f) {
        return f.statut === 'masquee'; }).length };
  }
  function chipsDispoHtml() {
    return '<div class="rech-chips chips-dispo" role="group" ' +
      'aria-label="Filtrer par disponibilité">' +
      FILTRES_DISPO.map(function (x) {
        return '<button class="rech-chip" type="button" ' +
          'data-c300-filtre="' + x[0] + '" aria-pressed="false">' +
          x[1] + ' <span class="chip-compte"></span></button>';
      }).join('') + '</div>';
  }

  function ligneMode(f,i,e){
    var dispo=f.statut==='local', online=peutSalonOnline(f);
    return '<article class="c300-mode-ligne'+(dispo?'':' c300-mode-indispo')+'" style="--exp-accent:'+e.accent+'">'+
      '<span class="c300-mode-num" aria-hidden="true">'+String(i+1).padStart(2,'0')+'</span>'+
      '<span class="c300-mode-ic" aria-hidden="true">'+esc(f.icone)+'</span>'+
      '<span class="c300-mode-texte"><span class="c300-mode-titre">'+esc(f.nom)+'</span>'+
      '<span class="c300-mode-desc">'+esc(descriptionCourte(f))+'</span>'+
      '<span class="c300-mode-meta">'+(dispo?'<span>📱 Local</span>':'<span>Bientôt</span>')+(online?'<span>🌐 En ligne</span>':(dispo?'<span>Local seul</span>':''))+'</span></span>'+
      '<span class="c300-mode-actions">'+etoileHtml('mode:'+f.code,f.nom)+avisHtml('mode:'+f.code,f.nom,f.icone,f.univers)+
      (dispo?'<button class="btn btn-local c300-mode-jouer" type="button" data-c300-jouer="'+f.code+'">Jouer <span aria-hidden="true">→</span></button>'+
        (online?'<button class="btn btn-online c300-mode-online" type="button" data-c300-online="'+f.code+'" aria-label="Jouer en ligne : '+esc(f.nom)+'" title="En ligne">🌐</button>':'')
        :'<span class="c300-mode-bientot">Bientôt</span>')+'</span>'+
      '</article>';
  }
  /* Badges recalculés sur le sous-ensemble du filtre courant. */
  function badgesExperience(e, statut){
    var sous=modesExperience(e,statut);
    var jouables=sous.filter(function(f){return f.statut==='local';}).length;
    var online=sous.filter(peutSalonOnline).length;
    if(statut==='online')
      return '<span class="c300-badge c300-online-badge">'+sous.length+' mode'+(sous.length>1?'s':'')+' 🌐</span>';
    if(statut==='masquee')
      return '<span class="c300-badge c300-masque">'+sous.length+' bientôt</span>';
    if(statut==='favoris'){
      var favs=e.modes.filter(function(f){return estFavori('mode:'+f.code);}).length;
      return '<span class="c300-badge c300-favori-badge">⭐ '+(favs?favs+' mode'+(favs>1?'s':'')+' favori'+(favs>1?'s':''):'Expérience favorite')+'</span>'+
        (jouables?'<span class="c300-badge c300-ok">'+jouables+' modes 📱</span>':'')+
        (online?'<span class="c300-badge c300-online-badge">'+online+' 🌐</span>':'');
    }
    return (jouables?'<span class="c300-badge c300-ok">'+jouables+' modes 📱</span>':'<span class="c300-badge c300-masque">Bientôt</span>')+
      (online?'<span class="c300-badge c300-online-badge">'+online+' 🌐</span>':(jouables?'<span class="c300-badge c300-masque">Local</span>':''));
  }
  function carteExperience(e, statut){
    /* Liste verticale pleine largeur. Le bouton reste actif même
       sans mode jouable (ex. Sons cultes) : les modes « Bientôt »
       restent visibles et étoilables, aucun mode inaccessible. */
    return '<article class="c300-carte soiree-jeu soiree-jeu-'+e.univers+' c300-'+e.univers+' c300-experience c300-experience-ligne" style="--exp-accent:'+e.accent+'">'+
      '<span class="soiree-jeu-ic" aria-hidden="true">'+e.icone+'</span>'+
      '<div class="c300-exp-texte"><h3>'+esc(e.nom)+'</h3>'+
      '<p class="soiree-jeu-desc">'+esc(e.desc)+'</p>'+
      '<span class="c300-badges">'+badgesExperience(e,statut)+'</span></div>'+
      '<div class="c300-exp-actions">'+etoileHtml('exp:'+e.id,e.nom)+avisHtml('exp:'+e.id,e.nom,e.icone,e.univers)+
      '<button class="btn btn-local soiree-jeu-btn" type="button" data-c300-experience="'+e.id+'">Voir les modes →</button></div></article>';
  }
  function brancherBoutonsModes(f, statut, statutRetour){
    f.querySelectorAll('[data-c300-jouer]').forEach(function(b){b.onclick=function(){
      /* Contexte filtre pour le retour fiche -> modes. */
      ui.experienceStatut=statut||'';
      ui.experienceStatutRetour=statutRetour===undefined?(statut||''):statutRetour;
      ouvrirFiche(b.dataset.c300Jouer);};});
    f.querySelectorAll('[data-c300-online]').forEach(function(b){b.onclick=function(){ouvrirOnline(b.dataset.c300Online);};});
  }
  /* statut = filtre hérité de la liste ('' = tous) ;
     statutRetour = filtre à restaurer au retour liste. */
  function ouvrirExperience(id, statut, statutRetour){
    var e=EXPERIENCES.filter(function(x){return x.id===id;})[0]; if(!e)return;
    statut=statutValide(statut||'');
    if(statutRetour===undefined) statutRetour=statut;
    ui.experienceId=id;
    ui.experienceStatut=statut;
    ui.experienceStatutRetour=statutRetour;
    var modes=modesExperience(e,statut);
    var compte=statut
      ? modes.length+' mode'+(modes.length>1?'s':'')+' · filtre '+libelleFiltre(statut)+' sur '+e.modes.length
      : e.modes.length+' modes · choisis tranquillement';
    var liste=modes.length
      ? '<div class="c300-modes-liste">'+modes.map(function(m){return ligneMode(m,e.modes.indexOf(m),e);}).join('')+'</div>'
      : '<div class="rech-vide etat-vide-dispo"><span aria-hidden="true">⭐</span><b>Aucun mode ici avec ce filtre.</b><p>Les autres modes de cette expérience sont toujours là.</p></div>';
    var f=montrer('<div class="c300-hero c300-hero-'+e.univers+' c300-exp-hero" style="--exp-accent:'+e.accent+'"><p class="c300-meta">'+(e.univers==='football'?'⚽ LE STADE':'🍿 POP CULTURE')+' · EXPÉRIENCE</p><h2>'+e.icone+' '+esc(e.nom)+'</h2><p class="c300-intro">'+esc(e.desc)+'</p><p class="c300-exp-regle">🎯 '+esc(e.regle)+'</p>'+
       '<div class="c300-exp-hero-actions">'+etoileHtml('exp:'+e.id,e.nom)+avisHtml('exp:'+e.id,e.nom,e.icone,e.univers)+'</div></div>'+
       '<p id="c300-compte" class="c300-modes-compte" role="status">'+compte+'</p>'+liste+
      (statut?'<button class="suggestion" type="button" id="c300-voir-tous">Voir tous les modes ('+e.modes.length+')</button> ':'')+
      '<button class="suggestion" type="button" id="c300-retour-exp">← Toutes les expériences</button> <button class="fermer" type="button" id="c300-fermer">Fermer</button>');
    brancherBoutonsModes(f,statut,statutRetour);
    var voirTous=f.querySelector('#c300-voir-tous');
    if(voirTous) voirTous.onclick=function(){ouvrirExperience(id,'',statutRetour);};
    f.querySelector('#c300-retour-exp').onclick=function(){ui.experienceId=null;ouvrirCatalogue({univers:e.univers,statut:statutRetour});};
    f.querySelector('#c300-fermer').onclick=fermer;
    var F=favoris();
    if(F) F.brancher(f,function(){
      /* Re-rendu seulement si le filtre Favoris peut faire
         disparaître une ligne ; scroll préservé. */
      if(statut!=='favoris') return;
      var y=f.scrollTop;
      ouvrirExperience(id,statut,statutRetour);
      feuille().scrollTop=y;
    });
  }
  function ouvrirCatalogue(filtresInit) {
    annulerBotCatalogue();
    if (typeof arreterOnline === 'function') arreterOnline();
    if (filtresInit) {
      ui.filtres = { q: filtresInit.q || '',
        univers: universFusion(filtresInit.univers || ''),
        moteur: filtresInit.moteur || '',
        statut: statutValide(filtresInit.statut || '') };
      ui.affiches = 30;
    }
    var fichesHero = ui.filtres.univers ? FICHES.filter(function (f) { return f.univers === ui.filtres.univers; }) : FICHES;
    var jouables = fichesHero.filter(function (f) { return f.statut === 'local'; }).length;
    var enLigne = fichesHero.filter(peutSalonOnline).length;
    var f = montrer(
      '<div class="c300-hero c300-hero-' + (ui.filtres.univers || 'tous') + '"><h2>' + ({football:'⚽ Le stade',culture:'🍿 Pop Culture'}[ui.filtres.univers] || '🎮 Tous les jeux') + '</h2>' +
       '<p class="c300-intro">' + (ui.filtres.univers ? '<b>15 expériences</b> · ' + jouables + ' modes prêts · ' + enLigne + ' en ligne. Choisis une expérience, puis un mode.' : '<b>30 expériences</b> · ' + jouables + ' modes prêts · ' + enLigne + ' en ligne. Choisis une expérience, puis un mode.') + '</p></div>' +
      '<label class="sr" for="c300-rech">Rechercher par code ou par nom</label>' +
      '<input class="rech-input" id="c300-rech" type="search" autocomplete="off" placeholder="Rechercher un jeu…">' +
      '<div class="filtres c300-filtres-compact c300-filtre-univers">' +
      '<label>Univers<select id="c300-univers"><option value="">Tous</option>' +
      '<option value="football">⚽ Le stade</option>' +
      '<option value="culture">🍿 Pop Culture</option></select></label></div>' +
      chipsDispoHtml() +
      '<p id="c300-compte" role="status"></p><div id="c300-liste"></div>' +
      '<button class="suggestion" type="button" id="c300-plus">Afficher plus</button> ' +
      '<button class="fermer" type="button" id="c300-fermer">Fermer</button>');
    var rech = f.querySelector('#c300-rech');
    rech.value = ui.filtres.q;
    f.querySelector('#c300-univers').value = ui.filtres.univers;
    function majChips() {
      var comptes = compteursDispo(ui.filtres.univers);
      f.querySelectorAll('[data-c300-filtre]').forEach(function (b) {
        var actif = b.dataset.c300Filtre === ui.filtres.statut;
        b.classList.toggle('actif', actif);
        b.setAttribute('aria-pressed', String(actif));
        var c = b.querySelector('.chip-compte');
        if (c) c.textContent = '(' + comptes[b.dataset.c300Filtre] + ')';
      });
    }
    function rendre() {
      majChips();
      /* Recherche conservée, mais le filtre de disponibilité
         s'applique après (online via peutSalonOnline, favoris
         via les clés) plutôt que via rechercher(). */
      var res = rechercher(ui.filtres.q,
        { univers: ui.filtres.univers, moteur: ui.filtres.moteur })
        .filter(function (x) { return modePasseFiltre(x, ui.filtres.statut); });
      var codesRes = {}; res.forEach(function(x){codesRes[x.code]=1;});
      var exps = EXPERIENCES.filter(function(e){
        return (!ui.filtres.univers || e.univers===ui.filtres.univers) && modesExperience(e,ui.filtres.statut).length && (!ui.filtres.q || norm(e.nom+' '+e.desc).indexOf(norm(ui.filtres.q))>=0 || e.modes.some(function(m){return codesRes[m.code];}));});
      /* Recherche : expériences ET modes trouvés, directement jouables.
         Filtre Favoris sans recherche : modes favoris directs aussi. */
      var fiches = ui.filtres.q ? res
        : (ui.filtres.statut === 'favoris'
          ? res.filter(function (x) { return estFavori('mode:' + x.code); })
          : []);
      var compte = f.querySelector('#c300-compte');
      compte.textContent = ui.filtres.q
        ? exps.length+' expérience(s) · '+fiches.length+' mode(s) pour « '+ui.filtres.q+' »'
        : exps.length+' expérience(s)'+(ui.filtres.statut?' · '+libelleFiltre(ui.filtres.statut):'');
      var titreModes = ui.filtres.q ? 'Modes trouvés' : 'Modes favoris';
      var html = (exps.length ? '<h3 class="c300-rech-titre">Expériences</h3><div class="c300-exps-liste">'+exps.map(function(e){return carteExperience(e,ui.filtres.statut);}).join('')+'</div>' : '') +
        (fiches.length ? '<h3 class="c300-rech-titre">'+titreModes+'</h3><div class="c300-modes-liste">'+fiches.slice(0,ui.affiches).map(function(fc,i){
          var exp=EXPERIENCES.filter(function(e){return e.id===fc.experienceId;})[0]||{accent:'#FF2E4D'};
          return ligneMode(fc,i,exp);}).join('')+'</div>' : '');
      if (!html) {
        html = ui.filtres.statut === 'favoris' && !ui.filtres.q
          ? '<div class="rech-vide etat-vide-dispo"><span aria-hidden="true">⭐</span><b>Aucun favori ici pour l’instant.</b><p>Touche l’étoile ☆ d’une expérience ou d’un mode pour le garder sous la main.</p><button class="btn btn-local" type="button" data-c300-filtre-tous>Voir tous les jeux</button></div>'
          : '<p>Aucun jeu ne correspond. Essaie un autre mot ou un autre filtre.</p>';
      }
      f.querySelector('#c300-liste').innerHTML = html;
      f.querySelector('#c300-plus').style.display = fiches.length > ui.affiches ? '' : 'none';
      f.querySelectorAll('[data-c300-experience]').forEach(function(b){b.onclick=function(){ouvrirExperience(b.dataset.c300Experience,ui.filtres.statut);};});
      var tous = f.querySelector('[data-c300-filtre-tous]');
      if (tous) tous.onclick = function () {
        ui.filtres.statut = ''; ui.affiches = 30; rendre(); };
      brancherBoutonsModes(f,ui.filtres.statut);
    }
    var timer = null;
    rech.addEventListener('input', function () {
      clearTimeout(timer);
      timer = setTimeout(function () { ui.filtres.q = rech.value; ui.affiches = 30; rendre(); }, 140);
    });
    f.querySelector('#c300-univers').addEventListener('change', function (e) {
      ui.filtres.univers = e.target.value; ui.affiches = 30; rendre();
    });
    f.querySelectorAll('[data-c300-filtre]').forEach(function (b) {
      b.onclick = function () {
        ui.filtres.statut = b.dataset.c300Filtre;
        ui.affiches = 30; rendre();
      };
    });
    f.querySelector('#c300-plus').onclick = function () { ui.affiches += 30; rendre(); };
    f.querySelector('#c300-fermer').onclick = fermer;
    var F = favoris();
    if (F) F.brancher(f, function () {
      /* Étoile : pas de re-rendu complet, sauf filtre Favoris
         (une ligne peut disparaître) ; scroll préservé. Les
         compteurs des chips suivent toujours. */
      if (ui.filtres.statut === 'favoris') {
        var y = f.scrollTop;
        rendre();
        f.scrollTop = y;
      } else majChips();
    });
    rendre();
  }

  function chronoOptions(moteur) {
    /* Alignés sur emovie_moteur_chrono_defaut côté serveur (M14/M20 local). */
    var defauts = { M01: 45, M02: 10, M03: 8, M04: 15, M05: 20, M06: 15, M07: 30,
      M08: 30, M09: 30, M10: 45, M11: 45, M12: 30, M13: 30, M14: 30, M16: 20,
      M17: 45, M18: 40, M19: 60, M20: 60 };
    var d = defauts[moteur] || 20;
    var long = Math.min(90, d * 2); /* défauts seulement : saisie libre 0 ou 5 à 120 s */
    return [[d, d + ' s'], [Math.max(5, Math.round(d / 2)), Math.max(5, Math.round(d / 2)) + ' s'],
      [long, long + ' s'], [0, 'Sans chrono']];
  }
  /* M14 : charge la base visuelle existante à la demande (même dossier),
     sans casser le catalogue si elle échoue : la question choix reste
     jouable et l'écran dit honnêtement que l'image n'est pas affichée. */
  var visuelsChargement = null;
  function chargerVisuels(suite) {
    if (global.EMOVIE_VISUELS && global.EMOVIE_VISUELS_DATA) { suite(true); return; }
    if (typeof document === 'undefined') { suite(false); return; }
    if (visuelsChargement) { visuelsChargement.push(suite); return; }
    visuelsChargement = [suite];
    var finir = function (ok) {
      if (!visuelsChargement) return;
      var callbacks = visuelsChargement; visuelsChargement = null;
      callbacks.forEach(function (cb) { cb(ok); });
    };
    var chargerScript = function (src, ok, ko) {
      var script = document.createElement('script');
      var fini = false; // anti-boucle / anti-double-callback
      script.src = src;
      script.onload = function () { if (!fini) { fini = true; ok(); } };
      script.onerror = function () { if (!fini) { fini = true; ko(); } };
      document.body.appendChild(script);
    };
    chargerScript('visuels-data.js', function () {
      chargerScript('visuels.js', function () {
        if (!global.EMOVIE_FOOT_PORTRAITS_V48)
          chargerScript('images-football-v48.js', function () {
            finir(!!(global.EMOVIE_VISUELS && global.EMOVIE_VISUELS_DATA)); },
            function () { finir(!!(global.EMOVIE_VISUELS && global.EMOVIE_VISUELS_DATA)); });
        else finir(!!(global.EMOVIE_VISUELS && global.EMOVIE_VISUELS_DATA));
      }, function () { finir(false); });
    }, function () { finir(false); });
  }
  var urlsAtlas = {};
  function peindreAtlas(zone) {
    var DATA = global.EMOVIE_VISUELS_DATA;
    if (!DATA || !zone) return;
    zone.querySelectorAll('.vis-img[data-atlas]').forEach(function (el) {
      var nom = el.dataset.atlas;
      if (urlsAtlas[nom]) { el.style.backgroundImage = 'url(' + urlsAtlas[nom] + ')'; return; }
      try {
        var b64 = nom === 'logos' ? DATA.logosAtlas : DATA.portraitsAtlas;
        var bin = atob(b64), octets = new Uint8Array(bin.length);
        for (var i = 0; i < bin.length; i++) octets[i] = bin.charCodeAt(i);
        urlsAtlas[nom] = URL.createObjectURL(new Blob([octets], { type: 'image/webp' }));
        el.style.backgroundImage = 'url(' + urlsAtlas[nom] + ')';
      } catch (e) {}
    });
  }
  /* Pack A/C à la demande : un seul script, mis en cache runtime par le
     service worker après le premier chargement. Échec = repli honnête,
     la fiche reste lisible et le bouton réessaie. */
  var dataACChargement = {}, dataACEssais = {};
  function chargerDataAC(code, suite, sourceSeule) {
    var ficheCharge = PAR_CODE[code];
    if (!sourceSeule && ficheCharge && ficheCharge.univers === 'culture') {
      var lettres = [];
      (ficheCharge.codesSources || []).forEach(function (c) {
        if (lettres.indexOf(c[0]) < 0) lettres.push(c[0]); });
      var restantes = lettres.length, okTout = true;
      if (!restantes) { suite(false); return; }
      lettres.forEach(function (l) {
        chargerDataAC(l + code.slice(1), function (ok) {
          if (!ok) okTout = false;
          if (--restantes === 0) suite(okTout);
        }, true);
      });
      return;
    }
    var lettre = code[0];
    if (code === 'F074' && !global.EMOVIE_DATA_AUDIO_FOOT &&
        typeof document !== 'undefined') {
      dataACEssais.audio = (dataACEssais.audio || 0) + 1;
      if (dataACEssais.audio > 2) { suite(false); return; } // anti-boucle
      var scriptAudio = document.createElement('script');
      var finiAudio = false;
      scriptAudio.src = 'data-audio-foot.js';
      scriptAudio.onload = function () {
        if (finiAudio) return; finiAudio = true;
        if (global.EMOVIE_DATA_AUDIO_FOOT) chargerDataAC(code, suite);
        else suite(false); // chargé mais global absent : pas de récursion
      };
      scriptAudio.onerror = function () {
        if (!finiAudio) { finiAudio = true; suite(false); } };
      document.body.appendChild(scriptAudio);
      return;
    }
    if ((lettre === 'F' && !DATA_F_EXTRA[code]) || packAC(lettre)) { suite(true); return; }
    if (typeof document === 'undefined') { suite(false); return; }
    if (dataACChargement[lettre]) { dataACChargement[lettre].push(suite); return; }
    dataACChargement[lettre] = [suite];
    var finir = function (ok) {
      if (!dataACChargement[lettre]) return; // déjà fini : anti-double
      var pack = packAC(lettre);
      if (ok && pack && lettre === 'A' && global.EMOVIE_ANIME_IMAGES_V48) {
        Object.keys(global.EMOVIE_ANIME_IMAGES_V48.images).forEach(function (chemin) {
          var id = chemin.split('/').pop();
          ['A/character/' + id, 'A/anime/' + id].forEach(function (c) {
            if (pack.images[c]) pack.images[c] = global.EMOVIE_ANIME_IMAGES_V48.images[chemin]; });
        }); }
      if (ok && pack && lettre === 'C' && global.EMOVIE_IMAGES_CINEMA_V48) {
        Object.keys(global.EMOVIE_IMAGES_CINEMA_V48.images).forEach(function (c) {
          if (!pack.images[c]) pack.images[c] = global.EMOVIE_IMAGES_CINEMA_V48.images[c];
          if (!pack.credits[c]) pack.credits[c] = global.EMOVIE_IMAGES_CINEMA_V48.credits[c]; }); }
      var callbacks = dataACChargement[lettre]; dataACChargement[lettre] = null;
      callbacks.forEach(function (cb) { cb(ok); });
    };
    var script = document.createElement('script');
    script.src = (lettre === 'A' ? 'data-anime.js'
      : lettre === 'C' ? 'data-cinema.js'
      : lettre === 'P' ? 'data-musique.js' : 'data-foot-extra.js') + '?v=1.0.50';
    var scriptFini = false;
    script.onload = function () {
      if (scriptFini) return; scriptFini = true;
      var imgSrc = lettre === 'A' ? 'images-anime-v48.js'
        : lettre === 'C' ? 'images-cinema-v48.js' : null;
      var imgCle = lettre === 'A' ? 'EMOVIE_ANIME_IMAGES_V48' : 'EMOVIE_IMAGES_CINEMA_V48';
      if (imgSrc && !global[imgCle]) { var si = document.createElement('script');
        var imgFini = false;
        si.src = imgSrc + '?v=1.0.50';
        si.onload = function () { if (!imgFini) { imgFini = true; finir(!!packAC(lettre)); } };
        si.onerror = function () { if (!imgFini) { imgFini = true; finir(!!packAC(lettre)); } };
        document.body.appendChild(si); return; }
      finir(!!packAC(lettre)); };
    script.onerror = function () {
      if (!scriptFini) { scriptFini = true; finir(false); } };
    document.body.appendChild(script);
  }
  function htmlProvenanceAC(fiche) {
    if (fiche.code[0] === 'F' && !DATA_F_EXTRA[fiche.code]) return '';
    var credits = 'Faits et images vérifiés avant publication. ' +
      'Attributions détaillées conservées hors partie.';
    return '<div id="c300-image-fiche" class="c300-hero"><p class="c300-meta">Chargement de l’illustration…</p></div>' +
      '<details class="c300-credits"><summary>Crédits</summary><p>' +
      esc(credits) + '</p></details>';
  }
  function peindreImageFiche(fiche) {
    var zone = document.querySelector('#c300-image-fiche');
    if (!zone || (fiche.code[0] === 'F' && !DATA_F_EXTRA[fiche.code])) return;
    chargerDataAC(fiche.code, function (ok) {
      var pack = ok ? packAC(fiche.code[0]) : null;
      var chemins = pack ? Object.keys(pack.images) : [];
      if (!pack || !chemins.length) { zone.innerHTML = ''; return; }
      var chemin = chemins[(fiche.code.charCodeAt(1) * 7 + fiche.code.charCodeAt(2)) % chemins.length];
      var credit = pack.credits[chemin] || {};
      zone.innerHTML = '<figure class="c300-figure"><img class="c300-image" src="' + pack.images[chemin] +
        '" alt="Illustration ' + esc(fiche.universNom) + '">' +
        '<figcaption>' + esc(credit.nom || '') + '</figcaption></figure>';
    });
  }
  function ouvrirFiche(code) {
    var fiche = PAR_CODE[code];
    if (!fiche) return;
    if (fiche.statut !== 'local') { ouvrirCatalogue(); return; }
    var noms = joueursLocaux();
    var f = montrer(
       '<p class="c300-meta c300-' + fiche.univers + '"><span class="c300-univers">' + esc(fiche.universNom) + (fiche.experienceNom?' · '+esc(fiche.experienceNom):'') + '</span> ' + badgeStatut(fiche) + badgeOnline(fiche) + '</p>' +
      '<h2>' + esc(fiche.icone) + ' ' + esc(fiche.nom) + '</h2>' +
      '<div class="avis-fiche">' + etoileHtml('mode:' + fiche.code, fiche.nom) +
      avisHtml('mode:' + fiche.code, fiche.nom, fiche.icone, fiche.univers) + '</div>' +
      '<p class="c300-desc">' + esc(descriptionCourte(fiche)) + '</p>' +
      htmlProvenanceAC(fiche) +
      '<ul class="c300-regles"><li><b>But</b> · ' + esc(descriptionCourte(fiche)) + '</li>' +
      '<li><b>Réponse</b> · ' + esc(LIBELLES_INTERACTION[fiche.interaction] || fiche.interaction) + ', chrono réglable ci-dessous.</li>' +
      '<li><b>Points</b> · ' + esc(fiche.points) + '</li></ul>' +
      (fiche.moteur === 'M20'
        ? '<p class="c300-indice">🤫 3 joueurs minimum : rôle secret pour chacun, puis vote du groupe.</p>'
        : '') +
      (fiche.moteur === 'M14'
        ? '<p class="c300-indice">🖼️ L’image se dévoile progressivement.</p>'
        : '') +
      (fiche.univers === 'culture'
        ? '<p class="c300-indice">⭐ Les plus cultes d’abord · facile par défaut.</p>' +
          (peutSalonOnline(fiche)
            ? '<p class="c300-indice">🌐 En ligne : un côté à la fois pour l’instant. En local, tout est mélangé.</p>'
            : '')
        : '') +
      '<div class="filtres c300-filtres-compact">' +
      '<label>Manches<input id="c300-manches" type="number" inputmode="numeric" ' +
      'min="1" max="20" step="1" value="' + reglagesDefaut(fiche).manches + '" ' +
      'aria-label="Manches, de 1 à 20"></label>' +
      '<label>Chrono par réponse (s)<input id="c300-chrono" type="number" inputmode="numeric" ' +
      'min="0" max="120" step="1" value="' + reglagesDefaut(fiche).chronoSec + '" ' +
      'aria-label="Chrono par réponse en secondes, 0 pour sans chrono, sinon de 5 à 120"></label>' +
      '<label>Niveau<select id="c300-niveau">' +
      '<option value="facile"' + (fiche.univers === 'culture' ? ' selected' : '') + '>Facile</option>' +
      '<option value="normal"' + (fiche.univers === 'culture' ? '' : ' selected') + '>Normal</option>' +
      '<option value="expert">Expert</option></select></label>' +
      '<label>Mode local<select id="c300-mode">' +
      '<option value="tour">Chacun son tour</option><option value="simultane">Simultané secret (même question, téléphone passé)</option>' +
      '<option value="equipes">Équipes (2 équipes, tour par tour)</option><option value="solo">Solo</option></select></label></div>' +
      '<p><b>Joueurs</b> · <span id="c300-joueurs">' +
      (noms.length ? noms.map(esc).join(', ') : 'aucun pour l’instant') + '</span></p>' +
      '<form class="joueur-ligne" id="c300-form-joueur"><label class="sr" for="c300-nom-joueur">Pseudo du joueur</label>' +
      '<input id="c300-nom-joueur" maxlength="20" autocomplete="off" placeholder="Ajouter un joueur">' +
      '<button type="submit">Ajouter</button></form>' +
      htmlAjoutBotCatalogue() +
      '<p class="c300-erreur" id="c300-erreur" role="alert"></p>' +
      '<button class="btn btn-local" type="button" id="c300-commencer">▶ Commencer</button> ' +
      (peutSalonOnline(fiche)
        ? '<button class="btn btn-online" type="button" id="c300-online">🌐 Jouer en ligne</button> '
        : '') +
       '<button class="suggestion" type="button" id="c300-retour">' + (fiche.experienceId?'← Modes':'Retour au catalogue') + '</button> ' +
      '<button class="fermer" type="button" id="c300-fermer">Fermer</button>');
    var FavFiche = favoris(); if (FavFiche) FavFiche.brancher(f, function () {});
    f.querySelector('#c300-retour').onclick = function () { if(fiche.experienceId) ouvrirExperience(fiche.experienceId, ui.experienceStatut || '', ui.experienceStatutRetour); else ouvrirCatalogue(); };
    f.querySelector('#c300-fermer').onclick = fermer;
    peindreImageFiche(fiche);
    brancherBotsFiche(f);
    var boutonOnline = f.querySelector('#c300-online');
    if (boutonOnline) boutonOnline.onclick = function () { ouvrirOnline(fiche.code); };
    f.querySelector('#c300-form-joueur').addEventListener('submit', function (e) {
      e.preventDefault();
      var champ = f.querySelector('#c300-nom-joueur');
      var nom = champ.value.trim().slice(0, 20);
      var liste = joueursLocaux();
      if (!nom || liste.length + ui.bots.length >= 12 ||
          liste.some(function (n) { return n.toLowerCase() === nom.toLowerCase(); }) ||
          ui.bots.some(function (b) { return b.nom.toLowerCase() === nom.toLowerCase(); })) return;
      liste.push(nom); sauverJoueursLocaux(liste);
      f.querySelector('#c300-joueurs').textContent = liste.join(', ');
      champ.value = '';
    });
    /* Saisie libre bornée dès la sortie du champ : la valeur affichée
       est toujours celle qui sera jouée. */
    var champManches = f.querySelector('#c300-manches');
    var champChrono = f.querySelector('#c300-chrono');
    var bornerChamps = function () {
      champManches.value = bornerManches(champManches.value, reglagesDefaut(fiche).manches);
      champChrono.value = bornerChrono(champChrono.value, reglagesDefaut(fiche).chronoSec);
    };
    champManches.addEventListener('change', bornerChamps);
    champChrono.addEventListener('change', bornerChamps);
    f.querySelector('#c300-commencer').onclick = function () {
      bornerChamps();
      var manchesChoisies = Number(champManches.value);
      var chronoChoisi = Number(champChrono.value);
      var demarrer = function () {
      try {
        var humains = joueursLocaux();
        if (!humains.length && ui.bots.length) humains = ['Toi'];
        var botsPartie = {};
        ui.bots.slice(0, Math.max(0, 12 - humains.length))
          .forEach(function (b) {
            var nomBot = b.nom;
            while (humains.indexOf(nomBot) >= 0 || botsPartie[nomBot])
              nomBot = nomBot + ' 🤖';
            b.nom = nomBot;
            botsPartie[nomBot] = b.niveau;
          });
        ui.indiceGuide = null;
        ui.partie = creerPartie({ code: fiche.code,
          manches: manchesChoisies,
          chronoSec: chronoChoisi,
          niveau: f.querySelector('#c300-niveau').value,
          mode: f.querySelector('#c300-mode').value,
          joueurs: humains.concat(Object.keys(botsPartie)),
          bots: botsPartie });
      } catch (err) {
        f.querySelector('#c300-erreur').textContent = err.message;
        return;
      }
      ecranTour(true);
      };
      if (fiche.univers === 'culture' || fiche.code[0] !== 'F') {
        f.querySelector('#c300-erreur').textContent = 'Chargement des questions…';
        chargerDataAC(fiche.code, function (ok) {
          f.querySelector('#c300-erreur').textContent = ok ? '' :
            'Questions non chargées : vérifie ta connexion puis réessaie.';
          if (ok) demarrer();
        });
        return;
      }
      if (fiche.moteur === 'M14') {
        f.querySelector('#c300-erreur').textContent = 'Chargement de l’image existante…';
        chargerVisuels(function () {
          f.querySelector('#c300-erreur').textContent = '';
          demarrer();
        });
      } else demarrer();
    };
  }

  function arreterChrono() { if (ui.chronoInt) clearInterval(ui.chronoInt); ui.chronoInt = null; }
  function demarrerChrono(secondes, onExpire) {
    arreterChrono();
    if (!secondes) return;
    ui.deadline = Date.now() + secondes * 1000;
    var maj = function () {
      var restant = Math.max(0, ui.deadline - Date.now());
      var barre = document.querySelector('#c300-chrono-barre');
      var texte = document.querySelector('#c300-chrono-texte');
      if (barre) { barre.style.transform =
        'scaleX(' + Math.max(0, Math.min(1, restant / (secondes * 1000))) + ')';
        barre.classList.toggle('urgent', restant <= 10000); }
      if (texte) texte.textContent = '⏱ ' + Math.ceil(restant / 1000) + ' s';
      try { global.EMOVIE_AUDIO?.chronoSecondes(restant / 1000, 'c300-' + ui.deadline); } catch (e) {}
      if (restant <= 0) { arreterChrono(); onExpire(); }
    };
    maj();
    ui.chronoInt = setInterval(maj, 120);
  }
  function scoresHtml() {
    return '<div class="scores-partie">' + ui.partie.classement().map(function (c) {
      return '<span><b>' + esc(c.pseudo) + '</b> ' + c.score + ' pts</span>';
    }).join('') + '</div>';
  }
  /* Niveau du bot qui doit agir sur ce tour, ou null si humain.
     Équipe mixte : Spark prend un tour d'équipe sur deux. */
  function niveauBotActeur(actuel) {
    var p = actuel && actuel.participant;
    if (!p || !p.botNiveau) return null;
    if (p.estBot) return p.botNiveau;
    if (p.botMixte) {
      var tours = ui.partie.etat.tours, idx = ui.partie.etat.tourIdx;
      var deja = tours.slice(0, idx).filter(function (t) {
        return t.participantId === p.id; }).length;
      return deja % 2 === 0 ? p.botNiveau : null;
    }
    return null;
  }
  function ecranTourBot(actuel, niveauBot) {
    var BOT = botSuperI();
    var partie = ui.partie;
    var gen = ++ui.botGen;
    var fiche = partie.etat.fiche;
    var n = BOT && BOT.NIVEAUX[niveauBot];
    var f = montrer('<p class="partie-etape">🤖 ' + esc(actuel.participant.nom) +
      (n ? ' ' + n.icone + ' ' + n.nom : '') + ' · Manche ' +
      actuel.manche + '/' + actuel.totalManches + '</p>' +
      '<h2>' + esc(actuel.participant.nom) + ' réfléchit…</h2>' +
      '<p class="partie-note">' + esc(fiche.nom) +
      ' · il joue tout seul, aucun secret affiché.</p>' + scoresHtml() +
      '<button class="suggestion" type="button" id="c300-quitter">' +
      'Quitter la partie</button>');
    f.querySelector('#c300-quitter').onclick = function () {
      annulerBotCatalogue(); ouvrirCatalogue(); };
    var delai = BOT ? BOT.delai(niveauBot) : 900;
    ui.botTimer = setTimeout(function () {
      if (gen !== ui.botGen || ui.partie !== partie) return;
      var courant = partie.actuel();
      if (!courant || courant.participant.id !== actuel.participant.id)
        return ecranTour(false);
      var action = BOT && BOT.avecBot ? BOT.avecBot(courant.participant.nom, function () {
        return actionSuperICatalogue(courant, fiche, niveauBot);
      }) : actionSuperICatalogue(courant, fiche, niveauBot);
      for (var i = 0; i < (action.reveler || 0); i++)
        partie.revelerIndice(courant.participant.id);
      if (action.indiceGuide)
        ui.indiceGuide = { manche: courant.manche,
          texte: action.indiceGuide };
      var chronoSec = partie.etat.config.chronoSec;
      var res = partie.repondre(courant.participant.id, action.valeur, {
        tempsRestantMs: chronoSec
          ? Math.max(0, chronoSec * 1000 - delai) : null });
      if (!res.ok) {
        /* Filet anti-blocage : passe valide plutôt que tour figé. */
        res = partie.repondre(courant.participant.id, null, {});
      }
      ecranFeedback(res, courant, niveauBot);
    }, delai);
  }
  function ecranTour(premier) {
    var actuel = ui.partie.actuel();
    if (!actuel) return ecranResultats();
    var niveauBot = niveauBotActeur(actuel);
    if (niveauBot) return ecranTourBot(actuel, niveauBot);
    /* Guide Spark (rôles 100) : indice public dès le début de la
       manche, même si les humains votent avant lui. */
    if (actuel.format === 'roles' &&
        ui.partie.etat.fiche.code.slice(1) === '100' &&
        (!ui.indiceGuide || ui.indiceGuide.manche !== actuel.manche)) {
      var roleManche = ui.partie.etat.roleParManche[actuel.manche - 1];
      var guide = roleManche && ui.partie.etat.participants.filter(
        function (x) { return x.id === roleManche.specialId; })[0];
      if (guide && guide.estBot && actuel._question.motSecret) {
        ui.indiceGuide = { manche: actuel.manche,
          texte: 'Ça commence par « ' +
            String(actuel._question.motSecret).charAt(0).toUpperCase() +
            ' »' + (actuel._question.categorieMot
              ? ' (' + actuel._question.categorieMot + ')' : '') + '.' };
      }
    }
    var multi = ui.partie.etat.participants.length > 1;
    if (multi) {
      var f = montrer('<p class="partie-etape">📱 Passe le téléphone à</p>' +
        '<h2 class="partie-grand">' + esc(actuel.participant.nom) + '</h2>' +
        '<p class="partie-note">Manche ' + actuel.manche + '/' + actuel.totalManches +
        ' · les autres ne regardent pas, réponse secrète.</p>' + scoresHtml() +
        '<button class="btn btn-local" type="button" id="c300-pret">Je suis prêt</button> ' +
        '<button class="suggestion" type="button" id="c300-quitter">Quitter la partie</button>');
      f.querySelector('#c300-pret').onclick = ecranQuestion;
      f.querySelector('#c300-quitter').onclick = ouvrirCatalogue;
      return;
    }
    ecranQuestion();
  }
  function ecranQuestion() {
    var actuel = ui.partie.actuel();
    if (!actuel) return ecranResultats();
    var fiche = ui.partie.etat.fiche;
    var chronoSec = ui.partie.etat.config.chronoSec;
    var format = actuel.format;
    var corps = '';
    var champNomHtml = '<label class="sr" for="c300-reponse">Ta réponse (nom)</label>' +
      '<input class="rech-input" id="c300-reponse" type="text" autocomplete="off" placeholder="Tape le nom, les fautes sont tolérées">' +
      '<div id="c300-suggestions" class="c300-suggestions"></div>';
    if (fiche.moteur === 'M01') {
      corps = actuel.indices.map(function (i) { return '<p class="c300-indice">💡 ' + esc(i) + '</p>'; }).join('') +
        '<p class="c300-meta">Répondre maintenant : <b>' + actuel.pointsSiReponse + ' pts</b>' +
        (actuel.indicesRestants ? ' · indice suivant : ' + pointsM01(actuel.indicesReveles + 1) + ' pts' : ' · plus d’indice à ce niveau') + '</p>' +
        champNomHtml +
        '<button class="btn btn-local" type="button" id="c300-valider">Valider</button> ' +
        (actuel.indicesRestants ? '<button class="suggestion" type="button" id="c300-indice">Indice suivant</button> ' : '') +
        '<button class="suggestion" type="button" id="c300-passer">Passer</button>';
    } else if (fiche.moteur === 'M03') {
      corps = '<div class="c300-swipe" id="c300-carte-swipe" role="group" aria-label="Affirmation à juger">' +
        '<p>' + esc(texteJoueur(actuel.question)) + '</p><p class="c300-meta">← balaye à gauche si c’est faux · à droite si c’est vrai →</p></div>' +
        '<p class="c300-meta">🔥 Série : ' + actuel.serie + ' · multiplicateur ×' +
        actuel.multiplicateur.toFixed(2).replace('.', ',') + '</p>' +
        '<div class="c300-vf"><button class="btn c300-faux" type="button" id="c300-faux">✗ FAUX</button>' +
        '<button class="btn c300-vrai" type="button" id="c300-vrai">✓ VRAI</button></div>' +
        '<button class="suggestion" type="button" id="c300-passer">Passer (série perdue)</button>';
    } else if (format === 'choix' || format === 'image' || format === 'audio') {
      corps = (format === 'audio'
        ? '<p class="c300-indice">🎧 Écoute l’extrait (15 secondes, domaine public), puis touche le pays.</p>' +
          '<audio controls preload="auto" src="' + actuel.audioSrc + '" style="width:100%"></audio>'
        : '') +
        (actuel.indicesChoix ? actuel.indicesChoix.map(function (i) {
          return '<p class="c300-indice">💡 ' + esc(i) + '</p>'; }).join('') : '') +
        (format === 'image'
        ? '<div id="c300-image-zone"><p class="c300-meta">Chargement de l’image existante…</p></div>' +
          '<p class="c300-meta">Répondre maintenant : <b>' + actuel.pointsSiReponse + ' pts</b>' +
          (actuel.indicesRestants ? ' · dévoilement suivant : ' + pointsImage(actuel.indicesReveles + 1) + ' pts' : ' · image entièrement dévoilée') + '</p>'
        : '') +
        '<div class="choix-partie">' + actuel.choix.map(function (c) {
          return '<button type="button" data-c300-choix="' + esc(c) + '">' + esc(c) + '</button>';
        }).join('') + '</div>' +
        (format === 'image' && actuel.indicesRestants
          ? '<button class="suggestion" type="button" id="c300-indice">Dévoiler un peu plus</button> ' : '') +
        '<button class="suggestion" type="button" id="c300-passer">Passer</button>';
    } else if (format === 'nombre') {
      corps = '<label class="sr" for="c300-reponse">Ton estimation (nombre)</label>' +
        '<input class="rech-input" id="c300-reponse" type="number" inputmode="numeric" autocomplete="off" placeholder="Tape un nombre">' +
        '<button class="btn btn-local" type="button" id="c300-valider">Valider</button> ' +
        '<button class="suggestion" type="button" id="c300-passer">Passer</button>';
    } else if (format === 'nom' || format === 'chaine') {
      corps = (format === 'chaine'
        ? '<p class="c300-indice">Dernier maillon : <b>' + esc(actuel.chaineDernier.nom) + '</b>' +
          (actuel.attendu ? ' · à toi de donner : <b>' + esc(actuel.attendu) + '</b>' : '') + '</p>'
        : '') + champNomHtml +
        '<button class="btn btn-local" type="button" id="c300-valider">Valider</button> ' +
        '<button class="suggestion" type="button" id="c300-passer">Passer</button>';
    } else if (format === 'ordre') {
      corps = '<p class="c300-meta">Touche les éléments dans le bon ordre, du premier au dernier.</p>' +
        '<div class="choix-partie" id="c300-elements">' + actuel.elements.map(function (e) {
          return '<button type="button" data-c300-element="' + esc(e) + '">' + esc(e) + '</button>';
        }).join('') + '</div>' +
        '<p class="c300-indice" id="c300-sequence">Ton ordre : —</p>' +
        '<button class="suggestion" type="button" id="c300-annuler">Annuler le dernier</button> ' +
        '<button class="btn btn-local" type="button" id="c300-valider" disabled>Valider l’ordre</button> ' +
        '<button class="suggestion" type="button" id="c300-passer">Passer</button>';
    } else if (format === 'blind') {
      corps = '<p class="c300-meta">Élément <b id="c300-blind-compteur">1/' + actuel.elements.length +
        '</b> : <b id="c300-blind-actuel">' + esc(actuel.elements[0]) + '</b> — place-le sans voir la suite, impossible de le déplacer ensuite.</p>' +
        '<div class="choix-partie" id="c300-slots">' + actuel.elements.map(function (e, idx) {
          return '<button type="button" data-c300-slot="' + idx + '">Place ' + (idx + 1) + '</button>';
        }).join('') + '</div>' +
        '<p class="c300-indice" id="c300-sequence">Ton classement : —</p>' +
        '<button class="suggestion" type="button" id="c300-passer">Passer</button>';
    } else if (format === 'liste') {
      corps = '<p class="c300-meta">Cite les éléments un par un : <b id="c300-liste-compteur">0/' +
        actuel.cible + ' trouvés · 0/' + actuel.erreursMax + ' erreurs</b>.</p>' +
        champNomHtml +
        '<button class="btn btn-local" type="button" id="c300-ajouter">Ajouter</button> ' +
        '<button class="suggestion" type="button" id="c300-valider">Terminer</button>' +
        '<p class="c300-indice" id="c300-sequence">Trouvés : —</p>' +
        '<p class="c300-erreur" id="c300-liste-erreur" role="alert"></p>';
    } else if (format === 'paires') {
      corps = '<p class="c300-meta">Touche deux cartes pour former une paire. ' +
        '<b id="c300-paires-compteur">0/' + (actuel.elements.length / 2) + ' paires · 0 erreur</b></p>' +
        '<div class="choix-partie" id="c300-cartes">' + actuel.elements.map(function (carte, idx) {
          return '<button type="button" aria-pressed="false" data-c300-carte="' + idx + '">' + esc(carte.texte) + '</button>';
        }).join('') + '</div>' +
        '<button class="suggestion" type="button" id="c300-valider">Terminer (abandonner les paires restantes)</button>';
    } else if (format === 'petit-bac') {
      corps = actuel.champs.map(function (ch, idx) {
        return '<label>' + esc(ch.label) +
          '<input class="rech-input" data-c300-bac="' + idx + '" type="text" autocomplete="off"></label>';
      }).join('') +
        '<button class="btn btn-local" type="button" id="c300-valider">Valider</button> ' +
        '<button class="suggestion" type="button" id="c300-passer">Passer</button>';
    } else if (format === 'draft') {
      corps = '<p class="c300-meta">Touche 5 choix. Force = valeur de jeu étiquetée. <b id="c300-draft-compteur">0/5 choisis' +
        (actuel.budget ? ' · coût 0/' + actuel.budget : '') + '</b></p>' +
        '<div class="choix-partie" id="c300-propositions">' + actuel.propositions.map(function (pr) {
          return '<button type="button" aria-pressed="false" data-c300-draft="' + esc(pr.nom) + '">' + esc(pr.nom) +
            '<br><small>' + esc(pr.poste) + (pr.club ? ' · ' + esc(pr.club) : '') + (pr.nationalite ? ' · ' + esc(pr.nationalite) : '') +
            ' · force ' + String(pr.force).replace('.', ',') + ' · coût ' + pr.cout + '</small></button>';
        }).join('') + '</div>' +
        '<button class="btn btn-local" type="button" id="c300-valider" disabled>Valider mon cinq</button> ' +
        '<button class="suggestion" type="button" id="c300-passer">Passer</button>';
    } else if (format === 'encheres') {
      corps = '<p class="c300-indice">⭐ ' + esc(actuel.star.nom) + ' · ' + esc(actuel.star.poste) +
        ' · ' + esc(actuel.star.club) + ' · force étiquetée ' +
        String(actuel.star.force).replace('.', ',') + '</p>' +
        '<label>Ta mise (0 à ' + actuel.miseMax + ' points)' +
        '<input class="rech-input" id="c300-reponse" type="number" min="0" max="' +
        actuel.miseMax + '" inputmode="numeric" autocomplete="off" placeholder="Mise"></label>' +
        '<button class="btn btn-local" type="button" id="c300-valider">Enchérir</button> ' +
        '<button class="suggestion" type="button" id="c300-passer">Passer</button>';
    } else if (format === 'roles') {
      corps = '<p class="c300-indice">🤫 ' + esc(actuel.secret.texte) + '</p>' +
        '<p class="c300-meta">' + (fiche.code.slice(1) === '100'
          ? 'Vote pour le mot secret :' : 'Vote pour le suspect :') + '</p>' +
        '<div class="choix-partie">' + actuel.voteOptions.map(function (c) {
          return '<button type="button" data-c300-choix="' + esc(c) + '">' + esc(c) + '</button>';
        }).join('') + '</div>' +
        '<button class="suggestion" type="button" id="c300-passer">Vote blanc</button>';
    }
    var f = montrer(
      '<p class="partie-etape">' + esc(fiche.nom) + ' · Manche ' + actuel.manche + '/' +
      actuel.totalManches + ' · Au tour de <b>' + esc(actuel.participant.nom) + '</b></p>' +
      (fiche.moteur === 'M03' ? '' : '<h2>' + esc(texteJoueur(actuel.question)) + '</h2>') +
      (ui.indiceGuide && ui.indiceGuide.manche === actuel.manche
        ? '<p class="c300-indice">🤖 Indice du guide Spark : ' +
          esc(ui.indiceGuide.texte) + '</p>' : '') +
      (chronoSec ? '<div class="chrono"><div class="chrono-barre" id="c300-chrono-barre"></div></div>' +
        '<p class="partie-note" id="c300-chrono-texte"></p>' : '') +
      corps + scoresHtml() +
      '<button class="suggestion" type="button" id="c300-quitter">Quitter la partie</button>');
    var repondu = false;
    function repondre(valeur) {
      if (repondu) return;
      repondu = true;
      var restant = chronoSec ? Math.max(0, ui.deadline - Date.now()) : null;
      arreterChrono();
      var res = ui.partie.repondre(actuel.participant.id, valeur, { tempsRestantMs: restant });
      ecranFeedback(res, actuel);
    }
    f.querySelector('#c300-quitter').onclick = function () { arreterChrono(); ouvrirCatalogue(); };
    var boutonPasser = f.querySelector('#c300-passer');
    if (boutonPasser) boutonPasser.onclick = function () { repondre(null); };
    function brancherSuggestions(champ, zoneSug) {
      var timer = null;
      champ.addEventListener('input', function () {
        clearTimeout(timer);
        timer = setTimeout(function () {
          zoneSug.innerHTML = suggererNoms(fiche.code, champ.value, 8).map(function (n) {
            return '<button class="suggestion" type="button" data-c300-sug="' + esc(n) + '">' + esc(n) + '</button>';
          }).join('');
          zoneSug.querySelectorAll('[data-c300-sug]').forEach(function (b) {
            b.onclick = function () { champ.value = b.dataset.c300Sug; zoneSug.innerHTML = ''; champ.focus(); };
          });
        }, 90);
      });
    }
    if (fiche.moteur === 'M03') {
      f.querySelector('#c300-vrai').onclick = function () { repondre('vrai'); };
      f.querySelector('#c300-faux').onclick = function () { repondre('faux'); };
      var carteSwipe = f.querySelector('#c300-carte-swipe');
      var x0 = null;
      carteSwipe.addEventListener('pointerdown', function (e) { x0 = e.clientX; });
      carteSwipe.addEventListener('pointermove', function (e) {
        if (x0 != null) carteSwipe.style.transform = 'translateX(' + Math.max(-90, Math.min(90, e.clientX - x0)) + 'px)';
      });
      carteSwipe.addEventListener('pointerup', function (e) {
        if (x0 == null) return;
        var dx = e.clientX - x0; x0 = null; carteSwipe.style.transform = '';
        if (dx > 60) repondre('vrai'); else if (dx < -60) repondre('faux');
      });
      carteSwipe.addEventListener('pointercancel', function () { x0 = null; carteSwipe.style.transform = ''; });
    } else if (format === 'choix' || format === 'image' || format === 'audio' || format === 'roles') {
      f.querySelectorAll('[data-c300-choix]').forEach(function (b) {
        b.onclick = function () { repondre(b.dataset.c300Choix); };
      });
      if (format === 'image') {
        var zoneImage = f.querySelector('#c300-image-zone');
        if (actuel.image && actuel.image.src) {
          var etapeImg = Math.min(5, actuel.indicesReveles);
          var flou = [18, 13, 9, 5, 2, 0][etapeImg];
          var styleImg = 'filter:blur(' + flou + 'px)';
          if (actuel.image.transform === 'pixelise')
            styleImg = 'filter:blur(' + flou + 'px) contrast(1.25) saturate(1.2);image-rendering:pixelated';
          else if (actuel.image.transform === 'yeux')
            styleImg = 'filter:blur(' + Math.max(0, flou - 6) + 'px);transform:scale(' +
              [3.2, 2.8, 2.3, 1.8, 1.35, 1][etapeImg] + ');transform-origin:50% 28%';
          else if (actuel.image.transform === 'silhouette')
            styleImg = 'filter:brightness(' + [0, 0.08, 0.22, 0.45, 0.75, 1][etapeImg] +
              ') contrast(1.4) blur(' + Math.max(0, flou - 8) + 'px)';
          zoneImage.innerHTML = '<figure class="c300-figure c300-figure-image"><img class="c300-image" src="' +
            actuel.image.src + '" alt="Image à reconnaître" style="' + styleImg +
            '"></figure>';
        } else if (actuel.image && actuel.image.joueurId && global.EMOVIE_FOOT_PORTRAITS_V48) {
          var ref = global.EMOVIE_FOOT_PORTRAITS_V48.map[actuel.image.joueurId];
          var at = ref && global.EMOVIE_FOOT_PORTRAITS_V48.atlases[ref[0]];
          if (at) { var etapeA = Math.min(5, actuel.indicesReveles);
            var flouA = [16, 12, 8, 5, 2, 0][etapeA];
            var cx = ref[1] % at.cols, cy = Math.floor(ref[1] / at.cols);
            zoneImage.innerHTML = '<div class="vis-centre"><span class="compose-visuel atlas grand" ' +
              'style="width:min(220px,80vw);height:min(220px,80vw);filter:blur(' + flouA + 'px) contrast(1.2);' +
              'background-image:url(' + at.src + ');background-size:' + (at.cols * 100) + '% ' + (at.rows * 100) + '%;' +
              'background-position:' + (cx * 100 / (at.cols - 1)) + '% ' +
              (at.rows > 1 ? cy * 100 / (at.rows - 1) : 0) + '%"></span></div>'; }
        } else chargerVisuels(function (ok) {
          if (repondu || !zoneImage.isConnected) return;
          var V = global.EMOVIE_VISUELS;
          var ressource = null;
          if (ok && V && V.utilisables) {
            ressource = V.utilisables(actuel.image.categorie).filter(function (r) {
              return r.id === actuel.image.ressourceId ||
                r.entiteNom === actuel._question.image.entiteNom;
            })[0] || null;
          }
          if (!ressource) {
            zoneImage.innerHTML = '<p class="salon-alerte">Image à brancher : la base visuelle n’a pas pu être chargée, aucune image n’est affichée. La question au choix reste jouable.</p>';
            return;
          }
          var etape = actuel.indicesReveles;
          var transformation = fiche.code === 'F066'
            ? (etape >= 5 ? 'normale' : 'floue')
            : (etape >= 5 ? 'normale' : 'masquee');
          var niveauImage = Math.max(1, 6 - etape);
          zoneImage.innerHTML = '<div class="vis-centre">' +
            V.htmlRessource(ressource, transformation, niveauImage, 200) + '</div>' ;
          peindreAtlas(zoneImage);
        });
        var boutonDevoiler = f.querySelector('#c300-indice');
        if (boutonDevoiler) boutonDevoiler.onclick = function () {
          var r = ui.partie.revelerIndice(actuel.participant.id);
          if (r.ok) {
            var restantMs = chronoSec ? Math.max(0, ui.deadline - Date.now()) : 0;
            ecranQuestion();
            if (chronoSec) ui.deadline = Date.now() + restantMs;
          }
        };
      }
    } else if (format === 'nombre' || format === 'encheres') {
      var champNombre = f.querySelector('#c300-reponse');
      champNombre.addEventListener('keydown', function (e) {
        if (e.key === 'Enter') repondre(champNombre.value); });
      f.querySelector('#c300-valider').onclick = function () { repondre(champNombre.value); };
      champNombre.focus({ preventScroll: true });
    } else if (format === 'nom' || format === 'chaine') {
      var champ = f.querySelector('#c300-reponse');
      brancherSuggestions(champ, f.querySelector('#c300-suggestions'));
      champ.addEventListener('keydown', function (e) { if (e.key === 'Enter') repondre(champ.value); });
      f.querySelector('#c300-valider').onclick = function () { repondre(champ.value); };
      var bi = f.querySelector('#c300-indice');
      if (bi) bi.onclick = function () {
        var r = ui.partie.revelerIndice(actuel.participant.id);
        if (r.ok) { var restantMs = chronoSec ? Math.max(0, ui.deadline - Date.now()) : 0;
          var saisie = champ.value;
          ecranQuestion(); if (chronoSec) ui.deadline = Date.now() + restantMs;
          var nouveauChamp = document.querySelector('#c300-reponse');
          if (nouveauChamp) nouveauChamp.value = saisie; }
      };
      champ.focus({ preventScroll: true });
    } else if (format === 'ordre') {
      var sequence = [];
      var zoneSequence = f.querySelector('#c300-sequence');
      var boutonValiderOrdre = f.querySelector('#c300-valider');
      function majSequence() {
        zoneSequence.textContent = 'Ton ordre : ' + (sequence.length ? sequence.join(' → ') : '—');
        boutonValiderOrdre.disabled = sequence.length !== actuel.elements.length;
        f.querySelectorAll('[data-c300-element]').forEach(function (b) {
          b.disabled = sequence.indexOf(b.dataset.c300Element) >= 0;
        });
      }
      f.querySelectorAll('[data-c300-element]').forEach(function (b) {
        b.onclick = function () { sequence.push(b.dataset.c300Element); majSequence(); };
      });
      f.querySelector('#c300-annuler').onclick = function () { sequence.pop(); majSequence(); };
      boutonValiderOrdre.onclick = function () { repondre(sequence.slice()); };
    } else if (format === 'blind') {
      var placements = actuel.elements.map(function () { return null; });
      var indexArrivee = 0;
      var zoneBlind = f.querySelector('#c300-sequence');
      f.querySelectorAll('[data-c300-slot]').forEach(function (b) {
        b.onclick = function () {
          var slot = Number(b.dataset.c300Slot);
          if (placements[slot] != null || indexArrivee >= actuel.elements.length) return;
          placements[slot] = actuel.elements[indexArrivee];
          indexArrivee++;
          b.disabled = true;
          b.textContent = 'Place ' + (slot + 1) + ' : ' + placements[slot];
          zoneBlind.textContent = 'Ton classement : ' + placements.map(function (nom, idx) {
            return (idx + 1) + '. ' + (nom || '…'); }).join(' · ');
          if (indexArrivee >= actuel.elements.length) { repondre(placements.slice()); return; }
          f.querySelector('#c300-blind-compteur').textContent =
            (indexArrivee + 1) + '/' + actuel.elements.length;
          f.querySelector('#c300-blind-actuel').textContent = actuel.elements[indexArrivee];
        };
      });
    } else if (format === 'liste') {
      var trouves = [], erreursListe = 0;
      var champListe = f.querySelector('#c300-reponse');
      brancherSuggestions(champListe, f.querySelector('#c300-suggestions'));
      var majListe = function () {
        f.querySelector('#c300-liste-compteur').textContent =
          trouves.length + '/' + actuel.cible + ' trouvés · ' +
          erreursListe + '/' + actuel.erreursMax + ' erreurs';
        f.querySelector('#c300-sequence').textContent =
          'Trouvés : ' + (trouves.length ? trouves.join(', ') : '—');
      };
      var ajouter = function () {
        var saisie = champListe.value.trim();
        if (!saisie) return;
        var valides = actuel._question.valides;
        var canonique = valides.filter(function (n) { return norm(n) === norm(saisie); })[0] ||
          valides.filter(function (n) {
            return correspondNom(saisie, n, nomsPool(fiche.code)); })[0];
        champListe.value = '';
        f.querySelector('#c300-suggestions').innerHTML = '';
        if (canonique && trouves.indexOf(canonique) < 0) {
          trouves.push(canonique);
          f.querySelector('#c300-liste-erreur').textContent = '✅ ' + canonique;
        } else {
          erreursListe++;
          f.querySelector('#c300-liste-erreur').textContent = canonique
            ? 'Déjà trouvé : ' + canonique + ' (erreur ' + erreursListe + '/' + actuel.erreursMax + ')'
            : '❌ Pas dans le top (erreur ' + erreursListe + '/' + actuel.erreursMax + ')';
        }
        majListe();
        if (trouves.length >= actuel.cible || erreursListe >= actuel.erreursMax)
          repondre(trouves.slice());
        else champListe.focus({ preventScroll: true });
      };
      champListe.addEventListener('keydown', function (e) { if (e.key === 'Enter') ajouter(); });
      f.querySelector('#c300-ajouter').onclick = ajouter;
      f.querySelector('#c300-valider').onclick = function () { repondre(trouves.slice()); };
      champListe.focus({ preventScroll: true });
    } else if (format === 'paires') {
      var pairesTrouvees = [], erreursPaires = 0, selection = null;
      var totalPaires = actuel.elements.length / 2;
      f.querySelectorAll('[data-c300-carte]').forEach(function (b) {
        b.onclick = function () {
          if (b.disabled) return;
          if (selection === b) { selection = null; b.style.outline = '';
            b.setAttribute('aria-pressed', 'false'); return; }
          if (!selection) { selection = b; b.style.outline = '3px solid #FF2E4D';
            b.setAttribute('aria-pressed', 'true'); return; }
          var texte1 = actuel.elements[Number(selection.dataset.c300Carte)].texte;
          var texte2 = actuel.elements[Number(b.dataset.c300Carte)].texte;
          var bonnePaire = actuel._question.paires.some(function (pr) {
            return (pr[0] === texte1 && pr[1] === texte2) ||
              (pr[0] === texte2 && pr[1] === texte1);
          });
          selection.style.outline = '';
          selection.setAttribute('aria-pressed', 'false');
          b.setAttribute('aria-pressed', bonnePaire ? 'true' : 'false');
          if (bonnePaire) {
            selection.disabled = true; b.disabled = true;
            pairesTrouvees.push([texte1, texte2]);
          } else erreursPaires++;
          selection = null;
          f.querySelector('#c300-paires-compteur').textContent =
            pairesTrouvees.length + '/' + totalPaires + ' paires · ' +
            erreursPaires + ' erreur(s)';
          if (pairesTrouvees.length >= totalPaires)
            repondre({ paires: pairesTrouvees, erreurs: erreursPaires });
        };
      });
      f.querySelector('#c300-valider').onclick = function () {
        repondre({ paires: pairesTrouvees, erreurs: erreursPaires }); };
    } else if (format === 'petit-bac') {
      f.querySelector('#c300-valider').onclick = function () {
        var valeurs = [];
        f.querySelectorAll('[data-c300-bac]').forEach(function (input) {
          valeurs[Number(input.dataset.c300Bac)] = input.value; });
        repondre(valeurs);
      };
    } else if (format === 'draft') {
      var choisisDraft = [];
      var boutonValiderDraft = f.querySelector('#c300-valider');
      f.querySelectorAll('[data-c300-draft]').forEach(function (b) {
        b.onclick = function () {
          var nom = b.dataset.c300Draft;
          var idx = choisisDraft.indexOf(nom);
          if (idx >= 0) { choisisDraft.splice(idx, 1); b.style.outline = '';
            b.setAttribute('aria-pressed', 'false'); }
          else if (choisisDraft.length < 5) { choisisDraft.push(nom);
            b.style.outline = '3px solid #FF2E4D'; b.setAttribute('aria-pressed', 'true'); }
          var cout = choisisDraft.reduce(function (total, nomChoisi) {
            var pr = actuel.propositions.filter(function (x) { return x.nom === nomChoisi; })[0];
            return total + (pr ? pr.cout : 0);
          }, 0);
          f.querySelector('#c300-draft-compteur').textContent =
            choisisDraft.length + '/5 choisis' +
            (actuel.budget ? ' · coût ' + cout + '/' + actuel.budget : '');
          boutonValiderDraft.disabled = choisisDraft.length !== 5;
        };
      });
      boutonValiderDraft.onclick = function () { repondre(choisisDraft.slice()); };
    }
    demarrerChrono(chronoSec, function () { repondre(null); });
  }
  function ecranFeedback(res, actuel, niveauBot) {
    try { if (global.EMOVIE_AUDIO && !res.voteEnregistre) global.EMOVIE_AUDIO.evenement(res.correct ? 'correct' : res.points > 0 ? 'partiel' : 'faux', { id: 'c300-' + (ui.partie.etat.fiche.code || '') + '-' + ui.partie.etat.tour + '-' + (actuel && actuel.pseudo || '') }); } catch (e) {}
    var f = montrer(
      '<div class="c300-verdict ' + (res.correct ? 'ok' : res.points > 0 ? 'partiel' : 'rate') + '" role="status">' +
      '<h2>' + (res.voteEnregistre && res.reponse == null
        ? '🗳️ Vote enregistré'
        : res.correct ? '✓ Correct'
        : res.points > 0 ? '🟡 Partiellement juste'
        : '✕ Faux') + '</h2>' +
      '<p class="c300-points">+' + res.points + ' pts</p></div>' +
      '<p class="c300-reponse">' + esc(texteJoueur(res.explication)) + '</p>' +
      (res.imageRevelation
        ? '<figure class="c300-figure"><img class="c300-image" src="' + res.imageRevelation.src + '" alt="' +
          esc(res.imageRevelation.nom || 'Image de la réponse') + '">' +
          '<figcaption>' + esc(res.imageRevelation.nom || '') + '</figcaption></figure>'
        : '') +
      ((res.source || res.imageRevelation)
        ? '<details class="c300-credits"><summary>Crédits</summary><p>' +
          esc([res.imageRevelation && res.imageRevelation.nom,
            res.imageRevelation && res.imageRevelation.auteur,
            res.imageRevelation && res.imageRevelation.licence,
            res.source && res.source.nom, res.source && res.source.date]
            .filter(Boolean).join(' · ')) + '</p></details>' : '') +
      scoresHtml() +
      '<button class="btn btn-local" type="button" id="c300-suite">' +
      (res.fini ? 'Voir les résultats' : 'Tour suivant →') + '</button>');
    var suiteFaite = false;
    var suite = function () {
      if (suiteFaite) return; suiteFaite = true;
      annulerBotCatalogue();
      if (res.fini) ecranResultats(); else ecranTour(false);
    };
    f.querySelector('#c300-suite').onclick = suite;
    if (niveauBot) {
      /* Après Spark, on enchaîne tout seul (bots consécutifs,
         partie 100 % bots) sans jamais bloquer sur un clic. */
      var genFeedback = ++ui.botGen, partieFeedback = ui.partie;
      ui.botTimer = setTimeout(function () {
        if (genFeedback === ui.botGen && ui.partie === partieFeedback)
          suite();
      }, 1400);
    }
  }
  function enregistrerHistorique(resultat) {
    try {
      var h = JSON.parse(global.localStorage.getItem('emovie-catalogue300-historique') || '[]');
      h.unshift({ date: new Date().toISOString(), code: resultat.code, jeuNom: resultat.jeuNom,
        mode: resultat.mode, niveau: resultat.niveau, egalite: resultat.egalite,
        classement: resultat.classement });
      global.localStorage.setItem('emovie-catalogue300-historique', JSON.stringify(h.slice(0, 50)));
    } catch (e) {}
    /* Profil/historique existants : seulement si le pseudo du profil a
       joué sous son nom (pas en équipes), jamais en double. */
    try {
      var S = global.QIDUEL_SOCIAL;
      if (S && S.enregistrerResultatLocal && S.etat && resultat.mode !== 'equipes') {
        var pseudo = S.etat().profil && S.etat().profil.pseudo;
        if (pseudo && resultat.classement.some(function (c) { return c.pseudo === pseudo; })) {
          var r = { id: 'c300-' + resultat.code + '-' + Date.now(), jeuId: resultat.code,
            jeuNom: resultat.jeuNom, univers: resultat.univers, dureeMs: resultat.dureeMs,
            egalite: resultat.egalite, classement: resultat.classement };
          S.enregistrerResultatLocal(r);
          if (global.QIDUEL_COMP && global.QIDUEL_COMP.enregistrerResultatLocal)
            global.QIDUEL_COMP.enregistrerResultatLocal(r);
        }
      }
    } catch (e) {}
  }
  function ecranResultats() {
    var resultat = ui.partie.resultat();
    if (!ui.partie.etat._enregistre) { ui.partie.etat._enregistre = true; enregistrerHistorique(resultat); }
    var fiche = ui.partie.etat.fiche;
    var f = montrer(
      '<p class="partie-etape">Résultats · ' + esc(fiche.nom) + '</p>' +
      '<h2>' + (resultat.egalite ? 'Égalité parfaite !'
        : '🏆 ' + esc(resultat.vainqueur.pseudo) + ' gagne !') + '</h2>' +
      '<ol class="classement-partie">' + resultat.classement.map(function (c) {
        return '<li><span>' + c.rang + '. ' + esc(c.pseudo) + '</span><b>' + c.score + ' pts</b>' +
          '<small>' + c.bonnes + ' ✓ · ' + c.mauvaises + ' ✗' +
          (fiche.moteur === 'M03' ? ' · meilleure série ' + c.meilleureSerie : '') + '</small></li>';
      }).join('') + '</ol>' +
      '<button class="btn btn-local" type="button" id="c300-revanche">Revanche (même jeu, nouveau tirage)</button> ' +
      '<button class="suggestion" type="button" id="c300-catalogue">Retour au catalogue</button> ' +
      '<button class="fermer" type="button" id="c300-fermer">Fermer</button>');
    f.querySelector('#c300-revanche').onclick = function () {
      ui.partie = ui.partie.revanche();
      ecranTour(true);
    };
    f.querySelector('#c300-catalogue').onclick = ouvrirCatalogue;
    f.querySelector('#c300-fermer').onclick = fermer;
  }

  /* ---------- online salon par code, serveur autorité ----------
     Réutilise les salons Supabase existants (qiduel_create_room/join_room/
     snapshot/set_ready/start_game/heartbeat/leave_room) et les RPC moteurs
     de supabase/moteurs.sql. Le client n'envoie que des intentions :
     question, réponse, chrono et scores viennent du serveur, la réponse
     n'arrive qu'en phase revelation/fini. 56 fiches locales
     M01–M13/M16–M19 : online prouvé par tests-moteurs-online.mjs
     (245 assertions API réelles), badge « JOUABLE EN LIGNE ».
     M14/M15 exclus online (droits), M20 sans salon moteurs. */
  var online = { roomId: null, codeSalon: null, fiche: null, timer: null,
    chronoTimer: null, signature: null, session: null, reglages: null,
    offsetMs: 0, deadlineMs: null, chronoSec: 0,
    brouillon: brouillonVide(''), cache: null, envoiCle: null,
    pollEnCours: false, pollEchecs: 0, pollProchain: 0, pollErreur: '',
    rendreDemande: false, envoiEnCours: false, reglagesBrouillon: null,
    autoCle: null, autoTimer: null, autoDebut: 0, autoFaite: null,
    vusJoueurs: {}, dernierBattement: 0 };
  try {
    var repriseOn = JSON.parse(global.localStorage.getItem('emovie-catalogue300-salon') || 'null');
    if (repriseOn) { online.roomId = repriseOn.roomId; online.codeSalon = repriseOn.code;
      online.fiche = repriseOn.fiche; online.reglages = repriseOn.reglages || null; }
  } catch (e) {}
  function brancheOnline() {
    return typeof QIDUEL_ONLINE !== 'undefined' && QIDUEL_ONLINE.supabaseUrl && QIDUEL_ONLINE.publishableKey;
  }
  function sauverSalonOnline() {
    try {
      if (online.roomId) global.localStorage.setItem('emovie-catalogue300-salon',
        JSON.stringify({ roomId: online.roomId, code: online.codeSalon,
          fiche: online.fiche, reglages: online.reglages }));
      else global.localStorage.removeItem('emovie-catalogue300-salon');
    } catch (e) {}
  }
  function arreterOnline() {
    if (online.timer) clearInterval(online.timer);
    if (online.chronoTimer) clearInterval(online.chronoTimer);
    if (online.autoTimer) clearInterval(online.autoTimer);
    online.timer = online.chronoTimer = online.autoTimer = null;
    online.autoCle = null;
    online.pollEchecs = 0; online.pollProchain = 0; online.rendreDemande = false;
  }
  /* Erreurs joueur traduites : jamais de code serveur brut. */
  function erreurJoueur(err) {
    if (global.EMOVIE_ERREURS) return global.EMOVIE_ERREURS.message(err);
    var brut = String((err && (err.message || err.msg || err.hint)) || err || '');
    var bas = brut.toLowerCase(), statut = err && err.statut;
    if (statut === 404 || /pgrst202|schema cache|could not find the function|does not exist/.test(bas))
      return 'En ligne bientôt pour ce jeu. Réessaie plus tard ou joue en local.';
    if (/failed to fetch|network|load failed/.test(bas))
      return 'Connexion impossible pour le moment, réessaie dans un instant.';
    if (statut === 429 || bas.indexOf('rate limit') >= 0 || bas.indexOf('trop de tentatives') >= 0)
      return 'Trop de tentatives, attends une minute puis réessaie.';
    if (statut === 401 || statut === 403 || /jwt|invalid refresh|refresh token|session.*expir/.test(bas))
      return 'Ta session a expiré, reconnecte-toi.';
    if (bas.indexOf('qiduel_partie_commencee') >= 0)
        return 'La partie a déjà commencé dans ce salon. Demande à ton ami de te réinviter pour la prochaine.';
      if (bas.indexOf('qiduel_salon_introuvable') >= 0)
        return 'Salon introuvable : vérifie le code, ou la partie a peut-être déjà commencé.';
      if (bas.indexOf('qiduel_pseudo_pris') >= 0)
        return 'Ce pseudo est déjà pris dans ce salon. Choisis-en un autre.';
      if (bas.indexOf('qiduel_salon_plein') >= 0)
        return 'Ce salon est complet : plus de place libre.';
      if (bas.indexOf('qiduel_non_connecte') >= 0)
        return 'Connecte-toi pour jouer en ligne.';
      if (/duplicate key|violates|constraint|column|syntax|permission denied|row-level/.test(bas))
      return 'Oups, ça n’a pas marché. Réessaie dans un instant.';
    if (/[àâéèêëîïôöùûüç]/i.test(brut) ||
        /^(salon|joueur|action|pas assez|tous les|il faut|ce salon|partie|réponse|donne un|complète|draft|touche d’abord|choisis|entre le|connexion requise)/i.test(brut))
      return brut;
    return 'Oups, ça n’a pas marché. Réessaie dans un instant.';
  }
  function sessionLiee(sess) { return !!(sess && sess.user &&
    (sess.user.email || (sess.user.identities || []).length ||
     sess.user.is_anonymous === false)); }
  function lireSession() {
    try { return JSON.parse(global.localStorage.getItem('emovie-online-session') || 'null'); }
    catch (e) { return null; }
  }
  function sessionValide(sess) { return !!(sess && sess.access_token && sess.expires_at &&
    sess.expires_at * 1000 > Date.now() + 60000); }
  /* Auth partagée : window.EMOVIE_AUTH si présent, sinon session relue
     dans localStorage à chaque auth. Refresh dédupliqué. Jamais de nouvel
     invité si une session existe et que son refresh échoue. */
  var authEnCours = null;
  function authOnline() {
    if (authEnCours) return authEnCours;
    authEnCours = (async function () {
      var A = global.EMOVIE_AUTH;
      if (A) {
        var fn = typeof A === 'function' ? A
          : (A.auth || A.assurerSession || A.getSession || A.session);
        if (fn) {
          var res = await fn.call(A);
          var sess = res && (res.session || res);
          if (sess && sess.access_token) { online.session = sess; return sess; }
          online.session = lireSession();
          if (sessionValide(online.session)) return online.session;
          if (!online.session) throw new Error('Ta session a expiré, reconnecte-toi.');
        }
      }
      online.session = lireSession(); // relue à chaque auth
      if (sessionValide(online.session)) return online.session;
      if (online.session && online.session.refresh_token) {
        var rr = null;
        try {
          rr = await fetch(QIDUEL_ONLINE.supabaseUrl + '/auth/v1/token?grant_type=refresh_token', {
            method: 'POST',
            headers: { apikey: QIDUEL_ONLINE.publishableKey, 'Content-Type': 'application/json' },
            body: JSON.stringify({ refresh_token: online.session.refresh_token }) });
        } catch (e) {}
        if (rr && rr.ok) { online.session = await rr.json();
          try { global.localStorage.setItem('emovie-online-session', JSON.stringify(online.session)); } catch (e) {}
          return online.session; }
        throw new Error(sessionLiee(online.session)
          ? 'Ta session a expiré, reconnecte-toi.'
          : 'Connexion impossible pour le moment, réessaie dans un instant.');
      }
      if (online.session) throw new Error('Ta session a expiré, reconnecte-toi.');
      var r;
      try {
        r = await fetch(QIDUEL_ONLINE.supabaseUrl + '/auth/v1/signup', {
          method: 'POST',
          headers: { apikey: QIDUEL_ONLINE.publishableKey, 'Content-Type': 'application/json' },
          body: JSON.stringify({ data: {} }) });
      } catch (e) { throw new Error('Connexion impossible pour le moment, réessaie dans un instant.'); }
      if (!r.ok) throw new Error('Connexion impossible pour le moment, réessaie dans un instant.');
      online.session = await r.json();
      try { global.localStorage.setItem('emovie-online-session', JSON.stringify(online.session)); } catch (e) {}
      return online.session;
    })().finally(function () { authEnCours = null; });
    return authEnCours;
  }
  async function rpcOnline(nom, args) {
    var C = global.EMOVIE_COMPTE;
    if (C && typeof C.rpc === 'function') {
      try { return await C.rpc(nom, args || {}); }
      catch (e) { throw new Error(erreurJoueur(e)); }
    }
    var s = await authOnline();
    var r;
    try {
      r = await fetch(QIDUEL_ONLINE.supabaseUrl + '/rest/v1/rpc/' + nom, {
        method: 'POST',
        headers: { apikey: QIDUEL_ONLINE.publishableKey,
          Authorization: 'Bearer ' + s.access_token, 'Content-Type': 'application/json' },
        body: JSON.stringify(args || {}) });
    } catch (e) { throw new Error(erreurJoueur(e)); }
    var data = await r.json().catch(function () { return null; });
    if (!r.ok) { var err = new Error((data && (data.message || data.hint)) || '');
      err.statut = r.status; throw new Error(erreurJoueur(err)); }
    return data;
  }
  function verrouiller(f, promesse) {
    var boutons = f ? Array.prototype.slice.call(f.querySelectorAll('button')) : [];
    boutons.forEach(function (b) { b.disabled = true; });
    return Promise.resolve(promesse).finally(function () {
      boutons.forEach(function (b) { if (b.isConnected) b.disabled = false; }); });
  }
  function reglagesDefaut(fiche) {
    var manchesExp={quiz:10,estimation:10,intrus:10,emojis:10,associations:5,aveugle:5,equipe:3,deduction:3};
    var manches=manchesExp[fiche.experienceType||fiche.experienceId]||5;
    if (fiche && fiche.univers === 'culture') {
      var opts = chronoOptions(fiche.moteur);
      return { manches: manches, niveau: 'facile',
        chronoSec: opts[2] ? opts[2][0] : opts[0][0] };
    }
    return { manches: manches, niveau: 'normal', chronoSec: chronoOptions(fiche.moteur)[0][0] };
  }
  /* ----- client générique catalogue300 : type_reponse + donnees_publiques
     Contrat serveur (supabase/moteurs.sql) : emovie_moteur_etat renvoie
     type_reponse (choix/nombre/nom/ordre/liste/paires/draft) et
     donnees_publiques, jamais la réponse avant révélation. Réponse via
     emovie_moteur_repondre(p_room, p_valeur, p_reponse) : p_valeur texte
     pour choix/nombre/nom, p_reponse jsonb pour ordre (ids), liste
     (noms), paires ({paires:{id:valeur}}), draft ({choix:[ids]}). ----- */
  function brouillonVide(cle) {
    return { cle: cle || '', choix: null, saisie: '', ordre: [], liste: [],
      listeSaisie: '', paires: {}, paireGauche: null, draft: [] };
  }
  function construireReponseOnline(etat, brouillon) {
    if (!etat || !brouillon) return null;
    var d = etat.donnees_publiques || {};
    var type = etat.type_reponse;
    if (type === 'choix') {
      return brouillon.choix != null && String(brouillon.choix) !== ''
        ? { p_valeur: String(brouillon.choix), p_reponse: null } : null;
    }
    if (type === 'nombre') {
      var nombre = String(brouillon.saisie == null ? '' : brouillon.saisie).trim();
      return /^-?[0-9]+([.,][0-9]+)?$/.test(nombre)
        ? { p_valeur: nombre, p_reponse: null } : null;
    }
    if (type === 'nom') {
      var nom = String(brouillon.saisie == null ? '' : brouillon.saisie).trim();
      return nom ? { p_valeur: nom, p_reponse: null } : null;
    }
    if (type === 'ordre') {
      var ids = (d.elements || []).map(function (e) { return e.id; });
      var ordre = brouillon.ordre || [];
      var complet = ordre.length === ids.length && ids.length > 0 &&
        ordre.every(function (id) { return ids.indexOf(id) >= 0; }) &&
        new Set(ordre).size === ordre.length;
      return complet ? { p_valeur: null, p_reponse: ordre.slice() } : null;
    }
    if (type === 'liste') {
      var vus = {}, liste = [];
      (brouillon.liste || []).forEach(function (x) {
        var v = String(x == null ? '' : x).trim();
        if (v && !vus[norm(v)] && liste.length < 12) { vus[norm(v)] = 1; liste.push(v); }
      });
      return { p_valeur: null, p_reponse: liste };
    }
    if (type === 'paires') {
      var gaucheIds = (d.gauche || []).map(function (e) { return e.id; });
      var droite = d.droite || [], paires = {};
      Object.keys(brouillon.paires || {}).forEach(function (k) {
        if (gaucheIds.indexOf(k) >= 0 && droite.indexOf(brouillon.paires[k]) >= 0)
          paires[k] = brouillon.paires[k];
      });
      return { p_valeur: null, p_reponse: { paires: paires } };
    }
    if (type === 'draft') {
      var pool = d.pool || [], taille = d.taille || 3, budget = d.budget;
      var choixDraft = brouillon.draft || [];
      var cout = 0, valide = choixDraft.length === taille &&
        new Set(choixDraft).size === choixDraft.length;
      choixDraft.forEach(function (id) {
        var el = pool.filter(function (e) { return e.id === id; })[0];
        if (!el) valide = false; else cout += el.cout || 0;
      });
      if (budget != null && cout > budget) valide = false;
      return valide ? { p_valeur: null, p_reponse: { choix: choixDraft.slice() } } : null;
    }
    return null;
  }
  function coutDraftOnline(d, choixDraft) {
    return (choixDraft || []).reduce(function (total, id) {
      var el = (d.pool || []).filter(function (e) { return e.id === id; })[0];
      return total + (el ? el.cout || 0 : 0);
    }, 0);
  }
  /* HTML de la question online selon type_reponse/donnees_publiques.
     M01 (indices) et M03 (swipe) gardent leur interaction propre. */
  function htmlQuestionOnline(etat, fiche, brouillon) {
    var d = etat.donnees_publiques || {};
    var b = brouillon || brouillonVide('');
    var question = '<h2>' + esc(texteJoueur(etat.question)) + '</h2>';
    var passer = '<button class="suggestion" type="button" id="c300-on-passer">Passer</button>';
    var champSaisie = function (placeholder, typeInput) {
      return '<label class="sr" for="c300-on-reponse">Ta réponse</label>' +
        '<input class="rech-input" id="c300-on-reponse" type="' +
        (typeInput === 'number' ? 'number' : 'text') + '"' +
        (typeInput === 'number' ? ' inputmode="decimal"' : '') +
        ' autocomplete="off" placeholder="' + esc(placeholder) + '" value="' +
        esc(typeInput === 'liste' ? b.listeSaisie : b.saisie) + '">';
    };
    if (fiche.moteur === 'M01') {
      return question +
        (etat.indices || []).map(function (i) { return '<p class="c300-indice">💡 ' + esc(i) + '</p>'; }).join('') +
        '<p class="c300-meta">Répondre maintenant : <b>' + etat.points_si_reponse + ' pts</b>' +
        (etat.indices_restants ? ' · indice suivant : ' + pointsM01(etat.indices_reveles + 1) + ' pts' : ' · plus d’indice à ce niveau') + '</p>' +
        champSaisie('Tape le nom, les fautes sont tolérées') +
        '<div id="c300-on-suggestions" class="c300-suggestions"></div>' +
        '<button class="btn btn-local" type="button" id="c300-on-valider">Valider</button> ' +
        (etat.indices_restants ? '<button class="suggestion" type="button" id="c300-on-indice">Indice suivant</button> ' : '') +
        passer;
    }
    if (fiche.moteur === 'M03') {
      return '<div class="c300-swipe" id="c300-on-carte" role="group" aria-label="Affirmation à juger">' +
        '<p>' + esc(texteJoueur(etat.question)) + '</p><p class="c300-meta">← balaye à gauche si c’est faux · à droite si c’est vrai →</p></div>' +
        '<p class="c300-meta">🔥 Ta série : ' + (etat.moi ? etat.moi.serie : 0) +
        ' · multiplicateur ×' + multiplicateurSerie(etat.moi ? etat.moi.serie : 0).toFixed(2).replace('.', ',') + '</p>' +
        '<div class="c300-vf"><button class="btn c300-faux" type="button" id="c300-on-faux">✗ FAUX</button>' +
        '<button class="btn c300-vrai" type="button" id="c300-on-vrai">✓ VRAI</button></div>' +
        '<button class="suggestion" type="button" id="c300-on-passer">Passer (série perdue)</button>';
    }
    switch (etat.type_reponse) {
      case 'choix': {
        var elements = d.elements && d.elements.length ? d.elements
          : (etat.choix || []).map(function (c) { return { id: c, label: c }; });
        return question +
          (d.emojis ? '<p class="c300-on-emojis">' + esc(d.emojis) + '</p>' : '') +
          '<div class="choix-partie">' + elements.map(function (e) {
            return '<button type="button" data-c300-on-choix="' + esc(e.id) + '">' + esc(e.label) +
              (e.detail ? '<br><small>' + esc(e.detail) + '</small>' : '') + '</button>';
          }).join('') + '</div>' + passer;
      }
      case 'nombre':
        return question +
          '<p class="c300-meta">' + esc(d.critere || 'Estime la valeur') +
          (d.unite ? ' · en ' + esc(d.unite) : '') +
          (d.min != null && d.max != null ? ' · entre ' + d.min + ' et ' + d.max : '') +
          ' · le plus proche marque le plus.</p>' +
          champSaisie('Tape un nombre', 'number') +
          '<button class="btn btn-local" type="button" id="c300-on-valider">Valider</button> ' + passer;
      case 'nom': {
        var metaNom = d.ligne && d.colonne ? 'Case : ' + d.ligne + ' × ' + d.colonne
          : d.depart ? 'Départ : ' + d.depart + (d.regle ? ' · donne ' + d.regle : '')
          : d.categorie ? 'Catégorie : ' + d.categorie + (d.lettre ? ' · lettre ' + d.lettre : '')
          : '';
        return question +
          (metaNom ? '<p class="c300-indice">' + esc(texteJoueur(metaNom)) + '</p>' : '') +
          champSaisie('Tape le nom, les fautes sont tolérées') +
          '<div id="c300-on-suggestions" class="c300-suggestions"></div>' +
          '<button class="btn btn-local" type="button" id="c300-on-valider">Valider</button> ' + passer;
      }
      case 'ordre': {
        var elementsOrdre = d.elements || [];
        var labels = {};
        elementsOrdre.forEach(function (e) { labels[e.id] = e.label; });
        return question +
          '<p class="c300-meta">Touche les éléments dans le bon ordre' +
          (d.sens ? ' (' + esc(d.sens) + ')' : '') +
          (d.critere ? ' selon ' + esc(d.critere) : '') + '.</p>' +
          '<div class="choix-partie">' + elementsOrdre.map(function (e) {
            var pris = b.ordre.indexOf(e.id) >= 0;
            return '<button type="button" data-c300-on-element="' + esc(e.id) + '" aria-pressed="' + pris + '"' +
              (pris ? ' disabled class="choisi"' : '') + '>' + esc(e.label) +
              (e.detail ? '<br><small>' + esc(e.detail) + '</small>' : '') + '</button>';
          }).join('') + '</div>' +
          '<p class="c300-indice">Ton ordre : ' +
          (b.ordre.length ? b.ordre.map(function (id) { return esc(labels[id] || id); }).join(' → ') : '—') + '</p>' +
          '<button class="suggestion" type="button" id="c300-on-annuler"' +
          (b.ordre.length ? '' : ' disabled') + '>Annuler le dernier</button> ' +
          '<button class="btn btn-local" type="button" id="c300-on-valider"' +
          (b.ordre.length === elementsOrdre.length && elementsOrdre.length ? '' : ' disabled') +
          '>Valider l’ordre</button> ' + passer;
      }
      case 'liste': {
        var cible = d.taille || d.max_compte || null;
        return question +
          (d.categorie ? '<p class="c300-meta">Catégorie : ' + esc(d.categorie) + '</p>' : '') +
          (d.a_memoriser && d.a_memoriser.length
            ? '<p class="c300-indice">👀 Mémorise : <b>' + d.a_memoriser.map(esc).join(' · ') + '</b>' +
              (d.affichage_sec ? ' — masqués par le serveur après ' + d.affichage_sec + ' s.' : '') + '</p>'
            : d.masque ? '<p class="c300-indice">🙈 Noms masqués par le serveur : récite-les de mémoire.</p>' : '') +
          '<p class="c300-meta"><b>' + b.liste.length + (cible ? '/' + cible : '') +
          ' nom(s) dans ta liste</b> — ajoute-les un par un, puis termine.</p>' +
          champSaisie('Tape un nom puis Ajouter', 'liste') +
          '<div id="c300-on-suggestions" class="c300-suggestions"></div>' +
          '<button class="btn btn-local" type="button" id="c300-on-ajouter">Ajouter</button> ' +
          '<button class="suggestion" type="button" id="c300-on-valider">Terminer et envoyer</button> ' + passer +
          (b.liste.length
            ? '<div class="c300-suggestions">' + b.liste.map(function (x, idx) {
                return '<button class="suggestion" type="button" data-c300-on-liste-retirer="' + idx +
                  '" title="Retirer">' + esc(x) + ' ✕</button>';
              }).join('') + '</div>'
            : '<p class="c300-meta">Ta liste : —</p>');
      }
      case 'paires': {
        var gauche = d.gauche || [], droiteP = d.droite || [];
        var nbPaires = Object.keys(b.paires).length;
        return question +
          '<p class="c300-meta">Touche un nom à gauche, puis ' +
          esc(d.attribut || 'sa paire') + ' à droite. <b>' + nbPaires + '/' + gauche.length +
          ' paires</b> — tu peux corriger avant d’envoyer.</p>' +
          '<div class="choix-partie">' + gauche.map(function (e) {
            var sel = b.paireGauche === e.id, lie = b.paires[e.id];
            return '<button type="button" data-c300-on-gauche="' + esc(e.id) + '" aria-pressed="' + sel + '"' +
              (sel ? ' class="choisi"' : '') + '>' + esc(e.label) +
              (lie ? ' → ' + esc(lie) : '') + '</button>';
          }).join('') + '</div>' +
          '<div class="choix-partie c300-on-droite">' + droiteP.map(function (v) {
            var utilisee = Object.keys(b.paires).some(function (k) { return b.paires[k] === v; });
            return '<button type="button" data-c300-on-droite="' + esc(v) + '" aria-pressed="' + utilisee + '"' +
              (utilisee ? ' class="choisi"' : '') + '>' + esc(v) + '</button>';
          }).join('') + '</div>' +
          '<button class="btn btn-local" type="button" id="c300-on-valider">Envoyer mes paires</button> ' + passer;
      }
      case 'draft': {
        var pool = d.pool || [], taille = d.taille || 3;
        var cout = coutDraftOnline(d, b.draft);
        var pret = b.draft.length === taille && (d.budget == null || cout <= d.budget);
        return question +
          '<p class="c300-meta"><b>' + b.draft.length + '/' + taille + ' choisis' +
          (d.budget != null ? ' · coût ' + cout + '/' + d.budget + ' crédits' : '') + '</b>' +
          (d.budget != null && cout > d.budget ? ' — budget dépassé, retire un choix.' : '') + '</p>' +
          '<div class="choix-partie">' + pool.map(function (e) {
            var sel = b.draft.indexOf(e.id) >= 0;
            return '<button type="button" data-c300-on-draft="' + esc(e.id) + '" aria-pressed="' + sel + '"' +
              (sel ? ' class="choisi"' : '') + '>' + esc(e.label) +
              '<br><small>' + (e.detail ? esc(e.detail) + ' · ' : '') + 'coût ' + e.cout + '</small></button>';
          }).join('') + '</div>' +
          '<button class="btn btn-local" type="button" id="c300-on-valider"' +
          (pret ? '' : ' disabled') + '>Valider mon draft</button> ' + passer;
      }
      default:
        return question +
          '<p class="salon-alerte">Format bientôt disponible (' +
          esc(etat.type_reponse || 'absent') + ') : aucune réponse fabriquée, passe ou quitte le salon.</p>' +
          passer;
    }
  }
  function ouvrirOnline(code) {
    var fiche = PAR_CODE[code];
    if (fiche) code = fiche.code; /* doublon Cxxx -> fiche mixte canonique */
    if (!peutSalonOnline(fiche)) { ouvrirCatalogue(); return; }
    /* Autocomplétion A/C online : pack chargé à la demande, jamais requis
       pour répondre (le serveur valide, tolérance aux fautes incluse). */
    if (fiche.code[0] !== 'F') chargerDataAC(fiche.code, function () {});
    arreterChrono();
    if (!brancheOnline()) {
      var f0 = montrer('<h2>🌐 ' + esc(fiche.nom) + ' en ligne</h2>' +
        '<p class="salon-alerte">En ligne bientôt. Le local marche déjà.</p>' +
        '<button class="suggestion" type="button" id="c300-on-retour">Retour à la fiche</button>');
      f0.querySelector('#c300-on-retour').onclick = function () { ouvrirFiche(code); };
      return;
    }
    if (online.roomId && online.fiche === code) { online.signature = null; rendreOnline(false); demarrerPollOnline(); return; }
    var pseudo = (global.EMOVIE_ERREURS && global.EMOVIE_ERREURS.pseudoSalon()) || joueursLocaux()[0] || '';
    var autreSalon = online.roomId && online.fiche !== code
      ? '<p class="salon-alerte">Tu as un salon en cours pour ' + esc(online.fiche || '') +
        ' (code ' + esc(online.codeSalon || '') + '). ' +
        '<button class="suggestion" type="button" id="c300-on-reprendre">Le reprendre</button> ' +
        '<button class="suggestion" type="button" id="c300-on-oublier">L’oublier</button></p>' : '';
    var f = montrer(
      '<p class="c300-meta">' + badgeOnline(fiche) + '</p>' +
      '<h2>🌐 ' + esc(fiche.nom) + ' en ligne</h2>' +
      '<p>2 à 12 joueurs, chacun son téléphone, même question en simultané. ' +
      'Le serveur tire la question, tient le chrono et les scores ; la réponse ' +
      'n’est révélée qu’une fois que tout le monde a répondu (ou chrono fini).</p>' +
      '<p class="c300-raison">' + esc(fiche.raisonOnline) + '</p>' + autreSalon +
      '<label>Ton pseudo<input class="rech-input" id="c300-on-pseudo" maxlength="20" autocomplete="off" value="' + esc(pseudo) + '"></label>' +
      '<button class="btn btn-creer" type="button" id="c300-on-creer">Créer un salon</button>' +
      '<label>Code du salon d’un ami<input class="rech-input" id="c300-on-code" maxlength="6" autocomplete="off" style="text-transform:uppercase" placeholder="ABC234"></label>' +
      '<button class="btn btn-rejoindre" type="button" id="c300-on-rejoindre">Rejoindre par code</button>' +
      '<p class="c300-erreur" id="c300-on-erreur" role="alert"></p>' +
      '<button class="suggestion" type="button" id="c300-on-retour">Retour à la fiche</button> ' +
      '<button class="fermer" type="button" id="c300-on-fermer">Fermer</button>');
    function erreur(e) {
      f.querySelector('#c300-on-erreur').textContent = '⚠️ ' + erreurJoueur(e);
      var pris = global.EMOVIE_ERREURS ? global.EMOVIE_ERREURS.estPseudoPris(e)
        : /déjà pris dans ce salon/.test(erreurJoueur(e));
      if (pris) { var champP = f.querySelector('#c300-on-pseudo');
        if (champP) { champP.classList.add('champ-erreur'); champP.focus();
          try { champP.select(); } catch (x) {} } }
    }
    f.querySelector('#c300-on-retour').onclick = function () { ouvrirFiche(code); };
    f.querySelector('#c300-on-fermer').onclick = fermer;
    var bRep = f.querySelector('#c300-on-reprendre');
    if (bRep) bRep.onclick = function () { ouvrirOnline(online.fiche); };
    var bOub = f.querySelector('#c300-on-oublier');
    if (bOub) bOub.onclick = function () {
      online.roomId = online.codeSalon = online.fiche = null; sauverSalonOnline(); ouvrirOnline(code); };
    f.querySelector('#c300-on-creer').onclick = async function () {
      if (online.envoiEnCours) return;
      var p = f.querySelector('#c300-on-pseudo').value.trim();
      if (!p) return erreur(new Error('Choisis un pseudo'));
      online.envoiEnCours = true;
      try {
        var reg = reglagesDefaut(fiche);
        var r = await verrouiller(f, rpcOnline('qiduel_create_room', { p_pseudo: p, p_game_id: 'catalogue300',
          p_visibility: 'prive', p_players_min: 2, p_players_max: 12,
          p_teams_mode: 'individuel', p_variant: code,
          p_round_seconds: reg.chronoSec,
          p_difficulty: fiche.univers === 'culture' ? 1 : 2 }));
        online.roomId = r.room_id; online.codeSalon = r.code; online.fiche = code;
        online.reglages = reg; online.signature = null; sauverSalonOnline();
        rendreOnline(false); demarrerPollOnline();
      } catch (e) { erreur(e); } finally { online.envoiEnCours = false; }
    };
    f.querySelector('#c300-on-rejoindre').onclick = async function () {
      if (online.envoiEnCours) return;
      var p = f.querySelector('#c300-on-pseudo').value.trim();
      var c = f.querySelector('#c300-on-code').value.trim().toUpperCase();
      if (!p) return erreur(new Error('Choisis un pseudo'));
      if (!c) return erreur(new Error('Entre le code du salon'));
      online.envoiEnCours = true;
      try {
        var r = await verrouiller(f, rpcOnline('qiduel_join_room', { p_code: c, p_pseudo: p }));
        online.roomId = r.room_id; online.codeSalon = r.code || c; online.fiche = code;
        online.reglages = reglagesDefaut(fiche); online.signature = null; sauverSalonOnline();
        rendreOnline(false); demarrerPollOnline();
      } catch (e) { erreur(e); } finally { online.envoiEnCours = false; }
    };
  }
  function demarrerPollOnline() {
    if (global.EMOVIE_PRESENCE && online.roomId)
      global.EMOVIE_PRESENCE.demarrer(online.roomId, rpcOnline);
    if (online.timer) clearInterval(online.timer);
    if (online.etatHandler) global.removeEventListener('emovie:salon-etat', online.etatHandler);
    online.etatHandler = function () {
      if (online.timer && !document.hidden && ui.feuille &&
          ui.feuille.classList.contains('ouvert')) rendreOnline(true);
    };
    global.addEventListener('emovie:salon-etat', online.etatHandler);
    online.timer = setInterval(function () {
      if (!document.hidden && ui.feuille && ui.feuille.classList.contains('ouvert') &&
          !online.pollEnCours && Date.now() >= online.pollProchain)
        rendreOnline(true);
    }, 1500);
    if (!global.__emovieC300Fermeture) {
      global.__emovieC300Fermeture = function (e) {
        var id = e && e.detail && (e.detail.id || e.detail.feuille);
        if (!id || id === 'feuille-catalogue300') arreterOnline();
      };
      document.addEventListener('emovie:feuille-fermee',
        global.__emovieC300Fermeture);
    }
    if (online.focusHandler) { document.removeEventListener('visibilitychange', online.focusHandler);
      global.removeEventListener('focus', online.focusHandler); }
    online.focusHandler = function () {
      if (online.roomId && ui.feuille && ui.feuille.classList.contains('ouvert') &&
          document.visibilityState !== 'hidden') { online.signature = null; rendreOnline(false); } };
    document.addEventListener('visibilitychange', online.focusHandler);
    global.addEventListener('focus', online.focusHandler);
  }
  function ouvrirSalonOnline(info) {
    if (!info || !info.roomId || !PAR_CODE[info.variante]) return false;
    online.roomId = info.roomId; online.codeSalon = info.code;
    online.fiche = info.variante; online.reglages = reglagesDefaut(PAR_CODE[info.variante]);
    online.signature = null; sauverSalonOnline();
    if (info.variante[0] !== 'F') chargerDataAC(info.variante, function () {});
    rendreOnline(false); demarrerPollOnline(); return true;
  }
  function normaliserSnapshot(snap) {
    if (snap && snap.room) {
      return { code: snap.room.code, statut: snap.room.status, gameId: snap.room.game_id,
        variante: snap.room.variant,
        parametres: { dureeMancheSec: snap.room.round_seconds }, 
        joueurs: (snap.players || []).map(function (j) { return { id: j.user_id, pseudo: j.pseudo,
          avatar: j.avatar, role: j.role, pret: j.ready, connexion: j.connection,
          moi: j.user_id === snap.me }; }) };
    }
    return { code: snap.code, statut: snap.statut, parametres: snap.parametres || {},
      joueurs: (snap.joueurs || []).map(function (j) { return { id: j.id, pseudo: j.pseudo,
        avatar: j.avatar, role: j.role, pret: j.pret, connexion: j.connexion, moi: j.moi }; }) };
  }

  /* Étape 5b salon : code géant + WhatsApp (#rejoindre aboutit ici
     via routerSalon) + copie du code (délégation salons.js). */
  function partageSalonHtml(code, nomJeu) {
    var L = global.QIDUEL_LOBBIES;
    if (L && L.boutonsInvitationHtml) return L.boutonsInvitationHtml(code, nomJeu);
    return '<div class="partage-salon"><button class="btn-partage-wa" type="button" data-inviter-salon="' +
      esc(code) + '" data-inviter-jeu="' + esc(nomJeu || 'eMovie') + '">🔗 Inviter</button>' +
      '<button class="btn-copier-code" type="button" data-copier-lien="' + esc(code) +
      '">📋 Copier le lien</button></div>';
  }
  function codeSalonGeantHtml(code, nomJeu) {
    return '<p class="code-salon-libelle">Partage le code</p>' +
      '<p class="code-salon-geant" aria-label="Code du salon ' + esc(code) + '">' +
      esc(code) + '</p>' + partageSalonHtml(code, nomJeu);
  }
  /* Spark en ligne : seulement dans un vrai salon Cloudflare
     (roomId « cf:… »), jamais dans le repli Supabase, et seulement
     côté hôte. Le bot entre comme invité depuis ce téléphone. */
  function superiOnlineHtml(code, roomId, hote) {
    if (!hote || !code || String(roomId || '').indexOf('cf:') !== 0 ||
        !global.EMOVIE_SUPERI_ONLINE) return '';
    return global.EMOVIE_SUPERI_ONLINE.boutonHtml(code);
  }
  function joueursOnlineHtml(joueurs, avecRepondu) {
    /* Une seule couronne : si le serveur renvoie deux rôles hôte
       (transfert en cours), seul le premier connecté la garde. */
    var couronne = null;
    joueurs.forEach(function (j) {
      if (couronne === null && j.role === 'hote' && j.connexion === 'connecte') couronne = j.pseudo;
    });
    if (couronne === null) joueurs.forEach(function (j) {
      if (couronne === null && j.role === 'hote') couronne = j.pseudo;
    });
    return '<ul class="liste-joueurs">' + joueurs.map(function (j) {
      var deconnecte = j.connexion && j.connexion !== 'connecte';
      return '<li>' + (window.EMOVIE_PHOTO ? EMOVIE_PHOTO.pastille(j, j.avatar || (j.pseudo || '?')[0]) : '<span class="pastille-joueur">' + esc(j.avatar || (j.pseudo || '?')[0]) + '</span>') + '<span>' +
        esc(j.pseudo) + (j.role === 'hote' && j.pseudo === couronne ? ' 👑 hôte' : '') + (j.moi ? ' (toi)' : '') +
        (j.pret ? ' · prêt' : '') + (deconnecte ? ' · 📴 déconnecté' : '') +
        (avecRepondu ? (j.a_repondu ? ' · ✅ a répondu' : ' · ⏳ réfléchit') : '') +
        (j.score != null ? ' · <b>' + j.score + ' pts</b>' : '') + '</span></li>';
    }).join('') + '</ul>';
  }
  async function rendreOnline(silencieux) {
    if (!online.roomId) return;
    if (online.pollEnCours) { // anti-chevauchement : demande mémorisée
      if (!silencieux) online.rendreDemande = true;
      return;
    }
    online.pollEnCours = true;
    var room = online.roomId;
    var snap, etat;
    try {
      snap = normaliserSnapshot(await rpcOnline('qiduel_room_snapshot', { p_room: room }));
      etat = await rpcOnline('emovie_moteur_etat', { p_room: room });
      if (online.roomId !== room) return; // quitté / fermé entre-temps
      /* Heartbeat du poll espacé : le gardien de présence (salons.js)
         bat déjà toutes les 15 s, feuille ouverte ou non. */
      if (Date.now() - online.dernierBattement > 14000) {
        online.dernierBattement = Date.now();
        rpcOnline('qiduel_heartbeat', { p_room: room }).catch(function () {});
      }
      online.pollEchecs = 0; online.pollProchain = 0; online.pollErreur = '';
    } catch (e) {
      online.pollEchecs++;
      online.pollProchain = Date.now() +
        Math.min(15000, 1500 * 2 ** online.pollEchecs);
      online.pollErreur = '⚠️ ' + erreurJoueur(e) +
        ' Nouvelle tentative automatique…';
      if (silencieux) {
        var zPoll = document.querySelector('#c300-on-poll-erreur');
        if (zPoll) zPoll.textContent = online.pollErreur;
        return;
      }
      arreterOnline();
      var manquant = /bientôt/.test(erreurJoueur(e));
      var fErr = montrer('<h2>🌐 Salon ' + esc(online.codeSalon || '') + '</h2>' +
        '<p role="alert">⚠️ ' + esc(erreurJoueur(e)) + '</p>' +
        (manquant ? '<p class="salon-alerte">En ligne bientôt pour ce jeu. Réessaie plus tard ou joue en local.</p>' : '') +
        '<button class="btn btn-local" type="button" id="c300-on-reessayer">Réessayer</button> ' +
        '<button class="suggestion" type="button" id="c300-on-quitter-err">Quitter le salon</button> ' +
        '<button class="fermer" type="button" id="c300-on-fermer-err">Fermer (reprendre plus tard)</button>');
      fErr.querySelector('#c300-on-reessayer').onclick = function () {
        online.signature = null; rendreOnline(false); demarrerPollOnline(); };
      fErr.querySelector('#c300-on-quitter-err').onclick = quitterOnline;
      fErr.querySelector('#c300-on-fermer-err').onclick = fermer;
      return;
    } finally {
      online.pollEnCours = false;
      if (online.rendreDemande && online.roomId === room &&
          ui.feuille && ui.feuille.classList.contains('ouvert')) {
        online.rendreDemande = false;
        online.pollProchain = 0;
        rendreOnline(false);
      }
    }
    online.cache = { snap: snap, etat: etat };
    rendreEtatOnline(snap, etat, silencieux);
  }
  /* Rendu depuis l'état serveur (fetch ou cache local pour les touches
     génériques ordre/liste/paires/draft, sans refetch à chaque toucher ;
     le brouillon survit aux polls tant que la manche ne change pas). */
  function rendreEtatOnline(snap, etat, silencieux) {
    if (['ferme', 'fermé', 'expire', 'expiré', 'closed', 'expired']
        .indexOf(String(snap.statut || '').toLowerCase()) >= 0) {
      arreterOnline(); online.signature = null;
      online.roomId = online.codeSalon = null; sauverSalonOnline();
      if (global.EMOVIE_ERREURS) global.EMOVIE_ERREURS.majBanniereReprise();
      var fSortie = montrer('<h2>🌐 Salon ' + esc(snap.code || online.codeSalon || '') + '</h2>' +
        '<p class="salon-alerte">' +
        (String(snap.statut).toLowerCase().indexOf('exp') === 0
          ? 'Ce salon a expiré. Demande un nouveau code à ton ami ou crée un salon.'
          : 'Ce salon est fermé. Crée un nouveau salon ou rejoins-en un autre.') +
        '</p><button class="btn btn-local" type="button" id="c300-on-sortir">Sortir du salon</button>' +
        '<button class="fermer" type="button" id="c300-on-fermer-sortie">Fermer</button>');
      fSortie.querySelector('#c300-on-fermer-sortie').onclick = fermer;
      fSortie.querySelector('#c300-on-sortir').onclick = quitterOnline;
      return;
    }
    /* Préserver réglages hôte + saisie/focus au rerender (poll). */
    var champAvant = document.querySelector('#c300-on-reponse');
    if (champAvant) {
      if (etat.type_reponse === 'liste') online.brouillon.listeSaisie = champAvant.value;
      else if (online.brouillon.cle) online.brouillon.saisie = champAvant.value;
    }
    var reponseFocus = champAvant && document.activeElement === champAvant;
    var reglagesFocus = null;
    ['c300-on-manches', 'c300-on-chrono', 'c300-on-niveau'].forEach(function (id) {
      var el = document.getElementById(id);
      if (el) { online.reglagesBrouillon = online.reglagesBrouillon || {};
        online.reglagesBrouillon[id] = el.value;
        if (document.activeElement === el) reglagesFocus = id; }
    });
    online.codeSalon = snap.code;
    if (snap.variante && PAR_CODE[snap.variante]) online.fiche = snap.variante;
    else if (etat.code && PAR_CODE[etat.code]) online.fiche = etat.code;
    sauverSalonOnline();
    var fiche = PAR_CODE[online.fiche] || { code: online.fiche, nom: online.fiche, moteur: etat.moteur };
    online.offsetMs = (etat.serveur_ms || Date.now()) - Date.now();
    online.deadlineMs = etat.deadline_ms || null;
    online.chronoSec = etat.chrono_sec || 0;
    var moiSnap = snap.joueurs.filter(function (j) { return j.moi; })[0];
    var hote = moiSnap && moiSnap.role === 'hote';
    var secours = etat.moi && etat.moi.hote_ou_secours;
    var donneesOn = etat.donnees_publiques || {};
    var signature = JSON.stringify([snap.statut, snap.joueurs.map(function (j) {
        return [j.pseudo, j.pret, j.connexion, j.role, j.avatar, j.equipe]; }),
      etat.phase, etat.partie_no, etat.manche, etat.indices_reveles,
      etat.type_reponse, !!(donneesOn.a_memoriser && donneesOn.a_memoriser.length),
      !!donneesOn.masque, !!(etat.moi && etat.moi.a_repondu),
      (etat.joueurs || []).map(function (j) { return [j.pseudo, j.a_repondu, j.score, j.connexion]; }),
      etat.revelation && etat.revelation.reponse]);
    if (silencieux && signature === online.signature) return;
    online.signature = signature;
    var cleManche = [online.roomId, etat.partie_no, etat.manche, fiche.code].join('|');
    if (etat.phase === 'question' && online.brouillon.cle !== cleManche) {
      online.brouillon = brouillonVide(cleManche);
      online.envoiCle = null;
    }
    if (etat.phase !== 'question') online.envoiCle = null;

    var corps = '<p class="c300-meta">' + badgeOnline(fiche) + '</p>' +
      '<h2>🌐 ' + esc(fiche.nom) + '</h2>' +
      (etat.phase === 'attente'
        ? codeSalonGeantHtml(snap.code, fiche.nom) +
          '<p class="partie-note">' + snap.joueurs.length +
          '/12 joueurs · chacun son téléphone.</p>'
        : '<p class="partie-note">Salon <b class="c300-code-salon">' + esc(snap.code) +
          '</b> · ' + snap.joueurs.length + '/12 joueurs.</p>');
    if (etat.phase === 'attente') {
      var reg = online.reglages || reglagesDefaut(fiche);
      if (online.reglagesBrouillon) reg = {
        manches: online.reglagesBrouillon['c300-on-manches'] != null &&
            online.reglagesBrouillon['c300-on-manches'] !== ''
          ? online.reglagesBrouillon['c300-on-manches'] : reg.manches,
        chronoSec: online.reglagesBrouillon['c300-on-chrono'] != null &&
            online.reglagesBrouillon['c300-on-chrono'] !== ''
          ? online.reglagesBrouillon['c300-on-chrono'] : reg.chronoSec,
        niveau: online.reglagesBrouillon['c300-on-niveau'] || reg.niveau };
      corps += joueursOnlineHtml(snap.joueurs, false) +
        '<button class="btn btn-local btn-pret-geant" type="button" id="c300-on-pret" aria-pressed="' +
        (moiSnap && moiSnap.pret ? 'true' : 'false') + '">' +
        (moiSnap && moiSnap.pret ? '✅ Prêt' : 'Je suis prêt') + '</button>' +
        superiOnlineHtml(snap.code, online.roomId, hote || secours);
      if (hote || secours) {
        corps += '<div class="filtres c300-filtres-compact">' +
          '<label>Manches<input id="c300-on-manches" type="number" inputmode="numeric" ' +
          'min="1" max="20" step="1" value="' + esc(reg.manches) + '" ' +
          'aria-label="Manches, de 1 à 20"></label>' +
          '<label>Chrono par réponse (s)<input id="c300-on-chrono" type="number" inputmode="numeric" ' +
          'min="0" max="120" step="1" value="' + esc(reg.chronoSec) + '" ' +
          'aria-label="Chrono par réponse en secondes, 0 pour sans chrono, sinon de 5 à 120"></label>' +
          (fiche.moteur === 'M01'
            ? '<label>Indices max<select id="c300-on-niveau">' +
              [['facile', 'Facile (5 indices)'], ['normal', 'Normal (4 indices)'], ['expert', 'Expert (3 indices)']]
                .map(function (o) { return '<option value="' + o[0] + '"' +
                  (reg.niveau === o[0] ? ' selected' : '') + '>' + o[1] + '</option>'; }).join('') +
              '</select></label>' : '') + '</div>' +
          '<button class="btn btn-creer btn-pret-geant" type="button" id="c300-on-lancer">▶ Lancer la partie (2 joueurs minimum, tous prêts)</button>';
      } else {
        var chronoSalon = snap.parametres && snap.parametres.dureeMancheSec;
        corps += '<p class="c300-meta">⚙️ Réglages de l’hôte : ' + esc(reg.manches) +
          ' manches par défaut · chrono ' +
          (chronoSalon ? esc(chronoSalon) + ' s par réponse' : 'choisi par l’hôte') +
          '.</p>' +
          (moiSnap && moiSnap.pret
            ? '<p>✅ Tu es prêt. En attente du lancement par l’hôte…</p>'
            : '<p>En attente de l’hôte… Mets-toi prêt.</p>');
      }
    } else if (etat.phase === 'question') {
      var reponduNb = (etat.joueurs || []).filter(function (j) { return j.a_repondu; }).length;
      corps += '<p class="partie-etape">Manche ' + etat.manche + '/' + etat.manches +
        ' · ' + reponduNb + '/' + (etat.joueurs || []).length + ' réponses envoyées</p>' +
        (etat.chrono_sec ? '<div class="chrono"><div class="chrono-barre" id="c300-on-chrono-barre"></div></div>' +
          '<p class="partie-note" id="c300-on-chrono-texte"></p>' : '<p class="partie-note">Sans chrono : la révélation arrive quand tout le monde a répondu.</p>');
      if (etat.moi && !etat.moi.participant) {
        corps += '<p class="salon-alerte">Partie déjà commencée sans toi : tu pourras jouer à la revanche.</p>' +
          '<h2>' + esc(texteJoueur(etat.question)) + '</h2>';
      } else if (etat.moi && etat.moi.a_repondu) {
        corps += '<h2>' + esc(texteJoueur(etat.question)) + '</h2>' +
          '<p>✅ Réponse envoyée. Le verdict arrive quand tout le monde a répondu' +
          (etat.chrono_sec ? ' ou à la fin du chrono' : '') + ' — personne ne voit la réponse avant.</p>';
      } else {
        corps += htmlQuestionOnline(etat, fiche, online.brouillon);
      }
      corps += joueursOnlineHtml(etat.joueurs || [], true);
      if (hote || secours)
        corps += '<button class="suggestion" type="button" id="c300-on-forcer">Un téléphone a disparu : révéler maintenant</button>';
    } else if (etat.phase === 'revelation' || etat.phase === 'fini') {
      var rev = etat.revelation || {};
      corps += '<p class="partie-etape">' + (etat.phase === 'fini' ? 'Partie terminée' :
        'Révélation · manche ' + etat.manche + '/' + etat.manches) + '</p>' +
        '<h2>' + esc(texteJoueur(etat.question)) + '</h2>' +
        '<p>✅ <b>' + esc(rev.reponse) + '</b></p><p>' + esc(texteJoueur(rev.explication)) + '</p>' +
        (rev.source ? '<details class="c300-credits"><summary>Crédits</summary><p>' + esc(rev.source.nom || '') + '</p></details>' : '') +
        '<ol class="classement-partie">' + (rev.resultats || []).map(function (x) {
          return '<li><span>' + (x.correct ? '✅' : '❌') + ' ' + esc(x.pseudo) + (x.moi ? ' (toi)' : '') +
            '</span><b>+' + x.points + ' pts</b><small>' +
            (x.valeur ? '« ' + esc(x.valeur) + ' » · ' : 'pas de réponse · ') + esc(x.detail || '') +
            ' · total ' + x.score + '</small></li>'; }).join('') + '</ol>';
      if (etat.phase === 'fini') {
        var cl = etat.classement || [];
        var egalite = cl.length > 1 && cl[0].score === cl[1].score;
        corps += '<h2>' + (egalite ? 'Égalité parfaite !' :
          '🏆 ' + esc(cl[0] ? cl[0].pseudo : '') + ' gagne !') + '</h2>' +
          '<ol class="classement-partie">' + cl.map(function (c, i) {
            return '<li><span>' + (i + 1) + '. ' + esc(c.pseudo) + (c.moi ? ' (toi)' : '') +
              '</span><b>' + c.score + ' pts</b><small>' + c.bonnes + ' ✓ · ' + c.mauvaises + ' ✗' +
              (fiche.moteur === 'M03' ? ' · meilleure série ' + c.meilleure_serie : '') + '</small></li>';
          }).join('') + '</ol>' +
          ((hote || secours)
            ? '<button class="btn btn-creer" type="button" id="c300-on-revanche">Revanche (même jeu, nouveau tirage)</button>'
            : '<p>L’hôte peut lancer la revanche.</p>');
      } else if (hote || secours) {
        corps += '<button class="btn btn-creer" type="button" id="c300-on-suivante">' +
          (etat.manche >= etat.manches ? 'Voir le classement final' : 'Manche suivante') + '</button>' +
          '<p class="c300-meta" id="c300-on-auto">La suite arrive automatiquement dans <b>6 s</b>…</p>';
      } else {
        corps += '<p class="c300-meta" id="c300-on-auto">⏳ La suite arrive automatiquement dans <b>6 s</b>…</p>';
      }
    }
    corps += '<p class="c300-erreur" id="c300-on-erreur" role="alert"></p>' +
      '<p class="c300-meta" id="c300-on-poll-erreur" role="status">' +
      esc(online.pollErreur || '') + '</p>' +
      '<button class="btn btn-local" type="button" id="c300-on-quitter">Quitter le salon</button> ' +
      '<button class="fermer" type="button" id="c300-on-fermer">Fermer (reprendre plus tard)</button>';
    var cleRendu = [cleManche, etat.phase].join('|');
    var f = montrer(corps, online.dernierCleRendu === cleRendu);
    online.dernierCleRendu = cleRendu;
    if (reponseFocus) { var champApres = f.querySelector('#c300-on-reponse');
      if (champApres) { champApres.focus({ preventScroll: true });
        try { champApres.setSelectionRange(champApres.value.length, champApres.value.length); } catch (e) {} } }
    if (reglagesFocus) { var champReg = f.querySelector('#' + reglagesFocus);
      if (champReg) { champReg.focus({ preventScroll: true });
        try { champReg.setSelectionRange(champReg.value.length, champReg.value.length); } catch (e) {} } }
    ['c300-on-manches', 'c300-on-chrono', 'c300-on-niveau'].forEach(function (id) {
      var el = f.querySelector('#' + id);
      if (el) el.addEventListener('change', function () {
        /* Saisie libre bornée dès la sortie du champ, comme en local :
           la valeur affichée est toujours celle envoyée au serveur. */
        if (id === 'c300-on-manches')
          el.value = bornerManches(el.value, reglagesDefaut(fiche).manches);
        if (id === 'c300-on-chrono')
          el.value = bornerChrono(el.value, reglagesDefaut(fiche).chronoSec);
        online.reglagesBrouillon = online.reglagesBrouillon || {};
        online.reglagesBrouillon[id] = el.value; });
    });
    function erreur(e) { var z = f.querySelector('#c300-on-erreur'); if (z) z.textContent = '⚠️ ' + erreurJoueur(e); }
    async function agir(action) {
      if (online.envoiEnCours) { online.envoiCle = null; return; }
      online.envoiEnCours = true;
      try { await verrouiller(f, typeof action === 'function' ? action() : action);
        online.signature = null; rendreOnline(false); }
      catch (e) { online.envoiCle = null; erreur(e); }
      finally { online.envoiEnCours = false; }
    }
    f.querySelector('#c300-on-fermer').onclick = fermer;
    f.querySelector('#c300-on-quitter').onclick = quitterOnline;
    var b;
    if ((b = f.querySelector('#c300-on-pret'))) b.onclick = function () {
      agir(function () { return rpcOnline('qiduel_set_ready', { p_room: online.roomId, p_ready: !(moiSnap && moiSnap.pret) }); }); };
    if ((b = f.querySelector('#c300-on-lancer'))) b.onclick = async function () {
      if (online.envoiEnCours) return; online.envoiEnCours = true;
      try {
        if (snap.joueurs.length < 2) throw new Error('Il faut au moins 2 joueurs présents, chacun son téléphone.');
        if (!snap.joueurs.every(function (j) { return j.pret || j.role === 'hote'; }))
          throw new Error('Tous les joueurs doivent être prêts avant de lancer.');
        var reg2 = { manches: bornerManches(f.querySelector('#c300-on-manches').value,
            reglagesDefaut(fiche).manches),
          chronoSec: bornerChrono(f.querySelector('#c300-on-chrono').value,
            reglagesDefaut(fiche).chronoSec),
          niveau: f.querySelector('#c300-on-niveau') ? f.querySelector('#c300-on-niveau').value : 'normal' };
        online.reglages = reg2; online.reglagesBrouillon = null; sauverSalonOnline();
        await verrouiller(f, (async function () {
          if (snap.statut === 'lobby') await rpcOnline('qiduel_start_game', { p_room: online.roomId });
          await rpcOnline('emovie_moteur_demarrer', { p_room: online.roomId, p_code: online.fiche || fiche.code,
            p_manches: reg2.manches, p_niveau: reg2.niveau, p_chrono_sec: reg2.chronoSec });
        })());
        online.signature = null; rendreOnline(false);
      } catch (e) {
        erreur(e);
      } finally { online.envoiEnCours = false; }
    };
    if ((b = f.querySelector('#c300-on-revanche'))) b.onclick = function () {
      var reg3 = online.reglages || reglagesDefaut(fiche);
      reg3 = { manches: bornerManches(reg3.manches, reglagesDefaut(fiche).manches),
        chronoSec: bornerChrono(reg3.chronoSec, reglagesDefaut(fiche).chronoSec),
        niveau: reg3.niveau || 'normal' };
      agir(function () { return rpcOnline('emovie_moteur_demarrer', { p_room: online.roomId, p_code: online.fiche || fiche.code,
        p_manches: reg3.manches, p_niveau: reg3.niveau, p_chrono_sec: reg3.chronoSec }); }); };
    if ((b = f.querySelector('#c300-on-suivante'))) b.onclick = function () {
      avancerManche(cleManche); };
    programmerAutoAvance(snap, etat, cleManche, hote || secours);
    if ((b = f.querySelector('#c300-on-forcer'))) b.onclick = function () {
      agir(function () { return rpcOnline('emovie_moteur_forcer', { p_room: online.roomId }); }); };
    if ((b = f.querySelector('#c300-on-indice'))) b.onclick = function () {
      agir(function () { return rpcOnline('emovie_moteur_indice', { p_room: online.roomId }); }); };
    /* Réponse générique : un seul envoi par manche, payload selon
       type_reponse (p_valeur texte ou p_reponse jsonb). */
    function envoyerReponseOnline(payload) {
      if (!payload || online.envoiCle === cleManche) return;
      online.envoiCle = cleManche;
      /* p_reponse seulement si structuré : l'ancien serveur M01–M03 prouvé
         n'a que la RPC à 2 arguments tant que le SQL générique n'est pas
         appliqué, il ne faut pas casser F001–F015. */
      var argsReponse = { p_room: online.roomId, p_valeur: payload.p_valeur };
      if (payload.p_reponse != null) argsReponse.p_reponse = payload.p_reponse;
      agir(function () { return rpcOnline('emovie_moteur_repondre', argsReponse); });
    }
    function repondreOnline(valeur) {
      envoyerReponseOnline({ p_valeur: valeur, p_reponse: null });
    }
    function rerendreLocal(focusReponse) {
      if (online.cache) rendreEtatOnline(online.cache.snap, online.cache.etat, false);
      if (focusReponse) {
        var champFocus = document.querySelector('#c300-on-reponse');
        if (champFocus) champFocus.focus({ preventScroll: true });
      }
    }
    if ((b = f.querySelector('#c300-on-passer'))) b.onclick = function () { repondreOnline(null); };
    var champ = f.querySelector('#c300-on-reponse');
    if (champ) {
      var zoneSug = f.querySelector('#c300-on-suggestions'), timerSug = null;
      var majSaisie = function () {
        if (etat.type_reponse === 'liste') online.brouillon.listeSaisie = champ.value;
        else online.brouillon.saisie = champ.value;
      };
      champ.addEventListener('input', function () {
        majSaisie();
        if (!zoneSug) return;
        clearTimeout(timerSug);
        timerSug = setTimeout(function () {
          zoneSug.innerHTML = suggererNoms(fiche.code, champ.value, 8).map(function (n) {
            return '<button class="suggestion" type="button" data-c300-on-sug="' + esc(n) + '">' + esc(n) + '</button>';
          }).join('');
          zoneSug.querySelectorAll('[data-c300-on-sug]').forEach(function (sb) {
            sb.onclick = function () {
              champ.value = sb.dataset.c300OnSug; majSaisie();
              zoneSug.innerHTML = ''; champ.focus();
            };
          });
        }, 90);
      });
      champ.addEventListener('keydown', function (e) {
        if (e.key !== 'Enter') return;
        majSaisie();
        if (etat.type_reponse === 'liste') ajouterListeOnline();
        else validerGeneriqueOnline();
      });
    }
    function ajouterListeOnline() {
      var v = String(online.brouillon.listeSaisie || '').trim();
      if (!v) return;
      if (!online.brouillon.liste.some(function (x) { return norm(x) === norm(v); }) &&
          online.brouillon.liste.length < 12)
        online.brouillon.liste.push(v);
      online.brouillon.listeSaisie = '';
      rerendreLocal(true);
    }
    function validerGeneriqueOnline() {
      var payload = construireReponseOnline(etat, online.brouillon);
      if (!payload) {
        erreur(new Error(etat.type_reponse === 'nombre'
          ? 'Donne un nombre avant de valider (ou passe).'
          : etat.type_reponse === 'ordre'
            ? 'Complète l’ordre avant de valider (ou passe).'
            : etat.type_reponse === 'draft'
              ? 'Draft incomplet ou budget dépassé : ajuste tes choix (ou passe).'
              : 'Réponse incomplète : complète avant de valider (ou passe).'));
        return;
      }
      envoyerReponseOnline(payload);
    }
    if ((b = f.querySelector('#c300-on-valider'))) b.onclick = validerGeneriqueOnline;
    if ((b = f.querySelector('#c300-on-ajouter'))) b.onclick = ajouterListeOnline;
    if ((b = f.querySelector('#c300-on-annuler'))) b.onclick = function () {
      online.brouillon.ordre.pop(); rerendreLocal(false); };
    f.querySelectorAll('[data-c300-on-liste-retirer]').forEach(function (rb) {
      rb.onclick = function () {
        online.brouillon.liste.splice(Number(rb.dataset.c300OnListeRetirer), 1);
        rerendreLocal(true);
      };
    });
    f.querySelectorAll('[data-c300-on-element]').forEach(function (eb) {
      eb.onclick = function () {
        if (online.brouillon.ordre.indexOf(eb.dataset.c300OnElement) < 0)
          online.brouillon.ordre.push(eb.dataset.c300OnElement);
        rerendreLocal(false);
      };
    });
    f.querySelectorAll('[data-c300-on-gauche]').forEach(function (gb) {
      gb.onclick = function () {
        online.brouillon.paireGauche =
          online.brouillon.paireGauche === gb.dataset.c300OnGauche
            ? null : gb.dataset.c300OnGauche;
        rerendreLocal(false);
      };
    });
    f.querySelectorAll('[data-c300-on-droite]').forEach(function (db) {
      db.onclick = function () {
        var gaucheId = online.brouillon.paireGauche;
        if (!gaucheId) {
          erreur(new Error('Touche d’abord un nom à gauche, puis sa paire à droite.'));
          return;
        }
        Object.keys(online.brouillon.paires).forEach(function (k) {
          if (k !== gaucheId && online.brouillon.paires[k] === db.dataset.c300OnDroite)
            delete online.brouillon.paires[k];
        });
        online.brouillon.paires[gaucheId] = db.dataset.c300OnDroite;
        online.brouillon.paireGauche = null;
        rerendreLocal(false);
      };
    });
    f.querySelectorAll('[data-c300-on-draft]').forEach(function (db) {
      db.onclick = function () {
        var id = db.dataset.c300OnDraft;
        var idx = online.brouillon.draft.indexOf(id);
        if (idx >= 0) online.brouillon.draft.splice(idx, 1);
        else online.brouillon.draft.push(id);
        rerendreLocal(false);
      };
    });
    f.querySelectorAll('[data-c300-on-choix]').forEach(function (cb) {
      cb.onclick = function () {
        online.brouillon.choix = cb.dataset.c300OnChoix;
        envoyerReponseOnline(construireReponseOnline(etat, online.brouillon));
      };
    });
    if ((b = f.querySelector('#c300-on-vrai'))) b.onclick = function () { repondreOnline('vrai'); };
    if ((b = f.querySelector('#c300-on-faux'))) b.onclick = function () { repondreOnline('faux'); };
    var carte = f.querySelector('#c300-on-carte');
    if (carte) {
      var x0 = null;
      carte.addEventListener('pointerdown', function (e) { x0 = e.clientX; });
      carte.addEventListener('pointermove', function (e) {
        if (x0 != null) carte.style.transform = 'translateX(' + Math.max(-90, Math.min(90, e.clientX - x0)) + 'px)';
      });
      carte.addEventListener('pointerup', function (e) {
        if (x0 == null) return;
        var dx = e.clientX - x0; x0 = null; carte.style.transform = '';
        if (dx > 60) repondreOnline('vrai'); else if (dx < -60) repondreOnline('faux');
      });
      carte.addEventListener('pointercancel', function () { x0 = null; carte.style.transform = ''; });
    }
    /* Chrono d'affichage calé sur l'horloge serveur ; l'autorité reste le serveur. */
    if (online.chronoTimer) clearInterval(online.chronoTimer);
    if (etat.phase === 'question' && online.deadlineMs && online.chronoSec) {
      var majChrono = function () {
        var restant = Math.max(0, online.deadlineMs - (Date.now() + online.offsetMs));
        var barre = document.querySelector('#c300-on-chrono-barre');
        var texte = document.querySelector('#c300-on-chrono-texte');
        if (barre) { barre.style.transform =
          'scaleX(' + Math.max(0, Math.min(1, restant / (online.chronoSec * 1000))) + ')';
          barre.classList.toggle('urgent', restant <= 10000); }
        if (texte) texte.textContent = '⏱ ' + Math.ceil(restant / 1000) + ' s (chrono serveur)';
        if (restant <= 0) { clearInterval(online.chronoTimer); online.chronoTimer = null;
          online.signature = null; rendreOnline(false); }
      };
      majChrono();
      online.chronoTimer = setInterval(majChrono, 200);
    }
  }
  /* Auto-avance révélation (v1.0.13) : l'hôte (ou le secours promu quand
     l'hôte a disparu) enchaîne après 6 s lisibles, une seule fois par
     manche (clé room|partie|manche) : double clic, reload et poll ne
     peuvent pas avancer deux fois — le serveur refuse de toute façon
     hors phase révélation. L'invité ne voit aucun bouton, juste le
     compte à rebours ; si l'hôte disparaît, secours devient vrai au
     poll suivant et son client prend le relais (jamais d'attente
     infinie : après 30 s le serveur laisse tout présent avancer). */
  var AUTO_AVANCE_MS = 6000;
  function avancerManche(cle) {
    if (!online.roomId || online.autoFaite === cle || online.envoiEnCours) return;
    online.autoFaite = cle;
    if (online.autoTimer) { clearInterval(online.autoTimer); online.autoTimer = null; }
    online.autoCle = null;
    online.envoiEnCours = true;
    rpcOnline('emovie_moteur_suivante', { p_room: online.roomId })
      .then(function () { online.signature = null; rendreOnline(false); })
      .catch(function (e) {
        /* Phase déjà avancée par un autre : pas une erreur joueur. */
        if (/avancé entre-temps|réservée|enchaîne/.test(erreurJoueur(e))) {
          online.signature = null; rendreOnline(false); return;
        }
        online.autoFaite = null;
        var z = document.querySelector('#c300-on-erreur');
        if (z) z.textContent = '⚠️ ' + erreurJoueur(e);
      })
      .finally(function () { online.envoiEnCours = false; });
  }
  function programmerAutoAvance(snap, etat, cle, jePeuxAvancer) {
    if (etat.phase !== 'revelation') {
      if (online.autoTimer) { clearInterval(online.autoTimer); online.autoTimer = null; }
      online.autoCle = null;
      return;
    }
    if (online.autoCle !== cle) {
      online.autoCle = cle;
      online.autoDebut = Date.now();
      if (online.autoTimer) clearInterval(online.autoTimer);
      online.autoTimer = setInterval(function () {
        var restant = Math.max(0, AUTO_AVANCE_MS - (Date.now() - online.autoDebut));
        var zone = document.querySelector('#c300-on-auto');
        if (zone) zone.innerHTML = '⏳ La suite arrive automatiquement dans <b>' +
          Math.ceil(restant / 1000) + ' s</b>…';
        if (restant <= 0) {
          var cache = online.cache;
          var secoursMaintenant = cache && cache.etat && cache.etat.moi &&
            cache.etat.moi.hote_ou_secours;
          var moiCache = cache && cache.snap && cache.snap.joueurs.filter(
            function (j) { return j.moi; })[0];
          if (secoursMaintenant || (moiCache && moiCache.role === 'hote')) {
            clearInterval(online.autoTimer); online.autoTimer = null;
            avancerManche(cle);
          } else if (Date.now() - online.autoDebut >= 32000) {
            /* Filet anti-blocage : après 30 s de révélation le serveur
               laisse n'importe quel présent enchaîner. */
            clearInterval(online.autoTimer); online.autoTimer = null;
            avancerManche(cle);
          } else if (zone) {
            zone.textContent = '⏳ L’hôte enchaîne la suite…';
          }
        }
      }, 250);
    }
    /* Secours promu en cours de révélation (hôte parti) : si le délai
       est déjà écoulé, enchaîner sans attendre un nouveau cycle. */
    if (jePeuxAvancer && online.autoFaite !== cle &&
        Date.now() - online.autoDebut >= AUTO_AVANCE_MS)
      avancerManche(cle);
  }
  async function quitterOnline() {
    if (online.envoiEnCours) return;
    online.envoiEnCours = true;
    arreterOnline();
    if (global.EMOVIE_PRESENCE) global.EMOVIE_PRESENCE.arreter(online.roomId);
    var room = online.roomId;
    online.roomId = online.codeSalon = online.fiche = null; online.signature = null;
    online.brouillon = brouillonVide(''); online.cache = null; online.envoiCle = null;
    sauverSalonOnline();
    if (room) { try { await rpcOnline('qiduel_leave_room', { p_room: room }); } catch (e) {} }
    online.envoiEnCours = false; online.reglagesBrouillon = null;
    if (global.EMOVIE_ERREURS) global.EMOVIE_ERREURS.majBanniereReprise();
    fermer(); /* retour à l'accueil, pas dans Pop Culture/catalogue */
    if (global.scrollTo) global.scrollTo({ top: 0 });
  }

  var api = { MOTEURS: MOTEURS, UNIVERS: UNIVERS, SUJETS: SUJETS, FICHES: FICHES, PAR_CODE: PAR_CODE,
    rechercher: rechercher, compteursUnivers: compteursUnivers, validerCatalogue: validerCatalogue, verifierDonnees: verifierDonnees,
    creerPartie: creerPartie, genererManche: genererManche, pointsM01: pointsM01, pointsM02: pointsM02,
    actionSuperI: actionSuperICatalogue,
    pointsM03: pointsM03, pointsChoix: pointsChoix, pointsNombre: pointsNombre,
    pointsImage: pointsImage, multiplicateurSerie: multiplicateurSerie, bonusRapidite: bonusRapidite,
    correspondNom: correspondNom, suggererNoms: suggererNoms, normaliser: norm,
    peutSalonOnline: peutSalonOnline, badgeOnline: badgeOnline,
    FILTRES_DISPO: FILTRES_DISPO, compteursDispo: compteursDispo,
    modesExperience: modesExperience, modePasseFiltre: modePasseFiltre,
    brouillonVide: brouillonVide, construireReponseOnline: construireReponseOnline,
    htmlQuestionOnline: htmlQuestionOnline, reglagesDefaut: reglagesDefaut,
    chronoOptions: chronoOptions, bornerManches: bornerManches, bornerChrono: bornerChrono,
    DATA_AC: DATA_AC, DATA_F_EXTRA: DATA_F_EXTRA, ONLINE_PROUVE: ONLINE_PROUVE, SEUIL_QUESTIONS: SEUIL_QUESTIONS, provenanceAC: provenanceAC,
    packAC: packAC, chargerDataAC: chargerDataAC, universFusion: universFusion,
    scorePopulaire: scorePopulaire, VARIANTES_CULTURE: VARIANTES_CULTURE,
    EXPERIENCES_FOOT: EXPERIENCES_FOOT, EXPERIENCES_POP: EXPERIENCES_POP, EXPERIENCES: EXPERIENCES, ouvrirExperience: ouvrirExperience, ouvrir: ouvrirCatalogue, ouvrirFiche: ouvrirFiche, ouvrirOnline: ouvrirOnline,
    ouvrirSalonOnline: ouvrirSalonOnline, fermer: fermer };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  global.EMOVIE_CATALOGUE300 = api;
})(typeof window !== 'undefined' ? window : globalThis);
