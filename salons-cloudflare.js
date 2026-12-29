'use strict';
/* eMovie — client salons Cloudflare (etape 2, en attente de deploiement).
   Tant que config.cloudflareUrl est vide, disponible() vaut false et
   l'ancien systeme Supabase reste seul en service : aucun faux online.
   Branchement a un jeu pilote a l'etape 3. */
const EMOVIE_SALONS_CF = (() => {
  const base = () => String((typeof QIDUEL_ONLINE !== 'undefined' &&
    QIDUEL_ONLINE.cloudflareUrl) || '').replace(/\/$/, '');
  const disponible = () => /^https:\/\//.test(base());

  async function jeton(pseudo) {
    const A = typeof window !== 'undefined' ? window.EMOVIE_AUTH : null;
    const session = A && A.sessionActuelle ? A.sessionActuelle() : null;
    if (session && session.access_token) return session.access_token;
    const r = await fetch(base() + '/invite', {
      method: 'POST', headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ pseudo }),
    });
    if (!r.ok) throw new Error('invite_indisponible');
    return (await r.json()).jeton;
  }

  async function creer({ format = '1v1', jeuId = '', pseudo, avatar = '' }) {
    if (!disponible()) throw new Error('salons_indisponibles');
    const t = await jeton(pseudo);
    const r = await fetch(base() + '/salons', {
      method: 'POST',
      headers: { 'content-type': 'application/json', authorization: 'Bearer ' + t },
      body: JSON.stringify({ format, jeuId, pseudo, avatar }),
    });
    if (!r.ok) throw new Error('creation_impossible');
    const data = await r.json();
    return { code: data.code, salon: data.salon, jeton: t };
  }

  // Ouvre le WebSocket du salon. onEtat(salon) a chaque changement,
  // onErreur(code) sur refus serveur. Renvoie { envoyer, fermer }.
  async function connecter(code, { pseudo, avatar = '', jeton: t0, onEtat, onErreur }) {
    if (!disponible()) throw new Error('salons_indisponibles');
    const t = t0 || await jeton(pseudo);
    const ws = new WebSocket(base().replace(/^http/, 'ws') +
      '/salons/' + encodeURIComponent(code) + '/ws?jeton=' + encodeURIComponent(t));
    ws.addEventListener('message', (e) => {
      let msg; try { msg = JSON.parse(e.data); } catch { return; }
      if (msg.type === 'etat' && onEtat) onEtat(msg.salon);
      if ((msg.type === 'erreur' || msg.type === 'expulse') && onErreur)
        onErreur(msg.erreur || 'expulse');
    });
    const pret = new Promise((res, rej) => {
      ws.addEventListener('open', res, { once: true });
      ws.addEventListener('error', rej, { once: true });
    });
    await pret;
    ws.send(JSON.stringify({ type: 'rejoindre', pseudo, avatar }));
    return {
      envoyer: (msg) => { if (ws.readyState === 1) ws.send(JSON.stringify(msg)); },
      fermer: () => { try { ws.close(); } catch { /* deja ferme */ } },
    };
  }

  return { disponible, creer, connecter };
})();
if (typeof window !== 'undefined') window.EMOVIE_SALONS_CF = EMOVIE_SALONS_CF;
if (typeof module !== 'undefined' && module.exports) module.exports = EMOVIE_SALONS_CF;
