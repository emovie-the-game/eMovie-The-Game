'use strict';
const $ = (s) => document.querySelector(s);
const $$ = (s) => [...document.querySelectorAll(s)];

/* Réglages. Zoom libre par défaut : le plein écran exact ne verrouille
   l'agrandissement que si le joueur l'a explicitement activé (choix
   stocké « oui ») ; sans choix stocké, on ne verrouille jamais. */
const metaViewport = document.querySelector('meta[name="viewport"]');
const VP_VERROUILLE = 'width=device-width, initial-scale=1, maximum-scale=1, user-scalable=no, viewport-fit=cover';
const VP_LIBRE = 'width=device-width, initial-scale=1, viewport-fit=cover';
const lireChoix = (cle) => { try { return localStorage.getItem(cle); } catch { return null; } };
const ecrireChoix = (cle, valeur) => { try { localStorage.setItem(cle, valeur); } catch {} };
const systemeReduit = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches;
const mouvementReduit = () =>
  document.body.classList.contains('anim-reduites') || systemeReduit();
const comportementScroll = () => (mouvementReduit() ? 'auto' : 'smooth');
function appliquerReglages() {
  const plein = lireChoix('qiduel-plein-ecran') === 'oui';
  const choixAnim = lireChoix('qiduel-anim-reduites');
  const animReduites = choixAnim ? choixAnim === 'oui' : systemeReduit();
  metaViewport.setAttribute('content', plein ? VP_VERROUILLE : VP_LIBRE);
  document.body.classList.toggle('anim-reduites', animReduites);
  const c1 = $('#reg-plein-ecran'); if (c1) c1.checked = plein;
  const c2 = $('#reg-anim'); if (c2) c2.checked = animReduites;
  const c3 = $('#reg-vibration'); if (c3) c3.checked = lireChoix('qiduel-vibration') === 'oui' || !lireChoix('qiduel-vibration');
}
appliquerReglages();

/* Feuilles (dialogues modaux) : gestion centrale, y compris pour les
   feuilles créées par les autres modules. Toute fermeture — bouton,
   fond, Échap, retour Android ou module qui retire la classe — émet
   « emovie:feuille-fermee » (detail.id) pour que les modules puissent
   arrêter leurs minuteurs, polls et abonnements. */
let feuilleOuverte = null;
let focusAvantFeuille = null;
let entreeHistoriqueFeuille = false;
let ignorerProchainPop = false;
let fermetureParRetour = false;
let transitionFeuille = false;
const feuillesOuvertes = new Set();
const feuillesObservees = new WeakSet();

