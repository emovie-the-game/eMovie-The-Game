'use strict';
/* eMovie — Spark et Werd, les deux bots potes (v1.0.49).
   Spark (cerveau Claude : croyances stables, regret borné) et
   Werd (cerveau GPT renforcé : softmax sur valeur normalisée,
   solveurs exacts, budget de recherche), 3 niveaux chacun.
   Le moteur de décision est réutilisable par tous les modes. */
(function (global) {
  var NIVEAUX = {
    normal: { id: 'normal', nom: 'Normal', icone: '🟢',
      precision: 0.68, delaiMin: 1100, delaiMax: 2400,
      erreurEstimation: 0.30, agressivite: 0.55,
      desc: 'Il réfléchit, connaît beaucoup de réponses, mais reste battable.' },
    expert: { id: 'expert', nom: 'Expert', icone: '🟠',
      precision: 0.88, delaiMin: 800, delaiMax: 1700,
      erreurEstimation: 0.10, agressivite: 0.85,
      desc: 'Il anticipe, calcule et se trompe rarement.' },
    dieu: { id: 'dieu', nom: 'Dieu', icone: '👑',
      precision: 0.98, delaiMin: 500, delaiMax: 1200,
      erreurEstimation: 0.03, agressivite: 1,
      desc: 'Réflexion quasi parfaite. Bonne chance.' },
  };
  var PHRASES = {
    debut: ['À nous deux. Que le meilleur gagne !',
      'Belle partie à nous !',
      'Je vais réfléchir fort, accroche-toi.'],
    bonne: ['Facile.', 'Je savais.', 'Trop simple pour Spark.',
      'Encore un point pour moi.'],
    mauvaise: ['Impossible… je me suis trompé ?',
      'Bien joué, celle-là m’a échappé.', 'Erreur de calcul. Ça arrive.'],
    joueurBonne: ['Bien vu !', 'Tu es fort, je reconnais.',
      'OK, tu marques. Pour l’instant.'],
    joueurMauvaise: ['Raté !', 'Ce n’était pas ça…', 'Je prends l’avantage.'],
    victoire: ['Quel duel ! Revanche ?',
      'Spark gagne cette fois. Revanche ?'],
    defaite: ['Tu m’as battu ! Respect.',
      'Incroyable. Tu mérites ta victoire.'],
    egalite: ['Égalité. On départage ?'],
    hesite: ['Hmm… pas si simple.', 'Deux options… intéressant.',
      'Attends, je calcule.'],
  };
  var PHRASES_WERD = {
    debut: ['Je t’observe. À toi de jouer.',
      'Calme. Le plan est prêt.',
      'Belle partie. Je calcule déjà.'],
    bonne: ['Prévu.', 'Le plan fonctionne.', 'Noté. Suivant.',
      'Je l’avais vu venir.'],
    mauvaise: ['Intéressant. Je corrige.',
      'Mon modèle avait tort. Bien joué.',
      'Je note l’erreur. Elle ne se répétera pas.'],
    joueurBonne: ['Bien joué.', 'Tu lis bien le jeu.',
      'Noté. Tu es dangereux.'],
    joueurMauvaise: ['Je prends note.', 'L’ouverture est là.',
      'Calme… j’en profite.'],
    victoire: ['Partie propre. Revanche ?',
      'Le plan a tenu. Revanche ?'],
    defaite: ['Tu m’as lu. Respect.',
      'Victoire méritée. Je retiens la leçon.'],
    egalite: ['Égalité. On départage calmement ?'],
    hesite: ['Je compare les branches…', 'Deux lignes possibles.',
      'Un instant, je vérifie.'],
  };
  /* Les deux potes : même puissance à niveau égal, cerveaux et
     personnalités différents. */
  var BOTS = {
    spark: { id: 'spark', nom: 'Spark', cerveau: 'claude',
      desc: 'Complice et taquin, il réfléchit vite.' },
    werd: { id: 'werd', nom: 'Werd', cerveau: 'gpt',
      desc: 'Calme et stratège, lunettes cool, il planifie.' },
  };
  var botActif = 'spark';
  function botDepuisNom(nom) {
    return /^werd(\s|\d|$)/i.test(String(nom || '').trim())
      ? 'werd' : 'spark';
  }
  function avecBot(botOuNom, fn) {
    var avant = botActif;
    botActif = BOTS[botOuNom] ? botOuNom : botDepuisNom(botOuNom);
    try { return fn(); } finally { botActif = avant; }
  }
  function nomLibre(base, pris) {
    var nom = base, k = 2;
    while (pris.indexOf(nom) >= 0) { nom = base + ' ' + k; k++; }
    return nom;
  }
  function hasard(rng) { return (rng || Math.random)(); }
  function phrase(cle, rng, botId) {
    var table = (botId || botActif) === 'werd' ? PHRASES_WERD : PHRASES;
    var l = table[cle] || PHRASES[cle] || [''];
    return l[Math.floor(hasard(rng) * l.length)];
  }
  function niveau(id) { return NIVEAUX[id] || NIVEAUX.normal; }

  /* ---------- CERVEAU de Spark (v1.0.49) ----------
     Fusion des versions Claude (noyau testé, croyances stables,
     erreurs bornées) et GPT (solveurs exacts ciblés, budget de
     recherche, validation des actions légales).
     Règle d'or : seul croire()/estimation() reçoivent la vérité
     (la « connaissance » de Spark, tirée une fois par partie et
     par item). Tout le reste ne voit que des croyances et la vue
     publique du joueur bot. Jamais les secrets des autres. */
  var CERVEAU = (function () {
    var PROFILS = {
      normal: { sur: 0.50, hesite: 0.22, pHesite: 0.50, pSur: 0.995,
        exact: 0.18, sigAnnee: 6, sigPetit: 0.20, sigGrand: 0.28,
        temp: 0.18, gravite: 1.0, lecture: 30, base: 900, sigT: 0.30,
        plancher: 1800, oubli: 0.08, empan: 5, budgetMs: 4,
        maxNoeuds: 60, profondeur: 1, adaptation: 0 },
      expert: { sur: 0.78, hesite: 0.14, pHesite: 0.62, pSur: 0.995,
        exact: 0.45, sigAnnee: 2.5, sigPetit: 0.08, sigGrand: 0.13,
        temp: 0.06, gravite: 0.5, lecture: 24, base: 700, sigT: 0.25,
        plancher: 1400, oubli: 0.02, empan: 8, budgetMs: 15,
        maxNoeuds: 400, profondeur: 3, adaptation: 0.5 },
      dieu: { sur: 0.95, hesite: 0.04, pHesite: 0.75, pSur: 0.997,
        exact: 0.75, sigAnnee: 1, sigPetit: 0.03, sigGrand: 0.05,
        temp: 0.015, gravite: 0.12, lecture: 18, base: 550, sigT: 0.20,
        plancher: 1100, oubli: 0, empan: 64, budgetMs: 50,
        maxNoeuds: 4000, profondeur: 5, adaptation: 1 },
    };
    /* Werd (logique GPT, renforcée pour égaler Spark) :
       températures softmax GPT 0,22/0,08/0,015 sur valeur
       normalisée, lecture plus calme, estimation un peu plus
       dispersée mais plus souvent exacte, recherche plus profonde. */
    var PROFILS_WERD = {
      normal: { sur: 0.50, hesite: 0.20, pHesite: 0.60, pSur: 0.995,
        exact: 0.20, sigAnnee: 7, sigPetit: 0.22, sigGrand: 0.31,
        temp: 0.22, gravite: 1.0, lecture: 30, base: 930, sigT: 0.24,
        plancher: 1850, oubli: 0.06, empan: 6, budgetMs: 6,
        maxNoeuds: 120, profondeur: 2, adaptation: 0.25 },
      expert: { sur: 0.80, hesite: 0.12, pHesite: 0.60, pSur: 0.995,
        exact: 0.48, sigAnnee: 3, sigPetit: 0.09, sigGrand: 0.15,
        temp: 0.08, gravite: 0.5, lecture: 24, base: 730, sigT: 0.20,
        plancher: 1450, oubli: 0.015, empan: 10, budgetMs: 25,
        maxNoeuds: 800, profondeur: 4, adaptation: 0.75 },
      dieu: { sur: 0.96, hesite: 0.03, pHesite: 0.70, pSur: 0.997,
        exact: 0.78, sigAnnee: 1.2, sigPetit: 0.035, sigGrand: 0.06,
        temp: 0.015, gravite: 0.12, lecture: 18, base: 580, sigT: 0.16,
        plancher: 1150, oubli: 0, empan: 64, budgetMs: 80,
        maxNoeuds: 8000, profondeur: 6, adaptation: 1 },
    };
    function profil(n, botId) {
      var table = (botId || botActif) === 'werd'
        ? PROFILS_WERD : PROFILS;
      return table[n] || table.normal;
    }
    function borne(v, a, b) { return Math.max(a, Math.min(b, v)); }
    function hacher(txt) {
      var h = 2166136261, t = String(txt);
      for (var i = 0; i < t.length; i++) {
        h ^= t.charCodeAt(i); h = Math.imul(h, 16777619);
      }
      h ^= h >>> 16; h = Math.imul(h, 0x85ebca6b);
      h ^= h >>> 13; h = Math.imul(h, 0xc2b2ae35);
      return (h ^ (h >>> 16)) >>> 0;
    }
    function tirage(graine, cle, sel) {
      return hacher(graine + '|' + cle + '|' + sel) / 4294967296;
    }
    function gauss(u1, u2) {
      return Math.sqrt(-2 * Math.log(u1 || 1e-9)) *
        Math.cos(2 * Math.PI * u2);
    }
    /* SAVOIR : croyance fixe pour (partie, item). Même tirage aux
       trois niveaux : ce que Normal sait sûrement, Dieu le sait. */
    function croire(niveauId, q) {
      var p = profil(niveauId), n = q.nbOptions, c = q.indexCorrect;
      var probs = [], i;
      if (n < 2) return { etat: 'sur', probs: [1] };
      var ajust = q.difficulte ? (3 - q.difficulte) * 0.06 : 0;
      var sur = borne(p.sur + ajust + (q.biais || 0), 0.05, 0.97);
      var u = tirage(q.graine + '|' + botActif, q.cle, 'connait');
      for (i = 0; i < n; i++) probs.push(0);
      if (u < sur) {
        for (i = 0; i < n; i++)
          probs[i] = i === c ? p.pSur : (1 - p.pSur) / (n - 1);
        return { etat: 'sur', probs: probs };
      }
      if (u < sur + p.hesite) {
        var autre = Math.floor(tirage(q.graine + '|' + botActif, q.cle, 'piege') * (n - 1));
        if (autre >= c) autre++;
        probs[c] = p.pHesite; probs[autre] = 1 - p.pHesite;
        return { etat: 'hesite', probs: probs };
      }
      for (i = 0; i < n; i++) probs[i] = 1 / n;
      return { etat: 'ignore', probs: probs };
    }
    function repondre(croyance, rng) {
      var r = (rng || Math.random)(), cumul = 0, i;
      for (i = 0; i < croyance.probs.length; i++) {
        cumul += croyance.probs[i];
        if (r < cumul) return { choix: i, confiance: croyance.probs[i] };
      }
      i = croyance.probs.length - 1;
      return { choix: i, confiance: croyance.probs[i] };
    }
    /* Estimation stable par (partie, item), erreur selon la nature
       du nombre : une année ne s'estime pas comme un prix. */
    function estimation(niveauId, q) {
      var p = profil(niveauId), v = q.valeur;
      if (tirage(q.graine + '|' + botActif, q.cle, 'exact') < p.exact) return v;
      var type = q.type || (Number.isInteger(v) && v >= 1850 && v <= 2035
        ? 'annee' : Math.abs(v) <= 30 ? 'petit' : 'grand');
      var z = borne(gauss(tirage(q.graine + '|' + botActif, q.cle, 'g1'),
        tirage(q.graine + '|' + botActif, q.cle, 'g2')), -2.2, 2.2);
      var r = type === 'annee' ? v + z * p.sigAnnee
        : type === 'petit' ? v + z * Math.max(0.6, Math.abs(v) * p.sigPetit)
        : v * Math.exp(z * p.sigGrand);
      r = Number.isInteger(v) ? Math.round(r) : Math.round(r * 10) / 10;
      return v >= 0 ? Math.max(0, r) : r;
    }
    /* Sans Dépasser : viser sous la cible selon l'incertitude,
       oser davantage quand on est mené en fin de partie. */
    function sansDepasser(niveauId, estimationCible, contexte) {
      var p = profil(niveauId);
      var z = niveauId === 'dieu' ? 0.8 : niveauId === 'expert' ? 0.6 : 0.3;
      if (contexte && contexte.mene && contexte.derniereManche) z /= 2;
      return estimationCible * (1 - z * p.sigGrand);
    }
    /* Délai de réflexion affiché : lecture + hésitation, borné. */
    function delaiReflexion(niveauId, o) {
      var p = profil(niveauId), rng = (o && o.rng) || Math.random;
      var car = (o && o.caracteres) || 60;
      var ms = p.base + p.lecture * car;
      if (o && o.etat === 'hesite') ms += 900;
      if (o && o.etat === 'ignore') ms += 1400;
      ms *= Math.exp(gauss(rng(), rng()) * p.sigT);
      var max = (o && o.maxMs) || 12000;
      return Math.round(borne(ms, Math.min(p.plancher, max), max));
    }
    /* Choix d'un coup : softmax sur le regret normalisé, erreurs
       bornées — Dieu ne joue jamais un coup absurde au sens de
       l'évaluation, Normal peut se tromper franchement. */
    function meilleur(niveauId, options, scoreFn, rng) {
      if (!options.length) return null;
      var p = profil(niveauId), alea = rng || Math.random, i;
      var notes = [], max = -Infinity, min = Infinity;
      for (i = 0; i < options.length; i++) {
        var sc = 0;
        try { sc = scoreFn(options[i], i) || 0; } catch (e) { sc = 0; }
        if (!isFinite(sc)) sc = -1e9;
        notes.push(sc);
        if (sc > max) max = sc;
        if (sc < min && sc > -1e8) min = sc;
      }
      /* Étendue robuste (quartile bas) : un coup catastrophique
         isolé ne doit pas écraser l'échelle des regrets. */
      var triees = notes.filter(function (x) { return x > -1e8; })
        .sort(function (a, b) { return a - b; });
      var q1 = triees.length
        ? triees[Math.floor((triees.length - 1) * 0.25)] : max;
      var etendue = max - q1 || max - (min === Infinity ? max : min) || 1;
      var poids = [], total = 0;
      for (i = 0; i < notes.length; i++) {
        var regret = (max - notes[i]) / etendue;
        var w;
        if (botActif === 'werd') {
          /* GPT : Q normalisée dans [0,1], softmax température
             du niveau, regret borné par la même gravité. */
          var qn = etendue ? 1 - Math.min(1, regret) : 1;
          w = regret <= p.gravite ? Math.exp((qn - 1) / p.temp) : 0;
        } else {
          w = regret <= p.gravite ? Math.exp(-regret / p.temp) : 0;
        }
        if (notes[i] <= -1e8) w = 0;
        poids.push(w); total += w;
      }
      if (!total) return options[notes.indexOf(max)];
      var r = alea() * total;
      for (i = 0; i < poids.length; i++) {
        r -= poids[i];
        if (r <= 0 && poids[i]) return options[i];
      }
      return options[notes.indexOf(max)];
    }
    /* Probabilité de gagner la partie selon avance et manches. */
    function phi(x) {
      var t = 1 / (1 + 0.2316419 * Math.abs(x));
      var d = 0.3989423 * Math.exp(-x * x / 2);
      var q = d * t * (0.3193815 + t * (-0.3565638 + t * (1.781478 +
        t * (-1.821256 + t * 1.330274))));
      return x > 0 ? 1 - q : q;
    }
    function pVictoire(avance, restantes, moyenne, ecartType) {
      if (restantes <= 0) return avance > 0 ? 1 : avance < 0 ? 0 : 0.5;
      return phi((avance + restantes * (moyenne || 0)) /
        ((ecartType || 80) * Math.sqrt(restantes)));
    }
    /* Tenter (buzz, risque) ou s'abstenir, en espérance de victoire. */
    function doitTenter(o) {
      var r = o.restantes || 0, sd = o.ecartType || 80;
      var tenter = o.p * pVictoire(o.avance + o.gain, r, 0, sd) +
        (1 - o.p) * pVictoire(o.avance - o.perte, r, 0, sd);
      var pa = o.pAdverse || 0;
      var attendre = pa * pVictoire(o.avance - o.gain, r, 0, sd) +
        (1 - pa) * pVictoire(o.avance, r, 0, sd);
      return tenter > attendre;
    }
    /* Mise maximale : part du budget proportionnelle au gain du
       poste vs les gains restants, déni adverse selon niveau,
       réserve pour compléter l'équipe. Jamais au-delà du budget. */
    function enchereMax(niveauId, o) {
      var p = profil(niveauId);
      var cases = (o.gainsRestants || []).length;
      var reserve = o.reserveParCase == null ? 1 : o.reserveParCase;
      var dispo = Math.max(0, o.budget - reserve * cases);
      if (!cases) return Math.floor(dispo);
      var g = Math.max(0.5, o.gain);
      var somme = o.gainsRestants.reduce(function (a, b) {
        return a + Math.max(0.5, b);
      }, g);
      var deni = 0.35 * p.adaptation *
        Math.max(0, o.gainAdverse || 0) / somme;
      return Math.floor(borne(dispo * (g / somme + deni), 0, dispo));
    }
    /* Choix forcé : comparer les deux branches entières. */
    function choixForce(niveauId, gainA, gainB, advA, advB) {
      var beta = niveauId === 'dieu' ? 1 : niveauId === 'expert' ? 0.6 : 0;
      var a = gainA - beta * (advB || 0);
      var b = gainB - beta * (advA || 0);
      return a >= b ? 'A' : 'B';
    }
    /* Mémoire de partie bornée, oubli gradué par niveau. */
    function creerMemoire(niveauId, graine) {
      var p = profil(niveauId), faits = [], tour = 0;
      return {
        noter: function (cle, valeur) {
          faits = faits.filter(function (f) { return f.cle !== cle; });
          faits.push({ cle: cle, valeur: valeur, tour: tour });
          if (faits.length > 200) faits.shift();
        },
        tourSuivant: function () {
          tour++;
          faits = faits.filter(function (f, i) {
            return faits.length - i <= p.empan ||
              tirage(graine, f.cle, 'oubli' + tour) >= p.oubli;
          });
        },
        lire: function (cle) {
          for (var i = faits.length - 1; i >= 0; i--)
            if (faits[i].cle === cle) return faits[i].valeur;
          return undefined;
        },
      };
    }
    /* Modèle de l'adversaire, partie en cours seulement, jamais
       persisté : précision, vitesse, agressivité aux enchères. */
    function creerAdversaire() {
      var j = 2, f = 2, temps = [], domaines = {}, mises = [];
      function moy(t) {
        return t.length ? t.reduce(function (a, b) { return a + b; }, 0) /
          t.length : null;
      }
      return {
        reponse: function (juste, ms, domaine) {
          if (juste) j++; else f++;
          if (ms > 0) { temps.push(ms); if (temps.length > 20) temps.shift(); }
          if (domaine) {
            var d = domaines[domaine] || (domaines[domaine] = { j: 1, f: 1 });
            if (juste) d.j++; else d.f++;
          }
        },
        mise: function (prix, valeur) {
          if (valeur > 0) mises.push(prix / valeur);
        },
        precision: function (domaine) {
          var g = j / (j + f), d = domaines[domaine];
          if (!d) return g;
          var n = d.j + d.f - 2, k = n / (n + 4);
          return k * d.j / (d.j + d.f) + (1 - k) * g;
        },
        vitesse: function () {
          var t = temps.slice().sort(function (a, b) { return a - b; });
          return t.length ? t[t.length >> 1] : null;
        },
        agressivite: function () {
          var m = moy(mises);
          return m == null ? 1 : borne(m, 0.4, 1.8);
        },
        nb: function () { return j + f - 4; },
      };
    }
    /* Imposteur : suspicion graduée depuis les indices publics.
       reference = mot + indice connus de Spark civil (vide si
       imposteur) ; sauf = ids à ne jamais viser (complices, soi). */
    function mots(t) {
      return String(t || '').toLowerCase().normalize('NFD')
        .replace(/[\u0300-\u036f]/g, '')
        .split(/[^a-z0-9]+/).filter(function (m) { return m.length > 3; })
        .map(function (m) { return m.slice(0, 5); });
    }
    function commun(a, b) {
      return a.filter(function (x, i) {
        return a.indexOf(x) === i && b.indexOf(x) >= 0;
      }).length;
    }
    function suspicions(indices, reference, sauf) {
      var ref = mots(reference), vus = [], scores = {}, n = {};
      indices.forEach(function (e) {
        var m = mots(e.texte), x = 0;
        x -= 1.6 * Math.min(2, commun(m, ref));
        if (m.length <= 1) x += 0.8;
        if (m.length && vus.some(function (v) {
          return commun(m, v) / m.length >= 0.6;
        })) x += 1.4;
        vus.push(m);
        if ((sauf || []).indexOf(e.id) >= 0) return;
        scores[e.id] = (scores[e.id] || 0) + x;
        n[e.id] = (n[e.id] || 0) + 1;
      });
      var total = 0, out = {};
      Object.keys(scores).forEach(function (id) {
        out[id] = Math.exp(scores[id] / n[id]); total += out[id];
      });
      Object.keys(out).forEach(function (id) { out[id] /= total; });
      return out;
    }
    function voter(niveauId, probas, rng) {
      var ids = Object.keys(probas);
      if (!ids.length) return null;
      var alea = rng || Math.random;
      var max = Math.max.apply(null, ids.map(function (i) {
        return probas[i];
      }));
      var tetes = ids.filter(function (i) { return probas[i] >= max - 1e-9; });
      if (tetes.length === ids.length)
        return ids[Math.floor(alea() * ids.length)];
      return meilleur(niveauId, ids, function (i) { return probas[i]; }, alea);
    }
    return { PROFILS: PROFILS, profil: profil, hacher: hacher,
      tirage: tirage, croire: croire, repondre: repondre,
      estimation: estimation, sansDepasser: sansDepasser,
      delaiReflexion: delaiReflexion, meilleur: meilleur,
      pVictoire: pVictoire, doitTenter: doitTenter,
      enchereMax: enchereMax, choixForce: choixForce,
      creerMemoire: creerMemoire, creerAdversaire: creerAdversaire,
      suspicions: suspicions, voter: voter };
  })();

  /* Décision centrale : le bot sait-il la réponse ?
     Stable si un contexte {graine, cle} est fourni : même partie,
     même item, même connaissance. */
  function sait(niveauId, rng, contexte) {
    if (contexte && contexte.cle != null)
      return CERVEAU.tirage(contexte.graine || 'partie', contexte.cle,
        'sait') < niveau(niveauId).precision;
    return hasard(rng) < niveau(niveauId).precision;
  }
  function delai(niveauId, rng, contexte) {
    if (contexte && contexte.caracteres)
      return CERVEAU.delaiReflexion(niveauId, {
        caracteres: contexte.caracteres, etat: contexte.etat,
        maxMs: contexte.maxMs, rng: rng });
    var n = niveau(niveauId);
    return Math.round(n.delaiMin +
      hasard(rng) * (n.delaiMax - n.delaiMin));
  }
  /* Choisir parmi des options : croyance du cerveau (sûr / hésite
     entre la bonne réponse et un piège fixe / ignore), stable par
     partie si le contexte fournit graine + clé de la question. */
  function choisir(niveauId, nbOptions, indexCorrect, rng, contexte) {
    if (nbOptions <= 1) return 0;
    var cr = CERVEAU.croire(niveauId, {
      graine: (contexte && contexte.graine) || ('libre-' + hasard(rng)),
      cle: (contexte && contexte.cle != null) ? contexte.cle
        : 'q' + Math.floor(hasard(rng) * 1e9),
      nbOptions: nbOptions, indexCorrect: indexCorrect,
      difficulte: contexte && contexte.difficulte,
      biais: contexte && contexte.biais });
    return CERVEAU.repondre(cr, rng).choix;
  }
  /* Estimation numérique : erreur selon la nature du nombre,
     stable par partie avec contexte. */
  function estimer(niveauId, vraieValeur, rng, contexte) {
    return CERVEAU.estimation(niveauId, {
      graine: (contexte && contexte.graine) || ('libre-' + hasard(rng)),
      cle: (contexte && contexte.cle != null) ? contexte.cle
        : 'v' + Math.floor(hasard(rng) * 1e9),
      valeur: vraieValeur, type: contexte && contexte.type });
  }
  /* Vote / suspicion : vise la cible selon la croyance du niveau. */
  function voter(niveauId, nbCandidats, indexCible, rng, contexte) {
    return choisir(niveauId, nbCandidats, indexCible, rng, contexte);
  }
  /* Enchère : avec gainsRestants, mise maximale du cerveau
     (réserve d'équipe + déni) ; sinon part du budget bornée par
     la valeur perçue et l'agressivité du niveau. */
  function encherir(niveauId, budget, valeurPercue, rng, contexte) {
    if (contexte && contexte.gainsRestants)
      return CERVEAU.enchereMax(niveauId, {
        budget: budget, gain: contexte.gain != null ? contexte.gain
          : Math.max(0.5, (valeurPercue || 0) / 10),
        gainsRestants: contexte.gainsRestants,
        gainAdverse: contexte.gainAdverse,
        reserveParCase: contexte.reserveParCase });
    var n = niveau(niveauId);
    var part = Math.min(0.65, 0.15 + n.agressivite * 0.4) *
      (0.85 + hasard(rng) * 0.3);
    var plafond = Math.max(0, Math.min(budget, valeurPercue || budget));
    return Math.max(0, Math.round(Math.min(plafond, budget * part)));
  }

  /* ---------- Statistiques solo (par appareil) ---------- */
  var CLE_STATS = 'emovie-superi-stats-v1';
  function stats() {
    try {
      var s = JSON.parse(localStorage.getItem(CLE_STATS) || '{}');
      if (s && typeof s === 'object') return s;
    } catch (e) { /* défaut */ }
    return {};
  }
  function enregistrer(botId, niveauId, issue) {
    if (issue === undefined) { issue = niveauId; niveauId = botId; botId = 'spark'; }
    var s = stats();
    var cle = botId + '-' + niveauId;
    var e = s[cle] || (botId === 'spark' ? s[niveauId] : null) ||
      { parties: 0, victoires: 0, defaites: 0, egalites: 0 };
    e.parties++;
    if (issue === 'victoire') e.victoires++;
    else if (issue === 'defaite') e.defaites++;
    else e.egalites++;
    s[cle] = e;
    try { localStorage.setItem(CLE_STATS, JSON.stringify(s)); } catch (err) {}
    return e;
  }

  /* ---------- Arène solo ---------- */
  var ecran = null, contenu = null;
  var partie = null; /* {niveau, univers, manches, manche, scoreJ, scoreB,
                         questions, debut, minuteurs[], repondu} */
  var choix = { bot: 'spark', niveau: 'normal', univers: 'tous', manches: 10 };
  try {
    var memo = JSON.parse(localStorage.getItem('emovie-superi-choix') || 'null');
    if (memo && NIVEAUX[memo.niveau]) { choix = memo; if (!BOTS[choix.bot]) choix.bot = 'spark'; }
  } catch (e) { /* défaut */ }

  function esc(s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;',
        '"': '&quot;', "'": '&#39;' }[c];
    });
  }
  function melanger(t) {
    var a = t.slice();
    for (var i = a.length - 1; i > 0; i--) {
      var j = Math.floor(Math.random() * (i + 1));
      var x = a[i]; a[i] = a[j]; a[j] = x;
    }
    return a;
  }
  function montrer(html) {
    ecran = document.getElementById('ecran-partie');
    contenu = document.getElementById('partie-contenu');
    if (!ecran || !contenu) return;
    contenu.innerHTML = html;
    ecran.classList.add('ouvert');
    ecran.scrollTop = 0;
  }
  function fermer() {
    arreterMinuteurs();
    partie = null;
    if (ecran) ecran.classList.remove('ouvert');
  }
  function arreterMinuteurs() {
    if (partie && partie.minuteurs)
      partie.minuteurs.forEach(clearTimeout);
    if (partie) partie.minuteurs = [];
  }
  function plusTard(fn, ms) {
    var id = setTimeout(fn, ms);
    if (partie) partie.minuteurs.push(id);
    return id;
  }
  function nomBot() { return BOTS[(partie && partie.bot) || choix.bot].nom; }
  function imgBot() {
    var id = (partie && partie.bot) || choix.bot;
    if (typeof window !== 'undefined' && window.EMOVIE_PHOTO)
      return id === 'werd' && EMOVIE_PHOTO.imgWerd
        ? EMOVIE_PHOTO.imgWerd() : EMOVIE_PHOTO.imgSpark();
    return '🤖';
  }
  function pseudoJoueur() {
    try {
      if (global.EMOVIE_ERREURS && global.EMOVIE_ERREURS.pseudoSalon)
        return global.EMOVIE_ERREURS.pseudoSalon() || 'Toi';
    } catch (e) { /* défaut */ }
    return 'Toi';
  }

  var UNIVERS = [
    ['tous', '🎲 Tous les univers'],
    ['stade', '⚽ Le stade'],
    ['pop', '🍿 Pop Culture'],
    ['connaissance', '🧠 Connaissance générale'],
    ['esprit', '🌀 L’Esprit'],
    ['soiree', '🎉 La soirée'],
  ];

  function ouvrir() {
    if (global.fermerFeuilles) global.fermerFeuilles();
    ecranChoix();
  }
  function ecranChoix() {
    partie = null;
    var s = stats();
    var cartes = Object.keys(NIVEAUX).map(function (id) {
      var n = NIVEAUX[id];
      var e = s[choix.bot + '-' + id] || (choix.bot === 'spark' ? s[id] : null);
      var bilan = e ? '<small>Ton bilan : ' + e.victoires + ' V · ' +
        e.defaites + ' D' + (e.egalites ? ' · ' + e.egalites + ' N' : '') +
        ' (' + e.parties + ' partie' + (e.parties > 1 ? 's' : '') + ')</small>' : '';
      return '<button class="superi-niveau' +
        (choix.niveau === id ? ' actif' : '') + '" type="button" ' +
        'data-superi-niveau="' + id + '" aria-pressed="' +
        (choix.niveau === id) + '"><span class="superi-niveau-ic">' +
        n.icone + '</span><b>' + n.nom + '</b><small>' + esc(n.desc) +
        '</small>' + bilan + '</button>';
    }).join('');
    var univers = UNIVERS.map(function (u) {
      return '<button class="rech-chip' +
        (choix.univers === u[0] ? ' actif' : '') + '" type="button" ' +
        'data-superi-univers="' + u[0] + '" aria-pressed="' +
        (choix.univers === u[0]) + '">' + u[1] + '</button>';
    }).join('');
    var manches = [5, 10, 15].map(function (m) {
      return '<button class="rech-chip' +
        (choix.manches === m ? ' actif' : '') + '" type="button" ' +
        'data-superi-manches="' + m + '" aria-pressed="' +
        (choix.manches === m) + '">' + m + ' manches</button>';
    }).join('');
    var potes = Object.keys(BOTS).map(function (id) {
      var b = BOTS[id];
      var img = typeof window !== 'undefined' && window.EMOVIE_PHOTO
        ? (id === 'werd' && EMOVIE_PHOTO.imgWerd
          ? EMOVIE_PHOTO.imgWerd() : EMOVIE_PHOTO.imgSpark()) : '🤖';
      return '<button class="superi-niveau' +
        (choix.bot === id ? ' actif' : '') + '" type="button" ' +
        'data-superi-bot="' + id + '" aria-pressed="' +
        (choix.bot === id) + '"><span class="superi-niveau-ic">' +
        img + '</span><b>' + b.nom + '</b><small>' + esc(b.desc) +
        '</small></button>';
    }).join('');
    montrer(
      '<p class="partie-etape">' + imgBot() + ' Solo contre ' + nomBot() + '</p>' +
      '<h2>Affronte ' + nomBot() + '</h2>' +
      '<p class="partie-note">Spark et Werd, les deux potes, jouent ' +
      'dans tous les jeux. Choisis ton adversaire, puis son niveau : ' +
      'plus il est fort, plus il répond vite et juste. Tu peux aussi ' +
      'les ajouter, ensemble, dans le lobby de chaque jeu.</p>' +
      '<h3 class="superi-titre">Ton adversaire</h3>' +
      '<div class="superi-niveaux" role="group" aria-label="Choisir le bot">' +
      potes + '</div>' +
      '<h3 class="superi-titre">Niveau</h3>' +
      '<div class="superi-niveaux" role="group" aria-label="Niveau du bot">' +
      cartes + '</div>' +
      '<h3 class="superi-titre">Univers</h3>' +
      '<div class="rech-chips" role="group" aria-label="Univers">' +
      univers + '</div>' +
      '<h3 class="superi-titre">Durée</h3>' +
      '<div class="rech-chips" role="group" aria-label="Nombre de manches">' +
      manches + '</div>' +
      '<button class="btn btn-creer superi-lancer" type="button" ' +
      'id="superi-lancer">▶ Lancer le duel</button>' +
      '<button class="btn btn-local" type="button" id="superi-fermer">' +
      '← Retour</button>');
    contenu.querySelectorAll('[data-superi-bot]').forEach(function (b) {
      b.onclick = function () { choix.bot = b.dataset.superiBot; sauverChoix(); ecranChoix(); };
    });
    contenu.querySelectorAll('[data-superi-niveau]').forEach(function (b) {
      b.onclick = function () { choix.niveau = b.dataset.superiNiveau; sauverChoix(); ecranChoix(); };
    });
    contenu.querySelectorAll('[data-superi-univers]').forEach(function (b) {
      b.onclick = function () { choix.univers = b.dataset.superiUnivers; sauverChoix(); ecranChoix(); };
    });
    contenu.querySelectorAll('[data-superi-manches]').forEach(function (b) {
      b.onclick = function () { choix.manches = Number(b.dataset.superiManches); sauverChoix(); ecranChoix(); };
    });
    contenu.querySelector('#superi-lancer').onclick = lancer;
    contenu.querySelector('#superi-fermer').onclick = fermer;
  }
  function sauverChoix() {
    try { localStorage.setItem('emovie-superi-choix', JSON.stringify(choix)); }
    catch (e) { /* session seule */ }
  }

  /* Questions depuis les banques réelles du jeu (mini-jeux20).
     Aucune question inventée ici. */
  function questionsDepuisBanques(univers) {
    var T = global.EMOVIE_MINIJEUX20 && global.EMOVIE_MINIJEUX20._test;
    if (!T) return [];
    var q = [];
    function quiz(banque, etiquette) {
      (banque || []).forEach(function (e) {
        q.push({ type: 'qcm', etiquette: etiquette, question: e[0],
          options: e[1].slice(), correct: e[2], explication: e[3] || '' });
      });
    }
    function capitales() {
      var caps = T.CAPITALES || [];
      caps.forEach(function (e) {
        var autres = melanger(caps.filter(function (x) { return x[1] !== e[1]; }))
          .slice(0, 3).map(function (x) { return x[1]; });
        var options = melanger([e[1]].concat(autres));
        q.push({ type: 'qcm', etiquette: '🧠 Capitale Express',
          question: 'Quelle est la capitale de ce pays : ' + e[0] + ' ?',
          options: options, correct: options.indexOf(e[1]), explication: '' });
      });
    }
    function estimations() {
      (T.ESTIMATIONS || []).forEach(function (e) {
        q.push({ type: 'estimation', etiquette: '🎯 Le Juste Chiffre',
          question: e[0] + ' — ton estimation ?', valeur: e[1] });
      });
    }
    function faits() {
      (T.FAITS || []).forEach(function (e) {
        var vraiDabord = Math.random() < 0.5;
        q.push({ type: 'qcm', etiquette: '🎭 Vrai, Faux ou Bluff',
          question: 'Laquelle de ces affirmations est vraie ?',
          options: vraiDabord ? [e[0], e[1]] : [e[1], e[0]],
          correct: vraiDabord ? 0 : 1, explication: '' });
      });
    }
    function emojiCine() {
      var banque = T.EMOJI_CINE || [];
      banque.forEach(function (e) {
        var autres = melanger(banque.filter(function (x) { return x[1] !== e[1]; }))
          .slice(0, 3).map(function (x) { return x[1]; });
        var options = melanger([e[1]].concat(autres));
        q.push({ type: 'qcm', etiquette: '🎬 Histoire en émojis',
          question: 'Quel film racontent ces émojis ? ' + e[0],
          options: options, correct: options.indexOf(e[1]), explication: '' });
      });
    }
    if (univers === 'stade' || univers === 'tous' || univers === 'soiree')
      quiz(T.QUIZ_FOOT, '⚽ Le stade');
    if (univers === 'pop' || univers === 'tous' || univers === 'soiree')
      emojiCine();
    if (univers === 'connaissance' || univers === 'tous' || univers === 'soiree') {
      quiz(T.QUIZ_CG, '🧠 Connaissance générale'); capitales(); faits();
    }
    if (univers === 'esprit' || univers === 'tous')
      quiz(T.QUIZ_LABO, '🌀 L’Esprit');
    if (univers === 'tous' || univers === 'soiree' ||
        univers === 'connaissance') estimations();
    return q;
  }

  function lancer() {
    var demarrer = function () {
      var banque = questionsDepuisBanques(choix.univers);
      if (!banque.length) {
        if (global.toast) global.toast('Questions indisponibles, réessaie.');
        return;
      }
      partie = {
        bot: choix.bot,
        niveau: choix.niveau, univers: choix.univers,
        manches: choix.manches, manche: 0, scoreJ: 0, scoreB: 0,
        questions: melanger(banque).slice(0, choix.manches),
        debut: Date.now(), minuteurs: [], repondu: false,
        graine: 'arene-' + Date.now() + '-' +
          Math.floor(Math.random() * 1e9),
        adversaire: CERVEAU.creerAdversaire(), croyance: null,
        phraseBot: phrase('debut', null, choix.bot),
      };
      mancheSuivante();
    };
    if (global.EMOVIE_MINIJEUX20) { demarrer(); return; }
    if (typeof global.chargerScripts === 'function') {
      montrer('<p class="partie-etape">' + imgBot() + ' Solo contre ' + nomBot() + '</p>' +
        '<h2>' + nomBot() + ' se prépare…</h2>');
      global.chargerScripts(
        ['objectif.js', 'sans-depasser.js', 'mini-jeux20.js'], demarrer);
    } else if (global.toast) {
      global.toast('Impossible de charger les questions, réessaie.');
    }
  }

  function entete() {
    var n = niveau(partie.niveau);
    return '<div class="superi-score" role="status">' +
      '<span><b>' + esc(pseudoJoueur()) + '</b> ' + partie.scoreJ + '</span>' +
      '<span class="superi-manche">Manche ' + (partie.manche + 1) + '/' +
      partie.manches + '</span>' +
      '<span>' + imgBot() + ' <b>' + nomBot() + '</b> ' + n.icone + ' ' + partie.scoreB + '</span></div>' +
      (partie.phraseBot ? '<p class="superi-phrase">' + imgBot() + ' « ' +
        esc(partie.phraseBot) + ' »</p>' : '');
  }

  function mancheSuivante() {
    if (!partie) return;
    if (partie.manche >= partie.questions.length) { fin(); return; }
    partie.repondu = false;
    var q = partie.questions[partie.manche];
    var corps = '';
    if (q.type === 'estimation') {
      corps = '<form id="superi-form-estimation" class="superi-estimation">' +
        '<label class="sr" for="superi-estimation">Ton estimation</label>' +
        '<input id="superi-estimation" inputmode="decimal" autocomplete="off" ' +
        'placeholder="Ton estimation">' +
        '<button class="btn btn-creer" type="submit">Valider</button></form>';
    } else {
      corps = '<div class="superi-options">' + q.options.map(function (o, i) {
        return '<button class="superi-option" type="button" ' +
          'data-superi-option="' + i + '">' + esc(o) + '</button>';
      }).join('') + '</div>';
    }
    montrer('<p class="partie-etape">' + esc(q.etiquette) +
      ' · ' + imgBot() + ' ' + nomBot() + ' ' + niveau(partie.niveau).nom + '</p>' + entete() +
      '<h2 class="superi-question">' + esc(q.question) + '</h2>' + corps +
      '<p class="superi-etat" id="superi-etat" role="status">' +
      (window.EMOVIE_PHOTO ? EMOVIE_PHOTO.imgSpark() : '🤖') + ' Spark réfléchit…</p>' +
      '<button class="btn btn-local" type="button" id="superi-quitter">' +
      'Quitter le duel</button>');
    contenu.querySelector('#superi-quitter').onclick = fermer;
    /* Spark réfléchit : croyance stable pour cette question,
       délai de lecture selon longueur et hésitation. Si le joueur
       répond avant, on révèle tout de suite (course de vitesse). */
    partie.croyance = q.type === 'estimation' ? null :
      avecBot(partie.bot, function () {
        return CERVEAU.croire(partie.niveau, { graine: partie.graine,
        cle: q.question, nbOptions: q.options.length,
        indexCorrect: q.correct });
      });
    var caracteres = q.question.length + (q.options || []).join(' ').length;
    var delaiBot = avecBot(partie.bot, function () {
      return CERVEAU.delaiReflexion(partie.niveau, {
      caracteres: caracteres,
      etat: partie.croyance && partie.croyance.etat, maxMs: 9000 });
    });
    partie.botPretA = Date.now() + delaiBot;
    plusTard(function () {
      if (partie && !partie.repondu) reveler(null);
    }, delaiBot + 8000); /* le joueur a 8 s de plus que le bot */
    if (q.type === 'estimation') {
      contenu.querySelector('#superi-form-estimation').onsubmit = function (e) {
        e.preventDefault();
        var v = parseFloat(String(
          contenu.querySelector('#superi-estimation').value)
          .replace(',', '.').replace(/\s/g, ''));
        if (isNaN(v)) {
          if (global.toast) global.toast('Entre un nombre.');
          return;
        }
        reveler(v);
      };
      var champ = contenu.querySelector('#superi-estimation');
      if (champ) champ.focus({ preventScroll: true });
    } else {
      contenu.querySelectorAll('[data-superi-option]').forEach(function (b) {
        b.onclick = function () { reveler(Number(b.dataset.superiOption)); };
      });
    }
  }

  function reveler(reponseJoueur) {
    if (!partie || partie.repondu) return;
    partie.repondu = true;
    arreterMinuteurs();
    var q = partie.questions[partie.manche];
    var rapide = Date.now() <= partie.botPretA;
    var pointsJ = 0, pointsB = 0, detail = '';
    if (q.type === 'estimation') {
      var estBot = avecBot(partie.bot, function () {
        return estimer(partie.niveau, q.valeur, null,
        { graine: partie.graine, cle: q.question });
      });
      var ecart = function (v) {
        return v == null ? Infinity :
          Math.abs(v - q.valeur) / Math.max(1, Math.abs(q.valeur));
      };
      var eJ = ecart(reponseJoueur), eB = ecart(estBot);
      if (eJ < eB) pointsJ = 100; else if (eB < eJ) pointsB = 100;
      else { pointsJ = 50; pointsB = 50; }
      if (eJ <= 0.02) pointsJ += 50;
      if (eB <= 0.02) pointsB += 50;
      detail = 'Bonne valeur : <b>' + q.valeur + '</b><br>' +
        esc(pseudoJoueur()) + ' : ' +
        (reponseJoueur == null ? 'pas de réponse' : reponseJoueur) +
        ' · ' + imgBot() + ' ' + nomBot() + ' : ' + estBot;
      partie.phraseBot = pointsB > pointsJ ? phrase('bonne', null, partie.bot) :
        pointsJ > pointsB ? phrase('mauvaise', null, partie.bot) : phrase('egalite', null, partie.bot);
    } else {
      var choixBot = partie.croyance
        ? CERVEAU.repondre(partie.croyance).choix
        : choisir(partie.niveau, q.options.length, q.correct);
      var joueurJuste = reponseJoueur === q.correct;
      var botJuste = choixBot === q.correct;
      if (joueurJuste) pointsJ = 100 + (rapide ? 30 : 0);
      if (botJuste) pointsB = 100 + (rapide ? 0 : 30);
      detail = '✓ Bonne réponse : <b>' + esc(q.options[q.correct]) + '</b>' +
        (q.explication ? '<br>' + esc(q.explication) : '') + '<br>' +
        esc(pseudoJoueur()) + ' : ' +
        (reponseJoueur == null ? 'pas de réponse' :
          (joueurJuste ? '✓ ' : '✕ ') + esc(q.options[reponseJoueur])) +
        ' · ' + imgBot() + ' ' + nomBot() + ' : ' + (botJuste ? '✓ ' : '✕ ') +
        esc(q.options[choixBot]);
      partie.phraseBot = botJuste && !joueurJuste ? phrase('bonne', null, partie.bot) :
        joueurJuste && !botJuste ? phrase('joueurBonne', null, partie.bot) :
        !joueurJuste && !botJuste ? phrase('mauvaise', null, partie.bot) :
        rapide ? phrase('joueurBonne', null, partie.bot) : phrase('bonne', null, partie.bot);
      /* Marquer les options à l'écran. */
      contenu.querySelectorAll('[data-superi-option]').forEach(function (b) {
        var i = Number(b.dataset.superiOption);
        b.disabled = true;
        if (i === q.correct) b.classList.add('correcte');
        else if (i === reponseJoueur) b.classList.add('fausse');
        if (i === choixBot) b.classList.add('choix-bot');
      });
    }
    partie.scoreJ += pointsJ;
    partie.scoreB += pointsB;
    if (partie.adversaire)
      partie.adversaire.reponse(pointsJ >= 100, null, partie.univers);
    try {
      if (global.EMOVIE_AUDIO) global.EMOVIE_AUDIO.evenement(
        pointsJ > pointsB ? 'correct' : pointsB > pointsJ ? 'faux' : 'egalite',
        { id: 'superi-' + partie.debut + '-' + partie.manche });
    } catch (e) { /* audio jamais bloquant */ }
    var etat = contenu.querySelector('#superi-etat');
    if (etat) {
      etat.innerHTML = detail + '<br><b>+' + pointsJ + '</b> pour toi · ' +
        '<b>+' + pointsB + '</b> pour Spark' +
        (rapide && pointsJ ? ' (bonus rapidité !)' : '');
    }
    var phraseEl = contenu.querySelector('.superi-phrase');
    if (phraseEl) phraseEl.innerHTML = (window.EMOVIE_PHOTO ? EMOVIE_PHOTO.imgSpark() : '🤖') + ' « ' + esc(partie.phraseBot) + ' »';
    var scoreEl = contenu.querySelector('.superi-score');
    if (scoreEl) {
      var tmp = document.createElement('div');
      tmp.innerHTML = entete();
      scoreEl.replaceWith(tmp.firstChild);
    }
    var btn = document.createElement('button');
    btn.className = 'btn btn-creer superi-lancer';
    btn.type = 'button';
    btn.textContent = partie.manche + 1 >= partie.questions.length ?
      'Voir le résultat →' : 'Manche suivante →';
    btn.onclick = function () { partie.manche++; mancheSuivante(); };
    var quitter = contenu.querySelector('#superi-quitter');
    if (quitter) quitter.before(btn); else contenu.appendChild(btn);
    btn.focus({ preventScroll: true });
  }

  function fin() {
    var issue = partie.scoreJ > partie.scoreB ? 'victoire' :
      partie.scoreJ < partie.scoreB ? 'defaite' : 'egalite';
    var n = niveau(partie.niveau);
    enregistrer(partie.bot, partie.niveau, issue);
    try {
      if (global.QIDUEL_PROG) global.QIDUEL_PROG.finDePartie({
        id: 'superi-' + partie.debut, jeu: 'super-i-' + partie.bot + '-' + partie.niveau,
        mode: 'solo', univers: partie.univers === 'stade' ? 'football' :
          partie.univers === 'pop' ? 'culture' : partie.univers,
        resultat: issue, score: partie.scoreJ,
        dureeMs: Date.now() - partie.debut, joueurs: 2,
        difficulte: partie.niveau,
      });
    } catch (e) { /* progression jamais bloquante */ }
    var titre = issue === 'victoire' ? '🏆 Tu bats ' + nomBot() + ' !' :
      issue === 'defaite' ? imgBot() + ' ' + nomBot() + ' gagne' : '🤝 Égalité';
    var phraseFin = issue === 'victoire' ? phrase('defaite', null, partie.bot) :
      issue === 'defaite' ? phrase('victoire', null, partie.bot) : phrase('egalite', null, partie.bot);
    var niveauSuivant = partie.niveau === 'normal' ? 'expert' :
      partie.niveau === 'expert' ? 'dieu' : null;
    montrer('<p class="partie-etape">' + imgBot() + ' Solo contre ' + nomBot() + ' · ' +
      n.icone + ' ' + n.nom + '</p>' +
      '<h2>' + titre + '</h2>' +
      '<p class="superi-final">' + esc(pseudoJoueur()) + ' <b>' +
      partie.scoreJ + '</b> — <b>' + partie.scoreB + '</b> ' + nomBot() + '</p>' +
      '<p class="superi-phrase">' + imgBot() + ' « ' + esc(phraseFin) + ' »</p>' +
      (issue === 'victoire' && niveauSuivant ?
        '<button class="btn btn-creer superi-lancer" type="button" ' +
        'id="superi-monter">⬆ Affronter ' + nomBot() + ' ' +
        niveau(niveauSuivant).nom + ' ' + niveau(niveauSuivant).icone +
        '</button>' : '') +
      '<button class="btn btn-creer superi-lancer" type="button" ' +
      'id="superi-revanche">🔁 Revanche</button>' +
      '<button class="btn btn-local" type="button" id="superi-reglages">' +
      'Changer de bot / niveau / univers</button>' +
      '<button class="btn btn-local" type="button" id="superi-fermer">' +
      '← Retour à l’accueil</button>');
    var monter = contenu.querySelector('#superi-monter');
    if (monter) monter.onclick = function () {
      choix.niveau = niveauSuivant; sauverChoix(); lancer();
    };
    contenu.querySelector('#superi-revanche').onclick = lancer;
    contenu.querySelector('#superi-reglages').onclick = ecranChoix;
    contenu.querySelector('#superi-fermer').onclick = fermer;
    partie = null;
  }


  /* ---------- Spark dans les jeux natifs ----------
     Le même bot joue DANS les moteurs du jeu (pas seulement l'arène) :
     il reçoit la vue du joueur bot (secrets des autres filtrés, comme
     un vrai joueur) et produit une action valide du moteur.
     Force : Dieu joue le coup quasi optimal, Expert très bien,
     Normal bien mais avec des erreurs humaines. */
  function choixNiveau() {
    try {
      var memo = JSON.parse(localStorage.getItem('emovie-superi-choix') || 'null');
      if (memo && NIVEAUX[memo.niveau]) return memo.niveau;
    } catch (e) { /* défaut */ }
    return choix.niveau || 'normal';
  }
  function sauverNiveau(id) {
    if (!NIVEAUX[id]) return;
    choix.niveau = id; sauverChoix();
  }
  /* Choisir le meilleur coup selon scoreFn : softmax sur le
     regret normalisé, erreurs bornées par niveau (cerveau).
     Avant v1.0.49, la distribution de rang était inversée :
     Dieu jouait le meilleur coup ~10 % du temps sur 10 options,
     moins souvent que Normal. */
  function meilleur(niveauId, options, scoreFn, rng) {
    return CERVEAU.meilleur(niveauId, options, scoreFn, rng);
  }
  function auHasard(liste, rng) {
    return liste.length ? liste[Math.floor(hasard(rng) * liste.length)] : null;
  }
  /* Indice texte générique mais propre, pour les jeux d'indices. */
  var INDICES_BOT = [
    'Pense à ce qu’on voit tous les jours.',
    'C’est lié à un moment de la journée.',
    'On s’en sert plus souvent qu’on le croit.',
    'Cherche du côté des habitudes.',
    'C’est simple, presque évident.',
    'Imagine la scène, tu y es presque.',
  ];
  function indiceBot(rng) { return auHasard(INDICES_BOT, rng); }

  /* --- L'Esprit / Savoir : action pour les 25 jeux --- */
  function actionEsprit(niveauId, vue, monId, rng) {
    if (!vue || !vue.etat) return null;
    var e = vue.etat, jeu = vue.jeu, fort = niveau(niveauId).precision;
    var sait2 = function () { return hasard(rng) < fort; };
    switch (jeu) {
      case 'molecule-express': {
        if (e.sousPhase === 'formation') return { kind: 'former' };
        var main = (e.mains && e.mains[monId]) || [];
        var compte = {};
        main.forEach(function (a) { compte[a] = (compte[a] || 0) + 1; });
        var atomes = [...new Set(e.pool || [])];
        var atome = meilleur(niveauId, atomes, function (a) {
          var sc = { C: 5, O: 4, N: 4, Cl: 3, H: 2 }[a] || 1;
          if (a === 'H' && (compte.O || compte.N || compte.C)) sc += 4;
          if (a === 'O' && compte.H >= 2) sc += 5;
          if (a === 'C' && compte.H >= 3) sc += 5;
          if (a === 'N' && compte.H >= 3) sc += 4;
          if (compte[a]) sc += compte[a];
          return sc;
        }, rng);
        return atome ? { atome: atome } : { kind: 'former' };
      }
      case 'charge-zero':
        if (e.charge === 0 && (e.ions || []).length >= 2 &&
            (niveauId !== 'normal' || hasard(rng) < 0.75))
          return { kind: 'stop' };
        return { kind: 'lancer' };
      case 'bras-de-fer-ph': {
        var gouttes = (e.gouttes && e.gouttes[monId]) || 0;
        var max = Math.min(3, gouttes);
        if (max <= 0) return { mise: 0 };
        var base = niveauId === 'dieu' ? 3 : niveauId === 'expert' ? 2 : 1;
        var mise = Math.max(0, Math.min(max,
          base + (hasard(rng) < 0.35 ? 1 : 0) - (hasard(rng) < 0.2 ? 1 : 0)));
        return { mise: mise };
      }
      case 'valence': {
        var VAL = { H: 1, O: 2, N: 3, C: 4 };
        var coups = [];
        (e.grille || []).forEach(function (c, cell) {
          if (c) return;
          ['C', 'N', 'O', 'H'].forEach(function (at) {
            var voisins = [cell - 1, cell + 1, cell - 5, cell + 5].filter(
              function (v) {
                return v >= 0 && v < 25 && e.grille[v] &&
                  Math.abs((v % 5) - (cell % 5)) +
                    Math.abs(((v / 5) | 0) - ((cell / 5) | 0)) === 1 &&
                  (e.liaisons || []).filter(function (l) {
                    return l.includes(v);
                  }).length < VAL[e.grille[v].atome];
              });
            coups.push({ cell: cell, atome: at,
              liens: voisins.slice(0, VAL[at]),
              sc: voisins.length * 3 + VAL[at] });
          });
        });
        if (!coups.length) return { kind: 'passer' };
        var coup = meilleur(niveauId, coups, function (c) { return c.sc; }, rng);
        return { cell: coup.cell, atome: coup.atome, liens: coup.liens };
      }
      case 'formule-secrete': {
        var SYM = ['H', 'C', 'N', 'O', 'S', 'P'];
        if (e.sousPhase === 'code')
          return { code: [0, 1, 2, 3].map(function () {
            return auHasard(SYM, rng); }) };
        /* Déduction : candidats compatibles avec les essais.
           Normal oublie parfois le dernier essai (erreur humaine). */
        var essaisF = (e.essais || []).slice();
        if (niveauId === 'normal' && essaisF.length > 1 &&
            hasard(rng) < 0.25) essaisF.pop();
        var feedback = function (cand, prop) {
          var noirs = 0, resteC = {}, resteP = {};
          for (var i = 0; i < 4; i++) {
            if (cand[i] === prop[i]) noirs++;
            else {
              resteC[cand[i]] = (resteC[cand[i]] || 0) + 1;
              resteP[prop[i]] = (resteP[prop[i]] || 0) + 1;
            }
          }
          var blancs = 0;
          Object.keys(resteP).forEach(function (x) {
            blancs += Math.min(resteP[x], resteC[x] || 0);
          });
          return noirs * 10 + blancs;
        };
        var candidats = [];
        for (var a = 0; a < 6; a++) for (var b = 0; b < 6; b++)
        for (var c2 = 0; c2 < 6; c2++) for (var d2 = 0; d2 < 6; d2++) {
          var cand = [SYM[a], SYM[b], SYM[c2], SYM[d2]];
          if (essaisF.every(function (x) {
            return feedback(cand, x.prop) === x.noirs * 10 + x.blancs;
          })) candidats.push(cand);
        }
        if (!candidats.length)
          return { code: [0, 1, 2, 3].map(function () {
            return auHasard(SYM, rng); }) };
        if (niveauId === 'normal' || candidats.length <= 2)
          return { code: auHasard(candidats, rng) };
        /* Expert/Dieu : l'essai qui laisse le moins de candidats
           en moyenne (partition par feedback, budget borné). */
        var testsF = candidats.length <= 64 ? candidats
          : melanger(candidats).slice(0, 64);
        var meilleurEssai = null, meilleurReste = Infinity;
        testsF.forEach(function (test) {
          var groupes = {};
          candidats.forEach(function (cand2) {
            var cle = feedback(cand2, test);
            groupes[cle] = (groupes[cle] || 0) + 1;
          });
          var reste = 0;
          Object.keys(groupes).forEach(function (cle) {
            reste += groupes[cle] * groupes[cle];
          });
          reste /= candidats.length;
          if (reste < meilleurReste) {
            meilleurReste = reste; meilleurEssai = test;
          }
        });
        if (niveauId === 'expert' && hasard(rng) < 0.2)
          return { code: auHasard(candidats, rng) };
        return { code: meilleurEssai || auHasard(candidats, rng) };
      }
      case 'cible-folle': {
        var des = (e.des || []).slice(), cible = e.cible;
        var best = null;
        var ops = [['+', function (x, y) { return x + y; }],
          ['−', function (x, y) { return x - y; }],
          ['×', function (x, y) { return x * y; }],
          ['÷', function (x, y) { return y && x % y === 0 ? x / y : null; }]];
        function cherche(vals, exprs) {
          if (vals.length === 1) {
            var ecart = Math.abs(vals[0] - cible);
            if (!best || ecart < best.ecart)
              best = { ecart: ecart, expr: exprs[0] };
            return;
          }
          if (best && best.ecart === 0) return;
          for (var i = 0; i < vals.length; i++)
            for (var j = 0; j < vals.length; j++) {
              if (i === j) continue;
              for (var k = 0; k < ops.length; k++) {
                var v = ops[k][1](vals[i], vals[j]);
                if (v == null || v < 0 || v > 10000) continue;
                var nv = [], ne = [];
                vals.forEach(function (x, idx) {
                  if (idx !== i && idx !== j) { nv.push(x); ne.push(exprs[idx]); }
                });
                nv.push(v);
                ne.push('(' + exprs[i] + ops[k][0] + exprs[j] + ')');
                cherche(nv, ne);
              }
            }
        }
        cherche(des, des.map(String));
        if (!best) return { expression: des.join('+') };
        /* Dieu : solution exacte ; Expert : exacte 85 % du temps ;
           Normal : seulement si elle est simple, sinon approché. */
        if (niveauId === 'dieu') return { expression: best.expr };
        if (niveauId === 'expert')
          return { expression: hasard(rng) < 0.85 ? best.expr
            : des.join('+') };
        if (best.ecart <= 2 && hasard(rng) < 0.6)
          return { expression: best.expr };
        return { expression: des.join('+') };
      }
      case 'empire-rectangles': {
        var grille = e.grille || [], monIdx = null;
        /* Mon index = valeur de mes cases ; déduit du coin de départ. */
        var joueurs = vue.joueurs || [];
        joueurs.forEach(function (j, i) { if (j.id === monId) monIdx = i; });
        var placements = [];
        [false, true].forEach(function (inverse) {
          var w = inverse ? e.des[1] : e.des[0];
          var h = inverse ? e.des[0] : e.des[1];
          for (var y = 0; y + h <= 10; y++) for (var x = 0; x + w <= 10; x++) {
            var libre = true, touche = false;
            for (var dy = 0; dy < h && libre; dy++)
              for (var dx = 0; dx < w; dx++) {
                var cell = (y + dy) * 10 + x + dx;
                if (grille[cell] !== -1) { libre = false; break; }
                [[1, 0], [-1, 0], [0, 1], [0, -1]].forEach(function (d) {
                  var nx = x + dx + d[0], ny = y + dy + d[1];
                  if (nx >= 0 && nx < 10 && ny >= 0 && ny < 10 &&
                      grille[ny * 10 + nx] === monIdx) touche = true;
                });
              }
            if (libre && touche) {
              /* Mobilité : cases libres touchant le nouveau
                 territoire = placements futurs possibles. */
              var mobilite = 0, vusM = {};
              for (var dy2 = 0; dy2 < h; dy2++)
                for (var dx2 = 0; dx2 < w; dx2++)
                  [[1, 0], [-1, 0], [0, 1], [0, -1]].forEach(function (d) {
                    var nx2 = x + dx2 + d[0], ny2 = y + dy2 + d[1];
                    var cell2 = ny2 * 10 + nx2;
                    if (nx2 >= 0 && nx2 < 10 && ny2 >= 0 && ny2 < 10 &&
                        grille[cell2] === -1 && !vusM[cell2] &&
                        !(nx2 >= x && nx2 < x + w &&
                          ny2 >= y && ny2 < y + h)) {
                      vusM[cell2] = 1; mobilite++;
                    }
                  });
              placements.push({ x: x, y: y, inverse: inverse,
                sc: mobilite * 2 + (x + y) * 0.01 +
                  (inverse ? 0 : 0.1) });
            }
          }
        });
        if (!placements.length) return { kind: 'passer' };
        var pl = meilleur(niveauId, placements,
          function (p) { return p.sc; }, rng);
        return { x: pl.x, y: pl.y, inverse: pl.inverse };
      }
      case 'dernier-jeton': {
        var jetons = e.jetons;
        if (jetons <= 1) return { nombre: 1 };
        var optimal = (jetons - 1) % 4;
        if (optimal === 0) optimal = 1 + Math.floor(hasard(rng) * 3);
        var pExact = niveauId === 'dieu' ? 1
          : niveauId === 'expert' ? 0.9 : 0.6;
        var nChoix = hasard(rng) < pExact ? optimal
          : 1 + Math.floor(hasard(rng) * Math.min(3, jetons - 1));
        return { nombre: Math.max(1, Math.min(3, nChoix)) };
      }
      case 'bataille-zones': {
        var profils = niveauId === 'dieu'
          ? [[1, 2, 4, 6, 7], [0, 3, 4, 6, 7], [2, 2, 3, 6, 7], [1, 3, 5, 5, 6]]
          : niveauId === 'expert'
          ? [[2, 3, 4, 5, 6], [1, 3, 4, 6, 6], [3, 3, 4, 5, 5]]
          : [[4, 4, 4, 4, 4], [3, 4, 4, 4, 5], [2, 4, 4, 5, 5]];
        return { zones: auHasard(profils, rng).slice() };
      }
      case 'tresor-distance': {
        if (e.sousPhase === 'cache')
          return { cell: Math.floor(hasard(rng) * 49) };
        var essais = (e.essais || []).filter(function (x) {
          return x.par === monId; });
        var deja = {};
        essais.forEach(function (x) { deja[x.cell] = 1; });
        var distT = function (a2, b2) {
          return Math.abs((a2 % 7) - (b2 % 7)) +
            Math.abs(((a2 / 7) | 0) - ((b2 / 7) | 0));
        };
        var possibles = [];
        for (var cell2 = 0; cell2 < 49; cell2++) {
          if (deja[cell2]) continue;
          if (essais.every(function (x) {
            return distT(cell2, x.cell) === x.dist;
          })) possibles.push(cell2);
        }
        if (!possibles.length) {
          var libres = [];
          for (var c3 = 0; c3 < 49; c3++) if (!deja[c3]) libres.push(c3);
          return { cell: auHasard(libres, rng) || 0 };
        }
        if (niveauId === 'normal' || possibles.length <= 2)
          return { cell: auHasard(possibles, rng) };
        /* Expert/Dieu : la case qui découpe le mieux les candidats
           (plus petit groupe restant en moyenne). */
        var meilleurCell = possibles[0], meilleurResteT = Infinity;
        possibles.forEach(function (test) {
          var groupes = {};
          possibles.forEach(function (cand3) {
            var cle = distT(cand3, test);
            groupes[cle] = (groupes[cle] || 0) + 1;
          });
          var reste = 0;
          Object.keys(groupes).forEach(function (cle) {
            reste += groupes[cle] * groupes[cle];
          });
          reste /= possibles.length;
          if (reste < meilleurResteT) {
            meilleurResteT = reste; meilleurCell = test;
          }
        });
        if (niveauId === 'expert' && hasard(rng) < 0.2)
          return { cell: auHasard(possibles, rng) };
        return { cell: meilleurCell };
      }
      case 'contre-exemple':
        if (e.sousPhase === 'definition')
          return { texte: '« ' + e.mot + ' » : ce qui compte vraiment, ' +
            'dans la vie de tous les jours, sans exception.' };
        if (e.sousPhase === 'propositions')
          return { texte: sait2()
            ? 'Un cas limite que ta définition ne couvre pas.'
            : '' };
        if (e.sousPhase === 'defense') return { kind: 'defendre' };
        return { votes: (e.propositions || []).map(function () {
          return hasard(rng) < fort * 0.7; }) };
      case 'bateau-thesee': {
        var changes = (e.traits || []).filter(function (t) {
          return t.change; }).length;
        var restants = (e.traits || []).map(function (t, i) {
          return t.change ? -1 : i; }).filter(function (i) { return i >= 0; });
        if (!restants.length) return { kind: 'stop' };
        var risque = changes >= 3 ? 0.85 : changes === 2 ? 0.45 : 0.12;
        if (niveauId === 'normal') risque += 0.15;
        if (hasard(rng) < risque) return { kind: 'stop' };
        return { trait: auHasard(restants, rng) };
      }
      case 'voile-ignorance': {
        if (e.sousPhase === 'valeurs') {
          var valeurs = niveauId === 'normal'
            ? [2, 2, 2, 2, 1, 1] : [3, 2, 3, 1, 0, 1];
          return { valeurs: valeurs };
        }
        if (e.sousPhase === 'lots') {
          var nbJ = (vue.joueurs || []).length || 2;
          var lots = Array.from({ length: nbJ }, function () { return []; });
          [0, 2, 1, 3, 5, 4].forEach(function (bien, i) {
            lots[i % nbJ].push(bien);
          });
          return { lots: lots };
        }
        var poidsBien = [5, 3, 5, 2, 1, 2];
        var libresLots = (e.lots || []).map(function (lot, i) {
          return { lot: i, biens: lot }; }).filter(function (x) {
            return !Object.values(e.pris || {}).includes(x.lot); });
        var choixLot = meilleur(niveauId, libresLots, function (x) {
          return (x.biens || []).reduce(function (s, b) {
            return s + (poidsBien[b] || 1); }, 0);
        }, rng);
        return { lot: choixLot ? choixLot.lot : 0 };
      }
      case 'pacte-poignard': {
        /* Donnant-donnant généreux : coopérer d'abord, répondre à
           la trahison du partenaire de paire, pardonner parfois.
           Lit uniquement les événements structurés visibles. */
        var partenaire = null;
        (e.paires || []).forEach(function (paire) {
          if (paire[0] === monId) partenaire = paire[1];
          if (paire[1] === monId) partenaire = paire[0];
        });
        var trahisons = 0, cooperations = 0, derniere = null;
        (e.historique || []).forEach(function (h) {
          if (!h || typeof h !== 'object') return;
          var qui = h.par || h.joueur || h.id;
          var quoi = h.choix || h.action;
          if (partenaire && qui !== partenaire) return;
          if (quoi === 'poignard') { trahisons++; derniere = 'poignard'; }
          if (quoi === 'pacte') { cooperations++; derniere = 'pacte'; }
        });
        var mancheP = vue.manche || e.manche || 1;
        var pPoignard;
        if (niveauId === 'normal') pPoignard = 0.3;
        else if (derniere === 'poignard')
          pPoignard = niveauId === 'dieu' ? 0.85 : 0.7;
        else if (mancheP >= 9) /* fin proche : tenter le gros gain */
          pPoignard = niveauId === 'dieu' ? 0.6 : 0.45;
        else pPoignard = trahisons > cooperations ? 0.4 : 0.12;
        return { choix: hasard(rng) < pPoignard ? 'poignard' : 'pacte' };
      }
      case 'avocat-absurde':
        if (e.sousPhase === 'objections')
          return { texte: sait2()
            ? 'Et si on appliquait ta thèse à elle-même ?' : '' };
        if (e.sousPhase === 'reponses')
          return { reponses: (e.objections || []).map(function () {
            return 'Justement : c’est la preuve que ma thèse tient.'; }) };
        return { votes: (e.objections || []).map(function () {
          return hasard(rng) < fort * 0.75; }) };
      case 'grand-prix-inertie': {
        var voiture = (e.voitures || {})[monId] ||
          { x: 0, y: 0, vx: 0, vy: 0 };
        var circuit = e.circuit || [];
        /* Transition exacte du moteur : pas interpolés, crash si
           un mur est traversé, vitesse conservée sinon. */
        var avancer = function (etat, dvx, dvy) {
          var vx = etat.vx + dvx, vy = etat.vy + dvy;
          var pas = Math.max(Math.abs(vx), Math.abs(vy));
          var x = etat.x, y = etat.y;
          if (!pas) return { x: x, y: y, vx: 0, vy: 0, crash: false,
            fini: false };
          for (var s2 = 1; s2 <= pas; s2++) {
            var nx = etat.x + Math.round(vx * s2 / pas);
            var ny = etat.y + Math.round(vy * s2 / pas);
            var c = (circuit[ny] || '')[nx];
            if (!c || c === '#')
              return { x: x, y: y, vx: 0, vy: 0, crash: true,
                fini: false };
            x = nx; y = ny;
            if (c === 'F')
              return { x: x, y: y, vx: vx, vy: vy, crash: false,
                fini: true };
          }
          return { x: x, y: y, vx: vx, vy: vy, crash: false,
            fini: false };
        };
        /* BFS bornée : distance (en tours) jusqu'à l'arrivée pour
           chaque premier coup. Horizon Normal 3, Expert 6, Dieu
           complet (budget 4000 nœuds). */
        var horizon = niveauId === 'dieu' ? 30
          : niveauId === 'expert' ? 6 : 3;
        var coupsGP = [];
        [-1, 0, 1].forEach(function (dvx) {
          [-1, 0, 1].forEach(function (dvy) {
            var depart = avancer(voiture, dvx, dvy);
            var sc;
            if (depart.fini) sc = 10000;
            else if (depart.crash) sc = -1000 + depart.x;
            else {
              var vus = {}, file = [{ etat: depart, prof: 1 }];
              vus[depart.x + ',' + depart.y + ',' + depart.vx + ',' +
                depart.vy] = 1;
              var dist = null, noeuds = 0;
              while (file.length && dist === null && noeuds < 4000) {
                var noeud = file.shift(); noeuds++;
                if (noeud.prof >= horizon) continue;
                for (var ax = -1; ax <= 1 && dist === null; ax++)
                  for (var ay = -1; ay <= 1; ay++) {
                    var suiv = avancer(noeud.etat, ax, ay);
                    if (suiv.fini) { dist = noeud.prof + 1; break; }
                    if (suiv.crash) continue;
                    var cle = suiv.x + ',' + suiv.y + ',' + suiv.vx +
                      ',' + suiv.vy;
                    if (!vus[cle]) {
                      vus[cle] = 1;
                      file.push({ etat: suiv, prof: noeud.prof + 1 });
                    }
                  }
              }
              sc = dist !== null ? 1000 - dist * 40 + depart.x * 2
                : depart.x * 3 - Math.abs(depart.vy) * 2 +
                  Math.min(depart.vx, 3);
            }
            if (depart.vx === 0 && depart.vy === 0 && !depart.fini)
              sc -= 20;
            coupsGP.push({ dvx: dvx, dvy: dvy, sc: sc });
          });
        });
        var coupGP = meilleur(niveauId, coupsGP,
          function (c) { return c.sc; }, rng);
        return { dvx: coupGP.dvx, dvy: coupGP.dvy };
      }
      case 'bascule': {
        var mesPoids = (e.poids && e.poids[monId]) || [1];
        var coupsB = [];
        mesPoids.forEach(function (poids) {
          [-5, -4, -3, -2, -1, 1, 2, 3, 4, 5].forEach(function (pos) {
            if ((e.poses || {})[pos]) return;
            var somme = (e.somme || 0) + poids * pos;
            /* Anticipation : garder des positions sûres pour la
               suite et ne pas laisser un équilibre parfait à
               l'adversaire sans coup sûr. */
            var sures = [-5, -4, -3, -2, -1, 1, 2, 3, 4, 5].filter(
              function (p2) {
                return p2 !== pos && !(e.poses || {})[p2] &&
                  Math.abs(somme + p2) <= 10;
              }).length;
            coupsB.push({ poids: poids, position: pos,
              sc: -Math.abs(somme) * 2 + sures -
                (Math.abs(somme) > 10 ? 1000 : 0) });
          });
        });
        if (!coupsB.length) {
          var libreB = [-5, -4, -3, -2, -1, 1, 2, 3, 4, 5].filter(
            function (pos) { return !(e.poses || {})[pos]; })[0];
          return { poids: mesPoids[0], position: libreB || 1 };
        }
        var coupB = meilleur(niveauId, coupsB,
          function (c) { return c.sc; }, rng);
        return { poids: coupB.poids, position: coupB.position };
      }
      case 'court-circuit': {
        var fils = e.fils || [], barres = e.barres || [];
        var camp = (e.camps || {})[monId] || 'electricien';
        var cleCC = function (a2, b2) {
          return Math.min(a2, b2) + '-' + Math.max(a2, b2);
        };
        /* Distance pile->lampe en nombre de fils restants à poser
           (0-1 BFS : fil posé = 0, arête libre = 1, barrée = ∞). */
        var distanceCC = function (fils2, barres2) {
          var dist = {}, file = [];
          for (var i0 = 0; i0 < 25; i0 += 5) { dist[i0] = 0; file.push(i0); }
          while (file.length) {
            var u = file.shift();
            [[1, 0], [-1, 0], [0, 1], [0, -1]].forEach(function (d) {
              var nx = (u % 5) + d[0], ny = ((u / 5) | 0) + d[1];
              if (nx < 0 || nx >= 5 || ny < 0 || ny >= 5) return;
              var v = ny * 5 + nx, cle = cleCC(u, v);
              if (barres2.includes(cle)) return;
              var cout = fils2.includes(cle) ? 0 : 1;
              if (dist[v] == null || dist[u] + cout < dist[v]) {
                dist[v] = dist[u] + cout;
                if (cout === 0) file.unshift(v); else file.push(v);
              }
            });
          }
          var best = Infinity;
          for (var i4 = 4; i4 < 25; i4 += 5)
            if (dist[i4] != null && dist[i4] < best) best = dist[i4];
          return best;
        };
        var avant = distanceCC(fils, barres);
        var coupsCC = [];
        for (var i2 = 0; i2 < 25; i2++) {
          [1, 5].forEach(function (pas) {
            var j2 = i2 + pas;
            if (j2 >= 25) return;
            if (pas === 1 && i2 % 5 === 4) return;
            var cle = cleCC(i2, j2);
            if (fils.includes(cle) || barres.includes(cle)) return;
            var apres = camp === 'electricien'
              ? distanceCC(fils.concat([cle]), barres)
              : distanceCC(fils, barres.concat([cle]));
            var sc = camp === 'electricien'
              ? (avant - apres) * 10 + (apres === 0 ? 1000 : 0)
              : (apres === Infinity ? 1000
                : (apres - avant) * 10) + Math.max(i2 % 5, j2 % 5) * 0.1;
            coupsCC.push({ de: i2, vers: j2, sc: sc });
          });
        }
        if (!coupsCC.length) return { de: 0, vers: 1 };
        var coupCC = meilleur(niveauId, coupsCC,
          function (c) { return c.sc; }, rng);
        return { de: coupCC.de, vers: coupCC.vers };
      }
      case 'laser-miroirs': {
        /* Simulation du rayon : source case 12, direction droite. */
        var simuler = function (grille) {
          var x = 0, y = 2, dx = 1, dy = 0, touchees = 0, vus = {};
          for (var pas = 0; pas < 80; pas++) {
            x += dx; y += dy;
            if (x < 0 || x >= 6 || y < 0 || y >= 6) break;
            var idx = y * 6 + x;
            if ((e.etoiles || []).includes(idx) &&
                !(e.touchees || []).includes(idx)) touchees++;
            var cle = idx + ':' + dx + ',' + dy;
            if (vus[cle]) break;
            vus[cle] = 1;
            var m = grille[idx];
            if (m === '/') { var t = dx; dx = -dy; dy = -t; }
            else if (m === '\\') { var t2 = dx; dx = dy; dy = t2; }
          }
          return touchees;
        };
        var coupsL = [];
        (e.grille || []).forEach(function (c, cell) {
          if (c || cell % 6 === 0 || (e.etoiles || []).includes(cell)) return;
          ['/', '\\'].forEach(function (miroir) {
            var g = (e.grille || []).slice();
            g[cell] = miroir;
            coupsL.push({ cell: cell, miroir: miroir,
              sc: simuler(g) * 10 + hasard(rng) });
          });
        });
        if (!coupsL.length) return { kind: 'passer' };
        var coupL = meilleur(niveauId, coupsL,
          function (c) { return c.sc; }, rng);
        if (coupL.sc < 1 && hasard(rng) < 0.4) return { kind: 'passer' };
        return { cell: coupL.cell, miroir: coupL.miroir };
      }
      case 'flotte-ou-coule': {
        var charge = e.charge || 0;
        if (charge > 0 && monId !== e.dernierChargeur) {
          var pCoule = charge >= 14 ? 0.9 : charge >= 11 ? 0.6
            : charge >= 8 ? 0.3 : 0.08;
          if (niveauId === 'normal') pCoule *= 0.7;
          if (hasard(rng) < pCoule) return { kind: 'coule' };
        }
        var poidsC = niveauId === 'dieu' ? (charge >= 10 ? 1 : 3)
          : niveauId === 'expert' ? 2 : 1 + Math.floor(hasard(rng) * 3);
        return { kind: 'caisse', poids: poidsC };
      }
      case 'piege-couleur': {
        if (e.sousPhase === 'pret') return { kind: 'go' };
        var nomsC = ['rouge', 'bleu', 'vert', 'jaune', 'violet', 'orange'];
        var carte = (e.cartes || [])[e.index] || { mot: 0, carre: 1 };
        var juste = nomsC[carte.carre];
        return { kind: 'repondre',
          couleur: sait2() ? juste : nomsC[carte.mot] };
      }
      case 'valise-fantome': {
        var seq = (e.sequence || []).slice();
        var objets = ['clé', 'ballon', 'mangue', 'chapeau', 'livre',
          'parapluie', 'guitare', 'lunettes', 'bouteille', 'carte',
          'montre', 'fleur'];
        var libreObj = objets.filter(function (o) {
          return !seq.includes(o); });
        /* Oubli d'un objet ancien dans la copie interne (jamais
           l'état du jeu) : Normal souvent, Expert rarement,
           Dieu jamais. */
        var pOubli = niveauId === 'normal' ? 0.35
          : niveauId === 'expert' ? 0.08 : 0;
        if (seq.length > 3 && hasard(rng) < pOubli)
          seq.splice(Math.floor(hasard(rng) *
            Math.max(1, seq.length - 2)), 1);
        seq.push(auHasard(libreObj, rng) || 'objet');
        return { sequence: seq };
      }
      case 'ton-cache':
        if (e.sousPhase === 'jeu') return { kind: 'dit' };
        return { emotion: auHasard(
          ['joie', 'colère', 'peur', 'tristesse', 'surprise', 'ennui'], rng) };
      case 'ancre':
        if (e.sousPhase === 'ancre') {
          var vrai = e.prive && e.prive.nombre;
          return { nombre: vrai
            ? Math.max(5, Math.round(vrai * (hasard(rng) < 0.5 ? 0.45 : 1.8)))
            : 50 };
        }
        /* Estimation : l'ancre influence, Dieu s'en détache. */
        var centre = 50;
        var melange = niveauId === 'dieu' ? 0.1
          : niveauId === 'expert' ? 0.3 : 0.55;
        var estimation = centre * (1 - melange) + (e.ancre || centre) * melange;
        return { nombre: Math.max(5, Math.round(
          estimer(niveauId, estimation, rng))) };
      case 'dans-ta-tete':
        if (e.sousPhase === 'options')
          return { texte: auHasard(['Un voyage surprise', 'Un repas de fête',
            'Une journée à la plage', 'Un concert', 'Un nouveau vélo',
            'Une soirée cinéma'], rng) };
        if (e.sousPhase === 'choix')
          return { option: Math.floor(hasard(rng) *
              Math.max(1, (e.options || []).length)),
            indice: indiceBot(rng) };
        return { option: Math.floor(hasard(rng) *
          Math.max(1, (e.options || []).length)) };
      default:
        return null;
    }
  }

  var api = {
    NOM: 'Spark', BOTS: BOTS, avecBot: avecBot,
    botDepuisNom: botDepuisNom, nomLibre: nomLibre,
    NIVEAUX: NIVEAUX, niveau: niveau, sait: sait,
    delai: delai, choisir: choisir, estimer: estimer, voter: voter,
    encherir: encherir, phrase: phrase, stats: stats,
    ouvrir: ouvrir, fermer: fermer, meilleur: meilleur,
    cerveau: CERVEAU,
    choixNiveau: choixNiveau, sauverNiveau: sauverNiveau,
    actionEsprit: actionEsprit, indiceBot: indiceBot,
    _test: { questionsDepuisBanques: questionsDepuisBanques,
      enregistrer: enregistrer },
  };
  global.EMOVIE_BOT_SUPERI = api;
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
})(typeof window !== 'undefined' ? window : globalThis);
