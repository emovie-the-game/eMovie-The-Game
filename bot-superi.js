'use strict';
/* eMovie — Spark, le bot solo. Un seul bot pour tous les jeux :
   3 niveaux (Normal, Expert, Dieu). Le moteur de décision est
   réutilisable par les autres modes (choix, estimation, vote,
   enchère) ; l'arène solo ci-dessous l'oppose au joueur sur les
   banques réelles du jeu (mini-jeux20), univers par univers. */
(function (global) {
  var NIVEAUX = {
    normal: { id: 'normal', nom: 'Normal', icone: '🟢',
      precision: 0.68, delaiMin: 1100, delaiMax: 2400,
      erreurEstimation: 0.30, agressivite: 0.55,
      desc: 'Déjà fort : il connaît la plupart des réponses.' },
    expert: { id: 'expert', nom: 'Expert', icone: '🟠',
      precision: 0.88, delaiMin: 600, delaiMax: 1300,
      erreurEstimation: 0.10, agressivite: 0.85,
      desc: 'Très rapide, très rarement pris en défaut.' },
    dieu: { id: 'dieu', nom: 'Dieu', icone: '👑',
      precision: 0.995, delaiMin: 280, delaiMax: 650,
      erreurEstimation: 0.015, agressivite: 1,
      desc: 'Quasi parfait et éclair. Bonne chance.' },
  };
  var PHRASES = {
    debut: ['À nous deux. Que le meilleur gagne !',
      'Je suis Spark. Prêt à perdre ?',
      'Solo contre moi ? Courage.'],
    bonne: ['Facile.', 'Je savais.', 'Trop simple pour Spark.',
      'Encore un point pour moi.'],
    mauvaise: ['Impossible… je me suis trompé ?',
      'Bien joué, celle-là m’a échappé.', 'Erreur de calcul. Ça arrive.'],
    joueurBonne: ['Bien vu !', 'Tu es fort, je reconnais.',
      'OK, tu marques. Pour l’instant.'],
    joueurMauvaise: ['Raté !', 'Ce n’était pas ça…', 'Je prends l’avantage.'],
    victoire: ['Spark gagne. Revanche ?',
      'La machine reste la machine.'],
    defaite: ['Tu m’as battu ! Respect.',
      'Incroyable. Tu mérites ta victoire.'],
    egalite: ['Égalité. On départage ?'],
  };
  function hasard(rng) { return (rng || Math.random)(); }
  function phrase(cle, rng) {
    var l = PHRASES[cle] || [''];
    return l[Math.floor(hasard(rng) * l.length)];
  }
  function niveau(id) { return NIVEAUX[id] || NIVEAUX.normal; }
  /* Décision centrale : le bot sait-il la réponse ? */
  function sait(niveauId, rng) {
    return hasard(rng) < niveau(niveauId).precision;
  }
  function delai(niveauId, rng) {
    var n = niveau(niveauId);
    return Math.round(n.delaiMin +
      hasard(rng) * (n.delaiMax - n.delaiMin));
  }
  /* Choisir parmi des options dont l'index correct est connu.
     Retourne l'index choisi par Spark. */
  function choisir(niveauId, nbOptions, indexCorrect, rng) {
    if (nbOptions <= 1) return 0;
    if (sait(niveauId, rng)) return indexCorrect;
    var faux = [];
    for (var i = 0; i < nbOptions; i++)
      if (i !== indexCorrect) faux.push(i);
    return faux[Math.floor(hasard(rng) * faux.length)];
  }
  /* Estimation numérique : erreur relative selon le niveau. */
  function estimer(niveauId, vraieValeur, rng) {
    var n = niveau(niveauId);
    var ecart = (hasard(rng) * 2 - 1) * n.erreurEstimation;
    var v = vraieValeur * (1 + ecart);
    return Math.abs(vraieValeur) >= 100 ? Math.round(v) :
      Math.round(v * 10) / 10;
  }
  /* Vote / suspicion : vise la cible avec la précision du niveau. */
  function voter(niveauId, nbCandidats, indexCible, rng) {
    return choisir(niveauId, nbCandidats, indexCible, rng);
  }
  /* Enchère : part du budget selon agressivité et valeur perçue. */
  function encherir(niveauId, budget, valeurPercue, rng) {
    var n = niveau(niveauId);
    var part = Math.min(0.6, 0.1 + n.agressivite * 0.35) *
      (0.7 + hasard(rng) * 0.6);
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
  function enregistrer(niveauId, issue) {
    var s = stats();
    var e = s[niveauId] || { parties: 0, victoires: 0, defaites: 0, egalites: 0 };
    e.parties++;
    if (issue === 'victoire') e.victoires++;
    else if (issue === 'defaite') e.defaites++;
    else e.egalites++;
    s[niveauId] = e;
    try { localStorage.setItem(CLE_STATS, JSON.stringify(s)); } catch (err) {}
    return e;
  }

  /* ---------- Arène solo ---------- */
  var ecran = null, contenu = null;
  var partie = null; /* {niveau, univers, manches, manche, scoreJ, scoreB,
                         questions, debut, minuteurs[], repondu} */
  var choix = { niveau: 'normal', univers: 'tous', manches: 10 };
  try {
    var memo = JSON.parse(localStorage.getItem('emovie-superi-choix') || 'null');
    if (memo && NIVEAUX[memo.niveau]) choix = memo;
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
      var e = s[id];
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
    montrer(
      '<p class="partie-etape">' + (window.EMOVIE_PHOTO ? EMOVIE_PHOTO.imgSpark() : '🤖') + ' Solo contre Spark</p>' +
      '<h2>Affronte Spark</h2>' +
      '<p class="partie-note">Le même bot pour tous les jeux, ' +
      'quand tu joues seul. Tu peux aussi l’ajouter dans le lobby ' +
      'de chaque jeu. Choisis son niveau : plus il est fort, ' +
      'plus il répond vite et juste.</p>' +
      '<div class="superi-niveaux" role="group" aria-label="Niveau de Spark">' +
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
        niveau: choix.niveau, univers: choix.univers,
        manches: choix.manches, manche: 0, scoreJ: 0, scoreB: 0,
        questions: melanger(banque).slice(0, choix.manches),
        debut: Date.now(), minuteurs: [], repondu: false,
        phraseBot: phrase('debut'),
      };
      mancheSuivante();
    };
    if (global.EMOVIE_MINIJEUX20) { demarrer(); return; }
    if (typeof global.chargerScripts === 'function') {
      montrer('<p class="partie-etape">' + (window.EMOVIE_PHOTO ? EMOVIE_PHOTO.imgSpark() : '🤖') + ' Solo contre Spark</p>' +
        '<h2>Spark se prépare…</h2>');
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
      '<span>' + (window.EMOVIE_PHOTO ? EMOVIE_PHOTO.imgSpark() : '🤖') + ' <b>Spark</b> ' + n.icone + ' ' + partie.scoreB + '</span></div>' +
      (partie.phraseBot ? '<p class="superi-phrase">' + (window.EMOVIE_PHOTO ? EMOVIE_PHOTO.imgSpark() : '🤖') + ' « ' +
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
      ' · ' + (window.EMOVIE_PHOTO ? EMOVIE_PHOTO.imgSpark() : '🤖') + ' Spark ' + niveau(partie.niveau).nom + '</p>' + entete() +
      '<h2 class="superi-question">' + esc(q.question) + '</h2>' + corps +
      '<p class="superi-etat" id="superi-etat" role="status">' +
      (window.EMOVIE_PHOTO ? EMOVIE_PHOTO.imgSpark() : '🤖') + ' Spark réfléchit…</p>' +
      '<button class="btn btn-local" type="button" id="superi-quitter">' +
      'Quitter le duel</button>');
    contenu.querySelector('#superi-quitter').onclick = fermer;
    /* Spark répond après son délai ; si le joueur répond avant,
       on révèle tout de suite (course de vitesse). */
    var delaiBot = delai(partie.niveau);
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
      var estBot = estimer(partie.niveau, q.valeur);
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
        ' · ' + (window.EMOVIE_PHOTO ? EMOVIE_PHOTO.imgSpark() : '🤖') + ' Spark : ' + estBot;
      partie.phraseBot = pointsB > pointsJ ? phrase('bonne') :
        pointsJ > pointsB ? phrase('mauvaise') : phrase('egalite');
    } else {
      var choixBot = choisir(partie.niveau, q.options.length, q.correct);
      var joueurJuste = reponseJoueur === q.correct;
      var botJuste = choixBot === q.correct;
      if (joueurJuste) pointsJ = 100 + (rapide ? 30 : 0);
      if (botJuste) pointsB = 100 + (rapide ? 0 : 30);
      detail = '✓ Bonne réponse : <b>' + esc(q.options[q.correct]) + '</b>' +
        (q.explication ? '<br>' + esc(q.explication) : '') + '<br>' +
        esc(pseudoJoueur()) + ' : ' +
        (reponseJoueur == null ? 'pas de réponse' :
          (joueurJuste ? '✓ ' : '✕ ') + esc(q.options[reponseJoueur])) +
        ' · ' + (window.EMOVIE_PHOTO ? EMOVIE_PHOTO.imgSpark() : '🤖') + ' Spark : ' + (botJuste ? '✓ ' : '✕ ') +
        esc(q.options[choixBot]);
      partie.phraseBot = botJuste && !joueurJuste ? phrase('bonne') :
        joueurJuste && !botJuste ? phrase('joueurBonne') :
        !joueurJuste && !botJuste ? phrase('mauvaise') :
        rapide ? phrase('joueurBonne') : phrase('bonne');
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
    enregistrer(partie.niveau, issue);
    try {
      if (global.QIDUEL_PROG) global.QIDUEL_PROG.finDePartie({
        id: 'superi-' + partie.debut, jeu: 'super-i-' + partie.niveau,
        mode: 'solo', univers: partie.univers === 'stade' ? 'football' :
          partie.univers === 'pop' ? 'culture' : partie.univers,
        resultat: issue, score: partie.scoreJ,
        dureeMs: Date.now() - partie.debut, joueurs: 2,
        difficulte: partie.niveau,
      });
    } catch (e) { /* progression jamais bloquante */ }
    var titre = issue === 'victoire' ? '🏆 Tu bats Spark !' :
      issue === 'defaite' ? (window.EMOVIE_PHOTO ? EMOVIE_PHOTO.imgSpark() : '🤖') + ' Spark gagne' : '🤝 Égalité';
    var phraseFin = issue === 'victoire' ? phrase('defaite') :
      issue === 'defaite' ? phrase('victoire') : phrase('egalite');
    var niveauSuivant = partie.niveau === 'normal' ? 'expert' :
      partie.niveau === 'expert' ? 'dieu' : null;
    montrer('<p class="partie-etape">' + (window.EMOVIE_PHOTO ? EMOVIE_PHOTO.imgSpark() : '🤖') + ' Solo contre Spark · ' +
      n.icone + ' ' + n.nom + '</p>' +
      '<h2>' + titre + '</h2>' +
      '<p class="superi-final">' + esc(pseudoJoueur()) + ' <b>' +
      partie.scoreJ + '</b> — <b>' + partie.scoreB + '</b> Spark</p>' +
      '<p class="superi-phrase">' + (window.EMOVIE_PHOTO ? EMOVIE_PHOTO.imgSpark() : '🤖') + ' « ' + esc(phraseFin) + ' »</p>' +
      (issue === 'victoire' && niveauSuivant ?
        '<button class="btn btn-creer superi-lancer" type="button" ' +
        'id="superi-monter">⬆ Affronter Spark ' +
        niveau(niveauSuivant).nom + ' ' + niveau(niveauSuivant).icone +
        '</button>' : '') +
      '<button class="btn btn-creer superi-lancer" type="button" ' +
      'id="superi-revanche">🔁 Revanche</button>' +
      '<button class="btn btn-local" type="button" id="superi-reglages">' +
      'Changer de niveau / univers</button>' +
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
  /* Choisir le meilleur coup selon scoreFn ; le niveau règle le bruit :
     Dieu = argmax quasi toujours, Normal = souvent un coup moyen. */
  function meilleur(niveauId, options, scoreFn, rng) {
    if (!options.length) return null;
    var notes = options.map(function (o, i) {
      var sc = 0;
      try { sc = scoreFn(o, i) || 0; } catch (e) { sc = 0; }
      return { o: o, i: i, sc: sc };
    });
    notes.sort(function (a, b) { return b.sc - a.sc; });
    var p = niveau(niveauId).precision;
    /* Probabilité de jouer le rang r : décroissante, raide si fort. */
    var r = hasard(rng), cumul = 0, rang = notes.length - 1;
    for (var k = 0; k < notes.length; k++) {
      cumul += Math.pow(p, k) * (1 - p) / (1 - Math.pow(p, notes.length) || 1);
      if (r <= cumul) { rang = k; break; }
    }
    return notes[rang].o;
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
        /* Déduction : candidats compatibles avec les essais (noirs/blancs). */
        var candidats = [];
        for (var a = 0; a < 6; a++) for (var b = 0; b < 6; b++)
        for (var c2 = 0; c2 < 6; c2++) for (var d2 = 0; d2 < 6; d2++) {
          var cand = [SYM[a], SYM[b], SYM[c2], SYM[d2]];
          var ok = (e.essais || []).every(function (x) {
            var noirs = 0, resteC = {}, resteP = {};
            for (var i = 0; i < 4; i++) {
              if (cand[i] === x.prop[i]) noirs++;
              else {
                resteC[cand[i]] = (resteC[cand[i]] || 0) + 1;
                resteP[x.prop[i]] = (resteP[x.prop[i]] || 0) + 1;
              }
            }
            var blancs = 0;
            Object.keys(resteP).forEach(function (s) {
              blancs += Math.min(resteP[s], resteC[s] || 0);
            });
            return noirs === x.noirs && blancs === x.blancs;
          });
          if (ok) candidats.push(cand);
        }
        if (candidats.length && (niveauId !== 'normal' || sait2()))
          return { code: auHasard(candidats, rng) };
        return { code: [0, 1, 2, 3].map(function () {
          return auHasard(SYM, rng); }) };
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
        if (best && (niveauId !== 'normal' || best.ecart <= 2 || sait2()))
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
            if (libre && touche)
              placements.push({ x: x, y: y, inverse: inverse,
                sc: w * h + (inverse ? 0 : 0.1) });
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
        var nChoix = sait2() ? optimal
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
        var possibles = [];
        for (var cell2 = 0; cell2 < 49; cell2++) {
          if (deja[cell2]) continue;
          var compatible = essais.every(function (x) {
            var dist = Math.abs((cell2 % 7) - (x.cell % 7)) +
              Math.abs(((cell2 / 7) | 0) - ((x.cell / 7) | 0));
            return dist === x.dist;
          });
          if (compatible) possibles.push(cell2);
        }
        if (possibles.length && sait2())
          return { cell: auHasard(possibles, rng) };
        var libres = [];
        for (var c3 = 0; c3 < 49; c3++) if (!deja[c3]) libres.push(c3);
        return { cell: auHasard(libres, rng) || 0 };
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
        var hist = e.historique || [];
        var trahi = hist.some(function (h) {
          return JSON.stringify(h).indexOf('poignard') >= 0; });
        var pPoignard = niveauId === 'dieu' ? (trahi ? 0.85 : 0.45)
          : niveauId === 'expert' ? (trahi ? 0.7 : 0.35) : 0.3;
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
        var voiture = (e.voitures || {})[monId] || { x: 0, y: 0, vx: 0, vy: 0 };
        var circuit = e.circuit || [];
        var coupsGP = [];
        [-1, 0, 1].forEach(function (dvx) {
          [-1, 0, 1].forEach(function (dvy) {
            var vx = voiture.vx + dvx, vy = voiture.vy + dvy;
            var nx = voiture.x + vx, ny = voiture.y + vy;
            var ligne = circuit[ny] || '';
            var caseC = ligne[nx] || '#';
            var sc = nx * 3 - Math.abs(vy) * 2;
            if (caseC === '#') sc -= 100;
            if (caseC === 'F') sc += 1000;
            if (vx === 0 && vy === 0) sc -= 20;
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
            coupsB.push({ poids: poids, position: pos,
              sc: -Math.abs(somme) - (Math.abs(somme) > 10 ? 100 : 0) });
          });
        });
        if (!coupsB.length) return { poids: mesPoids[0], position: 1 };
        var coupB = meilleur(niveauId, coupsB,
          function (c) { return c.sc; }, rng);
        return { poids: coupB.poids, position: coupB.position };
      }
      case 'court-circuit': {
        var fils = e.fils || [], barres = e.barres || [];
        var existe = function (a, b) {
          var cle = Math.min(a, b) + '-' + Math.max(a, b);
          return fils.includes(cle) || barres.includes(cle);
        };
        var coupsCC = [];
        for (var i2 = 0; i2 < 25; i2++) {
          [1, 5].forEach(function (pas) {
            var j2 = i2 + pas;
            if (j2 >= 25) return;
            if (pas === 1 && i2 % 5 === 4) return;
            if (existe(i2, j2)) return;
            var avance = Math.max(i2 % 5, j2 % 5);
            coupsCC.push({ de: i2, vers: j2, sc: avance * 2 + hasard(rng) });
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
        if (niveauId === 'normal' && seq.length > 3 && hasard(rng) < 0.35)
          seq.splice(Math.floor(hasard(rng) * seq.length), 1);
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
    NOM: 'Spark', NIVEAUX: NIVEAUX, niveau: niveau, sait: sait,
    delai: delai, choisir: choisir, estimer: estimer, voter: voter,
    encherir: encherir, phrase: phrase, stats: stats,
    ouvrir: ouvrir, fermer: fermer, meilleur: meilleur,
    choixNiveau: choixNiveau, sauverNiveau: sauverNiveau,
    actionEsprit: actionEsprit, indiceBot: indiceBot,
    _test: { questionsDepuisBanques: questionsDepuisBanques,
      enregistrer: enregistrer },
  };
  global.EMOVIE_BOT_SUPERI = api;
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
})(typeof window !== 'undefined' ? window : globalThis);