function etiqueterFeuille(f) {
  f.setAttribute('role', 'dialog');
  f.setAttribute('aria-modal', 'true');
  if (!f.hasAttribute('tabindex')) f.setAttribute('tabindex', '-1');
  f.setAttribute('aria-hidden', f.classList.contains('ouvert') ? 'false' : 'true');
  if (!f.getAttribute('aria-labelledby') && !f.getAttribute('aria-label')) {
    const titre = f.querySelector('h2, h3');
    if (titre) {
      if (!titre.id && f.id) titre.id = f.id + '-titre';
      if (titre.id) f.setAttribute('aria-labelledby', titre.id);
      else f.setAttribute('aria-label', titre.textContent.trim());
    } else if (f.id) f.setAttribute('aria-label', f.id.replace(/^feuille-/, '').replace(/-/g, ' '));
  }
}
function elementsFocusables(f) {
  return [...f.querySelectorAll(
    'a[href], button:not([disabled]), input:not([disabled]):not([type="hidden"]),' +
    'select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])'
  )].filter((el) => !el.hidden && el.getClientRects().length);
}
function pousserHistoriqueFeuille() {
  if (entreeHistoriqueFeuille) return;
  try {
    history.pushState({ emovieFeuille: true }, '', location.href);
    entreeHistoriqueFeuille = true;
  } catch {}
}
function fermerAutresEcrans(saufId) {
  transitionFeuille = true;
  $$('.feuille.ouvert').forEach((f) => {
    if (f.id !== saufId) { f.classList.remove('ouvert'); surFermetureFeuille(f); }
  });
  transitionFeuille = false;
  if (saufId !== 'mj20') document.getElementById('mj20')?.remove();
  if (!$$('.feuille.ouvert').length) $('#fond')?.classList.remove('ouvert');
}
function surOuvertureFeuille(f) {
  fermerAutresEcrans(f.id);
  if (feuillesOuvertes.has(f)) return;
  feuillesOuvertes.add(f);
  feuilleOuverte = f;
  etiqueterFeuille(f);
  $('#fond')?.classList.add('ouvert');
  const actif = document.activeElement;
  if (actif && actif !== document.body && !f.contains(actif)) focusAvantFeuille = actif;
  pousserHistoriqueFeuille();
  if (!f.contains(document.activeElement)) {
    const champ = f.querySelector(
      'input[type="search"], input[type="text"], input:not([type])');
    (champ && champ.getClientRects().length ? champ : f)
      .focus({ preventScroll: true });
  }
}
function surFermetureFeuille(f) {
  if (!feuillesOuvertes.has(f)) return;
  feuillesOuvertes.delete(f);
  etiqueterFeuille(f);
  const reste = $$('.feuille.ouvert');
  feuilleOuverte = reste[reste.length - 1] || null;
  if (!reste.length) $('#fond')?.classList.remove('ouvert');
  document.dispatchEvent(new CustomEvent('emovie:feuille-fermee', {
    bubbles: true, detail: { id: f.id, feuille: f },
  }));
  if (reste.length || transitionFeuille) return;
  /* Consommer l'entrée d'historique posée à l'ouverture, sauf si c'est
     le retour Android qui vient de la consommer. */
  if (entreeHistoriqueFeuille && !fermetureParRetour) {
    entreeHistoriqueFeuille = false;
    ignorerProchainPop = true;
    try { history.back(); } catch { ignorerProchainPop = false; }
  }
  const actif = document.activeElement;
  if (focusAvantFeuille && focusAvantFeuille.isConnected &&
      focusAvantFeuille.getClientRects().length &&
      (!actif || actif === document.body || f.contains(actif))) {
    focusAvantFeuille.focus({ preventScroll: true });
  }
  focusAvantFeuille = null;
}
function preparerFeuille(f) {
  if (!f || feuillesObservees.has(f)) return;
  feuillesObservees.add(f);
  etiqueterFeuille(f);
  new MutationObserver(() => {
    if (f.classList.contains('ouvert')) surOuvertureFeuille(f);
    else surFermetureFeuille(f);
  }).observe(f, { attributes: true, attributeFilter: ['class'] });
  if (f.classList.contains('ouvert')) surOuvertureFeuille(f);
}
$$('.feuille').forEach(preparerFeuille);
/* Feuilles créées plus tard par les modules (catalogue, soirée, salon…). */
new MutationObserver((mutations) => {
  mutations.forEach((m) => m.addedNodes.forEach((noeud) => {
    if (noeud.nodeType !== 1) return;
    if (noeud.classList?.contains('feuille')) preparerFeuille(noeud);
    noeud.querySelectorAll?.('.feuille').forEach(preparerFeuille);
  }));
}).observe(document.body, { childList: true });

function ouvrirFeuille(id) {
  const cible = document.getElementById(id);
  if (!cible) return;
  preparerFeuille(cible);
  transitionFeuille = true;
  $$('.feuille.ouvert').forEach((f) => {
    if (f !== cible) { f.classList.remove('ouvert'); surFermetureFeuille(f); }
  });
  transitionFeuille = false;
  cible.classList.add('ouvert');
  surOuvertureFeuille(cible);
}
function fermerFeuille() {
  document.getElementById('mj20')?.remove();
  $$('.feuille.ouvert').forEach((f) => {
    f.classList.remove('ouvert');
    surFermetureFeuille(f);
  });
  $('#fond')?.classList.remove('ouvert');
  feuilleOuverte = null;
}
$('#fond').addEventListener('click', fermerFeuille);
document.addEventListener('keydown', (e) => {
  if (e.key === 'Escape' && document.getElementById('mj20')) { fermerFeuille(); return; }
  if (document.querySelector('.ecran-partie.ouvert')) return;
  const ouverte = feuilleOuverte && feuilleOuverte.classList.contains('ouvert')
    ? feuilleOuverte : $$('.feuille.ouvert').pop();
  if (!ouverte) return;
  if (e.key === 'Escape') { fermerFeuille(); return; }
  if (e.key !== 'Tab') return;
  /* Piège à focus léger : Tab boucle dans la feuille ouverte. */
  const focusables = elementsFocusables(ouverte);
  if (!focusables.length) { e.preventDefault(); ouverte.focus({ preventScroll: true }); return; }
  const premier = focusables[0];
  const dernier = focusables[focusables.length - 1];
  if (e.shiftKey && (document.activeElement === premier || !ouverte.contains(document.activeElement))) {
    e.preventDefault(); dernier.focus({ preventScroll: true });
  } else if (!e.shiftKey && (document.activeElement === dernier || !ouverte.contains(document.activeElement))) {
    e.preventDefault(); premier.focus({ preventScroll: true });
  }
});
/* Retour Android / navigateur : ferme la feuille au lieu de quitter l'app. */
window.addEventListener('popstate', () => {
  if (ignorerProchainPop) {
    ignorerProchainPop = false;
    /* Une feuille rouverte entre-temps récupère son entrée d'historique. */
    if ($$('.feuille.ouvert').length) pousserHistoriqueFeuille();
    return;
  }
  if (!$$('.feuille.ouvert').length && !document.getElementById('mj20')) return;
  fermetureParRetour = true;
  entreeHistoriqueFeuille = false;
  fermerFeuille();
  fermetureParRetour = false;
});
$$('[data-ouvrir]').forEach((b) => b.addEventListener('click', () => ouvrirFeuille(b.dataset.ouvrir)));
$$('[data-fermer]').forEach((b) => b.addEventListener('click', fermerFeuille));

