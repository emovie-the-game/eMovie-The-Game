'use strict';
/* eMovie : The Game — favoris de jeux (étape 5a univers).
   Stockage local uniquement, aucune donnée envoyée :
   localStorage 'emovie-favoris-v1' = { version: 1, items: [clés] }.
   Clés namespacées : 'exp:<id>' (expérience catalogue),
   'mode:<code>' (mode catalogue), 'mj:<id>' (mini-jeu),
   'soiree:<id>@<univers>' (format soirée, par univers),
   'esprit:<id>' (L'Esprit).
   Lecture défensive : JSON corrompu, version inconnue, doublons ou
   clés invalides = on repart proprement, jamais d'écran cassé.
   Chargé en dur dans index.html avant les modules paresseux. */
(function (global) {
  var CLE = 'emovie-favoris-v1';
  var MOTIF = /^(exp|mode|mj|soiree|esprit):[^\s]+$/;

  var stockageForce = null; /* tests Node uniquement */
  var cache = null; /* Set de clés, chargé paresseusement */

  function stockage() {
    if (stockageForce) return stockageForce;
    try { return global.localStorage || null; } catch (e) { return null; }
  }
  function cleValide(cle) {
    return typeof cle === 'string' && MOTIF.test(cle);
  }
  function charger() {
    if (cache) return cache;
    cache = new Set();
    var brut = null;
    try {
      var s = stockage();
      brut = s ? s.getItem(CLE) : null;
    } catch (e) { brut = null; }
    if (!brut) return cache;
    try {
      var data = JSON.parse(brut);
      if (!data || data.version !== 1 || !Array.isArray(data.items))
        return cache;
      data.items.forEach(function (cle) {
        if (cleValide(cle)) cache.add(cle);
      });
    } catch (e) { /* corrompu : favoris vides, l'écran reste jouable */ }
    return cache;
  }
  function sauver() {
    try {
      var s = stockage();
      if (s) s.setItem(CLE, JSON.stringify(
        { version: 1, items: Array.from(charger()) }));
    } catch (e) { /* quota / navigation privée : l'état reste en mémoire */ }
  }

  function contient(cle) {
    return cleValide(cle) && charger().has(cle);
  }
  /* Bascule et renvoie le nouvel état (true = favori). */
  function basculer(cle) {
    if (!cleValide(cle)) return false;
    var set = charger();
    if (set.has(cle)) set.delete(cle); else set.add(cle);
    sauver();
    return set.has(cle);
  }
  function liste() { return Array.from(charger()); }

  function escAttr(s) {
    return String(s == null ? '' : s).replace(/[&<>"]/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c];
    });
  }
  function libelle(actif, nom) {
    return (actif ? 'Retirer ' : 'Ajouter ') + (nom || 'ce jeu') +
      (actif ? ' des favoris' : ' aux favoris');
  }
  /* Bouton étoile autonome (jamais imbriqué dans un autre bouton).
     Le nom sert au libellé accessible et est relu par brancher(). */
  function htmlEtoile(cle, nom) {
    var actif = contient(cle);
    return '<button class="btn-favori' + (actif ? ' actif' : '') +
      '" type="button" data-favori="' + escAttr(cle) +
      '" data-favori-nom="' + escAttr(nom || '') +
      '" aria-pressed="' + actif + '" aria-label="' +
      escAttr(libelle(actif, nom)) + '" title="' +
      escAttr(libelle(actif, nom)) + '">' +
      '<span aria-hidden="true">' + (actif ? '★' : '☆') + '</span></button>';
  }
  function majBouton(b, actif) {
    b.classList.toggle('actif', actif);
    b.setAttribute('aria-pressed', String(actif));
    var texte = libelle(actif, b.dataset.favoriNom || '');
    b.setAttribute('aria-label', texte);
    b.setAttribute('title', texte);
    var ic = b.querySelector('span');
    if (ic) ic.textContent = actif ? '★' : '☆';
  }
  /* Délégation : un seul écouteur par racine (la feuille réutilisée
     d'un écran à l'autre), le rappel est remplacé à chaque appel.
     La bascule met à jour toutes les étoiles de la même clé dans le
     document, sans re-rendu ; apresBascule(cle, actif, bouton) décide
     ensuite (ex. re-rendre seulement si le filtre Favoris est actif). */
  function brancher(racine, apresBascule) {
    if (!racine || typeof racine.addEventListener !== 'function') return;
    racine._emovieFavorisApres = apresBascule || null;
    if (racine._emovieFavorisBranche) return;
    racine._emovieFavorisBranche = true;
    racine.addEventListener('click', function (e) {
      var b = e.target && e.target.closest
        ? e.target.closest('[data-favori]') : null;
      if (!b || !racine.contains(b)) return;
      e.preventDefault();
      e.stopPropagation();
      var cle = b.dataset.favori;
      var actif = basculer(cle);
      var doc = racine.ownerDocument || global.document;
      if (doc) doc.querySelectorAll('[data-favori]').forEach(function (x) {
        if (x.dataset.favori === cle) majBouton(x, actif);
      });
      else majBouton(b, actif);
      if (racine._emovieFavorisApres)
        racine._emovieFavorisApres(cle, actif, b);
    });
  }

  /* Autre onglet : relire et resynchroniser les étoiles affichées. */
  if (typeof global.addEventListener === 'function' &&
      typeof global.document !== 'undefined') {
    global.addEventListener('storage', function (e) {
      if (!e || e.key !== CLE) return;
      cache = null;
      global.document.querySelectorAll('[data-favori]').forEach(function (b) {
        majBouton(b, contient(b.dataset.favori));
      });
    });
  }

  var api = { CLE: CLE, contient: contient, basculer: basculer,
    liste: liste, htmlEtoile: htmlEtoile, brancher: brancher,
    _test: { cleValide: cleValide,
      definirStockage: function (s) { stockageForce = s; cache = null; } } };
  global.EMOVIE_FAVORIS = api;
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
})(typeof window !== 'undefined' ? window : globalThis);
