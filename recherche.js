'use strict';
/* eMovie v97 — Recherche globale qui marche.
   Indexe expériences (Stade/Pop), modes du catalogue, mini-jeux
   multijoueurs et formats Soirée. Sans accents, fautes tolérées,
   résultats en liste structurée et apaisante, design curve gardé. */
(function (global) {
  function norm(s) {
    return String(s == null ? '' : s).toLowerCase()
      .normalize('NFD').replace(/[\u0300-\u036f]/g, '')
      .replace(/['’`]/g, ' ').replace(/[^a-z0-9]+/g, ' ').trim();
  }
  function esc(s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }
  function distance(a, b) {
    if (Math.abs(a.length - b.length) > 2) return 99;
    var d = [], i, j;
    for (i = 0; i <= b.length; i++) d[i] = i;
    for (i = 1; i <= a.length; i++) {
      var prec = d[0]; d[0] = i;
      for (j = 1; j <= b.length; j++) {
        var t = d[j];
        d[j] = Math.min(d[j] + 1, d[j - 1] + 1, prec + (a[i - 1] === b[j - 1] ? 0 : 1));
        prec = t;
      }
    }
    return d[b.length];
  }
  var UNIVERS = { football: '⚽ Le stade', culture: '🍿 Pop Culture',
    connaissance: '🧠 Connaissance générale', esprit: '🌀 L’Esprit', soiree: '🎉 La soirée' };
  var ACCENTS = { football: '#22c55e', culture: '#f472b6',
    connaissance: '#f59e0b', esprit: '#FF2E4D', soiree: '#a78bfa' };

  function construireIndex() {
    var idx = [];
    var C = global.EMOVIE_CATALOGUE300, M = global.EMOVIE_MINIJEUX20,
        S = global.EMOVIE_SOIREE;
    if (C) {
      (C.EXPERIENCES || []).forEach(function (e) {
        var jouables = e.modes.filter(function (f) { return f.statut === 'local'; }).length;
        idx.push({ kind: 'experience', id: e.id, nom: e.nom, icone: e.icone,
          univers: e.univers, accent: e.accent, desc: e.desc,
          meta: jouables + ' modes', online: e.modes.some(function (f) { return C.peutSalonOnline(f); }),
          dispo: jouables > 0,
          texte: e.nom + ' experience ' + e.desc + ' ' + e.regle + ' ' + UNIVERS[e.univers] });
      });
      (C.FICHES || []).filter(function (f) { return !f.absorbe; }).forEach(function (f) {
        idx.push({ kind: 'mode', id: f.code, nom: f.nom, icone: f.icone,
          univers: f.univers, accent: ACCENTS[f.univers],
          desc: (function(d){d=String(d||'').split('. ')[0];return d.endsWith('.')?d:d+'.';})(f.description),
          meta: (f.experienceNom || '') + (f.statut === 'local' ? '' : ' · Bientôt'),
          online: C.peutSalonOnline(f), dispo: f.statut === 'local',
          texte: f.code + ' ' + (f.codesSources || []).join(' ') + ' ' + f.nom + ' ' +
            f.moteurNom + ' ' + f.sujet + ' ' + (f.experienceNom || '') + ' ' +
            UNIVERS[f.univers] + (f.univers === 'culture' ? ' film serie anime musique' : ' football') });
      });
    }
    if (M) (M.JEUX || []).forEach(function (j) {
      idx.push({ kind: 'jeu', id: j.id, nom: j.nom, icone: j.icone,
        univers: j.univers, alias: j.id === 'bombe-categories' ? 'soiree' : null, accent: ACCENTS[j.univers], desc: j.regle,
        meta: j.min + '–' + j.max + ' joueurs · ' + j.duree,
        online: false, dispo: true,
        texte: j.nom + ' mini jeu ' + j.regle + ' ' + UNIVERS[j.univers] });
    });
    var ESPRIT_JEUX = [
      ['molecule-express','Molécule Express','⚗️','Chimie'],['charge-zero','Charge Zéro','🧲','Chimie'],
      ['bras-de-fer-ph','Bras de fer pH','🧪','Chimie'],['valence','Valence','🔗','Chimie'],
      ['formule-secrete','Formule Secrète','🔐','Chimie'],['cible-folle','Cible Folle','🎯','Mathématiques'],
      ['empire-rectangles','Empire des Rectangles','🗺️','Mathématiques'],['dernier-jeton','Le Dernier Jeton','🪙','Mathématiques'],
      ['bataille-zones','Bataille des Zones','🛡️','Mathématiques'],['tresor-distance','Trésor à Distance','💎','Mathématiques'],
      ['contre-exemple','Chasse au Contre-exemple','🏹','Philosophie'],['bateau-thesee','Le Bateau de Thésée','⛵','Philosophie'],
      ['voile-ignorance','Le Voile d’Ignorance','🎭','Philosophie'],['pacte-poignard','Pacte ou Poignard','🤝','Philosophie'],
      ['avocat-absurde','L’Avocat de l’Absurde','⚖️','Philosophie'],['grand-prix-inertie','Grand Prix Inertie','🏎️','Physique'],
      ['bascule','Bascule','⚖️','Physique'],['court-circuit','Court-Circuit','💡','Physique'],
      ['laser-miroirs','Laser Miroirs','🔦','Physique'],['flotte-ou-coule','Flotte ou Coule','🚢','Physique'],
      ['piege-couleur','Piège Couleur','🎨','Psychologie'],['valise-fantome','La Valise Fantôme','🧳','Psychologie'],
      ['ton-cache','Ton Caché','🎙️','Psychologie'],['ancre','L’Ancre','⚓','Psychologie'],
      ['dans-ta-tete','Dans Ta Tête','💭','Psychologie']];
    ESPRIT_JEUX.forEach(function (j) {
      idx.push({ kind: 'esprit', id: j[0], nom: j[1], icone: j[2],
        univers: 'esprit', accent: ACCENTS.esprit,
        desc: j[3] + ' · local et en ligne', meta: '🌀 L’Esprit · ' + j[3],
        online: true, dispo: true,
        texte: j[1] + ' esprit ' + j[3] + ' chimie maths philosophie physique psychologie' });
    });
    if (S) (S.FORMATS || []).filter(function (f) { return !f.masque; }).forEach(function (f) {
      f.univers.forEach(function (u) {
        idx.push({ kind: 'soiree', id: f.id, universChoisi: u, nom: f.nom,
          icone: f.icone, univers: 'soiree', accent: ACCENTS.soiree, desc: f.regle,
          meta: UNIVERS[u] + ' · ' + f.min + '–' + f.max + ' joueurs · ' + f.duree,
          online: !!(S.onlineDispo && S.onlineDispo(f, u)), dispo: true,
          texte: f.nom + ' soiree ' + f.regle + ' ' + UNIVERS[u] });
      });
    });
    idx.forEach(function (e) { e._nom = norm(e.nom); e._texte = norm(e.texte); });
    return idx;
  }

  function score(e, q, mots) {
    if (!q) return 1;
    if (e._nom === q) return 1000;
    if (e._nom.indexOf(q) === 0) return 850;
    if (norm(e.id) === q) return 900;
    if (e._nom.indexOf(q) >= 0) return 700;
    if (norm(UNIVERS[e.univers]).indexOf(q) >= 0) return 600;
    if (e._texte.indexOf(q) >= 0) return 450;
    var tous = e._texte.split(' ');
    var ok = mots.every(function (mot) {
      return tous.some(function (m) {
        return m.indexOf(mot) === 0 || (mot.length > 3 && distance(mot, m) <= (mot.length > 6 ? 2 : 1));
      });
    });
    return ok ? 250 : 0;
  }
  function rechercher(idx, qBrut, filtre) {
    var q = norm(qBrut), mots = q.split(' ').filter(Boolean);
    return idx.map(function (e) { return { e: e, s: score(e, q, mots) }; })
      .filter(function (x) {
        if (!x.s) return false;
        if (!filtre || filtre === 'tous') return true;
        if (filtre === 'online') return x.e.online;
        if (filtre === 'experience' || filtre === 'mode' || filtre === 'jeu')
          return x.e.kind === filtre || (filtre === 'jeu' && x.e.kind === 'soiree');
        return x.e.univers === filtre || x.e.alias === filtre;
      })
      .sort(function (a, b) {
        return b.s - a.s || (b.e.dispo - a.e.dispo) || a.e.nom.localeCompare(b.e.nom, 'fr');
      }).map(function (x) { return x.e; });
  }

  var POPULAIRES = ['joueur parfait', 'compose ton xi', '5 indices', 'antidraft',
    'top 10', 'sans depasser', 'mystere foot', 'quiz', 'bombe', 'objectif', 'duel des savoirs'];
  var ui = { feuille: null, q: '', filtre: 'tous', affiches: 40, index: null };
  function feuille() {
    if (!ui.feuille || !document.body.contains(ui.feuille)) {
      ui.feuille = document.createElement('section');
      ui.feuille.className = 'feuille feuille-large feuille-recherche';
      ui.feuille.id = 'feuille-recherche';
      ui.feuille.setAttribute('aria-label', 'Recherche de jeux');
      document.body.appendChild(ui.feuille);
    }
    return ui.feuille;
  }
  function fermer() {
    if (ui.feuille) ui.feuille.classList.remove('ouvert');
    var fond = document.querySelector('#fond'); if (fond) fond.classList.remove('ouvert');
  }
  function recentes() {
    try { return JSON.parse(global.localStorage.getItem('emovie-recherches') || '[]'); }
    catch (e) { return []; }
  }
  function sauverRecente(q) {
    q = String(q || '').trim(); if (q.length < 2) return;
    try {
      var r = recentes().filter(function (x) { return norm(x) !== norm(q); });
      r.unshift(q);
      global.localStorage.setItem('emovie-recherches', JSON.stringify(r.slice(0, 6)));
    } catch (e) {}
  }
  var LIBELLE = { experience: 'Expérience', mode: 'Mode', jeu: 'Mini-jeu', soiree: 'Soirée' };
  function cleAvis(e) {
    if (e.kind === 'experience') return 'exp:' + e.id;
    if (e.kind === 'mode') return 'mode:' + e.id;
    if (e.kind === 'jeu') return 'mj:' + e.id;
    if (e.kind === 'soiree') return 'soiree:' + e.id + '@' + (e.universChoisi || e.univers);
    if (e.kind === 'esprit') return 'esprit:' + e.id;
    return '';
  }
  function ligne(e) {
    return '<article class="c300-mode-ligne rech-ligne" style="--exp-accent:' + e.accent + '">' +
      '<span class="c300-mode-ic" aria-hidden="true">' + esc(e.icone) + '</span>' +
      '<span class="c300-mode-texte"><span class="c300-mode-titre">' + esc(e.nom) + '</span>' +
      '<span class="c300-mode-desc">' + esc(e.desc) + '</span>' +
      '<span class="c300-mode-meta"><span>' + LIBELLE[e.kind] + '</span><span>' +
      esc(UNIVERS[e.univers]) + '</span>' + (e.meta ? '<span>' + esc(e.meta) + '</span>' : '') +
      (e.online ? '<span>🌐 En ligne</span>' : '') + '</span></span>' +
      (e.dispo
        ? '<span class="c300-mode-actions">' +
          (global.EMOVIE_FAVORIS ? global.EMOVIE_FAVORIS.htmlEtoile(cleAvis(e), e.nom) : '') +
          (global.EMOVIE_AVIS ? global.EMOVIE_AVIS.html(cleAvis(e),
            { nom: e.nom, icone: e.icone, univers: e.univers }) : '') +
          '<button class="btn btn-local c300-mode-jouer" type="button" data-rech-ouvrir="' +
          esc(e.kind + '|' + e.id + '|' + (e.universChoisi || '')) + '">Jouer <span aria-hidden="true">→</span></button></span>'
        : '<span class="c300-mode-bientot">Bientôt</span>') + '</article>';
  }
  function ouvrirResultat(cle) {
    var p = cle.split('|'), kind = p[0], id = p[1], univers = p[2];
    sauverRecente(ui.q); fermer();
    if (kind === 'experience') global.EMOVIE_CATALOGUE300.ouvrirExperience(id);
    else if (kind === 'mode') global.EMOVIE_CATALOGUE300.ouvrirFiche(id);
    else if (kind === 'jeu') global.EMOVIE_MINIJEUX20.ouvrirJeu(id);
    else if (kind === 'soiree') global.EMOVIE_SOIREE.ouvrirFormat(id, univers);
    else if (kind === 'esprit' && global.EMOVIE_OUVRIR_ESPRIT) global.EMOVIE_OUVRIR_ESPRIT(id);
  }
  function ouvrir(qInit) {
    ui.index = construireIndex();
    ui.q = qInit || ''; ui.filtre = 'tous'; ui.affiches = 40;
    var filtres = [['tous', 'Tous'], ['experience', 'Expériences'], ['jeu', 'Jeux'],
      ['mode', 'Modes'], ['football', '⚽ Le stade'], ['culture', '🍿 Pop Culture'],
      ['connaissance', '🧠 Connaissance'], ['soiree', '🎉 Soirée'], ['online', '🌐 En ligne']];
    var f = feuille();
    f.innerHTML =
      '<div class="rech-hero"><p class="c300-meta">🔎 RECHERCHE</p><h2>Trouve ton jeu</h2>' +
      '<p class="c300-intro">' + ui.index.length + ' expériences, jeux et modes. Tape un nom, un mot, même avec une faute.</p></div>' +
      '<form id="rech-form" role="search"><label class="sr" for="rech-q">Rechercher un jeu</label>' +
      '<div class="rech-barre"><span aria-hidden="true">🔎</span>' +
      '<input id="rech-q" type="search" autocomplete="off" enterkeyhint="search" ' +
      'placeholder="Compose, antidraft, quiz, bombe…" value="' + esc(ui.q) + '">' +
      '<button type="button" id="rech-effacer" aria-label="Effacer la recherche">✕</button></div></form>' +
      '<div class="rech-chips" id="rech-suggestions"></div>' +
      '<div class="rech-chips rech-filtres" role="group" aria-label="Filtres de recherche">' +
      filtres.map(function (x) {
        return '<button type="button" class="rech-chip' + (x[0] === 'tous' ? ' actif' : '') +
          '" data-rech-filtre="' + x[0] + '">' + x[1] + '</button>';
      }).join('') + '</div>' +
      '<p id="rech-compte" class="c300-modes-compte" role="status" aria-live="polite"></p>' +
      '<div id="rech-liste" class="c300-modes-liste"></div>' +
      '<button class="suggestion" type="button" id="rech-plus">Afficher plus</button> ' +
      '<button class="fermer" type="button" id="rech-fermer">Fermer</button>';
    f.classList.add('ouvert');
    var fond = document.querySelector('#fond'); if (fond) fond.classList.add('ouvert');
    f.scrollTop = 0;
    var input = f.querySelector('#rech-q');
    function suggestions() {
      var rec = recentes();
      var liste = (rec.length ? rec : POPULAIRES).slice(0, 8);
      f.querySelector('#rech-suggestions').innerHTML =
        '<span class="rech-chips-titre">' + (rec.length ? 'Récentes' : 'Populaires') + '</span>' +
        liste.map(function (s) {
          return '<button type="button" class="rech-chip" data-rech-suggestion="' + esc(s) + '">' + esc(s) + '</button>';
        }).join('');
      f.querySelectorAll('[data-rech-suggestion]').forEach(function (b) {
        b.onclick = function () { input.value = b.dataset.rechSuggestion; ui.q = input.value; ui.affiches = 40; rendre(); input.focus(); };
      });
    }
    function rendre() {
      var res = rechercher(ui.index, ui.q, ui.filtre);
      var visibles = res.slice(0, ui.affiches);
      f.querySelector('#rech-compte').textContent = ui.q
        ? res.length + ' résultat' + (res.length > 1 ? 's' : '') + ' pour « ' + ui.q + ' »'
        : res.length + ' expériences, jeux et modes à découvrir';
      f.querySelector('#rech-liste').innerHTML = visibles.length
        ? visibles.map(ligne).join('')
        : '<div class="rech-vide"><span aria-hidden="true">🔎</span><b>Aucun jeu trouvé</b>' +
          '<p>Essaie un mot plus court : quiz, compose, bombe, indices…</p></div>';
      f.querySelector('#rech-plus').style.display = res.length > ui.affiches ? '' : 'none';
      f.querySelectorAll('[data-rech-ouvrir]').forEach(function (b) {
        b.onclick = function () { ouvrirResultat(b.dataset.rechOuvrir); };
      });
      ui._premier = visibles.filter(function (e) { return e.dispo; })[0] || null;
    }
    var timer = null;
    input.addEventListener('input', function () {
      clearTimeout(timer);
      timer = setTimeout(function () { ui.q = input.value; ui.affiches = 40; rendre(); }, 90);
    });
    f.querySelector('#rech-form').addEventListener('submit', function (ev) {
      ev.preventDefault(); ui.q = input.value; rendre();
      if (ui._premier) ouvrirResultat(ui._premier.kind + '|' + ui._premier.id + '|' + (ui._premier.universChoisi || ''));
    });
    f.querySelector('#rech-effacer').onclick = function () {
      input.value = ''; ui.q = ''; ui.affiches = 40; rendre(); input.focus();
    };
    f.querySelectorAll('[data-rech-filtre]').forEach(function (b) {
      b.onclick = function () {
        ui.filtre = b.dataset.rechFiltre; ui.affiches = 40;
        f.querySelectorAll('[data-rech-filtre]').forEach(function (x) {
          x.classList.toggle('actif', x === b); });
        rendre();
      };
    });
    f.querySelector('#rech-plus').onclick = function () { ui.affiches += 40; rendre(); };
    f.querySelector('#rech-fermer').onclick = fermer;
    suggestions(); rendre();
    setTimeout(function () { try { input.focus({ preventScroll: true }); } catch (e) { input.focus(); } }, 60);
  }
  var api = { ouvrir: ouvrir, fermer: fermer, construireIndex: construireIndex,
    rechercher: rechercher, normaliser: norm };
  global.EMOVIE_RECHERCHE = api;
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
})(typeof window !== 'undefined' ? window : globalThis);
