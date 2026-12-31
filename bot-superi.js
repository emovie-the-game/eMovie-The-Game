'use strict';
/* eMovie — Super i, le bot solo. Un seul bot pour tous les jeux :
   3 niveaux (Normal, Expert, Dieu). Le moteur de décision est
   réutilisable par les autres modes (choix, estimation, vote,
   enchère) ; l'arène solo ci-dessous l'oppose au joueur sur les
   banques réelles du jeu (mini-jeux20), univers par univers. */
(function (global) {
  var NIVEAUX = {
    normal: { id: 'normal', nom: 'Normal', icone: '🟢',
      precision: 0.55, delaiMin: 1600, delaiMax: 3400,
      erreurEstimation: 0.45, agressivite: 0.4,
      desc: 'Il se trompe souvent. Parfait pour débuter.' },
    expert: { id: 'expert', nom: 'Expert', icone: '🟠',
      precision: 0.78, delaiMin: 900, delaiMax: 1900,
      erreurEstimation: 0.18, agressivite: 0.7,
      desc: 'Rapide et rarement pris en défaut.' },
    dieu: { id: 'dieu', nom: 'Dieu', icone: '👑',
      precision: 0.96, delaiMin: 450, delaiMax: 950,
      erreurEstimation: 0.04, agressivite: 1,
      desc: 'Presque jamais d’erreur. Bonne chance.' },
  };
  var PHRASES = {
    debut: ['À nous deux. Que le meilleur gagne !',
      'Je suis Super i. Prêt à perdre ?',
      'Solo contre moi ? Courage.'],
    bonne: ['Facile.', 'Je savais.', 'Trop simple pour Super i.',
      'Encore un point pour moi.'],
    mauvaise: ['Impossible… je me suis trompé ?',
      'Bien joué, celle-là m’a échappé.', 'Erreur de calcul. Ça arrive.'],
    joueurBonne: ['Bien vu !', 'Tu es fort, je reconnais.',
      'OK, tu marques. Pour l’instant.'],
    joueurMauvaise: ['Raté !', 'Ce n’était pas ça…', 'Je prends l’avantage.'],
    victoire: ['Super i gagne. Revanche ?',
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
     Retourne l'index choisi par Super i. */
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
      '<p class="partie-etape">🤖 Solo contre Super i</p>' +
      '<h2>Affronte Super i</h2>' +
      '<p class="partie-note">Le même bot pour tous les jeux, ' +
      'quand tu joues seul. Choisis son niveau : plus il est fort, ' +
      'plus il répond vite et juste.</p>' +
      '<div class="superi-niveaux" role="group" aria-label="Niveau de Super i">' +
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
      montrer('<p class="partie-etape">🤖 Solo contre Super i</p>' +
        '<h2>Super i se prépare…</h2>');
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
      '<span>🤖 <b>Super i</b> ' + n.icone + ' ' + partie.scoreB + '</span></div>' +
      (partie.phraseBot ? '<p class="superi-phrase">🤖 « ' +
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
      ' · 🤖 Super i ' + niveau(partie.niveau).nom + '</p>' + entete() +
      '<h2 class="superi-question">' + esc(q.question) + '</h2>' + corps +
      '<p class="superi-etat" id="superi-etat" role="status">' +
      '🤖 Super i réfléchit…</p>' +
      '<button class="btn btn-local" type="button" id="superi-quitter">' +
      'Quitter le duel</button>');
    contenu.querySelector('#superi-quitter').onclick = fermer;
    /* Super i répond après son délai ; si le joueur répond avant,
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
        ' · 🤖 Super i : ' + estBot;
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
        ' · 🤖 Super i : ' + (botJuste ? '✓ ' : '✕ ') +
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
        '<b>+' + pointsB + '</b> pour Super i' +
        (rapide && pointsJ ? ' (bonus rapidité !)' : '');
    }
    var phraseEl = contenu.querySelector('.superi-phrase');
    if (phraseEl) phraseEl.textContent = '🤖 « ' + partie.phraseBot + ' »';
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
      });
    } catch (e) { /* progression jamais bloquante */ }
    var titre = issue === 'victoire' ? '🏆 Tu bats Super i !' :
      issue === 'defaite' ? '🤖 Super i gagne' : '🤝 Égalité';
    var phraseFin = issue === 'victoire' ? phrase('defaite') :
      issue === 'defaite' ? phrase('victoire') : phrase('egalite');
    var niveauSuivant = partie.niveau === 'normal' ? 'expert' :
      partie.niveau === 'expert' ? 'dieu' : null;
    montrer('<p class="partie-etape">🤖 Solo contre Super i · ' +
      n.icone + ' ' + n.nom + '</p>' +
      '<h2>' + titre + '</h2>' +
      '<p class="superi-final">' + esc(pseudoJoueur()) + ' <b>' +
      partie.scoreJ + '</b> — <b>' + partie.scoreB + '</b> Super i</p>' +
      '<p class="superi-phrase">🤖 « ' + esc(phraseFin) + ' »</p>' +
      (issue === 'victoire' && niveauSuivant ?
        '<button class="btn btn-creer superi-lancer" type="button" ' +
        'id="superi-monter">⬆ Affronter Super i ' +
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

  var api = {
    NOM: 'Super i', NIVEAUX: NIVEAUX, niveau: niveau, sait: sait,
    delai: delai, choisir: choisir, estimer: estimer, voter: voter,
    encherir: encherir, phrase: phrase, stats: stats,
    ouvrir: ouvrir, fermer: fermer,
    _test: { questionsDepuisBanques: questionsDepuisBanques,
      enregistrer: enregistrer },
  };
  global.EMOVIE_BOT_SUPERI = api;
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
})(typeof window !== 'undefined' ? window : globalThis);
