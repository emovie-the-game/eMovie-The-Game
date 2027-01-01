'use strict';
/* QIDUEL — client salons & matchmaking (PROMPT 006).
   Local : réel, hors ligne, un seul téléphone.
   Online : autorité serveur Supabase. Tant que config.js est vide, aucun
   faux salon, aucun faux joueur : l'étape de branchement est affichée. */
(() => {
  const L = QIDUEL_LOBBIES;
  /* Libellés joueurs des variantes du catalogue (jamais d'identifiant brut). */
  const LIB_VAR = { classique: 'Classique', chronometre: 'Chronométré',
    elimination: 'Élimination', inverse: 'Inverse', difficile: 'Difficile',
    expert: 'Expert', equipes: 'Équipes', individuel: 'Individuel',
    imposteur: 'Imposteur', 'sans-indices': 'Sans indices', survie: 'Survie',
    'classement-aveugle': 'Classement aveugle' };
  const esc = (t) => String(t == null ? '' : t).replace(/[&<>"']/g,
    (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const etat = L.etatOnline(typeof QIDUEL_ONLINE !== 'undefined' ? QIDUEL_ONLINE : null);
  const jeuxLancables = () => QIDUEL_CATALOGUE.JEUX.filter((j) => QIDUEL_CATALOGUE.estLancable(j));
  const optionsJeux = (sel) => jeuxLancables().map((j) =>
    '<option value="' + j.id + '"' + (j.id === sel ? ' selected' : '') + '>' + esc(j.icone + ' ' + j.nom) + ' (' + j.joueursMin + '–' + j.joueursMax + ')</option>').join('');
  const optionsVariantes = () => Object.entries(LIB_VAR).map(([v, l]) => '<option value="' + v + '">' + esc(l) + '</option>').join('');
  /* Entrée générique : uniquement des moteurs online réels. Avant, elle
     créait/rejoignait des salons sans écran de jeu : l'hôte partait seul
     dans son module, les invités restaient dans ce lobby générique. */
  const JEUX_ONLINE = [
    { valeur: 'soiree|trio-encheres', nom: '🎉 Compose ton Trio', min: 2, max: 2 },
    { valeur: 'soiree|compose5-stats', nom: '🎉 Compose ton Five', min: 2, max: 2 },
    { valeur: 'soiree|bracket-debat', nom: '🎉 Bracket débat', min: 2, max: 12 },
    { valeur: 'soiree|xi-aveugle', nom: '🎉 XI à l’aveugle (football)', min: 2, max: 2 },
    { valeur: 'soiree|rapproche-zero', nom: '🎉 Rapproche du Zéro', min: 2, max: 2 },
    { valeur: 'soiree|culture-ldc', nom: '🏆 Culture LDC (football)', min: 2, max: 8 },
    { valeur: 'soiree|xi-ldc', nom: '⭐ XI LDC (football)', min: 2, max: 4 },
    { valeur: 'soiree|culture-worldcup', nom: '🌍 Culture World Cup (football)', min: 2, max: 8 },
    { valeur: 'soiree|xi-worldcup', nom: '🌎 XI World Cup (football)', min: 2, max: 4 },
    { valeur: 'catalogue300|006', nom: '🎮 QCM éclair', min: 2, max: 12 },
    { valeur: 'foot-imposteur|imposteur', nom: '🕵️ Imposteur Football', min: 4, max: 12 },
  ];
  const optionsJeuxOnline = () => JEUX_ONLINE.map((j) =>
    '<option value="' + j.valeur + '">' + esc(j.nom) + ' (' + j.min + '–' + j.max + ')</option>').join('');
  const optionsUniversOnline = () =>
    '<option value="football">⚽ Le stade</option>' +
    '<option value="culture">🍿 Pop Culture</option>';
  function choixOnline(valeur, univers) {
    const jeu = JEUX_ONLINE.find((j) => j.valeur === valeur) || JEUX_ONLINE[0];
    const [gameId, variante] = jeu.valeur.split('|');
    /* Mission3 (Culture/XI LDC + Coupe du monde) : football uniquement,
       quel que soit l'univers choisi dans le formulaire générique. */
    const mission3 = ['culture-ldc', 'xi-ldc', 'culture-worldcup', 'xi-worldcup']
      .includes(variante);
    /* Culture : le serveur online garde anime/cinéma séparés, on
       choisit un côté par salon. QCM catalogue : A006 canonique. */
    const culture = ['culture', 'anime', 'cinema'].includes(univers);
    const u = mission3 ? 'football'
      : culture ? (Math.random() < 0.5 ? 'anime' : 'cinema')
      : 'football';
    return { jeu, gameId, univers: u,
      variante: gameId === 'soiree' ? variante + '|' + u
        : gameId === 'catalogue300' ? (culture ? 'A' : 'F') + variante
        : variante };
  }
  const bandeauOnline = etat.branche ? '' :
    '<p class="salon-alerte">🌐 <b>Online pas encore branché.</b> Il manque une étape compte : créer le projet Supabase gratuit <b>eMovie</b> (séparé de NOETIQ), appliquer le schéma fourni, puis coller URL + clé publishable dans <code>config.js</code>. En attendant, aucun faux salon : le <b>mode local</b> ci-dessous est réel et jouable tout de suite.</p>';

  /* Étape 5b salon : partage WhatsApp + face-à-face équipes.
     Copie du code : délégation unique ici, les autres lobbys
     (CF, catalogue300, soirée, imposteur) émettent [data-copier-code]. */
  const copierTexte = async (texte, bouton, libelleOk) => {
    try {
      await navigator.clipboard.writeText(texte);
      if (bouton) {
        const avant = bouton.textContent;
        bouton.textContent = libelleOk;
        setTimeout(() => { if (bouton.isConnected) bouton.textContent = avant; }, 2000);
      } else toast(libelleOk);
      return true;
    } catch { toast(texte); return false; }
  };
  document.addEventListener('click', async (e) => {
    const cible = e.target.closest &&
      e.target.closest('[data-inviter-salon],[data-copier-lien],[data-copier-code]');
    if (!cible) return;
    if (cible.dataset.copierCode != null) {
      await copierTexte(cible.dataset.copierCode || '', cible, '✓ Code copié');
      return;
    }
    const code = cible.dataset.inviterSalon || cible.dataset.copierLien || '';
    const lien = L.lienInvitation(location.href, code);
    if (cible.dataset.copierLien != null) {
      await copierTexte(lien, cible, '✓ Lien copié');
      return;
    }
    const jeu = cible.dataset.inviterJeu || 'eMovie';
    const texte = 'Rejoins mon salon ' + jeu + ' sur eMovie ! Code : ' + code;
    if (navigator.share) {
      try {
        await navigator.share({ title: 'eMovie : The Game', text: texte, url: lien });
      } catch (err) {
        /* Annulation du partage natif : rien à faire. Autre échec :
           secours copie du lien. */
        if (!err || err.name !== 'AbortError')
          await copierTexte(lien, cible, '✓ Lien copié');
      }
    } else {
      await copierTexte(lien, cible, '✓ Lien copié');
    }
  });
  const NOM_JEU_SALON = { soiree: 'Soirée', catalogue300: 'QCM éclair',
    'foot-imposteur': 'Imposteur Football' };
  const partageWhatsAppHtml = (code, nomJeu) =>
    '<a class="btn-partage-wa" target="_blank" rel="noopener" href="' +
    esc(L.lienWhatsApp(location.href, code, nomJeu, true)) +
    '">💬 Inviter sur WhatsApp</a>';
  /* Face-à-face si >= 2 équipes distinctes, sinon null (liste actuelle). */
  function equipesFaceHtml(joueurs, ligne) {
    const groupes = L.grouperEquipes ? L.grouperEquipes(joueurs, 'equipe') : null;
    if (!groupes) return null;
    return '<div class="equipes-face">' + groupes.map((g, i) =>
      (i ? '<span class="equipes-vs" aria-hidden="true">VS</span>' : '') +
      '<section class="equipe-col"><h3>' + esc(g.nom) + '</h3><ul>' +
      g.joueurs.map((j) => '<li>' + ligne(j, true) + '</li>').join('') +
      '</ul></section>').join('') + '</div>';
  }

  /* ---------- Client online Supabase (REST + RPC d'autorité) ----------
     Auth partagée : window.EMOVIE_AUTH (compte-online) si présent, sinon
     session relue dans localStorage à CHAQUE auth (jamais un cache périmé
     d'un autre module). Refresh dédupliqué localement. Jamais de nouvel
     invité si une session existe (liée ou non) et que son refresh échoue :
     changer d'identité en silence casserait salons et progression. */
  function erreurJoueur(err) {
    if (window.EMOVIE_ERREURS) return window.EMOVIE_ERREURS.message(err);
    const brut = String((err && (err.message || err.msg || err.hint)) || err || '');
    const bas = brut.toLowerCase(), statut = err && err.statut;
    if (statut === 404 || /pgrst202|schema cache|could not find the function|does not exist|relation .* does not/.test(bas))
      return 'En ligne bientôt pour ce jeu. Réessaie plus tard ou joue en local.';
    if (/failed to fetch|network|load failed|fetch failed/.test(bas))
      return 'Connexion impossible pour le moment, réessaie dans un instant.';
    if (statut === 429 || bas.includes('rate limit') || bas.includes('trop de tentatives'))
      return 'Trop de tentatives, attends une minute puis réessaie.';
    if (statut === 401 || statut === 403 || /jwt|invalid refresh|refresh token|session.*expir/.test(bas))
      return 'Ta session a expiré, reconnecte-toi.';
    if (bas.indexOf('qiduel_partie_commencee') >= 0)
        return 'La partie a déjà commencé dans ce salon. Demande à ton ami de te réinviter pour la prochaine.';
      if (bas.indexOf('qiduel_salon_introuvable') >= 0)
        return 'Salon introuvable : vérifie le code, ou la partie a peut-être déjà commencé.';
      if (bas.indexOf('qiduel_pseudo_pris') >= 0)
        return 'Ce pseudo est déjà pris dans ce salon. Choisis-en un autre.';
      if (bas.indexOf('qiduel_salon_plein') >= 0)
        return 'Ce salon est complet : plus de place libre.';
      if (bas.indexOf('qiduel_non_connecte') >= 0)
        return 'Connecte-toi pour jouer en ligne.';
      if (/duplicate key|violates|constraint|column|syntax|permission denied|row-level/.test(bas))
      return 'Oups, ça n’a pas marché. Réessaie dans un instant.';
    /* Messages serveur déjà en français joueur : conservés tels quels. */
    if (/[àâéèêëîïôöùûüç]/i.test(brut) || /^(salon|joueur|action|pas assez|tous les|il faut|ce salon|partie|pseudo|code|connexion requise|trop d)/i.test(brut))
      return brut;
    return 'Oups, ça n’a pas marché. Réessaie dans un instant.';
  }
  const sessionLiee = (sess) => !!(sess && sess.user &&
    (sess.user.email || (sess.user.identities || []).length ||
     sess.user.is_anonymous === false));
  const lireSession = () => {
    try { return JSON.parse(localStorage.getItem('emovie-online-session') || 'null'); }
    catch { return null; }
  };
  const sauverSession = (sess) => {
    try { localStorage.setItem('emovie-online-session', JSON.stringify(sess)); } catch {}
  };
  const sessionValide = (sess) => !!(sess && sess.access_token && sess.expires_at &&
    sess.expires_at * 1000 > Date.now() + 60000);
  let authEnCours = null;
  const Online = {
    auth() {
      if (authEnCours) return authEnCours; // dédup refresh / signup
      authEnCours = (async () => {
        const A = typeof window !== 'undefined' ? window.EMOVIE_AUTH : null;
        if (A) {
          const fn = typeof A === 'function' ? A
            : (A.auth || A.assurerSession || A.getSession || A.session);
          if (fn) {
            const res = await fn.call(A);
            const sess = res && (res.session || res);
            if (sess && sess.access_token) return sess;
            /* EMOVIE_AUTH peut ne renvoyer que l'identité : le jeton vit
               dans la session partagée, relue ci-dessous. */
            const relue = lireSession();
            if (sessionValide(relue)) return relue;
            if (!relue) throw new Error('Ta session a expiré, reconnecte-toi.');
            // sinon : refresh local dédupliqué ci-dessous, jamais d'invité neuf
          }
        }
        const session = lireSession(); // relue à chaque auth
        if (sessionValide(session)) return session;
        if (session && session.refresh_token) {
          let rr = null;
          try {
            rr = await fetch(QIDUEL_ONLINE.supabaseUrl + '/auth/v1/token?grant_type=refresh_token', {
              method: 'POST',
              headers: { apikey: QIDUEL_ONLINE.publishableKey, 'Content-Type': 'application/json' },
              body: JSON.stringify({ refresh_token: session.refresh_token }),
            });
          } catch { /* réseau : traité comme échec, pas de nouvel invité */ }
          if (rr && rr.ok) { const s2 = await rr.json(); sauverSession(s2); return s2; }
          throw new Error(sessionLiee(session)
            ? 'Ta session a expiré, reconnecte-toi.'
            : 'Connexion impossible pour le moment, réessaie dans un instant.');
        }
        if (session) throw new Error('Ta session a expiré, reconnecte-toi.');
        let r;
        try {
          r = await fetch(QIDUEL_ONLINE.supabaseUrl + '/auth/v1/signup', {
            method: 'POST',
            headers: { apikey: QIDUEL_ONLINE.publishableKey, 'Content-Type': 'application/json' },
            body: JSON.stringify({ data: {} }),
          });
        } catch { throw new Error('Connexion impossible pour le moment, réessaie dans un instant.'); }
        if (!r.ok) throw new Error('Connexion impossible pour le moment, réessaie dans un instant.');
        const s2 = await r.json(); sauverSession(s2); return s2;
      })().finally(() => { authEnCours = null; });
      return authEnCours;
    },
    async rpc(nom, args = {}) {
      /* rpc vit sur EMOVIE_COMPTE (compte-online), pas EMOVIE_AUTH :
         c'est lui qui route Cloudflare d'abord, Supabase en secours.
         Chercher sur EMOVIE_AUTH envoyait tout en Supabase direct et
         rendait les salons Cloudflare introuvables par code. */
      const C = typeof window !== 'undefined' ? window.EMOVIE_COMPTE : null;
      if (C && typeof C.rpc === 'function') {
        try { return await C.rpc(nom, args); }
        catch (err) { throw new Error(erreurJoueur(err)); }
      }
      const s = await this.auth();
      let r;
      try {
        r = await fetch(QIDUEL_ONLINE.supabaseUrl + '/rest/v1/rpc/' + nom, {
          method: 'POST',
          headers: { apikey: QIDUEL_ONLINE.publishableKey, Authorization: 'Bearer ' + s.access_token, 'Content-Type': 'application/json' },
          body: JSON.stringify(args),
        });
      } catch (err) { throw new Error(erreurJoueur(err)); }
      const data = await r.json().catch(() => null);
      if (!r.ok) { const e = new Error((data && (data.message || data.hint)) || '');
        e.statut = r.status; throw new Error(erreurJoueur(e)); }
      return data;
    },
  };
  /* Double soumission : boutons désactivés pendant l'appel, garde d'entrée. */
  function verrouiller(zone, promesse) {
    const boutons = zone ? [...zone.querySelectorAll('button')] : [];
    boutons.forEach((b) => { b.disabled = true; });
    return Promise.resolve(promesse).finally(() =>
      boutons.forEach((b) => { if (b.isConnected) b.disabled = false; }));
  }
  const exigerOnline = () => { if (!etat.branche) { toast('Online pas encore branché : voir l’étape Supabase'); return false; } return true; };

  /* ---------- Feuille Créer ---------- */
  $('#feuille-creer').innerHTML =
    '<h2 id="t-creer">Créer une partie en ligne</h2>' + bandeauOnline +
    '<form id="form-creer" class="salon-form">' +
    '<label>Ton pseudo<input id="c-pseudo" maxlength="20" autocomplete="off" placeholder="Pseudo"></label>' +
     '<label>Jeu<select id="c-jeu">' + optionsJeuxOnline() + '</select></label>' +
    '<label>Visibilité<select id="c-visibilite"><option value="prive">Privé (code)</option><option value="public">Public</option><option value="invitation">Invitation uniquement</option></select></label>' +
    '<label>Joueurs max<input id="c-max" type="number" min="2" max="12" value="8"></label>' +
    '<label>Équipes<select id="c-equipes"><option value="individuel">Individuel</option><option value="choix">Choix libre</option><option value="auto">Automatique</option><option value="duel-1v1">1 contre 1</option><option value="equilibrees">Équilibrées</option><option value="multi">Plusieurs équipes</option></select></label>' +
     '<label>Univers<select id="c-variante">' + optionsUniversOnline() + '</select></label>' +
    '<label>Durée de manche (secondes)<input id="c-duree" type="number" min="5" max="600" value="60"></label>' +
    '<label>Difficulté<select id="c-difficulte"><option value="1">Facile</option><option value="2" selected>Moyenne</option><option value="3">Expert</option></select></label>' +
    '<button class="btn btn-creer" type="submit">Créer le salon</button></form>' +
    '<p class="salon-note">Code court partageable par lien WhatsApp. Le serveur reste autorité sur scores, rôles secrets et chrono.</p>' +
    '<button class="fermer" type="button" data-fermer>Fermer</button>';

  /* ---------- Feuille Rejoindre ---------- */
  $('#feuille-rejoindre').innerHTML =
    '<h2 id="t-rejoindre">Rejoindre une partie</h2>' + bandeauOnline +
    '<form id="form-rejoindre" class="salon-form">' +
    '<label>Ton pseudo<input id="r-pseudo" maxlength="20" autocomplete="off" placeholder="Pseudo"></label>' +
    '<label>Code du salon<input id="r-code" maxlength="6" autocomplete="off" placeholder="ABC234" style="text-transform:uppercase"></label>' +
    '<button class="btn btn-rejoindre" type="submit">Rejoindre par code</button></form>' +
    '<div class="salon-actions">' +
    '<button class="btn btn-local" type="button" id="r-publics">🌍 Salons publics</button>' +
    '<button class="btn btn-local" type="button" id="r-matchmaking">⚡ Matchmaking automatique</button></div>' +
    '<div id="r-liste-publics"></div>' +
    '<p class="salon-note">Lien d’invitation : ouvre le lien de ton ami, le code se remplit tout seul. Salon complet, fermé ou introuvable : message clair, jamais d’attente silencieuse.</p>' +
    '<button class="fermer" type="button" data-fermer>Fermer</button>';

  /* ---------- Feuilles Lobby + Matchmaking (créées dynamiquement) ---------- */
  document.body.insertAdjacentHTML('beforeend',
    '<section class="feuille feuille-large" id="feuille-salon" aria-labelledby="t-salon"><div id="salon-contenu"></div>' +
    '<button class="fermer" type="button" data-fermer>Fermer</button></section>' +
    '<section class="feuille" id="feuille-matchmaking" aria-labelledby="t-mm"><h2 id="t-mm">⚡ Matchmaking</h2>' + bandeauOnline +
    '<form id="form-mm" class="salon-form"><label>Ton pseudo<input id="mm-pseudo" maxlength="20" autocomplete="off" placeholder="Pseudo"></label>' +
     '<label>Jeu<select id="mm-jeu">' + optionsJeuxOnline() + '</select></label>' +
     '<label>Univers<select id="mm-variante">' + optionsUniversOnline() + '</select></label>' +
    '<label>Joueurs voulus<input id="mm-nb" type="number" min="2" max="12" value="4"></label>' +
    '<label>Difficulté<select id="mm-difficulte"><option value="1">Facile</option><option value="2" selected>Moyenne</option><option value="3">Expert</option></select></label>' +
    '<button class="btn btn-creer" type="submit">Chercher des joueurs</button></form>' +
    '<div id="mm-etat" role="status"></div>' +
    '<button class="fermer" type="button" data-fermer>Fermer</button></section>');
  $$('#feuille-salon [data-fermer], #feuille-matchmaking [data-fermer], #feuille-creer [data-fermer], #feuille-rejoindre [data-fermer]')
    .forEach((b) => b.addEventListener('click', fermerFeuille));

  /* ---------- Lobby en ligne (quand branché) ---------- */
  let salonOnline = null, pollTimer = null, signatureLobby = null;
  let pollEnCours = false, pollEchecs = 0, pollProchain = 0, pollErreur = '';
  let chatBrouillon = '';
  const scriptsEnCours = {}, scriptsEssais = {};
  function chargerScript(src, suite, echec) {
    if (scriptsEnCours[src]) { scriptsEnCours[src].push({ suite, echec }); return; }
    scriptsEssais[src] = (scriptsEssais[src] || 0) + 1;
    scriptsEnCours[src] = [{ suite, echec }];
    const finir = (ok) => { const cbs = scriptsEnCours[src] || [];
      scriptsEnCours[src] = null;
      cbs.forEach((cb) => (ok ? cb.suite : (cb.echec || cb.suite)) && (ok ? cb.suite : (cb.echec || cb.suite))()); };
    const sc = document.createElement('script'); sc.src = src;
    sc.onload = () => { scriptsEssais[src] = 0; finir(true); };
    sc.onerror = () => { // anti-boucle : un seul réessai auto, puis erreur visible
      if (scriptsEssais[src] < 2) { const cbs = scriptsEnCours[src];
        scriptsEnCours[src] = null;
        chargerScript(src, () => cbs.forEach((cb) => cb.suite && cb.suite()),
          () => cbs.forEach((cb) => (cb.echec || cb.suite) && (cb.echec || cb.suite)()));
      } else finir(false);
    };
    document.body.appendChild(sc);
  }

  /* ---------- Gardien de présence salon ----------
     Cause des expulsions « sans raison » : le heartbeat ne partait
     qu'après un polling réussi ET feuille ouverte. Fermer la feuille,
     passer WhatsApp en arrière-plan ou un RPC lent = silence > 60-90 s
     = absent/expulsé côté serveur. Ici : heartbeat indépendant toutes
     les 15 s, immédiat au retour d'onglet/réseau, arrêté seulement
     quand le joueur quitte vraiment le salon. */
  let presenceRoom = null, presenceRpc = null, presenceTimer = null;
  function battementPresence() {
    if (!presenceRoom || !presenceRpc) return;
    try { const r = presenceRpc('qiduel_heartbeat', { p_room: presenceRoom });
      if (r && r.catch) r.catch(() => {}); } catch {}
  }
  function demarrerPresence(room, rpcFn) {
    if (!room || typeof rpcFn !== 'function') return;
    if (presenceRoom === room && presenceTimer) { battementPresence(); return; }
    presenceRoom = room; presenceRpc = rpcFn;
    clearInterval(presenceTimer);
    battementPresence();
    presenceTimer = setInterval(battementPresence, 15000);
  }
  function arreterPresence(room) {
    if (room && presenceRoom && room !== presenceRoom) return;
    presenceRoom = null; presenceRpc = null;
    clearInterval(presenceTimer); presenceTimer = null;
  }
  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState !== 'hidden') battementPresence(); });
  window.addEventListener('focus', battementPresence);
  window.addEventListener('online', () => {
    battementPresence();
    if (presenceRoom) toast('📶 Connexion retrouvée, tu es toujours dans le salon.');
  });
  window.addEventListener('offline', () => {
    if (presenceRoom) toast('📴 Tu es hors ligne : les autres te voient déconnecté, ta place est gardée un moment.');
  });
  window.EMOVIE_PRESENCE = { demarrer: demarrerPresence, arreter: arreterPresence,
    battement: battementPresence };

  function arreterPollLobby() {
    clearInterval(pollTimer); pollTimer = null;
    pollEnCours = false; pollEchecs = 0; pollProchain = 0; pollErreur = '';
  }
  function fermerSalonsGeneriques() {
    arreterPollLobby(); salonOnline = null; signatureLobby = null; chatBrouillon = '';
    ['feuille-salon', 'feuille-rejoindre', 'feuille-creer', 'feuille-matchmaking', 'feuille-invitation']
      .forEach((id) => { const f = document.getElementById(id);
        if (f) f.classList.remove('ouvert'); });
  }
  /* Route unique lobby -> partie : quel que soit le bouton utilisé pour
     créer/rejoindre (accueil, code, public, matchmaking, lien), tout le
     monde atterrit dans le même module de jeu que l'hôte. */
  const statutFerme = (st) => ['ferme', 'fermé', 'expire', 'expiré', 'closed', 'expired']
    .includes(String(st || '').toLowerCase());
  function ecranSortieSalon(snap, message) {
    arreterPollLobby();
    const roomId = snap && snap.id;
    ouvrirFeuille('feuille-salon');
    $('#salon-contenu').innerHTML =
      '<h2 id="t-salon">Salon ' + esc((snap && snap.code) || '') + '</h2>' +
      '<p class="salon-alerte">' + esc(message) + '</p>' +
      '<button class="btn btn-local" id="s-sortir" type="button">Sortir du salon</button>';
    $('#s-sortir').addEventListener('click', async () => {
      const b = $('#s-sortir'); b.disabled = true;
      arreterPresence(roomId);
      if (roomId) { try { await Online.rpc('qiduel_leave_room', { p_room: roomId }); } catch {} }
      salonOnline = null; signatureLobby = null; chatBrouillon = '';
      fermerFeuille();
    });
    return true;
  }
  function routerSalon(snap) {
    if (statutFerme(snap.statut))
      return ecranSortieSalon(snap, String(snap.statut).toLowerCase().startsWith('exp')
        ? 'Ce salon a expiré. Demande un nouveau code à ton ami ou crée une partie.'
        : 'Ce salon est fermé. Crée une nouvelle partie ou rejoins-en une autre.');
    const jeuId = snap.parametres.jeuId, variante = snap.parametres.variante;
    const info = { roomId: snap.id, code: snap.code, variante };
    const echecChargement = () => ecranSortieSalon(snap,
      'Le jeu n’a pas pu se charger (connexion ?). Réessaie dans un instant.');
    if (jeuId === 'soiree') {
      fermerSalonsGeneriques();
      const ouvrir = () => window.EMOVIE_SOIREE &&
        window.EMOVIE_SOIREE.ouvrirSalonOnline(info);
      if (window.EMOVIE_SOIREE) ouvrir();
      else chargerScript('compose.js', () => chargerScript('objectif.js', () => chargerScript('joueur-parfait.js', () => chargerScript('soiree.js', ouvrir, echecChargement), echecChargement), echecChargement), echecChargement);
      return true;
    }
    if (jeuId === 'catalogue300' && /^[FAC]\d{3}$/.test(variante || '')) {
      fermerSalonsGeneriques();
      const ouvrir = () => window.EMOVIE_CATALOGUE300 &&
        window.EMOVIE_CATALOGUE300.ouvrirSalonOnline(info);
      if (window.EMOVIE_CATALOGUE300) ouvrir();
      else if (window.EMOVIE_CHARGER_CATALOGUE300) window.EMOVIE_CHARGER_CATALOGUE300(ouvrir);
      else chargerScript('catalogue300.js', ouvrir, echecChargement);
      return true;
    }
    if (jeuId === 'esprit') {
      /* Salon Savoir créé sur Cloudflare : sans cette route, l'invité
         restait coincé dans le lobby générique sans moteur de jeu. */
      fermerSalonsGeneriques();
      const ouvrir = () => window.EMOVIE_ESPRIT &&
        window.EMOVIE_ESPRIT.ouvrirSalonOnline({
          code: snap.code, variante, direct: true,
          config: snap.parametres.config || null });
      if (window.EMOVIE_ESPRIT) ouvrir();
      else chargerScript('esprit.js', ouvrir, echecChargement);
      return true;
    }
    if (jeuId === 'five-roulette') {
      /* Invité lien direct : ouvre l'écran Five Roulette du salon. */
      fermerSalonsGeneriques();
      const ouvrir = () => window.EMOVIE_FIVE_ROULETTE &&
        window.EMOVIE_FIVE_ROULETTE.ouvrirSalonOnline({
          code: snap.code, variante, direct: true,
          config: snap.parametres.config || null });
      if (window.EMOVIE_FIVE_ROULETTE) ouvrir();
      else chargerScript('five-roulette.js', ouvrir, echecChargement);
      return true;
    }
    if (jeuId === 'connaissance') {
      fermerSalonsGeneriques();
      const ouvrir = () => window.EMOVIE_CG_ONLINE &&
        window.EMOVIE_CG_ONLINE.ouvrir(
          (snap.parametres.config && snap.parametres.config.jeu) || variante,
          snap.code, true);
      if (window.EMOVIE_CG_ONLINE) ouvrir();
      else chargerScript('connaissance-online.js', ouvrir, echecChargement);
      return true;
    }
    if (jeuId === 'pilote-quiz' && window.EMOVIE_SALONS_CF) {
      fermerSalonsGeneriques();
      window.EMOVIE_SALONS_CF.ouvrirPilote(snap.code);
      return true;
    }
    if (jeuId === 'bracket-debat' && window.EMOVIE_SALONS_CF) {
      fermerSalonsGeneriques();
      window.EMOVIE_SALONS_CF.ouvrirBracketCF(snap.code);
      return true;
    }
    if (jeuId === 'foot-imposteur' && window.EMOVIE_IMPOSTEUR_ONLINE) {
      fermerSalonsGeneriques();
      window.EMOVIE_IMPOSTEUR_ONLINE.ouvrirSalon(info);
      return true;
    }
    return false;
  }
  function rendreLobbyOnline(snap) {
    const moi = snap.joueurs.find((j) => j.moi);
    const ancienChat = $('#chat-texte');
    if (ancienChat) chatBrouillon = ancienChat.value;
    const chatFocus = ancienChat && document.activeElement === ancienChat;
    const feuilleSalon = $('#feuille-salon');
    const scrollSalon = feuilleSalon && feuilleSalon.classList.contains('ouvert')
      ? feuilleSalon.scrollTop : null;
    const selChat = chatFocus ? [ancienChat.selectionStart, ancienChat.selectionEnd] : null;
    const ligneJoueur = (j, dansEquipe) => {
      const idx = snap.joueurs.indexOf(j);
      return (window.EMOVIE_PHOTO ? EMOVIE_PHOTO.pastille(j, j.avatar || (j.pseudo || '?')[0]) : '<span class="pastille-joueur">' + esc(j.avatar || (j.pseudo || '?')[0]) + '</span>') +
        '<span class="pseudo-joueur">' + esc(j.pseudo) +
        (j.role === 'hote' && snap.joueurs.findIndex((x) => x.role === 'hote' && x.connexion === 'connecte') === idx ? ' 👑 hôte' : '') +
        (!dansEquipe && j.equipe ? ' · ' + esc(j.equipe) : '') +
        (j.pret ? ' · ✅ prêt' : ' · …') +
        (j.connexion !== 'connecte' ? ' · 📴 déconnecté' : '') + '</span>';
    };
    $('#salon-contenu').innerHTML =
      '<h2 id="t-salon">Salon <span class="code-salon-geant">' + esc(snap.code) + '</span></h2>' +
      '<p class="salon-note">' + esc(snap.parametres.jeuId) + ' · ' + esc(snap.parametres.visibilite) + ' · ' +
      snap.joueurs.length + '/' + snap.parametres.joueursMax + ' joueurs · variante ' + esc(LIB_VAR[snap.parametres.variante] || snap.parametres.variante) + '</p>' +
      L.boutonsInvitationHtml(snap.code, NOM_JEU_SALON[snap.parametres.jeuId] || 'eMovie') +
      '<button class="btn btn-local btn-pret-geant" id="s-pret" type="button" aria-pressed="' +
      (moi && moi.pret ? 'true' : 'false') + '">' + (moi && moi.pret ? '✅ Prêt' : 'Je suis prêt') + '</button>' +
      (equipesFaceHtml(snap.joueurs, ligneJoueur) ||
        '<ul class="liste-joueurs">' + snap.joueurs.map((j) =>
          '<li>' + ligneJoueur(j, false) + '</li>').join('') + '</ul>') +
      '<div class="chat-salon">' + snap.chat.map((m) => '<p>' + (m.type === 'systeme'
        ? '<i>' + esc(m.texte) + '</i>' : (window.EMOVIE_PHOTO ? EMOVIE_PHOTO.pastille(m, (m.pseudo || '?')[0], 'pastille-joueur chat-pastille') + ' ' : '') + '<b>' + esc(m.pseudo) + '</b> ' + esc(m.texte)) + '</p>').join('') + '</div>' +
      '<form id="form-chat" class="joueur-ligne"><input id="chat-texte" maxlength="280" placeholder="Message au salon… 😀" value="' + esc(chatBrouillon) + '"><button type="submit">Envoyer</button></form>' +
      '<p class="salon-note" id="s-poll-erreur" role="status">' + esc(pollErreur) + '</p>' +
      '<p class="salon-alerte">Ce salon ancien n’a pas de moteur de partie en ligne. ' +
      'Quitte-le et crée une partie depuis un jeu marqué « En ligne ».</p>' +
      '<button class="btn btn-local" id="s-quitter" type="button">Quitter le salon</button>';
    if (chatFocus) { const c = $('#chat-texte'); c.focus({ preventScroll: true });
      try { c.setSelectionRange(selChat ? selChat[0] : c.value.length,
        selChat ? selChat[1] : c.value.length); } catch {} }
    if (scrollSalon != null && feuilleSalon) feuilleSalon.scrollTop = scrollSalon;
    $('#chat-texte').addEventListener('input', (e) => { chatBrouillon = e.target.value; });
    let envoiLobby = false;
    $('#s-pret').addEventListener('click', async () => {
      if (envoiLobby) return; envoiLobby = true;
      try { await verrouiller($('#salon-contenu'),
        Online.rpc('qiduel_set_ready', { p_room: snap.id, p_ready: !(moi && moi.pret) }));
        rafraichirLobby(); }
      catch (err) { toast(erreurJoueur(err)); }
      finally { envoiLobby = false; } });
    $('#form-chat').addEventListener('submit', async (e) => {
      e.preventDefault(); if (envoiLobby) return;
      const t = $('#chat-texte').value.trim(); if (!t) return;
      envoiLobby = true;
      try { await verrouiller($('#form-chat'),
          Online.rpc('qiduel_send_chat', { p_room: snap.id, p_body: t }));
        chatBrouillon = ''; const c = $('#chat-texte'); if (c) c.value = '';
        rafraichirLobby(); }
      catch (err) { toast(erreurJoueur(err)); } // saisie préservée si échec
      finally { envoiLobby = false; }
    });
    $('#s-quitter').addEventListener('click', async () => {
      if (envoiLobby) return; envoiLobby = true;
      arreterPollLobby(); arreterPresence(snap.id);
      try { await verrouiller($('#salon-contenu'),
        Online.rpc('qiduel_leave_room', { p_room: snap.id })); } catch {}
      salonOnline = null; signatureLobby = null; chatBrouillon = '';
      fermerFeuille(); toast('Tu as quitté le salon');
    });
  }
  if (typeof window !== 'undefined' && window.addEventListener)
    window.addEventListener('emovie:salon-etat', () => { if (pollTimer && !document.hidden) rafraichirLobby(); });
  async function rafraichirLobby() {
    if (document.hidden || !salonOnline || pollEnCours || Date.now() < pollProchain) return;
    pollEnCours = true;
    const room = salonOnline;
    try {
      let snap = await Online.rpc('qiduel_room_snapshot', { p_room: room });
      if (salonOnline !== room) return; // fermé / routé entre-temps
      if (snap && snap.room) { // schéma Supabase appliqué : { me, room, players, chat }
        const r = snap.room;
        snap = { id: r.id, code: r.code, statut: r.status,
          parametres: { jeuId: r.game_id, visibilite: r.visibility, joueursMin: r.players_min,
            joueursMax: r.players_max, variante: r.variant,
            config: r.config || null },
          joueurs: (snap.players || []).map((j) => ({ id: j.user_id, pseudo: j.pseudo, avatar: j.avatar,
            role: j.role, equipe: j.team, pret: j.ready, connexion: j.connection, moi: j.user_id === snap.me })),
          chat: (snap.chat || []).map((m) => ({ type: m.kind, pseudo: m.pseudo, texte: m.body, id: m.user_id || '' })) };
      }
      pollEchecs = 0; pollProchain = 0;
      if (pollErreur) { pollErreur = '';
        const z = $('#s-poll-erreur'); if (z) z.textContent = ''; }
      if (routerSalon(snap)) return;
      Online.rpc('qiduel_heartbeat', { p_room: snap.id }).catch(() => {});
      const signature = JSON.stringify([snap.statut, snap.parametres,
        snap.joueurs.map((j) => [j.pseudo, j.pret, j.role, j.connexion, j.equipe, j.avatar]), snap.chat]);
      if (signature === signatureLobby) return;
      signatureLobby = signature;
      rendreLobbyOnline(snap);
    } catch (err) {
      pollEchecs++;
      pollProchain = Date.now() + Math.min(15000, 2000 * 2 ** pollEchecs);
      pollErreur = '⚠️ ' + erreurJoueur(err) + ' Nouvelle tentative automatique…';
      const z = $('#s-poll-erreur');
      if (z) z.textContent = pollErreur; else toast(pollErreur);
    } finally { pollEnCours = false; }
  }
  function ouvrirLobbyOnline(roomId) {
    salonOnline = roomId;
    demarrerPresence(roomId, (n, p) => Online.rpc(n, p));
    ouvrirFeuille('feuille-salon');
    rafraichirLobby();
    clearInterval(pollTimer);
    pollTimer = setInterval(rafraichirLobby, 2000);
  }

  /* Pseudo de salon : profil réclamé pré-rempli, sinon unique local
     (jamais « Joueur 1 » partagé entre téléphones). */
  function preRemplirPseudos() {
    const p = window.EMOVIE_ERREURS && window.EMOVIE_ERREURS.pseudoSalon();
    if (!p) return;
    ['#c-pseudo', '#r-pseudo', '#mm-pseudo'].forEach((sel) => {
      const champ = $(sel);
      if (champ && (!champ.value.trim() || /^joueur ?1$/i.test(champ.value.trim())))
        champ.value = p;
    });
  }
  preRemplirPseudos();
  document.addEventListener('click', (e) => {
    if (e.target.closest && e.target.closest('[data-ouvrir]')) preRemplirPseudos();
  }, true);
  function surlignerErreurSalon(err) {
    const msg = erreurJoueur(err);
    const pris = window.EMOVIE_ERREURS ? window.EMOVIE_ERREURS.estPseudoPris(err)
      : msg.includes('déjà pris dans ce salon');
    const champ = pris ? $('#r-pseudo')
      : /introuvable|déjà commencé/.test(msg) ? $('#r-code') : null;
    if (champ) { champ.classList.add('champ-erreur'); champ.focus();
      try { champ.select(); } catch {} }
    return msg;
  }

  let envoiFormulaire = false;
  $('#form-creer').addEventListener('submit', async (e) => {
    e.preventDefault(); if (!exigerOnline() || envoiFormulaire) return;
    envoiFormulaire = true;
    $$('#form-creer button').forEach((b) => { b.disabled = true; });
    const pseudo = $('#c-pseudo').value.trim();
    if (!pseudo) { envoiFormulaire = false;
      $$('#form-creer button').forEach((b) => { b.disabled = false; });
      toast('Choisis un pseudo'); return; }
    try {
      const choix = choixOnline($('#c-jeu').value, $('#c-variante').value);
      if (choix.variante.startsWith('xi-aveugle') && choix.univers !== 'football') {
        toast('XI à l’aveugle : football uniquement'); return; }
      const r = await Online.rpc('qiduel_create_room', {
        p_pseudo: pseudo, p_game_id: choix.gameId, p_visibility: $('#c-visibilite').value,
        p_players_min: choix.jeu.min,
        p_players_max: Math.min(choix.jeu.max, Math.max(choix.jeu.min, Number($('#c-max').value))),
        p_teams_mode: 'individuel', p_variant: choix.variante,
        p_round_seconds: Number($('#c-duree').value), p_difficulty: Number($('#c-difficulte').value),
      });
      ouvrirLobbyOnline(r.room_id || r.id);
    } catch (err) { toast(erreurJoueur(err)); }
    finally { envoiFormulaire = false;
      $$('#form-creer button').forEach((b) => { b.disabled = false; }); }
  });
  $('#form-rejoindre').addEventListener('submit', async (e) => {
    e.preventDefault(); if (!exigerOnline() || envoiFormulaire) return;
    const pseudo = $('#r-pseudo').value.trim(), code = $('#r-code').value.trim().toUpperCase();
    if (!pseudo) { toast('Choisis un pseudo'); return; }
    if (!L.codeValide(code)) { toast(L.ERREURS.INTROUVABLE); return; }
    envoiFormulaire = true;
    try {
      const r = await verrouiller($('#form-rejoindre'),
        Online.rpc('qiduel_join_room', { p_code: code, p_pseudo: pseudo }));
      ouvrirLobbyOnline(r.room_id || r.id);
    } catch (err) { toast(surlignerErreurSalon(err)); }
    finally { envoiFormulaire = false; }
  });
  $('#r-publics').addEventListener('click', async () => {
    if (!exigerOnline() || envoiFormulaire) return;
    envoiFormulaire = true;
    try {
      const liste = await verrouiller($('#feuille-rejoindre'),
        Online.rpc('qiduel_public_rooms', {}));
      $('#r-liste-publics').innerHTML = liste.length ? liste.map((s) =>
        '<p class="salon-note">' + esc(s.code) + ' · ' + esc(s.game_id) + ' · ' + s.players + '/' + s.max +
        ' <button type="button" data-code-public="' + esc(s.code) + '">Rejoindre</button></p>').join('')
        : '<p class="salon-note">Aucun salon public ouvert. Crée le tien ou lance le matchmaking.</p>';
      $$('[data-code-public]').forEach((b) => b.addEventListener('click', () => { $('#r-code').value = b.dataset.codePublic; }));
    } catch (err) { toast(erreurJoueur(err)); }
    finally { envoiFormulaire = false; }
  });
  $('#r-matchmaking').addEventListener('click', () => ouvrirFeuille('feuille-matchmaking'));

  /* Matchmaking en ligne : file visuelle, annulable, repli après 45 s.
     Annulation serveur au timeout ET à la fermeture de la feuille.
     Poll anti-chevauchement + backoff, erreur discrète (pas de toast). */
  let mmTimer = null, mmId = null, mmEnCours = false, mmEchecs = 0, mmProchain = 0;
  function arreterMatchmaking(annulerServeur) {
    clearInterval(mmTimer); mmTimer = null; mmEnCours = false;
    mmEchecs = 0; mmProchain = 0;
    const id = mmId; mmId = null;
    if (annulerServeur && id)
      Online.rpc('qiduel_cancel_matchmaking', { p_id: id }).catch(() => {});
  }
  $('#form-mm').addEventListener('submit', async (e) => {
    e.preventDefault(); if (!exigerOnline() || envoiFormulaire || mmId) return;
    const pseudo = $('#mm-pseudo').value.trim(); if (!pseudo) { toast('Choisis un pseudo'); return; }
    envoiFormulaire = true;
    try {
      const choix = choixOnline($('#mm-jeu').value, $('#mm-variante').value);
      if (choix.variante.startsWith('xi-aveugle') && choix.univers !== 'football') {
        toast('XI à l’aveugle : football uniquement'); return; }
      const r = await verrouiller($('#form-mm'), Online.rpc('qiduel_enqueue_matchmaking', {
        p_pseudo: pseudo, p_game: choix.gameId, p_variant: choix.variante,
        p_difficulty: Number($('#mm-difficulte').value),
        p_wanted: Math.min(choix.jeu.max, Math.max(choix.jeu.min, Number($('#mm-nb').value))),
      }));
      if (r.statut === 'trouve' && r.room_id) { ouvrirLobbyOnline(r.room_id); return; }
      mmId = r.id;
      const debut = Date.now();
      $('#mm-etat').innerHTML = '<p>🔎 Recherche de joueurs… <span id="mm-compte">0</span>s ' +
        '<button type="button" id="mm-annuler">Annuler</button></p>' +
        '<p class="salon-note" id="mm-erreur" role="status"></p>';
      $('#mm-annuler').addEventListener('click', () => {
        arreterMatchmaking(true);
        $('#mm-etat').innerHTML = '<p>Recherche annulée.</p>';
      });
      clearInterval(mmTimer);
      mmTimer = setInterval(async () => {
        if (!mmId || mmEnCours || Date.now() < mmProchain) return;
        const sec = Math.floor((Date.now() - debut) / 1000);
        const c = $('#mm-compte'); if (c) c.textContent = sec;
        if (sec >= 45) { // timeout : cancel serveur, jamais d'attente fantôme
          arreterMatchmaking(true);
          $('#mm-etat').innerHTML = '<p>Aucun groupe complet trouvé. Pas d’attente infinie :</p>' +
            '<div class="salon-actions"><button class="btn btn-local" id="mm-prive" type="button">Créer un salon privé</button>' +
            '<button class="btn btn-local" id="mm-local" type="button">Jouer en local</button></div>';
          $('#mm-prive').addEventListener('click', () => ouvrirFeuille('feuille-creer'));
          $('#mm-local').addEventListener('click', () => ouvrirFeuille('feuille-local'));
          return;
        }
        mmEnCours = true;
        const id = mmId;
        try {
          const st = await Online.rpc('qiduel_matchmaking_status', { p_id: id });
          if (mmId !== id) return; // annulé / feuille fermée entre-temps
          mmEchecs = 0; mmProchain = 0;
          const z = $('#mm-erreur'); if (z) z.textContent = '';
          if (st.statut === 'trouve' && st.room_id) {
            arreterMatchmaking(false); ouvrirLobbyOnline(st.room_id);
          } else if (st.statut === 'repli' || st.statut === 'annule') {
            arreterMatchmaking(true);
            $('#mm-etat').innerHTML = '<p>Aucun groupe complet trouvé. Pas d’attente infinie :</p>' +
              '<div class="salon-actions"><button class="btn btn-local" id="mm-prive" type="button">Créer un salon privé</button>' +
              '<button class="btn btn-local" id="mm-local" type="button">Jouer en local</button></div>';
            $('#mm-prive').addEventListener('click', () => ouvrirFeuille('feuille-creer'));
            $('#mm-local').addEventListener('click', () => ouvrirFeuille('feuille-local'));
          }
        } catch (err) {
          mmEchecs++;
          mmProchain = Date.now() + Math.min(15000, 2000 * 2 ** mmEchecs);
          const z = $('#mm-erreur');
          if (z) z.textContent = '⚠️ ' + erreurJoueur(err) + ' Nouvelle tentative automatique…';
        } finally { mmEnCours = false; }
      }, 2000);
    } catch (err) { toast(erreurJoueur(err)); }
    finally { envoiFormulaire = false; }
  });

  /* Fermeture de feuille (fond, Échap, bouton Fermer, autre feuille) :
     arrêt des polls ; matchmaking annulé côté serveur. */
  document.addEventListener('emovie:feuille-fermee', (e) => {
    const id = e && e.detail && (e.detail.id || e.detail.feuille);
    if (!id || id === 'feuille-salon') arreterPollLobby();
    if (!id || id === 'feuille-matchmaking') arreterMatchmaking(true);
  });

  /* ---------- Lien d'invitation direct v1.0.40 ----------
     ?salon=CODE (et anciens #rejoindre=CODE, esprit/connaissance
     compris) : entrée automatique dans le bon salon, sans accueil ni
     saisie du code. Le code est gardé en session (survit au retour
     Google / rechargement), retiré de l'URL dès la capture, et effacé
     après entrée ou erreur terminale. Cloudflare d'abord, secours
     Supabase : même RPC qiduel_join_room que la saisie manuelle, puis
     routerSalon ouvre le module du jeu du salon. */
  const CLE_INVITATION = 'emovie-invitation-salon-v1';
  let invitationEnCours = false;
  function ecranInvitation(html) {
    let f = document.getElementById('feuille-invitation');
    if (!f) {
      f = document.createElement('section');
      f.className = 'feuille feuille-large'; f.id = 'feuille-invitation';
      document.body.appendChild(f);
    }
    f.innerHTML = html;
    ouvrirFeuille('feuille-invitation');
    return f;
  }
  function retourAccueilInvitation() {
    try { sessionStorage.removeItem(CLE_INVITATION); } catch {}
    invitationEnCours = false;
    fermerFeuille();
    const accueil = document.querySelector('[data-section="Accueil"]');
    if (accueil) accueil.click();
  }
  function ecranMessageInvitation(titre, message, boutonsHtml) {
    const f = ecranInvitation(
      '<h2>' + esc(titre) + '</h2>' +
      '<p class="salon-alerte" role="alert">' + esc(message) + '</p>' +
      boutonsHtml);
    const accueil = f.querySelector('#inv-accueil');
    if (accueil) accueil.addEventListener('click', retourAccueilInvitation);
    return f;
  }
  const boutonAccueilInvitation =
    '<button class="btn btn-local btn-pret-geant" id="inv-accueil" type="button">Retour à l’accueil</button>';
  function ecranConnexionInvitation(code) {
    ecranInvitation(
      '<h2>🔗 Salon ' + esc(code) + '</h2>' +
      '<p class="salon-note" role="status">Connexion… on te fait entrer dans le salon de ton ami.</p>');
  }
  function salonsConnus() {
    const connus = [];
    const ajouter = (code, roomId, cle, stockage) => {
      const c = String(code || '').trim().toUpperCase();
      if (L.codeValide(c) && !connus.some((x) => x.code === c))
        connus.push({ code: c, roomId: roomId || null, cle, stockage });
    };
    if (salonOnline && String(salonOnline).startsWith('cf:'))
      ajouter(String(salonOnline).slice(3), salonOnline, null, null);
    ['emovie-catalogue300-salon', 'emovie-soiree-salon', 'emovie-imposteur-salon']
      .forEach((cle) => {
        try {
          const v = JSON.parse(localStorage.getItem(cle) || 'null');
          if (v) ajouter(v.code, v.roomId, cle, 'local');
        } catch {}
      });
    try {
      for (let i = 0; i < sessionStorage.length; i++) {
        const cle = sessionStorage.key(i);
        if (!/^emovie-.*-session$/.test(cle || '')) continue;
        const v = JSON.parse(sessionStorage.getItem(cle) || 'null');
        if (v) ajouter(v.code, 'cf:' + String(v.code || '').toUpperCase(), cle, 'session');
      }
    } catch {}
    return connus;
  }
  async function quitterAutresSalons(autres) {
    for (const autre of autres) {
      if (autre.roomId) {
        try { await Online.rpc('qiduel_leave_room', { p_room: autre.roomId }); } catch {}
      }
      try {
        if (autre.cle && autre.stockage === 'local') localStorage.removeItem(autre.cle);
        if (autre.cle && autre.stockage === 'session') sessionStorage.removeItem(autre.cle);
      } catch {}
    }
    if (salonOnline && autres.some((a) => a.roomId === salonOnline)) {
      arreterPollLobby(); arreterPresence(salonOnline); salonOnline = null;
    }
  }
  function pseudoReclameInvitation() {
    try {
      return (window.EMOVIE_ERREURS && window.EMOVIE_ERREURS.pseudoReclame()) || '';
    } catch { return ''; }
  }
  async function attendreProfilInvitation() {
    /* Porte profil (Google + pseudo unique) : un seul écran, puis
       entrée automatique. On attend sa fermeture sans bloquer l'app. */
    const debut = Date.now();
    for (;;) {
      const reclame = pseudoReclameInvitation();
      if (reclame && !document.getElementById('porte-profil')) return reclame;
      const porte = document.getElementById('porte-profil');
      if (!porte && Date.now() - debut > 3000) return reclame;
      await new Promise((r) => setTimeout(r, 400));
    }
  }
  function demanderPseudoInvitation(code, pseudoInitial, message) {
    return new Promise((resolve) => {
      const f = ecranInvitation(
        '<h2>🔗 Rejoindre le salon ' + esc(code) + '</h2>' +
        (message ? '<p class="salon-alerte" role="alert">' + esc(message) + '</p>' : '') +
        '<form id="form-invitation-pseudo" class="salon-form">' +
        '<label>Ton pseudo<input id="inv-pseudo" maxlength="20" autocomplete="off" ' +
        'placeholder="Pseudo" value="' + esc(pseudoInitial || '') + '"></label>' +
        '<button class="btn btn-rejoindre btn-pret-geant" type="submit">Entrer dans le salon</button></form>' +
        boutonAccueilInvitation);
      f.querySelector('#inv-accueil').addEventListener('click', () => {
        retourAccueilInvitation(); resolve('');
      });
      f.querySelector('#form-invitation-pseudo').addEventListener('submit', (e) => {
        e.preventDefault();
        const pseudo = f.querySelector('#inv-pseudo').value.trim().slice(0, 20);
        if (!pseudo) { toast('Choisis un pseudo'); return; }
        resolve(pseudo);
      });
      const champ = f.querySelector('#inv-pseudo');
      if (champ) champ.focus();
    });
  }
  async function rejoindreInvitation(code, pseudo) {
    ecranConnexionInvitation(code);
    const delai = new Promise((_, rej) => setTimeout(
      () => rej(new Error('Connexion impossible pour le moment, réessaie dans un instant.')), 15000));
    const r = await Promise.race([
      Online.rpc('qiduel_join_room', { p_code: code, p_pseudo: pseudo }), delai]);
    try { sessionStorage.removeItem(CLE_INVITATION); } catch {}
    invitationEnCours = false;
    ouvrirLobbyOnline(r.room_id || r.id);
  }
  async function tenterInvitation(code, pseudo) {
    try {
      await rejoindreInvitation(code, pseudo);
    } catch (err) {
      const message = erreurJoueur(err);
      const pris = window.EMOVIE_ERREURS
        ? window.EMOVIE_ERREURS.estPseudoPris(err)
        : /déjà pris/.test(message);
      if (pris) {
        const propose = (pseudo + '-' +
          Math.random().toString(36).slice(2, 5).toUpperCase()).slice(0, 20);
        const autre = await demanderPseudoInvitation(code, propose,
          'Ce pseudo est déjà pris dans ce salon. On te propose celui-ci, ou écris le tien.');
        if (autre) await tenterInvitation(code, autre);
        return;
      }
      const terminal = /introuvable|déjà commencé|complet|plus de place|fermé|expiré|invitation uniquement/.test(message);
      if (terminal) {
        try { sessionStorage.removeItem(CLE_INVITATION); } catch {}
        invitationEnCours = false;
        ecranMessageInvitation('Salon ' + code, message, boutonAccueilInvitation);
        return;
      }
      /* Réseau faible / session : état clair + réessayer, code gardé. */
      const f = ecranMessageInvitation('Salon ' + code,
        'Connexion… ' + message,
        '<button class="btn btn-rejoindre btn-pret-geant" id="inv-reessayer" type="button">Réessayer</button>' +
        boutonAccueilInvitation);
      f.querySelector('#inv-reessayer').addEventListener('click', () => {
        tenterInvitation(code, pseudo);
      });
    }
  }
  async function demarrerInvitation(code) {
    if (invitationEnCours || !L.codeValide(code)) return;
    invitationEnCours = true;
    window.__emovieInvitationDirecte = code;
    $('#r-code').value = code; $('#code').value = code;
    if (!etat.branche) {
      invitationEnCours = false;
      ecranMessageInvitation('Salon ' + code,
        'Le jeu en ligne n’est pas branché sur cet appareil.', boutonAccueilInvitation);
      return;
    }
    ecranConnexionInvitation(code);
    /* Réseau faible : salons.js peut démarrer avant salons-cloudflare.js
       et compte-online.js (scripts defer). Sans cette attente, la
       jonction partirait en Supabase seul et dirait « introuvable »
       pour un salon Cloudflare. */
    for (let i = 0; i < 150; i++) {
      if (window.EMOVIE_SALONS_CF && window.EMOVIE_COMPTE &&
          typeof window.EMOVIE_COMPTE.rpc === 'function') break;
      await new Promise((r) => setTimeout(r, 100));
    }
    let pseudo = await attendreProfilInvitation();
    const autres = salonsConnus().filter((x) => x.code !== code);
    if (autres.length) {
      const choix = await new Promise((resolve) => {
        const f = ecranMessageInvitation('Autre salon en cours',
          'Tu es déjà dans le salon ' + autres[0].code +
          '. Le quitter pour rejoindre le salon ' + code + ' ?',
          '<button class="btn btn-rejoindre btn-pret-geant" id="inv-quitter-autre" type="button">Quitter l’autre et rejoindre</button>' +
          boutonAccueilInvitation);
        f.querySelector('#inv-quitter-autre').addEventListener('click', () => resolve(true));
        f.querySelector('#inv-accueil').addEventListener('click', () => resolve(false), { once: true });
      });
      if (!choix) { invitationEnCours = false; return; }
      ecranConnexionInvitation(code);
      await quitterAutresSalons(autres);
    }
    if (!pseudo) {
      pseudo = await demanderPseudoInvitation(code, '', '');
      if (!pseudo) { invitationEnCours = false; return; }
    }
    await tenterInvitation(code, pseudo);
  }
  (function capturerInvitation() {
    let code = L.codeDepuisLien(location.href);
    if (code) {
      try {
        sessionStorage.setItem(CLE_INVITATION,
          JSON.stringify({ code, a: Date.now() }));
      } catch {}
      /* Code retiré de l'URL : pas de partage accidentel, pas de
         re-déclenchement au rechargement (la session reprend). */
      try {
        const url = new URL(location.href);
        url.searchParams.delete('salon'); url.searchParams.delete('rejoindre');
        url.hash = url.hash.replace(/[#&](rejoindre|esprit|connaissance)=[^&]*/g, '');
        if (url.hash === '#') url.hash = '';
        history.replaceState(null, '', url.href);
      } catch {}
    } else {
      try {
        const v = JSON.parse(sessionStorage.getItem(CLE_INVITATION) || 'null');
        if (v && L.codeValide(v.code || '') &&
            Date.now() - Number(v.a || 0) < 30 * 60 * 1000) code = v.code;
      } catch {}
    }
    if (code) setTimeout(() => demarrerInvitation(code), 60);
  })();
  $('#form-code').addEventListener('submit', (e) => {
    const code = $('#code').value.trim().toUpperCase();
    if (L.codeValide(code)) $('#r-code').value = code;
  });

  /* ---------- Lobby LOCAL réel (hors ligne, un téléphone) ---------- */
  const local = { salon: null, jeuId: 'quiz-foot-express' };
  const feuilleLocal = $('#feuille-local');
  feuilleLocal.insertAdjacentHTML('beforeend',
    '<div class="salon-local"><h3>🏠 Lobby local — hors ligne, ce téléphone</h3>' +
    '<p class="salon-note">Clairement local : aucun serveur, aucune connexion requise. Équipes, prêts et lancement ci-dessous.</p>' +
    '<label>Jeu<select id="l-jeu">' + optionsJeux(local.jeuId) + '</select></label>' +
    '<label>Équipes<select id="l-equipes"><option value="individuel">Individuel</option><option value="choix">Choix libre</option><option value="auto">Automatique</option><option value="duel-1v1">1 contre 1</option><option value="equilibrees">Équilibrées</option><option value="multi">Plusieurs équipes</option></select></label>' +
    '<label>Variante<select id="l-variante">' + optionsVariantes() + '</select></label>' +
    '<div id="l-lobby"></div>' +
    '<button class="btn btn-creer btn-pret-geant" id="l-lancer" type="button">▶ Lancer la partie locale</button></div>');
  function reconstruireLobbyLocal() {
    const jeu = QIDUEL_CATALOGUE.JEUX.find((j) => j.id === $('#l-jeu').value) || jeuxLancables()[0];
    local.jeuId = jeu.id;
    const mode = $('#l-equipes').value;
    local.salon = L.creerSalon({ jeuId: jeu.id, transport: 'local', visibilite: 'prive',
      joueursMin: jeu.joueursMin, joueursMax: mode === 'duel-1v1' ? 2 : jeu.joueursMax,
      modeEquipes: mode, variante: $('#l-variante').value, difficulte: jeu.difficulte });
    joueurs.slice(0, local.salon.parametres.joueursMax).forEach((nom) => {
      try { local.salon.rejoindre({ pseudo: nom }); } catch {}
    });
    if (mode !== 'individuel') local.salon.repartirEquipes();
    rendreLobbyLocal();
  }
  function rendreLobbyLocal() {
    const s = local.salon; if (!s) return;
    const snap = s.instantane();
    const ligneLocale = (j, dansEquipe) =>
      (window.EMOVIE_PHOTO ? EMOVIE_PHOTO.pastille(j, j.avatar || (j.pseudo || '?')[0]) : '<span class="pastille-joueur">' + esc(j.avatar || (j.pseudo || '?')[0]) + '</span>') +
      '<span class="pseudo-joueur">' + esc(j.pseudo) +
      (j.role === 'hote' ? ' 👑' : '') +
      (!dansEquipe && j.equipe ? ' · ' + esc(j.equipe) : '') + '</span>' +
      '<button class="btn-pret-geant" type="button" data-pret-local="' + esc(j.id) +
      '" aria-pressed="' + (j.pret ? 'true' : 'false') + '">' +
      (j.pret ? '✅ Prêt' : 'Prêt ?') + '</button>';
    $('#l-lobby').innerHTML =
      '<p class="code-salon-libelle">Code local (ce téléphone seulement)</p>' +
      '<p class="code-salon-geant">' + esc(snap.code) + '</p>' +
      '<p class="salon-note">' + snap.joueurs.length +
      ' joueur(s), minimum ' + snap.parametres.joueursMin + '</p>' +
      (equipesFaceHtml(snap.joueurs, ligneLocale) ||
        '<ul class="liste-joueurs">' + snap.joueurs.map((j) =>
          '<li>' + ligneLocale(j, false) + '</li>').join('') + '</ul>') +
      '<div class="chat-salon">' + snap.chat.slice(-6).map((m) => '<p><i>' + esc(m.texte) + '</i></p>').join('') + '</div>';
    $$('[data-pret-local]').forEach((b) => b.addEventListener('click', () => {
      const j = s.joueur(b.dataset.pretLocal); s.setPret(j.id, !j.pret); rendreLobbyLocal();
    }));
  }
  ['l-jeu', 'l-equipes', 'l-variante'].forEach((id) => $('#' + id).addEventListener('change', reconstruireLobbyLocal));
  $('#form-joueur').addEventListener('submit', () => setTimeout(reconstruireLobbyLocal, 0));
  $('#liste-joueurs').addEventListener('click', () => setTimeout(reconstruireLobbyLocal, 0));
  $('#l-lancer').addEventListener('click', () => {
    reconstruireLobbyLocal();
    const s = local.salon;
    s.presents().forEach((j) => s.setPret(j.id, true));
    try {
      const lancement = s.lancer(s.hote().id);
      window.QIDUEL_NOTIFS?.recevoir({type:'partie-commence',cle:'local-start|'+lancement.jeuId+'|'+Date.now(),titre:'La partie locale commence',jeuId:lancement.jeuId,action:{kind:'ouvrir-local'}});
      fermerFeuille();
      if (window.QIDUEL_LANCER) window.QIDUEL_LANCER(lancement.jeuId);
    } catch (err) { toast(err.message + ' Ajoute des joueurs ci-dessus.'); }
  });
  reconstruireLobbyLocal();

  /* Réglages : état du branchement, honnête. */
  const reglages = $('#feuille-reglages');
  reglages.insertAdjacentHTML('beforeend',
    '<p class="salon-note">🌐 Online : ' + (etat.branche ? 'branché à Supabase.' :
    'pas encore branché. Étape restante : créer le projet Supabase gratuit eMovie, appliquer le schéma, remplir config.js (URL + clé publishable).') +
    ' eMovie : The Game · salons & matchmaking, local réel.</p>');
})();
