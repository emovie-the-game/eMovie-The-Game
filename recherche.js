'use strict';
/* eMovie — Recherche globale + recherche avancée (v1.0.56).
   Indexe expériences (Stade/Pop), modes du catalogue, mini-jeux,
   L'Esprit et formats Soirée. Sans accents, fautes tolérées.
   Filtres avancés : nombre de joueurs, façon de jouer, univers,
   style, durée déclarée, favoris, mieux notés, forme.
   Métadonnées honnêtes : chaque borne vient du code du jeu
   (catalogue300, mini-jeux20, esprit-logic, soiree, connaissance
   en ligne). Inconnu = exclu du filtre concerné, jamais deviné. */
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

  /* ---- Métadonnées prouvées par le code des jeux ---- */
  /* L'Esprit : copie de esprit-logic.js JEUX_ESPRIT (min, max, durée
     déclarée en minutes, discipline). Un test compare cette table au
     fichier source pour empêcher toute dérive silencieuse. */
  var ESPRIT_META = {
    'molecule-express': [2, 8, 5, 'Chimie'], 'charge-zero': [2, 8, 5, 'Chimie'],
    'bras-de-fer-ph': [2, 8, 5, 'Chimie'], 'valence': [2, 4, 10, 'Chimie'],
    'formule-secrete': [2, 8, 5, 'Chimie'], 'cible-folle': [2, 8, 5, 'Mathématiques'],
    'empire-rectangles': [2, 4, 10, 'Mathématiques'], 'dernier-jeton': [2, 8, 5, 'Mathématiques'],
    'bataille-zones': [2, 8, 5, 'Mathématiques'], 'tresor-distance': [2, 8, 5, 'Mathématiques'],
    'contre-exemple': [2, 8, 10, 'Philosophie'], 'bateau-thesee': [2, 8, 5, 'Philosophie'],
    'voile-ignorance': [2, 6, 5, 'Philosophie'], 'pacte-poignard': [2, 8, 5, 'Philosophie'],
    'avocat-absurde': [2, 8, 10, 'Philosophie'], 'grand-prix-inertie': [2, 4, 10, 'Physique'],
    'bascule': [2, 8, 5, 'Physique'], 'court-circuit': [2, 8, 10, 'Physique'],
    'laser-miroirs': [2, 8, 10, 'Physique'], 'flotte-ou-coule': [2, 8, 5, 'Physique'],
    'piege-couleur': [2, 8, 5, 'Psychologie'], 'valise-fantome': [2, 8, 5, 'Psychologie'],
    'ton-cache': [2, 8, 5, 'Psychologie'], 'ancre': [2, 8, 5, 'Psychologie'],
    'dans-ta-tete': [2, 8, 5, 'Psychologie'] };
  var ESPRIT_JEUX = [
    ['molecule-express','Molécule Express','⚗️'],['charge-zero','Charge Zéro','🧲'],
    ['bras-de-fer-ph','Bras de fer pH','🧪'],['valence','Valence','🔗'],
    ['formule-secrete','Formule Secrète','🔐'],['cible-folle','Cible Folle','🎯'],
    ['empire-rectangles','Empire des Rectangles','🗺️'],['dernier-jeton','Le Dernier Jeton','🪙'],
    ['bataille-zones','Bataille des Zones','🛡️'],['tresor-distance','Trésor à Distance','💎'],
    ['contre-exemple','Chasse au Contre-exemple','🏹'],['bateau-thesee','Le Bateau de Thésée','⛵'],
    ['voile-ignorance','Le Voile d’Ignorance','🎭'],['pacte-poignard','Pacte ou Poignard','🤝'],
    ['avocat-absurde','L’Avocat de l’Absurde','⚖️'],['grand-prix-inertie','Grand Prix Inertie','🏎️'],
    ['bascule','Bascule','⚖️'],['court-circuit','Court-Circuit','💡'],
    ['laser-miroirs','Laser Miroirs','🔦'],['flotte-ou-coule','Flotte ou Coule','🚢'],
    ['piege-couleur','Piège Couleur','🎨'],['valise-fantome','La Valise Fantôme','🧳'],
    ['ton-cache','Ton Caché','🎙️'],['ancre','L’Ancre','⚓'],
    ['dans-ta-tete','Dans Ta Tête','💭']];
  /* Mini-jeux jouables en ligne : les 22 de connaissance-online.js
     (mêmes bornes qu'en local). Les autres mini-jeux sont locaux. */
  var CONNAISSANCE_ONLINE = {};
  ['duel-savoirs','frise-temps','geopointeur','conquete-monde','juste-chiffre',
   'arbre-vivant','vrai-faux-bluff','capitale-express','cible-personnages',
   'avant-apres','cible-mots','intrus-savant','bombe-categories','duel-chiffres',
   'cible-lieux','laboratoire-express','histoire-emojis','grand-tri',
   'mot-interdit-savant','finale-genies','antidraft-connaissance',
   'sans-depasser-connaissance'].forEach(function (id) { CONNAISSANCE_ONLINE[id] = 1; });

  /* Styles : classification explicite, jamais devinée au hasard.
     Catalogue par moteur, autres familles par id. Absent = inconnu,
     l'entrée est exclue du filtre style. */
  var STYLE_MOTEUR = { M01: 'quiz', M02: 'quiz', M03: 'quiz', M04: 'quiz',
    M05: 'quiz', M06: 'quiz', M07: 'quiz', M08: 'quiz', M09: 'quiz',
    M10: 'quiz', M11: 'quiz', M12: 'quiz', M13: 'quiz', M14: 'quiz',
    M15: 'quiz', M16: 'quiz', M19: 'draft', M20: 'bluff' };
  /* M17 memory/paires et M18 classement aveugle : aucun style honnête
     parmi quiz/draft/bluff, donc inconnus. */
  var STYLE_MINI = {
    'duel-savoirs': ['quiz'], 'frise-temps': ['quiz'], 'geopointeur': ['quiz'],
    'conquete-monde': ['quiz'], 'juste-chiffre': ['quiz'], 'arbre-vivant': ['quiz'],
    'vrai-faux-bluff': ['bluff'], 'capitale-express': ['quiz'],
    'cible-personnages': ['quiz'], 'avant-apres': ['quiz'], 'cible-mots': ['quiz'],
    'intrus-savant': ['quiz'], 'bombe-categories': ['quiz'], 'duel-chiffres': ['quiz'],
    'cible-lieux': ['quiz'], 'laboratoire-express': ['quiz'],
    'histoire-emojis': ['quiz'], 'grand-tri': ['quiz'],
    'mot-interdit-savant': ['bluff'], 'finale-genies': ['quiz'],
    'penalty-quiz': ['quiz'], 'cible-actuels': ['quiz'], 'cible-legendes': ['quiz'],
    'chaine-transferts': ['quiz'], 'onze-legende': ['draft'],
    'plus-moins-foot': ['quiz'], 'coach-tactique': ['quiz'],
    'top10-can': ['quiz'], 'top10-c1': ['quiz'], 'top10-mondial': ['quiz'],
    'emoji-cine': ['quiz'], 'pixel-mystere': ['quiz'], 'blind-test-retro': ['quiz'],
    'mot-interdit': ['bluff'], 'intrus': ['quiz'], 'undercover-pop': ['bluff'],
    'cible-anime': ['quiz'], 'cible-film': ['quiz'],
    'antidraft-stade': ['draft', 'bluff'], 'antidraft-pop': ['draft', 'bluff'],
    'antidraft-connaissance': ['draft', 'bluff'], 'antidraft-soiree': ['draft', 'bluff'],
    'sans-depasser-stade': ['quiz'], 'sans-depasser-pop': ['quiz'],
    'sans-depasser-connaissance': ['quiz'], 'sans-depasser-soiree': ['quiz'] };
  var STYLE_ESPRIT = { 'molecule-express': ['draft'],
    'pacte-poignard': ['bluff'], 'ton-cache': ['bluff'], 'dans-ta-tete': ['bluff'] };
  var STYLE_SOIREE = { 'trio-encheres': ['draft'], 'compose5-stats': ['draft'],
    'compose11': ['draft'], 'objectif': ['draft'], 'five-roulette': ['draft'],
    'joueur-parfait': ['draft'], 'rapproche-zero': ['quiz'],
    'xi-aveugle': ['draft'], 'loto-foot': ['draft'], 'culture-ldc': ['quiz'],
    'xi-ldc': ['draft'], 'culture-worldcup': ['quiz'], 'xi-worldcup': ['draft'] };
  /* bracket-debat : vote/débat, aucun des trois styles, donc inconnu. */

  function dureeMinutes(d) {
    var m = /(\d+)\s*min/.exec(String(d || ''));
    return m ? Number(m[1]) : null;
  }
  function cleAvis(e) {
    if (e.kind === 'experience') return 'exp:' + e.id;
    if (e.kind === 'mode') return 'mode:' + e.id;
    if (e.kind === 'jeu') return 'mj:' + e.id;
    if (e.kind === 'soiree') return 'soiree:' + e.id + '@' + (e.universChoisi || e.univers);
    if (e.kind === 'esprit') return 'esprit:' + e.id;
    return '';
  }

  function construireIndex() {
    var idx = [];
    var C = global.EMOVIE_CATALOGUE300, M = global.EMOVIE_MINIJEUX20,
        S = global.EMOVIE_SOIREE;
    if (C) {
      (C.EXPERIENCES || []).forEach(function (e) {
        var jouables = e.modes.filter(function (f) { return f.statut === 'local'; });
        var enLigne = e.modes.filter(function (f) { return C.peutSalonOnline(f); });
        var styles = {};
        jouables.forEach(function (f) {
          if (STYLE_MOTEUR[f.moteur]) styles[STYLE_MOTEUR[f.moteur]] = 1; });
        idx.push({ kind: 'experience', id: e.id, nom: e.nom, icone: e.icone,
          univers: e.univers, universListe: [e.univers], accent: e.accent, desc: e.desc,
          meta: jouables.length + ' modes', online: enLigne.length > 0,
          dispo: jouables.length > 0,
          /* Une expérience vaut ses modes jouables : bornes = union.
             Local catalogue : 1 à 12 (3 à 12 rôles secrets M20),
             salon en ligne : 2 à 12 (catalogue300 p_players). */
          joueursLocal: jouables.length ? {
            min: Math.min.apply(null, jouables.map(function (f) {
              return f.moteur === 'M20' ? 3 : 1; })), max: 12 } : null,
          joueursOnline: enLigne.length ? { min: 2, max: 12 } : null,
          soloBot: jouables.length > 0, dureeMin: null,
          styles: Object.keys(styles),
          texte: e.nom + ' experience ' + e.desc + ' ' + e.regle + ' ' + UNIVERS[e.univers] });
      });
      (C.FICHES || []).filter(function (f) { return !f.absorbe; }).forEach(function (f) {
        var dispo = f.statut === 'local', enLigne = C.peutSalonOnline(f);
        idx.push({ kind: 'mode', id: f.code, nom: f.nom, icone: f.icone,
          univers: f.univers, universListe: [f.univers], accent: ACCENTS[f.univers],
          desc: (function(d){d=String(d||'').split('. ')[0];return d.endsWith('.')?d:d+'.';})(f.description),
          meta: (f.experienceNom || '') + (dispo ? '' : ' · Bientôt'),
          online: enLigne, dispo: dispo,
          joueursLocal: dispo ? { min: f.moteur === 'M20' ? 3 : 1, max: 12 } : null,
          joueursOnline: enLigne ? { min: 2, max: 12 } : null,
          /* Spark/Werd ajoutables sur chaque fiche jouable (lobby
             catalogue, actionSuperI M01 à M20). */
          soloBot: dispo, dureeMin: null,
          styles: STYLE_MOTEUR[f.moteur] ? [STYLE_MOTEUR[f.moteur]] : [],
          texte: f.code + ' ' + (f.codesSources || []).join(' ') + ' ' + f.nom + ' ' +
            f.moteurNom + ' ' + f.sujet + ' ' + (f.experienceNom || '') + ' ' +
            UNIVERS[f.univers] + (f.univers === 'culture' ? ' film serie anime musique' : ' football') });
      });
    }
    if (M) (M.JEUX || []).forEach(function (j) {
      var enLigne = !!CONNAISSANCE_ONLINE[j.id];
      var universListe = [j.univers];
      if (j.id === 'bombe-categories') universListe.push('soiree');
      idx.push({ kind: 'jeu', id: j.id, nom: j.nom, icone: j.icone,
        univers: j.univers, alias: j.id === 'bombe-categories' ? 'soiree' : null,
        universListe: universListe, accent: ACCENTS[j.univers], desc: j.regle,
        meta: j.min + '–' + j.max + ' joueurs · ' + j.duree,
        online: enLigne, dispo: true,
        joueursLocal: { min: j.min, max: j.max },
        joueursOnline: enLigne ? { min: j.min, max: j.max } : null,
        /* 1 humain + Spark/Werd prouvé dans les 46 mini-jeux. */
        soloBot: true, dureeMin: dureeMinutes(j.duree),
        styles: STYLE_MINI[j.id] || [],
        texte: j.nom + ' mini jeu ' + j.regle + ' ' + UNIVERS[j.univers] });
    });
    ESPRIT_JEUX.forEach(function (j) {
      var meta = ESPRIT_META[j[0]];
      idx.push({ kind: 'esprit', id: j[0], nom: j[1], icone: j[2],
        univers: 'esprit', universListe: ['esprit'], accent: ACCENTS.esprit,
        desc: meta[3] + ' · local et en ligne', meta: '🌀 L’Esprit · ' + meta[3],
        online: true, dispo: true,
        joueursLocal: { min: meta[0], max: meta[1] },
        joueursOnline: { min: meta[0], max: meta[1] },
        soloBot: true, dureeMin: meta[2], styles: STYLE_ESPRIT[j[0]] || [],
        texte: j[1] + ' esprit ' + meta[3] + ' chimie maths philosophie physique psychologie' });
    });
    if (S) (S.FORMATS || []).filter(function (f) { return !f.masque; }).forEach(function (f) {
      f.univers.forEach(function (u) {
        var enLigne = !!(S.onlineDispo && S.onlineDispo(f, u));
        idx.push({ kind: 'soiree', id: f.id, universChoisi: u, nom: f.nom,
          icone: f.icone, univers: 'soiree', universListe: ['soiree', u],
          accent: ACCENTS.soiree, desc: f.regle,
          meta: UNIVERS[u] + ' · ' + f.min + '–' + f.max + ' joueurs · ' + f.duree,
          online: enLigne, dispo: true,
          joueursLocal: { min: f.min, max: f.max },
          /* Salon Soirée : au moins 2 places (p_players_min borné). */
          joueursOnline: enLigne ? { min: Math.max(2, f.min), max: f.max } : null,
          /* Spark/Werd dans chaque lobby local Soirée, Five Roulette
             compris (duel 2 : 1 humain + 1 bot). */
          soloBot: true, dureeMin: dureeMinutes(f.duree),
          styles: STYLE_SOIREE[f.id] || [],
          texte: f.nom + ' soiree ' + f.regle + ' ' + UNIVERS[u] });
      });
    });
    idx.forEach(function (e) {
      e._nom = norm(e.nom); e._texte = norm(e.texte); e.cle = cleAvis(e);
    });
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
  /* Ancien filtre simple, gardé tel quel pour compatibilité. */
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

  /* ---- Recherche avancée ----
     Critères : { joueurs: null|1|2|3|4|5|6|8|'8+', modes: [],
     univers: [], styles: [], durees: [], formes: [],
     favoris: bool, mieuxNotes: bool }
     ET entre familles, OU dans une famille (sauf joueurs : un seul
     nombre, « on est N »). N compte les humains : 1 = seul, Spark ou
     Werd peut compléter les places manquantes quand le jeu le permet. */
  var CHIPS_JOUEURS = [1, 2, 3, 4, 5, 6, 8, '8+'];
  function criteresVides() {
    return { joueurs: null, modes: [], univers: [], styles: [],
      durees: [], formes: [], favoris: false, mieuxNotes: false };
  }
  function contexteDefaut() {
    var favoris = {}, notes = {};
    try {
      var F = global.EMOVIE_FAVORIS;
      if (F && F.liste) F.liste().forEach(function (c) { favoris[c] = 1; });
    } catch (e) {}
    try {
      var A = global.EMOVIE_AVIS;
      if (A && A.classement) A.classement().forEach(function (x) {
        if (x.moyenne != null && x.votes > 0)
          notes[x.cle] = { moyenne: x.moyenne, votes: x.votes };
      });
    } catch (e) {}
    return { favoris: favoris, notes: notes };
  }
  function passeJoueurs(e, n, modes) {
    if (n == null) return true;
    var plages = [];
    var veutLocal = !modes.length || modes.indexOf('local') >= 0;
    var veutOnline = !modes.length || modes.indexOf('online') >= 0;
    var veutSolo = modes.indexOf('solo') >= 0;
    if (veutLocal && e.joueursLocal)
      plages.push({ min: e.soloBot ? 1 : e.joueursLocal.min, max: e.joueursLocal.max });
    if (veutOnline && e.joueursOnline)
      plages.push({ min: e.joueursOnline.min, max: e.joueursOnline.max });
    if (veutSolo && e.soloBot) plages.push({ min: 1, max: 1 });
    if (!plages.length) return false;
    if (n === '8+') return plages.some(function (p) { return p.max >= 9; });
    return plages.some(function (p) { return n >= p.min && n <= p.max; });
  }
  function passeFiltres(e, c, ctx) {
    c = c || criteresVides(); ctx = ctx || contexteDefaut();
    if (!passeJoueurs(e, c.joueurs, c.modes || [])) return false;
    if (c.modes && c.modes.length) {
      var okMode = c.modes.some(function (m) {
        if (m === 'local') return !!e.joueursLocal;
        if (m === 'online') return !!e.joueursOnline;
        if (m === 'solo') return !!e.soloBot;
        return false;
      });
      if (!okMode) return false;
    }
    if (c.univers && c.univers.length &&
        !c.univers.some(function (u) { return e.universListe.indexOf(u) >= 0; }))
      return false;
    if (c.styles && c.styles.length &&
        !c.styles.some(function (s) { return e.styles.indexOf(s) >= 0; }))
      return false;
    if (c.durees && c.durees.length) {
      if (e.dureeMin == null) return false;
      var okDuree = c.durees.some(function (d) {
        return d === 'courte' ? e.dureeMin <= 4 : e.dureeMin >= 6;
      });
      if (!okDuree) return false;
    }
    if (c.formes && c.formes.length && c.formes.indexOf(e.kind) < 0)
      return false;
    if (c.favoris && !ctx.favoris[e.cle]) return false;
    if (c.mieuxNotes && !ctx.notes[e.cle]) return false;
    return true;
  }
  function rechercherAvance(idx, qBrut, c, ctx) {
    c = c || criteresVides(); ctx = ctx || contexteDefaut();
    var q = norm(qBrut), mots = q.split(' ').filter(Boolean);
    var res = idx.map(function (e) { return { e: e, s: score(e, q, mots) }; })
      .filter(function (x) { return x.s && passeFiltres(x.e, c, ctx); });
    res.sort(function (a, b) {
      if (c.mieuxNotes) {
        var na = ctx.notes[a.e.cle] || { moyenne: 0, votes: 0 };
        var nb = ctx.notes[b.e.cle] || { moyenne: 0, votes: 0 };
        var d = nb.moyenne - na.moyenne || nb.votes - na.votes;
        if (d) return d;
      }
      return b.s - a.s || (b.e.dispo - a.e.dispo) ||
        a.e.nom.localeCompare(b.e.nom, 'fr');
    });
    return res.map(function (x) { return x.e; });
  }
  /* Compteurs exacts des chips joueurs, avec le texte et les autres
     filtres actifs (hors famille joueurs elle-même). */
  function compteursJoueurs(idx, qBrut, c, ctx) {
    ctx = ctx || contexteDefaut();
    var base = Object.assign({}, c || criteresVides(), { joueurs: null });
    var out = {};
    CHIPS_JOUEURS.forEach(function (n) {
      out[String(n)] = rechercherAvance(idx, qBrut,
        Object.assign({}, base, { joueurs: n }), ctx).length;
    });
    return out;
  }
  function nbFiltresActifs(c) {
    c = c || criteresVides();
    return (c.joueurs != null ? 1 : 0) + c.modes.length + c.univers.length +
      c.styles.length + c.durees.length + c.formes.length +
      (c.favoris ? 1 : 0) + (c.mieuxNotes ? 1 : 0);
  }
  /* Audit des métadonnées : connus / inconnus par champ et par forme,
     comptes par nombre de joueurs. Sert aux tests et au rapport. */
  function auditMetadonnees(idx, ctx) {
    ctx = ctx || contexteDefaut();
    var parKind = {}, inconnues = { joueursLocal: 0, joueursOnline: 0,
      duree: 0, style: 0, soloBot: 0 };
    idx.forEach(function (e) {
      parKind[e.kind] = (parKind[e.kind] || 0) + 1;
      if (!e.joueursLocal) inconnues.joueursLocal++;
      if (!e.joueursOnline) inconnues.joueursOnline++;
      if (e.dureeMin == null) inconnues.duree++;
      if (!e.styles.length) inconnues.style++;
      if (!e.soloBot) inconnues.soloBot++;
    });
    return { total: idx.length, parKind: parKind, inconnues: inconnues,
      compteursJoueurs: compteursJoueurs(idx, '', criteresVides(), ctx),
      online: idx.filter(function (e) { return e.online; }).length,
      soloBot: idx.filter(function (e) { return e.soloBot; }).length };
  }

  var POPULAIRES = ['joueur parfait', 'compose ton xi', '5 indices', 'antidraft',
    'top 10', 'sans depasser', 'mystere foot', 'quiz', 'bombe', 'objectif', 'duel des savoirs'];
  var ui = { feuille: null, q: '', affiches: 40, index: null,
    criteres: criteresVides(), panneau: false };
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
  var LIBELLE = { experience: 'Expérience', mode: 'Mode', jeu: 'Mini-jeu',
    soiree: 'Soirée', esprit: 'Jeu' };
  function libelleJoueurs(e) {
    if (!e.joueursLocal) return '';
    var p = e.joueursLocal;
    var txt = p.min === p.max ? '👥 ' + p.min + ' joueur' + (p.min > 1 ? 's' : '')
      : '👥 ' + p.min + '–' + p.max + ' joueurs';
    if (e.soloBot && p.min > 1) txt += ' · 🤖 solo possible';
    else if (e.soloBot) txt += ' · 🤖';
    return txt;
  }
  function ligne(e) {
    var joueurs = libelleJoueurs(e);
    return '<article class="c300-mode-ligne rech-ligne" style="--exp-accent:' + e.accent + '">' +
      '<span class="c300-mode-ic" aria-hidden="true">' + esc(e.icone) + '</span>' +
      '<span class="c300-mode-texte"><span class="c300-mode-titre">' + esc(e.nom) + '</span>' +
      '<span class="c300-mode-desc">' + esc(e.desc) + '</span>' +
      '<span class="c300-mode-meta"><span>' + LIBELLE[e.kind] + '</span><span>' +
      esc(UNIVERS[e.univers]) + '</span>' + (e.meta ? '<span>' + esc(e.meta) + '</span>' : '') +
      (joueurs ? '<span>' + esc(joueurs) + '</span>' : '') +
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

  var SECTIONS = [
    { cle: 'joueurs', titre: '👥 Vous êtes combien ?', simple: true,
      note: '1 = seul, Spark ou Werd peut te rejoindre.',
      options: CHIPS_JOUEURS.map(function (n) {
        return [String(n), n === 1 ? '1 · Solo' : String(n)]; }) },
    { cle: 'modes', titre: '🎮 Comment jouer ?', options: [
      ['local', '📱 Même téléphone'], ['online', '🌐 En ligne'],
      ['solo', '🤖 Solo Spark·Werd']] },
    { cle: 'univers', titre: '🌍 Univers', options: [
      ['football', '⚽ Le stade'], ['culture', '🍿 Pop Culture'],
      ['connaissance', '🧠 Connaissance générale'], ['soiree', '🎉 La soirée'],
      ['esprit', '🌀 L’Esprit']] },
    { cle: 'styles', titre: '🎲 Style', options: [
      ['quiz', '🎯 Quiz & réponses'], ['draft', '🧩 Draft & composition'],
      ['bluff', '🎭 Bluff & secrets']] },
    { cle: 'durees', titre: '⏱️ Durée', options: [
      ['courte', '⚡ Courte · 4 min ou moins'],
      ['longue', '🕐 Longue · 6 min ou plus']] },
    { cle: 'formes', titre: '🗂️ Forme', options: [
      ['experience', 'Expériences'], ['mode', 'Modes'], ['jeu', 'Mini-jeux'],
      ['soiree', 'Soirée'], ['esprit', 'L’Esprit']] },
    { cle: 'pourToi', titre: '⭐ Pour toi', options: [
      ['favoris', '★ Mes favoris'], ['mieuxNotes', '⭐ Mieux notés']] }
  ];
  function estActif(section, valeur) {
    var c = ui.criteres;
    if (section === 'joueurs') return String(c.joueurs) === valeur;
    if (section === 'pourToi') return !!c[valeur];
    return c[section].indexOf(valeur) >= 0;
  }
  function basculer(section, valeur) {
    var c = ui.criteres;
    if (section === 'joueurs') {
      var n = valeur === '8+' ? '8+' : Number(valeur);
      c.joueurs = c.joueurs === n ? null : n;
    } else if (section === 'pourToi') {
      c[valeur] = !c[valeur];
    } else {
      var i = c[section].indexOf(valeur);
      if (i >= 0) c[section].splice(i, 1); else c[section].push(valeur);
    }
    ui.affiches = 40;
  }
  function panneauHtml() {
    return '<div id="rech-panneau" class="rech-panneau"' +
      (ui.panneau ? '' : ' hidden') + '>' +
      SECTIONS.map(function (s) {
        return '<div class="rech-section"><p class="rech-section-titre">' +
          s.titre + '</p><div class="rech-chips rech-chips-wrap" role="group" ' +
          'aria-label="' + esc(s.titre) + '">' +
          s.options.map(function (o) {
            var actif = estActif(s.cle, o[0]);
            return '<button type="button" class="rech-chip' +
              (actif ? ' actif' : '') + '" data-rech-section="' + s.cle +
              '" data-rech-valeur="' + o[0] + '" aria-pressed="' + actif + '">' +
              o[1] + (s.cle === 'joueurs'
                ? ' <span class="rech-chip-nb" data-rech-nb="' + o[0] + '"></span>'
                : '') + '</button>';
          }).join('') + '</div>' +
          (s.note ? '<p class="rech-section-note">' + s.note + '</p>' : '') +
          '</div>';
      }).join('') +
      '<button type="button" class="suggestion rech-tout-effacer" ' +
      'id="rech-tout-effacer">✕ Effacer tous les filtres</button></div>';
  }

  function ouvrir(qInit) {
    ui.index = construireIndex();
    ui.q = qInit || ''; ui.criteres = criteresVides();
    ui.affiches = 40; ui.panneau = false;
    var f = feuille();
    f.innerHTML =
      '<div class="rech-hero"><p class="c300-meta">🔎 RECHERCHE</p><h2>Trouve ton jeu</h2>' +
      '<p class="c300-intro">' + ui.index.length + ' expériences, jeux et modes. Tape un nom, un mot, même avec une faute — ou filtre par joueurs.</p></div>' +
      '<form id="rech-form" role="search"><label class="sr" for="rech-q">Rechercher un jeu</label>' +
      '<div class="rech-barre"><span aria-hidden="true">🔎</span>' +
      '<input id="rech-q" type="search" autocomplete="off" enterkeyhint="search" ' +
      'placeholder="Compose, antidraft, quiz, bombe…" value="' + esc(ui.q) + '">' +
      '<button type="button" id="rech-effacer" aria-label="Effacer la recherche">✕</button></div></form>' +
      '<div class="rech-chips" id="rech-suggestions"></div>' +
      '<div class="rech-filtres-barre">' +
      '<button type="button" class="rech-chip rech-filtres-btn" id="rech-filtres-btn" ' +
      'aria-expanded="false" aria-controls="rech-panneau">🎛️ Filtres avancés' +
      '<span class="rech-filtres-nb" id="rech-filtres-nb" hidden></span></button>' +
      '<button type="button" class="rech-chip" id="rech-effacer-filtres" hidden>' +
      '✕ Effacer les filtres</button></div>' +
      panneauHtml() +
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
    /* Rendu sans toucher au panneau ni au champ : saisie, focus et
       scroll restent en place, seuls compteurs et liste changent. */
    function rendre() {
      var ctx = contexteDefaut();
      var res = rechercherAvance(ui.index, ui.q, ui.criteres, ctx);
      var visibles = res.slice(0, ui.affiches);
      var nb = nbFiltresActifs(ui.criteres);
      var badge = f.querySelector('#rech-filtres-nb');
      badge.hidden = !nb; badge.textContent = nb ? String(nb) : '';
      f.querySelector('#rech-effacer-filtres').hidden = !nb;
      var compteurs = compteursJoueurs(ui.index, ui.q, ui.criteres, ctx);
      f.querySelectorAll('[data-rech-nb]').forEach(function (s) {
        s.textContent = '(' + compteurs[s.dataset.rechNb] + ')';
      });
      f.querySelector('#rech-compte').textContent =
        res.length + ' résultat' + (res.length > 1 ? 's' : '') +
        (ui.q ? ' pour « ' + ui.q + ' »' : '') +
        (nb ? ' · ' + nb + ' filtre' + (nb > 1 ? 's' : '') + ' actif' +
          (nb > 1 ? 's' : '') : ' · expériences, jeux et modes à découvrir');
      f.querySelector('#rech-liste').innerHTML = visibles.length
        ? visibles.map(ligne).join('')
        : '<div class="rech-vide"><span aria-hidden="true">🔎</span><b>Aucun jeu avec ces filtres</b>' +
          '<p>Élargis : enlève un filtre ou essaie un mot plus court.</p>' +
          (nb ? '<button type="button" class="suggestion" id="rech-elargir">' +
            'Élargir : effacer les filtres</button>' : '') + '</div>';
      var elargir = f.querySelector('#rech-elargir');
      if (elargir) elargir.onclick = function () { effacerFiltres(); };
      f.querySelector('#rech-plus').style.display = res.length > ui.affiches ? '' : 'none';
      f.querySelectorAll('[data-rech-ouvrir]').forEach(function (b) {
        b.onclick = function () { ouvrirResultat(b.dataset.rechOuvrir); };
      });
      ui._premier = visibles.filter(function (e) { return e.dispo; })[0] || null;
    }
    function majChips() {
      f.querySelectorAll('[data-rech-section]').forEach(function (b) {
        var actif = estActif(b.dataset.rechSection, b.dataset.rechValeur);
        b.classList.toggle('actif', actif);
        b.setAttribute('aria-pressed', String(actif));
      });
    }
    function effacerFiltres() {
      ui.criteres = criteresVides(); ui.affiches = 40;
      majChips(); rendre();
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
    f.querySelector('#rech-filtres-btn').onclick = function () {
      ui.panneau = !ui.panneau;
      f.querySelector('#rech-panneau').hidden = !ui.panneau;
      this.setAttribute('aria-expanded', String(ui.panneau));
      this.classList.toggle('actif', ui.panneau);
    };
    f.querySelectorAll('[data-rech-section]').forEach(function (b) {
      b.onclick = function () {
        basculer(b.dataset.rechSection, b.dataset.rechValeur);
        majChips(); rendre();
      };
    });
    f.querySelector('#rech-tout-effacer').onclick = effacerFiltres;
    f.querySelector('#rech-effacer-filtres').onclick = effacerFiltres;
    f.querySelector('#rech-plus').onclick = function () { ui.affiches += 40; rendre(); };
    f.querySelector('#rech-fermer').onclick = fermer;
    if (global.EMOVIE_FAVORIS && global.EMOVIE_FAVORIS.brancher)
      global.EMOVIE_FAVORIS.brancher(f, function () {
        if (ui.criteres.favoris) rendre();
      });
    suggestions(); rendre();
    setTimeout(function () { try { input.focus({ preventScroll: true }); } catch (e) { input.focus(); } }, 60);
  }
  var api = { ouvrir: ouvrir, fermer: fermer, construireIndex: construireIndex,
    rechercher: rechercher, normaliser: norm,
    rechercherAvance: rechercherAvance, passeFiltres: passeFiltres,
    passeJoueurs: passeJoueurs, compteursJoueurs: compteursJoueurs,
    criteresVides: criteresVides, auditMetadonnees: auditMetadonnees,
    CHIPS_JOUEURS: CHIPS_JOUEURS, ESPRIT_META: ESPRIT_META,
    CONNAISSANCE_ONLINE: CONNAISSANCE_ONLINE };
  global.EMOVIE_RECHERCHE = api;
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
})(typeof window !== 'undefined' ? window : globalThis);
