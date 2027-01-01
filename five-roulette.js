'use strict';
/* eMovie — Five Roulette 🎰 : duel 2 joueurs, 5 manches.
   La roulette tire pays × club de référence (ou pays × ligue en
   Draft Libre) ; chacun choisit un joueur compatible en secret.
   Même joueur des deux côtés = brûlé, re-choix en 10 s.
   Local passe-téléphone, solo contre Spark/Werd, salon en ligne
   (serveur arbitre, choix secret jamais envoyé à l'adversaire).
   Logique pure partagée : five-roulette-logic.js (module lazy). */
(function (global) {
  var L = null;
  var ecran = null, contenu = null;
  var local = null; // {salon, mode, bot, niveau, gate, acteur, credite, debut, timer}
  var setup = { variante: 'draft', mode: 'local', chronoSec: 30,
    bot: 'spark', niveau: 'normal' };

  var DRAPEAUX = {
    'Afrique du Sud': '🇿🇦', 'Algérie': '🇩🇿', 'Allemagne': '🇩🇪',
    'Angleterre': '🏴󐁧󐁢󐁥󐁮󐁧󐁿', 'Angola': '🇦🇴', 'Arabie saoudite': '🇸🇦',
    'Argentine': '🇦🇷', 'Argentine / Espagne': '🇦🇷', 'Argentine / Italie': '🇦🇷',
    'Arménie': '🇦🇲', 'Australie': '🇦🇺', 'Autriche': '🇦🇹', 'Belgique': '🇧🇪',
    'Bolivie': '🇧🇴', 'Bosnie-Herzégovine': '🇧🇦', 'Brésil': '🇧🇷',
    'Bulgarie': '🇧🇬', 'Burkina Faso': '🇧🇫', 'Cameroun': '🇨🇲',
    'Canada': '🇨🇦', 'Cap-Vert': '🇨🇻', 'Chili': '🇨🇱', 'Chine': '🇨🇳',
    'Colombie': '🇨🇴', 'Corée du Nord': '🇰🇵', 'Corée du Sud': '🇰🇷',
    'Costa Rica': '🇨🇷', 'Croatie': '🇭🇷', 'Cuba': '🇨🇺', 'Curaçao': '🇨🇼',
    'Côte d’Ivoire': '🇨🇮', "Côte d'Ivoire": '🇨🇮', 'Danemark': '🇩🇰',
    'Espagne': '🇪🇸', 'Finlande': '🇫🇮', 'France': '🇫🇷', 'Gabon': '🇬🇦',
    'Ghana': '🇬🇭', 'Grèce': '🇬🇷', 'Guatemala': '🇬🇹', 'Guinée': '🇬🇳',
    'Géorgie': '🇬🇪', 'Haïti': '🇭🇹', 'Honduras': '🇭🇳', 'Hongrie': '🇭🇺',
    'Indonésie': '🇮🇩', 'Irak': '🇮🇶', 'Iran': '🇮🇷', 'Irlande': '🇮🇪',
    'Irlande du Nord': '🏴󐁧󐁢󐁮󐁩󐁲󐁿', 'Islande': '🇮🇸', 'Israël': '🇮🇱',
    'Italie': '🇮🇹', 'Jamaïque': '🇯🇲', 'Japon': '🇯🇵', 'Jordanie': '🇯🇴',
    'Kenya': '🇰🇪', 'Koweït': '🇰🇼', 'Liberia': '🇱🇷',
    'Macédoine du Nord': '🇲🇰', 'Mali': '🇲🇱', 'Maroc': '🇲🇦',
    'Mexique': '🇲🇽', 'Monténégro': '🇲🇪', 'Mozambique': '🇲🇿',
    'Nigeria': '🇳🇬', 'Nigéria': '🇳🇬', 'Norvège': '🇳🇴',
    'Nouvelle-Zélande': '🇳🇿', 'Ouzbékistan': '🇺🇿', 'Panama': '🇵🇦',
    'Paraguay': '🇵🇾', 'Pays de Galles': '🏴󐁧󐁢󐁷󐁬󐁳󐁿', 'Pays-Bas': '🇳🇱',
    'Pologne': '🇵🇱', 'Portugal': '🇵🇹', 'Pérou': '🇵🇪', 'Qatar': '🇶🇦',
    'RD Congo': '🇨🇩', 'République démocratique du Congo': '🇨🇩',
    'Roumanie': '🇷🇴', 'Russie': '🇷🇺', 'Salvador': '🇸🇻', 'Serbie': '🇷🇸',
    'Slovaquie': '🇸🇰', 'Slovénie': '🇸🇮', 'Suisse': '🇨🇭', 'Suède': '🇸🇪',
    'Sénégal': '🇸🇳', 'Tchécoslovaquie': '🇨🇿', 'Tchéquie': '🇨🇿',
    'Togo': '🇹🇬', 'Trinité-et-Tobago': '🇹🇹', 'Tunisie': '🇹🇳',
    'Turquie': '🇹🇷', 'URSS': '🏳️', 'URSS / Ukraine': '🇺🇦',
    'Ukraine': '🇺🇦', 'Uruguay': '🇺🇾', 'Zambie': '🇿🇲', 'Zimbabwe': '🇿🇼',
    'Écosse': '🏴󐁧󐁢󐁳󐁣󐁴󐁿', 'Égypte': '🇪🇬', 'Émirats arabes unis': '🇦🇪',
    'Équateur': '🇪🇨', 'États-Unis': '🇺🇸',
  };
  var drapeau = function (pays) { return DRAPEAUX[pays] || '🌍'; };

  function esc(s) {
    return String(s == null ? '' : s).replace(/[&<>"]/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c];
    });
  }
  function version() {
    if (typeof document === 'undefined') return '';
    var m = document.querySelector('meta[name="emovie-version"]');
    return m ? m.getAttribute('content').replace(/^v/, '') : '';
  }
  function charger() {
    if (L) return Promise.resolve(L);
    var v = version();
    return import('./five-roulette-logic.js' + (v ? '?v=' + v : ''))
      .then(function (m) { L = m; return m; });
  }
  function montrer(html) {
    ecran = document.getElementById('ecran-partie');
    contenu = document.getElementById('partie-contenu');
    if (!ecran || !contenu) return;
    contenu.innerHTML = html;
    ecran.classList.add('ouvert');
  }
  function fermer() {
    if (local && local.timer) clearInterval(local.timer);
    local = null;
    if (ecran) ecran.classList.remove('ouvert');
  }
  function son(type, id) {
    try {
      if (global.EMOVIE_AUDIO) global.EMOVIE_AUDIO.evenement(type, { id: id });
    } catch (e) { /* jamais bloquant */ }
  }
  function animationsReduites() {
    try {
      return global.matchMedia('(prefers-reduced-motion: reduce)').matches ||
        global.localStorage.getItem('qiduel-anim-reduites') === 'oui';
    } catch (e) { return false; }
  }
  function nomsLocaux() {
    try {
      var n = JSON.parse(localStorage.getItem('qiduel-joueurs-locaux') || '[]');
      if (Array.isArray(n) && n.length) return n.slice(0, 2);
    } catch (e) { /* défaut */ }
    return ['Joueur 1', 'Joueur 2'];
  }

  /* ---------- Bot : lit seulement la vue du bot ---------- */
  function choisirBot(vue, niveau, rng) {
    if (!L || !vue || !vue.combo) return 'passe';
    var exclus = (vue.utilises || []).concat(vue.brules || []);
    var cand = L.candidats(vue.combo, vue.config.variante, exclus);
    if (!cand.length) return 'passe';
    var valeur = function (j) {
      return L.valeurJoueur(j, vue.config.variante) || 0;
    };
    var B = global.EMOVIE_BOT_SUPERI;
    var choix = null;
    if (B && B.cerveau && B.cerveau.meilleur)
      choix = B.cerveau.meilleur(niveau, cand, valeur, rng || Math.random);
    if (!choix) {
      var bruit = niveau === 'dieu' ? 2 : niveau === 'expert' ? 8 : 18;
      choix = cand.slice().sort(function (a, b) {
        return (valeur(b) + (rng || Math.random)() * bruit) -
          (valeur(a) + (rng || Math.random)() * bruit);
      })[0];
    }
    return choix ? choix.id : 'passe';
  }

  /* ---------- Setup ---------- */
  function ouvrir() {
    charger().then(ecranSetup).catch(function () {
      if (global.toast) global.toast('Impossible de charger Five Roulette. Réessaie.');
    });
  }
  function ecranSetup() {
    var noms = nomsLocaux();
    var BOT = global.EMOVIE_BOT_SUPERI;
    if (BOT && BOT.choixNiveau) setup.niveau = BOT.choixNiveau();
    var variantes = L.VARIANTES_FIVE.map(function (v) {
      return '<button type="button" class="fr-variante' +
        (setup.variante === v.id ? ' actif' : '') +
        (v.bientot ? ' bientot' : '') + '" data-fr-variante="' + v.id + '"' +
        (v.bientot ? ' disabled aria-disabled="true"' : '') +
        ' aria-pressed="' + (setup.variante === v.id) + '">' +
        '<span class="fr-variante-ic" aria-hidden="true">' + v.icone + '</span>' +
        '<span><b>' + esc(v.nom) + (v.bientot ? ' · Bientôt' : '') + '</b>' +
        '<small>' + esc(v.regle) + '</small></span></button>';
    }).join('');
    var modes = [['local', '📱 Même téléphone'],
      ['solo', '🤖 Contre Spark / Werd'], ['online', '🌐 Salon en ligne']]
      .map(function (m) {
        return '<button type="button" class="rech-chip' +
          (setup.mode === m[0] ? ' actif' : '') + '" data-fr-mode="' + m[0] +
          '" aria-pressed="' + (setup.mode === m[0]) + '">' + m[1] + '</button>';
      }).join('');
    var chronos = [15, 30, 45, 60].map(function (s) {
      return '<button type="button" class="rech-chip' +
        (setup.chronoSec === s ? ' actif' : '') + '" data-fr-chrono="' + s +
        '" aria-pressed="' + (setup.chronoSec === s) + '">' + s + ' s</button>';
    }).join('') +
      '<button type="button" class="rech-chip' +
      (setup.chronoSec === 0 ? ' actif' : '') + '" data-fr-chrono="0" ' +
      'aria-pressed="' + (setup.chronoSec === 0) + '">Sans chrono</button>';
    montrer('<p class="partie-etape">🎰 Five Roulette · Le stade</p>' +
      '<h2>5 manches, 5 joueurs, un duel</h2>' +
      '<p class="partie-note">La roulette tire un pays et un club de ' +
      'référence. Chacun choisit un joueur compatible en secret. ' +
      'Même joueur des deux côtés = brûlé pour les deux !</p>' +
      '<h3 class="fr-titre">Variante</h3><div class="fr-variantes">' +
      variantes + '</div>' +
      '<h3 class="fr-titre">Mode</h3><div class="rech-chips">' + modes + '</div>' +
      (setup.mode === 'local'
        ? '<div class="fr-noms"><label>Joueur 1<input class="rech-input" ' +
          'id="fr-nom1" maxlength="20" value="' + esc(noms[0] || 'Joueur 1') +
          '"></label><label>Joueur 2<input class="rech-input" id="fr-nom2" ' +
          'maxlength="20" value="' + esc(noms[1] || 'Joueur 2') + '"></label></div>'
        : '') +
      (setup.mode === 'solo'
        ? '<div class="rech-chips" role="group" aria-label="Ton adversaire">' +
          [['spark', '🤖 Spark'], ['werd', '🕶️ Werd']].map(function (b) {
            return '<button type="button" class="rech-chip' +
              (setup.bot === b[0] ? ' actif' : '') + '" data-fr-bot="' + b[0] +
              '" aria-pressed="' + (setup.bot === b[0]) + '">' + b[1] + '</button>';
          }).join('') + '</div>' +
          (BOT ? '<div class="rech-chips" role="group" aria-label="Niveau du bot">' +
            Object.keys(BOT.NIVEAUX).map(function (id) {
              var n = BOT.NIVEAUX[id];
              return '<button type="button" class="rech-chip' +
                (setup.niveau === id ? ' actif' : '') +
                '" data-fr-niveau="' + id + '" aria-pressed="' +
                (setup.niveau === id) + '">' + n.icone + ' ' + n.nom + '</button>';
            }).join('') + '</div>' : '')
        : '') +
      '<h3 class="fr-titre">Chrono par choix</h3>' +
      '<div class="rech-chips">' + chronos + '</div>' +
      '<label class="fr-chrono-libre">Ou libre (0, ou 5 à 120 s)' +
      '<input class="rech-input" id="fr-chrono-libre" type="number" ' +
      'min="0" max="120" inputmode="numeric" value="' + setup.chronoSec +
      '"></label>' +
      (setup.mode === 'local' && setup.chronoSec !== 0
        ? '<p class="partie-note">💡 Même téléphone : sans chrono, ' +
          'c’est plus tranquille.</p>' : '') +
      '<p class="partie-note" id="fr-message" role="alert"></p>' +
      '<button class="btn-partie btn-pret-geant" type="button" id="fr-lancer">' +
      (setup.mode === 'online' ? '🌐 Créer / rejoindre un salon'
        : '▶ Lancer le duel') + '</button>' +
      '<button class="btn-partie secondaire" type="button" id="fr-fermer">' +
      '← Retour</button>');
    contenu.querySelectorAll('[data-fr-variante]').forEach(function (b) {
      b.onclick = function () { setup.variante = b.dataset.frVariante; ecranSetup(); };
    });
    contenu.querySelectorAll('[data-fr-mode]').forEach(function (b) {
      b.onclick = function () { setup.mode = b.dataset.frMode; ecranSetup(); };
    });
    contenu.querySelectorAll('[data-fr-chrono]').forEach(function (b) {
      b.onclick = function () {
        setup.chronoSec = Number(b.dataset.frChrono); ecranSetup();
      };
    });
    contenu.querySelectorAll('[data-fr-bot]').forEach(function (b) {
      b.onclick = function () { setup.bot = b.dataset.frBot; ecranSetup(); };
    });
    contenu.querySelectorAll('[data-fr-niveau]').forEach(function (b) {
      b.onclick = function () {
        setup.niveau = b.dataset.frNiveau;
        if (BOT && BOT.sauverNiveau) BOT.sauverNiveau(setup.niveau);
        ecranSetup();
      };
    });
    document.getElementById('fr-fermer').onclick = fermer;
    document.getElementById('fr-lancer').onclick = function () {
      var libre = document.getElementById('fr-chrono-libre');
      var cfg = L.configValide({ variante: setup.variante,
        chronoSec: libre ? Number(libre.value) : setup.chronoSec });
      setup.chronoSec = cfg.chronoSec;
      if (setup.mode === 'online') return ouvrirOnline(cfg);
      var nom1 = 'Joueur 1', nom2 = 'Joueur 2';
      if (setup.mode === 'local') {
        nom1 = (document.getElementById('fr-nom1').value || '').trim().slice(0, 20) || 'Joueur 1';
        nom2 = (document.getElementById('fr-nom2').value || '').trim().slice(0, 20) || 'Joueur 2';
        if (nom1.toLowerCase() === nom2.toLowerCase()) nom2 += ' 2';
        try {
          localStorage.setItem('qiduel-joueurs-locaux',
            JSON.stringify([nom1, nom2]));
        } catch (e) { /* session seule */ }
      } else {
        nom1 = (global.EMOVIE_ERREURS &&
          global.EMOVIE_ERREURS.pseudoSalon()) || 'Toi';
        nom2 = setup.bot === 'werd' ? 'Werd' : 'Spark';
      }
      demarrerLocal(cfg, [nom1, nom2]);
    };
  }

  /* ---------- Rendu commun ---------- */
  function visageHtml(joueur) {
    if (!joueur) return '<span class="fr-visage vide" aria-hidden="true">?</span>';
    var initiales = joueur.nom.split(/\s+/).map(function (x) { return x[0]; })
      .join('').slice(0, 2).toUpperCase();
    if (joueur.imageSrc)
      return '<span class="fr-visage"><img src="' + esc(joueur.imageSrc) +
        '" alt="" loading="lazy" onerror="this.outerHTML=\'<b>' +
        esc(initiales) + '</b>\'"></span>';
    if (joueur.imgV48 && global.EMOVIE_FOOT_PORTRAITS_V48) {
      var at = global.EMOVIE_FOOT_PORTRAITS_V48.atlases[joueur.imgV48[0]];
      if (at) {
        var cx = joueur.imgV48[1] % at.cols;
        var cy = Math.floor(joueur.imgV48[1] / at.cols);
        return '<span class="fr-visage atlas" style="background-image:url(' +
          at.src + ');background-size:' + (at.cols * 100) + '% ' +
          (at.rows * 100) + '%;background-position:' +
          (at.cols > 1 ? cx * 100 / (at.cols - 1) : 0) + '% ' +
          (at.rows > 1 ? cy * 100 / (at.rows - 1) : 0) + '%"></span>';
      }
    }
    return '<span class="fr-visage"><b>' + esc(initiales) + '</b></span>';
  }
  function caseHtml(vue, joueurId, mancheActive) {
    var j = joueurId ? L.JOUEUR_PAR_ID.get(joueurId) : null;
    var valeur = j ? L.valeurJoueur(j, vue.config.variante) : null;
    return '<div class="fr-case' + (j ? ' pleine' : '') +
      (mancheActive ? ' active' : '') + '">' + visageHtml(j) +
      '<b>' + (j ? esc(j.nom) : '—') + '</b>' +
      '<small>' + (j ? esc(j.clubRef) + ' · ' + drapeau(j.pays) + ' ' +
        esc(j.pays) : 'case vide') + '</small>' +
      '<span class="fr-valeur">' + (valeur == null ? '0' : valeur) + '</span></div>';
  }
  function grilleHtml(vue, id, pseudo, moi) {
    return '<section class="fr-grille' + (moi ? ' moi' : '') +
      '" aria-label="Équipe de ' + esc(pseudo) + '">' +
      '<h3>' + esc(pseudo) + (moi ? ' (toi)' : '') +
      ' <span class="fr-total">' + (vue.scores[id] || 0) + '</span></h3>' +
      '<div class="fr-cases">' + vue.equipes[id].map(function (jid, i) {
        return caseHtml(vue, jid, !vue.mortSubite && vue.manche === i + 1 &&
          vue.phase !== 'fin');
      }).join('') + '</div></section>';
  }
  function chronoHtml(vue) {
    if (!vue.finA || vue.phase === 'fin')
      return '<div class="fr-chrono" aria-hidden="true"><span>🎰</span></div>';
    return '<div class="fr-chrono" role="timer" aria-label="Temps restant">' +
      '<svg viewBox="0 0 64 64" aria-hidden="true">' +
      '<circle class="fr-chrono-fond" cx="32" cy="32" r="28"></circle>' +
      '<circle class="fr-chrono-arc" id="fr-chrono-arc" cx="32" cy="32" r="28">' +
      '</circle></svg><b id="fr-chrono-texte">–</b></div>';
  }
  function comboHtml(vue) {
    if (vue.phase === 'roulette' || !vue.combo)
      return '<div class="fr-rouleaux" aria-live="polite">' +
        '<div class="fr-rouleau" id="fr-rouleau-pays">🌍 …</div>' +
        '<div class="fr-rouleau-x" aria-hidden="true">×</div>' +
        '<div class="fr-rouleau" id="fr-rouleau-cible">🎰 …</div></div>';
    var c = vue.combo;
    return '<div class="fr-rouleaux pose" aria-live="polite">' +
      '<div class="fr-rouleau">' + drapeau(c.pays) + ' ' + esc(c.pays) + '</div>' +
      '<div class="fr-rouleau-x" aria-hidden="true">×</div>' +
      '<div class="fr-rouleau">' + (c.type === 'ligue' ? '🏟️ ' : '🛡️ ') +
      esc(c.cible) + '</div></div>' +
      '<p class="fr-combo-note">' + (c.type === 'ligue'
        ? 'Joueur actuel de ce championnat et de ce pays.'
        : 'Club de référence ou club connu de sa fiche, et ce pays.') + '</p>';
  }
  function revelationHtml(vue, salon, monId) {
    var r = vue.derniereRevelation;
    if (!r || !['revelation', 'collision', 'fin'].includes(vue.phase))
      return '';
    var lignes = vue.joueurs.map(function (id) {
      var jid = r.choix[id];
      var j = jid ? L.JOUEUR_PAR_ID.get(jid) : null;
      var pseudo = pseudoSalon(salon, id);
      return '<p class="fr-revel-ligne">' + visageHtml(j) + '<span><b>' +
        esc(pseudo) + (id === monId ? ' (toi)' : '') + '</b> : ' +
        (j ? esc(j.nom) + ' · ' +
          L.valeurJoueur(j, vue.config.variante)
          : 'a passé (0)') + '</span></p>';
    }).join('');
    return '<div class="fr-revelation' + (r.collision ? ' collision' : '') +
      '"><h3>' + (r.collision ? '💥 Collision ! Joueur brûlé'
        : r.mortSubite ? '⚔️ Mort subite' : 'Manche ' + r.manche) +
      '</h3>' + lignes + '</div>';
  }
  function pseudoSalon(salon, id) {
    var j = (salon.joueurs || []).find(function (x) { return x.id === id; });
    return j ? j.pseudo : 'Joueur';
  }
  function verdictHtml(vue, salon, monId) {
    var egalite = vue.gagnants.length !== 1;
    var jeGagne = vue.gagnants.includes(monId);
    var titre = egalite ? '🤝 Égalité !'
      : jeGagne ? '🏆 Tu gagnes !'
      : '🏆 ' + esc(pseudoSalon(salon, vue.gagnants[0])) + ' gagne !';
    var lignes = vue.joueurs.map(function (id) {
      var total = vue.scores[id] || 0;
      var bonus = vue.bonus[id] || 0;
      return '<p class="fr-verdict-ligne"><b>' +
        esc(pseudoSalon(salon, id)) + (id === monId ? ' (toi)' : '') +
        '</b><span>' + (total - bonus) +
        (bonus ? ' + bonus complétion ' + bonus : '') +
        ' = <b>' + total + '</b></span></p>';
    }).join('');
    return '<div class="jugement-premium"><div class="jugement-hero' +
      (egalite ? ' egalite' : '') + '">' +
      '<span class="jugement-trophee" aria-hidden="true">' +
      (egalite ? '🤝' : '🏆') + '</span><div><small>Five Roulette · ' +
      esc(L.VARIANTE_PAR_ID[vue.config.variante].nom) + '</small><h3>' +
      titre + '</h3><p>' + esc(vue.message || '') + '</p></div></div>' +
      lignes + '</div>';
  }
  function cadreHtml(vue, salon, monId, options) {
    options = options || {};
    var autreId = vue.joueurs.find(function (id) { return id !== monId; });
    var variante = L.VARIANTE_PAR_ID[vue.config.variante];
    var html = '<p class="partie-etape">🎰 Five Roulette · ' +
      esc(variante.nom) + (vue.mortSubite
        ? ' · ⚔️ mort subite ' + vue.mancheMortSubite + '/5'
        : ' · manche ' + Math.min(vue.manche, 5) + '/5') +
      (options.salonCode ? ' · salon ' + esc(options.salonCode) : '') + '</p>' +
      comboHtml(vue) +
      '<p class="partie-note fr-message" id="fr-message" role="alert">' +
      esc(vue.message || '') + '</p>' +
      '<div class="fr-plateau">' +
      grilleHtml(vue, monId, pseudoSalon(salon, monId), true) +
      chronoHtml(vue) +
      grilleHtml(vue, autreId, pseudoSalon(salon, autreId), false) +
      '</div>' + revelationHtml(vue, salon, monId);
    if (vue.phase === 'fin') {
      html += verdictHtml(vue, salon, monId) +
        '<div id="fr-partage"></div>' +
        (options.revanche
          ? '<button class="btn-partie btn-pret-geant" type="button" ' +
            'id="fr-revanche">↻ Revanche</button>' : '') +
        '<button class="btn-partie secondaire" type="button" id="fr-retour">' +
        '← Retour</button>' +
        '<button class="btn-partie secondaire" type="button" id="fr-quitter">' +
        'Quitter</button>';
      return html;
    }
    if (['choix', 'collision'].includes(vue.phase)) {
      if (vue.aChoisi[monId]) {
        html += '<p class="partie-note fr-attente" id="fr-adv-etat">' +
          (vue.jaiPasse ? 'Tu as passé. ' : 'Choix envoyé en secret. ') +
          (vue.aChoisi[autreId] ? 'Révélation…'
            : 'En attente de ' + esc(pseudoSalon(salon, autreId)) + '…') +
          '</p>';
      } else if (options.peutChoisir === false) {
        html += '<p class="partie-note fr-attente" id="fr-adv-etat">' +
          esc(pseudoSalon(salon, autreId)) + ' réfléchit…</p>';
      } else {
        html += '<div class="fr-choix">' +
          '<label class="sr" for="fr-recherche">Cherche un joueur compatible</label>' +
          '<input class="rech-input fr-recherche" id="fr-recherche" ' +
          'autocomplete="off" placeholder="Cherche un joueur…">' +
          '<div class="fr-suggestions" id="fr-suggestions" role="listbox" ' +
          'aria-label="Joueurs compatibles"></div>' +
          '<button class="btn-partie secondaire" type="button" id="fr-passer">' +
          '⏭️ Passer (case vide = 0)</button></div>';
      }
    }
    if (vue.phase === 'revelation' && options.suivante)
      html += '<button class="btn-partie btn-pret-geant" type="button" ' +
        'id="fr-suivante">Manche suivante →</button>';
    if (options.forcer)
      html += '<button class="btn-partie secondaire" type="button" ' +
        'id="fr-forcer">Un téléphone a disparu : avancer</button>';
    html += '<button class="btn-partie secondaire" type="button" ' +
      'id="fr-quitter">Quitter la partie</button>';
    return html;
  }
  function brancherChoix(vue, envoyer) {
    var input = document.getElementById('fr-recherche');
    var zone = document.getElementById('fr-suggestions');
    var passer = document.getElementById('fr-passer');
    if (passer) passer.onclick = function () { envoyer({ type: 'passer' }); };
    if (!input || !zone) return;
    var exclus = (vue.utilises || []).concat(vue.brules || []);
    function rendreSuggestions() {
      var liste = L.suggerer(vue.combo, vue.config.variante, exclus,
        input.value, 6);
      zone.innerHTML = liste.length ? liste.map(function (j) {
        return '<button type="button" class="fr-suggestion" role="option" ' +
          'data-fr-joueur="' + esc(j.id) + '">' + visageHtml(j) +
          '<span><b>' + esc(j.nom) + '</b><small>' + esc(j.clubRef) +
          ' · ' + drapeau(j.pays) + ' ' + esc(j.pays) + ' · ' +
          esc(j.poste) + '</small></span><span class="fr-valeur">' +
          L.valeurJoueur(j, vue.config.variante) + '</span></button>';
      }).join('')
        : '<p class="partie-note">Aucun joueur compatible avec ce nom. ' +
          'Essaie un autre, ou passe.</p>';
      zone.querySelectorAll('[data-fr-joueur]').forEach(function (b) {
        b.onclick = function () {
          envoyer({ type: 'choisir',
            action: { joueurId: b.dataset.frJoueur } });
        };
      });
    }
    input.addEventListener('input', rendreSuggestions);
    rendreSuggestions();
  }
  function animerRouleaux(vue) {
    var rp = document.getElementById('fr-rouleau-pays');
    var rc = document.getElementById('fr-rouleau-cible');
    if (!rp || !rc) return;
    if (animationsReduites()) {
      rp.textContent = '🎰 …'; rc.textContent = '🎰 …'; return;
    }
    var pays = vue.rouleaux.pays, cibles = vue.rouleaux.cibles;
    var debut = Date.now();
    var iv = setInterval(function () {
      if (!document.body.contains(rp) || Date.now() - debut > 2400) {
        clearInterval(iv); return;
      }
      var p = pays[Math.floor(Math.random() * pays.length)];
      rp.textContent = drapeau(p) + ' ' + p;
      rc.textContent = '🛡️ ' +
        cibles[Math.floor(Math.random() * cibles.length)];
    }, 90);
  }
  var chronoTimer = null;
  function demarrerChrono(vue, surExpire) {
    if (chronoTimer) clearInterval(chronoTimer);
    chronoTimer = null;
    if (!vue.finA) return;
    var duree = vue.phase === 'roulette' ? 2500
      : vue.phase === 'collision' ? 10000
      : vue.phase === 'revelation' ? 3500
      : vue.config.chronoSec * 1000;
    var maj = function () {
      var texte = document.getElementById('fr-chrono-texte');
      var arc = document.getElementById('fr-chrono-arc');
      if (!texte) { clearInterval(chronoTimer); chronoTimer = null; return; }
      var reste = Math.max(0, vue.finA - Date.now());
      texte.textContent = String(Math.ceil(reste / 1000));
      if (arc) {
        var part = duree > 0 ? reste / duree : 0;
        arc.style.strokeDashoffset = String(176 * (1 - Math.min(1, part)));
      }
      if (global.EMOVIE_AUDIO && ['choix', 'collision'].includes(vue.phase))
        try {
          global.EMOVIE_AUDIO.chronoSecondes(reste / 1000,
            'five-' + vue.manche + '-' + vue.phase + '-' + vue.finA);
        } catch (e) { /* jamais bloquant */ }
      if (reste <= 0 && surExpire) {
        clearInterval(chronoTimer); chronoTimer = null; surExpire();
      }
    };
    maj();
    chronoTimer = setInterval(maj, 200);
  }
  function crediter(id, vue, monId, mode, debut, joueurs) {
    try {
      if (!global.QIDUEL_PROG) return;
      var resultat = vue.gagnants.length !== 1 ? 'egalite'
        : vue.gagnants.includes(monId) ? 'victoire' : 'defaite';
      global.QIDUEL_PROG.finDePartie({
        id: id, jeu: 'five-roulette-' + vue.config.variante,
        mode: mode, univers: 'football', resultat: resultat,
        score: vue.scores[monId] || 0,
        dureeMs: Date.now() - debut, joueurs: joueurs,
      });
    } catch (e) { /* progression jamais bloquante */ }
  }
  function brancherFin(options) {
    var rev = document.getElementById('fr-revanche');
    if (rev && options.revanche) rev.onclick = options.revanche;
    var ret = document.getElementById('fr-retour');
    if (ret) ret.onclick = options.retour || ecranSetup;
    var q = document.getElementById('fr-quitter');
    if (q) q.onclick = options.quitter || fermer;
    var zone = document.getElementById('fr-partage');
    if (zone && global.EMOVIE_PARTAGE && global.EMOVIE_PARTAGE.injecter)
      try { global.EMOVIE_PARTAGE.injecter(contenu); } catch (e) { /* optionnel */ }
  }

  /* ---------- Local / solo ---------- */
  function demarrerLocal(cfg, noms) {
    var salon = { code: 'LOCAL', jeuId: 'five-roulette', statut: 'lobby',
      seq: 0, hoteId: 'local0', config: cfg,
      joueurs: noms.map(function (n, i) {
        return { id: 'local' + i, pseudo: n, connecte: true, pret: true };
      }) };
    var r = L.demarrerFive(salon, cfg);
    if (r.erreur) {
      if (global.toast) global.toast('Impossible de lancer la partie.');
      return;
    }
    local = { salon: salon, mode: setup.mode, bot: setup.bot,
      niveau: setup.niveau, gate: true, acteur: 'local0',
      credite: false, debut: Date.now(), timer: null, botTimer: null };
    rendreLocal();
  }
  function acteurLocal() {
    var p = local.salon.jeu;
    if (!['choix', 'collision'].includes(p.phase)) return 'local0';
    if (local.mode === 'solo') return 'local0';
    return p.choixSecret.local0 ? 'local1' : 'local0';
  }
  function rendreLocal() {
    if (!local) return;
    var salon = local.salon, p = salon.jeu;
    if (p.phase === 'fin' && !local.credite) {
      local.credite = true;
      crediter('five-local-' + local.debut, L.vueFive(salon, 'local0'),
        'local0', local.mode === 'solo' ? 'solo' : 'local',
        local.debut, 2);
    }
    // Solo : le bot choisit en secret dès l'ouverture du choix.
    if (local.mode === 'solo' && ['choix', 'collision'].includes(p.phase) &&
        !p.choixSecret.local1 && !local.botTimer) {
      var vueBot = L.vueFive(salon, 'local1');
      var delai = 900 + Math.random() * 900;
      if (p.finA) delai = Math.min(delai,
        Math.max(200, p.finA - Date.now() - 700));
      local.botTimer = setTimeout(function () {
        local.botTimer = null;
        if (!local || local.salon !== salon) return;
        var choix = choisirBot(vueBot, local.niveau, Math.random);
        var r = choix === 'passe'
          ? L.agirFive(salon, 'local1', { type: 'passer' })
          : L.agirFive(salon, 'local1',
              { type: 'choisir', action: { joueurId: choix } });
        if (r.erreur) L.agirFive(salon, 'local1', { type: 'passer' });
        rendreLocal();
      }, delai);
    }
    // Collision locale : révélation commune d'abord, gate ensuite.
    if (local.mode === 'local' && p.phase === 'collision' &&
        local.collisionVue !== p.manche + '|' + p.brules.length) {
      var vueCol = L.vueFive(salon, 'local0');
      montrer(cadreHtml(vueCol, salon, 'local0', { suivante: false }) +
        '<button class="btn-partie btn-pret-geant" type="button" ' +
        'id="fr-rechoisir">Re-choisir (10 s)</button>');
      document.getElementById('fr-rechoisir').onclick = function () {
        local.collisionVue = p.manche + '|' + p.brules.length;
        local.gate = true; local.acteur = 'local1';
        rendreLocal();
      };
      var qc = document.getElementById('fr-quitter');
      if (qc) qc.onclick = fermer;
      demarrerChrono(vueCol, function () {
        if (!local || local.salon !== salon) return;
        if (L.tickFive(salon)) { local.gate = true; rendreLocal(); }
      });
      return;
    }
    var acteur = acteurLocal();
    // Passe le téléphone entre les deux choix secrets (local 2 humains).
    if (local.mode === 'local' && ['choix', 'collision'].includes(p.phase) &&
        local.gate && acteur !== local.acteur) {
      montrer('<p class="partie-etape">📱 Passe le téléphone</p>' +
        '<h2>À ' + esc(pseudoSalon(salon, acteur)) + ' de choisir</h2>' +
        '<p class="partie-note">Choix secret : l’autre ne regarde pas !</p>' +
        '<button class="btn-partie btn-pret-geant" type="button" ' +
        'id="fr-cest-moi">C’est moi, je choisis</button>' +
        '<button class="btn-partie secondaire" type="button" ' +
        'id="fr-quitter">Quitter la partie</button>');
      document.getElementById('fr-cest-moi').onclick = function () {
        local.gate = false; local.acteur = acteur; rendreLocal();
      };
      document.getElementById('fr-quitter').onclick = fermer;
      return;
    }
    local.acteur = acteur;
    var monId = local.mode === 'solo' ? 'local0' : acteur;
    var vue = L.vueFive(salon, monId);
    montrer(cadreHtml(vue, salon, monId, {
      suivante: true, revanche: true,
    }));
    if (vue.phase === 'roulette') {
      animerRouleaux(vue);
      son('des', 'five-roulette-' + local.debut + '-' + vue.manche +
        '-' + vue.mancheMortSubite);
    }
    if (vue.phase === 'collision')
      son('faux', 'five-collision-' + local.debut + '-' + vue.manche);
    brancherChoix(vue, function (action) {
      var r = L.agirFive(salon, monId, action);
      if (r.erreur) {
        var el = document.getElementById('fr-message');
        if (el) el.textContent = 'Choix refusé, réessaie.';
        return;
      }
      local.gate = true;
      rendreLocal();
    });
    var suiv = document.getElementById('fr-suivante');
    if (suiv) suiv.onclick = function () {
      L.agirFive(salon, salon.hoteId, { type: 'suivante' });
      local.gate = true; rendreLocal();
    };
    brancherFin({
      revanche: function () {
        L.agirFive(salon, salon.hoteId, { type: 'rejouer' });
        local.credite = false; local.debut = Date.now();
        local.gate = true; rendreLocal();
      },
      retour: ecranSetup, quitter: fermer,
    });
    var q = document.getElementById('fr-quitter');
    if (q && vue.phase !== 'fin') q.onclick = fermer;
    demarrerChrono(vue, function () {
      if (!local || local.salon !== salon) return;
      if (L.tickFive(salon)) { local.gate = true; rendreLocal(); }
    });
  }

  /* ---------- En ligne ---------- */
  function ouvrirOnline(cfg, codeInvitation, direct) {
    charger().then(function () {
      cfg = L.configValide(cfg || { variante: setup.variante,
        chronoSec: setup.chronoSec });
      var CF = global.EMOVIE_SALONS_CF;
      if (!CF || !CF.ouvrirJeuCF) {
        if (global.toast)
          global.toast('Salons en ligne indisponibles. Réessaie dans un instant.');
        return;
      }
      var credite = false, debut = Date.now(), dernierePhase = '';
      CF.ouvrirJeuCF({
        jeuId: 'five-roulette', nom: 'Five Roulette', icone: '🎰',
        accroche: 'Duel 2 joueurs, 5 manches, par code',
        regle: 'La roulette tire pays × club de référence. ' +
          'Choisis ton joueur en secret. Même joueur = brûlé !',
        minJoueurs: 2, joueursMax: 2, format: '1v1', duelDeux: true,
        config: cfg,
        codeInvitation: codeInvitation || '', rejoindreAuto: !!direct,
        lienInvitation: function (code) {
          var L2 = global.QIDUEL_LOBBIES;
          return L2 && L2.lienInvitation
            ? L2.lienInvitation(global.location.href, code)
            : String(global.location.href).replace(/#.*$/, '') +
              '?salon=' + encodeURIComponent(code);
        },
        cleRendu: function (salon, monId) {
          var p = salon.partie;
          if (!p) return 'lobby|' + salon.seq;
          // Anti-rerender : pendant mon choix, ni seq ni l'état de
          // l'adversaire ne doivent écraser ma recherche. On patche
          // juste l'indicateur d'attente en place.
          var autre = (p.joueurs || []).find(function (id) {
            return id !== monId;
          });
          var etat = document.getElementById('fr-adv-etat');
          if (etat && p.aChoisi && autre && p.aChoisi[autre] &&
              !p.aChoisi[monId])
            etat.textContent = 'L’adversaire a choisi. À toi !';
          return [p.phase, p.manche, p.mancheMortSubite,
            p.aChoisi && p.aChoisi[monId] ? 1 : 0,
            ['revelation', 'collision', 'fin'].includes(p.phase)
              ? salon.seq : '',
          ].join('|');
        },
        rendrePartie: function (ctx, partie, jeSuisHote) {
          var salon = ctx.salon;
          if (partie.phase !== dernierePhase) {
            if (partie.phase === 'roulette')
              son('des', 'five-' + ctx.code + '-' + salon.partieNo +
                '-' + partie.manche + '-' + partie.mancheMortSubite);
            if (partie.phase === 'collision')
              son('faux', 'five-collision-' + ctx.code + '-' +
                salon.partieNo + '-' + partie.manche);
            dernierePhase = partie.phase;
          }
          if (partie.phase === 'fin' && !credite) {
            credite = true;
            crediter('five-' + ctx.code + '-' + (salon.partieNo || 0),
              partie, ctx.monId, 'online', debut, salon.joueurs.length);
          }
          ctx.montrer(cadreHtml(partie, salon, ctx.monId, {
            salonCode: ctx.code, suivante: jeSuisHote,
            revanche: jeSuisHote, forcer: jeSuisHote,
          }));
          if (partie.phase === 'roulette') animerRouleaux(partie);
          brancherChoix(partie, function (action) {
            ctx.envoyer({ type: 'jeu', action: action.type,
              actionClient: action.action || null });
          });
          var suiv = document.getElementById('fr-suivante');
          if (suiv) suiv.onclick = function () {
            ctx.envoyer({ type: 'jeu', action: 'suivante' });
          };
          var forc = document.getElementById('fr-forcer');
          if (forc) forc.onclick = function () {
            forc.disabled = true; ctx.envoyer({ type: 'forcer' });
          };
          brancherFin({
            revanche: jeSuisHote ? function () {
              credite = false; debut = Date.now();
              ctx.envoyer({ type: 'rejouer' });
            } : null,
            retour: ctx.quitter, quitter: ctx.quitter,
          });
          var q = document.getElementById('fr-quitter');
          if (q && partie.phase !== 'fin') q.onclick = ctx.quitter;
          demarrerChrono(partie, null);
        },
      });
    }).catch(function () {
      if (global.toast) global.toast('Impossible de charger Five Roulette.');
    });
  }
  function ouvrirSalonOnline(info) {
    info = info || {};
    ouvrirOnline(info.config || null, String(info.code || '').toUpperCase(),
      !!info.direct);
  }

  global.EMOVIE_FIVE_ROULETTE = {
    ouvrir: ouvrir, ouvrirOnline: ouvrirOnline,
    ouvrirSalonOnline: ouvrirSalonOnline, choisirBot: choisirBot,
    charger: charger,
  };
})(typeof window !== 'undefined' ? window : globalThis);
