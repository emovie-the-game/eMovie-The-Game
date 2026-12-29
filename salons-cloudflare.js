'use strict';
/* eMovie — salons Cloudflare + jeu pilote « Duel Éclair » (etape 3).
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

  async function creer({ format = '1v1', jeuId = '', pseudo, avatar = '' }) {
    if (!disponible()) throw new Error('salons_indisponibles');
    const { jeton: t, id } = await identite(pseudo);
    const r = await fetch(base() + '/salons', {
      method: 'POST',
      headers: { 'content-type': 'application/json', authorization: 'Bearer ' + t },
      body: JSON.stringify({ format, jeuId, pseudo, avatar }),
    });
    if (!r.ok) throw new Error('creation_impossible');
    const data = await r.json();
    return { code: data.code, salon: data.salon, jeton: t, id };
  }

  // Ouvre le WebSocket du salon. onEtat(salon) a chaque changement
  // (seq strictement croissant), onErreur(code), onAccuse(msg).
  async function connecter(code, { pseudo, avatar = '', jeton: t0, id: id0,
      onEtat, onErreur, onAccuse }) {
    if (!disponible()) throw new Error('salons_indisponibles');
    let t = t0, id = id0 || '';
    if (!t) { const ident = await identite(pseudo); t = ident.jeton; id = ident.id; }
    const ws = new WebSocket(base().replace(/^http/, 'ws') +
      '/salons/' + encodeURIComponent(code) + '/ws?jeton=' + encodeURIComponent(t));
    let dernierSeq = -1;
    ws.addEventListener('message', (e) => {
      let msg; try { msg = JSON.parse(e.data); } catch { return; }
      if (msg.type === 'etat' && msg.salon) {
        if (typeof msg.salon.seq === 'number') {
          if (msg.salon.seq < dernierSeq) return; // etat perime ignore
          dernierSeq = msg.salon.seq;
        }
        if (onEtat) onEtat(msg.salon);
      }
      if (msg.type === 'accuse' && onAccuse) onAccuse(msg);
      if ((msg.type === 'erreur' || msg.type === 'expulse') && onErreur)
        onErreur(msg.erreur || 'expulse', msg);
    });
    const pret = new Promise((res, rej) => {
      ws.addEventListener('open', res, { once: true });
      ws.addEventListener('error', rej, { once: true });
    });
    await pret;
    const envoyer = (msg) => {
      const complet = { actionId: nouvelActionId(), ...msg };
      if (ws.readyState === 1) ws.send(JSON.stringify(complet));
      return complet.actionId;
    };
    envoyer({ type: 'rejoindre', pseudo, avatar });
    return {
      id, envoyer,
      fermer: () => { try { ws.close(); } catch { /* deja ferme */ } },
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
  };

  function ouvrirPilote() {
    if (typeof document === 'undefined') return;
    const ecran = document.getElementById('ecran-partie');
    const contenu = document.getElementById('partie-contenu');
    if (!ecran || !contenu) return;
    let connexion = null, code = '', monId = '', salon = null;
    let chronoInt = null, reponseEnvoyee = -1, dernierRendu = '';

    const pseudoDefaut = () => {
      try {
        return (window.EMOVIE_ERREURS && window.EMOVIE_ERREURS.pseudoSalon()) || '';
      } catch { return ''; }
    };
    const montrer = (html) => {
      contenu.innerHTML = html;
      ecran.classList.add('ouvert');
    };
    const arreterChrono = () => { clearInterval(chronoInt); chronoInt = null; };
    const quitter = () => {
      arreterChrono();
      if (connexion) { connexion.envoyer({ type: 'partir' }); connexion.fermer(); }
      connexion = null; salon = null;
      ecran.classList.remove('ouvert');
    };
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
        '<button class="btn-partie secondaire" type="button" id="pilote-fermer">Fermer</button>');
      const pseudo = () => document.getElementById('pilote-pseudo').value.trim().slice(0, 20);
      document.getElementById('pilote-fermer').addEventListener('click', quitter);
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
        onEtat: (s) => { salon = s; if (!monId && connexion) monId = connexion.id; rendre(); },
        onErreur: (err) => {
          if (err === 'expulse') { quitter(); return; }
          const el = document.getElementById('pilote-message');
          if (el) el.textContent = ERREURS[err] || 'Action refusée, réessaie.';
        },
      });
      if (connexion.id) monId = connexion.id;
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
          '<h2>Partage le code : ' + esc(salon.code) + '</h2>' +
          '<div class="scores-partie">' + salon.joueurs.map((j) =>
            '<span>' + (j.id === salon.hoteId ? '👑 ' : '') + '<b>' + esc(j.pseudo) +
            '</b>' + (j.pret || j.id === salon.hoteId ? ' ✓ prêt' : ' …') +
            (j.connecte ? '' : ' (déconnecté)') + '</span>').join('') + '</div>' +
          '<p class="partie-note" id="pilote-message" role="alert"></p>' +
          (!jeSuisHote
            ? '<button class="btn-partie" type="button" id="pilote-pret">' +
              (moi && moi.pret ? 'Je ne suis plus prêt' : '✓ Je suis prêt') + '</button>'
            : '<button class="btn-partie" type="button" id="pilote-lancer">▶ Lancer la partie</button>') +
          '<button class="btn-partie secondaire" type="button" id="pilote-quitter">Quitter</button>');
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
            (deja && reponseEnvoyee === i ? ' class="choisi"' : '') + '>' +
            esc(c) + '</button>').join('') + '</div>' +
          '<p class="partie-note">' + (deja
            ? 'Réponse envoyée ✓ — en attente des autres…'
            : partie.aRepondu.length + ' / ' + salon.joueurs.length + ' ont répondu') +
          '</p><p class="partie-note" id="pilote-message" role="alert"></p>' +
          scoresHtml(partie));
        demarrerAffichageChrono(partie);
        contenu.querySelectorAll('[data-choix]').forEach((b) => {
          b.addEventListener('click', () => {
            // Anti double-clic : verrou local immediat, le serveur
            // refuse de toute facon une 2e reponse ou un doublon.
            contenu.querySelectorAll('[data-choix]').forEach((x) => { x.disabled = true; });
            b.classList.add('choisi');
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
          '<h2>' + (mienne
            ? (mienne.correct ? '✅ Bonne réponse ! +' + mienne.gain + ' pts'
                               : '❌ Raté cette fois')
            : '⏱ Pas de réponse') + '</h2>' +
          '<div class="choix-partie">' + partie.question.choix.map((c, i) =>
            '<button type="button" disabled' +
            (i === partie.bonneReponse ? ' class="choisi"' : '') + '>' +
            (i === partie.bonneReponse ? '✓ ' : '') + esc(c) + '</button>').join('') +
          '</div>' + scoresHtml(partie));
        arreterChrono();
        return;
      }

      // Fin de partie
      arreterChrono();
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

    ecranAccueil('');
  }

  if (typeof document !== 'undefined') {
    const brancherBouton = () => {
      const b = document.getElementById('btn-pilote-cf');
      if (b && !b.dataset.piloteBranche) {
        b.dataset.piloteBranche = '1';
        b.addEventListener('click', ouvrirPilote);
      }
    };
    if (document.readyState === 'loading')
      document.addEventListener('DOMContentLoaded', brancherBouton);
    else brancherBouton();
  }

  return { disponible, creer, connecter, ouvrirPilote };
})();
if (typeof window !== 'undefined') window.EMOVIE_SALONS_CF = EMOVIE_SALONS_CF;
if (typeof module !== 'undefined' && module.exports) module.exports = EMOVIE_SALONS_CF;
