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

  /* Identité invitée forcée : jamais la session du compte connecté.
     C'est elle qui donne à Spark sa propre place dans le salon
     (id distinct de l'hôte, vue filtrée par le serveur comme tout
     invité), même quand l'hôte est connecté avec Google. */
  async function identiteInvite(pseudo) {
    const r = await fetch(base() + '/invite', {
      method: 'POST', headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ pseudo }),
    });
    if (!r.ok) throw new Error('invite_indisponible');
    const data = await r.json();
    if (!data || !data.jeton) throw new Error('invite_indisponible');
    return { jeton: data.jeton, id: data.id || '' };
  }

  async function identite(pseudo) {
    const A = typeof window !== 'undefined' ? window.EMOVIE_AUTH : null;
    const session = A && A.sessionActuelle ? A.sessionActuelle() : null;
    if (session && session.access_token)
      return { jeton: session.access_token, id: (A.uidActuel && A.uidActuel()) || '' };
    return identiteInvite(pseudo);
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
      onEtat, onErreur, onAccuse, onStatut, sansAudio = false }) {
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
          /* Spark partage le téléphone de l'hôte : sa connexion ne
             doit pas rejouer les sons de la partie en double. */
          if (!sansAudio) audioTransition(msg.salon);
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
      retirerSuperi(code); // le bot vit sur ce téléphone : il part aussi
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
          (jeSuisHote ? boutonSuperiHtml(salon.code,
            { duelDeux: !!cfg.duelDeux }) : '') +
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

      // Fin de partie : événement progression unique, id stable par
      // partie (code + partieNo serveur, v1.0.50). L'ancien id en
      // salon.seq changeait dès qu'un joueur partait/chattait après
      // la fin : double XP. partieNo ne bouge plus après la fin, et
      // la garde persistée (historique + resultatsCredites +
      // evenements progression) survit au rechargement.
      arreterChrono();
      try {
        const S = window.QIDUEL_SOCIAL;
        if (S && S.enregistrerResultatLocal) {
          const classement = partie.scores.map((sc) => ({
            pseudo: sc.pseudo, score: sc.points,
            rang: 1 + partie.scores.filter((x) => x.points > sc.points).length }));
          const moiScore = partie.scores.find((sc) => sc.id === monId);
          S.enregistrerResultatLocal({
            id: 'duel-eclair-' + salon.code + '-' + (salon.partieNo || 0),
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
      retirerSuperi(code); // le bot vit sur ce téléphone : il part aussi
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
          /* Spark en ligne : l'hôte ajoute le bot comme vrai
             invité du salon (voir EMOVIE_SUPERI_ONLINE plus bas).
             Couvre Imposteur, Bracket, Esprit, Connaissance. */
          (jeSuisHote ? boutonSuperiHtml(salon.code) : '') +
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
  // Repli Supabase (v1.0.50, resserré) : SEULEMENT si le Worker est
  // réellement injoignable (échec réseau/timeout), si le code est un
  // ancien salon Supabase (404 à la jonction), ou si Cloudflare
  // n'est pas configuré. Une réponse HTTP d'erreur du Worker (429,
  // 500, auth…) ne retombe plus en silence sur l'ancien système :
  // hôte et invité risquaient de se retrouver séparés CF/Supabase.
  const repliSupabase = (raison) => {
    const e = new Error('cf_indisponible');
    e.cfRepli = true; e.cfRaison = raison || 'reseau';
    return e;
  };
  const erreurWorker = (r, data) => {
    const code = data && data.erreur;
    const messages = {
      trop_vite: 'Trop de tentatives, attends une minute puis réessaie.',
      non_connecte: 'Ta session a expiré. Reconnecte-toi puis réessaie.',
      compte_requis: 'Connecte-toi avec ton compte pour continuer.',
      creation_impossible: 'Le serveur des salons a un souci. Réessaie dans un instant.',
      invite_indisponible: 'Le serveur des salons a un souci. Réessaie dans un instant.',
      ticket_indisponible: 'Le serveur des salons a un souci. Réessaie dans un instant.',
    };
    const e = new Error(messages[code] ||
      (r && r.status === 429 ? messages.trop_vite
        : r && (r.status === 401 || r.status === 403) ? messages.non_connecte
        : 'Le serveur des salons a répondu une erreur (' +
          (r ? r.status : '?') + '). Réessaie dans un instant.'));
    e.statut = r ? r.status : 0;
    return e;
  };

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
    if (!disponible()) throw repliSupabase('non-configure');
    let r;
    // Timeout franc : un Worker qui ne répond pas du tout = réseau
    // mort, seul cas (avec l'échec fetch) qui autorise le repli.
    const controleur = typeof AbortController !== 'undefined'
      ? new AbortController() : null;
    const minuteur = controleur
      ? setTimeout(() => controleur.abort(), 10000) : null;
    try {
      r = await fetch(base() + chemin, { ...options,
        signal: controleur ? controleur.signal : undefined,
        headers: { 'content-type': 'application/json',
          authorization: 'Bearer ' + (ctx && ctx.jeton || ''),
          ...(options.headers || {}) } });
    } catch { throw repliSupabase('reseau'); }
    finally { if (minuteur) clearTimeout(minuteur); }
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
      if (!r.ok || !data || !data.code) throw erreurWorker(r, data);
      try {
        await ouvrirEntree(data.code, { pseudo: args.p_pseudo,
          jeton: ctx.jeton, id: ctx.uid });
      } catch (e) {
        // Le salon Cloudflare EXISTE : ne surtout pas créer un
        // second salon Supabase en silence, les joueurs se
        // sépareraient. On dit le code, l'hôte peut réessayer.
        throw new Error('Salon créé (' + data.code +
          ') mais connexion impossible pour le moment. ' +
          'Réessaie de le rejoindre avec ce code.');
      }
      return { room_id: PREFIXE_CF + data.code, code: data.code };
    }
    if (nom === 'qiduel_join_room') {
      const code = String(args.p_code || '').trim().toUpperCase();
      const { r, data } = await appelWorker('/salons/' + encodeURIComponent(code), ctx);
      if (r.status === 404) throw repliSupabase('ancien-code'); // ancien code Supabase
      /* Depuis v1.0.41 (salons privés), sonder l'état d'un salon dont
         on n'est pas encore membre répond 403 pas_membre : c'est la
         preuve que le salon Cloudflare existe, pas un échec. Le
         traiter comme un échec envoyait tout le monde en repli
         Supabase -> « Salon introuvable » pour tous les salons. */
      const salonExiste = r.ok ||
        (r.status === 403 && data && data.erreur === 'pas_membre');
      if (!salonExiste) throw erreurWorker(r, data);
      await ouvrirEntree(code, { pseudo: args.p_pseudo,
        jeton: ctx.jeton, id: ctx.uid });
      return { room_id: PREFIXE_CF + code, code };
    }
    if (nom === 'qiduel_public_rooms') {
      const { r, data } = await appelWorker('/publics', ctx);
      if (!r.ok || !Array.isArray(data)) throw erreurWorker(r, data);
      return data;
    }
    if (nom === 'qiduel_enqueue_matchmaking') {
      const moteur = moteurPour(args.p_game, args.p_variant);
      const { r, data } = await appelWorker('/matchmaking', ctx, { method: 'POST',
        body: JSON.stringify({ pseudo: args.p_pseudo, jeuId: moteur,
          gameId: args.p_game, variante: args.p_variant || '',
          difficulte: args.p_difficulty, wanted: args.p_wanted }) });
      if (!r.ok || !data) throw erreurWorker(r, data);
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
      default: throw erreurCF('action_inconnue');
    }
  }


  /* ============================================================
     Spark EN LIGNE : le bot comme vrai invité du salon.
     ------------------------------------------------------------
     Principe : depuis le téléphone de l'hôte, Spark ouvre SA
     propre connexion au salon (identité invitée forcée via
     /invite, jamais le compte de l'hôte, son propre WebSocket,
     reconnexion héritée de connecter()). Le serveur le traite
     comme n'importe quel joueur : il ne reçoit que SA vue
     filtrée (secrets des autres jamais exposés) et envoie les
     mêmes actions valides qu'un humain. Aucune triche : quand
     la bonne réponse n'est pas dans sa vue, il répond depuis
     les banques publiques du jeu déjà chargées côté client
     (mini-jeux20) ou avec la précision de son niveau
     (Dieu quasi parfait et éclair, Normal plus lent et fautif).

     API publique : window.EMOVIE_SUPERI_ONLINE
       ajouterAuSalon(code, { niveau, pseudo }) -> Promise<bot>
       retirer(code) / actif(code) / niveauDe(code)
       changerNiveau(code, niveau)
       boutonHtml(code) : bouton + choix de niveau à coller
         dans n'importe quel lobby (délégation de clic globale,
         rien d'autre à brancher). Un seul bot par salon.
     Déjà branché dans les lobbies pilote Duel Éclair et
     ouvrirJeuCF (Imposteur, Bracket, Esprit, Connaissance) et
     dans imposteur-online.js. Les autres lobbies (catalogue,
     soirée Compose/Duel/Mission3/Parfait/générique, salons
     génériques) n'ont qu'à insérer boutonHtml(code) côté hôte.
     ============================================================ */
  const botsSuperi = new Map(); // code|bot -> bot (Spark et/ou Werd)
  const cleBotSalon = (code, botId) =>
    String(code || '').trim().toUpperCase() + '|' +
    (botId === 'werd' ? 'werd' : 'spark');
  const botDuSalon = (code, botId) =>
    botsSuperi.get(cleBotSalon(code, botId));

  const botApi = () => (typeof window !== 'undefined'
    ? window.EMOVIE_BOT_SUPERI
    : (typeof globalThis !== 'undefined'
      ? globalThis.EMOVIE_BOT_SUPERI : null)) || null;
  /* Repli si bot-superi.js n'est pas encore chargé : mêmes ordres
     de grandeur que ses niveaux, le bot reste jouable. */
  const NIVEAUX_REPLI = {
    normal: { id: 'normal', nom: 'Normal', icone: '🟢', precision: 0.68,
      delaiMin: 1100, delaiMax: 2400, erreurEstimation: 0.30 },
    expert: { id: 'expert', nom: 'Expert', icone: '🟠', precision: 0.88,
      delaiMin: 800, delaiMax: 1700, erreurEstimation: 0.10 },
    dieu: { id: 'dieu', nom: 'Dieu', icone: '👑', precision: 0.98,
      delaiMin: 500, delaiMax: 1200, erreurEstimation: 0.03 },
  };
  const niveauSuperi = (id) => {
    const B = botApi();
    return (B && B.NIVEAUX && B.NIVEAUX[id]) || NIVEAUX_REPLI[id] ||
      NIVEAUX_REPLI.normal;
  };
  const niveauChoisi = () => {
    const B = botApi();
    try {
      const n = B && B.choixNiveau && B.choixNiveau();
      if (n && NIVEAUX_REPLI[n]) return n;
    } catch (e) { /* défaut */ }
    return 'normal';
  };
  const saitSuperi = (niveau, rng, contexte) => {
    const B = botApi();
    if (B && B.sait) return B.sait(niveau, rng, contexte);
    return rng() < niveauSuperi(niveau).precision;
  };
  const delaiSuperi = (niveau, rng) => {
    const B = botApi();
    if (B && B.delai) return B.delai(niveau, rng);
    const n = niveauSuperi(niveau);
    return Math.round(n.delaiMin + rng() * (n.delaiMax - n.delaiMin));
  };
  const estimerSuperi = (niveau, valeur, rng, contexte) => {
    const B = botApi();
    if (B && B.estimer) return B.estimer(niveau, valeur, rng, contexte);
    const ecart = (rng() * 2 - 1) * niveauSuperi(niveau).erreurEstimation;
    const v = valeur * (1 + ecart);
    return Math.abs(valeur) >= 100 ? Math.round(v)
      : Math.round(v * 10) / 10;
  };
  const meilleurSuperi = (niveau, options, scoreFn, rng) => {
    const B = botApi();
    if (B && B.meilleur) return B.meilleur(niveau, options, scoreFn, rng);
    if (!options.length) return null;
    const notes = options.map((o, i) => ({ o, sc: scoreFn(o, i) || 0 }))
      .sort((a, b) => b.sc - a.sc);
    return saitSuperi(niveau, rng) ? notes[0].o
      : notes[Math.floor(rng() * notes.length)].o;
  };
  const auHasard = (liste, rng) => (liste && liste.length
    ? liste[Math.floor(rng() * liste.length)] : null);

  /* ---------- Connaissance publique côté client ----------
     Banques déjà chargées pour les jeux locaux (mini-jeux20) :
     questions/réponses, capitales, estimations, événements,
     lieux, cibles à indices, familles, catégories de bombe.
     Rien n'est inventé : sans correspondance, le bot joue à sa
     précision (choix plausible), comme un joueur qui hésite. */
  const normSuperi = (s) => String(s ?? '').toLowerCase()
    .normalize('NFD').replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9]+/g, ' ').trim();
  let banqueSuperi = null;
  function banquesSuperi() {
    const T = (typeof window !== 'undefined'
      ? window.EMOVIE_MINIJEUX20
      : (typeof globalThis !== 'undefined'
        ? globalThis.EMOVIE_MINIJEUX20 : null));
    const test = T && T._test;
    if (!test) return null;
    if (banqueSuperi && banqueSuperi.source === test)
      return banqueSuperi;
    const b = { source: test, quiz: new Map(), capitales: new Map(),
      estimations: [], evenements: new Map(), lieux: new Map(),
      faitsVrais: new Set(), cibles: [], familles: new Map(),
      bombes: [], duelsChiffres: test.DUELS_CHIFFRES || [],
      motsInterdits: new Map() };
    for (const nom of ['QUIZ_CG', 'QUIZ_FOOT', 'QUIZ_LABO'])
      for (const e of test[nom] || [])
        if (e && e[1] && e[1][e[2]] != null)
          b.quiz.set(normSuperi(e[0]), e[1][e[2]]);
    for (const e of test.CAPITALES || []) {
      b.capitales.set(normSuperi(e[0]), e[1]);
      b.capitales.set(normSuperi(e[1]), e[0]);
    }
    b.estimations = (test.ESTIMATIONS || [])
      .map((e) => ({ cle: normSuperi(e[0]), valeur: e[1] }));
    for (const e of test.EVENEMENTS || [])
      b.evenements.set(normSuperi(e[0]), e[1]);
    for (const e of test.LIEUX || [])
      b.lieux.set(normSuperi(e[0]), { lat: e[1], lon: e[2] });
    for (const e of test.FAITS || []) b.faitsVrais.add(normSuperi(e[0]));
    for (const nom of ['CIBLE_ACTUELS', 'CIBLE_LEGENDES', 'CIBLE_ANIME',
        'CIBLE_FILM', 'PERSONNAGES', 'MOTS_MYSTERE', 'LIEUX_MYSTERE'])
      for (const e of test[nom] || [])
        if (e && e[1]) b.cibles.push({ nom: e[0],
          indices: e[1].map(normSuperi), indicesOrig: e[1] });
    for (const e of test.ANIMAUX || [])
      b.familles.set(normSuperi(e[0]), e[1]);
    for (const jeu of [...(test.INTRUS || []),
        ...(test.INTRUS_SAVANT || [])])
      for (const famille of jeu || [])
        for (const x of famille || [])
          if (!b.familles.has(normSuperi(x)))
            b.familles.set(normSuperi(x), famille.join('|'));
    for (const nom of ['BOMBES', 'BOMBES_CG'])
      for (const e of test[nom] || [])
        b.bombes.push({ categorie: normSuperi(e[0]), mots: e[1] || [] });
    for (const nom of ['MOTS_INTERDITS', 'MOTS_INTERDITS_SAVANT'])
      for (const e of test[nom] || [])
        if (e) b.motsInterdits.set(normSuperi(e[0]), e[1] || []);
    banqueSuperi = b;
    return b;
  }
  /* Réponse connue pour une question texte, ou null. */
  function reponseConnue(question) {
    const b = banquesSuperi();
    if (!b || !question) return null;
    const q = normSuperi(question);
    if (b.quiz.has(q)) return b.quiz.get(q);
    for (const [cle, rep] of b.quiz)
      if (cle.length > 12 && (q.includes(cle) || cle.includes(q)))
        return rep;
    const cap = q.match(/capitale (?:de|du|des|d) ?(.+?)(?: \?|$)/);
    if (cap) {
      const pays = cap[1].trim()
        .replace(/^(la|le|les|l) /, '');
      if (b.capitales.has(pays)) return b.capitales.get(pays);
    }
    return null;
  }
  function estimationConnue(question) {
    const b = banquesSuperi();
    if (!b || !question) return null;
    const q = normSuperi(question);
    let best = null, bestScore = 0;
    for (const e of b.estimations) {
      const mots = e.cle.split(' ').filter((m) => m.length > 3);
      const score = mots.filter((m) => q.includes(m)).length;
      if (score > bestScore && score >= Math.min(2, mots.length)) {
        best = e.valeur; bestScore = score;
      }
    }
    if (best != null) return best;
    for (const [cle, annee] of b.evenements)
      if (q.includes(cle)) return annee;
    return null;
  }
  /* Cible à indices : meilleur recouvrement d'indices connus. */
  function cibleConnue(indices) {
    const b = banquesSuperi();
    if (!b || !indices || !indices.length) return null;
    const vus = indices.map(normSuperi);
    let best = null, bestScore = 0;
    for (const c of b.cibles) {
      const score = vus.filter((v) => c.indices.includes(v)).length;
      if (score > bestScore) { best = c.nom; bestScore = score; }
    }
    return bestScore >= 1 ? best : null;
  }
  function motBombe(categorie, dejaDits) {
    const b = banquesSuperi();
    const dits = new Set((dejaDits || []).map(normSuperi));
    if (b && categorie) {
      const c = normSuperi(categorie);
      const entree = b.bombes.find((x) => x.categorie === c ||
        c.includes(x.categorie) || x.categorie.includes(c));
      if (entree) {
        const libre = entree.mots.find((m) => !dits.has(normSuperi(m)));
        if (libre) return libre;
      }
    }
    const secours = ['lion', 'paris', 'rouge', 'pomme', 'chien',
      'football', 'guitare', 'soleil', 'maison', 'voiture'];
    return secours.find((m) => !dits.has(m)) || 'lion';
  }
  /* Choisir un index de QCM : réponse connue si elle est dans les
     choix (avec fautes selon le niveau), sinon choix plausible
     pondéré par la précision — jamais la réponse serveur. */
  function choixQcm(niveau, question, choix, rng, contexte) {
    const labels = (choix || []).map((c) => String(
      c && typeof c === 'object' ? (c.label ?? c.nom ?? c.id ?? '') : c));
    if (!labels.length) return 0;
    const connue = reponseConnue(question);
    let bon = -1;
    if (connue != null)
      bon = labels.findIndex((l) => normSuperi(l) === normSuperi(connue));
    if (bon < 0) {
      /* Affirmation vraie/fausse connue (banque FAITS). */
      const b = banquesSuperi();
      if (b) bon = labels.findIndex((l) =>
        b.faitsVrais.has(normSuperi(l)));
    }
    if (bon >= 0) {
      const B = botApi();
      if (B && B.cerveau) {
        /* Croyance stable par salon+question : sûr / hésite entre
           la bonne réponse et un piège fixe / ignore. */
        const cr = B.cerveau.croire(niveau, {
          graine: (contexte && contexte.graine) || 'salon-bot',
          cle: question, nbOptions: labels.length, indexCorrect: bon });
        return B.cerveau.repondre(cr, rng).choix;
      }
      if (saitSuperi(niveau, rng)) return bon;
      const faux = labels.map((_, i) => i).filter((i) => i !== bon);
      return auHasard(faux, rng) ?? bon;
    }
    /* Inconnu : Dieu « sait » presque toujours — on simule cette
       connaissance par un choix uniforme mais biaisé par des
       indices de surface (longueur médiane, ni extrême), avec la
       précision du niveau comme probabilité de viser juste. Le
       tirage reste honnête : sans banque, pas de certitude. */
    if (!saitSuperi(niveau, rng,
        { graine: (contexte && contexte.graine) || 'salon-bot',
          cle: question }))
      return Math.floor(rng() * labels.length);
    const longueurs = labels.map((l) => l.length);
    const mediane = [...longueurs].sort((x, y) => x - y)
      [Math.floor(longueurs.length / 2)];
    const plausibles = labels.map((l, i) => ({ i,
      sc: -Math.abs(l.length - mediane) + rng() * 4 }));
    plausibles.sort((x, y) => y.sc - x.sc);
    return plausibles[0].i;
  }
  /* Estimation numérique : valeur connue ± erreur du niveau,
     sinon ordre de grandeur déduit de la question/bornes. */
  function choixNombre(niveau, question, bornes, rng) {
    const connue = estimationConnue(question);
    if (connue != null) return estimerSuperi(niveau, connue, rng);
    const min = bornes && bornes.min != null ? Number(bornes.min) : null;
    const max = bornes && bornes.max != null ? Number(bornes.max) : null;
    if (min != null && max != null && max > min) {
      const centre = min + (max - min) * (0.35 + rng() * 0.3);
      return Math.round(estimerSuperi(niveau, centre, rng));
    }
    const q = normSuperi(question || '');
    if (/annee|en quel|quand/.test(q))
      return Math.round(estimerSuperi(niveau, 1950 + rng() * 60, rng));
    if (/pourcentage|pour cent|%/.test(q))
      return Math.max(0, Math.min(100,
        Math.round(estimerSuperi(niveau, 50, rng))));
    return Math.max(0, Math.round(estimerSuperi(niveau, 100, rng)));
  }

  /* ---------- Décision : un état filtré -> une action valide ----------
     Fonction pure (testable sans réseau) : salon = vue du bot,
     monId = id du bot, memo = mémoire du bot entre états.
     Retourne { msg, cle, delaiMs } ou null si ce n'est pas au
     bot d'agir. `cle` identifie le contexte de décision : tant
     qu'elle ne change pas, le bot n'agit qu'une fois. */
  const empreinte = (x) => {
    const s = JSON.stringify(x ?? null);
    let h = 5381;
    for (let i = 0; i < s.length; i++)
      h = ((h << 5) + h + s.charCodeAt(i)) | 0;
    return (h >>> 0).toString(36) + ':' + s.length;
  };
  const nombreDe = (x) => {
    if (typeof x === 'number' && Number.isFinite(x)) return x;
    const m = String(x ?? '').replace(',', '.').match(/-?\d+(\.\d+)?/);
    return m ? Number(m[0]) : null;
  };
  /* Notoriété approximative pour les votes de goût (Bracket,
     Parfait culture) : noms très connus d'abord, sinon longueur. */
  const STARS_SUPERI = ['messi', 'ronaldo', 'mbappe', 'haaland',
    'neymar', 'zidane', 'pele', 'maradona', 'ronaldinho', 'salah',
    'kane', 'bellingham', 'yamal', 'vinicius', 'lewandowski',
    'batman', 'spider-man', 'harry potter', 'goku', 'naruto',
    'luffy', 'titanic', 'avatar', 'joker', 'iron man', 'superman',
    'beyonce', 'shakira', 'michael jackson', 'bob marley',
    'real madrid', 'barca', 'barcelone', 'psg', 'liverpool',
    'manchester', 'france', 'bresil', 'argentine', 'haiti'];
  const notoriete = (nom) => {
    const n = normSuperi(nom);
    const i = STARS_SUPERI.findIndex((s) => n.includes(s));
    return (i >= 0 ? 100 - i : 30) + Math.min(10, n.length / 3);
  };

  function deciderSuperi(salon, monId, niveau, rng, memo) {
    const moi0 = salon && (salon.joueurs || [])
      .find((j) => j.id === monId);
    const B0 = botApi();
    if (B0 && B0.avecBot && moi0)
      return B0.avecBot(moi0.pseudo, () =>
        deciderSuperiInterne(salon, monId, niveau, rng, memo));
    return deciderSuperiInterne(salon, monId, niveau, rng, memo);
  }
  function deciderSuperiInterne(salon, monId, niveau, rng, memo) {
    if (!salon || !monId) return null;
    memo = memo || {};
    const joueurs = salon.joueurs || [];
    const moi = joueurs.find((j) => j.id === monId);
    if (!moi) return null;
    const p = salon.partie || salon.jeu || null;
    const jeuId = salon.jeuId || salon.gameId || '';
    const delai = () => delaiSuperi(niveau, rng);
    const sait = () => saitSuperi(niveau, rng);
    const action = (msg, cle, delaiMs) =>
      ({ msg, cle, delaiMs: delaiMs ?? delai() });

    /* Lobby / configuration : prêt, et lancement si le bot a
       hérité du rôle d'hôte dans un moteur sans config à part. */
    const phase = p && p.phase;
    if (salon.statut === 'lobby' || !p ||
        ['attente', 'configuration', 'aucune'].includes(phase)) {
      if (!moi.pret && salon.hoteId !== monId)
        return action({ type: 'pret', pret: true },
          'pret|' + salon.code, 250 + rng() * 350);
      if (salon.hoteId === monId &&
          ['pilote-quiz', 'foot-imposteur', 'bracket-debat',
            'esprit', 'connaissance', 'five-roulette'].includes(jeuId)) {
        const presents = joueurs.filter((j) => j.connecte !== false);
        const min = jeuId === 'foot-imposteur' ? 3 : 2;
        if (presents.length >= min &&
            presents.every((j) => j.pret || j.id === monId))
          return action({ type: 'lancer' },
            'lancer|' + salon.code + '|' + presents.length, 700);
      }
      if (!p || salon.statut === 'lobby') return null;
    }
    if (!p) return null;

    /* --- Duel Éclair (pilote) --- */
    if (p.phase === 'question' && p.question &&
        Array.isArray(p.question.choix) && Array.isArray(p.aRepondu)) {
      if (p.aRepondu.includes(monId)) return null;
      const choix = choixQcm(niveau, p.question.texte,
        p.question.choix, rng,
        { graine: (salon.code || 'salon') + '|' + monId });
      const B = botApi();
      let d = B && B.cerveau ? B.cerveau.delaiReflexion(niveau, {
        caracteres: String(p.question.texte || '').length +
          p.question.choix.join(' ').length, maxMs: 9000, rng })
        : delai();
      if (p.finA) d = Math.min(d,
        Math.max(150, p.finA - Date.now() - 700));
      return action({ type: 'repondre', choix },
        'pilote|' + p.manche + '|' + normSuperi(p.question.texte), d);
    }

    /* --- Bracket débat --- */
    if (p.phase === 'duel' && Array.isArray(p.noms) && p.noms.length) {
      if (p.monVote !== null && p.monVote !== undefined) return null;
      if ((p.aVote || []).includes(monId)) return null;
      const B = botApi();
      const gout = niveau === 'dieu' ? 4 : niveau === 'expert' ? 8 : 16;
      const gagnant = meilleurSuperi(niveau,
        p.noms.map((nom, i) => ({ i, nom })),
        (x) => notoriete(x.nom) + (B && B.cerveau
          ? B.cerveau.tirage((salon.code || 'salon') + '|' + monId,
              x.nom, 'gout') * gout : 0), rng);
      return action({ type: 'voter-bracket', choix: gagnant.i },
        'bracket|' + p.niveau + '|' + p.duel + '|' +
        p.noms.join('/'));
    }

    /* --- Imposteur (CF direct et via adaptateur) --- */
    if (jeuId === 'foot-imposteur' || p.monSecret !== undefined) {
      const secret = p.monSecret || {};
      const vivants = (p.vivants || []).map((x) =>
        x && typeof x === 'object' ? x.id : x);
      const jeVis = !vivants.length || vivants.includes(monId);
      const base = 'imposteur|' + p.manche + '|' + (p.tour || 1) + '|';
      if (p.phase === 'secret' && !(p.aVu || []).includes(monId))
        return action({ type: 'vu' }, base + 'secret',
          400 + rng() * 600);
      if (p.phase === 'indices' && jeVis &&
          !(p.aIndice || []).includes(monId)) {
        let texte;
        if (!secret.imposteur && secret.sujet) {
          const b = banquesSuperi();
          const cible = b && b.cibles.find((c) =>
            normSuperi(c.nom) === normSuperi(secret.sujet));
          const indices = cible
            ? (cible.indicesOrig || cible.indices).filter((i) =>
              !normSuperi(i).includes(
                normSuperi(secret.sujet).split(' ')[0]))
            : [];
          /* Indice progressif comme un humain : vague au premier
             tour, plus précis ensuite ; Dieu vise juste plus tôt. */
          const rang = Math.max(0, Math.min(indices.length - 1,
            (p.tour || 1) - 1 + (niveau === 'dieu' ? 1 : 0)));
          texte = indices.length && sait()
            ? indices[rang]
            : indiceImposteur(secret.categorie, secret.club, rng);
        } else {
          texte = indiceImposteur(secret.categorie, null, rng);
        }
        if (secret.sujet &&
            normSuperi(texte).includes(normSuperi(secret.sujet)))
          texte = indiceImposteur(secret.categorie, null, rng);
        return action({ type: 'indice', texte: texte.slice(0, 80) },
          base + 'indices');
      }
      if ((p.phase === 'vote' || p.phase === 'egalite') && jeVis &&
          !(p.aVote || []).includes(monId)) {
        const candidats = (p.phase === 'egalite' &&
            (p.candidatsEgalite || []).length
          ? p.candidatsEgalite.map((x) =>
              x && typeof x === 'object' ? x : { id: x })
          : joueurs).filter((j) => j.id !== monId &&
            (!vivants.length || vivants.includes(j.id)));
        const complices = new Set((secret.coImposteurs || [])
          .map((x) => normSuperi(
            x && typeof x === 'object' ? x.pseudo : x)));
        const cibles = candidats.filter((j) =>
          !complices.has(normSuperi(j.pseudo)));
        if (!cibles.length) return null;
        const indiceDe = (j) => (p.indices || [])
          .filter((i) => i.pseudo === j.pseudo)
          .map((i) => normSuperi(i.texte)).join(' ');
        /* Suspicion graduée du cerveau : lien avec le secret connu
           (civil), indice creux ou absent, copie d'un autre. */
        const B = botApi();
        let suspect = null;
        if (B && B.cerveau) {
          const indicesVote = [];
          cibles.forEach((j) => {
            const txt = indiceDe(j);
            indicesVote.push({ id: j.id,
              texte: txt || 'euh' });
          });
          const probas = B.cerveau.suspicions(indicesVote,
            !secret.imposteur && secret.sujet
              ? secret.sujet + ' ' + (secret.club || '') : '',
            [monId]);
          const cibleId = B.cerveau.voter(niveau, probas, rng);
          suspect = cibles.find((j) => String(j.id) === String(cibleId));
        }
        if (!suspect) suspect = meilleurSuperi(niveau, cibles, (j) => {
          const txt = indiceDe(j);
          let sc = rng() * 2;
          if (!txt) sc += 3;
          else if (txt.length < 12) sc += 2;
          return sc;
        }, rng);
        return action({ type: 'vote', cibleId: suspect.id },
          base + p.phase);
      }
      if (p.phase === 'derniere-chance' && secret.imposteur) {
        const elimines = (p.elimines || []).map((x) =>
          x && typeof x === 'object' ? x.id : x);
        const concerne = elimines.includes(monId) ||
          (p.dernierElimine &&
            p.dernierElimine.pseudo === moi.pseudo);
        if (!concerne) return null;
        const texte = devinetteImposteur(p, secret, niveau, rng);
        return action({ type: 'deviner', texte },
          base + 'derniere-chance');
      }
      if (salon.hoteId === monId &&
          ['discussion', 'elimination', 'revelation']
            .includes(p.phase))
        return action(p.phase === 'discussion'
          ? { type: 'ouvrir-vote' } : { type: 'continuer' },
          base + p.phase + '|hote', 1200);
      return null;
    }

    /* --- Le Joueur Parfait (état reconstructible seed+actions) --- */
    if (p.seed && Array.isArray(p.actions) &&
        Array.isArray(p.joueurs) && p.config) {
      return deciderParfait(p, moi, niveau, rng);
    }

    /* --- Five Roulette (duel, choix secret simultané) --- */
    if (jeuId === 'five-roulette' || p.jeu === 'five-roulette') {
      if (p.phase === 'revelation' && salon.hoteId === monId)
        return action({ type: 'jeu', action: 'suivante' },
          'five|suivante|' + p.manche + '|' + p.mancheMortSubite, 1400);
      if (!['choix', 'collision'].includes(p.phase)) return null;
      if (p.aChoisi && p.aChoisi[monId]) return null;
      const FR = typeof window !== 'undefined'
        ? window.EMOVIE_FIVE_ROULETTE : null;
      if (!FR || !FR.choisirBot) {
        /* Module pas encore chargé sur ce téléphone : on le charge,
           la prochaine évaluation (état ou erreur) décidera. */
        try {
          if (typeof window !== 'undefined' &&
              typeof window.chargerScripts === 'function' &&
              !memo.fiveChargement) {
            memo.fiveChargement = true;
            window.chargerScripts(['five-roulette.js'], () => {
              memo.fiveChargement = false;
            });
          }
        } catch (e) { /* le chrono serveur tranchera */ }
        return null;
      }
      /* Le bot ne lit que sa vue (combo + utilisés + brûlés) :
         jamais le choix secret de l'adversaire, absent de la vue. */
      let choix = null;
      const choisir = () => FR.choisirBot(p, niveau, rng);
      const B = botApi();
      choix = B && B.avecBot ? B.avecBot(moi.pseudo, choisir) : choisir();
      let d = delai();
      if (p.finA) d = Math.min(d, Math.max(200, p.finA - Date.now() - 700));
      return action(choix && choix !== 'passe'
        ? { type: 'jeu', action: 'choisir',
            actionClient: { joueurId: choix } }
        : { type: 'jeu', action: 'passer', actionClient: null },
        'five|' + p.manche + '|' + p.mancheMortSubite + '|' + p.phase +
        '|' + (p.brules || []).length, d);
    }

    /* --- Esprit / Connaissance (partie.etat) --- */
    if (p.etat && (jeuId === 'esprit' || jeuId === 'connaissance' ||
        p.jeu)) {
      if (p.phase === 'revelation' || p.phase === 'fin') {
        if (p.phase === 'revelation' && salon.hoteId === monId)
          return action({ type: 'jeu', action: 'suivante' },
            jeuId + '|suivante|' + p.manche, 1500);
        return null;
      }
      if (p.phase !== 'jeu') return null;
      if (jeuId === 'connaissance')
        return deciderConnaissance(salon, p, monId, niveau, rng, memo);
      const B = botApi();
      const e = p.etat;
      const attendus = e.attendus || p.attendus || [];
      const fait = e.fait || {};
      const acteur = acteurEsprit(salon, p);
      const aMoi = (attendus.length
        ? attendus.includes(monId) && !fait[monId]
        : acteur === monId);
      if (!aMoi || fait[monId]) return null;
      if (!B || !B.actionEsprit) return null;
      const vue = { ...p, joueurs };
      const act = B.actionEsprit(niveau, vue, monId, rng);
      if (!act) return null;
      return action({ type: 'jeu', action: 'action',
        actionClient: act },
        'esprit|' + p.jeu + '|' + p.manche + '|' +
        empreinte(e));
    }

    /* --- Catalogue 300 (moteur générique questions) --- */
    if (p.type_reponse || p.donnees_publiques) {
      return deciderCatalogue(salon, p, monId, niveau, rng, memo);
    }

    /* --- Compose (enchères / choix forcé) --- */
    if (p.enchere || p.paire ||
        (p.config && p.config.taille && p.joueurs)) {
      return deciderCompose(salon, p, monId, niveau, rng);
    }

    /* --- Mission3 (culture / XI) avant Duel (xi.cartes) --- */
    if (p.culture || (p.xi && (p.xi.propositions ||
        p.xi.mon_tour !== undefined))) {
      return deciderMission3(salon, p, monId, niveau, rng);
    }

    /* --- Duels XI aveugle / Rapproche-Zéro --- */
    if (p.zero || (p.xi && p.xi.cartes)) {
      return deciderDuel(salon, p, monId, niveau, rng);
    }

    /* --- Soirée générique (prompt) --- */
    if (p.prompt) {
      return deciderSoiree(salon, p, monId, niveau, rng, memo);
    }

    return null;
  }

  function indiceImposteur(categorie, club, rng) {
    const parCategorie = {
      football: ['Il joue au ballon rond au plus haut niveau.',
        'On le voit sur les terrains le week-end.',
        'Les supporters chantent son nom.'],
      films: ['On le voit sur grand écran.',
        'Son visage est connu des cinéphiles.'],
      anime: ['Il vit dans un monde dessiné.',
        'Les fans d’animés le connaissent bien.'],
      musique: ['On entend sa voix partout.',
        'Ses chansons passent à la radio.'],
      animaux: ['Il vit dans la nature, pas dans un salon.',
        'On le croise rarement en ville.'],
      nourriture: ['On le trouve dans une assiette.',
        'Il a un goût que tout le monde reconnaît.'],
      lieux: ['On peut y aller en voyage.',
        'C’est un endroit connu dans le monde entier.'],
      objets: ['On s’en sert dans la vie de tous les jours.',
        'Il tient dans une main, ou presque.'],
    };
    const liste = parCategorie[categorie] ||
      ['C’est très connu, presque évident.',
       'Pense à ce que tout le monde connaît.'];
    if (club && rng() < 0.5)
      return 'Son club actuel en dit long sur son niveau.';
    return auHasard(liste, rng);
  }
  function devinetteImposteur(p, secret, niveau, rng) {
    const b = banquesSuperi();
    const textes = (p.indices || []).map((i) => normSuperi(i.texte));
    if (b && textes.length) {
      let best = null, bestScore = 0;
      for (const c of b.cibles) {
        let score = 0;
        for (const t of textes)
          for (const mot of t.split(' ').filter((m) => m.length > 3))
            if (c.indices.some((i) => i.includes(mot))) score++;
        if (score > bestScore) { best = c.nom; bestScore = score; }
      }
      if (best && bestScore >= 2 && saitSuperi(niveau, rng))
        return best;
    }
    const fameux = {
      football: 'Kylian Mbappé', films: 'Batman',
      anime: 'Naruto', musique: 'Beyoncé', animaux: 'Lion',
      nourriture: 'Pizza', lieux: 'Paris', objets: 'Téléphone',
    };
    return fameux[secret.categorie] || 'Kylian Mbappé';
  }
  /* Qui doit agir dans l'Esprit (miroir du client esprit.js). */
  function acteurEsprit(salon, p) {
    const e = p.etat || {};
    const ids = (salon.joueurs || []).map((j) => j.id);
    if (e.attendus && e.attendus.length) {
      const restant = e.attendus.find((id) => !(e.fait || {})[id]);
      if (restant) return restant;
    }
    const role = (e.codeur && e.sousPhase === 'code') ? e.codeur
      : (e.decodeur && e.sousPhase === 'devine') ? e.decodeur
      : (e.defenseur && ['definition', 'defense']
          .includes(e.sousPhase)) ? e.defenseur
      : e.transformateur ? e.transformateur
      : (e.partageur && e.sousPhase === 'lots') ? e.partageur
      : (e.partageur && e.sousPhase === 'choix' && e.ordreChoix)
        ? e.ordreChoix.find((id) => (e.pris || {})[id] === undefined)
      : (e.avocat && e.sousPhase === 'reponses') ? e.avocat
      : e.passageDe ? e.passageDe
      : (e.acteur && e.sousPhase === 'jeu') ? e.acteur
      : (e.presentateur && e.sousPhase === 'ancre') ? e.presentateur
      : (e.cible && e.sousPhase === 'choix') ? e.cible
      : null;
    return role || ids[p.tour || 0];
  }

  /* --- Catalogue : type_reponse choix/nombre/nom/ordre/liste/
         paires/draft, réponse via jeu repondre {valeur, reponse}. */
  function deciderCatalogue(salon, p, monId, niveau, rng, memo) {
    const delai = () => delaiSuperi(niveau, rng);
    if (p.phase === 'revelation' && p.moi && p.moi.hote_ou_secours)
      return { msg: { type: 'jeu', action: 'suivante' },
        cle: 'catalogue|suivante|' + p.manche, delaiMs: 3000 };
    if (p.phase !== 'question') return null;
    if (p.moi && (p.moi.a_repondu || p.moi.participant === false))
      return null;
    const d = p.donnees_publiques || {};
    const cleBase = 'catalogue|' + (p.partie_no || 1) + '|' +
      p.manche + '|' + (p.indices_reveles || 0);
    /* M01 indices progressifs : Normal demande parfois un indice
       avant de répondre (moins de points, plus de chances). */
    if (p.moteur === 'M01' && p.indices_restants > 0 &&
        niveau === 'normal' && !reponseConnue(p.question) &&
        !cibleConnue(p.indices) && rng() < 0.6)
      return { msg: { type: 'jeu', action: 'indice' },
        cle: cleBase + '|indice', delaiMs: delai() };
    let valeur = null, reponse = null;
    const type = p.type_reponse;
    if (type === 'choix' || (!type && (p.choix || []).length)) {
      const elements = (d.elements && d.elements.length)
        ? d.elements
        : (p.choix || []).map((c) => ({ id: c, label: c }));
      if (!elements.length) return null;
      if (p.moteur === 'M03' ||
          elements.every((e) => ['vrai', 'faux']
            .includes(normSuperi(e.label)))) {
        const b = banquesSuperi();
        const vraiConnu = b &&
          b.faitsVrais.has(normSuperi(p.question));
        const idx = vraiConnu !== null && vraiConnu !== undefined &&
          b && [...b.faitsVrais].length
          ? elements.findIndex((e) =>
              normSuperi(e.label) === (vraiConnu ? 'vrai' : 'faux'))
          : choixQcm(niveau, p.question, elements, rng);
        valeur = String(elements[Math.max(0, idx)].id);
      } else {
        const idx = choixQcm(niveau, p.question, elements, rng);
        valeur = String(elements[idx].id);
      }
    } else if (type === 'nombre') {
      valeur = String(choixNombre(niveau, p.question,
        { min: d.min, max: d.max }, rng));
    } else if (type === 'nom') {
      valeur = reponseConnue(p.question) ||
        cibleConnue(p.indices || []) ||
        (d.categorie ? motBombe(d.categorie, []) : null) ||
        'Lionel Messi';
      if (!saitSuperi(niveau, rng) && niveau === 'normal' &&
          rng() < 0.3)
        valeur = motBombe(d.categorie || 'Des footballeurs', [valeur]);
    } else if (type === 'ordre') {
      const elements = d.elements || [];
      if (!elements.length) return null;
      const b = banquesSuperi();
      const cleTri = (e) => {
        const detail = nombreDe(e.detail);
        if (detail != null) return detail;
        if (b && b.evenements.has(normSuperi(e.label)))
          return b.evenements.get(normSuperi(e.label));
        return null;
      };
      const tries = [...elements].sort((x, y) => {
        const cx = cleTri(x), cy = cleTri(y);
        if (cx != null && cy != null) return cx - cy;
        return rng() - 0.5;
      });
      if (!saitSuperi(niveau, rng) && tries.length > 2) {
        const i = Math.floor(rng() * (tries.length - 1));
        [tries[i], tries[i + 1]] = [tries[i + 1], tries[i]];
      }
      reponse = tries.map((e) => e.id);
    } else if (type === 'liste') {
      const cible = d.taille || d.max_compte || 5;
      if (d.a_memoriser && d.a_memoriser.length)
        memo.listeCatalogue = d.a_memoriser.slice();
      let liste = (memo.listeCatalogue || []).slice(0, cible);
      if (!liste.length) {
        const b = banquesSuperi();
        const entree = b && d.categorie && b.bombes.find((x) =>
          normSuperi(d.categorie).includes(x.categorie) ||
          x.categorie.includes(normSuperi(d.categorie)));
        liste = entree ? entree.mots.slice(0, cible)
          : ['lion', 'paris', 'rouge', 'pomme', 'chien']
            .slice(0, cible);
      }
      if (niveau === 'normal')
        liste = liste.filter(() => rng() > 0.15);
      reponse = liste;
    } else if (type === 'paires') {
      const gauche = d.gauche || [], droite = [...(d.droite || [])];
      if (!gauche.length || !droite.length) return null;
      const b = banquesSuperi();
      const paires = {};
      for (const g of gauche) {
        const attendu = b && (b.capitales.get(normSuperi(g.label)) ||
          b.familles.get(normSuperi(g.label)));
        let idx = attendu != null
          ? droite.findIndex((x) =>
              normSuperi(x) === normSuperi(attendu))
          : -1;
        if (idx < 0 || !saitSuperi(niveau, rng))
          idx = Math.floor(rng() * droite.length);
        if (droite[idx] != null) {
          paires[g.id] = droite[idx];
          droite.splice(idx, 1);
        }
      }
      reponse = { paires };
    } else if (type === 'draft') {
      const pool = d.pool || [], taille = d.taille || 3;
      const budget = d.budget;
      if (!pool.length) return null;
      const notes = pool.map((e) => ({ e,
        sc: (nombreDe(e.valeur_jeu) ?? nombreDe(e.note) ??
          nombreDe(e.detail) ?? notoriete(e.label)) -
          (e.cout || 0) * 0.4 +
          rng() * (niveau === 'dieu' ? 2 : niveau === 'expert'
            ? 8 : 18) })).sort((x, y) => y.sc - x.sc);
      const choix = [];
      let cout = 0;
      for (const { e } of notes) {
        if (choix.length >= taille) break;
        const placesApres = taille - choix.length - 1;
        const moinsChers = pool.filter((x) =>
          x.id !== e.id && !choix.includes(x.id))
          .map((x) => x.cout || 0).sort((x, y) => x - y)
          .slice(0, placesApres)
          .reduce((s, c) => s + c, 0);
        if (budget != null &&
            cout + (e.cout || 0) + moinsChers > budget) continue;
        choix.push(e.id); cout += e.cout || 0;
      }
      if (choix.length < taille) {
        for (const e of [...pool].sort((x, y) =>
            (x.cout || 0) - (y.cout || 0))) {
          if (choix.length >= taille) break;
          if (!choix.includes(e.id)) choix.push(e.id);
        }
      }
      reponse = { choix };
    } else {
      return null;
    }
    let dms = delai();
    if (p.deadline_ms)
      dms = Math.min(dms, Math.max(150,
        p.deadline_ms - Date.now() - 700));
    return { msg: { type: 'jeu', action: 'repondre',
        valeur, reponse },
      cle: cleBase + '|' + type, delaiMs: dms };
  }

  /* --- Compose : enchères libres / choix forcé. --- */
  function indexMoiPartie(salon, p, monId) {
    const joueurs = p.joueurs || [];
    const parId = joueurs.findIndex((j) =>
      String(j.id || j.user_id) === String(monId) || j.moi === true);
    if (parId >= 0)
      return joueurs[parId].index != null
        ? joueurs[parId].index : parId;
    return (salon.joueurs || []).findIndex((j) => j.id === monId);
  }
  const indexRef = (ref, joueurs) => {
    if (ref == null) return null;
    if (typeof ref === 'number') return ref;
    const j = (joueurs || []).find((x) =>
      String(x.id || x.user_id) === String(ref));
    if (j) return j.index != null ? j.index : joueurs.indexOf(j);
    const n = Number(ref);
    return Number.isFinite(n) ? n : null;
  };
  function envieEntite(entite, posteCible) {
    if (!entite) return 0.5;
    const note = nombreDe(entite.valeur) ?? nombreDe(entite.noteJeu) ??
      nombreDe(entite.note_jeu) ?? nombreDe(entite.niveau) ??
      nombreDe(entite.detail);
    let envie = note != null
      ? Math.max(0.1, Math.min(1, note > 20 ? note / 100 : note / 10))
      : 0.35 + notoriete(entite.label || entite.nom || '') / 200;
    const poste = normSuperi(entite.poste || entite.posteLabel ||
      entite.poste_label || '');
    const cible = normSuperi(
      posteCible && typeof posteCible === 'object'
        ? (posteCible.label || posteCible.poste || '') : posteCible);
    if (cible && poste)
      envie += poste.includes(cible) || cible.includes(poste)
        ? 0.15 : -0.1;
    return Math.max(0.05, Math.min(1, envie));
  }
  function deciderCompose(salon, p, monId, niveau, rng) {
    const cfg = p.config || {};
    const taille = cfg.taille || 5;
    const budget = cfg.budget || 500;
    const monIndex = indexMoiPartie(salon, p, monId);
    const joueursP = p.joueurs || [];
    const moiP = joueursP.find((j) =>
      (j.index != null ? j.index : joueursP.indexOf(j)) === monIndex) ||
      {};
    const compMoi = (moiP.composition || []).length;
    const depense = moiP.depense || 0;
    const restant = budget - depense;
    const jokers = moiP.jokers_restants != null
      ? moiP.jokers_restants : 1;
    const agir = (actionClient, cle, delaiMs) => ({
      msg: { type: 'jeu', action: 'agir',
        actionClient: { action_id: nouvelActionId(),
          ...actionClient } },
      cle, delaiMs: delaiMs ?? delaiSuperi(niveau, rng) });
    if (p.phase === 'vente' || p.phase === 'revelation' ||
        p.phase === 'revelation-force') {
      const ref = p.vente || p.revelation || {};
      return agir({ type: 'continuer' },
        'compose|continuer|' + p.phase + '|' + (p.tour || 0) + '|' +
        empreinte(ref), 3800 + rng() * 1200);
    }
    if (p.phase === 'choix-force' && p.paire) {
      if (indexRef(p.paire.designe, joueursP) !== monIndex)
        return null;
      const envie = envieEntite(p.paire.premier, p.paire.poste_cible);
      const cle = 'compose|choix-force|' + (p.tour || 0) + '|' +
        empreinte(p.paire.premier);
      if (envie < 0.3 && jokers > 0 && compMoi < taille - 1 &&
          saitSuperi(niveau, rng))
        return agir({ type: 'joker' }, cle);
      const prendrePremier = envie >= 0.55 ||
        (envie >= 0.4 && saitSuperi(niveau, rng));
      return agir({ type: 'choix',
        choix: prendrePremier ? 'premier' : 'mystere' }, cle);
    }
    if (p.phase !== 'enchere' || !p.enchere) return null;
    const c = p.enchere;
    if (indexRef(c.repondant, joueursP) !== monIndex) return null;
    const envie = envieEntite(c.entite, c.poste_cible);
    const places = Math.max(1, taille - compMoi);
    const reserve = (places - 1) * Math.max(5, budget / taille * 0.1);
    const plafond = Math.max(0, restant - reserve);
    const prixCible = Math.round(plafond *
      (0.1 + 0.6 * envie) *
      (niveau === 'dieu' ? 1 : niveau === 'expert' ? 0.9 : 0.75));
    const cle = 'compose|enchere|' + (p.tour || 0) + '|' +
      empreinte(c.entite) + '|' + c.prix + '|' + c.meneur;
    const plein = compMoi >= taille;
    if (c.prix != null && c.prix < 0) {
      /* Offre négative : on me paie pour prendre. J'accepte sauf
         entité vraiment faible et joker disponible. */
      if (envie < 0.25 && jokers > 0 && !plein &&
          saitSuperi(niveau, rng))
        return agir({ type: 'joker' }, cle);
      if (envie < 0.35 && !plein && c.prix > -25 &&
          rng() < 0.5)
        return agir({ type: 'prix', prix: c.prix - 5 }, cle);
      return agir({ type: 'accepter' }, cle);
    }
    if (plein) {
      if (c.prix != null) return agir({ type: 'accepter' }, cle);
      return agir({ type: jokers > 0 ? 'joker' : 'prix',
        ...(jokers > 0 ? {} : { prix: 0 }) }, cle);
    }
    if (c.prix == null) {
      if (envie < 0.28 && jokers > 0 && places > 1 &&
          saitSuperi(niveau, rng))
        return agir({ type: 'joker' }, cle);
      const ouverture = Math.max(-Math.round(restant * 0.2),
        Math.min(plafond, Math.round(prixCible * 0.45)));
      return agir({ type: 'prix', prix: ouverture }, cle);
    }
    if (indexRef(c.meneur, joueursP) === monIndex)
      return agir({ type: 'accepter' }, cle);
    if (c.prix < prixCible) {
      const pas = niveau === 'dieu' ? 1
        : Math.max(1, Math.round((prixCible - c.prix) / 4));
      return agir({ type: 'prix',
        prix: Math.min(prixCible, c.prix + pas,
          Math.max(c.prix + 1, plafond)) }, cle);
    }
    return agir({ type: 'accepter' }, cle);
  }

  /* --- Duels XI / Zéro --- */
  function deciderDuel(salon, p, monId, niveau, rng) {
    const agir = (actionClient, cle, delaiMs) => ({
      msg: { type: 'jeu', action: 'agir',
        actionClient: { action_id: nouvelActionId(),
          ...actionClient } },
      cle, delaiMs: delaiMs ?? delaiSuperi(niveau, rng) });
    if (p.phase === 'revelation')
      return agir({ type: 'continuer' },
        'duel|continuer|' + (p.tour || 0) + '|' + (p.manche || 0),
        3500 + rng() * 1000);
    if (p.phase === 'choix' && p.xi) {
      const xi = p.xi;
      if (xi.j_ai_choisi) return null;
      const cartes = (xi.cartes || []).map((c, i) => ({ c, i }))
        .filter(({ i }) => i !== xi.carte_prise);
      if (!cartes.length) return null;
      const budgetRestant = xi.budget_restant != null
        ? Number(xi.budget_restant) : null;
      const reserve = xi.reserve || 0;
      const choix = meilleurSuperi(niveau, cartes, ({ c }) => {
        const valeur = nombreDe(c.valeur) || 0;
        let sc = valeur;
        if (c.abordable === false) sc -= 1000;
        if (budgetRestant != null &&
            valeur > budgetRestant - reserve) sc -= 500;
        return sc;
      }, rng);
      return agir({ type: 'choix', choix: choix.i },
        'duel|xi|' + (p.tour || 0) + '|' + (p.manche || 0));
    }
    if (p.phase === 'reponse' && p.zero) {
      if (p.zero.j_ai_repondu) return null;
      return agir({ type: 'reponse',
        valeur: Math.max(0, choixNombre(niveau,
          p.zero.question, null, rng)) },
        'duel|zero|' + (p.tour || 0) + '|' + (p.manche || 0));
    }
    return null;
  }

  /* --- Mission3 culture / XI --- */
  function deciderMission3(salon, p, monId, niveau, rng) {
    const agir = (actionClient, cle, delaiMs) => ({
      msg: { type: 'jeu', action: 'agir',
        actionClient: { action_id: nouvelActionId(),
          ...actionClient } },
      cle, delaiMs: delaiMs ?? delaiSuperi(niveau, rng) });
    const culture = p.culture || {};
    if (p.phase === 'question') {
      if (culture.j_ai_repondu) return null;
      const cle = 'mission3|question|' + (p.tour || 0) + '|' +
        (culture.indices_vus || 0);
      if ((culture.indices_total || 0) > (culture.indices_vus || 0) &&
          niveau === 'normal' && !reponseConnue(culture.question) &&
          rng() < 0.5)
        return agir({ type: 'indice' }, cle + '|indice');
      if (culture.type === 'qcm' || culture.type === 'vrai-faux')
        return agir({ type: 'reponse',
          choix: choixQcm(niveau, culture.question,
            culture.choix || [], rng) }, cle);
      if (culture.type === 'nombre')
        return agir({ type: 'reponse',
          valeur: choixNombre(niveau, culture.question, null, rng) },
          cle);
      return agir({ type: 'reponse',
        texte: reponseConnue(culture.question) ||
          cibleConnue(culture.indices || []) || 'Real Madrid' }, cle);
    }
    if (p.phase === 'revelation') {
      const prets = culture.prets || {};
      if (prets[monId]) return null;
      return agir({ type: 'continuer' },
        'mission3|continuer|' + (p.tour || 0),
        2200 + rng() * 800);
    }
    if (p.phase === 'tour' && p.xi) {
      const xi = p.xi;
      if (!xi.mon_tour &&
          String(xi.actif || '') !== String(monId)) return null;
      const props = (xi.propositions || [])
        .map((x, i) => ({ x, i }))
        .filter(({ x }) => x.abordable !== false);
      const cle = 'mission3|xi|' + (p.tour || 0);
      if (!props.length)
        return xi.secours_possible
          ? agir({ type: 'choix', choix: 0 }, cle) : null;
      const choix = meilleurSuperi(niveau, props, ({ x }) =>
        (nombreDe(x.note_jeu) || 0) * 3 +
        (nombreDe(x.valeur_jeu) || 0) +
        (nombreDe(x.titres) || 0) * 2 +
        (nombreDe(x.buts) || 0) * 0.05 -
        (nombreDe(x.prix) || 0) * 0.6 +
        notoriete(x.nom || '') * 0.2, rng);
      return agir({ type: 'choix',
        choix: choix.x.carte != null ? choix.x.carte : choix.i }, cle);
    }
    return null;
  }

  /* --- Joueur Parfait : reconstruction locale (seed + actions
         validées par le serveur, aucune info cachée : le pool
         est public et déterministe, comme pour l'écran humain). */
  function deciderParfait(p, moi, niveau, rng) {
    const P = (typeof window !== 'undefined'
      ? window.EMOVIE_PARFAIT
      : (typeof globalThis !== 'undefined'
        ? globalThis.EMOVIE_PARFAIT : null));
    if (!P || !P.creer) return null;
    const monIndex = p.joueurs.indexOf(moi.pseudo);
    if (monIndex < 0) return null;
    let s;
    try {
      s = P.creer({ joueurs: p.joueurs,
        variante: p.config.variante, univers: p.config.univers,
        seed: p.seed });
      for (const a of p.actions) {
        if (a.k === 'assign') P.assigner(s, a.joueur, a.c, a.e);
        else if (a.k === 'joker') P.joker(s, a.joueur);
        else if (a.k === 'vote')
          P.voterJoueur(s, a.joueur, a.c, a.g);
      }
    } catch (e) { return null; }
    const agir = (actionClient, cle) => ({
      msg: { type: 'jeu', action: 'agir', actionClient },
      cle, delaiMs: delaiSuperi(niveau, rng) });
    const cleBase = 'parfait|' + p.seed + '|' + p.actions.length;
    if (s.phase === 'vote') {
      const caseIdx = s.votesJoueurs[monIndex]
        .findIndex((v) => v === null);
      if (caseIdx < 0) return null;
      const a = s.cases[0][caseIdx], b = s.cases[1][caseIdx];
      const score = (e) => e
        ? (e.gen || notoriete(e.nom)) : 0;
      const ecart = score(a) - score(b);
      let gagnant = Math.abs(ecart) < 3 ? -1 : (ecart > 0 ? 0 : 1);
      if (!saitSuperi(niveau, rng) && gagnant >= 0)
        gagnant = 1 - gagnant;
      return agir({ k: 'vote', c: caseIdx, g: gagnant },
        cleBase + '|vote|' + caseIdx);
    }
    if (s.phase !== 'choix' || s.tour !== monIndex) return null;
    const entites = s.variante === 'duel'
      ? (s.choix3 || []) : [s.proposition].filter(Boolean);
    if (!entites.length) return null;
    const libres = s.categories.map((cat, i) => ({ cat, i }))
      .filter(({ i }) => !s.cases[monIndex][i]);
    if (!libres.length) return null;
    const coups = [];
    for (const e of entites)
      for (const { cat, i } of libres) {
        if (s.variante === 'stats' && P.peutPayer &&
            !P.peutPayer(s, monIndex, e)) continue;
        const note = e.notes ? (e.notes[cat.id] || 0)
          : notoriete(e.nom);
        coups.push({ e, i, sc: note - (e.cout || 0) * 1.5 });
      }
    if (!coups.length) {
      return s.jokers[monIndex]
        ? agir({ k: 'joker' }, cleBase + '|joker') : null;
    }
    const meilleurCoup = [...coups].sort((x, y) => y.sc - x.sc)[0];
    if (s.jokers[monIndex] && libres.length > 2 &&
        meilleurCoup.sc < (s.variante === 'stats' ? 72 : 55) &&
        saitSuperi(niveau, rng))
      return agir({ k: 'joker' }, cleBase + '|joker');
    const coup = meilleurSuperi(niveau, coups, (c) => c.sc, rng);
    return agir({ k: 'assign', c: coup.i, e: coup.e.id }, cleBase);
  }

  /* --- Connaissance générale : sous-phases du client
         connaissance-online.js, action jeu/action. --- */
  function deciderConnaissance(salon, p, monId, niveau, rng, memo) {
    const e = p.etat || {};
    if (e.fait && e.fait[monId]) return null;
    if (e.tourId && e.tourId !== monId) return null;
    const agir = (actionClient, delaiMs) => ({
      msg: { type: 'jeu', action: 'action', actionClient },
      cle: 'connaissance|' + p.jeu + '|' + p.manche + '|' +
        e.sousPhase + '|' + empreinte(e),
      delaiMs: delaiMs ?? delaiSuperi(niveau, rng) });
    const b = banquesSuperi();
    switch (e.sousPhase) {
      case 'qcm':
        return agir({ valeur: choixQcm(niveau, e.question,
          e.choix || [], rng) });
      case 'avant': {
        const idx = choixQcm(niveau, e.question, e.choix || [], rng);
        return agir({ valeur: idx,
          ecart: Math.round(10 + rng() * 60) });
      }
      case 'annonce': {
        if (!e.prive) return null;
        const bluffer = rng() < (niveau === 'dieu' ? 0.6 : 0.4);
        return agir({ valeur: bluffer ? 1 : 0 });
      }
      case 'vote-bluff': {
        const annonce = normSuperi(e.annonce || '');
        const estVrai = b && b.faitsVrais.has(annonce);
        let valeur = estVrai ? 0 : 1;
        if (!saitSuperi(niveau, rng)) valeur = 1 - valeur;
        return agir({ valeur });
      }
      case 'ordre': {
        const elements = e.elements || [];
        if (elements.length < 2) return null;
        const annee = (x) => b && b.evenements.get(normSuperi(x));
        const tries = [...elements].sort((x, y) => {
          const ax = annee(x), ay = annee(y);
          if (ax != null && ay != null) return ax - ay;
          return rng() - 0.5;
        });
        return agir({ valeur: tries.slice(0, 4) });
      }
      case 'grille': {
        const elements = e.elements || [];
        if (elements.length < 4) return null;
        const familles = new Map();
        for (const x of elements) {
          const f = (b && b.familles.get(normSuperi(x))) ||
            'inconnue-' + x;
          if (!familles.has(f)) familles.set(f, []);
          familles.get(f).push(x);
        }
        const groupes = [...familles.values()]
          .sort((x, y) => y.length - x.length);
        let selection = (groupes[0] || []).slice(0, 4);
        for (const g of groupes.slice(1)) {
          if (selection.length >= 4) break;
          selection.push(...g.slice(0, 4 - selection.length));
        }
        if (!saitSuperi(niveau, rng) && selection.length === 4 &&
            elements.length > 4)
          selection[3] = auHasard(
            elements.filter((x) => !selection.includes(x)), rng) ||
            selection[3];
        return agir({ valeur: selection });
      }
      case 'carte': {
        let lieu = null;
        if (b && e.question) {
          const q = normSuperi(e.question);
          for (const [nom, coords] of b.lieux)
            if (q.includes(nom)) { lieu = coords; break; }
        }
        const centre = lieu || { lat: 20, lon: 10 };
        const erreur = niveau === 'dieu' ? 2
          : niveau === 'expert' ? 6 : 14;
        return agir({
          lat: Math.round((centre.lat +
            (rng() * 2 - 1) * erreur) * 100) / 100,
          lon: Math.round((centre.lon +
            (rng() * 2 - 1) * erreur) * 100) / 100 });
      }
      case 'estimation':
      case 'estimation-finale':
        return agir({ valeur: choixNombre(niveau, e.question,
          null, rng) });
      case 'mise': {
        const estimations = e.estimations || {};
        const cibles = Object.keys(estimations)
          .filter((id) => estimations[id] != null);
        if (!cibles.length) return null;
        const connue = estimationConnue(e.question);
        const cible = connue != null
          ? cibles.sort((x, y) =>
              Math.abs(estimations[x] - connue) -
              Math.abs(estimations[y] - connue))[0]
          : auHasard(cibles, rng);
        return agir({ cible, jetons: 3 });
      }
      case 'cible':
        return agir({ texte: cibleConnue(e.indices || []) ||
          'Marie Curie' });
      case 'description': {
        if (!e.prive) return null;
        const interdits = (e.prive.interdits || [])
          .map(normSuperi);
        const mot = normSuperi(e.prive.mot || '');
        const indices = [
          'C’est quelque chose que tout le monde connaît.',
          'Pense à un moment de la journée.',
          'On le croise plus souvent qu’on le croit.',
          'Cherche du côté des habitudes.',
        ].filter((t) => !normSuperi(t).includes(mot) &&
          !interdits.some((i) => i &&
            normSuperi(t).includes(i)));
        return agir({ texte: auHasard(indices, rng) ||
          'C’est très connu.' });
      }
      case 'devinette': {
        const desc = normSuperi(e.description || '');
        let texte = null;
        if (b) {
          for (const [mot, interdits] of b.motsInterdits)
            if (interdits.some((i) =>
                desc.includes(normSuperi(i)))) {
              texte = mot; break;
            }
        }
        return agir({ texte: texte || cibleConnue([e.description]) ||
          'soleil' });
      }
      case 'territoire': {
        const libres = (e.territoires || [])
          .map((t, i) => ({ t, i })).filter(({ t }) => !t);
        const choix = libres.length
          ? auHasard(libres, rng).i
          : Math.floor(rng() * Math.max(1,
              (e.territoires || []).length));
        return agir({ valeur: choix });
      }
      case 'bombe': {
        const dits = (e.historique || [])
          .map((h) => h.texte || '');
        return agir({ texte: motBombe(e.categorie, dits) },
          Math.min(delaiSuperi(niveau, rng), 900));
      }
      case 'antidraft': {
        const dits = (e.historique || [])
          .map((h) => h.texte || '');
        const mots = ['lion', 'paris', 'rouge', 'pomme', 'chien',
          'soleil', 'maison', 'guitare', 'football', 'voiture',
          'livre', 'chat', 'mer', 'montagne', 'étoile'];
        const libre = mots.find((m) =>
          !dits.map(normSuperi).includes(normSuperi(m)));
        return agir({ texte: libre || 'lion' });
      }
      case 'sans-depasser': {
        const elements = e.elements || [];
        if (!elements.length) return null;
        const valeurDe = (x) => nombreDe(x.meta) ??
          nombreDe(x.valeur) ?? null;
        const sous = elements.filter((x) =>
          valeurDe(x) != null && valeurDe(x) <= e.cible);
        const choix = sous.length
          ? [...sous].sort((x, y) => valeurDe(y) - valeurDe(x))[0]
          : [...elements].sort((x, y) =>
              (valeurDe(x) ?? 1e9) - (valeurDe(y) ?? 1e9))[0];
        const retenu = saitSuperi(niveau, rng) ? choix
          : auHasard(elements, rng);
        return agir({ texte: retenu.nom });
      }
      case 'texte':
        return agir({ texte: reponseConnue(e.question) ||
          cibleConnue(e.indices || []) || 'Paris' });
      default:
        return null;
    }
  }

  /* --- Soirée générique : prompt {kind, options, items, slots}.
         Action au format des autres moteurs soirée (jeu/agir). */
  function deciderSoiree(salon, p, monId, niveau, rng, memo) {
    const prompt = p.prompt;
    if (p.phase && p.phase !== 'prompt') return null;
    if (prompt.joueur_id &&
        String(prompt.joueur_id) !== String(monId)) return null;
    const moiP = (p.joueurs || []).find((j) =>
      String(j.id) === String(monId));
    if (moiP && moiP.a_repondu && !prompt.joueur_id) return null;
    const agir = (actionClient) => ({
      msg: { type: 'jeu', action: 'agir',
        actionClient: { prompt_id: prompt.id,
          type: prompt.kind, ...actionClient } },
      cle: 'soiree|' + prompt.id + '|' +
        (prompt.joueur_id || '') + '|' +
        ((memo.slotsSoiree || {})[prompt.id] || []).length,
      delaiMs: delaiSuperi(niveau, rng) });
    const question = (prompt.titre || '') + ' ' +
      (prompt.corps || '');
    if ((prompt.items || []).length && (prompt.slots || []).length) {
      memo.slotsSoiree = memo.slotsSoiree || {};
      const pris = memo.slotsSoiree[prompt.id] ||
        (memo.slotsSoiree[prompt.id] = []);
      const slot = prompt.slots.find((s) => !pris.includes(s));
      if (!slot) return null;
      const item = meilleurSuperi(niveau, prompt.items,
        (x) => (nombreDe(x.valeur_jeu) ??
          notoriete(x.label || x.id)), rng);
      const decision = agir({ choix: item.id, slot });
      /* Slot réservé seulement après envoi (decider est pur et
         peut être réévalué avant l'envoi). */
      decision.memoriser = () => { pris.push(slot); };
      return decision;
    }
    switch (prompt.kind) {
      case 'choix':
      case 'vote': {
        const options = prompt.options || [];
        if (!options.length) return null;
        const idx = choixQcm(niveau, question, options, rng);
        const actionClient = { choix: options[idx].valeur };
        if (p.format === 'plus-titres-risque')
          actionClient.valeur = niveau === 'dieu' ? 40
            : niveau === 'expert' ? 25 : 10;
        return agir(actionClient);
      }
      case 'nombre':
        return agir({ valeur: choixNombre(niveau, question,
          null, rng) });
      case 'bid': {
        const budget = prompt.budget || 100;
        const B = botApi();
        const mise = B && B.encherir
          ? B.encherir(niveau, budget, budget * 0.6, rng)
          : Math.round(budget * 0.3);
        return agir({ bid: Math.max(0, Math.min(budget, mise)) });
      }
      case 'texte': {
        if (prompt.secret_pour != null) {
          const secret = normSuperi(prompt.secret_pour);
          const indices = ['C’est très connu.',
            'Pense à un moment de la journée.',
            'On s’en sert souvent.']
            .filter((t) => !normSuperi(t).includes(secret));
          return agir({ texte: auHasard(indices, rng) ||
            'C’est connu.' });
        }
        return agir({ texte: reponseConnue(question) || 'Paris' });
      }
      case 'select':
      case 'assign': {
        const items = prompt.items || [];
        if (!items.length) return null;
        const nb = Math.min(items.length,
          (prompt.slots || []).length || 4);
        const selection = [...items]
          .sort((x, y) => (nombreDe(y.valeur_jeu) ??
            notoriete(y.label)) - (nombreDe(x.valeur_jeu) ??
            notoriete(x.label)))
          .slice(0, nb).map((x) => x.id);
        return agir({ selection });
      }
      default:
        return null;
    }
  }

  /* ---------- Cycle de vie du bot ---------- */
  function evaluerBot(bot) {
    if (bot.ferme || !bot.connexion || !bot.salon) return;
    let decision = null;
    try {
      decision = deciderSuperi(bot.salon, bot.id, bot.niveau,
        bot.rng, bot.memo);
    } catch (e) { decision = null; }
    if (!decision) {
      if (bot.timer) { clearTimeout(bot.timer); bot.timer = null; }
      bot.cleEnAttente = null;
      return;
    }
    /* Ère de partie : une revanche rejoue les mêmes manches/
       questions, les clés doivent repartir de zéro. */
    decision.cle = (bot.memo.ere || 0) + '|' + decision.cle;
    if (decision.cle === bot.cleEnAttente ||
        decision.cle === bot.derniereCle) return;
    if (bot.timer) clearTimeout(bot.timer);
    bot.cleEnAttente = decision.cle;
    const delaiMs = Math.max(0,
      Math.round(decision.delaiMs * bot.delaiScale));
    bot.timer = setTimeout(() => {
      bot.timer = null;
      if (bot.ferme || !bot.connexion || !bot.salon) return;
      /* Re-décider sur l'état frais : si le contexte a changé,
         on repart sur la nouvelle décision au lieu d'envoyer
         une action périmée. */
      let fraiche = null;
      try {
        fraiche = deciderSuperi(bot.salon, bot.id, bot.niveau,
          bot.rng, bot.memo);
      } catch (e) { fraiche = null; }
      bot.cleEnAttente = null;
      if (!fraiche) return;
      fraiche.cle = (bot.memo.ere || 0) + '|' + fraiche.cle;
      if (fraiche.cle !== decision.cle) { evaluerBot(bot); return; }
      bot.derniereCle = fraiche.cle;
      bot.dernierActionId = bot.connexion.envoyer(fraiche.msg);
      if (fraiche.memoriser) fraiche.memoriser();
      if (bot.onAction) bot.onAction(fraiche.msg, bot);
    }, delaiMs);
  }
  function surEtatBot(bot, salon) {
    const precedent = bot.salon;
    bot.salon = salon;
    const phasePrec = precedent && precedent.partie &&
      precedent.partie.phase;
    const phase = salon.partie && salon.partie.phase;
    if (precedent &&
        ((precedent.statut === 'en_cours' &&
          salon.statut === 'lobby') ||
         (['fin', 'fini', 'termine'].includes(phase) &&
          !['fin', 'fini', 'termine'].includes(phasePrec)))) {
      bot.memo.ere = (bot.memo.ere || 0) + 1;
      bot.derniereCle = null;
      bot.essais = {};
    }
    if (!bot.id) {
      const moi = (salon.joueurs || [])
        .find((j) => j.pseudo === bot.pseudo);
      if (moi) bot.id = moi.id;
    }
    const joueurs = salon.joueurs || [];
    if (joueurs.length >= 2) bot.vuPlusieurs = true;
    /* Salon déserté (hôte parti, revanche abandonnée) : le bot
       quitte tout seul au lieu de garder une connexion ouverte. */
    if (bot.vuPlusieurs && joueurs.length <= 1 &&
        joueurs.some((j) => j.id === bot.id)) {
      if (!bot.timerSeul)
        bot.timerSeul = setTimeout(() => retirerSuperi(bot.code),
          6000);
    } else if (bot.timerSeul) {
      clearTimeout(bot.timerSeul); bot.timerSeul = null;
    }
    if (!bot.salut && bot.connexion &&
        joueurs.some((j) => j.id === bot.id)) {
      bot.salut = true;
      if (bot.saluer && salon.statut === 'lobby') {
        const B = botApi();
        const phrase = B && B.phrase ? B.phrase('debut', bot.rng, bot.botId)
          : 'À nous deux !';
        try {
          bot.connexion.envoyer({ type: 'chat',
            texte: (bot.botId === 'werd' ? '🕶️ Werd ' : '🤖 Spark ') +
              niveauSuperi(bot.niveau).icone + ' ' +
              niveauSuperi(bot.niveau).nom + ' — ' + phrase });
        } catch (e) { /* chat jamais bloquant */ }
      }
    }
    if (bot.onEtat) bot.onEtat(salon, bot);
    evaluerBot(bot);
  }
  function surErreurBot(bot, codeErreur) {
    bot.derniereErreur = codeErreur;
    if (bot.attenteEntree &&
        (ERREURS_FATALES.includes(codeErreur) ||
          codeErreur === 'expulse')) {
      bot.attenteEntree.rej(new Error(codeErreur));
      bot.attenteEntree = null;
      return;
    }
    if (codeErreur === 'expulse' ||
        ERREURS_FATALES.includes(codeErreur)) {
      retirerSuperi(bot.code, { silencieux: true });
      return;
    }
    /* Action refusée (phase passée, doublon…) : on réessaie au
       plus deux fois le même contexte, puis on laisse l'hôte
       avancer avec son bouton « forcer » plutôt que boucler. */
    if (bot.derniereCle) {
      bot.essais[bot.derniereCle] =
        (bot.essais[bot.derniereCle] || 0) + 1;
      if (bot.essais[bot.derniereCle] <= 2) {
        bot.derniereCle = null;
        setTimeout(() => evaluerBot(bot), 700);
      }
    }
    if (bot.onErreur) bot.onErreur(codeErreur, bot);
  }
  async function connecterBot(bot, pseudo) {
    bot.pseudo = pseudo;
    const callbacks = {
      pseudo, avatar: bot.botId === 'werd' ? 'werd' : 'spark', sansAudio: true,
      onEtat: (salon) => surEtatBot(bot, salon),
      onErreur: (err) => surErreurBot(bot, err),
      onStatut: (etat, info) => {
        if (etat === 'ferme' && !bot.ferme && !bot.attenteEntree)
          retirerSuperi(bot.code, { silencieux: true, bot: bot.botId });
        if (bot.onStatut) bot.onStatut(etat, info, bot);
      },
    };
    if (bot.transport) {
      bot.connexion = await bot.transport(bot.code, callbacks);
      if (bot.connexion && bot.connexion.id)
        bot.id = bot.connexion.id;
    } else {
      const ident = await identiteInvite(pseudo);
      bot.id = ident.id;
      bot.connexion = await connecter(bot.code, {
        ...callbacks, jeton: ident.jeton, id: ident.id });
      if (bot.connexion.id) bot.id = bot.connexion.id;
    }
    /* Entrée confirmée quand le serveur nous montre dans le
       salon (rejoint), ou refus fatal (plein, pseudo pris…). */
    await new Promise((res, rej) => {
      const deja = bot.salon && (bot.salon.joueurs || [])
        .some((j) => j.id === bot.id || j.pseudo === pseudo);
      if (deja) { res(); return; }
      const timer = setTimeout(() => {
        bot.attenteEntree = null;
        rej(new Error('salon_introuvable'));
      }, 12000);
      bot.attenteEntree = {
        res: () => { clearTimeout(timer); res(); },
        rej: (e) => { clearTimeout(timer); rej(e); },
      };
      const verifier = setInterval(() => {
        if (bot.ferme) { clearInterval(verifier); return; }
        if (bot.salon && (bot.salon.joueurs || [])
            .some((j) => j.id === bot.id ||
              j.pseudo === pseudo)) {
          clearInterval(verifier);
          if (bot.attenteEntree) {
            bot.attenteEntree.res(); bot.attenteEntree = null;
          }
        }
      }, 150);
    });
    if (bot.salon) surEtatBot(bot, bot.salon);
    else evaluerBot(bot);
    return bot;
  }
  /* Ajouter Spark ou Werd au salon `code` comme invité. Les deux
     potes peuvent cohabiter : chacun sa connexion, sur le
     téléphone de l'hôte. Un second appel pour le même bot rend
     le bot existant. */
  async function ajouterSuperi(code, meta = {}) {
    const codePropre = String(code || '').trim().toUpperCase();
    if (!/^[A-Z0-9]{6}$/.test(codePropre))
      throw new Error('code_invalide');
    const botId = meta.bot === 'werd' ? 'werd' : 'spark';
    const nomBot = botId === 'werd' ? 'Werd' : 'Spark';
    const existant = botDuSalon(codePropre, botId);
    if (existant && !existant.ferme) {
      if (meta.niveau) changerNiveauSuperi(codePropre, meta.niveau);
      return existant.pret;
    }
    // Compose se joue à exactement 2 (v1.0.50) : bloquer le 2e pote
    // avec un message clair plutôt que l'impasse au démarrage.
    const autreBot = botDuSalon(codePropre,
      botId === 'werd' ? 'spark' : 'werd');
    if (autreBot && !autreBot.ferme && autreBot.salon &&
        ['compose', 'five-roulette'].includes(autreBot.salon.jeuId))
      throw new Error('Duel à 2 : un seul pote à la fois. ' +
        'Retire ' + (autreBot.botId === 'werd' ? 'Werd' : 'Spark') +
        ' pour ajouter ' + nomBot + '.');
    const niveau = NIVEAUX_REPLI[meta.niveau]
      ? meta.niveau : niveauChoisi();
    const bot = {
      code: codePropre, botId, niveau, pseudo: meta.pseudo || nomBot,
      id: '', connexion: null, salon: null, memo: {},
      rng: meta.rng || Math.random,
      delaiScale: meta.delaiScale != null ? meta.delaiScale : 1,
      transport: meta.transport || null,
      saluer: meta.saluer !== false,
      onEtat: meta.onEtat || null, onErreur: meta.onErreur || null,
      onStatut: meta.onStatut || null,
      onAction: meta.onAction || null,
      timer: null, timerSeul: null, cleEnAttente: null,
      derniereCle: null, dernierActionId: null, essais: {},
      vuPlusieurs: false, salut: false, ferme: false,
      attenteEntree: null, derniereErreur: null, pret: null,
    };
    botsSuperi.set(cleBotSalon(codePropre, botId), bot);
    /* Banques publiques de questions : chargées si absentes
       (même trio que l'arène solo), sans bloquer l'entrée. */
    try {
      if (typeof window !== 'undefined' &&
          !window.EMOVIE_MINIJEUX20 &&
          typeof window.chargerScripts === 'function')
        window.chargerScripts(
          ['objectif.js', 'sans-depasser.js', 'mini-jeux20.js'],
          () => {});
    } catch (e) { /* précision seule, jamais bloquant */ }
    bot.pret = (async () => {
      const pseudos = meta.pseudo ? [meta.pseudo]
        : [nomBot, nomBot + ' 🤖', nomBot + ' 2'];
      let derniereErreur = null;
      for (const pseudo of pseudos) {
        try {
          return await connecterBot(bot, pseudo);
        } catch (e) {
          derniereErreur = e;
          if (bot.connexion) {
            try { bot.connexion.fermer(); } catch (err) {}
            bot.connexion = null;
          }
          bot.salon = null; bot.id = ''; bot.salut = false;
          if (!e || e.message !== 'pseudo_pris') break;
        }
      }
      botsSuperi.delete(cleBotSalon(codePropre, botId));
      bot.ferme = true;
      throw derniereErreur || new Error('bot_indisponible');
    })();
    return bot.pret;
  }
  function retirerSuperi(code, options = {}) {
    const codePropre = String(code || '').trim().toUpperCase();
    if (!options.bot) {
      const a = retirerSuperi(codePropre, { ...options, bot: 'spark' });
      const b = retirerSuperi(codePropre, { ...options, bot: 'werd' });
      return a || b;
    }
    const bot = botDuSalon(codePropre, options.bot);
    if (!bot) return false;
    botsSuperi.delete(cleBotSalon(codePropre, options.bot));
    bot.ferme = true;
    if (bot.timer) clearTimeout(bot.timer);
    if (bot.timerSeul) clearTimeout(bot.timerSeul);
    if (bot.connexion) {
      if (!options.silencieux) {
        try { bot.connexion.envoyer({ type: 'partir' }); }
        catch (e) { /* déjà fermé */ }
      }
      try { bot.connexion.fermer(); } catch (e) { /* déjà fermé */ }
      bot.connexion = null;
    }
    return true;
  }
  function changerNiveauSuperi(code, niveau) {
    if (!NIVEAUX_REPLI[niveau]) return false;
    const B = botApi();
    if (B && B.sauverNiveau) B.sauverNiveau(niveau);
    ['spark', 'werd'].forEach((id) => {
      const bot = botDuSalon(code, id);
      if (bot) bot.niveau = niveau;
    });
    return true;
  }
  /* Bouton prêt à coller dans un lobby hôte : choix du niveau +
     ajouter/retirer. Délégation globale ci-dessous, aucun autre
     branchement nécessaire dans l'écran qui l'insère. */
  function boutonSuperiHtml(code, opts) {
    const codePropre = String(code || '').trim().toUpperCase();
    const botSpark = botDuSalon(codePropre, 'spark');
    const botWerd = botDuSalon(codePropre, 'werd');
    const salonConnu = (botSpark && botSpark.salon) ||
      (botWerd && botWerd.salon);
    const composeDeux = !!((opts && opts.duelDeux) ||
      (salonConnu && ['compose', 'five-roulette'].includes(salonConnu.jeuId)));
    const niveau = (botSpark || botWerd)
      ? (botSpark || botWerd).niveau : niveauChoisi();
    const options = Object.values(NIVEAUX_REPLI).map((n) =>
      '<option value="' + n.id + '"' +
      (n.id === niveau ? ' selected' : '') + '>' +
      n.icone + ' ' + n.nom + '</option>').join('');
    return '<div class="superi-online" style="display:flex;' +
      'gap:8px;align-items:stretch;margin:8px 0">' +
      '<label class="sr" for="superi-niveau-' + esc(codePropre) +
      '">Niveau des bots</label>' +
      '<select id="superi-niveau-' + esc(codePropre) +
      '" class="rech-input" data-superi-niveau="' +
      esc(codePropre) + '" style="width:auto;flex:0 0 auto">' +
      options + '</select>' +
      '<button class="btn-partie secondaire" type="button" ' +
      'data-superi-ajouter="' + esc(codePropre) +
      '" data-superi-bot="spark" aria-pressed="' +
      (botSpark ? 'true' : 'false') + '" style="flex:1"' +
      (composeDeux && !botSpark && botWerd
        ? ' disabled title="Duel à 2 : un seul pote"' : '') + '>' +
      (botSpark ? '🤖 Retirer Spark'
        : composeDeux && botWerd ? '🤖 Spark (duel : 1 pote max)'
        : '🤖 Ajouter Spark au salon') + '</button>' +
      '<button class="btn-partie secondaire" type="button" ' +
      'data-superi-ajouter="' + esc(codePropre) +
      '" data-superi-bot="werd" aria-pressed="' +
      (botWerd ? 'true' : 'false') + '" style="flex:1"' +
      (composeDeux && !botWerd && botSpark
        ? ' disabled title="Duel à 2 : un seul pote"' : '') + '>' +
      (botWerd ? '🕶️ Retirer Werd'
        : composeDeux && botSpark ? '🕶️ Werd (duel : 1 pote max)'
        : '🕶️ Ajouter Werd au salon') + '</button></div>';
  }
  if (typeof document !== 'undefined' &&
      !document.__emovieSuperiBranche) {
    document.__emovieSuperiBranche = true;
    document.addEventListener('click', async (ev) => {
      const bouton = ev.target &&
        ev.target.closest &&
        ev.target.closest('[data-superi-ajouter]');
      if (!bouton || bouton.disabled) return;
      const code = bouton.dataset.superiAjouter;
      const botId = bouton.dataset.superiBot === 'werd'
        ? 'werd' : 'spark';
      const nomBot = botId === 'werd' ? 'Werd' : 'Spark';
      const iconeBot = botId === 'werd' ? '🕶️' : '🤖';
      const select = document.querySelector(
        '[data-superi-niveau="' + code + '"]');
      bouton.disabled = true;
      try {
        if (botDuSalon(code, botId)) {
          retirerSuperi(code, { bot: botId });
          bouton.textContent = iconeBot + ' Ajouter ' + nomBot + ' au salon';
          bouton.setAttribute('aria-pressed', 'false');
        } else {
          bouton.textContent = iconeBot + ' ' + nomBot + ' arrive…';
          await ajouterSuperi(code,
            { niveau: select && select.value, bot: botId });
          bouton.textContent = iconeBot + ' Retirer ' + nomBot;
          bouton.setAttribute('aria-pressed', 'true');
        }
      } catch (e) {
        bouton.textContent = iconeBot + ' ' + nomBot + ' indisponible, réessaie';
        if (e && /Compose se joue/.test(e.message || '') &&
            typeof window !== 'undefined' && window.toast)
          window.toast(e.message);
      } finally {
        bouton.disabled = false;
      }
    });
    document.addEventListener('change', (ev) => {
      const select = ev.target &&
        ev.target.closest &&
        ev.target.closest('[data-superi-niveau]');
      if (select)
        changerNiveauSuperi(select.dataset.superiNiveau,
          select.value);
    });
    /* Fermeture de la page : le bot part proprement au lieu de
       rester « connecté » fantôme dans le salon. */
    if (typeof window !== 'undefined')
      window.addEventListener('pagehide', () => {
        for (const cle of [...botsSuperi.keys()])
          retirerSuperi(cle.split('|')[0],
            { bot: cle.split('|')[1] });
      });
  }
  const EMOVIE_SUPERI_ONLINE = {
    ajouterAuSalon: ajouterSuperi,
    retirer: retirerSuperi,
    actif: (code, botId) => botId
      ? !!botDuSalon(code, botId)
      : !!(botDuSalon(code, 'spark') || botDuSalon(code, 'werd')),
    niveauDe: (code) => {
      const bot = botDuSalon(code, 'spark') || botDuSalon(code, 'werd');
      return bot ? bot.niveau : niveauChoisi();
    },
    changerNiveau: changerNiveauSuperi,
    boutonHtml: boutonSuperiHtml,
    _test: { decider: deciderSuperi, choixQcm, choixNombre,
      reponseConnue, cibleConnue, bots: botsSuperi },
  };

  return { disponible, creer, connecter, ouvrirPilote, ouvrirImposteurCF, ouvrirBracketCF, ouvrirJeuCF,
    concerneRPC, rpcCloudflare, moteurPour,
    superi: EMOVIE_SUPERI_ONLINE, boutonSuperiHtml };
})();
if (typeof window !== 'undefined') window.EMOVIE_SALONS_CF = EMOVIE_SALONS_CF;
if (typeof window !== 'undefined')
  window.EMOVIE_SUPERI_ONLINE = EMOVIE_SALONS_CF.superi;
if (typeof module !== 'undefined' && module.exports) module.exports = EMOVIE_SALONS_CF;
