'use strict';
/* QIDUEL — écran de partie local sur le moteur universel (PROMPT 005).
   Passage du téléphone + écran de confidentialité avant chaque info privée. */
(() => {
  const ecran = document.getElementById('ecran-partie');
  const contenu = document.getElementById('partie-contenu');
  let partie = null, proto = null, chronoInt = null, chronoGen = 0, resultatsPour = null;
  /* Spark natif prototypes : bots de session, jamais sauvés
     comme humains locaux. */
  const botsPlay = new Map(); /* joueurId -> niveau */
  let botsMemorises = [], botTimerPlay = null, botGenPlay = 0;
  const BOT = () => window.EMOVIE_BOT_SUPERI || null;
  const niveauBotPlay = (joueur) => botsPlay.get(joueur && joueur.id) || null;
  function annulerBotPlay() {
    botGenPlay++; clearTimeout(botTimerPlay); botTimerPlay = null;
  }
  const escP = (s) => String(s ?? '').replace(/[&<>"']/g,
    (c) => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  const nombreP = (v, defaut = 0) => { const n = Number(v);
    return Number.isFinite(n) ? n : defaut; };
  const nomsLocaux = () => { try {
      const n = JSON.parse(localStorage.getItem('qiduel-joueurs-locaux') || '[]');
      if (!Array.isArray(n)) return [];
      const vus = new Set(), out = [];
      n.forEach(x => { if (typeof x !== 'string') return;
        const nom = x.trim().slice(0, 20), cle = nom.toLowerCase();
        if (nom && !vus.has(cle)) { vus.add(cle); out.push(nom); } });
      return out;
    } catch { return []; } };
  const uneFois = fn => { let fait = false;
    return (...args) => { if (fait) return; fait = true; return fn(...args); }; };

  /* --- Décisions Spark prototypes --- */
  function actionQuizSuperI(q, niveau, rng) {
    const hasard = typeof rng === 'function' ? rng : Math.random;
    const bot = BOT();
    const idxBon = Math.max(0, q.choix.indexOf(q.bonneReponse));
    const idx = bot ? bot.choisir(niveau, q.choix.length, idxBon, hasard)
      : idxBon;
    return q.choix[idx];
  }
  const POIDS_PROFILS = { 'Le buteur clinique': 10, 'Le mur défensif': 8,
    'Le maestro du milieu': 9, 'L’ailier éclair': 8,
    'Le gardien araignée': 8, 'Le capitaine guerrier': 9,
    'Le dribbleur fou': 7, 'Le tireur de coups francs': 7,
    'Le jeune prodige': 6 };
  const poidsProfil = (p) => POIDS_PROFILS[p] || 5;
  function trioSuperI(profils, niveau, rng) {
    const hasard = typeof rng === 'function' ? rng : Math.random;
    const combos = [];
    for (let a = 0; a < profils.length; a++)
      for (let b = a + 1; b < profils.length; b++)
        for (let c = b + 1; c < profils.length; c++) {
          const trio = [profils[a], profils[b], profils[c]];
          const equilibre = trio.some(p => /gardien|mur/.test(p)) &&
            trio.some(p => /buteur|ailier|dribbleur/.test(p)) &&
            trio.some(p => /maestro|capitaine/.test(p)) ? 6 : 0;
          combos.push({ trio,
            score: trio.reduce((s, p) => s + poidsProfil(p), 0) + equilibre });
        }
    const bot = BOT();
    const choisi = bot ? bot.meilleur(niveau, combos, c => c.score, hasard)
      : combos.sort((x, y) => y.score - x.score)[0];
    return choisi ? choisi.trio.slice() : profils.slice(0, 3);
  }
  function voteTrioSuperI(trios, joueurId, niveau, rng) {
    const hasard = typeof rng === 'function' ? rng : Math.random;
    const autres = trios.filter(t => t.joueur.id !== joueurId);
    if (!autres.length) return null;
    const bot = BOT();
    const choisi = bot ? bot.meilleur(niveau, autres,
      t => t.trio.reduce((s, p) => s + poidsProfil(p), 0), hasard)
      : autres[0];
    return choisi.joueur.id;
  }
  function indiceImposteurSuperI(estImposteur, heros, niveau, rng) {
    const hasard = typeof rng === 'function' ? rng : Math.random;
    if (estImposteur) {
      const bluffs = ['Il ne recule jamais devant un danger.',
        'Son histoire parle de courage et de loyauté.',
        'Il protège les siens, quoi qu’il arrive.'];
      return bluffs[Math.floor(hasard() * bluffs.length)];
    }
    if (/village/.test(heros)) return 'Il veille sur les siens, chez lui.';
    if (/pirate/.test(heros)) return 'La mer et un trésor le font rêver.';
    if (/ninja/.test(heros)) return 'Discret, rapide, toujours en entraînement.';
    if (/démons/.test(heros)) return 'Il traque des créatures de la nuit.';
    if (/alchimiste/.test(heros)) return 'Il cherche une pierre très spéciale.';
    const bot = BOT();
    return bot ? bot.indiceBot(hasard) : 'Un héros au grand cœur.';
  }
  function voteImposteurSuperI(joueurs, joueur, imposteurId, niveau, rng) {
    const hasard = typeof rng === 'function' ? rng : Math.random;
    const autres = joueurs.filter(j => j.id !== joueur.id);
    if (joueur.id === imposteurId)
      return autres[Math.floor(hasard() * autres.length)].id;
    const bot = BOT();
    const sait = bot ? bot.sait(niveau, hasard) : hasard() < 0.68;
    if (sait) return imposteurId;
    const innocents = autres.filter(j => j.id !== imposteurId);
    return innocents[Math.floor(hasard() * innocents.length)].id;
  }
  window.QIDUEL_PLAY_SUPERI = { actionQuizSuperI, trioSuperI,
    voteTrioSuperI, indiceImposteurSuperI, voteImposteurSuperI };

  function montrer(html) {
    /* 5c : Quitter en match, sauf écrans avec sortie existante. */
    const avecQuitter = partie && html.indexOf('id="p-quitter"') < 0 &&
      html.indexOf('id="p-changer"') < 0;
    contenu.innerHTML = html + (avecQuitter
      ? bouton('p-quitter-match', 'Quitter la partie', 'secondaire') : '');
    if (avecQuitter) document.getElementById('p-quitter-match')
      .addEventListener('click', fermer);
    ecran.classList.add('ouvert'); ecran.scrollTop = 0; }
  function fermer() { annulerBotPlay(); arreterChrono(); ecran.classList.remove('ouvert'); partie = null; }
  function bouton(id, texte, cls) { return '<button class="btn-partie ' + (cls || '') + '" type="button" id="' + id + '">' + texte + '</button>'; }
  function scoresHtml() {
    const joueurs = (partie && partie.state && Array.isArray(partie.state.joueurs))
      ? partie.state.joueurs : [];
    return '<div class="scores-partie">' + [...joueurs]
      .sort((a,b) => nombreP(b.score) - nombreP(a.score))
      .map((j) => '<span><b>' + escP(j.pseudo) + '</b> ' + nombreP(j.score) + ' pts</span>')
      .join('') + '</div>';
  }
  function ecranPassage(joueur, action, suite) {
    montrer('<p class="partie-etape">📱 Passe le téléphone à</p><h2 class="partie-grand">' + escP(joueur.pseudo) + '</h2>' +
      '<p class="partie-note">Écran de confidentialité : les autres ne regardent pas. ' + escP(action) + '</p>' +
      bouton('p-pret', 'Je suis ' + escP(joueur.pseudo) + ', je suis prêt'));
    document.getElementById('p-pret').addEventListener('click', uneFois(suite));
  }
  /* Tour Spark : aucun secret, aucune question secrète affichée. */
  function ecranBotPlay(joueur, action) {
    arreterChrono();
    const niveau = niveauBotPlay(joueur);
    const bot = BOT();
    const n = bot && bot.NIVEAUX[niveau];
    const partieBot = partie;
    const gen = ++botGenPlay;
    montrer('<p class="partie-etape">🤖 ' + escP(joueur.pseudo) +
      (n ? ' ' + n.icone + ' ' + n.nom : '') + '</p>' +
      '<h2>' + escP(joueur.pseudo) + ' réfléchit…</h2>' + scoresHtml());
    botTimerPlay = setTimeout(() => {
      if (gen !== botGenPlay || partie !== partieBot) return;
      if (bot && bot.avecBot) bot.avecBot(joueur.pseudo, action);
      else action();
    }, bot ? (bot.avecBot
      ? bot.avecBot(joueur.pseudo, () => bot.delai(niveau))
      : bot.delai(niveau)) : 900);
  }
  function chronoHtml() { return '<div class="chrono"><div class="chrono-barre" id="chrono-barre"></div></div><p class="partie-note" id="chrono-texte"></p>'; }
  function demarrerChrono(secondesBrut, onExpire) {
    arreterChrono();
    if (!partie) return;
    const secondes = Math.min(3600, Math.max(1, nombreP(secondesBrut, 20)));
    const gen = ++chronoGen;
    let expire = false;
    partie.restartTimer(secondes);
    const maj = () => {
      if (expire || gen !== chronoGen || !partie) return;
      const restant = Math.max(0, nombreP(partie.tempsRestantMs()));
      const barre = document.getElementById('chrono-barre');
      const texte = document.getElementById('chrono-texte');
      if (barre) { barre.style.transform =
        'scaleX(' + Math.min(1, Math.max(0, restant / (secondes * 1000))) + ')';
        barre.classList.toggle('urgent', restant <= 10000); }
      if (texte) texte.textContent = '⏱ ' + Math.ceil(restant / 1000) + ' s';
      if (partie.tick()) { expire = true; arreterChrono();
        if (typeof onExpire === 'function') onExpire(); }
    };
    maj();
    /* Si l'expiration a déjà eu lieu au premier tick, ne pas créer
       d'intervalle fantôme qui ré-expirerait la manche suivante. */
    if (!expire && gen === chronoGen) chronoInt = setInterval(maj, 200);
  }
  function arreterChrono() { chronoGen++; clearInterval(chronoInt); chronoInt = null; }

  function htmlAjoutBotPlay() {
    const bot = BOT();
    if (!bot) return '';
    const niveauBot = bot.choixNiveau();
    const bots = partie.state.joueurs.filter(j => botsPlay.has(j.id));
    return '<div class="superi-ajout">' +
      (partie.state.joueurs.length < proto.manifest.joueursMax
        ? bouton('p-ajouter-bot', '🤖 Ajouter Spark', 'secondaire') +
          bouton('p-ajouter-werd', '🕶️ Ajouter Werd', 'secondaire') : '') +
      '<div class="rech-chips" role="group" aria-label="Niveau des bots">' +
      Object.keys(bot.NIVEAUX).map(id => {
        const n = bot.NIVEAUX[id];
        return '<button class="rech-chip' + (niveauBot === id ? ' actif' : '') +
          '" type="button" data-p-niveau-bot="' + id + '">' +
          n.icone + ' ' + n.nom + '</button>';
      }).join('') + '</div>' +
      (bots.length ? '<p class="partie-note">' + bots.map((j, i) => {
          const n = bot.NIVEAUX[botsPlay.get(j.id)];
          return '🤖 ' + escP(j.pseudo) + ' ' + n.icone + ' ' + n.nom +
            ' <button class="suggestion" type="button" data-p-retirer-bot="' +
            i + '" aria-label="Retirer ' + escP(j.pseudo) + '">✕</button>';
        }).join(' · ') + '</p>'
        : '<p class="partie-note">Spark joue tout seul, secrets jamais affichés.</p>') +
      '</div>';
  }
  function ecranRegles(suite) {
    arreterChrono();
    const nb = partie.state.joueurs.length;
    const manque = Math.max(0, proto.manifest.joueursMin - nb);
    montrer('<p class="partie-etape">Prototype du moteur · local, un seul téléphone</p><h2>' + escP(proto.manifest.nom) + '</h2>' +
      '<p class="partie-note">' + escP(proto.manifest.regles) + '</p>' +
      '<p class="partie-note">Joueurs : ' + partie.state.joueurs.map((j) => escP(j.pseudo)).join(', ') + '</p>' +
      htmlAjoutBotPlay() +
      (manque ? '<p class="partie-note" role="alert">Il faut encore ' +
        manque + ' joueur(s) : ajoute 🤖 Spark ou des joueurs via Mode local.</p>' : '') +
      bouton('p-commencer', 'Commencer la partie') + bouton('p-quitter', 'Changer de jeu', 'secondaire'));
    const bot = BOT();
    if (bot) {
      contenu.querySelectorAll('[data-p-niveau-bot]').forEach(b => {
        b.addEventListener('click', () => {
          bot.sauverNiveau(b.dataset.pNiveauBot);
          botsMemorises = botsMemorises.map((x) => typeof x === 'object' ? { nom: x.nom, niveau: b.dataset.pNiveauBot } : b.dataset.pNiveauBot);
          for (const id of botsPlay.keys())
            botsPlay.set(id, b.dataset.pNiveauBot);
          ecranRegles(suite);
        });
      });
      const ajouterBotPlay = (base) => {
        const pris = partie.state.joueurs.map(j => j.pseudo);
        const nom = bot.nomLibre ? bot.nomLibre(base, pris) : base;
        const joueurBot = partie.addPlayer({ pseudo: nom });
        botsPlay.set(joueurBot.id, bot.choixNiveau());
        botsMemorises.push({ nom: base, niveau: bot.choixNiveau() });
        ecranRegles(suite);
      };
      const btnBot = document.getElementById('p-ajouter-bot');
      if (btnBot) btnBot.addEventListener('click', () => ajouterBotPlay('Spark'));
      const btnWerd = document.getElementById('p-ajouter-werd');
      if (btnWerd) btnWerd.addEventListener('click', () => ajouterBotPlay('Werd'));
      contenu.querySelectorAll('[data-p-retirer-bot]').forEach(b => {
        b.addEventListener('click', () => {
          botsMemorises.splice(Number(b.dataset.pRetirerBot), 1);
          const humains = partie.state.joueurs
            .filter(j => !botsPlay.has(j.id)).map(j => j.pseudo);
          creerPartiePlay(humains, botsMemorises);
          ecranRegles(suite);
        });
      });
    }
    let commence = false;
    document.getElementById('p-commencer').addEventListener('click', () => {
      if (commence ||
          partie.state.joueurs.length < proto.manifest.joueursMin) return;
      commence = true;
      partie.presentRules(); partie.start(); suite();
    });
    document.getElementById('p-quitter').addEventListener('click', fermer);
  }
  function ecranResultats() {
    arreterChrono();
    if (!partie || !proto) return;
    const r = partie.finish();
    if (resultatsPour !== partie) { resultatsPour = partie;
      if (window.QIDUEL_SOCIAL) {
        const fiche = (Array.isArray(window.QIDUEL_CATALOGUE?.JEUX)
          ? window.QIDUEL_CATALOGUE.JEUX : []).find((j) => j && j.id === proto.id);
        const resultat = { id: partie.state.id, jeuId: proto.id,
          jeuNom: proto.manifest.nom,
          univers: fiche ? fiche.univers : 'football',
          dureeMs: Math.max(0, nombreP(r.dureeMs)), egalite: !!r.egalite,
          classement: Array.isArray(r.classement) ? r.classement : [] };
        QIDUEL_SOCIAL.enregistrerResultatLocal(resultat);
        window.QIDUEL_COMP?.enregistrerResultatLocal(resultat); } }
    montrer('<p class="partie-etape">Résultats</p><h2>' + (r.egalite || !r.vainqueur ? 'Égalité parfaite !' : '🏆 ' + escP(r.vainqueur.pseudo) + ' gagne !') + '</h2>' +
      '<ol class="classement-partie">' + (Array.isArray(r.classement) ? r.classement : []).map((c) => '<li><span>' + nombreP(c.rang) + '. ' + escP(c.pseudo) + '</span><b>' + nombreP(c.score) + ' pts</b><small>' + nombreP(c.bonnes) + ' ✓ · ' + nombreP(c.mauvaises) + ' ✗</small></li>').join('') + '</ol>' +
      '<p class="partie-note">' + (Array.isArray(r.historique) ? r.historique.length : 0) + ' manche(s) · durée ' + Math.round(Math.max(0, nombreP(r.dureeMs)) / 1000) + ' s · événements moteur : ' + (Array.isArray(partie.journal) ? partie.journal.length : 0) + '</p>' +
      bouton('p-rejouer', 'Rejouer') + bouton('p-changer', 'Changer de jeu', 'secondaire'));
    document.getElementById('p-rejouer').addEventListener('click',
      uneFois(() => lancer(proto.id, true)));
    document.getElementById('p-changer').addEventListener('click', fermer);
  }

  /* --- Prototype 1 : quiz chrono simultané (réponses secrètes à tour de rôle en local) --- */
  function jouerQuiz() {
    let qi = 0;
    const manche = () => {
      if (qi >= proto.questions.length) return ecranResultats();
      const q = proto.questions[qi];
      partie.startRound(q);
      let pi = 0;
      const tourJoueur = () => {
        if (pi >= partie.state.joueurs.length) {
          const entree = partie.resolveRound(); qi++;
          montrer('<p class="partie-etape">Manche ' + qi + ' / ' + proto.questions.length + '</p><h2>Bonne réponse : ' + escP(entree.bonneReponse) + '</h2>' +
            scoresHtml() + bouton('p-suite', qi >= proto.questions.length ? 'Voir les résultats' : 'Question suivante'));
          document.getElementById('p-suite').addEventListener('click', uneFois(manche));
          return;
        }
        const joueur = partie.state.joueurs[pi];
        if (niveauBotPlay(joueur)) {
          ecranBotPlay(joueur, () => {
            partie.startTurn(joueur.id);
            partie.dispatch({ cle: partie.state.id + '-q' + qi + '-' + joueur.id,
              type: 'reponse', joueurId: joueur.id,
              valeur: actionQuizSuperI(q, niveauBotPlay(joueur)) });
            pi++; tourJoueur();
          });
          return;
        }
        ecranPassage(joueur, 'Réponds en secret, le chrono tourne.', () => {
          partie.startTurn(joueur.id);
          montrer('<p class="partie-etape">Question ' + (qi + 1) + ' / ' + proto.questions.length + ' · ' + escP(joueur.pseudo) + '</p><h2>' + escP(q.enonce) + '</h2>' + chronoHtml() +
            '<div class="choix-partie">' + q.choix.map((c) => '<button type="button" data-choix="' + escP(c) + '">' + escP(c) + '</button>').join('') + '</div>');
          let repondu = false;
          const repondre = (valeur) => {
            if (repondu) return; repondu = true;
            arreterChrono();
            if (valeur != null) partie.dispatch({ cle: partie.state.id + '-q' + qi + '-' + joueur.id, type:'reponse', joueurId: joueur.id, valeur });
            pi++; tourJoueur();
          };
          contenu.querySelectorAll('[data-choix]').forEach((b) => b.addEventListener('click', () => repondre(b.dataset.choix)));
          demarrerChrono(partie.timer.questionSec, () => repondre(null));
        });
      };
      tourJoueur();
    };
    manche();
  }

  /* --- Prototype 2 : classement / vote (Meilleur trio) --- */
  function jouerTrio() {
    partie.startRound({ type:'classement', enonce:'Compose ton trio de légende' });
    let pi = 0;
    const composer = () => {
      if (pi >= partie.state.joueurs.length) return voter();
      const joueur = partie.state.joueurs[pi];
      if (niveauBotPlay(joueur)) {
        ecranBotPlay(joueur, () => {
          partie.dispatch({ cle: partie.state.id + '-trio-' + joueur.id,
            type: 'reponse', joueurId: joueur.id,
            valeur: trioSuperI(proto.profils, niveauBotPlay(joueur)) });
          pi++; composer();
        });
        return;
      }
      ecranPassage(joueur, 'Choisis 3 profils en secret.', () => {
        const choisis = new Set();
        montrer('<p class="partie-etape">Composition · ' + escP(joueur.pseudo) + '</p><h2>Choisis ton trio</h2>' + chronoHtml() +
          '<div class="choix-partie">' + proto.profils.map((p) => '<button type="button" aria-pressed="false" data-profil="' + escP(p) + '">' + escP(p) + '</button>').join('') + '</div>' +
          bouton('p-valider', 'Valider mon trio (0/3)'));
        const valider = document.getElementById('p-valider');
        contenu.querySelectorAll('[data-profil]').forEach((b) => b.addEventListener('click', () => {
          const p = b.dataset.profil;
          if (choisis.has(p)) { choisis.delete(p); b.classList.remove('choisi');
            b.setAttribute('aria-pressed', 'false'); }
          else if (choisis.size < 3) { choisis.add(p); b.classList.add('choisi');
            b.setAttribute('aria-pressed', 'true'); }
          valider.textContent = 'Valider mon trio (' + choisis.size + '/3)';
        }));
        let fini = false;
        const finir = () => {
          if (fini) return; fini = true;
          arreterChrono();
          partie.dispatch({ cle: partie.state.id + '-trio-' + joueur.id, type:'reponse', joueurId: joueur.id, valeur:[...choisis] });
          pi++; composer();
        };
        valider.addEventListener('click', () => { if (choisis.size === 3) finir(); });
        demarrerChrono(partie.timer.questionSec, finir);
      });
    };
    const voter = () => {
      const trios = partie.state.joueurs.map((j) => ({ joueur:j, trio: (partie.state.reponses[j.id] || {}).valeur || [] }));
      let vi = 0;
      const tourVote = () => {
        if (vi >= partie.state.joueurs.length) {
          partie.resolveRound();
          montrer('<p class="partie-etape">Résultat du vote</p><h2>Les trios</h2>' +
            trios.map((t) => '<p class="partie-note"><b>' + escP(t.joueur.pseudo) + '</b> : ' + t.trio.map(escP).join(' · ') + '</p>').join('') +
            scoresHtml() + bouton('p-suite', 'Voir les résultats'));
          document.getElementById('p-suite').addEventListener('click', uneFois(ecranResultats));
          return;
        }
        const joueur = partie.state.joueurs[vi];
        if (niveauBotPlay(joueur)) {
          ecranBotPlay(joueur, () => {
            const cible = voteTrioSuperI(trios, joueur.id,
              niveauBotPlay(joueur));
            if (cible) partie.dispatch({
              cle: partie.state.id + '-vote-' + joueur.id,
              type: 'vote', joueurId: joueur.id, cibleId: cible });
            vi++; tourVote();
          });
          return;
        }
        ecranPassage(joueur, 'Vote pour le trio d’un autre joueur.', () => {
          montrer('<p class="partie-etape">Vote · ' + escP(joueur.pseudo) + '</p><h2>Quel trio mérite de gagner ?</h2>' + chronoHtml() +
            '<div class="choix-partie">' + trios.filter((t) => t.joueur.id !== joueur.id)
              .map((t) => '<button type="button" data-vote="' + escP(t.joueur.id) + '"><b>' + escP(t.joueur.pseudo) + '</b><br>' + (Array.isArray(t.trio) ? t.trio : []).map(escP).join(' · ') + '</button>').join('') + '</div>');
          let fini = false;
          const finir = (cible) => {
            if (fini) return; fini = true;
            arreterChrono();
            if (cible) partie.dispatch({ cle: partie.state.id + '-vote-' + joueur.id, type:'vote', joueurId: joueur.id, cibleId: cible });
            vi++; tourVote();
          };
          contenu.querySelectorAll('[data-vote]').forEach((b) => b.addEventListener('click', () => finir(b.dataset.vote)));
          demarrerChrono(partie.timer.voteSec, () => finir(null));
        });
      };
      tourVote();
    };
    composer();
  }

  /* --- Prototype 3 : bluff / secret (L'imposteur) --- */
  function jouerImposteur() {
    const joueurs = partie.state.joueurs;
    const imposteur = joueurs[Math.floor(Math.random() * joueurs.length)];
    const heros = proto.heros[Math.floor(Math.random() * proto.heros.length)];
    partie.setGameSecret({ imposteurId: imposteur.id, heros });
    for (const j of joueurs) partie.setSecret(j.id, j.id === imposteur.id
      ? { role:'imposteur', info:'Tu es l’imposteur. Tu ne connais pas le héros secret. Bluffe !' }
      : { role:'innocent', info:'Héros secret : ' + heros });
    partie.manifest.score = ({ joueur, votes }) => {
      const votesContre = Object.values(votes).filter((v) => v.cibleId === imposteur.id).length;
      const demasque = votesContre > joueurs.length / 2;
      if (joueur.id === imposteur.id) return { delta: demasque ? 0 : 150, correct: !demasque };
      const monVote = votes[joueur.id] && votes[joueur.id].cibleId;
      return { delta: monVote === imposteur.id ? 100 : 0, correct: monVote === imposteur.id };
    };
    partie.startRound({ type:'bluff', enonce:'Donne un indice sans révéler le héros' });
    let pi = 0;
    const reveler = () => {
      if (pi >= joueurs.length) return indices();
      const joueur = joueurs[pi];
      if (niveauBotPlay(joueur)) {
        /* Secret du bot jamais affiché. */
        ecranBotPlay(joueur, () => { pi++; reveler(); });
        return;
      }
      ecranPassage(joueur, 'Lis ton rôle secret, puis cache l’écran.', () => {
        montrer('<p class="partie-etape">Ton secret · ' + escP(joueur.pseudo) + '</p><h2>' + escP(partie.privateFor(joueur.id).info) + '</h2>' +
          bouton('p-cache', 'J’ai compris, je cache'));
        document.getElementById('p-cache').addEventListener('click',
          uneFois(() => { pi++; reveler(); }));
      });
    };
    const indices = () => {
      let ii = 0;
      const tour = () => {
        if (ii >= joueurs.length) return voter();
        const joueur = joueurs[ii];
        if (niveauBotPlay(joueur)) {
          ecranBotPlay(joueur, () => {
            partie.dispatch({ cle: partie.state.id + '-indice-' + joueur.id,
              type: 'reponse', joueurId: joueur.id,
              valeur: indiceImposteurSuperI(joueur.id === imposteur.id,
                heros, niveauBotPlay(joueur)) });
            ii++; tour();
          });
          return;
        }
        ecranPassage(joueur, 'Écris un indice court, à voix haute ensuite si vous voulez.', () => {
          montrer('<p class="partie-etape">Indice · ' + escP(joueur.pseudo) + '</p><h2>Ton indice</h2>' + chronoHtml() +
            '<input class="rech-input" id="p-indice" maxlength="60" autocomplete="off" placeholder="Un indice, pas le nom !">' +
            bouton('p-valider', 'Valider mon indice'));
          let fini = false;
          const finir = () => {
            if (fini) return; fini = true;
            arreterChrono();
            const champ = document.getElementById('p-indice');
            const v = (champ ? champ.value.trim() : '') || '(aucun indice)';
            partie.dispatch({ cle: partie.state.id + '-indice-' + joueur.id, type:'reponse', joueurId: joueur.id, valeur: v });
            ii++; tour();
          };
          document.getElementById('p-valider').addEventListener('click', finir);
          demarrerChrono(partie.timer.questionSec, finir);
        });
      };
      tour();
    };
    const voter = () => {
      let vi = 0;
      const tour = () => {
        if (vi >= joueurs.length) {
          partie.resolveRound();
          const votesContre = Object.values(partie.state.votes).filter((v) => v.cibleId === imposteur.id).length;
          const demasque = votesContre > joueurs.length / 2;
          montrer('<p class="partie-etape">Révélation</p><h2>' + (demasque ? '🎯 Imposteur démasqué !' : '🎭 L’imposteur s’en sort !') + '</h2>' +
            '<p class="partie-note">L’imposteur était <b>' + escP(imposteur.pseudo) + '</b>. Héros secret : ' + escP(heros) + '</p>' +
            joueurs.map((j) => '<p class="partie-note"><b>' + escP(j.pseudo) + '</b> : « ' + escP((partie.state.reponses[j.id] || {}).valeur || '') + ' »</p>').join('') +
            scoresHtml() + bouton('p-suite', 'Voir les résultats'));
          document.getElementById('p-suite').addEventListener('click', uneFois(ecranResultats));
          return;
        }
        const joueur = joueurs[vi];
        if (niveauBotPlay(joueur)) {
          ecranBotPlay(joueur, () => {
            partie.dispatch({ cle: partie.state.id + '-vote-' + joueur.id,
              type: 'vote', joueurId: joueur.id,
              cibleId: voteImposteurSuperI(joueurs, joueur, imposteur.id,
                niveauBotPlay(joueur)) });
            vi++; tour();
          });
          return;
        }
        ecranPassage(joueur, 'Vote pour le joueur que tu soupçonnes.', () => {
          montrer('<p class="partie-etape">Vote · ' + escP(joueur.pseudo) + '</p><h2>Qui est l’imposteur ?</h2>' + chronoHtml() +
            '<div class="choix-partie">' + joueurs.filter((j) => j.id !== joueur.id)
              .map((j) => '<button type="button" data-vote="' + escP(j.id) + '">' + escP(j.pseudo) + '</button>').join('') + '</div>');
          let fini = false;
          const finir = (cible) => {
            if (fini) return; fini = true;
            arreterChrono();
            if (cible) partie.dispatch({ cle: partie.state.id + '-vote-' + joueur.id, type:'vote', joueurId: joueur.id, cibleId: cible });
            vi++; tour();
          };
          contenu.querySelectorAll('[data-vote]').forEach((b) => b.addEventListener('click', () => finir(b.dataset.vote)));
          demarrerChrono(partie.timer.voteSec, () => finir(null));
        });
      };
      tour();
    };
    reveler();
  }

  function creerPartiePlay(humains, niveauxBots) {
    const manifest = { ...proto.manifest };
    partie = QIDUEL_ENGINE.createGame({ manifest, transport: QIDUEL_ENGINE.LocalTransport });
    botsPlay.clear();
    humains.slice(0, proto.manifest.joueursMax)
      .forEach(nom => partie.addPlayer({ pseudo: nom }));
    (niveauxBots || []).forEach(entree => {
      if (partie.state.joueurs.length >= proto.manifest.joueursMax) return;
      const niveau = typeof entree === 'object' ? entree.niveau : entree;
      const base = typeof entree === 'object' && entree.nom
        ? entree.nom : 'Spark';
      const pris = partie.state.joueurs.map(j => j.pseudo);
      const bot = BOT();
      const nom = bot && bot.nomLibre ? bot.nomLibre(base, pris) : base;
      const joueurBot = partie.addPlayer({ pseudo: nom });
      botsPlay.set(joueurBot.id, niveau);
    });
    partie.setPhase('salon');
    return partie;
  }
  function lancer(id, revanche) {
    annulerBotPlay();
    arreterChrono();
    if (typeof id !== 'string' || !id) return false;
    if (id.indexOf('foot-') === 0) {
      if (window.EMOVIE_JEUX_FOOT) { window.EMOVIE_JEUX_FOOT.ouvrir(id); return true; }
      if (window.EMOVIE_CHARGER_JEUX_FOOT) { window.EMOVIE_CHARGER_JEUX_FOOT(function () { window.EMOVIE_JEUX_FOOT.ouvrir(id); }); return true; }
      return false;
    }
    if (id === 'joueur-mystere-foot') {
      if (window.QIDUEL_DEFIS_FOOT) { window.QIDUEL_DEFIS_FOOT.ouvrir(); return true; }
      if (window.QIDUEL_CHARGER_DEFIS_FOOT) { window.QIDUEL_CHARGER_DEFIS_FOOT(function () { window.QIDUEL_DEFIS_FOOT.ouvrir(); }); return true; }
      return false;
    }
    proto = QIDUEL_PROTOTYPES.PAR_ID[id];
    if (!proto) return false;
    if (!revanche) botsMemorises = [];
    const noms = nomsLocaux();
    creerPartiePlay(noms.length ? noms : ['Toi'],
      revanche ? botsMemorises : []);
    if (typeof window.fermerFeuille === 'function') window.fermerFeuille();
    ecranRegles(() => {
      if (id === 'quiz-foot-express') jouerQuiz();
      else if (id === 'meilleur-trio') jouerTrio();
      else jouerImposteur();
    });
    return true;
  }
  window.QIDUEL_LANCER = lancer;
})();