/* Réglages injectés par d'autres modules : étiqueter leurs cases aussi. */
function etiqueterReglages() {
  $$('#feuille-reglages .reglage input[type="checkbox"]').forEach((input) => {
    if (input.getAttribute('aria-label') || input.getAttribute('aria-labelledby')) return;
    if (input.id && document.querySelector('label[for="' + input.id + '"]')) return;
    const titre = input.closest('.reglage')?.querySelector('b');
    if (titre) input.setAttribute('aria-label', titre.textContent.trim());
  });
}
etiqueterReglages();
const feuilleReglages = $('#feuille-reglages');
if (feuilleReglages) {
  new MutationObserver(etiqueterReglages)
    .observe(feuilleReglages, { childList: true, subtree: true });
}

/* Toast */
let toastTimer = null;
function toast(msg) {
  const t = $('#toast');
  t.textContent = msg;
  t.classList.add('visible');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => t.classList.remove('visible'), 3200);
}

/* Réglages */
$('#reg-plein-ecran').addEventListener('change', (e) => {
  ecrireChoix('qiduel-plein-ecran', e.target.checked ? 'oui' : 'non');
  appliquerReglages();
  toast(e.target.checked ? 'Plein écran exact activé, zoom verrouillé' : 'Zoom libre activé');
});
$('#reg-anim').addEventListener('change', (e) => {
  ecrireChoix('qiduel-anim-reduites', e.target.checked ? 'oui' : 'non');
  appliquerReglages();
});

/* Code de salle : honnête, le online arrive à l'étape salons. */
$('#form-code').addEventListener('submit', (e) => {
  e.preventDefault();
  const code = $('#code').value.trim().toUpperCase();
  if (code.length < 4) { toast('Entre le code de salle de ton ami'); return; }
  ouvrirFeuille('feuille-rejoindre');
});

/* Mode local : squelette réel des joueurs, sauvegardé sur l'appareil. */
const COULEURS = ['#FF5A5F', '#22D3EE', '#A3E635', '#F472B6', '#FBBF24', '#22C55E'];
let joueurs = [];
try { joueurs = JSON.parse(localStorage.getItem('qiduel-joueurs-locaux') || '[]'); } catch { joueurs = []; }
function rendreJoueurs() {
  const ul = $('#liste-joueurs');
  ul.innerHTML = '';
  joueurs.forEach((nom, i) => {
    const li = document.createElement('li');
    const p = document.createElement('span');
    p.className = 'pastille-joueur';
    p.style.background = COULEURS[i % COULEURS.length];
    p.textContent = nom.slice(0, 1).toUpperCase();
    const t = document.createElement('span');
    t.textContent = nom;
    const x = document.createElement('button');
    x.type = 'button'; x.textContent = 'Retirer';
    x.setAttribute('aria-label', 'Retirer ' + nom);
    x.addEventListener('click', () => { joueurs.splice(i, 1); sauverJoueurs(); });
    li.append(p, t, x);
    ul.appendChild(li);
  });
  $('#compteur-joueurs').textContent = joueurs.length + ' joueur' + (joueurs.length > 1 ? 's' : '') + ' · 2 à 12 pour jouer';
}
function sauverJoueurs() {
  localStorage.setItem('qiduel-joueurs-locaux', JSON.stringify(joueurs));
  rendreJoueurs();
}
$('#form-joueur').addEventListener('submit', (e) => {
  e.preventDefault();
  const champ = $('#nom-joueur');
  const nom = champ.value.trim().slice(0, 20);
  if (!nom) return;
  if (joueurs.length >= 12) { toast('Maximum 12 joueurs en local'); return; }
  if (joueurs.some((j) => j.toLowerCase() === nom.toLowerCase())) { toast('Ce pseudo est déjà pris'); return; }
  joueurs.push(nom);
  window.QIDUEL_NOTIFS?.recevoir({type:'salon-joueur-entre',cle:'local-entre|'+nom.toLowerCase()+'|'+joueurs.length,titre:nom+' rejoint le salon local',acteur:nom,action:{kind:'ouvrir-local'}});
  champ.value = '';
  sauverJoueurs();
});
rendreJoueurs();

