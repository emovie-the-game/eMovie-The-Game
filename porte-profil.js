'use strict';
/* eMovie v1.0.7 — porte d'entrée : profil obligatoire.
   Création intéressante (aperçu vivant avatar/couleur/bannière,
   pseudo vérifié en direct), connexion Google, pseudo unique et
   immuable tranchés côté serveur (compte-online.js + SQL v1.0.7).
   Session déjà réclamée = accès hors ligne conservé (cache local,
   revérifié en arrière-plan quand le réseau répond).
   Premier lancement sans profil = internet requis, dit simplement.
   L'historique et la personnalisation de l'appareil sont préservés :
   le nom local actuel est proposé comme pseudo à réclamer. */
const EMOVIE_PORTE = (() => {
  const CLE_PORTE = 'emovie-porte-profil-v1';
  const CLE_BROUILLON = 'emovie-pseudo-brouillon-v1';
  const AVATARS = [
    ['q-duel', '⚔️'], ['ballon', '⚽'], ['etoile', '⭐'], ['clap', '🎬'],
    ['gardien', '🧤'], ['ninja', '🥷'], ['oscar', '🏆'], ['legende', '👑'],
    ['dragon', '🐉'], ['buteur', '🎯'],
  ];
  const COULEURS = ['#FF2E4D', '#22D3EE', '#A3E635', '#FBBF24', '#F472B6', '#D90429', '#FFFFFF'];
  const BANNIERES = [
    ['arene', 'linear-gradient(120deg,#D90429,#0B0B0B)'],
    ['duel', 'linear-gradient(100deg,#FF2E4D,#0B0B0B 52%,#FFFFFF)'],
    ['stade', 'linear-gradient(120deg,#14532d,#22C55E)'],
    ['shonen', 'linear-gradient(120deg,#831843,#F472B6)'],
    ['cinema', 'linear-gradient(120deg,#451a03,#FBBF24)'],
  ];
  const RESERVES = ['invite', 'invité', 'joueur', 'admin', 'administrateur',
    'emovie', 'moderateur', 'modérateur', 'support', 'systeme', 'système', 'officiel'];

  /* ---------- Logique pure (testable sous Node) ---------- */

  /* Miroir client de la forme serveur : le serveur tranche toujours. */
  function pseudoPropre(pseudo) {
    const v = String(pseudo || '').trim().replace(/\s+/g, ' ');
    if (v.length < 3 || v.length > 20) return '';
    if (!/^[A-Za-zÀ-ÖØ-öø-ÿ0-9][A-Za-zÀ-ÖØ-öø-ÿ0-9 _.\-]*$/.test(v)) return '';
    if (RESERVES.includes(v.toLowerCase())) return '';
    return v;
  }

  /* Décision de porte : cache local (déjà réclamé sur cet appareil),
     état serveur (null si pas encore connu), réseau présent ou non.
     'passer' = entrer ; 'verifier' = attendre le serveur ;
     'creation' = écran de création ; 'horsligne' = internet requis. */
  function decisionPorte(cache, etat, enLigne) {
    if (etat && etat.google && etat.reclame) return 'passer';
    if (cache && cache.pseudo) {
      if (!enLigne || !etat) return 'passer';
      if (etat.google && !etat.reclame && !etat.indisponible) return 'creation';
      if (!etat.google && etat.info && etat.info.invite) return 'creation';
      return 'passer';
    }
    if (!enLigne) return 'horsligne';
    if (!etat) return 'verifier';
    if (etat.indisponible) return 'indisponible';
    return 'creation';
  }

  const api = { pseudoPropre, decisionPorte, CLE_PORTE, CLE_BROUILLON };
  if (typeof document === 'undefined' || typeof localStorage === 'undefined') return api;

  /* ---------- État navigateur ---------- */
  const esc = (s) => String(s ?? '').replace(/[&<>"'`]/g,
    (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;', '`': '&#96;' }[c]));
  const lire = (cle) => { try { return JSON.parse(localStorage.getItem(cle) || 'null'); } catch { return null; } };
  const ecrire = (cle, v) => { try { v === null ? localStorage.removeItem(cle) : localStorage.setItem(cle, JSON.stringify(v)); } catch {} };

  function profilLocal() {
    const S = window.QIDUEL_SOCIAL;
    const etat = (S && S.etat && S.etat()) || {};
    return { profil: etat.profil || {}, parties: (etat.historique || []).length };
  }

  function brouillonInitial() {
    const sauve = lire(CLE_BROUILLON);
    if (sauve && typeof sauve === 'object') return {
      pseudo: String(sauve.pseudo || ''), avatar: sauve.avatar || 'q-duel',
      couleur: sauve.couleur || '#FF2E4D', banniere: sauve.banniere || 'duel',
    };
    const { profil } = profilLocal();
    const nom = String(profil.pseudo || '').trim();
    return {
      pseudo: (nom && !RESERVES.includes(nom.toLowerCase())) ? nom.slice(0, 20) : '',
      avatar: profil.avatar || 'q-duel',
      couleur: /^#[0-9a-fA-F]{6}$/.test(profil.couleur || '') ? profil.couleur : '#FF2E4D',
      banniere: profil.banniere || 'duel',
    };
  }

  let brouillon = brouillonInitial();
  let googleConnecte = false;
  let dispo = { etat: 'inconnu', message: '' }; // inconnu|verification|libre|pris|forme|indisponible
  let minuteurDispo = null;
  let etape = 'verification';

  function installerCss() {
    if (document.getElementById('porte-profil-css')) return;
    const st = document.createElement('style');
    st.id = 'porte-profil-css';
    st.textContent = `
#porte-profil{position:fixed;inset:0;z-index:200;overflow:auto;background:radial-gradient(120% 90% at 50% 0%,rgba(217,4,41,.35) 0%,#0B0B0B 55%,#0B0B0B 100%);color:#FFFFFF;padding:calc(20px + env(safe-area-inset-top)) 16px calc(28px + env(safe-area-inset-bottom));display:flex;justify-content:center}
.porte-carte{width:100%;max-width:520px;margin:auto;display:grid;gap:16px}
.porte-logo{justify-self:center;font-weight:950;font-size:15px;letter-spacing:.14em;text-transform:uppercase;color:#FF2E4D}
.porte-titre{font-size:clamp(30px,8vw,42px);line-height:1.05;margin:0;text-align:center;font-weight:950}
.porte-titre .accent{color:#FF2E4D}
.porte-sous{margin:0;text-align:center;color:#C9C9C9;line-height:1.45}
.porte-apercu{border-radius:28px;padding:22px 20px;border:1px solid rgba(255,255,255,.22);box-shadow:0 24px 60px rgba(0,0,0,.45);display:grid;justify-items:center;gap:8px;text-align:center;transition:background .25s}
.porte-avatar{width:84px;height:84px;border-radius:50%;display:grid;place-items:center;font-size:42px;background:rgba(11,11,11,.55);border:4px solid #FF2E4D}
.porte-pseudo-apercu{font-size:26px;font-weight:950;overflow-wrap:anywhere}
.porte-apercu small{color:rgba(255,255,255,.85);font-weight:700}
.porte-bloc{background:rgba(255,255,255,.06);border:1px solid rgba(255,255,255,.14);border-radius:24px;padding:16px;display:grid;gap:12px}
.porte-label{font-weight:900;font-size:14px;letter-spacing:.04em}
.porte-input{width:100%;box-sizing:border-box;border-radius:16px;border:2px solid rgba(255,255,255,.25);background:#171717;color:#FFFFFF;font-size:19px;font-weight:800;padding:14px 16px;outline:none}
.porte-input:focus{border-color:#FF2E4D;box-shadow:0 0 14px rgba(217,4,41,.45)}
.porte-dispo{font-weight:800;min-height:22px;margin:0}
.porte-dispo.libre{color:#A3E635}.porte-dispo.pris,.porte-dispo.forme{color:#FDA4AF}
.porte-dispo.verification,.porte-dispo.indisponible{color:#FBBF24}
.porte-choix{display:flex;flex-wrap:wrap;gap:8px}
.porte-choix button{border:2px solid rgba(255,255,255,.2);background:rgba(255,255,255,.07);color:#FFFFFF;border-radius:16px;min-width:48px;height:48px;font-size:22px;cursor:pointer;padding:0 10px}
.porte-choix button.choisi{border-color:#FF2E4D;background:rgba(217,4,41,.22);box-shadow:0 0 12px rgba(255,46,77,.55)}
.porte-choix .pastille-couleur{border-radius:50%;min-width:48px;width:48px;height:48px}
.porte-choix .pastille-banniere{min-width:64px;border-radius:14px}
.porte-regles{display:grid;gap:8px;margin:0;padding:0;list-style:none}
.porte-regles li{background:rgba(255,255,255,.06);border:1px solid rgba(255,255,255,.12);border-radius:16px;padding:10px 14px;font-weight:750;line-height:1.35}
.porte-cta{border:0;border-radius:20px;padding:17px 20px;font-size:18px;font-weight:950;cursor:pointer;background:linear-gradient(100deg,#FF2E4D,#D90429);color:#FFFFFF;box-shadow:0 0 22px rgba(217,4,41,.55)}
.porte-cta:disabled{opacity:.45;cursor:not-allowed;box-shadow:none}
.porte-cta-google{background:#FFFFFF;color:#0B0B0B;box-shadow:0 16px 36px rgba(0,0,0,.35)}
.porte-secondaire{border:2px solid rgba(255,255,255,.3);background:transparent;color:#FFFFFF;border-radius:20px;padding:14px 20px;font-size:16px;font-weight:900;cursor:pointer}
.porte-note{margin:0;text-align:center;color:#C9C9C9;font-size:14px;line-height:1.45}
.porte-attente{display:grid;justify-items:center;gap:14px;padding:48px 0;text-align:center}
.porte-spinner{width:46px;height:46px;border-radius:50%;border:5px solid rgba(255,255,255,.2);border-top-color:#FF2E4D;animation:porte-tourne .9s linear infinite}
@keyframes porte-tourne{to{transform:rotate(360deg)}}
@media (prefers-reduced-motion:reduce){.porte-spinner{animation:none}.porte-apercu{transition:none}}`;
    document.head.appendChild(st);
  }

  function racine() {
    installerCss();
    let el = document.getElementById('porte-profil');
    if (!el) {
      el = document.createElement('div');
      el.id = 'porte-profil';
      el.setAttribute('role', 'dialog');
      el.setAttribute('aria-modal', 'true');
      el.setAttribute('aria-label', 'Crée ton profil eMovie');
      document.body.appendChild(el);
    }
    return el;
  }

  function fermer() {
    const el = document.getElementById('porte-profil');
    if (el) el.remove();
  }

  function apercuHtml() {
    const av = AVATARS.find((a) => a[0] === brouillon.avatar) || AVATARS[0];
    const ban = BANNIERES.find((b) => b[0] === brouillon.banniere) || BANNIERES[1];
    const { parties } = profilLocal();
    return `<div class="porte-apercu" style="background:${ban[1]}">
      <div class="porte-avatar" style="border-color:${esc(brouillon.couleur)}">${av[1]}</div>
      <div class="porte-pseudo-apercu">${esc(brouillon.pseudo.trim() || 'Ton pseudo')}</div>
      <small>${parties > 0 ? parties + ' partie' + (parties > 1 ? 's' : '') + ' déjà sur cet appareil, gardée' + (parties > 1 ? 's' : '') : 'Ton identité dans tout eMovie'}</small>
    </div>`;
  }

  function rendreCreation() {
    etape = 'creation';
    const el = racine();
    const propre = pseudoPropre(brouillon.pseudo);
    const peutContinuer = !!propre && dispo.etat === 'libre';
    el.innerHTML = `<div class="porte-carte">
      <div class="porte-logo">eMovie : The Game</div>
      <h1 class="porte-titre">Crée ton <span class="accent">profil</span> 🎬</h1>
      <p class="porte-sous">Un pseudo unique, à toi seul, pour tes amis, le classement et ta progression.</p>
      ${apercuHtml()}
      <div class="porte-bloc">
        <label class="porte-label" for="porte-pseudo">Ton pseudo</label>
        <input class="porte-input" id="porte-pseudo" maxlength="20" autocomplete="off"
          autocapitalize="off" spellcheck="false" placeholder="Ex. Dawells77"
          value="${esc(brouillon.pseudo)}">
        <p class="porte-dispo ${esc(dispo.etat)}" id="porte-dispo" aria-live="polite">${esc(dispo.message)}</p>
        <span class="porte-label">Avatar</span>
        <div class="porte-choix" role="group" aria-label="Choisis ton avatar">
          ${AVATARS.map((a) => `<button type="button" data-avatar="${a[0]}" class="${a[0] === brouillon.avatar ? 'choisi' : ''}" aria-label="Avatar ${a[1]}">${a[1]}</button>`).join('')}
        </div>
        <span class="porte-label">Couleur</span>
        <div class="porte-choix" role="group" aria-label="Choisis ta couleur">
          ${COULEURS.map((c) => `<button type="button" data-couleur="${c}" class="pastille-couleur ${c === brouillon.couleur ? 'choisi' : ''}" style="background:${c}" aria-label="Couleur ${c}"></button>`).join('')}
        </div>
        <span class="porte-label">Bannière</span>
        <div class="porte-choix" role="group" aria-label="Choisis ta bannière">
          ${BANNIERES.map((b) => `<button type="button" data-banniere="${b[0]}" class="pastille-banniere ${b[0] === brouillon.banniere ? 'choisi' : ''}" style="background:${b[1]}" aria-label="Bannière ${b[0]}"></button>`).join('')}
        </div>
      </div>
      <ul class="porte-regles">
        <li>👤 Un seul pseudo par compte</li>
        <li>🔒 Unique : si un pseudo est déjà pris, impossible de le prendre</li>
        <li>⏳ Impossible à changer pour le moment, choisis-le bien</li>
      </ul>
      ${googleConnecte
        ? `<button class="porte-cta" type="button" id="porte-reclamer" ${peutContinuer ? '' : 'disabled'}>Réclamer ce pseudo</button>`
        : `<button class="porte-cta porte-cta-google" type="button" id="porte-google" ${peutContinuer ? '' : 'disabled'}>Continuer avec Google</button>
           <p class="porte-note">Première fois : internet requis. Ensuite, tu pourras jouer hors ligne.<br>
           Ton email Google ne sera jamais montré aux autres joueurs.</p>`}
    </div>`;

    const input = el.querySelector('#porte-pseudo');
    input.addEventListener('input', () => {
      brouillon.pseudo = input.value;
      ecrire(CLE_BROUILLON, brouillon);
      const ap = el.querySelector('.porte-pseudo-apercu');
      if (ap) ap.textContent = brouillon.pseudo.trim() || 'Ton pseudo';
      programmerDispo();
    });
    el.querySelectorAll('[data-avatar]').forEach((b) => b.onclick = () => {
      brouillon.avatar = b.dataset.avatar; ecrire(CLE_BROUILLON, brouillon); rendreCreation();
    });
    el.querySelectorAll('[data-couleur]').forEach((b) => b.onclick = () => {
      brouillon.couleur = b.dataset.couleur; ecrire(CLE_BROUILLON, brouillon); rendreCreation();
    });
    el.querySelectorAll('[data-banniere]').forEach((b) => b.onclick = () => {
      brouillon.banniere = b.dataset.banniere; ecrire(CLE_BROUILLON, brouillon); rendreCreation();
    });
    const btnGoogle = el.querySelector('#porte-google');
    if (btnGoogle) btnGoogle.onclick = async () => {
      ecrire(CLE_BROUILLON, brouillon);
      btnGoogle.disabled = true;
      try { await window.EMOVIE_COMPTE.connexionGoogle(); }
      catch (e) { dispo = { etat: 'indisponible', message: e.message || 'Connexion Google indisponible.' }; rendreCreation(); }
    };
    const btnReclamer = el.querySelector('#porte-reclamer');
    if (btnReclamer) btnReclamer.onclick = rendreConfirmation;
  }

  function programmerDispo() {
    clearTimeout(minuteurDispo);
    const propre = pseudoPropre(brouillon.pseudo);
    if (!brouillon.pseudo.trim()) {
      dispo = { etat: 'inconnu', message: '' };
    } else if (!propre) {
      dispo = { etat: 'forme', message: '3 à 20 caractères : lettres, chiffres, espace, tiret ou point.' };
    } else {
      dispo = { etat: 'verification', message: 'Vérification…' };
      minuteurDispo = setTimeout(verifierDispo, 450);
    }
    majDispo();
  }

  function majDispo() {
    const el = document.getElementById('porte-profil');
    if (!el || etape !== 'creation') return;
    const zone = el.querySelector('#porte-dispo');
    if (zone) { zone.className = 'porte-dispo ' + dispo.etat; zone.textContent = dispo.message; }
    const peut = !!pseudoPropre(brouillon.pseudo) && dispo.etat === 'libre';
    const btn = el.querySelector('#porte-google, #porte-reclamer');
    if (btn) btn.disabled = !peut;
  }

  async function verifierDispo() {
    const demande = pseudoPropre(brouillon.pseudo);
    if (!demande) return;
    try {
      const r = await window.EMOVIE_COMPTE.pseudoDisponible(demande);
      if (pseudoPropre(brouillon.pseudo) !== demande) return; // saisie dépassée
      dispo = r.disponible
        ? { etat: 'libre', message: '✅ ' + (r.message || 'Pseudo libre, il peut être à toi.') }
        : { etat: 'pris', message: '❌ ' + (r.message || 'Ce pseudo est déjà pris. Choisis-en un autre.') };
    } catch (e) {
      if (pseudoPropre(brouillon.pseudo) !== demande) return;
      dispo = { etat: 'indisponible', message: (e && e.code === 'indisponible')
        ? 'Vérification bientôt disponible, réessaie dans un instant.'
        : ((e && e.message) || 'Vérification impossible, réessaie.') };
    }
    majDispo();
  }

  function rendreConfirmation() {
    etape = 'confirmation';
    const el = racine();
    el.innerHTML = `<div class="porte-carte">
      <div class="porte-logo">eMovie : The Game</div>
      <h1 class="porte-titre">C'est <span class="accent">définitif</span> 🔒</h1>
      ${apercuHtml()}
      <ul class="porte-regles">
        <li>👤 <b>${esc(pseudoPropre(brouillon.pseudo))}</b> sera ton seul pseudo</li>
        <li>⏳ Tu ne pourras pas le changer pour le moment</li>
      </ul>
      <button class="porte-cta" type="button" id="porte-confirmer">Oui, c'est mon pseudo</button>
      <button class="porte-secondaire" type="button" id="porte-modifier">Modifier</button>
      <p class="porte-dispo pris" id="porte-erreur" aria-live="polite"></p>
    </div>`;
    el.querySelector('#porte-modifier').onclick = rendreCreation;
    el.querySelector('#porte-confirmer').onclick = async (ev) => {
      const btn = ev.currentTarget;
      btn.disabled = true;
      btn.textContent = 'Réclamation…';
      try {
        const { profil } = profilLocal();
        const r = await window.EMOVIE_COMPTE.reclamerPseudo(
          pseudoPropre(brouillon.pseudo), brouillon.avatar, profil.presentation || null);
        /* Personnalisation choisie ici = personnalisation locale,
           historique intact. */
        const S = window.QIDUEL_SOCIAL;
        if (S && S.etat && S.sauver) {
          const etatSocial = S.etat();
          etatSocial.profil.avatar = brouillon.avatar;
          etatSocial.profil.couleur = brouillon.couleur;
          etatSocial.profil.banniere = brouillon.banniere;
          S.sauver();
        }
        ecrire(CLE_PORTE, { pseudo: r.pseudo, publicId: r.publicId, le: Date.now() });
        ecrire(CLE_BROUILLON, null);
        fermer();
        window.toast?.('Bienvenue ' + r.pseudo + ' 🎬 Ton pseudo est à toi seul.');
      } catch (e) {
        btn.disabled = false;
        btn.textContent = "Oui, c'est mon pseudo";
        const zone = el.querySelector('#porte-erreur');
        if (zone) zone.textContent = (e && e.message) || 'Ça n’a pas marché, réessaie.';
        if (e && /déjà pris/.test(e.message || '')) {
          dispo = { etat: 'pris', message: '❌ Ce pseudo est déjà pris. Choisis-en un autre.' };
        }
      }
    };
  }

  function rendreAttente(titre, texte, avecReessai) {
    etape = 'attente';
    const el = racine();
    el.innerHTML = `<div class="porte-carte">
      <div class="porte-logo">eMovie : The Game</div>
      <div class="porte-attente">
        ${avecReessai ? '' : '<div class="porte-spinner" aria-hidden="true"></div>'}
        <h1 class="porte-titre">${esc(titre)}</h1>
        <p class="porte-sous">${esc(texte)}</p>
        ${avecReessai ? '<button class="porte-cta" type="button" id="porte-reessayer">Réessayer</button>' : ''}
      </div>
    </div>`;
    const btn = el.querySelector('#porte-reessayer');
    if (btn) btn.onclick = () => verifier(true);
  }

  async function verifier(force) {
    const cache = lire(CLE_PORTE);
    const enLigne = navigator.onLine !== false;
    let decision = decisionPorte(cache, null, enLigne);
    if (decision === 'passer' && !force) {
      /* Déjà réclamé sur cet appareil : on entre, même hors ligne,
         et on revérifie en arrière-plan si le réseau répond. */
      fermer();
      if (!enLigne) return;
    } else if (decision === 'horsligne') {
      rendreAttente('Internet requis 📶',
        'La première création de profil a besoin d’internet. Ensuite, tu pourras jouer hors ligne.', true);
      return;
    } else {
      rendreAttente('Un instant…', 'On vérifie ton profil.');
    }
    let etat = null;
    try { etat = await window.EMOVIE_COMPTE.etatProfilGoogle(); } catch { etat = null; }
    decision = decisionPorte(cache, etat, enLigne);
    if (decision === 'passer') {
      if (etat && etat.google && etat.reclame) {
        ecrire(CLE_PORTE, { pseudo: etat.pseudo, publicId: etat.publicId || '', le: Date.now() });
        const S = window.QIDUEL_SOCIAL;
        if (S && S.etat && S.sauver) {
          const etatSocial = S.etat();
          if (etatSocial.profil.pseudo !== etat.pseudo) {
            etatSocial.profil.pseudo = etat.pseudo;
            etatSocial.profil.pseudoReclame = true;
            S.sauver();
          }
        }
      }
      fermer();
      return;
    }
    if (decision === 'indisponible') {
      rendreAttente('Presque prêt ⏳',
        'La création de profil arrive très bientôt. Réessaie dans un instant.', true);
      return;
    }
    googleConnecte = !!(etat && etat.google);
    rendreCreation();
    programmerDispo();
  }

  api.verifier = verifier;
  api.ouvrir = () => verifier(true);

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', () => verifier(false));
  } else {
    setTimeout(() => verifier(false), 0);
  }
  return api;
})();
if (typeof window !== 'undefined') window.EMOVIE_PORTE = EMOVIE_PORTE;
if (typeof module !== 'undefined' && module.exports) module.exports = EMOVIE_PORTE;
