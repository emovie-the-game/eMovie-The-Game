/* eMovie : The Game — base visuelle football & reconnaissance (PROMPT 013).
   Bibliothèque centralisée : chaque ressource porte id, catégorie, entité,
   référence, source, licence, dates, résolution, format, statut.
   Sources responsables : logos football-logos.cc et portraits FUTBIN
   réutilisés d'iFutiball de Dawells, usage fan gratuit non commercial
   assumé par lui, provenance étiquetée, retrait sur demande, aucun
   hotlink, aucune image publique supposée libre. Sans image fiable :
   repli dessiné aux couleurs de l'identité, jamais d'image cassée.
   Transformations non destructives (CSS) : normale, floutée, assombrie,
   silhouette, masquée, zoom, révélation progressive, gris, contraste. */
(function (global) {
  var TJ = global.EMOVIE_TEXTE_JOUEUR || (typeof require !== 'undefined' ? require('./texte-joueur.js') : null);
  function texteJoueur(x) { return TJ ? TJ.nettoyer(x) : x; }
  'use strict';
  var DATA = global.EMOVIE_VISUELS_DATA ||
    (typeof require !== 'undefined' ? require('./visuels-data.js') : null);
  var FOOT = global.QIDUEL_FOOT ||
    (typeof require !== 'undefined' ? require('./football.js') : null);

  function objet(v) { return (v && typeof v === 'object' && !Array.isArray(v)) ? v : {}; }
  function tableau(v) { return Array.isArray(v) ? v : []; }
  function nombre(v, defaut) { var n = Number(v); return Number.isFinite(n) ? n : (defaut || 0); }
  function entier(v, min, max, defaut) {
    return Math.min(max, Math.max(min, Math.floor(nombre(v, defaut)))); }
  function chaine(v, max) { return typeof v === 'string' ? v.slice(0, max || 120) : ''; }
  function rngSain(rng) { var f = typeof rng === 'function' ? rng : Math.random;
    return function () { var x = nombre(f(), 0);
      return Math.min(0.999999, Math.max(0, x - Math.floor(x))); }; }
  function couleurValide(v) {
    return typeof v === 'string' && /^#[0-9a-fA-F]{3,8}$/.test(v.trim()) ? v.trim() : null; }
  var CATEGORIES = {
    joueur: 'Joueurs', club: 'Clubs', selection: 'Sélections nationales',
    competition: 'Compétitions', autre: 'Autres éléments'
  };
  var TRANSFORMATIONS = ['normale', 'floue', 'assombrie', 'silhouette',
    'masquee', 'zoom', 'revelation', 'gris', 'contraste'];
  var LICENCE = 'Usage fan gratuit non commercial assumé par Dawells, retrait sur demande';
  var AJOUT = '2026-12-23';

  function ressource(id, categorie, entiteId, entiteNom, ref, source, resolution) {
    return { id: id, categorie: categorie, entiteId: entiteId, entiteNom: entiteNom,
      reference: ref, source: source, licence: LICENCE, dateAjout: AJOUT,
      dateVerification: AJOUT, resolution: resolution, format: 'WebP',
      statut: 'validee' };
  }

  var RESSOURCES = [];
  tableau(objet(DATA).clubs).forEach(function (c, i) {
    if (!Array.isArray(c) || !chaine(c[0],80)) return;
    RESSOURCES.push(ressource('vis-logo-' + c[0], 'club', c[0], c[1],
      { atlas: 'logos', tuile: i, cols: 8, taille: 64 },
      'football-logos.cc via iFutiball', '64×64'));
  });
  tableau(objet(DATA).joueurs).forEach(function (p, i) {
    if (!Array.isArray(p) || !chaine(p[0],60)) return;
    RESSOURCES.push(ressource('vis-portrait-' + i, 'joueur', 'joueur-' + p[0],
      p[0], { atlas: 'portraits', tuile: i, cols: 16, taille: 64 },
      'CDN FUTBIN (EA FC 27) via iFutiball', '64×64'));
  });
  /* Replis dessinés pour les entités sans image fiable : jamais cassés. */
  if (FOOT) {
    tableau(FOOT.SELECTIONS).forEach(function (s) {
      RESSOURCES.push(ressource('vis-sel-' + s.id, 'selection', s.id, s.nom,
        { repli: 'drapeau-texte', texte: s.nom }, 'Repli dessiné eMovie', 'vectoriel'));
    });
    tableau(FOOT.COMPETITIONS).forEach(function (c) {
      RESSOURCES.push(ressource('vis-comp-' + c.id, 'competition', c.id, c.nom,
        { repli: 'trophee', texte: c.nom }, 'Repli dessiné eMovie', 'vectoriel'));
    });
    tableau(FOOT.MAILLOTS).forEach(function (m) {
      RESSOURCES.push(ressource('vis-' + m.id, 'club', m.id, m.nom,
        { repli: 'maillot', couleur: m.couleurDominante, texte: m.equipe },
        'Repli dessiné eMovie, couleurs classiques', 'vectoriel'));
    });
    tableau(FOOT.STADES).forEach(function (s) {
      RESSOURCES.push(ressource('vis-' + s.id, 'autre', s.id, s.nom,
        { repli: 'stade', texte: s.nom }, 'Repli dessiné eMovie', 'vectoriel'));
    });
    tableau(FOOT.ENTRAINEURS).slice(0, 64).forEach(function (e) {
      RESSOURCES.push(ressource('vis-' + e.id, 'autre', e.id, e.nom,
        { repli: 'initiales', texte: e.nom }, 'Repli dessiné eMovie', 'vectoriel'));
    });
  }

  /* --- Registre : anti-doublon, jamais mauvaise entité, admin locale --- */
  var etats = {};
  function reparerEtats(brut) {
    var out = {};
    Object.entries(objet(brut)).slice(0, 5000).forEach(function (entree) {
      if (!chaine(entree[0],140)) return;
      var e = objet(entree[1]);
      out[chaine(entree[0],140)] = {
        signalee: Math.max(0, entier(e.signalee,0,1000000,0)),
        desactivee: e.desactivee === true,
        statut: chaine(e.statut,40) || undefined };
    });
    return out;
  }
  (function chargerEtats() {
    var brut = null;
    try { brut = global.localStorage
      && global.localStorage.getItem('emovie-visuels-etats'); } catch (e) {}
    if (!brut) return;
    try { var lu = JSON.parse(brut);
      if (!lu || typeof lu !== 'object' || Array.isArray(lu)) throw new Error('forme');
      etats = reparerEtats(lu);
    } catch (e) {
      try { if (global.localStorage)
        global.localStorage.setItem('emovie-visuels-etats:quarantaine', brut); } catch (e2) {}
      etats = {};
    }
  })();
  function sauverEtats() {
    etats = reparerEtats(etats);
    try { if (global.localStorage)
      global.localStorage.setItem('emovie-visuels-etats', JSON.stringify(etats));
      return true; } catch (e) { return false; }
  }
  function validerRegistre(liste) {
    var vus = {}, erreurs = [];
    tableau(liste || RESSOURCES).forEach(function (rBrut) {
      var r = objet(rBrut);
      if (!chaine(r.id,140)) { erreurs.push('id manquant'); return; }
      if (vus[r.id]) erreurs.push('doublon ' + r.id);
      vus[r.id] = 1;
      if (!CATEGORIES[r.categorie]) erreurs.push('catégorie inconnue ' + r.id);
      if (!chaine(r.entiteId,140) || !chaine(r.entiteNom,120))
        erreurs.push('entité manquante ' + r.id);
      if (!chaine(r.source,200) || !chaine(r.licence,200))
        erreurs.push('provenance manquante ' + r.id);
      if (objet(r.reference).atlas &&
          ['logos', 'portraits'].indexOf(objet(r.reference).atlas) < 0)
        erreurs.push('atlas inconnu ' + r.id);
    });
    return erreurs;
  }
  function parEntite(entiteId) {
    return RESSOURCES.filter(function (r) { return r.entiteId === entiteId; });
  }
  function utilisables(categorie) {
    etats = reparerEtats(etats);
    return RESSOURCES.filter(function (r) {
      return (!categorie || r.categorie === categorie) &&
        objet(r.reference).atlas && !(etats[r.id] && etats[r.id].desactivee);
    });
  }
  function etatAdmin(id) {
    if (!chaine(id,140) || !RESSOURCES.some(function (r) { return r.id === id; }))
      return null;
    etats = reparerEtats(etats);
    etats[id] = etats[id] || { signalee: 0, desactivee: false };
    return etats[id];
  }
  var admin = {
    liste: function () { etats = reparerEtats(etats);
      return RESSOURCES.map(function (r) {
        return Object.assign({}, r, etats[r.id] || {}); }); },
    signaler: function (id) { var e = etatAdmin(id); if (!e) return 0;
      e.signalee = Math.max(0, entier(e.signalee,0,1000000,0)) + 1; sauverEtats();
      return e.signalee; },
    desactiver: function (id, oui) { var e = etatAdmin(id); if (!e) return false;
      e.desactivee = oui === true; sauverEtats(); return true; },
    valider: function (id) { var e = etatAdmin(id); if (!e) return false;
      e.statut = 'validee'; e.signalee = 0; sauverEtats(); return true; },
    manquantes: function () {
      if (!FOOT) return [];
      var avec = {}; RESSOURCES.forEach(function (r) {
        if (objet(r.reference).atlas) avec[r.entiteId] = 1; });
      return tableau(FOOT.CLUBS).filter(function (c) { return c && !avec[c.id]; })
        .map(function (c) { return c.nom; });
    },
    fileVerification: function () { etats = reparerEtats(etats);
      return RESSOURCES.filter(function (r) {
        return etats[r.id] && etats[r.id].signalee > 0; }); }
  };

  /* --- Transformations non destructives, difficulté bornée jouable --- */
  function styleTransformation(nom, niveau) {
    var n = entier(niveau, 1, 5, 3);
    switch (nom) {
      case 'floue': return { filtre: 'blur(' + (2 + n * 2) + 'px)' };
      case 'assombrie': return { filtre: 'brightness(' + (0.75 - n * 0.08) + ')' };
      case 'silhouette': return { filtre: 'brightness(0) contrast(1.2)' };
      case 'gris': return { filtre: 'grayscale(1)' };
      case 'contraste': return { filtre: 'contrast(' + (1 + n * 0.25) + ') saturate(0.6)' };
      case 'zoom': return { filtre: 'none', echelle: 1.6 + n * 0.35 };
      case 'masquee': return { filtre: 'none', masque: 30 + n * 10 };
      case 'revelation': return { filtre: 'blur(' + (10 - n) + 'px)', revelation: true };
      default: return { filtre: 'none' };
    }
  }

  /* --- Génération de manches visuelles, mêmes ressources pour tous --- */
  function melanger(a, rngBrut) { a = tableau(a).slice(); var rng = rngSain(rngBrut);
    for (var i = a.length - 1; i > 0; i--) {
      var j = Math.floor(rng() * (i + 1)); var t = a[i]; a[i] = a[j]; a[j] = t; }
    return a; }
  var MODES = {
    'reconnais-club': { label: 'Reconnais le club', categorie: 'club' },
    'qui-est-ce': { label: 'Qui est ce joueur ?', categorie: 'joueur' },
    'devine-maillot': { label: 'Devine le maillot', categorie: 'maillot' },
    'memoire-visuelle': { label: 'Mémoire visuelle', categorie: 'club' }
  };
  function genererManche(mode, niveauBrut, rngBrut, excluesBrut) {
    var rng = rngSain(rngBrut), exclues = objet(excluesBrut);
    var niveau = entier(niveauBrut, 1, 5, 3);
    if (!MODES[mode]) mode = 'reconnais-club';
    var pool;
    if (mode === 'devine-maillot')
      pool = RESSOURCES.filter(function (r) { return objet(r.reference).repli === 'maillot'; });
    else pool = utilisables(MODES[mode].categorie);
    pool = pool.filter(function (r) { return !exclues[r.id]; });
    if (pool.length < 4) return null;
    var cible = pool[Math.floor(rng() * pool.length)];
    var autres = melanger(pool.filter(function (r) {
      return r.entiteNom !== cible.entiteNom; }), rng).slice(0, 3);
    var transfo = ['floue', 'masquee', 'zoom', 'silhouette', 'gris', 'revelation']
      [Math.floor(rng() * 6)];
    return { mode: mode, ressource: cible, reponse: cible.entiteNom,
      propositions: melanger([cible.entiteNom].concat(
        autres.map(function (r) { return r.entiteNom; })), rng),
      transformation: mode === 'devine-maillot' ? 'normale' : transfo,
      niveau: niveau, source: cible.source, licence: cible.licence };
  }
  function genererPartie(nb, niveau, rngBrut) {
    var rng = rngSain(rngBrut);
    var modes = Object.keys(MODES), exclues = {}, manches = [];
    for (var i = 0; i < entier(nb, 0, 100, 5); i++) {
      var m = genererManche(modes[i % modes.length], niveau, rng, exclues);
      if (!m) break;
      exclues[m.ressource.id] = 1; manches.push(m);
    }
    return manches;
  }
  function pointsManche(revelations, correct) {
    if (!correct) return 0;
    return Math.max(20, 100 - entier(revelations,0,100,0) * 25);
  }

  /* --- Affichage navigateur : atlas Blob, jamais variable CSS géante --- */
  var urls = {};
  function urlAtlas(nom, suite) {
    if (typeof suite !== 'function') return;
    if (nom !== 'logos' && nom !== 'portraits') return;
    if (urls[nom]) { suite(urls[nom]); return; }
    var b64 = nom === 'logos' ? objet(DATA).logosAtlas : objet(DATA).portraitsAtlas;
    if (typeof b64 !== 'string' || !b64) return;
    var bin = atob(b64), octets = new Uint8Array(bin.length);
    for (var i = 0; i < bin.length; i++) octets[i] = bin.charCodeAt(i);
    urls[nom] = URL.createObjectURL(new Blob([octets], { type: 'image/webp' }));
    suite(urls[nom]);
  }
  function esc(s) { return String(s == null ? '' : s)
    .replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;',
      '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  function htmlRessource(rBrut, transformation, niveau, tailleBrut) {
    var r = objet(rBrut), ref = objet(r.reference);
    var taille = entier(tailleBrut, 16, 1000, 180);
    var st = styleTransformation(chaine(transformation,30) || 'normale', niveau);
    if (ref.atlas === 'logos' || ref.atlas === 'portraits') {
      var cols = entier(ref.cols, 1, 64, 8), tuile = Math.max(0, entier(ref.tuile,0,100000,0));
      var x = (tuile % cols), y = Math.floor(tuile / cols);
      var fond = 'background-size:' + (cols * 100) + '% auto;' +
        'background-position:' + (cols > 1 ? (x * 100 / (cols - 1)) : 0) + '% ' +
        (y * 100 / Math.max(1, Math.ceil((ref.atlas === 'logos' ? tableau(objet(DATA).clubs).length : 145) / cols) - 1)) + '%;';
      return '<div class="vis-cadre" style="width:' + taille + 'px;height:' + taille +
        'px" role="img" aria-label="Image à reconnaître">' +
        '<div class="vis-img" data-atlas="' + esc(ref.atlas) + '" style="' + fond +
        'filter:' + st.filtre + ';transform:scale(' + nombre(st.echelle,1) + ')"></div>' +
        (st.masque ? '<div class="vis-masque" style="height:' + entier(st.masque,0,100,0) + '%"></div>' : '') +
        '</div>';
    }
    var initiale = esc((chaine(ref.texte,60).trim() || '?').charAt(0).toUpperCase());
    return '<div class="vis-cadre vis-repli" style="width:' + taille + 'px;height:' + taille +
      'px;background:' + (couleurValide(ref.couleur) || '#1F1F1F') + '" role="img" ' +
      'aria-label="Visuel de remplacement"><span>' + initiale + '</span></div>';
  }
  function peindre(zone) {
    (zone || document).querySelectorAll('.vis-img[data-atlas]').forEach(function (el) {
      urlAtlas(el.dataset.atlas, function (u) {
        el.style.backgroundImage = 'url(' + u + ')'; });
    });
  }

  function joueursLocaux() {
    try { var n = JSON.parse(global.localStorage.getItem('qiduel-joueurs-locaux') || '[]');
      if (!Array.isArray(n)) return ['Joueur 1', 'Joueur 2'];
      var vus = {}, out = [];
      n.forEach(function (x) { if (typeof x !== 'string') return;
        var nom = x.trim().slice(0, 20), cle = nom.toLowerCase();
        if (nom && !vus[cle]) { vus[cle] = 1; out.push(nom); } });
      return out.length ? out : ['Joueur 1', 'Joueur 2'];
    } catch (e) { return ['Joueur 1', 'Joueur 2']; }
  }
  var partie = null;
  var botsLobbyVisuels = [], botTimerVisuels = null, botGenVisuels = 0;
  function annulerBotVisuels() {
    botGenVisuels++; clearTimeout(botTimerVisuels); botTimerVisuels = null;
  }
  /* Spark natif visuel : choix selon précision, révélations payées
     seulement quand il hésite (Dieu répond sur l'image floue). */
  function actionSuperIVisuels(m, niveauBot, rng) {
    var BOT = global.EMOVIE_BOT_SUPERI || null;
    var hasard = typeof rng === 'function' ? rng : Math.random;
    var sait = BOT ? BOT.sait(niveauBot, hasard) : hasard() < 0.68;
    var propositions = tableau(m && m.propositions);
    var idxBon = propositions.indexOf(m && m.reponse);
    if (idxBon < 0) idxBon = 0;
    var revelations = sait ? 0
      : niveauBot === 'normal' ? 2 : niveauBot === 'expert' ? 1 : 0;
    /* Les révélations payées améliorent vraiment la croyance. */
    var idx = BOT ? BOT.choisir(niveauBot, propositions.length, idxBon,
      hasard, { graine: 'visuels-bot', cle: String(m && m.reponse),
        biais: revelations * 0.12 })
      : (sait ? idxBon : Math.floor(hasard() * propositions.length));
    return { valeur: propositions[idx], revelations: revelations };
  }
  function htmlAjoutBotVisuels() {
    var BOT = global.EMOVIE_BOT_SUPERI;
    if (!BOT) return '';
    var niveauBot = BOT.choixNiveau();
    return '<div class="superi-ajout">' +
      '<button class="suggestion" type="button" id="vis-ajouter-bot">' +
      '🤖 Ajouter Spark</button>' +
      '<button class="suggestion" type="button" id="vis-ajouter-bot-werd">' +
      (window.EMOVIE_PHOTO && EMOVIE_PHOTO.imgWerd ? EMOVIE_PHOTO.imgWerd() : '🕶️') + ' Ajouter Werd</button>' +
      '<div class="rech-chips" role="group" aria-label="Niveau des bots">' +
      Object.keys(BOT.NIVEAUX).map(function (id) {
        var n = BOT.NIVEAUX[id];
        return '<button class="rech-chip' + (niveauBot === id ? ' actif' : '') +
          '" type="button" data-vis-niveau-bot="' + id + '">' +
          n.icone + ' ' + n.nom + '</button>';
      }).join('') + '</div>' +
      '<p class="partie-note" id="vis-bots-liste"></p></div>';
  }
  function majBotsVisuels(f) {
    var zone = f.querySelector('#vis-bots-liste');
    if (!zone) return;
    var BOT = global.EMOVIE_BOT_SUPERI;
    zone.innerHTML = botsLobbyVisuels.length
      ? botsLobbyVisuels.map(function (b, i) {
          var n = BOT && BOT.NIVEAUX[b.niveau];
          return '🤖 ' + esc(b.nom) + (n ? ' ' + n.icone + ' ' + n.nom : '') +
            ' <button class="suggestion" type="button" data-vis-retirer-bot="' +
            i + '" aria-label="Retirer ' + esc(b.nom) + '">✕</button>';
        }).join(' · ')
      : 'Spark et Werd jouent tout seuls à son tour.';
    zone.querySelectorAll('[data-vis-retirer-bot]').forEach(function (b) {
      b.onclick = function () {
        botsLobbyVisuels.splice(Number(b.dataset.visRetirerBot), 1);
        majBotsVisuels(f);
      };
    });
  }
  function brancherBotsVisuels(f) {
    var BOT = global.EMOVIE_BOT_SUPERI;
    if (!BOT) return;
    majBotsVisuels(f);
    f.querySelectorAll('[data-vis-niveau-bot]').forEach(function (b) {
      b.onclick = function () {
        BOT.sauverNiveau(b.dataset.visNiveauBot);
        botsLobbyVisuels.forEach(function (bot) {
          bot.niveau = b.dataset.visNiveauBot; });
        f.querySelectorAll('[data-vis-niveau-bot]').forEach(function (x) {
          x.classList.toggle('actif', x === b); });
        majBotsVisuels(f);
      };
    });
    var ajouterBot = function (base) {
      var pris = joueursLocaux().concat(botsLobbyVisuels.map(function (b) {
        return b.nom; }));
      if (pris.length >= 12) return;
      var nom = BOT.nomLibre(base, pris);
      botsLobbyVisuels.push({ nom: nom, niveau: BOT.choixNiveau() });
      majBotsVisuels(f);
    };
    var btn = f.querySelector('#vis-ajouter-bot');
    if (btn) btn.onclick = function () { ajouterBot('Spark'); };
    var btnW = f.querySelector('#vis-ajouter-bot-werd');
    if (btnW) btnW.onclick = function () { ajouterBot('Werd'); };
  }
  function ouvrir() {
    var f = document.querySelector('#feuille-visuels');
    if (!f) { f = document.createElement('section');
      f.className = 'feuille feuille-large'; f.id = 'feuille-visuels';
      document.body.appendChild(f); }
    f.classList.add('ouvert');
    var fond = document.querySelector('#fond'); if (fond) fond.classList.add('ouvert');
    ecranConfig(f);
  }
  function fermer(f) { annulerBotVisuels(); f.classList.remove('ouvert');
    var fond = document.querySelector('#fond'); if (fond) fond.classList.remove('ouvert'); }
  function ecranConfig(f) {
    annulerBotVisuels();
    var nbLogos = utilisables('club').length, nbPort = utilisables('joueur').length;
    f.innerHTML = '<h2>👁️ Reconnaissance visuelle foot</h2>' +
      '<p>' + RESSOURCES.length + ' ressources référencées : ' + nbLogos +
      ' logos de clubs, ' + nbPort + ' portraits de joueurs, sélections, ' +
      'compétitions, maillots et stades en replis dessinés.</p>' +
      '<div class="filtres"><label>Difficulté<select id="vis-diff">' +
      [1, 2, 3, 4, 5].map(function (n) {
        return '<option value="' + n + '"' + (n === 3 ? ' selected' : '') +
          '>Niveau ' + n + '</option>'; }).join('') + '</select></label></div>' +
      '<p>Joueurs : ' + joueursLocaux().map(esc).join(', ') +
      ' (modifiables via Mode local). 5 manches : club, joueur, maillot, ' +
      'mémoire, club. Révélation progressive payée en points.</p>' +
      htmlAjoutBotVisuels() +
      '<button class="btn btn-local" type="button" id="vis-jouer">Jouer 5 manches visuelles</button> ' +
      '<button class="suggestion" type="button" id="vis-galerie">Galerie</button> ' +
      '<button class="suggestion" type="button" id="vis-admin">Administration</button>' +
      '<div id="vis-zone"></div><button class="fermer" type="button" id="vis-fermer">Fermer</button>';
    f.querySelector('#vis-fermer').onclick = function () { fermer(f); };
    brancherBotsVisuels(f);
    f.querySelector('#vis-jouer').onclick = function () {
      var joueursPartie = joueursLocaux().map(function (n) {
        return { nom: n, score: 0 }; });
      botsLobbyVisuels.forEach(function (b) {
        var nomBot = b.nom;
        while (joueursPartie.some(function (j) { return j.nom === nomBot; }))
          nomBot = nomBot + ' 🤖';
        b.nom = nomBot;
        joueursPartie.push({ nom: nomBot, score: 0, botNiveau: b.niveau });
      });
      partie = { manches: genererPartie(5, +f.querySelector('#vis-diff').value),
        manche: 0, joueurs: joueursPartie };
      ecranManche(f);
    };
    f.querySelector('#vis-galerie').onclick = function () { ecranGalerie(f); };
    f.querySelector('#vis-admin').onclick = function () { ecranAdmin(f); };
  }
  function ecranGalerie(f) {
    var zone = f.querySelector('#vis-zone');
    var clubs = utilisables('club').slice(0, 24);
    zone.innerHTML = '<h3>Galerie logos (24 premiers)</h3><div class="vis-grille">' +
      clubs.map(function (r) {
        return '<figure>' + htmlRessource(r, 'normale', 1, 72) +
          '<figcaption>' + esc(r.entiteNom) + '</figcaption></figure>'; }).join('') +
      '</div>';
    peindre(zone);
  }
  function ecranAdmin(f) {
    var zone = f.querySelector('#vis-zone');
    var erreurs = validerRegistre();
    zone.innerHTML = '<h3>Administration visuelle locale</h3>' +
      '<p>' + RESSOURCES.length + ' ressources · erreurs registre : ' +
      (erreurs.length ? esc(erreurs.join(', ')) : 'aucune') +
      ' · file de vérification : ' + admin.fileVerification().length +
      ' · clubs sans logo : ' + (admin.manquantes().join(', ') || 'aucun') + '</p>' +
      admin.liste().slice(0, 20).map(function (r) {
        return '<div class="foot-champ"><span>' + esc(CATEGORIES[r.categorie]) +
          ' · ' + esc(r.source) + (r.desactivee ? ' · désactivée' : '') +
          (r.signalee ? ' · signalée ×' + entier(r.signalee,0,1000000,0) : '') + '</span><b>' +
          esc(r.entiteNom) + '</b><span>' +
          '<button class="suggestion" type="button" data-sig="' + r.id + '">Signaler</button>' +
          '<button class="suggestion" type="button" data-tog="' + r.id + '">' +
          (r.desactivee ? 'Réactiver' : 'Désactiver') + '</button>' +
          '<button class="suggestion" type="button" data-val="' + r.id + '">Valider</button>' +
          '</span></div>'; }).join('');
    zone.querySelectorAll('[data-sig]').forEach(function (b) {
      b.onclick = function () { admin.signaler(b.dataset.sig); ecranAdmin(f); }; });
    zone.querySelectorAll('[data-tog]').forEach(function (b) {
      b.onclick = function () {
        var r = admin.liste().find(function (x) { return x.id === b.dataset.tog; });
        admin.desactiver(b.dataset.tog, !(r && r.desactivee)); ecranAdmin(f); }; });
    zone.querySelectorAll('[data-val]').forEach(function (b) {
      b.onclick = function () { admin.valider(b.dataset.val); ecranAdmin(f); }; });
  }
  function ecranManche(f) {
    if (!partie || partie.manche >= partie.manches.length) return ecranFin(f);
    var m = partie.manches[partie.manche];
    var joueur = partie.joueurs[partie.manche % partie.joueurs.length];
    var revelations = 0, repondu = false;
    function rendre() {
      var transfo = revelations >= 3 ? 'normale' :
        (revelations === 2 ? 'gris' : m.transformation);
      f.innerHTML = '<p>Manche ' + (partie.manche + 1) + '/' + partie.manches.length +
        ' · 📱 Au tour de <b>' + esc(joueur.nom) + '</b> · ' +
        esc(objet(MODES[m.mode]).label || m.mode) + ' · difficulté ' + entier(m.niveau,1,5,3) + '</p>' +
        '<div class="vis-centre">' + htmlRessource(m.ressource, transfo, m.niveau, 200) + '</div>' +
        '<div class="foot-meca">' + tableau(m.propositions).map(function (p) {
          return '<button class="suggestion" type="button" data-prop="' + esc(p) +
            '">' + esc(p) + '</button>'; }).join('') + '</div>' +
        (revelations < 3 ? '<button class="suggestion" type="button" id="vis-reveler">' +
          'Révéler un peu plus (−25 pts)</button> ' : '') +
        '<button class="suggestion" type="button" id="vis-passer">Passer</button>' +
        '<div class="scores-partie">' + partie.joueurs.map(function (j) {
          return '<span>' + esc(j.nom) + ' · ' + nombre(j.score) + ' pts</span>'; }).join('') + '</div>' +
        '<button class="fermer" type="button" id="vis-fermer">Quitter la partie</button>';
      peindre(f);
      f.querySelector('#vis-fermer').onclick = function () { fermer(f); };
      var br = f.querySelector('#vis-reveler');
      if (br) br.onclick = function () { revelations++; rendre(); };
      f.querySelectorAll('[data-prop]').forEach(function (b) {
        b.onclick = function () { repondre(b.dataset.prop); }; });
      f.querySelector('#vis-passer').onclick = function () { repondre(null); };
    }
    function repondre(valeur) {
      if (repondu) return; repondu = true;
      var correct = valeur === m.reponse;
      var pts = pointsManche(revelations, correct);
      joueur.score = nombre(joueur.score) + pts;
      f.innerHTML = '<h3 role="status">' + (correct ? '✓ Correct, +' + pts + ' pts'
        : valeur ? '✕ Faux' : '⏭ Manche passée') + '</h3>' +
        '<div class="vis-centre">' + htmlRessource(m.ressource, 'normale', 1, 160) + '</div>' +
        '<p>Réponse : <b>' + esc(m.reponse) + '</b></p>' +
        '<button class="btn btn-local" type="button" id="vis-suite">Manche suivante</button>' +
        '<button class="fermer" type="button" id="vis-fermer">Quitter la partie</button>';
      f.querySelector('#vis-fermer').onclick = function () { fermer(f); };
      peindre(f);
      var suiteFaite = false;
      var suite = function () {
        if (suiteFaite) return; suiteFaite = true;
        annulerBotVisuels(); partie.manche++; ecranManche(f); };
      f.querySelector('#vis-suite').onclick = suite;
      if (joueur.botNiveau) {
        var genSuite = ++botGenVisuels;
        botTimerVisuels = setTimeout(function () {
          if (genSuite === botGenVisuels) suite();
        }, 1400);
      }
    }
    if (joueur.botNiveau) {
      var BOT = global.EMOVIE_BOT_SUPERI;
      var nBot = BOT && BOT.NIVEAUX[joueur.botNiveau];
      f.innerHTML = '<p>Manche ' + (partie.manche + 1) + '/' +
        partie.manches.length + ' · 🤖 ' + esc(joueur.nom) +
        (nBot ? ' ' + nBot.icone + ' ' + nBot.nom : '') + ' · ' +
        esc(objet(MODES[m.mode]).label || m.mode) + '</p>' +
        '<h3>' + esc(joueur.nom) + ' regarde l’image…</h3>' +
        '<div class="scores-partie">' + partie.joueurs.map(function (j) {
          return '<span>' + esc(j.nom) + ' · ' + nombre(j.score) +
            ' pts</span>'; }).join('') + '</div>' +
        '<button class="fermer" type="button" id="vis-fermer">Quitter la partie</button>';
      f.querySelector('#vis-fermer').onclick = function () { fermer(f); };
      var genBot = ++botGenVisuels, mancheBot = partie.manche;
      botTimerVisuels = setTimeout(function () {
        if (genBot !== botGenVisuels || !partie ||
            partie.manche !== mancheBot) return;
        var BVS = global.EMOVIE_BOT_SUPERI;
        var action = BVS && BVS.avecBot ? BVS.avecBot(joueur.nom, function () {
          return actionSuperIVisuels(m, joueur.botNiveau);
        }) : actionSuperIVisuels(m, joueur.botNiveau);
        revelations = action.revelations || 0;
        repondre(action.valeur);
      }, BOT ? BOT.delai(joueur.botNiveau) : 900);
      return;
    }
    rendre();
  }
  function ecranFin(f) {
    if (!partie || !tableau(partie.joueurs).length) return ecranConfig(f);
    var classement = partie.joueurs.slice()
      .sort(function (a, b) { return nombre(b.score) - nombre(a.score); });
    f.innerHTML = '<h2>🏆 Résultats reconnaissance visuelle</h2>' +
      '<ol class="classement-partie">' + classement.map(function (j, i) {
        return '<li><span>' + (i + 1) + '. ' + esc(j.nom) + '</span><b>' +
          nombre(j.score) + ' pts</b></li>'; }).join('') + '</ol>' +
      '<button class="btn btn-local" type="button" id="vis-rejouer">Rejouer</button> ' +
      '<button class="fermer" type="button" id="vis-fermer">Fermer</button>';
    f.querySelector('#vis-rejouer').onclick = function () { ecranConfig(f); };
    f.querySelector('#vis-fermer').onclick = function () { fermer(f); };
  }

  var api = { CATEGORIES: CATEGORIES, TRANSFORMATIONS: TRANSFORMATIONS,
    RESSOURCES: RESSOURCES, MODES: MODES, validerRegistre: validerRegistre,
    parEntite: parEntite, utilisables: utilisables, admin: admin,
    styleTransformation: styleTransformation, genererManche: genererManche,
    genererPartie: genererPartie, pointsManche: pointsManche,
    htmlRessource: htmlRessource, ouvrir: ouvrir, _reparerEtats: reparerEtats,
    actionSuperI: actionSuperIVisuels };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  global.EMOVIE_VISUELS = api;
})(typeof window !== 'undefined' ? window : globalThis);