/* Navigation basse : section courante annoncée (aria-current) et
   défilement doux seulement si le joueur n'a pas réduit les animations. */
$$('nav.bas a[data-section]').forEach((a) => a.addEventListener('click', (e) => {
  e.preventDefault();
  fermerFeuille();
  $$('nav.bas a[data-section]').forEach((x) => {
    x.classList.toggle('actif', x === a);
    if (x === a) x.setAttribute('aria-current', 'page');
    else x.removeAttribute('aria-current');
  });
  if (a.dataset.section === 'accueil') { window.scrollTo({ top: 0, behavior: comportementScroll() }); return; }
  if (a.dataset.section === 'jeux' || a.dataset.section === 'univers') { document.getElementById('t-univers').scrollIntoView({ behavior: comportementScroll() }); return; }
  if (a.dataset.section === 'Classements') { if (window.QIDUEL_COMP) QIDUEL_COMP.ouvrirCompetitif(); return; }
  if (a.dataset.section === 'Profil') { if (window.QIDUEL_SOCIAL) QIDUEL_SOCIAL.ouvrirProfil(); return; }
  if (a.dataset.section === 'Plus') { ouvrirFeuille('feuille-plus'); return; }
  toast(a.dataset.section);
}));

window.ouvrirFeuille = ouvrirFeuille;
window.fermerFeuille = fermerFeuille;
window.fermerFeuilles = fermerFeuille;
window.fermerAutresEcrans = fermerAutresEcrans;
window.toast = toast;
/* PWA */
if ('serviceWorker' in navigator) {
  window.addEventListener('load', () => navigator.serviceWorker.register('sw.js', { updateViaCache: 'none' }).catch(() => {}));
}

/* Catalogue principal = catalogue300 (Stade / Pop Culture).
   Ancien catalogue supprimé v84 : doublon visible en recherche. */
document.addEventListener('click', (e) => {
  const u = e.target.closest('[data-univers]');
  if (u && window.EMOVIE_OUVRIR_UNIVERS) { window.EMOVIE_OUVRIR_UNIVERS(u.dataset.univers); }
});
document.addEventListener('keydown', (e) => {
  if (e.key !== 'Enter' && e.key !== ' ') return;
  const cible = e.target;
  if (!cible.closest || cible.closest('button, a, input, select, textarea, [contenteditable]')) return;
  const carte = cible.closest('[data-univers]');
  if (!carte) return;
  e.preventDefault(); carte.click();
});

/* Un seul écran : l'ouverture d'une partie referme les feuilles restées dessous. */
(() => {
  const partie = document.getElementById('ecran-partie');
  if (!partie) return;
  let etait = partie.classList.contains('ouvert');
  new MutationObserver(() => {
    const est = partie.classList.contains('ouvert');
    if (est && !etait && document.querySelector('.feuille.ouvert')) fermerFeuille();
    etait = est;
  }).observe(partie, { attributes: true, attributeFilter: ['class'] });
})();


/* Confort néon v1.0.25 : vibration désactivable + règles ouvertes
   seulement à la première rencontre, ensuite repliées. */
document.addEventListener('change', (e) => {
  if (e.target && e.target.id === 'reg-vibration')
    ecrireChoix('qiduel-vibration', e.target.checked ? 'oui' : 'non');
});
document.addEventListener('pointerdown', (e) => {
  if (lireChoix('qiduel-vibration') == 'non' || !navigator.vibrate) return;
  if (e.target.closest('.btn-creer,.btn-local,.btn-primaire,.btn-partie:not(.secondaire)'))
    try { navigator.vibrate(8); } catch {}
}, { passive: true });
function preparerRegles(racine) {
  (racine.querySelectorAll ? racine.querySelectorAll('details.compose-guide,details.regles') : [])
    .forEach((d) => {
      if (d.dataset.reglesPretes) return;
      d.dataset.reglesPretes = '1';
      const cle = 'emovie-regles-vues-v1';
      let vues = [];
      try { vues = JSON.parse(localStorage.getItem(cle) || '[]'); } catch {}
      const id = (d.querySelector('summary')?.textContent || 'regles').trim().slice(0, 80);
      if (!vues.includes(id)) {
        d.open = true;
        try { localStorage.setItem(cle, JSON.stringify([...vues, id].slice(-80))); } catch {}
      }
    });
}
preparerRegles(document);
new MutationObserver((ms) => ms.forEach((m) => m.addedNodes.forEach((n) => {
  if (n.nodeType === 1) preparerRegles(n);
}))).observe(document.body, { childList: true, subtree: true });

