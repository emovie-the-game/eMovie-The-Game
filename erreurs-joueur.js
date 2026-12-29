'use strict';
/* eMovie v1.0.17 — messages joueur partagés + pseudo de salon + reprise.
   Un seul endroit traduit les erreurs serveur/réseau en phrases courtes :
   aucun code technique (qiduel_…, PGRST…, constraint…) n'atteint l'écran.
   Les modules salon délèguent ici quand ce fichier est chargé ; chacun
   garde un repli local équivalent si le chargement échoue. */
const EMOVIE_ERREURS = (() => {
  const GENERIQUE = 'Oups, ça n’a pas marché. Réessaie dans un instant.';

  /* Table des codes serveur connus -> phrase joueur courte.
     Ordre important : les cas précis avant les motifs génériques. */
  function message(err) {
    const brut = String((err && (err.message || err.msg || err.error_description || err.hint)) || err || '');
    const bas = brut.toLowerCase();
    const statut = err && err.statut;
    const contient = (...motifs) => motifs.some((m) => bas.includes(m));

    /* --- Salons : codes techniques du serveur (retour-en-partie.sql) --- */
    if (contient('qiduel_partie_commencee', 'partie_commencee'))
      return 'La partie a déjà commencé dans ce salon. Demande à ton ami de te réinviter pour la prochaine.';
    if (contient('qiduel_salon_introuvable', 'salon_introuvable'))
      return 'Salon introuvable : vérifie le code, ou la partie a peut-être déjà commencé.';
    if (contient('qiduel_pseudo_pris', 'pseudo_pris'))
      return 'Ce pseudo est déjà pris dans ce salon. Choisis-en un autre.';
    if (contient('qiduel_salon_ferme', 'salon_ferme', 'qiduel_salon_expire'))
      return 'Ce salon est fermé ou expiré. Demande un nouveau code à ton ami.';
    if (contient('qiduel_salon_plein', 'salon_plein'))
      return 'Ce salon est complet : plus de place libre.';
    if (contient('qiduel_non_connecte', 'non_connecte', 'connexion requise'))
      return 'Connecte-toi pour jouer en ligne.';
    if (contient('qiduel_rate', 'rate_limit', 'rate limit', 'trop de tentatives'))
      return 'Trop de tentatives, attends une minute puis réessaie.';
    if (statut === 429) return 'Trop de tentatives, attends une minute puis réessaie.';

    /* --- Salons : messages serveur déjà en français, précisés --- */
    if (contient('salon fermé', 'salon ferme', 'partie a commencé', 'partie a commence'))
      return 'La partie a déjà commencé dans ce salon. Demande à ton ami de te réinviter pour la prochaine.';
    if (contient('salon expiré', 'salon expire'))
      return 'Ce salon a expiré. Demande un nouveau code à ton ami.';
    if (contient('salon complet', 'plus de place'))
      return 'Ce salon est complet : plus de place libre.';
    if (contient('salon sur invitation', 'invitation uniquement'))
      return 'Ce salon est sur invitation uniquement.';
    if (contient('salon introuvable', 'salon inconnu'))
      return 'Salon introuvable : vérifie le code, ou la partie a peut-être déjà commencé.';
    if (contient('réservée à l’hôte', "réservée à l'hôte", 'reservee a l’hote', 'hôte enchaîne', "l’hôte enchaîne"))
      return 'C’est l’hôte qui enchaîne. La suite arrive toute seule.';
    if (contient('pseudo est déjà pris', 'pseudo deja pris', 'pseudo déjà pris'))
      return 'Ce pseudo est déjà pris dans ce salon. Choisis-en un autre.';
    if (contient('pseudo vide', 'choisis un pseudo'))
      return 'Choisis un pseudo pour entrer dans le salon.';
    if (contient('pseudo trop long', 'pseudo invalide'))
      return 'Pseudo invalide : 20 caractères maximum.';
    if (contient('joueur introuvable', 'pas de révélation', 'pas de revelation',
        'aucune manche', 'aucune partie', 'partie non commencée', 'partie déjà terminée',
        'manche déjà révélée', 'phase incorrecte', 'prompt périmé', 'prompt perime'))
      return 'La partie a avancé entre-temps. L’écran se met à jour tout seul.';
    if (contient('pas assez de joueurs', 'tous les joueurs doivent', 'il faut au moins',
        'il faut 2', 'joueurs présents', 'joueurs prets', 'joueurs prêts'))
      return 'Pas assez de joueurs prêts pour lancer. Attends tes amis et mets-toi prêt.';
    if (contient('entre le code', 'code du salon'))
      return 'Entre le code du salon de ton ami.';

    /* --- Réseau / session / fonction absente --- */
    if (contient('failed to fetch', 'network', 'load failed', 'fetch failed',
        'connexion impossible', 'hors ligne', 'offline', 'abort', 'timeout',
        'délai dépassé', 'delai depasse', 'timed out'))
      return 'Connexion impossible pour le moment. Vérifie ton réseau puis réessaie.';
    if (statut === 404 || contient('pgrst202', 'schema cache',
        'could not find the function', 'does not exist', 'relation'))
      return 'En ligne bientôt pour ce jeu. Réessaie plus tard ou joue en local.';
    if (statut === 401 || statut === 403 ||
        contient('jwt', 'invalid refresh', 'refresh token', 'session expir', 'session a expiré'))
      return 'Ta session a expiré, reconnecte-toi.';
    if (contient('duplicate key', 'violates', 'constraint', 'column', 'syntax',
        'permission denied', 'row-level', 'qiduel_', 'emovie_', 'pgrst'))
      return GENERIQUE;

    /* Messages joueur déjà rédigés (français, sans code) : conservés,
       bornés en longueur pour ne jamais afficher un pavé serveur. */
    if (brut && brut.length <= 160 && !/[_{}]/.test(brut) &&
        (/[àâéèêëîïôöùûüç]/i.test(brut) ||
         /^(salon|joueur|action|pas assez|tous les|il faut|ce salon|partie|pseudo|code|connexion|en ligne|compose|configure|prompt|ce n’est pas|aucune|choisis|entre|donne|complète|touche|réponse|draft|imposteur|indice|ton indice|manche|lance)/i.test(brut)))
      return brut;
    return GENERIQUE;
  }

  /* Vrai si l'erreur dit « pseudo déjà pris dans ce salon » : l'écran
     met alors le champ pseudo en évidence. */
  function estPseudoPris(err) {
    const bas = String((err && err.message) || err || '').toLowerCase();
    return bas.includes('qiduel_pseudo_pris') || bas.includes('pseudo_pris') ||
      bas.includes('déjà pris dans ce salon') || bas.includes('pseudo est déjà pris');
  }

  /* ---------- Pseudo de salon ----------
     Profil v1.0.7 réclamé = pseudo pré-rempli partout. À défaut, le
     premier nom local, sauf les défauts génériques (« Joueur 1 »…) qui
     collisionnent entre téléphones : on génère alors un pseudo unique
     stable sur cet appareil. */
  const DEFAUTS = ['joueur 1', 'joueur', 'invite', 'invité', 'joueur1'];
  function lireJSON(cle) {
    try { return JSON.parse(localStorage.getItem(cle) || 'null'); } catch { return null; }
  }
  function pseudoReclame() {
    if (typeof localStorage === 'undefined') return '';
    const porte = lireJSON('emovie-porte-profil-v1');
    if (porte && porte.pseudo) return String(porte.pseudo).slice(0, 20);
    try {
      const S = typeof window !== 'undefined' && window.QIDUEL_SOCIAL;
      const p = S && S.etat && S.etat().profil;
      if (p && p.pseudoReclame && p.pseudo) return String(p.pseudo).slice(0, 20);
    } catch { /* profil local absent */ }
    return '';
  }
  function pseudoUniqueLocal() {
    const cle = 'emovie-pseudo-salon-unique-v1';
    let v = '';
    try { v = localStorage.getItem(cle) || ''; } catch { /* stockage fermé */ }
    if (!v || DEFAUTS.includes(v.toLowerCase())) {
      v = 'Joueur-' + Math.random().toString(36).slice(2, 6).toUpperCase();
      try { localStorage.setItem(cle, v); } catch { /* tant pis, session seule */ }
    }
    return v;
  }
  function pseudoSalon() {
    const reclame = pseudoReclame();
    if (reclame) return reclame;
    const noms = (typeof localStorage !== 'undefined' && lireJSON('qiduel-joueurs-locaux')) || [];
    const premier = Array.isArray(noms) && noms[0] ? String(noms[0]).trim() : '';
    if (premier && !DEFAUTS.includes(premier.toLowerCase())) return premier.slice(0, 20);
    return pseudoUniqueLocal();
  }

  /* ---------- Reprise de salon (bannière accueil) ----------
     Lit les clés déjà sauvées par chaque module. La bannière ne promet
     rien : au tap, le module rouvre le salon et le serveur tranche ;
     si le salon est fini/introuvable, le module affiche la sortie et
     efface sa clé (voir catalogue300/quitterOnline et écrans de sortie). */
  const CLES_REPRISE = [
    { cle: 'emovie-catalogue300-salon', type: 'catalogue' },
    { cle: 'emovie-soiree-salon', type: 'soiree' },
    { cle: 'emovie-imposteur-salon', type: 'imposteur' },
  ];
  function salonConnu() {
    if (typeof localStorage === 'undefined') return null;
    for (const { cle, type } of CLES_REPRISE) {
      const v = lireJSON(cle);
      if (v && v.roomId && v.code) return { type, cle, roomId: v.roomId, code: v.code, info: v };
    }
    return null;
  }
  function oublierSalon(cle) {
    try { localStorage.removeItem(cle); } catch { /* déjà absent */ }
    majBanniereReprise();
  }

  function chargerScript(src, suite) {
    const sc = document.createElement('script');
    sc.src = src + (src.includes('?') ? '&' : '?') + 'v=' +
      (document.querySelector('meta[name="emovie-version"]')?.content || 'v1.0.17').replace(/^v/, '');
    sc.onload = suite;
    sc.onerror = suite;
    document.body.appendChild(sc);
  }
  function reprendreSalon(connu) {
    if (!connu) return;
    if (connu.type === 'catalogue') {
      const ouvrir = () => {
        if (window.EMOVIE_CATALOGUE300 && connu.info.fiche)
          window.EMOVIE_CATALOGUE300.ouvrirOnline(connu.info.fiche);
      };
      if (window.EMOVIE_CATALOGUE300) ouvrir();
      else if (window.EMOVIE_CHARGER_CATALOGUE300) window.EMOVIE_CHARGER_CATALOGUE300(ouvrir);
      else chargerScript('catalogue300.js', ouvrir);
      return;
    }
    if (connu.type === 'soiree') {
      const ouvrir = () => window.EMOVIE_SOIREE &&
        window.EMOVIE_SOIREE.ouvrirSalonOnline(connu.info);
      if (window.EMOVIE_SOIREE) { ouvrir(); return; }
      chargerScript('compose.js', () => chargerScript('objectif.js', () =>
        chargerScript('joueur-parfait.js', () => chargerScript('soiree.js', ouvrir))));
      return;
    }
    if (window.EMOVIE_IMPOSTEUR_ONLINE)
      window.EMOVIE_IMPOSTEUR_ONLINE.ouvrirSalon({ roomId: connu.roomId, code: connu.code });
  }

  function majBanniereReprise() {
    if (typeof document === 'undefined') return;
    const zone = document.getElementById('reprise-salon');
    if (!zone) return;
    const connu = salonConnu();
    if (!connu) { zone.hidden = true; zone.innerHTML = ''; return; }
    zone.hidden = false;
    zone.innerHTML =
      '<p>🎮 Tu as une partie en cours (salon <b>' +
      String(connu.code).replace(/[<>&"]/g, '') + '</b>).</p>' +
      '<button class="btn btn-creer" type="button" id="btn-reprendre-salon">▶ Reprendre ta partie</button> ' +
      '<button class="suggestion" type="button" id="btn-oublier-salon">Oublier</button>';
    zone.querySelector('#btn-reprendre-salon').addEventListener('click', () => reprendreSalon(connu));
    zone.querySelector('#btn-oublier-salon').addEventListener('click', () => oublierSalon(connu.cle));
  }

  if (typeof document !== 'undefined') {
    if (document.readyState === 'loading')
      document.addEventListener('DOMContentLoaded', majBanniereReprise);
    else majBanniereReprise();
    /* Le salon peut naître/mourir pendant la session : bannière à jour
       au retour sur l'accueil (focus/visibilité), sans polling. */
    document.addEventListener('visibilitychange', () => {
      if (document.visibilityState !== 'hidden') majBanniereReprise();
    });
    window.addEventListener('focus', majBanniereReprise);
  }

  return { message, estPseudoPris, pseudoReclame, pseudoSalon, salonConnu,
    oublierSalon, reprendreSalon, majBanniereReprise, GENERIQUE };
})();
if (typeof window !== 'undefined') window.EMOVIE_ERREURS = EMOVIE_ERREURS;
if (typeof module !== 'undefined' && module.exports) module.exports = EMOVIE_ERREURS;
