'use strict';
/* eMovie — univers « L'Esprit » : 25 jeux chimie / maths / philo /
   physique / psychologie, local (un téléphone) et en ligne
   (Cloudflare, serveur arbitre). Même logique pure des deux côtés :
   esprit-logic.js, chargée en module à la demande. */
(function (global) {
  var L = null; // logique (module)
  var ecran = null, contenu = null;
  var local = null; // { salon, jeuId, dernierActeur, gate, credite }
  var filtreDispo = '';

  function esc(s) {
    return String(s == null ? '' : s).replace(/[&<>"]/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c];
    });
  }
  function charger() {
    if (L) return Promise.resolve(L);
    return import('./esprit-logic.js?v=1.0.50').then(function (m) {
      L = m; return m;
    });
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
    local = null;
    if (ecran) ecran.classList.remove('ouvert');
  }
  function nomsLocaux() {
    try {
      var n = JSON.parse(localStorage.getItem('qiduel-joueurs-locaux') || '[]');
      if (Array.isArray(n) && n.length) return n.slice(0, 8);
    } catch (e) { /* défaut ci-dessous */ }
    return ['Joueur 1', 'Joueur 2'];
  }
  function sauverNoms(noms) {
    try { localStorage.setItem('qiduel-joueurs-locaux', JSON.stringify(noms)); }
    catch (e) { /* session seule */ }
  }

  /* ---------- Liste des 25 jeux ---------- */
  function ouvrir(jeuId) {
    charger().then(function () {
      if (jeuId && L.JEU_PAR_ID[jeuId]) fiche(jeuId);
      else liste();
    }).catch(function () {
      if (global.toast) global.toast('Impossible de charger L’Esprit. Réessaie.');
    });
  }
  function liste() {
    var F = global.EMOVIE_FAVORIS || null;
    var chips = [['', 'Tous'], ['online', '🌐 En ligne'],
      ['local', '📱 Local'], ['favoris', '⭐ Favoris']];
    var html = '<p class="partie-etape">🌀 L’Esprit</p>' +
      '<h2>25 jeux pour faire chauffer le cerveau</h2>' +
      '<p class="partie-note">Chimie, maths, philosophie, physique, ' +
      'psychologie. En local sur un téléphone, ou en ligne par code.</p>' +
      '<div class="rech-chips chips-dispo" role="group" ' +
      'aria-label="Filtrer par disponibilité">' +
      chips.map(function (c) {
        return '<button class="rech-chip' + (c[0] === filtreDispo ? ' actif' : '') +
          '" type="button" data-esprit-dispo="' + c[0] + '" aria-pressed="' +
          (c[0] === filtreDispo) + '">' + c[1] + '</button>';
      }).join('') + '</div>';
    L.DISCIPLINES.forEach(function (d) {
      var jeux = L.JEUX_ESPRIT.filter(function (j) {
        if (j.discipline !== d.id) return false;
        if (filtreDispo === 'favoris')
          return !!(F && F.contient('esprit:' + j.id));
        return true; // tous local + en ligne
      });
      if (!jeux.length) return;
      html += '<h3 class="esprit-discipline">' + d.icone + ' ' + esc(d.nom) +
        '</h3><div class="mj-cartes">' + jeux.map(function (j) {
          return '<article class="mj-carte mj-carte-ligne">' +
            '<button class="mj-carte-jouer" type="button" data-esprit-jeu="' +
            j.id + '"><span class="mj-ic" aria-hidden="true">' + j.icone +
            '</span><span class="mj-carte-texte"><b>' + esc(j.nom) +
            '</b><small>' + esc(j.regle) + '</small>' +
            '<small class="mj-carte-meta">👥 ' + j.min + '–' + j.max +
            ' · ⏱ ' + j.duree + ' · 📱 Local · 🌐 En ligne</small>' +
            '</span></button>' +
            '<div class="carte-avis">' + (F ? F.htmlEtoile('esprit:' + j.id, j.nom) : '') +
            (global.EMOVIE_AVIS ? global.EMOVIE_AVIS.html('esprit:' + j.id,
              { nom: j.nom, icone: j.icone, univers: 'esprit' }) : '') + '</div>' +
            '</article>';
        }).join('') + '</div>';
    });
    html += '<button class="btn-partie secondaire" type="button" ' +
      'id="esprit-fermer">Fermer</button>';
    montrer(html);
    document.getElementById('esprit-fermer').onclick = fermer;
    contenu.querySelectorAll('[data-esprit-dispo]').forEach(function (b) {
      b.onclick = function () { filtreDispo = b.dataset.espritDispo; liste(); };
    });
    contenu.querySelectorAll('[data-esprit-jeu]').forEach(function (b) {
      b.onclick = function () { fiche(b.dataset.espritJeu); };
    });
    if (F) F.brancher(contenu, function () {
      if (filtreDispo === 'favoris') liste();
    });
  }
  function fiche(jeuId) {
    var j = L.JEU_PAR_ID[jeuId];
    var d = L.DISCIPLINES.find(function (x) { return x.id === j.discipline; });
    montrer('<p class="partie-etape">' + d.icone + ' ' + esc(d.nom) +
      ' · L’Esprit</p><h2>' + j.icone + ' ' + esc(j.nom) + '</h2>' +
      '<p class="partie-note">' + esc(j.regle) + '</p>' +
      '<p class="partie-note">👥 ' + j.min + ' à ' + j.max +
      ' joueurs · ⏱ ' + j.duree + '</p>' +
      '<div class="avis-fiche">' +
      (global.EMOVIE_FAVORIS ? global.EMOVIE_FAVORIS.htmlEtoile('esprit:' + j.id, j.nom) : '') +
      (global.EMOVIE_AVIS ? global.EMOVIE_AVIS.html('esprit:' + j.id,
        { nom: j.nom, icone: j.icone, univers: 'esprit' }) : '') + '</div>' +
      '<button class="btn-partie" type="button" id="esprit-local">' +
      '📱 Jouer en local</button>' +
      '<button class="btn-partie" type="button" id="esprit-online">' +
      '🌐 Jouer en ligne</button>' +
      '<button class="btn-partie secondaire" type="button" ' +
      'id="esprit-retour">← Tous les jeux L’Esprit</button>');
    if (global.EMOVIE_FAVORIS) global.EMOVIE_FAVORIS.brancher(contenu, function () {
      if (filtreDispo === 'favoris') liste();
    });
    document.getElementById('esprit-retour').onclick = liste;
    document.getElementById('esprit-local').onclick = function () {
      lobbyLocal(jeuId);
    };
    document.getElementById('esprit-online').onclick = function () {
      ouvrirOnline(jeuId);
    };
  }

  /* ---------- Local ---------- */
  var botsLobby = {}; // nom -> niveau Spark (local seulement)
  function lobbyLocal(jeuId, noms) {
    var j = L.JEU_PAR_ID[jeuId];
    noms = noms || nomsLocaux();
    var BOT = global.EMOVIE_BOT_SUPERI;
    var niveauBot = BOT ? BOT.choixNiveau() : 'normal';
    montrer('<p class="partie-etape">' + j.icone + ' ' + esc(j.nom) +
      ' · local</p><h2>Qui joue ?</h2>' +
      '<p class="partie-note">' + j.min + ' à ' + j.max +
      ' joueurs, un seul téléphone qui circule.</p>' +
      '<ul class="liste-joueurs">' + noms.map(function (n, i) {
        return '<li>' + esc(n) + ' <button type="button" class="esprit-retirer" ' +
          'data-retirer="' + i + '" aria-label="Retirer ' + esc(n) +
          '">✕</button></li>';
      }).join('') + '</ul>' +
      (noms.length < j.max
        ? '<form class="joueur-ligne" id="esprit-form-joueur">' +
          '<label class="sr" for="esprit-nom">Pseudo du joueur</label>' +
          '<input id="esprit-nom" maxlength="20" autocomplete="off" ' +
          'placeholder="Pseudo du joueur"><button type="submit">Ajouter</button></form>'
        : '') +
      (BOT && noms.length < j.max
        ? '<div class="superi-ajout"><button class="btn-partie secondaire" ' +
          'type="button" id="esprit-ajouter-bot">' + (window.EMOVIE_PHOTO ? EMOVIE_PHOTO.imgSpark() : '🤖') + ' Ajouter Spark</button>' +
          '<button class="btn-partie secondaire" type="button" id="esprit-ajouter-werd">' + (window.EMOVIE_PHOTO && EMOVIE_PHOTO.imgWerd ? EMOVIE_PHOTO.imgWerd() : '🕶️') + ' Ajouter Werd</button>' +
          '<div class="rech-chips" role="group" aria-label="Niveau des bots">' +
          Object.keys(BOT.NIVEAUX).map(function (id) {
            var n = BOT.NIVEAUX[id];
            return '<button class="rech-chip' +
              (niveauBot === id ? ' actif' : '') + '" type="button" ' +
              'data-esprit-niveau-bot="' + id + '">' + n.icone + ' ' +
              n.nom + '</button>';
          }).join('') + '</div></div>'
        : '') +
      '<p class="partie-note" id="esprit-message" role="alert"></p>' +
      '<button class="btn-partie btn-pret-geant" type="button" ' +
      'id="esprit-lancer">▶ Lancer la partie</button>' +
      '<button class="btn-partie secondaire" type="button" ' +
      'id="esprit-retour">← Retour</button>');
    document.getElementById('esprit-retour').onclick = function () {
      fiche(jeuId);
    };
    contenu.querySelectorAll('[data-retirer]').forEach(function (b) {
      b.onclick = function () {
        noms.splice(Number(b.dataset.retirer), 1);
        sauverNoms(noms); lobbyLocal(jeuId, noms);
      };
    });
    var form = document.getElementById('esprit-form-joueur');
    if (form) form.onsubmit = function (ev) {
      ev.preventDefault();
      var v = document.getElementById('esprit-nom').value.trim().slice(0, 20);
      if (v && !noms.includes(v)) { noms.push(v); sauverNoms(noms); }
      lobbyLocal(jeuId, noms);
    };
    contenu.querySelectorAll('[data-esprit-niveau-bot]').forEach(function (b) {
      b.onclick = function () {
        if (BOT) BOT.sauverNiveau(b.dataset.espritNiveauBot);
        Object.keys(botsLobby).forEach(function (nom) {
          botsLobby[nom] = b.dataset.espritNiveauBot;
        });
        lobbyLocal(jeuId, noms);
      };
    });
    var ajouterBotEsprit = function (base) {
      var nom = BOT ? BOT.nomLibre(base, noms) : base;
      noms.push(nom);
      botsLobby[nom] = BOT ? BOT.choixNiveau() : 'normal';
      lobbyLocal(jeuId, noms);
    };
    var btnBot = document.getElementById('esprit-ajouter-bot');
    if (btnBot) btnBot.onclick = function () { ajouterBotEsprit('Spark'); };
    var btnWerd = document.getElementById('esprit-ajouter-werd');
    if (btnWerd) btnWerd.onclick = function () { ajouterBotEsprit('Werd'); };
    document.getElementById('esprit-lancer').onclick = function () {
      if (noms.length < j.min) {
        document.getElementById('esprit-message').textContent =
          'Il faut au moins ' + j.min + ' joueurs.';
        return;
      }
      var salon = {
        code: 'LOCAL', jeuId: 'esprit', statut: 'lobby', seq: 0,
        hoteId: 'local0', config: { jeu: jeuId },
        joueurs: noms.map(function (n, i) {
          return { id: 'local' + i, pseudo: n, connecte: true, pret: true };
        }),
      };
      var r = L.demarrerEsprit(salon, { jeu: jeuId });
      if (r.erreur) {
        document.getElementById('esprit-message').textContent =
          'Impossible de lancer : ' + r.erreur;
        return;
      }
      var bots = {};
      noms.forEach(function (n, i) {
        if (botsLobby[n]) bots['local' + i] = botsLobby[n];
      });
      sauverNoms(noms.filter(function (n) { return !botsLobby[n]; }));
      local = { salon: salon, jeuId: jeuId, dernierActeur: null,
        gate: true, credite: false, debut: Date.now(), bots: bots };
      rendreLocal();
    };
  }
  // Qui doit agir maintenant (même logique que les tests).
  function acteurDe(salon) {
    var p = salon.jeu, e = p.etat, joueurs = salon.joueurs.map(function (j) {
      return j.id;
    });
    if (p.phase === 'revelation') return salon.hoteId;
    if (e.attendus && e.attendus.length) {
      var restant = e.attendus.find(function (id) {
        return !(e.fait || {})[id];
      });
      if (restant) return restant;
    }
    var role = (e.codeur && e.sousPhase === 'code') ? e.codeur
      : (e.decodeur && e.sousPhase === 'devine') ? e.decodeur
      : (e.defenseur && ['definition', 'defense'].includes(e.sousPhase))
        ? e.defenseur
      : e.transformateur ? e.transformateur
      : (e.partageur && e.sousPhase === 'lots') ? e.partageur
      : (e.partageur && e.sousPhase === 'choix')
        ? e.ordreChoix.find(function (id) { return e.pris[id] === undefined; })
      : (e.avocat && e.sousPhase === 'reponses') ? e.avocat
      : e.passageDe ? e.passageDe
      : (e.acteur && e.sousPhase === 'jeu') ? e.acteur
      : (e.presentateur && e.sousPhase === 'ancre') ? e.presentateur
      : (e.cible && e.sousPhase === 'choix') ? e.cible
      : null;
    return role || joueurs[p.tour];
  }
  function pseudoDe(salon, id) {
    var j = salon.joueurs.find(function (x) { return x.id === id; });
    return j ? j.pseudo : 'Joueur';
  }
  function rendreLocal() {
    var salon = local.salon, p = salon.jeu;
    var acteur = acteurDe(salon);
    /* Spark joue tout seul dans le moteur natif. */
    var niveauBot = local.bots && local.bots[acteur];
    if (niveauBot && p.phase === 'jeu' && global.EMOVIE_BOT_SUPERI) {
      var BOT = global.EMOVIE_BOT_SUPERI;
      montrer('<p class="partie-etape">🤖 ' + esc(pseudoDe(salon, acteur)) + ' ' +
        BOT.NIVEAUX[niveauBot].icone + ' ' + BOT.NIVEAUX[niveauBot].nom +
        '</p><h2>' + esc(pseudoDe(salon, acteur)) + ' réfléchit…</h2>' +
        '<p class="partie-note">' + esc(p.message || '') + '</p>' +
        '<button class="btn-partie secondaire" type="button" ' +
        'id="esprit-quitter">Quitter la partie</button>');
      document.getElementById('esprit-quitter').onclick = fermer;
      var salonRef = salon, acteurRef = acteur;
      setTimeout(function () {
        if (!local || local.salon !== salonRef) return;
        var vueBot = L.vueEsprit(salonRef, acteurRef);
        vueBot.joueurs = salonRef.joueurs;
        var action = BOT.avecBot ? BOT.avecBot(pseudoDe(salonRef, acteurRef), function () {
          return BOT.actionEsprit(niveauBot, vueBot, acteurRef);
        }) : BOT.actionEsprit(niveauBot, vueBot, acteurRef);
        var r = action
          ? L.agirEsprit(salonRef, acteurRef,
              { type: 'action', action: action })
          : { erreur: 'bot_sans_action' };
        if (r.erreur) L.forcerEsprit(salonRef);
        local.dernierActeur = acteurRef;
        local.gate = true;
        if (salonRef.jeu.phase === 'fin') crediterLocal();
        rendreLocal();
      }, BOT.avecBot ? BOT.avecBot(pseudoDe(salon, acteur), function () {
        return BOT.delai(niveauBot); }) : BOT.delai(niveauBot));
      return;
    }
    // Passe le téléphone quand l'acteur change (secrets protégés).
    if (p.phase === 'jeu' && acteur !== local.dernierActeur && local.gate) {
      montrer('<p class="partie-etape">📱 Passe le téléphone</p>' +
        '<h2>À ' + esc(pseudoDe(salon, acteur)) + ' de jouer</h2>' +
        '<button class="btn-partie btn-pret-geant" type="button" ' +
        'id="esprit-cest-moi">C’est moi, je joue</button>' +
        '<button class="btn-partie secondaire" type="button" ' +
        'id="esprit-quitter">Quitter la partie</button>');
      document.getElementById('esprit-cest-moi').onclick = function () {
        local.gate = false; rendreLocal();
      };
      document.getElementById('esprit-quitter').onclick = fermer;
      return;
    }
    var vue = L.vueEsprit(salon, acteur);
    montrer(cadreHtml(salon, vue, acteur, true));
    brancher(salon, vue, acteur, function (action) {
      var r = action.type === 'suivante'
        ? L.agirEsprit(salon, salon.hoteId, { type: 'suivante' })
        : L.agirEsprit(salon, acteur, { type: 'action', action: action });
      if (r.erreur) { messageErreur(r.erreur); return; }
      local.dernierActeur = acteur;
      local.gate = true;
      if (salon.jeu.phase === 'fin') crediterLocal();
      rendreLocal();
    }, {
      quitter: fermer,
      rejouer: function () {
        L.demarrerEsprit(salon, { jeu: local.jeuId });
        local.dernierActeur = null; local.gate = true; local.credite = false;
        local.debut = Date.now();
        rendreLocal();
      },
      retour: function () { fiche(local.jeuId); },
    });
  }
  function crediterLocal() {
    if (local.credite) return;
    local.credite = true;
    try {
      var pseudo = global.EMOVIE_ERREURS &&
        global.EMOVIE_ERREURS.pseudoSalon();
      var moi = local.salon.joueurs.find(function (j) {
        return j.pseudo === pseudo;
      });
      if (!moi) return;
      var p = local.salon.jeu;
      try { global.EMOVIE_AUDIO?.evenement(p.gagnants.includes(moi.id) ? 'grandeVictoire' : 'grandeDefaite', { id: 'esprit-local-' + local.debut }); } catch (e) {}
      if (!global.QIDUEL_PROG) return;
      global.QIDUEL_PROG.finDePartie({
        id: 'esprit-local-' + local.debut, jeu: 'esprit-' + local.jeuId,
        mode: 'local', univers: 'esprit',
        resultat: p.gagnants.includes(moi.id) ? 'victoire' : 'defaite',
        score: p.scores[moi.id], dureeMs: Date.now() - local.debut,
        joueurs: local.salon.joueurs.length,
      });
    } catch (e) { /* progression jamais bloquante */ }
  }

  /* ---------- En ligne ---------- */
  function ouvrirOnline(jeuId, codeInvitation, direct) {
    var j = L.JEU_PAR_ID[jeuId];
    var CF = global.EMOVIE_SALONS_CF;
    if (!CF || !CF.ouvrirJeuCF) {
      if (global.toast) global.toast('Salons en ligne indisponibles.');
      return;
    }
    var credite = false, debut = Date.now();
    CF.ouvrirJeuCF({
      jeuId: 'esprit', nom: j.nom, icone: j.icone,
      accroche: j.min + ' à ' + j.max + ' joueurs, par code',
      regle: j.regle, minJoueurs: j.min, joueursMax: j.max,
      format: 'libre', config: { jeu: jeuId },
      codeInvitation: codeInvitation || '', rejoindreAuto: !!direct,
      /* Lien direct vers CE jeu Savoir (pas le lobby générique) :
         l'invité arrive sur l'écran du bon jeu, code prérempli. */
      lienInvitation: function (code) {
        var L2 = global.QIDUEL_LOBBIES;
        return L2 && L2.lienInvitation ? L2.lienInvitation(global.location.href, code)
          : String(global.location.href).replace(/#.*$/, '') + '?salon=' + encodeURIComponent(code);
      },
      cleRendu: function (salon, monId) {
        var p = salon.partie;
        if (!p) return 'lobby|' + salon.seq;
        // Ne pas écraser une saisie quand un autre joueur agit :
        // re-rendre seulement si mon état d'action change.
        var e = p.etat || {};
        var monTour = acteurDe({ jeu: p, joueurs: salon.joueurs,
          hoteId: salon.hoteId }) === monId;
        return [p.phase, p.manche, e.sousPhase, monTour,
          e.fait && e.fait[monId] ? 1 : 0,
          p.phase === 'revelation' || p.phase === 'fin' ? salon.seq : '',
        ].join('|');
      },
      rendrePartie: function rendrePartie(ctx, partie, jeSuisHote) {
        var salon = ctx.salon;
        if (partie.phase === 'fin' && !credite) {
          credite = true;
          try {
            if (global.QIDUEL_PROG) global.QIDUEL_PROG.finDePartie({
              // Id stable par partie (partieNo serveur) : seq bougeait
              // après la fin et doublait l'XP au rechargement.
              id: 'esprit-' + ctx.code + '-' + (salon.partieNo || 0),
              jeu: 'esprit-' + jeuId, mode: 'online', univers: 'esprit',
              resultat: partie.gagnants.includes(ctx.monId)
                ? 'victoire' : 'defaite',
              score: partie.scores[ctx.monId] || 0,
              dureeMs: Date.now() - debut,
              joueurs: salon.joueurs.length,
            });
          } catch (e) { /* jamais bloquant */ }
        }
        ctx.montrer(cadreHtml(salon, partie, ctx.monId, false, jeSuisHote));
        brancher(salon, partie, ctx.monId, function (action) {
          if (action.type === 'suivante')
            ctx.envoyer({ type: 'jeu', action: 'suivante' });
          else
            ctx.envoyer({ type: 'jeu', action: 'action',
              actionClient: action });
        }, {
          quitter: ctx.quitter,
          rejouer: jeSuisHote ? function () {
            credite = false; debut = Date.now();
            ctx.envoyer({ type: 'rejouer' });
          } : null,
          retour: null,
          forcer: jeSuisHote ? function () {
            ctx.envoyer({ type: 'forcer' });
          } : null,
          rerendre: function () { rendrePartie(ctx, partie, jeSuisHote); },
        });
      },
    });
  }

  /* ---------- Rendu commun local / en ligne ---------- */
  var sel = {}, cleSel = '';
  function messageErreur(code) {
    var el = document.getElementById('esprit-message');
    var textes = {
      pas_ton_tour: 'Ce n’est pas ton tour.', deja_fait: 'Déjà envoyé.',
      expression_invalide: 'Expression invalide : utilise les dés, une fois chacun.',
      pose_invalide: 'Pose impossible ici.', liaison_invalide: 'Liaison impossible.',
      code_invalide: 'Code invalide : 4 symboles.', pas_zero: 'La charge n’est pas à zéro.',
      repartition_invalide: 'Total : 20 soldats exactement.',
      valeurs_invalides: 'Total : 10 points exactement.',
      lots_invalides: 'Chaque bien dans un lot, aucun lot vide.',
      texte_vide: 'Écris quelque chose d’abord.',
      accusation_invalide: 'Tu ne peux pas accuser maintenant.',
    };
    if (el) el.textContent = textes[code] || 'Action refusée, réessaie.';
  }
  function scoresHtml(salon, vue, monId) {
    return '<div class="scores-partie">' + salon.joueurs.map(function (j) {
      var actif = vue.tourId === j.id && vue.phase === 'jeu';
      return '<span class="' + (actif ? 'actif' : '') + '">' +
        esc(j.pseudo) + (j.id === monId ? ' (toi)' : '') + ' · ' +
        (vue.scores[j.id] == null ? 0 : vue.scores[j.id]) + '</span>';
    }).join('') + '</div>';
  }
  function cadreHtml(salon, vue, monId, estLocal, jeSuisHote) {
    var j = L.JEU_PAR_ID[vue.jeu];
    var cle = vue.jeu + '|' + vue.manche + '|' + vue.etat.sousPhase +
      '|' + vue.phase;
    if (cle !== cleSel) { cleSel = cle; sel = {}; }
    var html = '<p class="partie-etape">' + j.icone + ' ' + esc(j.nom) +
      (vue.manchesTotal > 1
        ? ' · manche ' + vue.manche + '/' + vue.manchesTotal : '') +
      (estLocal ? ' · local' : ' · salon ' + esc(salon.code)) + '</p>' +
      scoresHtml(salon, vue, monId);
    if (vue.phase === 'fin') {
      var noms = vue.gagnants.map(function (id) {
        return pseudoDe(salon, id);
      }).join(' et ');
      html += '<h2>🏆 ' + esc(noms) + ' gagne' +
        (vue.gagnants.length > 1 ? 'nt' : '') + ' !</h2>' +
        '<p class="partie-note">' + esc(vue.message || '') + '</p>' +
        '<button class="btn-partie" type="button" id="esprit-rejouer">' +
        '↻ Rejouer</button>' +
        '<button class="btn-partie secondaire" type="button" ' +
        'id="esprit-retour-liste">← Tous les jeux L’Esprit</button>' +
        '<button class="btn-partie secondaire" type="button" ' +
        'id="esprit-quitter">Quitter</button>';
      return html;
    }
    if (vue.phase === 'revelation') {
      html += '<h2>Manche terminée</h2><p class="partie-note">' +
        esc(vue.etat.resume || vue.message || '') + '</p>' +
        ((estLocal || jeSuisHote)
          ? '<button class="btn-partie btn-pret-geant" type="button" ' +
            'data-esprit-action="{&quot;type&quot;:&quot;suivante&quot;}">' +
            'Manche suivante →</button>'
          : '<p class="partie-note">L’hôte lance la manche suivante…</p>') +
        '<button class="btn-partie secondaire" type="button" ' +
        'id="esprit-quitter">Quitter</button>';
      return html;
    }
    var acteur = acteurDe({ jeu: vue, joueurs: salon.joueurs,
      hoteId: salon.hoteId });
    var aMoi = estLocal || acteur === monId ||
      (vue.attendus || []).includes(monId);
    html += '<p class="partie-note">' + esc(vue.message || '') + '</p>' +
      '<p class="partie-note" id="esprit-message" role="alert"></p>';
    if (!aMoi) {
      var attente = (vue.attendus && vue.attendus.length)
        ? vue.attendus.map(function (id) { return pseudoDe(salon, id); })
            .join(', ')
        : pseudoDe(salon, acteur);
      html += '<h2>⏳ En attente de ' + esc(attente) + '…</h2>' +
        plateauHtml(salon, vue, monId, false);
    } else {
      html += controlesHtml(salon, vue, monId);
    }
    if (!estLocal && jeSuisHote)
      html += '<button class="btn-partie secondaire" type="button" ' +
        'id="esprit-forcer">Un téléphone a disparu : avancer</button>';
    html += '<button class="btn-partie secondaire" type="button" ' +
      'id="esprit-quitter">Quitter la partie</button>';
    return html;
  }
  function btn(action, label, cls) {
    return '<button class="btn-partie ' + (cls || '') +
      '" type="button" data-esprit-action="' +
      esc(JSON.stringify(action)) + '">' + label + '</button>';
  }
  function grilleHtml(cellules, taille, classe) {
    return '<div class="esprit-grille ' + (classe || '') +
      '" style="grid-template-columns:repeat(' + taille + ',1fr)">' +
      cellules.join('') + '</div>';
  }
  function plateauHtml(salon, vue, monId, actif) {
    // Plateaux visibles même en attente (grilles, curseur, charge…).
    var e = vue.etat;
    switch (vue.jeu) {
      case 'bras-de-fer-ph':
        return '<p class="esprit-grand">pH ' + e.curseur + '</p>' +
          '<div class="esprit-curseur"><span style="left:' +
          (e.curseur / 14 * 100) + '%"></span></div>' +
          '<p class="partie-note">🧪 Acide ← → Base 🧼 · ton camp : ' +
          esc(e.camps[monId] || '') + ' · gouttes : ' +
          (e.gouttes[monId] == null ? '?' : e.gouttes[monId]) + '</p>';
      case 'valence':
        return grilleHtml(e.grille.map(function (c, i) {
          return '<span class="esprit-case' + (c && c.scoree ? ' scoree' : '') +
            '">' + (c ? esc(c.atome) : '') + '</span>';
        }), 5);
      case 'empire-rectangles':
        return grilleHtml(e.grille.map(function (c) {
          return '<span class="esprit-case empire-' + c + '"></span>';
        }), 10, 'esprit-grille-10');
      case 'dernier-jeton':
        return '<p class="esprit-grand">' + '🪙'.repeat(Math.min(21, e.jetons)) +
          '</p><p class="partie-note">' + e.jetons + ' jetons</p>';
      case 'court-circuit': {
        var cellules = [];
        for (var i = 0; i < 25; i++) {
          var fils = e.fils.filter(function (l) {
            return l.split('-').map(Number).includes(i);
          }).length;
          cellules.push('<span class="esprit-case">' +
            (i % 5 === 0 ? '🔋' : i % 5 === 4 ? '💡' : fils ? '━' : '·') +
            '</span>');
        }
        return grilleHtml(cellules, 5) +
          '<p class="partie-note">Fils : ' + e.fils.length +
          ' · barrées : ' + e.barres.length + ' · ton camp : ' +
          esc(e.camps[monId] || '') + '</p>';
      }
      case 'laser-miroirs':
        return grilleHtml(e.grille.map(function (c, i) {
          return '<span class="esprit-case">' +
            (e.etoiles.includes(i)
              ? (e.touchees.includes(i) ? '🌟' : '⭐')
              : c ? esc(c) : i === 12 ? '🔦' : '') + '</span>';
        }), 6);
      case 'grand-prix-inertie': {
        var cellules2 = [];
        e.circuit.forEach(function (ligne, y) {
          [...ligne].forEach(function (c, x) {
            var voiture = salon.joueurs.findIndex(function (j) {
              var v = e.voitures[j.id];
              return v && v.x === x && v.y === y;
            });
            cellules2.push('<span class="esprit-case' +
              (c === '#' ? ' mur' : '') + '">' +
              (voiture >= 0 ? '🏎️' : c === 'F' ? '🏁' : '') + '</span>');
          });
        });
        return grilleHtml(cellules2, 12, 'esprit-grille-12');
      }
      case 'bascule': {
        var positions = [-5, -4, -3, -2, -1, 0, 1, 2, 3, 4, 5];
        return grilleHtml(positions.map(function (pos) {
          var pose = e.poses[pos];
          return '<span class="esprit-case">' +
            (pos === 0 ? '▲' : pose ? pose.poids : pos) + '</span>';
        }), 11, 'esprit-grille-11') +
          '<p class="partie-note">Somme : ' + e.somme +
          ' (entre −10 et +10)</p>';
      }
      case 'flotte-ou-coule':
        return '<p class="esprit-grand">🚢 ' + e.charge + '</p>' +
          '<p class="partie-note">Charge actuelle · ton dé secret : ' +
          (e.prive && e.prive.de ? e.prive.de : '?') + ' · vies : ' +
          salon.joueurs.map(function (j) {
            return esc(j.pseudo) + ' ' + '❤️'.repeat(Math.max(0, e.vies[j.id]));
          }).join(' · ') + '</p>';
      default: return '';
    }
  }

  function saisie(id, placeholder, type) {
    return '<label class="sr" for="' + id + '">' + esc(placeholder) +
      '</label><input id="' + id + '" type="' + (type || 'text') +
      '" maxlength="200" autocomplete="off" placeholder="' +
      esc(placeholder) + '">';
  }
  function controlesHtml(salon, vue, monId) {
    var e = vue.etat, html = plateauHtml(salon, vue, monId, true);
    switch (vue.jeu) {
      case 'molecule-express':
        if (e.sousPhase === 'draft') {
          html += '<p class="partie-note">Ta main : ' +
            esc((e.mains[monId] || []).join(' ') || '—') + '</p>' +
            '<div class="esprit-choix">' + [...new Set(e.pool)].map(function (a) {
              return btn({ atome: a }, a + ' ×' +
                e.pool.filter(function (x) { return x === a; }).length);
            }).join('') + '</div>';
        } else {
          html += '<p class="partie-note">Ta main : ' +
            esc((e.mains[monId] || []).join(' ')) + '</p>' +
            '<p class="partie-note">H₂/O₂/N₂/HCl = 2 · H₂O = 3 · CO₂ = 4 · NH₃ = 5 · CH₄ = 6</p>' +
            btn({ kind: 'former' }, '⚗️ Former mes molécules');
        }
        break;
      case 'charge-zero':
        html += '<p class="esprit-grand">' + esc(e.ions.join(' ') || '—') +
          '</p><p class="partie-note">Charge : ' +
          (e.charge > 0 ? '+' : '') + e.charge + ' · lancers : ' +
          e.ions.length + '/6</p>' +
          btn({ kind: 'lancer' }, '🎲 Lancer un ion') +
          (e.charge === 0 && e.ions.length >= 2
            ? btn({ kind: 'stop' }, '✓ Stop, charge zéro (+' +
              e.ions.length + ')') : '');
        break;
      case 'bras-de-fer-ph':
        html += '<div class="esprit-choix">' + [0, 1, 2, 3].map(function (m) {
          return btn({ mise: m }, '💧 ' + m);
        }).join('') + '</div>';
        break;
      case 'valence': {
        var atome = sel.atome || 'O';
        html += '<div class="esprit-choix">' + ['H', 'O', 'N', 'C'].map(
          function (a) {
            return '<button class="btn-partie ' +
              (a === atome ? '' : 'secondaire') +
              '" type="button" data-esprit-sel="atome" data-valeur="' + a +
              '">' + a + '</button>';
          }).join('') + '</div>' +
          '<p class="partie-note">Touche une case libre : elle se relie ' +
          'aux voisins possibles. H=1 liaison, O=2, N=3, C=4.</p>' +
          grilleHtml(e.grille.map(function (c, i) {
            return c
              ? '<span class="esprit-case' + (c.scoree ? ' scoree' : '') +
                '">' + esc(c.atome) + '</span>'
              : '<button class="esprit-case esprit-case-btn" type="button" ' +
                'data-esprit-valence="' + i + '" aria-label="Case ' +
                (i + 1) + '"></button>';
          }), 5) +
          btn({ kind: 'passer' }, 'Passer', 'secondaire');
        break;
      }
      case 'formule-secrete': {
        var courant = sel.code || [];
        html += '<p class="esprit-grand">' +
          (courant.join(' ') || '— — — —') + '</p>' +
          (e.essais.length
            ? '<p class="partie-note">' + e.essais.map(function (x) {
                return esc(x.prop.join('-')) + ' ' + '●'.repeat(x.noirs) +
                  '○'.repeat(x.blancs);
              }).join('<br>') + '</p>' : '') +
          '<div class="esprit-choix">' + ['H', 'C', 'N', 'O', 'S', 'P'].map(
            function (s) {
              return '<button class="btn-partie secondaire" type="button" ' +
                'data-esprit-symbole="' + s + '">' + s + '</button>';
            }).join('') + '</div>' +
          '<button class="btn-partie secondaire" type="button" ' +
          'id="esprit-code-effacer">Effacer</button>' +
          (courant.length === 4
            ? btn({ code: courant }, e.sousPhase === 'code'
                ? '🔐 Cacher ce code' : 'Proposer') : '');
        break;
      }
      case 'cible-folle': {
        var expr = sel.expression || '';
        html += '<p class="esprit-grand">Cible : ' + e.cible + '</p>' +
          '<p class="partie-note">Dés : ' + e.des.join(' · ') +
          ' · 60 secondes</p><p class="esprit-grand">' +
          esc(expr || '…') + '</p><div class="esprit-choix">' +
          e.des.map(function (d) {
            return '<button class="btn-partie secondaire" type="button" ' +
              'data-esprit-expr="' + d + '">' + d + '</button>';
          }).join('') +
          ['+', '−', '×', '÷', '(', ')'].map(function (op) {
            return '<button class="btn-partie secondaire" type="button" ' +
              'data-esprit-expr="' + op + '">' + op + '</button>';
          }).join('') + '</div>' +
          '<button class="btn-partie secondaire" type="button" ' +
          'id="esprit-expr-effacer">Effacer</button>' +
          (expr ? btn({ expression: expr }, 'Envoyer') : '');
        break;
      }
      case 'empire-rectangles': {
        var inverse = !!sel.inverse;
        var w = inverse ? e.des[1] : e.des[0];
        var h = inverse ? e.des[0] : e.des[1];
        html = '<p class="partie-note">Dés : ' + e.des.join(' et ') +
          ' → rectangle ' + w + '×' + h +
          '. Touche la case en haut à gauche.</p>' +
          '<button class="btn-partie secondaire" type="button" ' +
          'id="esprit-inverse">↻ Tourner le rectangle</button>' +
          grilleHtml(e.grille.map(function (c, i) {
            return c === -1
              ? '<button class="esprit-case empire--1 esprit-case-btn" ' +
                'type="button" data-esprit-empire="' + i +
                '" aria-label="Case ' + (i + 1) + '"></button>'
              : '<span class="esprit-case empire-' + c + '"></span>';
          }), 10, 'esprit-grille-10') +
          btn({ kind: 'passer' }, 'Passer (ne rentre pas)', 'secondaire');
        break;
      }
      case 'dernier-jeton':
        html += '<div class="esprit-choix">' + [1, 2, 3]
          .filter(function (k) { return k <= e.jetons; })
          .map(function (k) {
            return btn({ nombre: k }, 'Retirer ' + k);
          }).join('') + '</div>';
        break;
      case 'bataille-zones': {
        var zones = sel.zones || [4, 4, 4, 4, 4];
        html += zones.map(function (v, z) {
          return '<div class="esprit-ligne"><span>Zone ' + (z + 1) +
            ' (' + (z + 1) + ' pts)</span>' +
            '<button class="btn-partie secondaire" type="button" ' +
            'data-esprit-zone="' + z + '" data-delta="-1">−</button>' +
            '<b>' + v + '</b>' +
            '<button class="btn-partie secondaire" type="button" ' +
            'data-esprit-zone="' + z + '" data-delta="1">+</button></div>';
        }).join('') + '<p class="partie-note">Total : ' +
          zones.reduce(function (s, v) { return s + v; }, 0) + '/20</p>' +
          btn({ zones: zones }, '🛡️ Déployer en secret');
        break;
      }
      case 'tresor-distance':
        html += grilleHtml(Array.from({ length: 49 }, function (_, i) {
          var essai = (e.essais || []).find(function (x) { return x.cell === i; });
          return '<button class="esprit-case esprit-case-btn" type="button" ' +
            'data-esprit-tresor="' + i + '">' +
            (essai ? essai.dist : '') + '</button>';
        }), 7) +
          '<p class="partie-note">' + (e.sousPhase === 'cache'
            ? 'Touche la case où cacher ton trésor.'
            : 'Touche une case : on te dira la distance.') + '</p>';
        break;
      case 'contre-exemple':
        if (e.sousPhase === 'definition') {
          html += '<h2>Définis « ' + esc(e.mot) + ' »</h2>' +
            saisie('esprit-texte', 'Ta définition') +
            '<button class="btn-partie" type="button" ' +
            'data-esprit-lire="texte">Publier la définition</button>';
        } else if (e.sousPhase === 'propositions') {
          html += '<p class="partie-note">« ' + esc(e.mot) + ' : ' +
            esc(e.definition) + ' »</p>' +
            saisie('esprit-texte', 'Ton contre-exemple (vide = passer)') +
            '<button class="btn-partie" type="button" ' +
            'data-esprit-lire="texte">Envoyer</button>';
        } else if (e.sousPhase === 'defense') {
          html += '<p class="partie-note">' + e.propositions.map(function (p) {
            return '• ' + esc(p.texte);
          }).join('<br>') + '</p>' +
            (e.corrections < 2
              ? saisie('esprit-texte', 'Définition corrigée') +
                '<button class="btn-partie" type="button" ' +
                'data-esprit-lire="corriger">Corriger (' +
                (2 - e.corrections) + ' restantes)</button>'
              : '') +
            btn({ kind: 'defendre' }, '⚖️ Défendre et voter');
        } else {
          html += votesHtml(e.propositions.map(function (p) {
            return p.texte;
          }), 'Ce contre-exemple casse-t-il la définition ?');
        }
        break;
      case 'bateau-thesee':
        html += '<h2>' + esc(e.objet) + '</h2>' +
          '<p class="partie-note">Gain en jeu : +' + e.gainManche +
          '. Un trait est essentiel, en secret.</p>' +
          e.traits.map(function (t, i) {
            return t.change
              ? '<p class="partie-note">✓ ' + esc(t.nom) + ' : ' +
                esc(t.valeur) + '</p>'
              : btn({ trait: i }, esc(t.nom) + ' : ' + esc(t.valeur) +
                  ' → ' + esc(t.alternative));
          }).join('') +
          btn({ kind: 'stop' }, '✋ Je m’arrête (+' + e.gainManche + ')',
            'secondaire');
        break;
      case 'voile-ignorance':
        if (e.sousPhase === 'valeurs') {
          var valeurs = sel.valeurs || [2, 2, 2, 2, 1, 1];
          var biens = ['🏠 Maison', '🍞 Nourriture', '💊 Santé', '📚 Livres',
            '🎸 Musique', '🚲 Vélo'];
          html += biens.map(function (b, i) {
            return '<div class="esprit-ligne"><span>' + b + '</span>' +
              '<button class="btn-partie secondaire" type="button" ' +
              'data-esprit-valeur="' + i + '" data-delta="-1">−</button>' +
              '<b>' + valeurs[i] + '</b>' +
              '<button class="btn-partie secondaire" type="button" ' +
              'data-esprit-valeur="' + i + '" data-delta="1">+</button></div>';
          }).join('') + '<p class="partie-note">Total : ' +
            valeurs.reduce(function (s, v) { return s + v; }, 0) + '/10</p>' +
            btn({ valeurs: valeurs }, '🎭 Valider en secret');
        } else if (e.sousPhase === 'lots') {
          var biens2 = ['🏠 Maison', '🍞 Nourriture', '💊 Santé', '📚 Livres',
            '🎸 Musique', '🚲 Vélo'];
          var lots = sel.lots || biens2.map(function (_, i) {
            return i % salon.joueurs.length;
          });
          html += '<p class="partie-note">Touche un bien pour changer ' +
            'son lot. Les autres choisiront avant toi.</p>' +
            biens2.map(function (b, i) {
              return '<button class="btn-partie secondaire" type="button" ' +
                'data-esprit-lot-bien="' + i + '">' + b + ' → Lot ' +
                (lots[i] + 1) + '</button>';
            }).join('') +
            '<button class="btn-partie" type="button" ' +
            'id="esprit-lots-valider">Publier les lots</button>';
        } else {
          var biens3 = ['🏠', '🍞', '💊', '📚', '🎸', '🚲'];
          html += e.lots.map(function (lot, i) {
            var pris = Object.values(e.pris).includes(i);
            return pris
              ? '<p class="partie-note">Lot ' + (i + 1) + ' : déjà pris</p>'
              : btn({ lot: i }, 'Lot ' + (i + 1) + ' : ' +
                  lot.map(function (b) { return biens3[b]; }).join(' '));
          }).join('');
        }
        break;
      case 'pacte-poignard':
        html += '<div class="esprit-choix">' +
          btn({ choix: 'pacte' }, '🤝 Pacte') +
          btn({ choix: 'poignard' }, '🗡️ Poignard') + '</div>' +
          '<p class="partie-note">🤝🤝 = 3 chacun · 🗡️🗡️ = 1 · ' +
          '🗡️ contre 🤝 = 5 et 0.</p>';
        break;
      case 'avocat-absurde':
        if (e.sousPhase === 'objections') {
          html += saisie('esprit-texte', 'Ton objection (vide = passer)') +
            '<button class="btn-partie" type="button" ' +
            'data-esprit-lire="texte">Envoyer l’objection</button>';
        } else if (e.sousPhase === 'reponses') {
          html += e.objections.map(function (o, i) {
            return '<p class="partie-note">Objection : ' + esc(o.texte) +
              '</p>' + saisie('esprit-reponse-' + i, 'Ta réponse');
          }).join('') +
            '<button class="btn-partie" type="button" ' +
            'id="esprit-reponses-valider">Plaider !</button>';
        } else {
          html += votesHtml(e.objections.map(function (o) {
            return o.texte + ' → ' + (o.reponse || '(rien)');
          }), 'La réponse tient-elle ?');
        }
        break;
      case 'grand-prix-inertie': {
        var v = e.voitures[monId];
        html += '<p class="partie-note">Ta vitesse : (' + v.vx + ', ' +
          v.vy + '). Choisis le changement.</p>' +
          '<div class="esprit-choix">' +
          [[-1, -1], [0, -1], [1, -1], [-1, 0], [0, 0], [1, 0],
           [-1, 1], [0, 1], [1, 1]].map(function (d) {
            return btn({ dvx: d[0], dvy: d[1] },
              (d[0] < 0 ? '←' : d[0] > 0 ? '→' : '·') +
              (d[1] < 0 ? '↑' : d[1] > 0 ? '↓' : ''));
          }).join('') + '</div>';
        break;
      }
      case 'bascule': {
        var poids = sel.poids || (e.poids[monId] || [])[0];
        html = '<div class="esprit-choix">' + (e.poids[monId] || []).map(
          function (w) {
            return '<button class="btn-partie ' +
              (w === poids ? '' : 'secondaire') +
              '" type="button" data-esprit-sel="poids" data-valeur="' + w +
              '">Poids ' + w + '</button>';
          }).join('') + '</div>' +
          grilleHtml([-5, -4, -3, -2, -1, 0, 1, 2, 3, 4, 5].map(
            function (pos) {
              var pose = e.poses[pos];
              if (pos === 0) return '<span class="esprit-case">▲</span>';
              if (pose) return '<span class="esprit-case">' +
                pose.poids + '</span>';
              return '<button class="esprit-case esprit-case-btn" ' +
                'type="button" data-esprit-bascule="' + pos + '">' +
                pos + '</button>';
            }), 11, 'esprit-grille-11') +
          '<p class="partie-note">Somme : ' + e.somme +
          ' · effet = poids × position.</p>';
        break;
      }
      case 'court-circuit': {
        var depart = sel.depart;
        html = grilleHtml(Array.from({ length: 25 }, function (_, i) {
          return '<button class="esprit-case esprit-case-btn' +
            (depart === i ? ' choisi' : '') + '" type="button" ' +
            'data-esprit-circuit="' + i + '">' +
            (i % 5 === 0 ? '🔋' : i % 5 === 4 ? '💡' : '·') + '</button>';
        }), 5) +
          '<p class="partie-note">Fils : ' + e.fils.length + ' · barrées : ' +
          e.barres.length + ' · ton camp : ' + esc(e.camps[monId] || '') +
          '. Touche deux points voisins.</p>';
        break;
      }
      case 'laser-miroirs': {
        var miroir = sel.miroir || '/';
        html = '<div class="esprit-choix">' + ['/', '\\'].map(function (m) {
          return '<button class="btn-partie ' +
            (m === miroir ? '' : 'secondaire') +
            '" type="button" data-esprit-sel="miroir" data-valeur="' +
            esc(m) + '">Miroir ' + esc(m) + '</button>';
        }).join('') + '</div>' +
          grilleHtml(e.grille.map(function (c, i) {
            if (e.etoiles.includes(i))
              return '<span class="esprit-case">' +
                (e.touchees.includes(i) ? '🌟' : '⭐') + '</span>';
            if (c) return '<span class="esprit-case">' + esc(c) + '</span>';
            if (i % 6 === 0)
              return '<span class="esprit-case">' +
                (i === 12 ? '🔦' : '') + '</span>';
            return '<button class="esprit-case esprit-case-btn" ' +
              'type="button" data-esprit-laser="' + i +
              '" aria-label="Case ' + (i + 1) + '"></button>';
          }), 6) +
          btn({ kind: 'passer' }, 'Passer', 'secondaire');
        break;
      }
      case 'flotte-ou-coule':
        html += '<div class="esprit-choix">' + [1, 2, 3, 4].map(function (k) {
          return btn({ kind: 'caisse', poids: k }, '📦 +' + k);
        }).join('') + '</div>' +
          (e.charge && monId !== e.dernierChargeur
            ? btn({ kind: 'coule' }, '🚢 Coule !') : '');
        break;
      case 'piege-couleur':
        if (e.sousPhase === 'pret') {
          html += '<p class="partie-note">10 cartes : touche la couleur ' +
            'du carré, pas le mot. Erreur = +2 secondes.</p>' +
            btn({ kind: 'go' }, '▶ Go !');
        } else {
          var nomsC = ['rouge', 'bleu', 'vert', 'jaune', 'violet', 'orange'];
          var carres = ['🟥', '🟦', '🟩', '🟨', '🟪', '🟧'];
          var carte = e.cartes[e.index];
          html += '<p class="partie-note">Carte ' + (e.index + 1) +
            '/10 · erreurs : ' + e.erreurs + '</p>' +
            '<p class="esprit-grand">' +
            esc(nomsC[carte.mot].toUpperCase()) + ' ' + carres[carte.carre] +
            '</p><div class="esprit-choix">' + nomsC.map(function (n, i) {
              return btn({ kind: 'repondre', couleur: n },
                carres[i] + ' ' + n);
            }).join('') + '</div>';
        }
        break;
      case 'valise-fantome':
        html += '<p class="partie-note">La valise contient ' +
          e.sequence.length + ' objet(s). Récite-les dans l’ordre, ' +
          'séparés par des virgules, puis ajoute le tien.</p>' +
          saisie('esprit-texte', 'clé, ballon, mangue…') +
          '<button class="btn-partie" type="button" ' +
          'data-esprit-lire="sequence">🧳 Réciter</button>';
        break;
      case 'ton-cache':
        if (e.sousPhase === 'jeu') {
          html += '<p class="partie-note">Ton émotion secrète : <b>' +
            esc(e.prive && e.prive.emotion || '?') + '</b>. Dis à voix ' +
            'haute : « Le bus arrive à midi ».</p>' +
            btn({ kind: 'dit' }, '🎙️ C’est dit, à eux de deviner');
        } else {
          html += '<div class="esprit-choix">' +
            ['joie', 'colère', 'peur', 'tristesse', 'surprise', 'ennui'].map(
              function (em) { return btn({ emotion: em }, em); }).join('') +
            '</div>';
        }
        break;
      case 'ancre':
        if (e.sousPhase === 'ancre') {
          html += '<div class="esprit-points">' + e.points.map(function (pt) {
            return '<span style="left:' + pt[0] + '%;top:' + pt[1] +
              '%"></span>';
          }).join('') + '</div>' +
            '<p class="partie-note">Montre les points 3 secondes aux ' +
            'autres, puis annonce un nombre pour les influencer. ' +
            '(Toi seul sais : ' + (e.prive && e.prive.nombre) + ')</p>' +
            saisie('esprit-nombre', 'Ton nombre d’influence', 'number') +
            '<button class="btn-partie" type="button" ' +
            'data-esprit-lire="nombre">⚓ Annoncer</button>';
        } else {
          html += '<p class="partie-note">Ancre annoncée : ' + e.ancre +
            '. Combien de points y avait-il vraiment ?</p>' +
            saisie('esprit-nombre', 'Ton estimation', 'number') +
            '<button class="btn-partie" type="button" ' +
            'data-esprit-lire="nombre">Estimer</button>';
        }
        break;
      case 'dans-ta-tete':
        if (e.sousPhase === 'options') {
          html += saisie('esprit-texte', 'Une option pour la cible') +
            '<button class="btn-partie" type="button" ' +
            'data-esprit-lire="texte">Proposer</button>';
        } else if (e.sousPhase === 'choix') {
          var opt = sel.option;
          html += '<div class="esprit-choix">' + e.options.map(
            function (o, i) {
              return '<button class="btn-partie ' +
                (opt === i ? '' : 'secondaire') +
                '" type="button" data-esprit-sel="option" data-valeur="' +
                i + '">' + esc(o) + '</button>';
            }).join('') + '</div>' +
            saisie('esprit-texte', 'Ton indice (vrai ou faux)') +
            '<button class="btn-partie" type="button" ' +
            'data-esprit-lire="choix-tete">Choisir en secret</button>';
        } else {
          html += '<div class="esprit-choix">' + e.options.map(
            function (o, i) { return btn({ option: i }, esc(o)); }
          ).join('') + '</div>';
        }
        break;
      default:
        html += '<p class="partie-note">À toi de jouer.</p>';
    }
    return html;
  }
  function votesHtml(textes, question) {
    var votes = sel.votes || textes.map(function () { return true; });
    return '<p class="partie-note">' + esc(question) + '</p>' +
      textes.map(function (t, i) {
        return '<div class="esprit-ligne"><span>' + esc(t) + '</span>' +
          '<button class="btn-partie ' + (votes[i] ? '' : 'secondaire') +
          '" type="button" data-esprit-vote="' + i + '">' +
          (votes[i] ? '✓ Oui' : '✕ Non') + '</button></div>';
      }).join('') +
      '<button class="btn-partie" type="button" id="esprit-votes-valider">' +
      'Envoyer mes votes</button>';
  }

  function brancher(salon, vue, monId, dispatch, options) {
    options = options || {};
    var rerendre = options.rerendre || function () {
      if (local) rendreLocal();
    };
    contenu.querySelectorAll('[data-esprit-action]').forEach(function (b) {
      b.onclick = function () {
        b.disabled = true;
        try { dispatch(JSON.parse(b.dataset.espritAction)); }
        catch (e) { b.disabled = false; }
      };
    });
    contenu.querySelectorAll('[data-esprit-sel]').forEach(function (b) {
      b.onclick = function () {
        var v = b.dataset.valeur;
        sel[b.dataset.espritSel] = /^\d+$/.test(v) ? Number(v) : v;
        rerendre();
      };
    });
    var lire = function (id) {
      var el = document.getElementById(id);
      return el ? el.value.trim() : '';
    };
    contenu.querySelectorAll('[data-esprit-lire]').forEach(function (b) {
      b.onclick = function () {
        var quoi = b.dataset.espritLire;
        if (quoi === 'texte') dispatch({ texte: lire('esprit-texte') });
        else if (quoi === 'corriger')
          dispatch({ kind: 'corriger', texte: lire('esprit-texte') });
        else if (quoi === 'sequence')
          dispatch({ sequence: lire('esprit-texte').split(',')
            .map(function (s) { return s.trim(); }).filter(Boolean) });
        else if (quoi === 'nombre')
          dispatch({ nombre: Number(lire('esprit-nombre')) });
        else if (quoi === 'choix-tete')
          dispatch({ option: sel.option, indice: lire('esprit-texte') });
      };
    });
    contenu.querySelectorAll('[data-esprit-symbole]').forEach(function (b) {
      b.onclick = function () {
        sel.code = sel.code || [];
        if (sel.code.length < 4) sel.code.push(b.dataset.espritSymbole);
        rerendre();
      };
    });
    var effCode = document.getElementById('esprit-code-effacer');
    if (effCode) effCode.onclick = function () { sel.code = []; rerendre(); };
    contenu.querySelectorAll('[data-esprit-expr]').forEach(function (b) {
      b.onclick = function () {
        sel.expression = (sel.expression || '') + b.dataset.espritExpr;
        rerendre();
      };
    });
    var effExpr = document.getElementById('esprit-expr-effacer');
    if (effExpr) effExpr.onclick = function () {
      sel.expression = ''; rerendre();
    };
    contenu.querySelectorAll('[data-esprit-zone]').forEach(function (b) {
      b.onclick = function () {
        sel.zones = sel.zones || [4, 4, 4, 4, 4];
        var z = Number(b.dataset.espritZone);
        sel.zones[z] = Math.max(0, sel.zones[z] + Number(b.dataset.delta));
        rerendre();
      };
    });
    contenu.querySelectorAll('[data-esprit-valeur]').forEach(function (b) {
      b.onclick = function () {
        sel.valeurs = sel.valeurs || [2, 2, 2, 2, 1, 1];
        var i = Number(b.dataset.espritValeur);
        sel.valeurs[i] = Math.max(0, sel.valeurs[i] + Number(b.dataset.delta));
        rerendre();
      };
    });
    contenu.querySelectorAll('[data-esprit-lot-bien]').forEach(function (b) {
      b.onclick = function () {
        var n = salon.joueurs.length;
        sel.lots = sel.lots || [0, 1, 2, 3, 4, 5].map(function (i) {
          return i % n;
        });
        var i = Number(b.dataset.espritLotBien);
        sel.lots[i] = (sel.lots[i] + 1) % n;
        rerendre();
      };
    });
    var lotsBtn = document.getElementById('esprit-lots-valider');
    if (lotsBtn) lotsBtn.onclick = function () {
      var n = salon.joueurs.length;
      var lots = Array.from({ length: n }, function () { return []; });
      (sel.lots || [0, 1, 2, 3, 4, 5].map(function (i) { return i % n; }))
        .forEach(function (lot, bien) { lots[lot].push(bien); });
      dispatch({ lots: lots });
    };
    contenu.querySelectorAll('[data-esprit-vote]').forEach(function (b) {
      b.onclick = function () {
        var textes = vue.jeu === 'contre-exemple'
          ? vue.etat.propositions : vue.etat.objections;
        sel.votes = sel.votes || textes.map(function () { return true; });
        var i = Number(b.dataset.espritVote);
        sel.votes[i] = !sel.votes[i];
        rerendre();
      };
    });
    var votesBtn = document.getElementById('esprit-votes-valider');
    if (votesBtn) votesBtn.onclick = function () {
      var textes = vue.jeu === 'contre-exemple'
        ? vue.etat.propositions : vue.etat.objections;
      dispatch({ votes: sel.votes || textes.map(function () { return true; }) });
    };
    var repsBtn = document.getElementById('esprit-reponses-valider');
    if (repsBtn) repsBtn.onclick = function () {
      dispatch({ reponses: vue.etat.objections.map(function (_, i) {
        return lire('esprit-reponse-' + i);
      }) });
    };
    contenu.querySelectorAll('[data-esprit-valence]').forEach(function (b) {
      b.onclick = function () {
        var cell = Number(b.dataset.espritValence);
        var atome = sel.atome || 'O';
        var VAL = { H: 1, O: 2, N: 3, C: 4 };
        var voisins = [cell - 1, cell + 1, cell - 5, cell + 5]
          .filter(function (v) {
            return v >= 0 && v < 25 && vue.etat.grille[v] &&
              Math.abs((v % 5) - (cell % 5)) +
                Math.abs(((v / 5) | 0) - ((cell / 5) | 0)) === 1 &&
              vue.etat.liaisons.filter(function (l) {
                return l.includes(v);
              }).length < VAL[vue.etat.grille[v].atome];
          });
        dispatch({ cell: cell, atome: atome,
          liens: voisins.slice(0, VAL[atome]) });
      };
    });
    var inverse = document.getElementById('esprit-inverse');
    if (inverse) inverse.onclick = function () {
      sel.inverse = !sel.inverse; rerendre();
    };
    contenu.querySelectorAll('[data-esprit-empire]').forEach(function (b) {
      b.onclick = function () {
        var i = Number(b.dataset.espritEmpire);
        dispatch({ x: i % 10, y: Math.floor(i / 10),
          inverse: !!sel.inverse });
      };
    });
    contenu.querySelectorAll('[data-esprit-tresor]').forEach(function (b) {
      b.onclick = function () {
        dispatch({ cell: Number(b.dataset.espritTresor) });
      };
    });
    contenu.querySelectorAll('[data-esprit-bascule]').forEach(function (b) {
      b.onclick = function () {
        dispatch({ poids: sel.poids || (vue.etat.poids[monId] || [])[0],
          position: Number(b.dataset.espritBascule) });
      };
    });
    contenu.querySelectorAll('[data-esprit-circuit]').forEach(function (b) {
      b.onclick = function () {
        var i = Number(b.dataset.espritCircuit);
        if (sel.depart == null) { sel.depart = i; rerendre(); return; }
        var depart = sel.depart; sel.depart = null;
        dispatch({ de: depart, vers: i });
      };
    });
    contenu.querySelectorAll('[data-esprit-laser]').forEach(function (b) {
      b.onclick = function () {
        dispatch({ cell: Number(b.dataset.espritLaser),
          miroir: sel.miroir || '/' });
      };
    });
    var quitter = document.getElementById('esprit-quitter');
    if (quitter && options.quitter) quitter.onclick = options.quitter;
    var rejouer = document.getElementById('esprit-rejouer');
    if (rejouer) rejouer.onclick = options.rejouer || function () {
      if (global.toast) global.toast('Seul l’hôte peut relancer.');
    };
    var retour = document.getElementById('esprit-retour-liste');
    if (retour) retour.onclick = options.retour || liste;
    var forcer = document.getElementById('esprit-forcer');
    if (forcer && options.forcer) forcer.onclick = options.forcer;
  }

  /* Invitation / code saisi dans « Rejoindre une partie » : ouvrir
     directement le salon du bon jeu Savoir, code prérempli. */
  function ouvrirSalonOnline(info) {
    info = info || {};
    charger().then(function () {
      var jeuId = info.jeuId || info.variante ||
        (info.config && info.config.jeu);
      if (jeuId && L.JEU_PAR_ID[jeuId])
        ouvrirOnline(jeuId, String(info.code || '').toUpperCase(), !!info.direct);
      else liste();
    }).catch(function () {
      if (global.toast) global.toast('Impossible de charger L’Esprit. Réessaie.');
    });
  }
  global.EMOVIE_ESPRIT = { ouvrir: ouvrir, liste: liste, fiche: fiche,
    ouvrirSalonOnline: ouvrirSalonOnline };
})(typeof window !== 'undefined' ? window : globalThis);
