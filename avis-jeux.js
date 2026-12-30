'use strict';
/* eMovie — favoris, j'aime et notation des jeux par les joueurs.
   Note de 0,1 a 5 (pas de 0,1). Etat personnel garde sur l'appareil
   (hors ligne OK), synchronise vers le Worker Cloudflare quand un
   compte Google est connecte : la moyenne affichee est alors celle
   de tous les joueurs. Section « Mieux notes » en tete d'accueil. */
(function (global) {
  var CLE = 'emovie-avis-v1';
  var CLE_PUBLICS = 'emovie-avis-publics-v1';
  var MOTIF = /^(exp|mode|mj|soiree|esprit):[^\s]{1,80}$/;
  var stockageForce = null, fetchForce = null;
  var etat = null;      // { miens: {cle:{note,aime,favori,meta,ts}} }
  var publics = null;   // { cle: {moyenne,votes,aimes,favoris,meta} }

  function stockage() {
    if (stockageForce) return stockageForce;
    try { return global.localStorage || null; } catch (e) { return null; }
  }
  function cleValide(cle) { return typeof cle === 'string' && MOTIF.test(cle); }
  function noteValide(n) {
    if (n === null || n === undefined) return true;
    var v = Number(n);
    return isFinite(v) && v >= 0.1 && v <= 5 &&
      Math.abs(v * 10 - Math.round(v * 10)) < 1e-9;
  }
  function normaliserNote(n) {
    return (n === null || n === undefined) ? null : Math.round(Number(n) * 10) / 10;
  }
  function metaPropre(meta) {
    var m = meta || {};
    function t(v, max) {
      return String(v == null ? '' : v).replace(/[<>&"]/g, '').trim().slice(0, max);
    }
    return { nom: t(m.nom, 80), icone: t(m.icone, 8), univers: t(m.univers, 32) };
  }
  function charger() {
    if (etat) return etat;
    etat = { miens: {} };
    try {
      var s = stockage(), brut = s ? s.getItem(CLE) : null;
      var data = brut ? JSON.parse(brut) : null;
      if (data && data.version === 1 && data.miens) {
        Object.keys(data.miens).forEach(function (cle) {
          if (cleValide(cle)) etat.miens[cle] = data.miens[cle];
        });
      }
    } catch (e) { /* corrompu : on repart proprement */ }
    return etat;
  }
  function sauver() {
    try {
      var s = stockage();
      if (s) s.setItem(CLE, JSON.stringify({ version: 1, miens: charger().miens }));
    } catch (e) { /* quota : etat en memoire */ }
  }
  function chargerPublics() {
    if (publics) return publics;
    publics = {};
    try {
      var s = stockage(), brut = s ? s.getItem(CLE_PUBLICS) : null;
      var data = brut ? JSON.parse(brut) : null;
      if (data && data.version === 1 && data.jeux) publics = data.jeux;
    } catch (e) { publics = {}; }
    return publics;
  }
  function sauverPublics() {
    try {
      var s = stockage();
      if (s) s.setItem(CLE_PUBLICS, JSON.stringify(
        { version: 1, jeux: chargerPublics() }));
    } catch (e) { /* ignore */ }
  }
  function mien(cle) { return charger().miens[cle] || {}; }
  function publicDe(cle) { return chargerPublics()[cle] || null; }

  function esc(s) {
    return String(s == null ? '' : s).replace(/[&<>"]/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c];
    });
  }
  function fmtNote(n) {
    return (Math.round(Number(n) * 10) / 10).toFixed(1).replace('.', ',');
  }
  function etoiles(n) {
    var pleines = Math.round(Number(n) || 0);
    return '★★★★★'.slice(0, pleines) + '☆☆☆☆☆'.slice(0, 5 - pleines);
  }

  /* Boutons j'aime + note, a cote de l'etoile favori existante. */
  function html(cle, meta) {
    if (!cleValide(cle)) return '';
    var m = metaPropre(meta), moi = mien(cle), pub = publicDe(cle);
    if (m.nom && (!moi.meta || moi.meta.nom !== m.nom)) {
      moi = Object.assign({}, moi, { meta: m });
      charger().miens[cle] = moi; sauver();
    }
    var moyenne = pub && pub.moyenne != null ? pub.moyenne
      : (typeof moi.note === 'number' ? moi.note : null);
    var votes = pub ? pub.votes : (typeof moi.note === 'number' ? 1 : 0);
    var libelleNote = moyenne != null
      ? 'Note des joueurs : ' + fmtNote(moyenne) + ' sur 5 (' + votes +
        ' vote' + (votes > 1 ? 's' : '') + '). Noter ' + (m.nom || 'ce jeu')
      : 'Noter ' + (m.nom || 'ce jeu') + ' de 0,1 a 5';
    return '<span class="avis-actions">' +
      '<button class="btn-avis btn-aime' + (moi.aime ? ' actif' : '') +
      '" type="button" data-avis-aime="' + esc(cle) +
      '" data-avis-nom="' + esc(m.nom) + '" data-avis-icone="' + esc(m.icone) +
      '" data-avis-univers="' + esc(m.univers) + '" aria-pressed="' + !!moi.aime +
      '" aria-label="' + (moi.aime ? 'Retirer mon j’aime de ' : 'J’aime ') +
      esc(m.nom || 'ce jeu') + '" title="J’aime">' +
      '<span aria-hidden="true">' + (moi.aime ? '❤️' : '🤍') + '</span></button>' +
      '<button class="btn-avis btn-note" type="button" data-avis-note="' + esc(cle) +
      '" data-avis-nom="' + esc(m.nom) + '" data-avis-icone="' + esc(m.icone) +
      '" data-avis-univers="' + esc(m.univers) + '" aria-label="' + esc(libelleNote) +
      '" title="Noter de 0,1 a 5"><span aria-hidden="true">⭐ ' +
      (moyenne != null ? fmtNote(moyenne) : 'Noter') + '</span></button></span>';
  }

  function majBoutons(cle) {
    if (typeof document === 'undefined') return;
    var moi = mien(cle), pub = publicDe(cle);
    document.querySelectorAll('[data-avis-aime]').forEach(function (b) {
      if (b.dataset.avisAime !== cle) return;
      b.classList.toggle('actif', !!moi.aime);
      b.setAttribute('aria-pressed', String(!!moi.aime));
      var ic = b.querySelector('span');
      if (ic) ic.textContent = moi.aime ? '❤️' : '🤍';
    });
    document.querySelectorAll('[data-avis-note]').forEach(function (b) {
      if (b.dataset.avisNote !== cle) return;
      var moyenne = pub && pub.moyenne != null ? pub.moyenne
        : (typeof moi.note === 'number' ? moi.note : null);
      var ic = b.querySelector('span');
      if (ic) ic.textContent = '⭐ ' + (moyenne != null ? fmtNote(moyenne) : 'Noter');
    });
  }

  /* Classement : mieux notes d'abord (moyenne, votes, j'aime, favoris).
     Hors ligne / sans compte : tes notes locales comptent. */
  function classement() {
    var parCle = {};
    Object.keys(chargerPublics()).forEach(function (cle) {
      var p = publics[cle];
      parCle[cle] = { cle: cle, moyenne: p.moyenne, votes: p.votes || 0,
        aimes: p.aimes || 0, favoris: p.favoris || 0,
        meta: metaPropre(p.meta) };
    });
    var favs = global.EMOVIE_FAVORIS;
    Object.keys(charger().miens).forEach(function (cle) {
      var moi = etat.miens[cle];
      var e = parCle[cle] = parCle[cle] || { cle: cle, moyenne: null,
        votes: 0, aimes: 0, favoris: 0, meta: metaPropre(moi.meta) };
      if (!e.meta.nom && moi.meta) e.meta = metaPropre(moi.meta);
      if (!publics[cle]) {
        if (typeof moi.note === 'number') { e.moyenne = moi.note; e.votes = 1; }
        if (moi.aime) e.aimes = 1;
        if (favs && favs.contient(cle)) e.favoris = 1;
      }
    });
    return Object.values(parCle)
      .filter(function (e) { return e.meta.nom && (e.votes || e.aimes || e.favoris); })
      .sort(function (a, b) {
        return (b.moyenne || 0) - (a.moyenne || 0) || b.votes - a.votes ||
          b.aimes - a.aimes || b.favoris - a.favoris ||
          a.meta.nom.localeCompare(b.meta.nom);
      });
  }

  function rendreMieuxNotes() {
    if (typeof document === 'undefined') return;
    var zone = document.getElementById('mieux-notes-liste');
    if (!zone) return;
    var top = classement().slice(0, 10);
    if (!top.length) {
      zone.innerHTML = '<p class="mieux-notes-vide">Note tes jeux préférés ' +
        'avec le bouton ⭐ : les mieux notés par les joueurs ' +
        'apparaîtront ici, en premier.</p>';
      return;
    }
    zone.innerHTML = top.map(function (e, i) {
      return '<article class="mieux-notes-ligne">' +
        '<span class="mieux-notes-rang" aria-hidden="true">' + (i + 1) + '</span>' +
        '<span class="mieux-notes-ic" aria-hidden="true">' +
        esc(e.meta.icone || '🎮') + '</span>' +
        '<span class="mieux-notes-texte"><b>' + esc(e.meta.nom) + '</b>' +
        '<small>' + (e.moyenne != null
          ? '<span aria-hidden="true">' + etoiles(e.moyenne) + '</span> ' +
            fmtNote(e.moyenne) + '/5 · ' + e.votes + ' vote' +
            (e.votes > 1 ? 's' : '')
          : 'Pas encore noté') +
        (e.aimes ? ' · ❤️ ' + e.aimes : '') +
        (e.favoris ? ' · ★ ' + e.favoris : '') + '</small></span>' +
        html(e.cle, e.meta) +
        '<button class="btn btn-local mieux-notes-jouer" type="button" ' +
        'data-avis-ouvrir="' + esc(e.cle) + '">Jouer →</button></article>';
    }).join('');
  }

  /* ---------- Synchronisation Worker (compte Google) ---------- */
  function base() {
    return String((typeof QIDUEL_ONLINE !== 'undefined' && QIDUEL_ONLINE &&
      QIDUEL_ONLINE.cloudflareUrl) || '').replace(/\/$/, '');
  }
  function jeton() {
    var A = global.EMOVIE_AUTH;
    var s = A && A.sessionActuelle ? A.sessionActuelle() : null;
    return (s && s.access_token) || '';
  }
  function faireFetch(url, options) {
    return (fetchForce || global.fetch)(url, options);
  }
  function appliquerPublics(data) {
    if (!data || !Array.isArray(data.jeux)) return;
    publics = {};
    data.jeux.forEach(function (e) {
      if (e && cleValide(e.cle)) publics[e.cle] = e;
    });
    sauverPublics();
    if (data.miens) {
      Object.keys(data.miens).forEach(function (cle) {
        if (!cleValide(cle)) return;
        var serveur = data.miens[cle] || {};
        var local = charger().miens[cle] || {};
        charger().miens[cle] = Object.assign({}, local, serveur,
          { meta: local.meta || (publics[cle] && publics[cle].meta) });
      });
      sauver();
    }
    rendreMieuxNotes();
    Object.keys(publics).forEach(majBoutons);
  }
  function chargerDistant() {
    if (!base() || typeof global.fetch !== 'function' && !fetchForce)
      return Promise.resolve(false);
    var t = jeton();
    return faireFetch(base() + '/avis', {
      headers: t ? { authorization: 'Bearer ' + t } : {},
    }).then(function (r) { return r.ok ? r.json() : null; })
      .then(function (data) {
        if (!data) return false;
        appliquerPublics(data);
        return true;
      }).catch(function () { return false; });
  }
  function envoyer(cle) {
    var t = jeton();
    if (!base() || !t) return Promise.resolve(false);
    var moi = mien(cle);
    var favs = global.EMOVIE_FAVORIS;
    return faireFetch(base() + '/avis', {
      method: 'POST',
      headers: { 'content-type': 'application/json',
        authorization: 'Bearer ' + t },
      body: JSON.stringify({ cle: cle,
        note: typeof moi.note === 'number' ? moi.note : null,
        aime: !!moi.aime,
        favori: !!(favs && favs.contient(cle)),
        meta: metaPropre(moi.meta) }),
    }).then(function (r) { return r.ok ? r.json() : null; })
      .then(function (data) {
        if (!data) return false;
        appliquerPublics(data);
        return true;
      }).catch(function () { return false; });
  }
  function definir(cle, champs, meta) {
    if (!cleValide(cle)) return null;
    if ('note' in champs && !noteValide(champs.note)) return null;
    var moi = Object.assign({}, mien(cle), champs, { ts: Date.now() });
    if ('note' in champs) moi.note = normaliserNote(champs.note);
    var m = metaPropre(meta || moi.meta);
    if (m.nom) moi.meta = m;
    charger().miens[cle] = moi;
    sauver();
    majBoutons(cle);
    rendreMieuxNotes();
    envoyer(cle);
    return moi;
  }

  /* ---------- Fenetre de notation 0,1 a 5 ---------- */
  function ouvrirNotation(cle, meta) {
    if (typeof document === 'undefined' || !cleValide(cle)) return;
    fermerNotation();
    var m = metaPropre(meta || mien(cle).meta);
    var actuelle = typeof mien(cle).note === 'number' ? mien(cle).note : 5;
    var fond = document.createElement('div');
    fond.className = 'avis-fond';
    fond.id = 'avis-fond';
    fond.innerHTML = '<section class="avis-dialog" role="dialog" aria-modal="true" ' +
      'aria-label="Noter ' + esc(m.nom || 'ce jeu') + '">' +
      '<h2>⭐ Noter ' + esc(m.nom || 'ce jeu') + '</h2>' +
      '<p class="avis-etoiles" aria-hidden="true">' + etoiles(actuelle) + '</p>' +
      '<p class="avis-valeur"><b id="avis-valeur">' + fmtNote(actuelle) +
      '</b> / 5</p>' +
      '<label class="sr" for="avis-curseur">Ta note, de 0,1 a 5</label>' +
      '<input id="avis-curseur" type="range" min="0.1" max="5" step="0.1" ' +
      'value="' + actuelle + '">' +
      '<div class="avis-echelle" aria-hidden="true"><span>0,1</span>' +
      '<span>5</span></div>' +
      '<button class="btn btn-creer avis-valider" type="button" ' +
      'id="avis-valider">Valider ma note</button>' +
      (typeof mien(cle).note === 'number'
        ? '<button class="btn btn-local" type="button" id="avis-retirer">' +
          'Retirer ma note</button>' : '') +
      '<button class="fermer" type="button" id="avis-fermer">Fermer</button>' +
      '</section>';
    document.body.appendChild(fond);
    var curseur = fond.querySelector('#avis-curseur');
    var valeur = fond.querySelector('#avis-valeur');
    var etoilesEl = fond.querySelector('.avis-etoiles');
    curseur.addEventListener('input', function () {
      valeur.textContent = fmtNote(curseur.value);
      etoilesEl.textContent = etoiles(curseur.value);
    });
    fond.querySelector('#avis-valider').onclick = function () {
      definir(cle, { note: Number(curseur.value) }, m);
      fermerNotation();
      if (global.toast) global.toast('Note enregistrée : ' +
        fmtNote(curseur.value) + '/5 ⭐');
    };
    var retirer = fond.querySelector('#avis-retirer');
    if (retirer) retirer.onclick = function () {
      definir(cle, { note: null }, m);
      fermerNotation();
    };
    fond.querySelector('#avis-fermer').onclick = fermerNotation;
    fond.addEventListener('click', function (e) {
      if (e.target === fond) fermerNotation();
    });
    setTimeout(function () { curseur.focus(); }, 30);
  }
  function fermerNotation() {
    if (typeof document === 'undefined') return;
    var fond = document.getElementById('avis-fond');
    if (fond) fond.remove();
  }

  /* Delegation globale : j'aime, note, ouverture depuis le top,
     et synchronisation de l'etoile favori existante. */
  if (typeof document !== 'undefined') {
    document.addEventListener('click', function (e) {
      var b = e.target && e.target.closest ? e.target : null;
      if (!b) return;
      var aime = b.closest('[data-avis-aime]');
      if (aime) {
        e.preventDefault(); e.stopPropagation();
        var cleA = aime.dataset.avisAime;
        definir(cleA, { aime: !mien(cleA).aime },
          { nom: aime.dataset.avisNom, icone: aime.dataset.avisIcone,
            univers: aime.dataset.avisUnivers });
        return;
      }
      var note = b.closest('[data-avis-note]');
      if (note) {
        e.preventDefault(); e.stopPropagation();
        ouvrirNotation(note.dataset.avisNote,
          { nom: note.dataset.avisNom, icone: note.dataset.avisIcone,
            univers: note.dataset.avisUnivers });
        return;
      }
      var ouvrir = b.closest('[data-avis-ouvrir]');
      if (ouvrir && global.EMOVIE_OUVRIR_AVIS) {
        e.preventDefault();
        global.EMOVIE_OUVRIR_AVIS(ouvrir.dataset.avisOuvrir);
        return;
      }
      var fav = b.closest('[data-favori]');
      if (fav && cleValide(fav.dataset.favori)) {
        var cleF = fav.dataset.favori;
        setTimeout(function () {
          definir(cleF, {},
            { nom: fav.dataset.favoriNom || (mien(cleF).meta || {}).nom });
        }, 0);
      }
    });
    document.addEventListener('keydown', function (e) {
      if (e.key === 'Escape') fermerNotation();
    });
    var demarrer = function () {
      rendreMieuxNotes();
      setTimeout(function () {
        chargerDistant().then(function () {
          /* Notes locales faites hors ligne / avant connexion :
             poussees une fois le compte present. */
          if (!jeton()) return;
          Object.keys(charger().miens).slice(0, 60).forEach(function (cle, i) {
            setTimeout(function () { envoyer(cle); }, i * 1100);
          });
        });
      }, 900);
    };
    if (document.readyState === 'loading')
      document.addEventListener('DOMContentLoaded', demarrer);
    else demarrer();
    global.addEventListener('storage', function (e) {
      if (e && (e.key === CLE || e.key === CLE_PUBLICS)) {
        etat = null; publics = null;
        rendreMieuxNotes();
      }
    });
  }

  var api = { html: html, definir: definir, mien: mien,
    classement: classement, rendreMieuxNotes: rendreMieuxNotes,
    ouvrirNotation: ouvrirNotation, chargerDistant: chargerDistant,
    _test: { cleValide: cleValide, noteValide: noteValide,
      definirStockage: function (s) { stockageForce = s; etat = null; publics = null; },
      definirFetch: function (f) { fetchForce = f; } } };
  global.EMOVIE_AVIS = api;
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
})(typeof window !== 'undefined' ? window : globalThis);
