'use strict';
/* eMovie — salons Cloudflare : pilote « Duel Éclair » (etapes 3-4),
   Imposteur Football + Bracket debat migres (etape 5).
   Le serveur valide actions, chrono et scores ; le client envoie des
   evenements numerotes (actionId unique par action, seq serveur) et
   ignore tout etat plus ancien que le dernier recu. L'ancien systeme
   Supabase reste en service pour les autres jeux. */
const EMOVIE_SALONS_CF = (() => {
  const base = () => String((typeof QIDUEL_ONLINE !== 'undefined' &&
    QIDUEL_ONLINE.cloudflareUrl) || '').replace(/\/$/, '');
  const disponible = () => /^https:\/\//.test(base());
  const esc = (s) => String(s ?? '').replace(/[&<>"]/g,
    (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const nouvelActionId = () => (typeof crypto !== 'undefined' && crypto.randomUUID)
    ? crypto.randomUUID()
    : 'a-' + Date.now().toString(36) + '-' + Math.random().toString(36).slice(2, 10);

  /* Étape 5b salon : code géant + partage + face-à-face, partagés
     pilote/cf5. Copie du code : délégation unique dans salons.js
     ([data-copier-code]). WhatsApp via helpers purs de lobbies.js. */
  const lienWA = (code, nomJeu, avecLienRejoindre) => {
    const L = typeof QIDUEL_LOBBIES !== 'undefined' ? QIDUEL_LOBBIES : null;
    const baseJeu = typeof location !== 'undefined' ? location.href : '';
    if (L && L.lienWhatsApp) return L.lienWhatsApp(baseJeu, code, nomJeu, avecLienRejoindre);
    return 'https://wa.me/?text=' + encodeURIComponent(
      'Rejoins mon salon ' + nomJeu + ' sur eMovie ! Code : ' + code);
  };
  const codeGeantHtml = (code) =>
    '<p class="code-salon-libelle">Partage le code</p>' +
    '<p class="code-salon-geant" aria-label="Code du salon ' + esc(code) + '">' +
    esc(code) + '</p>';
  const partageSalonHtml = (code, nomJeu) => {
    const L = typeof QIDUEL_LOBBIES !== 'undefined' ? QIDUEL_LOBBIES : null;
    if (L && L.boutonsInvitationHtml) return L.boutonsInvitationHtml(code, nomJeu);
    return '<div class="partage-salon">' +
      '<button class="btn-partage-wa" type="button" data-inviter-salon="' + esc(code) +
      '" data-inviter-jeu="' + esc(nomJeu || 'eMovie') + '">🔗 Inviter</button>' +
      '<button class="btn-copier-code" type="button" data-copier-lien="' + esc(code) +
      '">📋 Copier le lien</button></div>';
  };
  /* Joueurs du lobby : face-à-face seulement si format en équipes
     (1v1/2v2/4v4) ET au moins 2 équipes distinctes présentes ;
     sinon liste actuelle. Rien d'inventé pour libre/groupe12. */
  function joueursLobbyHtml(salon, monId, jeSuisHote) {
    const ligne = (j) =>
      '<span class="pseudo-joueur">' + (j.id === salon.hoteId ? '👑 ' : '') +
      '<b>' + esc(j.pseudo) + '</b>' + (j.id === monId ? ' (toi)' : '') +
      (j.pret || j.id === salon.hoteId ? ' ✓ prêt' : ' …') +
      (j.connecte ? '' : ' (déconnecté)') + '</span>' +
      (jeSuisHote && j.id !== monId
        ? '<button class="btn-retirer-joueur" type="button" data-expulser="' +
          esc(j.id) + '">Retirer</button>' : '');
    const L = typeof QIDUEL_LOBBIES !== 'undefined' ? QIDUEL_LOBBIES : null;
    const groupes = L && L.grouperEquipes &&
      ['1v1', '2v2', '4v4'].includes(salon.format)
      ? L.grouperEquipes(salon.joueurs,
          (j) => j.equipeNom || (Number.isInteger(j.equipe)
            ? 'Équipe ' + (j.equipe + 1) : ''))
      : null;
    if (!groupes)
      return '<div class="scores-partie">' + salon.joueurs.map((j) =>
        '<span>' + ligne(j) + '</span>').join('') + '</div>';
    return '<div class="equipes-face">' + groupes.map((g, i) =>
      (i ? '<span class="equipes-vs" aria-hidden="true">VS</span>' : '') +
      '<section class="equipe-col"><h3>' + esc(g.nom) + '</h3><ul>' +
      g.joueurs.map((j) => '<li>' + ligne(j) + '</li>').join('') +
      '</ul></section>').join('') + '</div>';
  }
  /* Retirer (hôte seulement) : message serveur existant 'expulser'. */
  function brancherRetirer(contenu, salon, envoyer) {
    contenu.querySelectorAll('[data-expulser]').forEach((b) => {
      b.addEventListener('click', () => {
        const cible = salon.joueurs.find((j) => j.id === b.dataset.expulser);
        if (!cible) return;
        if (typeof confirm === 'function' &&
            !confirm('Retirer ' + cible.pseudo + ' du salon ?')) return;
        b.disabled = true;
        envoyer({ type: 'expulser', cibleId: cible.id });
      });
    });
  }

  async function identite(pseudo) {
    const A = typeof window !== 'undefined' ? window.EMOVIE_AUTH : null;
    const session = A && A.sessionActuelle ? A.sessionActuelle() : null;
    if (session && session.access_token)
      return { jeton: session.access_token, id: (A.uidActuel && A.uidActuel()) || '' };
    const r = await fetch(base() + '/invite', {
      method: 'POST', headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ pseudo }),
    });
    if (!r.ok) throw new Error('invite_indisponible');
    const data = await r.json();
    return { jeton: data.jeton, id: data.id || '' };
  }

  async function creer({ format = '1v1', jeuId = '', pseudo, avatar = '', ...meta }) {
    if (!disponible()) throw new Error('salons_indisponibles');
    const { jeton: t, id } = await identite(pseudo);
    const r = await fetch(base() + '/salons', {
      method: 'POST',
      headers: { 'content-type': 'application/json', authorization: 'Bearer ' + t },
      body: JSON.stringify({ format, jeuId, pseudo, avatar, ...meta }),
    });
    if (!r.ok) throw new Error('creation_impossible');
    const data = await r.json();
    return { code: data.code, salon: data.salon, jeton: t, id };
  }

  const ERREURS_FATALES = ['salon_plein', 'partie_commencee', 'pseudo_pris',
    'salon_expire', 'identite_invalide'];

  // Ouvre le WebSocket du salon, avec robustesse (etape 4) :
  // - reconnexion automatique (backoff exponentiel + jitter, plafond
  //   15 s) avec la MEME identite : le serveur renvoie l'etat complet
  //   et le membre reprend sa place, meme en pleine partie ;
  // - actions non accusees conservees et renvoyees telles quelles
  //   (meme actionId) apres reconnexion : le serveur dedoublonne ;
  // - retour d'arriere-plan / retour du reseau : reconnexion
  //   immediate si coupee, sinon demande de resynchronisation ;
  // - heartbeat 'ping' toutes les 25 s (reponse auto cote Cloudflare,
  //   sans reveiller le salon) ;
  // - refus definitif (salon plein, expulse, expire) : pas de boucle.
  // onEtat(salon) seq strictement croissant, onErreur(code),
  // onAccuse(msg), onStatut('connecte'|'reconnexion'|'ferme', info).
  async function connecter(code, { pseudo, avatar = '', jeton: t0, id: id0,
      onEtat, onErreur, onAccuse, onStatut }) {
    if (!disponible()) throw new Error('salons_indisponibles');
    let t = t0, id = id0 || '';
    if (!t) { const ident = await identite(pseudo); t = ident.jeton; id = ident.id; }
    let ws = null, dernierSeq = -1, tentatives = 0;
    let volontaire = false, fatal = false, timer = null, pingInt = null;
    let sequenceOuverture = 0;
    let dernierRecu = 0, veille = null, ouvertureT = null;
    let precedentAudio = null;
    let premierReglement = null;
    const enAttente = new Map(); // actionId -> message non accuse
    const statut = (etat, info) => { if (onStatut) onStatut(etat, info); };

    const envoyerBrut = (msg) => {
      if (ws && ws.readyState === 1) { ws.send(JSON.stringify(msg)); return true; }
      return false;
    };
    const envoyer = (msg) => {
      const complet = { actionId: nouvelActionId(), ...msg };
      if (msg.type !== 'partir' && msg.type !== 'rejoindre') {
        enAttente.set(complet.actionId, complet);
        if (enAttente.size > 20)
          enAttente.delete(enAttente.keys().next().value);
      }
      if (envoyerBrut(complet)) surveiller(6000); // sinon renvoye a la reconnexion
      return complet.actionId;
    };

    function programmerReconnexion() {
      if (volontaire || fatal || timer) return;
      const delai = Math.min(15000, 500 * 2 ** tentatives) +
        Math.floor(Math.random() * 400);
      tentatives++;
      statut('reconnexion', { delai, tentatives });
      timer = setTimeout(() => { timer = null; ouvrir(); }, delai);
    }
    // Connexion « fantome » (changement Wi-Fi/4G, veille) : le socket
    // parait ouvert mais plus rien n'arrive. Sans reponse : on rouvre.
    function surveiller(delai) {
      if (veille) return;
      const depuis = Date.now();
      veille = setTimeout(() => {
        veille = null;
        if (volontaire || fatal || dernierRecu >= depuis) return;
        if (!ws || ws.readyState !== 1) return;
        const ancien = ws; ws = null;
        clearInterval(pingInt); pingInt = null;
        try { ancien.close(); } catch { /* deja mort */ }
        statut('reconnexion', { delai: 0, tentatives: 1 });
        ouvrir();
      }, delai);
    }
    function reconnecterMaintenant() {
      if (volontaire || fatal) return;
      if (ws && (ws.readyState === 0 || ws.readyState === 1)) {
        return; // deja ouvert : le serveur pousse l'etat tout seul
      }
      clearTimeout(timer); timer = null; ouvrir();
    }
    const surVisible = () => {
      if (typeof document === 'undefined' || !document.hidden)
        sonder();
    };
    function sonder() { // retour au premier plan / reseau : on verifie
      if (envoyerBrut({ type: 'sync' })) surveiller(4000);
      else reconnecterMaintenant();
    }
    const surReseau = () => sonder();
    if (typeof document !== 'undefined')
      document.addEventListener('visibilitychange', surVisible);
    if (typeof window !== 'undefined')
      window.addEventListener('online', surReseau);

    const audioTransition = (salon) => {
      try {
        const A = window.EMOVIE_AUDIO; if (!A) return;
        const prev = precedentAudio;
        const partie = salon.partie || salon.jeu || null;
        const phase = partie && partie.phase;
        const manche = partie && (partie.manche || partie.tour || 0);
        const joueurs = (salon.joueurs || []).map((j) => j.id);
        precedentAudio = { statut: salon.statut, phase, manche, joueurs };
        if (!prev) return; // premier état / reconnexion : aucun son rejoué
        const idBase = code + '-' + salon.seq;
        joueurs.filter((j) => !prev.joueurs.includes(j) && j !== id)
          .forEach((j) => A.evenement('rejoindre', { id: idBase + '-join-' + j }));
        prev.joueurs.filter((j) => !joueurs.includes(j) && j !== id)
          .forEach((j) => A.evenement('quitter', { id: idBase + '-leave-' + j }));
        if (prev.statut === 'lobby' && salon.statut === 'en_cours')
          A.evenement('debutManche', { id: idBase + '-start' });
        if (!phase || phase === prev.phase && manche === prev.manche) return;
        if (phase === 'revelation') {
          const mienne = (partie.reponses || []).find((r) => r.id === id);
          if (mienne) A.evenement(mienne.correct ? 'correct' : 'faux', { id: idBase + '-reponse' });
          else A.evenement('revelation', { id: idBase + '-revelation' });
        } else if (phase === 'fin' || phase === 'fini') {
          let type = 'finManche';
          if (Array.isArray(partie.gagnants) && partie.gagnants.length)
            type = partie.gagnants.includes(id) ? 'grandeVictoire' : 'grandeDefaite';
          else if (Array.isArray(partie.scores) && partie.scores.length && partie.scores[0].id) {
            const tri = [...partie.scores].sort((a,b)=>(b.points??b.score??0)-(a.points??a.score??0));
            const moi = tri.find((x)=>x.id===id);
            if (moi) type = (tri[1] && (tri[1].points??tri[1].score)===(tri[0].points??tri[0].score) && moi===tri[0]) ? 'egalite' : moi===tri[0] ? 'grandeVictoire' : 'grandeDefaite';
          } else if (Array.isArray(partie.classement) && partie.classement.length) {
            const moi = partie.classement.find((x)=>x.id===id || x.pseudo===pseudo);
            if (moi) type = moi.rang===1 ? 'grandeVictoire' : 'grandeDefaite';
          }
          A.evenement(type, { id: idBase + '-fin' });
        } else if (phase === 'elimination' || phase === 'derniere-chance') {
          A.evenement('alerte', { id: idBase + '-' + phase });
        } else if (['question','duel','jeu','indices','secret','vote','discussion','enchere','choix','reponse'].includes(phase)
            && (manche !== prev.manche || ['lobby','revelation','fin','fini',null,undefined].includes(prev.phase))) {
          A.evenement('debutManche', { id: idBase + '-' + phase + '-' + manche });
        }
      } catch (e) { /* audio jamais bloquant */ }
    };
    async function ouvrir() {
      const numero = ++sequenceOuverture;
      clearTimeout(ouvertureT);
      try {
        // Rafraîchir la session Supabase à chaque ouverture/reconnexion.
        // Les jetons d'invité eMovie (format HMAC, un seul point) ne sont
        // pas des JWT Supabase et restent validés par le Worker.
        if (t && t.split('.').length === 3 && typeof window !== 'undefined') {
          const A = window.EMOVIE_AUTH;
          if (A && typeof A.auth === 'function') {
            const session = await A.auth();
            if (session && session.access_token) t = session.access_token;
          }
        }
        const ticketRep = await fetch(base() + '/ws-ticket', {
          method: 'POST', headers: { authorization: 'Bearer ' + t }
        });
        if (!ticketRep.ok) {
          const erreur = new Error(ticketRep.status === 401 ? 'non_connecte' : 'ticket_indisponible');
          erreur.statut = ticketRep.status; throw erreur;
        }
        const donneesTicket = await ticketRep.json();
        if (!donneesTicket || !donneesTicket.ticket) throw new Error('ticket_indisponible');
        if (volontaire || fatal || numero !== sequenceOuverture) return;
        // Seul le ticket éphémère (90 s), jamais le jeton de session, passe
        // dans l'URL du handshake WebSocket.
        ws = new WebSocket(base().replace(/^http/, 'ws') +
          '/salons/' + encodeURIComponent(code) + '/ws?ticket=' +
          encodeURIComponent(donneesTicket.ticket));
      } catch (e) {
        if (numero !== sequenceOuverture || volontaire || fatal) return;
        if (e && (e.statut === 401 || e.statut === 403)) {
          fatal = true;
          if (premierReglement) { premierReglement.rej(e); premierReglement = null; }
          else { statut('ferme', { erreur: e.message }); if (onErreur) onErreur(e.message); }
        } else if (premierReglement) {
          premierReglement.rej(e); premierReglement = null;
        } else programmerReconnexion();
        return;
      }
      const s = ws;
      clearTimeout(ouvertureT);
      ouvertureT = setTimeout(() => {
        if (s === ws && s.readyState === 0) try { s.close(); } catch {}
      }, 10000);
      ws.addEventListener('open', () => {
        if (s !== ws) return;
        clearTimeout(ouvertureT);
        dernierRecu = Date.now();
        tentatives = 0;
        statut('connecte');
        envoyer({ type: 'rejoindre', pseudo, avatar });
        for (const msg of enAttente.values()) envoyerBrut(msg);
        clearInterval(pingInt);
        pingInt = setInterval(() => {
          if (ws && ws.readyState === 1 &&
              (typeof document === 'undefined' || !document.hidden))
            try { ws.send('ping'); surveiller(6000); } catch { /* coupure en cours */ }
        }, 8000);
        if (premierReglement) { premierReglement.res(); premierReglement = null; }
      });
      ws.addEventListener('message', (e) => {
        if (s !== ws) return;
        dernierRecu = Date.now();
        if (e.data === 'pong') return;
        let msg; try { msg = JSON.parse(e.data); } catch { return; }
        if (msg.type === 'etat' && msg.salon) {
          if (typeof msg.salon.seq === 'number') {
            if (msg.salon.seq < dernierSeq) return; // etat perime ignore
            dernierSeq = msg.salon.seq;
          }
          audioTransition(msg.salon);
          if (onEtat) onEtat(msg.salon);
        }
        if (msg.type === 'accuse') {
          if (msg.actionId) enAttente.delete(msg.actionId);
          if (onAccuse) onAccuse(msg);
        }
        if (msg.type === 'erreur' || msg.type === 'expulse') {
          if (msg.actionId) enAttente.delete(msg.actionId);
          if (msg.type === 'expulse' || ERREURS_FATALES.includes(msg.erreur))
            fatal = true;
          if (onErreur) onErreur(msg.erreur || 'expulse', msg);
        }
      });
      ws.addEventListener('close', (e) => {
        if (s !== ws) return;
        clearTimeout(ouvertureT);
        clearInterval(pingInt); pingInt = null;
        if (e.code === 4001 || e.code === 4002 || e.code === 4003)
          fatal = true; // expulse / expire / refuse : pas de boucle
        if (premierReglement) {
          premierReglement.rej(new Error('salon_introuvable'));
          premierReglement = null;
          return;
        }
        if (volontaire || fatal) { statut('ferme', { code: e.code }); return; }
        programmerReconnexion();
      });
      ws.addEventListener('error', () => { /* close suit toujours */ });
    }

    const pret = new Promise((res, rej) => {
      premierReglement = { res, rej };
    });
    ouvrir();
    await pret;
    return {
      id, jeton: t, envoyer, reconnecterMaintenant,
      fermer: () => {
        volontaire = true;
        sequenceOuverture++;
        clearTimeout(timer); clearInterval(pingInt);
        clearTimeout(veille); clearTimeout(ouvertureT);
        if (typeof document !== 'undefined')
          document.removeEventListener('visibilitychange', surVisible);
        if (typeof window !== 'undefined')
          window.removeEventListener('online', surReseau);
        try { if (ws) ws.close(); } catch { /* deja ferme */ }
      },
    };
  }

  /* ---------- Jeu pilote : Duel Éclair (quiz 5 questions) ---------- */
  const ERREURS = {
    salon_plein: 'Ce salon est complet.',
    pseudo_pris: 'Ce pseudo est déjà pris dans ce salon.',
    partie_commencee: 'La partie a déjà commencé.',
    salon_expire: 'Ce salon a expiré.',
    pas_tous_prets: 'Tout le monde doit être prêt.',
    pas_assez_de_joueurs: 'Il faut au moins 2 joueurs.',
    deja_repondu: 'Réponse déjà envoyée.',
    trop_tard: 'Trop tard, le chrono est fini.',
    hote_seul: "Seul l'hôte peut faire ça.",
    expulsion_en_partie: "Un joueur ne peut plus être expulsé une fois la partie commencée.",
  };

  function ouvrirPilote(codeInvitation) {
    if (typeof document === 'undefined') return;
    const ecran = document.getElementById('ecran-partie');
    const contenu = document.getElementById('partie-contenu');
    if (!ecran || !contenu) return;
    let connexion = null, code = '', monId = '', salon = null;
    let chronoInt = null, reponseEnvoyee = -1, dernierRendu = '';
    let statutReseau = '';
    // Reprise apres fermeture/rechargement : code + pseudo (+ jeton
    // invite temporaire, 2 h) en sessionStorage, jamais le compte.
    const CLE_SESSION = 'emovie-pilote-session';
    const lireSession = () => {
      try { return JSON.parse(sessionStorage.getItem(CLE_SESSION) || 'null'); }
      catch { return null; }
    };
    const sauverSession = (pseudo) => {
      try {
        sessionStorage.setItem(CLE_SESSION, JSON.stringify({
          code, pseudo,
          jeton: connexion && monId.startsWith('invite:')
            ? connexion.jeton : '',
          id: monId,
        }));
      } catch { /* stockage plein : reprise simplement absente */ }
    };
    const effacerSession = () => {
      try { sessionStorage.removeItem(CLE_SESSION); } catch { /* ignore */ }
    };

    const pseudoDefaut = () => {
      try {
        return (window.EMOVIE_ERREURS && window.EMOVIE_ERREURS.pseudoSalon()) || '';
      } catch { return ''; }
    };
    const montrer = (html) => {
      contenu.innerHTML = (statutReseau
        ? '<p class="partie-note" role="status">📡 ' + esc(statutReseau) + '</p>'
        : '') + html;
      ecran.classList.add('ouvert');
    };
    const arreterChrono = () => { clearInterval(chronoInt); chronoInt = null; };
    const quitter = () => {
      arreterChrono();
      effacerSession();
      document.removeEventListener('visibilitychange', surVisibilite);
      if (connexion) { connexion.envoyer({ type: 'partir' }); connexion.fermer(); }
      connexion = null; salon = null; statutReseau = '';
      ecran.classList.remove('ouvert');
    };
    // Arriere-plan : chrono d'affichage en pause (le serveur garde le
    // vrai chrono) ; retour : re-rendu + resync via la connexion.
    const surVisibilite = () => {
      if (document.hidden) { arreterChrono(); return; }
      dernierRendu = '';
      if (salon) rendre();
    };
    document.addEventListener('visibilitychange', surVisibilite);
    const scoresHtml = (partie) => '<div class="scores-partie">' +
      partie.scores.map((s) => '<span><b>' + esc(s.pseudo) + '</b> ' +
        s.points + ' pts</span>').join('') + '</div>';

    function ecranAccueil(message) {
      arreterChrono(); dernierRendu = 'accueil';
      montrer(
        '<p class="partie-etape">⚡ Duel Éclair · en ligne</p>' +
        '<h2>5 questions, 15 secondes chacune</h2>' +
        '<p class="partie-note">Bonne réponse : 100 points + bonus de vitesse. ' +
        'Crée un salon et partage le code, ou rejoins celui d’un ami.</p>' +
        (message ? '<p class="partie-note" role="alert">' + esc(message) + '</p>' : '') +
        '<label class="sr" for="pilote-pseudo">Ton pseudo</label>' +
        '<input id="pilote-pseudo" maxlength="20" autocomplete="off" placeholder="Ton pseudo" value="' +
          esc(pseudoDefaut()) + '">' +
        '<button class="btn-partie" type="button" id="pilote-creer">＋ Créer un salon</button>' +
        '<label class="sr" for="pilote-code">Code du salon</label>' +
        '<input id="pilote-code" maxlength="6" autocomplete="off" placeholder="CODE DU SALON" ' +
          'style="text-transform:uppercase">' +
        '<button class="btn-partie secondaire" type="button" id="pilote-rejoindre">→ Rejoindre</button>' +
        (lireSession() && lireSession().code
          ? '<button class="btn-partie" type="button" id="pilote-reprendre">' +
            '↩ Reprendre le salon ' + esc(lireSession().code) + '</button>'
          : '') +
        '<button class="btn-partie secondaire" type="button" id="pilote-fermer">Fermer</button>');
      const pseudo = () => document.getElementById('pilote-pseudo').value.trim().slice(0, 20);
      document.getElementById('pilote-fermer').addEventListener('click', quitter);
      const bReprendre = document.getElementById('pilote-reprendre');
      if (bReprendre) bReprendre.addEventListener('click', async () => {
        const sess = lireSession();
        if (!sess) return;
        bReprendre.disabled = true;
        code = sess.code; monId = sess.id || '';
        try { await brancher(sess.pseudo || pseudo(), sess.jeton || undefined, sess.id); }
        catch { effacerSession(); ecranAccueil('Ce salon n’existe plus.'); }
      });
      document.getElementById('pilote-creer').addEventListener('click', async (e) => {
        if (!pseudo()) { ecranAccueil('Choisis un pseudo pour jouer.'); return; }
        e.currentTarget.disabled = true;
        try {
          const cree = await creer({ format: 'libre', jeuId: 'pilote-quiz', pseudo: pseudo() });
          code = cree.code; monId = cree.id;
          await brancher(pseudo(), cree.jeton, cree.id);
        } catch { ecranAccueil('Impossible de créer le salon. Vérifie ta connexion, puis réessaie.'); }
      });
      document.getElementById('pilote-rejoindre').addEventListener('click', async (e) => {
        const c = document.getElementById('pilote-code').value.trim().toUpperCase();
        if (!pseudo()) { ecranAccueil('Choisis un pseudo pour jouer.'); return; }
        if (!/^[A-Z0-9]{6}$/.test(c)) { ecranAccueil('Le code fait 6 caractères.'); return; }
        e.currentTarget.disabled = true;
        code = c;
        try { await brancher(pseudo()); }
        catch { ecranAccueil('Salon introuvable. Vérifie le code, puis réessaie.'); }
      });
    }

    async function brancher(pseudo, jeton, id) {
      connexion = await connecter(code, {
        pseudo, jeton, id,
        onEtat: (s) => {
          salon = s;
          if (!monId && connexion) monId = connexion.id;
          // Pas encore membre (salon plein/partie commencee en cours
          // de refus) : ne pas afficher un lobby qui n'est pas le sien.
          if (monId && !s.joueurs.some((j) => j.id === monId)) return;
          rendre();
        },
        onStatut: (etat) => {
          statutReseau = etat === 'reconnexion'
            ? 'Connexion perdue… reconnexion automatique, ta place est gardée.'
            : '';
          dernierRendu = '';
          if (salon) rendre();
        },
        onErreur: (err) => {
          if (err === 'expulse') {
            effacerSession();
            if (connexion) connexion.fermer();
            connexion = null; salon = null; statutReseau = '';
            ecranAccueil('Tu as été retiré de ce salon.');
            return;
          }
          if (ERREURS_FATALES.includes(err)) {
            effacerSession();
            if (connexion) connexion.fermer();
            connexion = null; salon = null; statutReseau = '';
            ecranAccueil(ERREURS[err] || 'Impossible de rejoindre ce salon.');
            return;
          }
          const el = document.getElementById('pilote-message');
          if (el) el.textContent = ERREURS[err] || 'Action refusée, réessaie.';
        },
      });
      if (connexion.id) monId = connexion.id;
      sauverSession(pseudo);
    }

    function demarrerAffichageChrono(partie) {
      arreterChrono();
      if (!partie.finA) return;
      const decalage = (partie.serveurA || Date.now()) - Date.now();
      const maj = () => {
        const el = document.getElementById('pilote-chrono');
        if (!el) { arreterChrono(); return; }
        const restant = Math.max(0, partie.finA - (Date.now() + decalage));
        el.textContent = '⏱ ' + Math.ceil(restant / 1000) + ' s';
        el.classList.toggle('urgent', restant <= 5000);
        try { window.EMOVIE_AUDIO?.chronoSecondes(restant / 1000, 'pilote-' + partie.finA); } catch (e) {}
      };
      maj();
      chronoInt = setInterval(maj, 250);
    }

    function rendre() {
      if (!salon) return;
      const partie = salon.partie;
      const cle = salon.seq + '|' + (partie ? partie.phase + partie.manche : 'lobby');
      if (cle === dernierRendu) return;
      dernierRendu = cle;
      const jeSuisHote = salon.hoteId === monId;
      const moi = salon.joueurs.find((j) => j.id === monId);

      if (!partie || salon.statut === 'lobby') {
        arreterChrono();
        montrer(
          '<p class="partie-etape">⚡ Duel Éclair · salon ' + esc(salon.code) + '</p>' +
          codeGeantHtml(salon.code) +
          /* Duel Éclair direct : #rejoindre ne route pas ici, donc
             WhatsApp = code + chemin Plus > Duel Éclair + base. */
          partageSalonHtml(salon.code, 'Duel Éclair') +
          joueursLobbyHtml(salon, monId, jeSuisHote) +
          '<p class="partie-note" id="pilote-message" role="alert"></p>' +
          (!jeSuisHote
            ? '<button class="btn-partie btn-pret-geant" type="button" id="pilote-pret" aria-pressed="' +
              (moi && moi.pret ? 'true' : 'false') + '">' +
              (moi && moi.pret ? 'Je ne suis plus prêt' : '✓ Je suis prêt') + '</button>'
            : '<button class="btn-partie btn-pret-geant" type="button" id="pilote-lancer">▶ Lancer la partie</button>') +
          '<button class="btn-partie secondaire" type="button" id="pilote-quitter">Quitter</button>');
        brancherRetirer(contenu, salon, (m) => connexion.envoyer(m));
        document.getElementById('pilote-quitter').addEventListener('click', quitter);
        const bPret = document.getElementById('pilote-pret');
        if (bPret) bPret.addEventListener('click', () => {
          bPret.disabled = true;
          connexion.envoyer({ type: 'pret', pret: !(moi && moi.pret) });
        });
        const bLancer = document.getElementById('pilote-lancer');
        if (bLancer) bLancer.addEventListener('click', () => {
          bLancer.disabled = true;
          connexion.envoyer({ type: 'lancer' });
        });
        return;
      }

      if (partie.phase === 'question') {
        reponseEnvoyee = partie.aRepondu.includes(monId) ? reponseEnvoyee : -1;
        const deja = partie.aRepondu.includes(monId);
        montrer(
          '<p class="partie-etape">Question ' + partie.manche + ' / ' +
            partie.totalManches + ' · <span id="pilote-chrono"></span></p>' +
          '<h2>' + esc(partie.question.texte) + '</h2>' +
          '<div class="choix-partie">' + partie.question.choix.map((c, i) =>
            '<button type="button" data-choix="' + i + '"' +
            (deja ? ' disabled' : '') +
            (deja && reponseEnvoyee === i ? ' class="choisi" aria-pressed="true"' : ' aria-pressed="false"') + '>' +
            esc(c) + '</button>').join('') + '</div>' +
          '<p class="partie-note">' + (deja
            ? 'Réponse envoyée ✓ — en attente des autres…'
            : partie.aRepondu.length + ' / ' + salon.joueurs.length + ' ont répondu') +
          '</p><p class="partie-note" id="pilote-message" role="alert"></p>' +
          scoresHtml(partie) +
          '<button class="btn-partie secondaire" type="button" id="pilote-quitter">Quitter</button>');
        document.getElementById('pilote-quitter').addEventListener('click', quitter);
        demarrerAffichageChrono(partie);
        contenu.querySelectorAll('[data-choix]').forEach((b) => {
          b.addEventListener('click', () => {
            // Anti double-clic : verrou local immediat, le serveur
            // refuse de toute facon une 2e reponse ou un doublon.
            contenu.querySelectorAll('[data-choix]').forEach((x) => { x.disabled = true; });
            b.classList.add('choisi'); b.setAttribute('aria-pressed', 'true');
            reponseEnvoyee = Number(b.dataset.choix);
            connexion.envoyer({ type: 'repondre', choix: reponseEnvoyee });
          });
        });
        return;
      }

      if (partie.phase === 'revelation') {
        const mienne = (partie.reponses || []).find((r) => r.id === monId);
        montrer(
          '<p class="partie-etape">Question ' + partie.manche + ' / ' +
            partie.totalManches + ' · réponse</p>' +
          '<h2 role="status">' + (mienne
            ? (mienne.correct ? '✓ Correct ! +' + mienne.gain + ' pts'
                               : '✕ Faux')
            : '⏱ Pas de réponse') + '</h2>' +
          '<div class="choix-partie">' + partie.question.choix.map((c, i) =>
            '<button type="button" disabled' +
            (i === partie.bonneReponse ? ' class="est-correct"'
              : (mienne && mienne.choix === i ? ' class="est-faux"' : '')) + '>' +
            (i === partie.bonneReponse ? '✓ '
              : (mienne && mienne.choix === i ? '✕ ' : '')) + esc(c) +
            (mienne && mienne.choix === i ? ' <small>(ta réponse)</small>' : '') +
            '</button>').join('') +
          '</div>' + scoresHtml(partie) +
          '<button class="btn-partie secondaire" type="button" id="pilote-quitter">Quitter</button>');
        document.getElementById('pilote-quitter').addEventListener('click', quitter);
        arreterChrono();
        return;
      }

      // Fin de partie : événement progression unique (id stable par
      // seq serveur : re-rendu/reconnexion ne comptent pas double).
      // Crédit seulement si le pseudo joué est celui du profil.
      arreterChrono();
      try {
        const S = window.QIDUEL_SOCIAL;
        if (S && S.enregistrerResultatLocal) {
          const classement = partie.scores.map((sc) => ({
            pseudo: sc.pseudo, score: sc.points,
            rang: 1 + partie.scores.filter((x) => x.points > sc.points).length }));
          const moiScore = partie.scores.find((sc) => sc.id === monId);
          S.enregistrerResultatLocal({
            id: 'duel-eclair-' + salon.code + '-' + salon.seq,
            jeuId: 'duel-eclair', jeuNom: 'Duel Éclair',
            univers: 'connaissance', mode: 'en-ligne', source: 'cloudflare',
            egalite: partie.scores.length > 1 &&
              partie.scores[1].points === partie.scores[0].points,
            classement,
            details: { sansFaute: !!(moiScore &&
              moiScore.bonnes >= partie.totalManches) } });
        }
      } catch (e) { /* progression en échec : la partie continue */ }
      const gagnant = partie.scores[0];
      const egalite = partie.scores.length > 1 &&
        partie.scores[1].points === gagnant.points;
      montrer(
        '<p class="partie-etape">⚡ Duel Éclair · résultats</p>' +
        '<h2>' + (egalite ? 'Égalité parfaite !'
          : '🏆 ' + esc(gagnant.pseudo) + ' gagne !') + '</h2>' +
        '<ol class="classement-partie">' + partie.scores.map((s, i) =>
          '<li><span>' + (i + 1) + '. ' + esc(s.pseudo) + '</span><b>' +
          s.points + ' pts</b><small>' + s.bonnes + ' ✓</small></li>').join('') +
        '</ol>' +
        '<p class="partie-note" id="pilote-message" role="alert"></p>' +
        (jeSuisHote
          ? '<button class="btn-partie" type="button" id="pilote-rejouer">↻ Revanche</button>'
          : '<p class="partie-note">En attente d’une revanche de l’hôte…</p>') +
        '<button class="btn-partie secondaire" type="button" id="pilote-quitter">Quitter</button>');
      document.getElementById('pilote-quitter').addEventListener('click', quitter);
      const bRejouer = document.getElementById('pilote-rejouer');
      if (bRejouer) bRejouer.addEventListener('click', () => {
        bRejouer.disabled = true;
        connexion.envoyer({ type: 'rejouer' });
      });
    }

    if (codeInvitation && /^[A-Z0-9]{6}$/.test(String(codeInvitation).toUpperCase())) {
      code = String(codeInvitation).toUpperCase();
      montrer('<p class="partie-etape">⚡ Duel Éclair · salon ' + esc(code) + '</p>' +
        '<p class="partie-note" role="status">Connexion… on te fait entrer dans le salon.</p>');
      brancher(pseudoDefaut() || 'Joueur').catch(() =>
        ecranAccueil('Connexion impossible. Vérifie ton réseau, puis réessaie.'));
    } else ecranAccueil('');
  }


  /* ---------- Jeux migres etape 5 : Imposteur + Bracket ----------
     Meme protocole que le pilote (seq, actionId, reconnexion),
     ancien salon Supabase conserve en parallele pour ces jeux. */
  const ERREURS5 = {
    ...ERREURS,
    phase_incorrecte: 'Ce n’est pas le moment pour cette action.',
    indice_vide: 'Écris un indice d’abord.',
    indice_nom_interdit: 'Indice refusé : il contient le nom du joueur secret.',
    vote_soi_meme: 'Tu ne peux pas voter contre toi-même.',
    deja_vote: 'Vote déjà envoyé.',
    aucun_vote: 'Personne n’a encore voté.',
    deja_revele: 'Manche déjà révélée.',
    config_invalide: 'Réglages refusés, vérifie la configuration.',
    mode_invalide: 'Mode de jeu inconnu.',
    categorie_invalide: 'Catégorie inconnue.',
    trop_imposteurs: 'Trop d’imposteurs pour le nombre de joueurs.',
    cible_invalide: 'Ce joueur ne peut pas être visé maintenant.',
    joueur_elimine: 'Tu es éliminé pour cette manche.',
    devinette_vide: 'Écris ta devinette d’abord.',
    deja_devine: 'Dernière chance déjà utilisée.',
    mauvaise_devinette: '✕ Mauvaise devinette.',
  };

  // Ecran generique de salon Cloudflare pour un jeu migre :
  // accueil (creer/rejoindre/reprendre), lobby (pret/lancer),
  // puis rendrePartie(ctx) dessine la partie selon l'etat serveur.
  function ouvrirJeuCF(cfg) {
    if (typeof document === 'undefined') return;
    const ecran = document.getElementById('ecran-partie');
    const contenu = document.getElementById('partie-contenu');
    if (!ecran || !contenu) return;
    let connexion = null, code = '', monId = '', salon = null;
    let statutReseau = '', dernierRendu = '', brouillon = '';
    const CLE = 'emovie-' + cfg.jeuId + '-session';
    const lireSession = () => {
      try { return JSON.parse(sessionStorage.getItem(CLE) || 'null'); }
      catch { return null; }
    };
    const sauverSession = (pseudo) => {
      try {
        sessionStorage.setItem(CLE, JSON.stringify({ code, pseudo,
          jeton: connexion && monId.startsWith('invite:') ? connexion.jeton : '',
          id: monId }));
      } catch { /* reprise simplement absente */ }
    };
    const effacerSession = () => {
      try { sessionStorage.removeItem(CLE); } catch { /* ignore */ }
    };
    const pseudoDefaut = () => {
      try { return (window.EMOVIE_ERREURS && window.EMOVIE_ERREURS.pseudoSalon()) || ''; }
      catch { return ''; }
    };
    const montrer = (html) => {
      contenu.innerHTML = (statutReseau
        ? '<p class="partie-note" role="status">📡 ' + esc(statutReseau) + '</p>' : '') + html;
      ecran.classList.add('ouvert');
    };
    const quitter = () => {
      effacerSession();
      if (connexion) { connexion.envoyer({ type: 'partir' }); connexion.fermer(); }
      connexion = null; salon = null; statutReseau = ''; brouillon = '';
      ecran.classList.remove('ouvert');
    };
    const ctx = {
      get salon() { return salon; }, get monId() { return monId; },
      get code() { return code; }, esc, montrer, quitter,
      envoyer: (m) => connexion && connexion.envoyer(m),
      message: (t) => { const el = document.getElementById('cf5-message');
        if (el) el.textContent = t; },
      get brouillon() { return brouillon; },
      set brouillon(v) { brouillon = v; },
    };

    function ecranAccueil(message, configPrecedente) {
      dernierRendu = 'accueil';
      const sess = lireSession();
      montrer(
        '<p class="partie-etape">' + cfg.icone + ' ' + esc(cfg.nom) + ' · en ligne</p>' +
        '<h2>' + esc(cfg.accroche) + '</h2>' +
        '<p class="partie-note">' + esc(cfg.regle) + '</p>' +
        (message ? '<p class="partie-note" role="alert">' + esc(message) + '</p>' : '') +
        '<label class="sr" for="cf5-pseudo">Ton pseudo</label>' +
        '<input id="cf5-pseudo" maxlength="20" autocomplete="off" placeholder="Ton pseudo" value="' +
          esc(pseudoDefaut()) + '">' +
        /* Hook optionnel (Imposteur) : réglages de création, lus par
           cfg.lireConfig() et transmis en cfg.config à creer(). */
        (cfg.configAccueilHtml ? cfg.configAccueilHtml(configPrecedente) : '') +
        '<button class="btn-partie" type="button" id="cf5-creer">＋ Créer un salon</button>' +
        '<label class="sr" for="cf5-code">Code du salon</label>' +
        '<input id="cf5-code" maxlength="6" autocomplete="off" placeholder="CODE DU SALON" ' +
          'style="text-transform:uppercase" value="' +
          esc(String(cfg.codeInvitation || '').toUpperCase()) + '">' +
        '<button class="btn-partie secondaire" type="button" id="cf5-rejoindre">→ Rejoindre</button>' +
        (sess && sess.code
          ? '<button class="btn-partie" type="button" id="cf5-reprendre">' +
            '↩ Reprendre le salon ' + esc(sess.code) + '</button>' : '') +
        '<button class="btn-partie secondaire" type="button" id="cf5-fermer">Fermer</button>');
      const pseudo = () => document.getElementById('cf5-pseudo').value.trim().slice(0, 20);
      document.getElementById('cf5-fermer').addEventListener('click', quitter);
      const bRep = document.getElementById('cf5-reprendre');
      if (bRep) bRep.addEventListener('click', async () => {
        bRep.disabled = true; code = sess.code; monId = sess.id || '';
        try { await brancher(sess.pseudo || pseudo(), sess.jeton || undefined, sess.id); }
        catch { effacerSession(); ecranAccueil('Ce salon n’existe plus.'); }
      });
      document.getElementById('cf5-creer').addEventListener('click', async (e) => {
        const config = cfg.lireConfig ? cfg.lireConfig() : (cfg.config || null);
        if (!pseudo()) { ecranAccueil('Choisis un pseudo pour jouer.', config); return; }
        e.currentTarget.disabled = true;
        try {
          const cree = await creer({ format: cfg.format || 'groupe12', jeuId: cfg.jeuId, pseudo: pseudo(),
            config, joueursMin: cfg.minJoueurs,
            joueursMax: cfg.joueursMax || undefined });
          code = cree.code; monId = cree.id;
          await brancher(pseudo(), cree.jeton, cree.id);
        } catch { ecranAccueil('Impossible de créer le salon. Vérifie ta connexion, puis réessaie.', config); }
      });
      document.getElementById('cf5-rejoindre').addEventListener('click', async (e) => {
        const c = document.getElementById('cf5-code').value.trim().toUpperCase();
        if (!pseudo()) { ecranAccueil('Choisis un pseudo pour jouer.'); return; }
        if (!/^[A-Z0-9]{6}$/.test(c)) { ecranAccueil('Le code fait 6 caractères.'); return; }
        e.currentTarget.disabled = true; code = c;
        try { await brancher(pseudo()); }
        catch { ecranAccueil('Salon introuvable. Vérifie le code, puis réessaie.'); }
      });
    }

    async function brancher(pseudo, jeton, id) {
      connexion = await connecter(code, {
        pseudo, jeton, id,
        onEtat: (s) => {
          salon = s;
          if (!monId && connexion) monId = connexion.id;
          if (monId && !s.joueurs.some((j) => j.id === monId)) return;
          rendre();
        },
        onStatut: (etat) => {
          statutReseau = etat === 'reconnexion'
            ? 'Connexion perdue… reconnexion automatique, ta place est gardée.' : '';
          dernierRendu = '';
          if (salon) rendre();
        },
        onErreur: (err) => {
          if (err === 'expulse' || ERREURS_FATALES.includes(err)) {
            effacerSession();
            if (connexion) connexion.fermer();
            connexion = null; salon = null; statutReseau = '';
            ecranAccueil(err === 'expulse' ? 'Tu as été retiré de ce salon.'
              : (ERREURS5[err] || 'Impossible de rejoindre ce salon.'));
            return;
          }
          ctx.message(ERREURS5[err] || 'Action refusée, réessaie.');
        },
      });
      if (connexion.id) monId = connexion.id;
      sauverSession(pseudo);
    }

    function rendre() {
      if (!salon) return;
      const partie = salon.partie;
      // Cle de rendu : ne pas ecraser une saisie en cours quand un
      // autre joueur agit (indice Imposteur, vote Bracket).
      const cle = cfg.cleRendu ? cfg.cleRendu(salon, monId)
        : salon.seq + '|' + (partie ? partie.phase : 'lobby');
      if (cle === dernierRendu) return;
      dernierRendu = cle;
      const jeSuisHote = salon.hoteId === monId;
      const moi = salon.joueurs.find((j) => j.id === monId);
      if (!partie || salon.statut === 'lobby') {
        montrer(
          '<p class="partie-etape">' + cfg.icone + ' ' + esc(cfg.nom) +
            ' · salon ' + esc(salon.code) + '</p>' +
          codeGeantHtml(salon.code) +
          /* Imposteur : #rejoindre aboutit (routerSalon) ; Bracket
             direct : code + chemin Plus > Bracket débat, sans lien
             trompeur. cfg.lienRejoindre tranche par jeu. */
          partageSalonHtml(salon.code, cfg.nom) +
          '<p class="partie-note">' + esc(cfg.regle) + '</p>' +
          /* Hook optionnel (Imposteur) : config du salon dans le lobby. */
          (cfg.configLobbyHtml ? cfg.configLobbyHtml(salon, jeSuisHote) : '') +
          joueursLobbyHtml(salon, monId, jeSuisHote) +
          '<p class="partie-note" id="cf5-message" role="alert"></p>' +
          (!jeSuisHote
            ? '<button class="btn-partie btn-pret-geant" type="button" id="cf5-pret" aria-pressed="' +
              (moi && moi.pret ? 'true' : 'false') + '">' +
              (moi && moi.pret ? 'Je ne suis plus prêt' : '✓ Je suis prêt') + '</button>'
            : '<button class="btn-partie btn-pret-geant" type="button" id="cf5-lancer">▶ Lancer la partie (' +
              cfg.minJoueurs + ' joueurs minimum)</button>') +
          '<button class="btn-partie secondaire" type="button" id="cf5-quitter">Quitter</button>');
        brancherRetirer(contenu, salon, (m) => connexion.envoyer(m));
        if (cfg.brancherLobby) cfg.brancherLobby(ctx, salon, jeSuisHote);
        document.getElementById('cf5-quitter').addEventListener('click', quitter);
        const bPret = document.getElementById('cf5-pret');
        if (bPret) bPret.addEventListener('click', () => {
          bPret.disabled = true;
          connexion.envoyer({ type: 'pret', pret: !(moi && moi.pret) });
        });
        const bLancer = document.getElementById('cf5-lancer');
        if (bLancer) bLancer.addEventListener('click', () => {
          const presents = salon.joueurs.filter((j) => j.connecte).length;
          if (presents < cfg.minJoueurs) {
            ctx.message('Il faut au moins ' + cfg.minJoueurs + ' joueurs présents.');
            return;
          }
          bLancer.disabled = true;
          connexion.envoyer({ type: 'lancer' });
        });
        return;
      }
      cfg.rendrePartie(ctx, partie, jeSuisHote);
    }

    if (cfg.rejoindreAuto && cfg.codeInvitation &&
        /^[A-Z0-9]{6}$/.test(String(cfg.codeInvitation).toUpperCase())) {
      code = String(cfg.codeInvitation).toUpperCase();
      montrer('<p class="partie-etape">' + cfg.icone + ' ' + esc(cfg.nom) +
        ' · salon ' + esc(code) + '</p>' +
        '<p class="partie-note" role="status">Connexion… on te fait entrer dans le salon.</p>');
      brancher(pseudoDefaut() || 'Joueur').catch(() =>
        ecranAccueil('Connexion impossible. Vérifie ton réseau, puis réessaie.'));
    } else ecranAccueil('');
  }

  const boutonForcer = (ctx, jeSuisHote) => jeSuisHote
    ? '<button class="btn-partie secondaire" type="button" id="cf5-forcer">' +
      'Un téléphone a disparu : avancer</button>' : '';
  const brancherForcer = (ctx) => {
    const b = document.getElementById('cf5-forcer');
    if (b) b.addEventListener('click', () => { b.disabled = true; ctx.envoyer({ type: 'forcer' }); });
  };
  const brancherQuitterRevanche = (ctx, jeSuisHote) => {
    const q = document.getElementById('cf5-quitter');
    if (q) q.addEventListener('click', ctx.quitter);
    const r = document.getElementById('cf5-rejouer');
    if (r) r.addEventListener('click', () => { r.disabled = true; ctx.envoyer({ type: 'rejouer' }); });
  };

  /* Imposteur amélioré : config complète à la création (transmise en
     config à creer(), modifiable par l'hôte dans le lobby via
     'config-imposteur'), manches/tours, éliminations, égalité,
     dernière chance, scores cumulés. Le serveur arbitre tout ; aucun
     rôle d'autrui n'est affiché avant la révélation. */
  const IMP_MODES = [
    ['classique', '🎭 Classique'],
    ['double-agent', '👥 Double agent (2 imposteurs complices)'],
    ['aveugle', '🙈 Imposteur aveugle (aucun indice)'],
    ['indice-secret', '🤫 Indice secret (catégorie vague)'],
    ['rapide', '⚡ Rapide (1 tour, vote immédiat)'],
    ['survie', '💀 Survie (votes successifs)'],
    ['chaos', '🌀 Chaos (règle surprise par manche)'],
  ];
  const IMP_CATEGORIES = [
    ['football', '⚽ Football'],
    ['films', '🎬 Films & séries'],
    ['anime', '🍥 Animés'],
    ['musique', '🎵 Musique'],
    ['animaux', '🐾 Animaux'],
    ['nourriture', '🍽️ Nourriture'],
    ['lieux', '📍 Lieux'],
    ['objets', '🧰 Objets'],
    ['melange', '🎲 Mélange'],
  ];
  const IMP_DIFFICULTES = [
    ['facile', 'Facile'], ['normal', 'Normal'], ['difficile', 'Difficile'],
  ];
  const IMP_DEFAUT = { mode: 'classique', categorie: 'football',
    nbImposteurs: 1, manches: 3, tours: 3, tempsDiscussion: 60,
    difficulte: 'normal', secondeChance: true, eliminesParlent: false };
  const libelleImp = (liste, valeur) => {
    const t = liste.find((x) => x[0] === valeur);
    return t ? t[1] : String(valeur ?? '');
  };

  function ouvrirImposteurCF() {
    let chronoInt = null, brouillonIndice = '', brouillonDevinette = '';
    const arreterChrono = () => { clearInterval(chronoInt); chronoInt = null; };

    const champSelect = (id, libelle, options, valeur) =>
      '<label style="display:block;margin:10px 0;font-weight:800">' + libelle +
      '<select id="' + id + '" style="display:block;width:100%;min-height:52px;' +
      'margin-top:6px;font-size:16px;border-radius:14px;padding:10px">' +
      options.map(([v, l]) => '<option value="' + esc(v) + '"' +
        (String(v) === String(valeur) ? ' selected' : '') + '>' + esc(l) +
        '</option>').join('') + '</select></label>';
    const champOuiNon = (id, libelle, valeur) =>
      champSelect(id, libelle, [['oui', 'Oui'], ['non', 'Non']],
        valeur ? 'oui' : 'non');
    const nombres = (min, max, suffixe) => {
      const out = [];
      for (let i = min; i <= max; i++) out.push([i, i + (suffixe || '')]);
      return out;
    };
    /* Formulaire de config (accueil + lobby hôte), préfixe d'ids unique. */
    const configFormHtml = (prefixe, c0) => {
      const c = { ...IMP_DEFAUT, ...(c0 || {}) };
      return '<div aria-label="Réglages de la partie">' +
        '<h3>⚙️ Réglages</h3>' +
        champSelect(prefixe + 'mode', 'Mode', IMP_MODES, c.mode) +
        champSelect(prefixe + 'categorie', 'Catégorie', IMP_CATEGORIES, c.categorie) +
        champSelect(prefixe + 'nbImposteurs', 'Imposteurs', nombres(1, 3), c.nbImposteurs) +
        champSelect(prefixe + 'manches', 'Manches', nombres(1, 10), c.manches) +
        champSelect(prefixe + 'tours', 'Tours par manche', nombres(1, 5), c.tours) +
        champSelect(prefixe + 'tempsDiscussion', 'Discussion',
          [[0, 'Sans limite'], [30, '30 s'], [60, '60 s'], [90, '90 s'],
           [120, '2 min']], c.tempsDiscussion) +
        champSelect(prefixe + 'difficulte', 'Difficulté', IMP_DIFFICULTES, c.difficulte) +
        champOuiNon(prefixe + 'secondeChance', 'Dernière chance de l’imposteur', c.secondeChance) +
        champOuiNon(prefixe + 'eliminesParlent', 'Les éliminés peuvent parler', c.eliminesParlent) +
        '</div>';
    };
    const lireConfigForm = (prefixe) => {
      const val = (nom) => {
        const el = document.getElementById(prefixe + nom);
        return el ? el.value : undefined;
      };
      const nb = (nom, defaut) => {
        const n = Number(val(nom));
        return Number.isFinite(n) ? n : defaut;
      };
      return {
        mode: val('mode') || IMP_DEFAUT.mode,
        categorie: val('categorie') || IMP_DEFAUT.categorie,
        nbImposteurs: Math.min(3, Math.max(1, nb('nbImposteurs', 1))),
        manches: Math.min(10, Math.max(1, nb('manches', 3))),
        tours: Math.min(5, Math.max(1, nb('tours', 3))),
        tempsDiscussion: Math.max(0, nb('tempsDiscussion', 60)),
        difficulte: val('difficulte') || IMP_DEFAUT.difficulte,
        secondeChance: val('secondeChance') !== 'non',
        eliminesParlent: val('eliminesParlent') === 'oui',
      };
    };
    const configResumeHtml = (c0) => {
      const c = { ...IMP_DEFAUT, ...(c0 || {}) };
      const ligne = (l, v) => '<span>' + l + ' <b>' + esc(v) + '</b></span>';
      return '<div class="scores-partie" aria-label="Configuration">' +
        ligne('Mode', libelleImp(IMP_MODES, c.mode)) +
        ligne('Catégorie', libelleImp(IMP_CATEGORIES, c.categorie)) +
        ligne('Imposteurs', c.nbImposteurs) +
        ligne('Manches', c.manches) +
        ligne('Tours', c.tours) +
        ligne('Discussion', c.tempsDiscussion ? c.tempsDiscussion + ' s' : 'libre') +
        ligne('Difficulté', libelleImp(IMP_DIFFICULTES, c.difficulte)) +
        ligne('Dernière chance', c.secondeChance ? 'oui' : 'non') +
        ligne('Éliminés parlent', c.eliminesParlent ? 'oui' : 'non') +
        '</div>';
    };
    const configSalon = (salon) =>
      (salon.partie && salon.partie.config) || salon.config || null;

    ouvrirJeuCF({
      jeuId: 'foot-imposteur', nom: 'Imposteur', icone: '🕵️', lienRejoindre: true,
      accroche: '3 à 12 joueurs, des imposteurs parmi vous',
      regle: 'Tous voient le même secret, sauf les imposteurs. Indices, ' +
        'discussion, vote, éliminations. Civils : +3 si l’imposteur est ' +
        'découvert, +1 si ton vote vise juste. Imposteur : +4 s’il survit, ' +
        '+3 s’il devine le secret, +1 s’il trompe la majorité.',
      minJoueurs: 3,
      configAccueilHtml: (c) => configFormHtml('imp-', c),
      lireConfig: () => lireConfigForm('imp-'),
      configLobbyHtml: (salon, jeSuisHote) =>
        configResumeHtml(configSalon(salon)) +
        (jeSuisHote
          ? '<details><summary style="min-height:48px;font-weight:900">' +
            '⚙️ Modifier les réglages</summary>' +
            configFormHtml('imp-lobby-', configSalon(salon)) +
            '<button class="btn-partie" type="button" id="imp-appliquer-config">' +
            '✓ Appliquer les réglages</button></details>'
          : ''),
      brancherLobby: (ctx) => {
        const b = document.getElementById('imp-appliquer-config');
        if (b) b.addEventListener('click', () => {
          b.disabled = true;
          ctx.envoyer({ type: 'config-imposteur',
            config: lireConfigForm('imp-lobby-') });
        });
      },
      cleRendu: (salon, monId) => {
        const p = salon.partie;
        if (!p || salon.statut === 'lobby') return 'lobby|' + salon.seq;
        /* Saisies en cours : ne pas écraser indice/devinette quand un
           autre joueur agit ; re-rendre quand MON état change. */
        if (p.phase === 'indices')
          return 'indices|' + p.manche + '|' + p.tour + '|' +
            (p.aIndice || []).includes(monId);
        if (p.phase === 'derniere-chance')
          return 'derniere-chance|' + p.manche + '|' + p.tour + '|' +
            ((p.dernierElimine && p.dernierElimine.pseudo) || '');
        return salon.seq + '|' + p.phase + '|' + p.manche + '|' + p.tour;
      },
      rendrePartie(ctx, p, jeSuisHote) {
        const salon = ctx.salon, monId = ctx.monId;
        const cfg = { ...IMP_DEFAUT, ...(p.config || {}) };
        const moi = salon.joueurs.find((j) => j.id === monId) || {};
        /* vivants/elimines/candidats : ids ou objets {id,pseudo}. */
        const normaliser = (liste) => (Array.isArray(liste) ? liste : [])
          .map((x) => {
            if (x && typeof x === 'object')
              return { id: x.id || '', pseudo: x.pseudo || x.nom || '' };
            const j = salon.joueurs.find((y) => y.id === x);
            return { id: String(x), pseudo: j ? j.pseudo : String(x) };
          }).filter((x) => x.pseudo);
        const vivants = normaliser(p.vivants);
        const elimines = normaliser(p.elimines);
        const candidats = normaliser(p.candidatsEgalite);
        const jeVis = !vivants.length || vivants.some((v) => v.id === monId);
        const noms = (liste) => liste.map((x) =>
          typeof x === 'string' ? x : (x.pseudo || x.nom || '')).filter(Boolean);
        const secret = p.monSecret || {};
        const phaseLibelle = { secret: '🤫 Secret', indices: '✍️ Indices',
          discussion: '💬 Discussion', vote: '🗳️ Vote',
          egalite: '⚖️ Égalité', elimination: '💀 Élimination',
          'derniere-chance': '🎯 Dernière chance',
          revelation: '🎭 Révélation', fin: '🏆 Fin' }[p.phase] || p.phase;
        const tete = '<p class="partie-etape">🕵️ Imposteur · Manche ' +
          p.manche + '/' + (p.manches || cfg.manches) + ' · Tour ' +
          (p.tour || 1) + '/' + (p.tours || cfg.tours) + ' · ' +
          esc(phaseLibelle) + '</p>' +
          (p.regleChaos
            ? '<p class="partie-note">🌀 Règle chaos : <b>' +
              esc(p.regleChaos) + '</b></p>' : '');
        const etatJoueurs =
          (vivants.length
            ? '<div class="scores-partie" aria-label="Joueurs en vie">' +
              vivants.map((v) => '<span>🟢 <b>' + esc(v.pseudo) + '</b>' +
                (v.id === monId ? ' (toi)' : '') + '</span>').join('') + '</div>'
            : '') +
          (elimines.length
            ? '<div class="scores-partie" aria-label="Joueurs éliminés">' +
              elimines.map((v) => '<span>✕ <b>' + esc(v.pseudo) + '</b>' +
                (v.id === monId ? ' (toi)' : '') + '</span>').join('') + '</div>'
            : '');
        const scoresHtml = (liste) => {
          const tri = [...(liste || [])].sort((a, b) => b.points - a.points);
          return tri.length
            ? '<ol class="classement-partie">' + tri.map((sc, i) =>
                '<li><span>' + (i + 1) + '. ' + esc(sc.pseudo) +
                (sc.id === monId ? ' (toi)' : '') + '</span><b>' +
                sc.points + ' pts</b></li>').join('') + '</ol>'
            : '';
        };
        const pied = '<p class="partie-note" id="cf5-message" role="alert"></p>' +
          boutonForcer(ctx, jeSuisHote) +
          '<button class="btn-partie secondaire" type="button" id="cf5-quitter">Quitter</button>';
        const finirRendu = () => {
          brancherForcer(ctx);
          const q = document.getElementById('cf5-quitter');
          if (q) q.addEventListener('click', () => { arreterChrono(); ctx.quitter(); });
        };
        const indicesHtml = (p.indices || []).length
          ? '<ol class="classement-partie">' + p.indices.map((i) =>
              '<li><span><b>' + esc(i.pseudo) + '</b></span><small>' +
              esc(i.texte) + '</small></li>').join('') + '</ol>'
          : '<p class="partie-note">Aucun indice pour l’instant.</p>';
        const voteHtml = (cibles, titre, note) => {
          const jeVote = (p.aVote || []).includes(monId);
          if (!jeVis)
            return '<h2>' + titre + '</h2><p class="partie-note">' +
              'Tu es éliminé : tu regardes le vote. (' +
              (p.aVote || []).length + ' vote(s) reçu(s))</p>';
          if (jeVote)
            return '<h2>' + titre + '</h2><p class="partie-note">' +
              'Vote envoyé ✓ En attente des autres… (' +
              (p.aVote || []).length + '/' +
              (vivants.length || salon.joueurs.length) + ')</p>';
          return '<h2>' + titre + '</h2><p class="partie-note">' + note + '</p>' +
            '<div class="choix-partie">' + cibles
              .filter((j) => j.id !== monId)
              .map((j) => '<button type="button" data-vote="' + esc(j.id) +
                '">🗳️ ' + esc(j.pseudo) + '</button>').join('') + '</div>';
        };
        const brancherVote = () => {
          document.querySelectorAll('[data-vote]').forEach((btn) => {
            btn.addEventListener('click', () => {
              document.querySelectorAll('[data-vote]').forEach((x) => { x.disabled = true; });
              btn.classList.add('choisi');
              btn.setAttribute('aria-pressed', 'true');
              ctx.envoyer({ type: 'vote', cibleId: btn.dataset.vote });
            });
          });
        };

        arreterChrono();
        if (p.phase === 'secret') {
          const jeVu = (p.aVu || []).includes(monId);
          const categorie = secret.categorie || cfg.categorie;
          const coImposteurs = noms(secret.coImposteurs || []);
          ctx.montrer(tete + (secret.imposteur
            ? '<h2>🎭 Tu es imposteur</h2>' +
              '<p class="partie-note">Indice : la catégorie est <b>' +
              esc(libelleImp(IMP_CATEGORIES, categorie)) + '</b>. ' +
              'Écoute les indices et bluffe.</p>' +
              (coImposteurs.length
                ? '<p class="partie-note">Tes complices : <b>' +
                  esc(coImposteurs.join(', ')) + '</b></p>' : '')
            : '<h2>🤫 Secret : ' + esc(secret.sujet || '') + '</h2>' +
              '<p class="partie-note">' +
              (secret.club ? esc(secret.club) + ' · ' : '') +
              esc(libelleImp(IMP_CATEGORIES, categorie)) +
              ' · ne dis jamais le nom secret.</p>') +
            etatJoueurs +
            (jeVu
              ? '<p class="partie-note">En attente des autres joueurs… (' +
                (p.aVu || []).length + '/' +
                (vivants.length || salon.joueurs.length) + ')</p>'
              : '<button class="btn-partie" type="button" id="cf5-vu">' +
                '✓ J’ai vu, je cache</button>') + pied);
          const b = document.getElementById('cf5-vu');
          if (b) b.addEventListener('click', () => { b.disabled = true; ctx.envoyer({ type: 'vu' }); });
        } else if (p.phase === 'indices') {
          const jeIndice = (p.aIndice || []).includes(monId);
          const jePeux = jeVis || cfg.eliminesParlent;
          ctx.montrer(tete + '<h2>✍️ Ton indice</h2>' +
            '<p class="partie-note">Un indice sur le secret, sans le nommer.' +
            '</p>' +
            etatJoueurs +
            (!jePeux
              ? '<p class="partie-note">Tu es éliminé : tu regardes les indices arriver.</p>'
              : jeIndice
                ? '<p class="partie-note">Indice envoyé ✓ En attente des autres… (' +
                  (p.aIndice || []).length + '/' +
                  (vivants.length || salon.joueurs.length) + ')</p>'
                : '<label class="sr" for="cf5-indice">Ton indice</label>' +
                  '<input id="cf5-indice" maxlength="80" autocomplete="off" ' +
                  'placeholder="Ton indice" value="' + esc(brouillonIndice) + '">' +
                  '<button class="btn-partie" type="button" id="cf5-envoyer-indice">' +
                  '✓ Envoyer mon indice</button>') + pied);
          const champ = document.getElementById('cf5-indice');
          if (champ) champ.addEventListener('input', () => { brouillonIndice = champ.value; });
          const b = document.getElementById('cf5-envoyer-indice');
          if (b) b.addEventListener('click', () => {
            const texte = champ.value.trim();
            if (!texte) { ctx.message('Écris un indice d’abord.'); return; }
            b.disabled = true; brouillonIndice = '';
            ctx.envoyer({ type: 'indice', texte });
          });
        } else if (p.phase === 'discussion') {
          ctx.montrer(tete + '<h2>💬 Discussion' +
            (p.deadlineDiscussion
              ? ' · <span id="imp-chrono" role="timer"></span>' : '') + '</h2>' +
            indicesHtml + etatJoueurs +
            '<p class="partie-note">' +
            (cfg.mode === 'muet'
              ? 'Mode muet : pas un mot à voix haute, jugez les indices écrits.'
              : 'Discutez à voix haute, sans jamais nommer le secret.') +
            (elimines.length
              ? (cfg.eliminesParlent
                  ? ' Les éliminés peuvent parler.'
                  : ' Les éliminés se taisent.')
              : '') + '</p>' +
            (jeSuisHote
              ? '<button class="btn-partie" type="button" id="cf5-ouvrir-vote">' +
                '🗳️ Ouvrir le vote secret</button>'
              : '<p class="partie-note">L’hôte ouvrira le vote.</p>') + pied);
          const b = document.getElementById('cf5-ouvrir-vote');
          if (b) b.addEventListener('click', () => { b.disabled = true; ctx.envoyer({ type: 'ouvrir-vote' }); });
          if (p.deadlineDiscussion) {
            const maj = () => {
              const el = document.getElementById('imp-chrono');
              if (!el) { arreterChrono(); return; }
              const restant = Math.max(0, p.deadlineDiscussion - Date.now());
              const s = Math.ceil(restant / 1000);
              el.textContent = '⏱ ' + Math.floor(s / 60) + ':' +
                String(s % 60).padStart(2, '0');
              el.classList.toggle('urgent', restant <= 10000);
              if (!restant) arreterChrono();
            };
            maj();
            chronoInt = setInterval(maj, 250);
          }
        } else if (p.phase === 'vote') {
          ctx.montrer(tete +
            voteHtml(vivants.length ? vivants : salon.joueurs,
              '🗳️ Qui est imposteur ?',
              'Vote secret contre un joueur en vie.') +
            indicesHtml + etatJoueurs + pied);
          brancherVote();
        } else if (p.phase === 'egalite') {
          ctx.montrer(tete +
            voteHtml(candidats.length ? candidats : vivants,
              '⚖️ Égalité ! Re-vote',
              'Choisis seulement parmi les joueurs à égalité : ' +
                esc(candidats.map((c) => c.pseudo).join(', ')) + '.') +
            indicesHtml + etatJoueurs + pied);
          brancherVote();
        } else if (p.phase === 'elimination') {
          const d = p.dernierElimine || {};
          ctx.montrer(tete +
            '<h2>💀 ' + esc(d.pseudo || 'Un joueur') + ' est éliminé</h2>' +
            '<p class="partie-note" role="status">' + (d.imposteur
              ? '✓ C’était bien un imposteur !'
              : '✕ Ce n’était pas un imposteur.') + '</p>' +
            etatJoueurs + scoresHtml(p.scores) +
            (jeSuisHote
              ? '<button class="btn-partie" type="button" id="imp-continuer">' +
                '▶ Continuer</button>'
              : '<p class="partie-note">L’hôte continue la partie…</p>') + pied);
          const b = document.getElementById('imp-continuer');
          if (b) b.addEventListener('click', () => { b.disabled = true; ctx.envoyer({ type: 'continuer' }); });
        } else if (p.phase === 'derniere-chance') {
          const d = p.dernierElimine || {};
          const concerne = !!secret.imposteur &&
            (d.pseudo === moi.pseudo || elimines.some((v) => v.id === monId));
          ctx.montrer(tete +
            '<h2>🎯 Dernière chance</h2>' + etatJoueurs +
            (concerne
              ? '<p class="partie-note">Tu es démasqué, mais tout n’est pas fini : ' +
                'devine le secret pour marquer.</p>' +
                '<label class="sr" for="imp-devinette">Ta devinette</label>' +
                '<input id="imp-devinette" maxlength="80" autocomplete="off" ' +
                'placeholder="Le secret était…" value="' +
                esc(brouillonDevinette) + '">' +
                '<button class="btn-partie" type="button" id="imp-deviner">' +
                '🎯 Deviner</button>'
              : '<p class="partie-note"><b>' + esc(d.pseudo || 'L’imposteur') +
                '</b> tente sa dernière chance : il doit deviner le secret…</p>') +
            pied);
          const champ = document.getElementById('imp-devinette');
          if (champ) champ.addEventListener('input', () => { brouillonDevinette = champ.value; });
          const b = document.getElementById('imp-deviner');
          if (b) b.addEventListener('click', () => {
            const texte = champ.value.trim();
            if (!texte) { ctx.message('Écris ta devinette d’abord.'); return; }
            b.disabled = true; brouillonDevinette = '';
            ctx.envoyer({ type: 'deviner', texte });
          });
        } else if (p.phase === 'revelation' || p.phase === 'fin') {
          const r = p.revelation || {};
          const imposteurs = noms(r.imposteurs ||
            (r.imposteurPseudo ? [r.imposteurPseudo] : []));
          const gagnants = noms(r.gagnants || []);
          const scores = (p.scores && p.scores.length) ? p.scores : (r.scores || []);
          const fin = p.phase === 'fin' || r.fin;
          ctx.montrer(tete +
            '<h2>' + (fin
              ? '🏆 Classement final'
              : (r.demasque === false
                  ? '🎭 Les imposteurs s’en sortent !'
                  : '🎯 Imposteurs démasqués !')) + '</h2>' +
            (imposteurs.length
              ? '<p class="partie-note">Imposteur(s) : <b>' +
                esc(imposteurs.join(', ')) + '</b></p>' : '') +
            (r.sujet
              ? '<p class="partie-note">Le secret était : <b>' + esc(r.sujet) +
                '</b>' + (r.club ? ' (' + esc(r.club) + ')' : '') + '</p>' : '') +
            (gagnants.length
              ? '<p class="partie-note">🏆 Gagnant(s) : <b>' +
                esc(gagnants.join(', ')) + '</b></p>' : '') +
            (Array.isArray(r.votes) && r.votes.length
              ? '<ol class="classement-partie">' + r.votes.map((v) =>
                  '<li><span>' + esc(v.votant) + '</span><small>a voté ' +
                  esc(v.cible) + '</small></li>').join('') + '</ol>' : '') +
            scoresHtml(scores) + etatJoueurs +
            '<p class="partie-note" id="cf5-message" role="alert"></p>' +
            (fin
              ? (jeSuisHote
                  ? '<button class="btn-partie" type="button" id="cf5-rejouer">' +
                    '↻ Revanche</button>'
                  : '<p class="partie-note">En attente d’une revanche de l’hôte…</p>')
              : (jeSuisHote
                  ? '<button class="btn-partie" type="button" id="imp-continuer">' +
                    '▶ Manche suivante</button>'
                  : '<p class="partie-note">L’hôte lance la suite…</p>')) +
            '<button class="btn-partie secondaire" type="button" id="cf5-quitter">Quitter</button>');
          brancherQuitterRevanche(ctx, jeSuisHote);
          const b = document.getElementById('imp-continuer');
          if (b) b.addEventListener('click', () => { b.disabled = true; ctx.envoyer({ type: 'continuer' }); });
          const q = document.getElementById('cf5-quitter');
          if (q) q.addEventListener('click', () => arreterChrono());
          return;
        } else {
          ctx.montrer(tete + '<p class="partie-note">En attente du serveur…</p>' +
            etatJoueurs + pied);
        }
        finirRendu();
      },
    });
  }

  function ouvrirBracketCF(codeInvitation) {
    ouvrirJeuCF({
      jeuId: 'bracket-debat', nom: 'Bracket débat', icone: '🏆',
      codeInvitation: codeInvitation || '', rejoindreAuto: !!codeInvitation,
      accroche: 'Huit noms, un seul champion du vote',
      regle: 'Duels un contre un : débattez, puis votez. Champion = 100 pts ' +
        'pour ceux qui l’ont choisi en finale, 20 pts pour les autres.',
      minJoueurs: 2,
      cleRendu: (salon, monId) => {
        const p = salon.partie;
        if (!p) return 'lobby|' + salon.seq;
        if (p.phase === 'duel')
          return 'duel|' + p.niveau + p.duel + '|' + (p.monVote !== null) + '|' + p.aVote.length;
        return salon.seq + '|' + p.phase;
      },
      rendrePartie(ctx, p, jeSuisHote) {
        const salon = ctx.salon;
        const histo = p.historique.length
          ? '<ol class="classement-partie">' + p.historique.map((h) =>
              '<li><span>' + esc(h.a) + ' vs ' + esc(h.b) + '</span><small>' +
              h.votesA + '–' + h.votesB + ' · ' + esc(h.vainqueur) + ' ✓</small></li>').join('') + '</ol>'
          : '';
        if (p.phase === 'duel') {
          const jeVote = p.monVote !== null;
          ctx.montrer(
            '<p class="partie-etape">🏆 Bracket débat · ' + esc(p.niveau) +
              ' · duel ' + p.duel + '/' + p.duelsNiveau + '</p>' +
            '<h2>Qui gagne ce duel ?</h2>' +
            '<div class="choix-partie">' + p.noms.map((nom, i) =>
              '<button type="button" data-bracket="' + i + '"' +
              (jeVote ? ' disabled' : '') +
              (jeVote && p.monVote === i ? ' class="choisi"' : '') + '>' +
              esc(nom) + '</button>').join('') + '</div>' +
            '<p class="partie-note">' + (jeVote
              ? 'Vote envoyé ✓ (' + p.aVote.length + '/' + salon.joueurs.length + ' ont voté)'
              : 'Débattez à voix haute, puis touchez votre choix.') + '</p>' +
            histo +
            '<p class="partie-note" id="cf5-message" role="alert"></p>' +
            boutonForcer(ctx, jeSuisHote) +
            '<button class="btn-partie secondaire" type="button" id="cf5-quitter">Quitter</button>');
          document.querySelectorAll('[data-bracket]').forEach((btn) => {
            btn.addEventListener('click', () => {
              document.querySelectorAll('[data-bracket]').forEach((x) => { x.disabled = true; });
              btn.classList.add('choisi');
              ctx.envoyer({ type: 'voter-bracket', choix: Number(btn.dataset.bracket) });
            });
          });
          brancherForcer(ctx);
          const q = document.getElementById('cf5-quitter');
          if (q) q.addEventListener('click', ctx.quitter);
          return;
        }
        ctx.montrer(
          '<p class="partie-etape">🏆 Bracket débat · résultats</p>' +
          '<h2>🏆 ' + esc(p.champion) + ' champion du vote !</h2>' +
          '<ol class="classement-partie">' + p.scores.map((sc, i) =>
            '<li><span>' + (i + 1) + '. ' + esc(sc.pseudo) + '</span><b>' +
            sc.points + ' pts</b></li>').join('') + '</ol>' + histo +
          '<p class="partie-note" id="cf5-message" role="alert"></p>' +
          (jeSuisHote
            ? '<button class="btn-partie" type="button" id="cf5-rejouer">↻ Revanche</button>'
            : '<p class="partie-note">En attente d’une revanche de l’hôte…</p>') +
          '<button class="btn-partie secondaire" type="button" id="cf5-quitter">Quitter</button>');
        brancherQuitterRevanche(ctx, jeSuisHote);
      },
    });
  }

  if (typeof document !== 'undefined') {
    const brancherBouton = () => {
      const brancher = (id, ouvrir) => {
        const b = document.getElementById(id);
        if (b && !b.dataset.cfBranche) {
          b.dataset.cfBranche = '1';
          b.addEventListener('click', ouvrir);
        }
      };
      brancher('btn-pilote-cf', ouvrirPilote);
      brancher('btn-imposteur-cf', ouvrirImposteurCF);
      brancher('btn-imposteur-local', () => {
        if (window.EMOVIE_IMPOSTEUR_LOCAL) window.EMOVIE_IMPOSTEUR_LOCAL.ouvrir();
      });
      brancher('btn-bracket-cf', ouvrirBracketCF);
    };
    if (document.readyState === 'loading')
      document.addEventListener('DOMContentLoaded', brancherBouton);
    else brancherBouton();
  }

  /* ---------- Adaptateur RPC : tous les jeux online sur Cloudflare ----------
     Les écrans existants (catalogue, Soirée, Imposteur, salons
     génériques) parlent toujours le même langage RPC ; ici on traduit
     vers le Worker (WebSocket temps réel) et on synthétise les mêmes
     formes de réponse que Supabase. Création : Cloudflare d'abord,
     repli Supabase si le Worker est injoignable. Jonction par code :
     Cloudflare d'abord, sinon l'ancien salon Supabase du même code
     reste rejoignable. Un salon Cloudflare porte l'id « cf:CODE ». */
  const salonsCF = new Map(); // code -> entrée connectée
  const PREFIXE_CF = 'cf:';
  const estRoomCF = (r) => typeof r === 'string' && r.startsWith(PREFIXE_CF);
  const codeDepuisRoom = (r) => String(r).slice(PREFIXE_CF.length).toUpperCase();

  function moteurPour(gameId, variante) {
    if (gameId === 'catalogue300') return 'catalogue';
    if (gameId === 'foot-imposteur') return 'foot-imposteur';
    if (gameId === 'soiree') {
      const fmt = String(variante || '').split('|')[0];
      if (['trio-encheres', 'compose5-stats', 'compose11'].includes(fmt)) return 'compose';
      if (['rapproche-zero', 'xi-aveugle'].includes(fmt)) return 'duel';
      if (fmt === 'joueur-parfait') return 'parfait';
      if (['culture-ldc', 'xi-ldc', 'culture-worldcup', 'xi-worldcup'].includes(fmt)) return 'mission3';
      if (fmt === 'bracket-debat') return 'bracket-debat';
      if (fmt === 'imposteur-texte') return 'foot-imposteur';
    }
    return 'generique';
  }

  const MESSAGES_ERREUR = {
    salon_plein: 'qiduel_salon_plein', pseudo_pris: 'qiduel_pseudo_pris',
    partie_commencee: 'qiduel_partie_commencee',
    salon_introuvable: 'qiduel_salon_introuvable',
    salon_expire: 'qiduel_salon_expire',
    pas_tous_prets: 'Tous les joueurs doivent être prêts avant de lancer.',
    pas_assez_de_joueurs: 'Pas assez de joueurs dans le salon pour lancer.',
    hote_seul: "Seul l'hôte peut faire ça.",
    expulsion_en_partie: "Un joueur ne peut plus être expulsé une fois la partie commencée.",
    deja_repondu: 'Réponse déjà envoyée pour cette manche.',
    trop_tard: 'Trop tard, le chrono est fini.',
    phase_incorrecte: "Ce n'est pas le moment pour cette action.",
    indice_nom_interdit: "Ton indice ne doit pas contenir le nom du joueur secret.",
    indice_vide: 'Écris un indice avant de l’envoyer.',
    vote_soi_meme: 'Tu ne peux pas voter contre toi-même.',
    deja_vote: 'Vote déjà envoyé.',
    aucun_vote: 'Aucun vote reçu pour trancher.',
    pas_membre: "Tu n'es plus dans ce salon.",
    action_inconnue: "Cette action n'est pas disponible dans ce salon.",
  };
  const erreurCF = (code) => new Error(MESSAGES_ERREUR[code] || code || 'erreur');
  const repliSupabase = () => { const e = new Error('cf_indisponible'); e.cfRepli = true; return e; };

  function pseudoConnu() {
    return (typeof window !== 'undefined' && window.EMOVIE_ERREURS &&
      window.EMOVIE_ERREURS.pseudoSalon && window.EMOVIE_ERREURS.pseudoSalon()) || 'Joueur';
  }

  let annonce = null;
  function annoncerEtat() {
    if (annonce || typeof window === 'undefined' || !window.dispatchEvent ||
        typeof Event === 'undefined') return;
    annonce = setTimeout(() => {
      annonce = null;
      window.dispatchEvent(new Event('emovie:salon-etat'));
    }, 30);
  }

  async function ouvrirEntree(code, { pseudo, jeton, id }) {
    const existante = salonsCF.get(code);
    if (existante) return existante;
    const entree = { code, salon: null, uid: id || '', pseudo,
      waiters: new Map(), client: null, entreePromise: null };
    salonsCF.set(code, entree);
    let resoudreEntree, rejeterEntree;
    entree.entreePromise = new Promise((res, rej) => {
      resoudreEntree = res; rejeterEntree = rej;
    });
    entree.entreePromise.catch(() => {});
    const delaiEntree = setTimeout(() => rejeterEntree(erreurCF('salon_introuvable')), 12000);
    try {
      entree.client = await connecter(code, {
        pseudo, jeton, id,
        onEtat: (salon) => {
          entree.salon = salon;
          annoncerEtat(); // l'ecran se met a jour sans attendre son minuteur
          if (salon.joueurs.some((j) => j.id === entree.uid)) {
            clearTimeout(delaiEntree); resoudreEntree(entree);
          }
        },
        onAccuse: (msg) => {
          const w = msg.actionId && entree.waiters.get(msg.actionId);
          if (w) { entree.waiters.delete(msg.actionId); w.res(msg); }
        },
        onErreur: (codeErreur, msg) => {
          const w = msg && msg.actionId && entree.waiters.get(msg.actionId);
          if (w) { entree.waiters.delete(msg.actionId); w.rej(erreurCF(codeErreur)); }
          if (ERREURS_FATALES.includes(codeErreur)) {
            clearTimeout(delaiEntree); rejeterEntree(erreurCF(codeErreur));
            if (salonsCF.get(code) === entree) salonsCF.delete(code);
          }
        },
        onStatut: (etat, info) => {
          if (etat !== 'ferme') return;
          clearTimeout(delaiEntree);
          if (salonsCF.get(code) === entree) salonsCF.delete(code);
          const erreur = erreurCF(info && info.erreur || 'salon_introuvable');
          rejeterEntree(erreur);
          for (const [aid, attente] of entree.waiters) {
            entree.waiters.delete(aid); attente.rej(erreur);
          }
        },
      });
      entree.uid = entree.client.id || entree.uid;
      await entree.entreePromise;
      return entree;
    } catch (e) {
      clearTimeout(delaiEntree);
      salonsCF.delete(code);
      if (entree.client) entree.client.fermer();
      throw e;
    }
  }

  function envoyerAttendre(entree, msg) {
    return new Promise((res, rej) => {
      const aid = entree.client.envoyer(msg);
      const timer = setTimeout(() => {
        entree.waiters.delete(aid);
        rej(new Error('Connexion impossible pour le moment, réessaie dans un instant.'));
      }, 15000);
      entree.waiters.set(aid, {
        res: (m) => { clearTimeout(timer); res(m); },
        rej: (e) => { clearTimeout(timer); rej(e); },
      });
    });
  }

  async function entreeDepuisRoom(room, ctx) {
    const code = codeDepuisRoom(room);
    const existante = salonsCF.get(code);
    if (existante) { await existante.entreePromise; return existante; }
    // Reprise après rechargement : même identité Supabase, le serveur
    // rend la place du membre ; le pseudo n'écrase pas celui du salon.
    return ouvrirEntree(code, { pseudo: pseudoConnu(),
      jeton: ctx && ctx.jeton, id: ctx && ctx.uid });
  }

  function snapshotDepuis(entree) {
    const s = entree.salon;
    if (!s) throw erreurCF('salon_introuvable');
    const chat = (s.chat || []).map((m) => ({
      id: m.id, kind: m.kind, user_id: m.user_id, pseudo: m.pseudo,
      body: m.body, created_at: m.a }));
    // Joueur Parfait : l'écran reconstruit la partie depuis des
    // messages de salon ; on les synthétise depuis l'état serveur
    // (config + graine + actions validées, dans l'ordre).
    if (s.partie && s.partie.seed && Array.isArray(s.partie.actions) &&
        Array.isArray(s.partie.joueurs)) {
      const base = Date.UTC(2026, 0, 1);
      const msgs = [{ pseudo: s.partie.joueurs[0],
        data: { t: 'start', joueurs: s.partie.joueurs,
          v: s.partie.config.variante, u: s.partie.config.univers,
          seed: s.partie.seed } }];
      s.partie.actions.forEach((a, i) => msgs.push({
        pseudo: s.partie.joueurs[a.joueur],
        data: { t: 'a', seq: i + 1, j: a.joueur, k: a.k, c: a.c, e: a.e, g: a.g } }));
      msgs.forEach((m, i) => chat.push({ id: 'jp-' + i, kind: 'joueur',
        user_id: null, pseudo: m.pseudo,
        body: '👑JP92|' + JSON.stringify(m.data),
        created_at: new Date(base + i * 1000).toISOString() }));
      chat.sort((a, b) => String(a.created_at).localeCompare(String(b.created_at)));
    }
    return {
      me: entree.uid,
      room: { id: PREFIXE_CF + s.code, code: s.code, status: s.statut,
        game_id: s.gameId || s.jeuId, visibility: s.visibilite || 'prive',
        players_min: s.joueursMin || 2, players_max: s.joueursMax,
        variant: s.variante || (s.config && s.config.jeu) || '',
        config: s.config || null,
        teams_mode: s.equipesMode || 'individuel',
        round_seconds: s.dureeMancheSec, difficulty: s.difficulte,
        host_id: s.hoteId },
      players: s.joueurs.map((j) => ({ user_id: j.id, pseudo: j.pseudo,
        avatar: j.avatar, role: j.id === s.hoteId ? 'hote' : 'joueur',
        team: j.equipeNom || null, ready: !!j.pret,
        connection: j.connecte ? 'connecte' : 'deconnecte' })),
      chat,
    };
  }

  function etatImposteur(entree) {
    const s = entree.salon, p = s && s.partie;
    if (!p) return { phase: 'attente', manche: 0, mon_secret: { imposteur: false },
      joueurs: [], indices: [], revelation: null };
    const rev = p.revelation ? {
      imposteur_pseudo: p.revelation.imposteurPseudo,
      imposteurs: p.revelation.imposteurs || [],
      gagnants: p.revelation.gagnants || [],
      fin: !!p.revelation.fin,
      sujet: p.revelation.sujet, club: p.revelation.club,
      demasque: p.revelation.demasque,
      votes_contre: p.revelation.votesContre, seuil: p.revelation.seuil,
      joueurs: p.revelation.joueurs, votes: p.revelation.votes,
      scores: (p.revelation.scores || [])
        .map((x) => ({ pseudo: x.pseudo, score: x.points })),
    } : null;
    const scoreDe = {};
    for (const x of p.scores || []) scoreDe[x.id] = x.points;
    if (p.revelation) for (const x of p.revelation.scores || [])
      if (scoreDe[x.id] === undefined) scoreDe[x.id] = x.points;
    return { phase: p.phase, manche: p.manche, manches: p.manches,
      tour: p.tour, tours: p.tours, config: p.config || null,
      regle_chaos: p.regleChaos || null,
      vivants: p.vivants || [], elimines: p.elimines || [],
      candidats_egalite: p.candidatsEgalite || [],
      dernier_elimine: p.dernierElimine || null,
      deadline_discussion: p.deadlineDiscussion || null,
      scores: p.scores || [],
      mon_secret: p.monSecret || { imposteur: false },
      joueurs: s.joueurs.map((j) => ({ id: j.id, pseudo: j.pseudo,
        moi: j.id === entree.uid, a_vu: (p.aVu || []).includes(j.id),
        a_indice: (p.aIndice || []).includes(j.id),
        a_vote: (p.aVote || []).includes(j.id), score: scoreDe[j.id] || 0 })),
      indices: p.indices || [], revelation: rev };
  }

  function etatBracketSoiree(entree) {
    const s = entree.salon, p = s && s.partie;
    const univers = String(s.variante || '').split('|')[1] || 'football';
    const base = { format: 'bracket-debat', univers, manches: 7,
      joueurs: s.joueurs.map((j) => ({ id: j.id, pseudo: j.pseudo,
        score: 0, a_repondu: false })) };
    if (!p) return { ...base, phase: 'aucune', manche: 0, prompt: null, revelation: null };
    if (p.phase === 'fin') {
      const points = {};
      for (const x of p.scores || []) points[x.id] = x.points;
      return { ...base, phase: 'termine', manche: 7, prompt: null,
        joueurs: base.joueurs.map((j) => ({ ...j, score: points[j.id] || 0 })),
        revelation: { bonne: '🏆 ' + p.champion + ' champion du vote !', points } };
    }
    const manche = (p.historique || []).length + 1;
    return { ...base, phase: 'prompt', manche,
      joueurs: base.joueurs.map((j) => ({ ...j,
        a_repondu: (p.aVote || []).includes(j.id) })),
      prompt: { id: 'bracket-' + manche, kind: 'vote',
        titre: p.niveau + ' — duel ' + p.duel + '/' + p.duelsNiveau,
        corps: 'Débattez à voix haute, puis touchez votre choix.',
        options: p.noms },
      revelation: null };
  }

  async function appelWorker(chemin, ctx, options = {}) {
    if (!disponible()) throw repliSupabase();
    let r;
    try {
      r = await fetch(base() + chemin, { ...options,
        headers: { 'content-type': 'application/json',
          authorization: 'Bearer ' + (ctx && ctx.jeton || ''),
          ...(options.headers || {}) } });
    } catch { throw repliSupabase(); }
    const data = await r.json().catch(() => null);
    return { r, data };
  }

  const RPC_SALONS = ['qiduel_create_room', 'qiduel_join_room',
    'qiduel_room_snapshot', 'qiduel_set_ready', 'qiduel_start_game',
    'qiduel_heartbeat', 'qiduel_leave_room', 'qiduel_send_chat',
    'qiduel_public_rooms', 'qiduel_enqueue_matchmaking',
    'qiduel_matchmaking_status', 'qiduel_cancel_matchmaking',
    'emovie_moteur_demarrer', 'emovie_moteur_etat', 'emovie_moteur_repondre',
    'emovie_moteur_indice', 'emovie_moteur_suivante', 'emovie_moteur_forcer',
    'emovie_compose_configurer', 'emovie_compose_demarrer',
    'emovie_compose_etat', 'emovie_compose_agir',
    'emovie_duel_configurer', 'emovie_duel_demarrer',
    'emovie_duel_etat', 'emovie_duel_agir',
    'emovie_mission3_configurer', 'emovie_mission3_demarrer',
    'emovie_mission3_etat', 'emovie_mission3_agir',
    'emovie_soiree_demarrer', 'emovie_soiree_etat',
    'emovie_soiree_agir', 'emovie_soiree_forcer',
    'emovie_imposteur_demarrer', 'emovie_imposteur_etat',
    'emovie_imposteur_vu', 'emovie_imposteur_indice',
    'emovie_imposteur_ouvrir_vote', 'emovie_imposteur_vote',
    'emovie_imposteur_forcer'];

  function concerneRPC(nom, args = {}) {
    if (!disponible() || !RPC_SALONS.includes(nom)) return false;
    if (nom === 'qiduel_create_room' || nom === 'qiduel_join_room' ||
        nom === 'qiduel_public_rooms' || nom === 'qiduel_enqueue_matchmaking')
      return true;
    if (nom === 'qiduel_matchmaking_status' || nom === 'qiduel_cancel_matchmaking')
      return String(args.p_id || '').startsWith('cfmm:');
    return estRoomCF(args.p_room);
  }

  async function rpcCloudflare(nom, args = {}, ctx = {}) {
    if (nom === 'qiduel_create_room') {
      const moteur = moteurPour(args.p_game_id, args.p_variant);
      const max = Math.max(2, Math.min(12, Number(args.p_players_max) || 8));
      const { r, data } = await appelWorker('/salons', ctx, { method: 'POST',
        body: JSON.stringify({ format: max > 8 ? 'groupe12' : 'libre',
          jeuId: moteur, gameId: args.p_game_id, variante: args.p_variant || '',
          visibilite: args.p_visibility || 'prive',
          joueursMin: args.p_players_min, joueursMax: max,
          equipesMode: args.p_teams_mode || 'individuel',
          dureeMancheSec: args.p_round_seconds, difficulte: args.p_difficulty,
          pseudo: args.p_pseudo }) });
      if (!r.ok || !data || !data.code) throw repliSupabase();
      try {
        await ouvrirEntree(data.code, { pseudo: args.p_pseudo,
          jeton: ctx.jeton, id: ctx.uid });
      } catch { throw repliSupabase(); }
      return { room_id: PREFIXE_CF + data.code, code: data.code };
    }
    if (nom === 'qiduel_join_room') {
      const code = String(args.p_code || '').trim().toUpperCase();
      const { r, data } = await appelWorker('/salons/' + encodeURIComponent(code), ctx);
      if (r.status === 404) throw repliSupabase(); // ancien code Supabase
      /* Depuis v1.0.41 (salons privés), sonder l'état d'un salon dont
         on n'est pas encore membre répond 403 pas_membre : c'est la
         preuve que le salon Cloudflare existe, pas un échec. Le
         traiter comme un échec envoyait tout le monde en repli
         Supabase -> « Salon introuvable » pour tous les salons. */
      const salonExiste = r.ok ||
        (r.status === 403 && data && data.erreur === 'pas_membre');
      if (!salonExiste) throw repliSupabase();
      await ouvrirEntree(code, { pseudo: args.p_pseudo,
        jeton: ctx.jeton, id: ctx.uid });
      return { room_id: PREFIXE_CF + code, code };
    }
    if (nom === 'qiduel_public_rooms') {
      const { r, data } = await appelWorker('/publics', ctx);
      if (!r.ok || !Array.isArray(data)) throw repliSupabase();
      return data;
    }
    if (nom === 'qiduel_enqueue_matchmaking') {
      const moteur = moteurPour(args.p_game, args.p_variant);
      const { r, data } = await appelWorker('/matchmaking', ctx, { method: 'POST',
        body: JSON.stringify({ pseudo: args.p_pseudo, jeuId: moteur,
          gameId: args.p_game, variante: args.p_variant || '',
          difficulte: args.p_difficulty, wanted: args.p_wanted }) });
      if (!r.ok || !data) throw repliSupabase();
      if (data.statut === 'trouve' && data.code) {
        await ouvrirEntree(data.code, { pseudo: args.p_pseudo,
          jeton: ctx.jeton, id: ctx.uid });
        return { statut: 'trouve', room_id: PREFIXE_CF + data.code, code: data.code };
      }
      return { statut: 'en_attente', id: 'cfmm:' + data.id };
    }
    if (nom === 'qiduel_matchmaking_status') {
      const id = String(args.p_id).slice(5);
      const { r, data } = await appelWorker(
        '/matchmaking/' + encodeURIComponent(id), ctx);
      if (!r.ok || !data) return { statut: 'annule' };
      if (data.statut === 'trouve' && data.code) {
        await ouvrirEntree(data.code, { pseudo: pseudoConnu(),
          jeton: ctx.jeton, id: ctx.uid });
        return { statut: 'trouve', room_id: PREFIXE_CF + data.code, code: data.code };
      }
      return { statut: data.statut || 'en_attente' };
    }
    if (nom === 'qiduel_cancel_matchmaking') {
      const id = String(args.p_id).slice(5);
      await appelWorker('/matchmaking/' + encodeURIComponent(id) + '/annuler',
        ctx, { method: 'POST', body: '{}' }).catch(() => {});
      return { ok: true };
    }

    const entree = await entreeDepuisRoom(args.p_room, ctx);
    const jeu = (action, extra = {}) =>
      envoyerAttendre(entree, { type: 'jeu', action, ...extra });
    switch (nom) {
      case 'qiduel_room_snapshot': return snapshotDepuis(entree);
      case 'qiduel_heartbeat':
        if (entree.client) entree.client.reconnecterMaintenant();
        return { ok: true };
      case 'qiduel_set_ready':
        await envoyerAttendre(entree, { type: 'pret', pret: !!args.p_ready });
        return { ok: true };
      case 'qiduel_start_game':
        await envoyerAttendre(entree, { type: 'lancer' });
        return { ok: true };
      case 'qiduel_leave_room': {
        try { await envoyerAttendre(entree, { type: 'partir' }); } catch {}
        salonsCF.delete(entree.code);
        if (entree.client) entree.client.fermer();
        return { ok: true };
      }
      case 'qiduel_send_chat': {
        const body = String(args.p_body || '');
        if (body.startsWith('👑JP92|')) {
          let d = null;
          try { d = JSON.parse(body.slice('👑JP92|'.length)); } catch {}
          if (d && d.t === 'start') {
            await jeu('demarrer', { config: { variante: d.v, univers: d.u },
              joueurs: d.joueurs });
            return { ok: true };
          }
          if (d && d.t === 'a') {
            await jeu('agir', { actionClient: { k: d.k, c: d.c, e: d.e, g: d.g } });
            return { ok: true };
          }
        }
        await envoyerAttendre(entree, { type: 'chat', texte: body });
        return { ok: true };
      }
      case 'emovie_moteur_demarrer':
        await jeu('demarrer', { code: args.p_code, manches: args.p_manches,
          niveau: args.p_niveau, chronoSec: args.p_chrono_sec });
        return { ok: true };
      case 'emovie_moteur_etat': return (entree.salon && entree.salon.partie) || null;
      case 'emovie_moteur_repondre':
        await jeu('repondre', { valeur: args.p_valeur, reponse: args.p_reponse ?? null });
        return { ok: true };
      case 'emovie_moteur_indice': await jeu('indice'); return { ok: true };
      case 'emovie_moteur_suivante': await jeu('suivante'); return { ok: true };
      case 'emovie_moteur_forcer': await jeu('forcer'); return { ok: true };
      case 'emovie_compose_configurer': case 'emovie_duel_configurer':
      case 'emovie_mission3_configurer':
        await jeu('configurer', { config: args.p_config });
        return { ok: true };
      case 'emovie_compose_demarrer': case 'emovie_duel_demarrer':
      case 'emovie_mission3_demarrer':
        await jeu('demarrer', { config: args.p_config || null });
        return { ok: true };
      case 'emovie_compose_etat': case 'emovie_duel_etat':
      case 'emovie_mission3_etat':
        return (entree.salon && entree.salon.partie) || null;
      case 'emovie_compose_agir': case 'emovie_duel_agir':
      case 'emovie_mission3_agir':
        await jeu('agir', { actionClient: args.p_action });
        return { ok: true };
      case 'emovie_soiree_demarrer':
        await jeu('demarrer', { format: args.p_format, univers: args.p_univers,
          manches: args.p_manches });
        return { ok: true };
      case 'emovie_soiree_etat': return etatBracketSoiree(entree);
      case 'emovie_soiree_agir': {
        const noms = (entree.salon.partie && entree.salon.partie.noms) || [];
        const choix = noms.indexOf(args.p_action && args.p_action.choix);
        if (choix < 0) throw erreurCF('choix_invalide');
        await envoyerAttendre(entree, { type: 'voter-bracket', choix });
        return { ok: true };
      }
      case 'emovie_soiree_forcer':
        await envoyerAttendre(entree, { type: 'forcer' });
        return { ok: true };
      case 'emovie_imposteur_demarrer': await jeu('demarrer'); return { ok: true };
      case 'emovie_imposteur_etat': return etatImposteur(entree);
      case 'emovie_imposteur_vu':
        await envoyerAttendre(entree, { type: 'vu' }); return { ok: true };
      case 'emovie_imposteur_indice':
        await envoyerAttendre(entree, { type: 'indice', texte: args.p_texte });
        return { ok: true };
      case 'emovie_imposteur_ouvrir_vote':
        await envoyerAttendre(entree, { type: 'ouvrir-vote' }); return { ok: true };
      case 'emovie_imposteur_vote':
        await envoyerAttendre(entree, { type: 'vote', cibleId: args.p_cible });
        return { ok: true };
      case 'emovie_imposteur_forcer':
        await envoyerAttendre(entree, { type: 'forcer' }); return { ok: true };
      default: throw repliSupabase();
    }
  }

  return { disponible, creer, connecter, ouvrirPilote, ouvrirImposteurCF, ouvrirBracketCF, ouvrirJeuCF,
    concerneRPC, rpcCloudflare, moteurPour };
})();
if (typeof window !== 'undefined') window.EMOVIE_SALONS_CF = EMOVIE_SALONS_CF;
if (typeof module !== 'undefined' && module.exports) module.exports = EMOVIE_SALONS_CF;