/* v1.0.34 : page complète + bouton retour (vidéo Dawells 2026-12-30).
   Chaque feuille, la partie et les mini-jeux reçoivent un « ← Retour »
   en haut ; il rouvre l'écran précédent quand il y en a un, sinon il
   ferme l'écran. Le fond est verrouillé : rien ne dépasse derrière. */
(() => {
  const pileFeuilles = [];
  let derniereFeuille = null;
  const verrouiller = () => {
    const plein = document.querySelector('.feuille.ouvert, .ecran-partie.ouvert, #mj20');
    document.body.classList.toggle('ecran-plein', !!plein);
  };
  const boutonRetour = (action) => {
    const b = document.createElement('button');
    b.type = 'button';
    b.className = 'btn-retour-ecran';
    b.textContent = '← Retour';
    b.setAttribute('aria-label', 'Retour à la page précédente');
    b.addEventListener('click', action);
    return b;
  };
  const retourFeuille = (f) => () => {
    while (pileFeuilles.length) {
      const id = pileFeuilles.pop();
      const cible = id && id !== f.id && document.getElementById(id);
      if (cible) { derniereFeuille = id; ouvrirFeuille(id); return; }
    }
    derniereFeuille = null;
    fermerFeuille();
  };
  const preparerRetourFeuille = (f) => {
    if (!f || f.querySelector(':scope > .btn-retour-ecran')) return;
    f.prepend(boutonRetour(retourFeuille(f)));
  };
  const preparerRetourPartie = () => {
    const ecran = document.getElementById('ecran-partie');
    const contenu = document.getElementById('partie-contenu');
    if (!ecran || !contenu || ecran.querySelector(':scope > .btn-retour-ecran')) return;
    ecran.prepend(boutonRetour(() => {
      const boutons = [...contenu.querySelectorAll('button')];
      const cible = boutons.find((b) => /retour|tous les jeux|changer de jeu/i.test(b.textContent))
        || boutons.find((b) => /quitter|fermer/i.test(b.textContent));
      if (cible) cible.click();
      else ecran.classList.remove('ouvert');
    }));
  };
  const preparerRetourMj = () => {
    const mj = document.getElementById('mj20');
    if (!mj || mj.querySelector(':scope > .btn-retour-ecran')) return;
    mj.prepend(boutonRetour(() => {
      const boutons = [...mj.querySelectorAll('button')];
      const cible = boutons.find((b) => /retour|tous les jeux|changer de jeu/i.test(b.textContent))
        || boutons.find((b) => /quitter|fermer/i.test(b.textContent));
      if (cible) cible.click();
      else { mj.remove(); verrouiller(); }
    }));
  };
  const observer = () => {
    $$('.feuille').forEach((f) => {
      preparerRetourFeuille(f);
      if (f.classList.contains('ouvert') && f.id && f.id !== derniereFeuille) {
        if (derniereFeuille && pileFeuilles[pileFeuilles.length - 1] !== derniereFeuille)
          pileFeuilles.push(derniereFeuille);
        derniereFeuille = f.id;
      }
    });
    if (!document.querySelector('.feuille.ouvert') && !document.getElementById('mj20')) {
      /* Fermeture complète : la pile repart de zéro. */
      if (!document.querySelector('.ecran-partie.ouvert')) {
        pileFeuilles.length = 0; derniereFeuille = null;
      }
    }
    preparerRetourPartie();
    preparerRetourMj();
    verrouiller();
  };
  new MutationObserver((mutations) => {
    const pertinent = mutations.some((m) =>
      (m.type === 'attributes' && m.target.classList &&
        (m.target.classList.contains('feuille') ||
         m.target.classList.contains('ecran-partie'))) ||
      [...m.addedNodes].some((n) => n.nodeType === 1 &&
        (n.id === 'mj20' || n.classList?.contains('feuille') ||
         n.querySelector?.('.feuille, #mj20'))) ||
      [...m.removedNodes].some((n) => n.nodeType === 1 && n.id === 'mj20'));
    if (pertinent) observer();
  }).observe(document.body,
    { childList: true, subtree: true, attributes: true, attributeFilter: ['class'] });
  observer();
})();
