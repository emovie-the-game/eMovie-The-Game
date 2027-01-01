// eMovie — Five Roulette : logique pure partagée local + Cloudflare
// (copies identiques app/ et cloudflare/src/, test diff).
// Duel 2 joueurs, 5 manches : la roulette tire un combo pays ×
// club de référence (ou pays × ligue, actuels seulement, variante
// Draft) ; chacun choisit un joueur compatible en secret, même
// combo des deux côtés. Même joueur des deux côtés = brûlé pour
// les deux, re-choix en 10 s parmi les restants. Score Draft =
// somme des forces de jeu + 25 si 5/5 ; variantes stats = somme des
// valeurs réelles connues + bonus complétion +10 % si 5/5. Case
// vide = 0. Égalité = mort subite (plus forte valeur gagne, 5
// manches max puis égalité). Le serveur est arbitre en ligne : le
// choix secret adverse ne quitte jamais le serveur (aChoisi bool).
import { JOUEURS_FIVE, BANQUE_VERSION } from './five-roulette-banque.js';

export const JEU_FIVE = 'five-roulette';
export { BANQUE_VERSION };

export const VARIANTES_FIVE = [
  { id: 'draft', nom: 'Draft Libre', icone: '🎰', champ: null,
    regle: 'La plus forte équipe de 5. Force de jeu eMovie, pas une note officielle.' },
  { id: 'selections', nom: 'Sélections', icone: '🌍', champ: 'sel',
    regle: 'Sélections en équipe nationale. Seuls les joueurs à total connu sont proposés.' },
  { id: 'buts-selection', nom: 'Buts en sélection', icone: '⚽', champ: 'buts',
    regle: 'Buts en équipe nationale. Seuls les joueurs à total connu sont proposés.' },
  { id: 'titres-ldc', nom: 'Titres en Ligue des champions', icone: '🏆', champ: 'titres',
    regle: 'Titres en Ligue des champions. Seuls les joueurs à total connu sont proposés.' },
  { id: 'passes', nom: 'Passes décisives', icone: '🎯', champ: 'passes',
    bientot: true,
    regle: 'Bientôt : pas assez de totaux vérifiés pour un duel juste.' },
];
export const VARIANTE_PAR_ID = Object.fromEntries(
  VARIANTES_FIVE.map((v) => [v.id, v]));

const ROULETTE_MS = 2500;
const COLLISION_MS = 10000;
const REVELATION_MS = 3500;
const GRACE_MS = 1000;
export const MANCHES_FIVE = 5;
export const MORT_SUBITE_MAX = 5;

// Banque déballée une fois : objets nommés pour le reste du moteur.
export const JOUEURS = JOUEURS_FIVE.map(([id, nom, pays, clubRef,
  clubsConnus, ligue, force, poste, stats, alias, imgV48, imageSrc]) =>
  ({ id, nom, pays, clubRef, clubsConnus, ligue, force, poste,
    stats: stats || {}, alias: alias || [], imgV48, imageSrc }));
export const JOUEUR_PAR_ID = new Map(JOUEURS.map((j) => [j.id, j]));

const norm = (s) => String(s ?? '').toLowerCase().normalize('NFD')
  .replace(/[̀-ͯ]/g, '').replace(/[^a-z0-9]+/g, ' ').trim();

export function valeurJoueur(joueur, varianteId) {
  const v = VARIANTE_PAR_ID[varianteId];
  if (!joueur || !v) return null;
  if (!v.champ) return joueur.force;
  const x = joueur.stats[v.champ];
  return x == null ? null : x; // inconnu ≠ 0
}
export function compatible(joueur, combo, varianteId) {
  if (!joueur || !combo || joueur.pays !== combo.pays) return false;
  if (valeurJoueur(joueur, varianteId) == null) return false;
  return combo.type === 'ligue'
    ? joueur.ligue === combo.cible
    : joueur.clubsConnus.includes(combo.cible);
}
export function candidats(combo, varianteId, exclus = []) {
  const ex = new Set(exclus);
  return JOUEURS.filter((j) => !ex.has(j.id) &&
    compatible(j, combo, varianteId));
}

// Combos précalculés par variante : pays × club connu (toutes
// variantes) + pays × ligue (Draft seulement : les sous-pools stats
// n'ont que 2 à 6 combos ligue ≥2, trop minces pour un duel juste).
const COMBOS = {};
for (const v of VARIANTES_FIVE) {
  if (v.bientot) { COMBOS[v.id] = []; continue; }
  const m = new Map();
  for (const j of JOUEURS) {
    if (valeurJoueur(j, v.id) == null) continue;
    for (const club of j.clubsConnus) {
      const cle = 'club|' + j.pays + '|' + club;
      if (!m.has(cle)) m.set(cle, { type: 'club', pays: j.pays, cible: club, ids: [] });
      m.get(cle).ids.push(j.id);
    }
    if (v.id === 'draft' && j.ligue) {
      const cle = 'ligue|' + j.pays + '|' + j.ligue;
      if (!m.has(cle)) m.set(cle, { type: 'ligue', pays: j.pays, cible: j.ligue, ids: [] });
      m.get(cle).ids.push(j.id);
    }
  }
  COMBOS[v.id] = [...m.values()].filter((c) => c.ids.length >= 2);
}
export const combosVariante = (varianteId) => COMBOS[varianteId] || [];
export const PAYS_ROULEAU = [...new Set(JOUEURS.map((j) => j.pays))].sort();
export const CIBLES_ROULEAU = [...new Set(
  JOUEURS.flatMap((j) => j.clubsConnus))].sort();

// Suggestions de recherche : uniquement éligibles (combo + variante
// + non utilisés), accents normalisés, alias usuels acceptés.
export function suggerer(combo, varianteId, exclus, requete, limite = 6) {
  const q = norm(requete);
  const pool = candidats(combo, varianteId, exclus);
  const notes = pool.map((j) => {
    const noms = [j.nom, ...j.alias].map(norm);
    let score = 0;
    if (!q) score = 1;
    else if (noms.some((n) => n === q)) score = 100;
    else if (noms.some((n) => n.startsWith(q))) score = 80;
    else if (noms.some((n) => n.split(' ').some((m) => m.startsWith(q)))) score = 60;
    else if (noms.some((n) => n.includes(q))) score = 40;
    return { j, score };
  }).filter((x) => x.score > 0);
  notes.sort((a, b) => b.score - a.score ||
    valeurJoueur(b.j, varianteId) - valeurJoueur(a.j, varianteId) ||
    a.j.nom.localeCompare(b.j.nom, 'fr'));
  return notes.slice(0, limite).map((x) => x.j);
}

export function configValide(config) {
  const c = config || {};
  const variante = VARIANTE_PAR_ID[c.variante] &&
    !VARIANTE_PAR_ID[c.variante].bientot ? c.variante : 'draft';
  let chronoSec = c.chronoSec == null ? 30 : Math.round(Number(c.chronoSec));
  if (!Number.isFinite(chronoSec)) chronoSec = 30;
  chronoSec = chronoSec === 0 ? 0
    : Math.max(5, Math.min(120, chronoSec));
  return { variante, chronoSec };
}

const membre = (salon, id) => (salon.joueurs || []).some((j) => j.id === id);
const pseudoDe = (salon, id) =>
  ((salon.joueurs || []).find((j) => j.id === id) || {}).pseudo || 'Joueur';
const cleCombo = (c) => c.type + '|' + c.pays + '|' + c.cible;

function tirerCombo(p, rng) {
  const exclus = new Set([...p.utilises, ...p.brules]);
  const libres = (c) => c.ids.filter((id) => !exclus.has(id)).length;
  let pool = combosVariante(p.config.variante)
    .filter((c) => libres(c) >= 2 && !p.combosVus.includes(cleCombo(c)));
  // Début de partie : ≥3 candidats si possible (collision respirable).
  if (p.manche <= 2) {
    const larges = pool.filter((c) => libres(c) >= 3);
    if (larges.length) pool = larges;
  }
  if (!pool.length)
    pool = combosVariante(p.config.variante).filter((c) => libres(c) >= 2);
  if (!pool.length)
    pool = combosVariante(p.config.variante).filter((c) => libres(c) >= 1);
  if (!pool.length) return null;
  // Mix Draft : ~70 % club / 30 % ligue quand les deux existent.
  if (p.config.variante === 'draft') {
    const ligues = pool.filter((c) => c.type === 'ligue');
    const clubs = pool.filter((c) => c.type === 'club');
    if (ligues.length && clubs.length)
      pool = rng() < 0.3 ? ligues : clubs;
  }
  const combo = pool[Math.floor(rng() * pool.length)];
  return { type: combo.type, pays: combo.pays, cible: combo.cible };
}

function demarrerManche(salon, rng, maintenant) {
  const p = salon.jeu;
  p.combo = tirerCombo(p, rng);
  if (p.combo) p.combosVus.push(cleCombo(p.combo));
  p.choixSecret = {};
  p.collision = null;
  p.phase = 'roulette';
  p.finA = maintenant + ROULETTE_MS;
  p.message = p.mortSubite
    ? 'Mort subite : la plus forte valeur gagne !'
    : 'La roulette tourne…';
}
function ouvrirChoix(salon, maintenant) {
  const p = salon.jeu;
  p.phase = 'choix';
  p.finA = p.config.chronoSec > 0
    ? maintenant + p.config.chronoSec * 1000 : null;
  p.message = p.combo
    ? 'Choisis ton joueur en secret !'
    : 'Aucun joueur possible : manche vide.';
  if (!p.combo) resoudre(salon, maintenant);
}
function scoresEquipes(p) {
  const scores = {}, bonus = {};
  for (const id of p.joueurs) {
    const valeurs = p.equipes[id].map((jid) => jid
      ? valeurJoueur(JOUEUR_PAR_ID.get(jid), p.config.variante) : 0);
    const total = valeurs.reduce((a, b) => a + b, 0);
    const complet = p.equipes[id].every(Boolean);
    bonus[id] = complet
      ? (p.config.variante === 'draft' ? 25 : Math.round(total * 0.10))
      : 0;
    scores[id] = total + bonus[id];
  }
  return { scores, bonus };
}
function terminer(salon, gagnants, message) {
  const p = salon.jeu;
  const { scores, bonus } = scoresEquipes(p);
  p.scores = scores; p.bonus = bonus;
  p.phase = 'fin'; p.finA = null;
  p.gagnants = gagnants;
  p.message = message;
  salon.statut = 'termine';
  return { ok: true };
}
function resoudre(salon, maintenant) {
  const p = salon.jeu;
  const [a, b] = p.joueurs;
  const ca = p.choixSecret[a] || null;
  const cb = p.choixSecret[b] || null;
  // Collision : même joueur des deux côtés = brûlé pour les deux.
  if (ca && cb && ca === cb && ca !== 'passe') {
    p.brules.push(ca);
    p.collision = { joueurId: ca, manche: p.manche };
    p.derniereRevelation = { manche: p.manche, mortSubite: p.mortSubite,
      collision: true, brule: ca, choix: { [a]: ca, [b]: cb } };
    p.choixSecret = {};
    const restants = p.combo
      ? candidats(p.combo, p.config.variante,
          [...p.utilises, ...p.brules]).length : 0;
    if (restants === 0) {
      p.collision = null;
      return poserChoix(salon, null, null, maintenant);
    }
    p.phase = 'collision';
    p.finA = maintenant + COLLISION_MS;
    p.message = '💥 Même joueur ! Il est brûlé. Re-choisis en 10 s !';
    return { ok: true };
  }
  return poserChoix(salon,
    ca === 'passe' ? null : ca, cb === 'passe' ? null : cb, maintenant);
}
function poserChoix(salon, ca, cb, maintenant) {
  const p = salon.jeu;
  const [a, b] = p.joueurs;
  const choix = { [a]: ca, [b]: cb };
  for (const id of [ca, cb]) if (id) p.utilises.push(id);
  p.derniereRevelation = { manche: p.manche, mortSubite: p.mortSubite,
    collision: false, brule: null, choix };
  p.choixSecret = {};
  p.collision = null;
  if (p.mortSubite) {
    const va = ca ? valeurJoueur(JOUEUR_PAR_ID.get(ca), p.config.variante) : 0;
    const vb = cb ? valeurJoueur(JOUEUR_PAR_ID.get(cb), p.config.variante) : 0;
    if (va !== vb) {
      const g = va > vb ? a : b;
      return terminer(salon, [g],
        'Mort subite : ' + pseudoDe(salon, g) + ' gagne !');
    }
    if (p.mancheMortSubite >= MORT_SUBITE_MAX)
      return terminer(salon, [...p.joueurs],
        'Égalité parfaite, même en mort subite !');
    p.phase = 'revelation';
    p.finA = maintenant + REVELATION_MS;
    p.message = 'Toujours égalité… on rejoue la mort subite !';
    return { ok: true };
  }
  p.equipes[a][p.manche - 1] = ca;
  p.equipes[b][p.manche - 1] = cb;
  const { scores, bonus } = scoresEquipes(p);
  p.scores = scores; p.bonus = bonus;
  p.phase = 'revelation';
  p.finA = maintenant + REVELATION_MS;
  p.message = 'Manche ' + p.manche + ' révélée !';
  return { ok: true };
}
function mancheSuivante(salon, rng, maintenant) {
  const p = salon.jeu;
  if (p.mortSubite) {
    p.mancheMortSubite++;
    demarrerManche(salon, rng, maintenant);
    return { ok: true };
  }
  if (p.manche >= MANCHES_FIVE) {
    const { scores } = scoresEquipes(p);
    const [a, b] = p.joueurs;
    if (scores[a] === scores[b]) {
      p.mortSubite = true;
      p.mancheMortSubite = 1;
      demarrerManche(salon, rng, maintenant);
      return { ok: true };
    }
    const g = scores[a] > scores[b] ? a : b;
    return terminer(salon, [g], pseudoDe(salon, g) + ' gagne !');
  }
  p.manche++;
  demarrerManche(salon, rng, maintenant);
  return { ok: true };
}

export function demarrerFive(salon, config, rng = Math.random,
    maintenant = Date.now()) {
  const presents = (salon.joueurs || []).filter((j) => j.connecte !== false);
  if (presents.length < 2) return { erreur: 'pas_assez_de_joueurs' };
  if (presents.length > 2 || salon.joueurs.length > 2)
    return { erreur: 'salon_plein' };
  salon.joueurs = presents;
  const cfg = configValide(config || salon.config);
  salon.config = cfg;
  const joueurs = presents.map((j) => j.id);
  salon.jeu = {
    jeuId: JEU_FIVE, jeu: JEU_FIVE, phase: 'roulette', config: cfg,
    manche: 1, manchesTotal: MANCHES_FIVE, mortSubite: false,
    mancheMortSubite: 0, joueurs,
    equipes: Object.fromEntries(joueurs.map((id) =>
      [id, [null, null, null, null, null]])),
    utilises: [], brules: [], combosVus: [], combo: null,
    choixSecret: {}, collision: null, derniereRevelation: null,
    scores: Object.fromEntries(joueurs.map((id) => [id, 0])),
    bonus: Object.fromEntries(joueurs.map((id) => [id, 0])),
    gagnants: [], message: '', finA: null, abandon: null,
    demarreA: maintenant,
  };
  salon.statut = 'en_cours';
  demarrerManche(salon, rng, maintenant);
  return { ok: true };
}

export function agirFive(salon, uid, action, rng = Math.random,
    maintenant = Date.now()) {
  if (!salon || !action || typeof action.type !== 'string')
    return { erreur: 'action_inconnue' };
  if (!membre(salon, uid)) return { erreur: 'pas_membre' };
  if (action.type === 'configurer') {
    if (salon.hoteId !== uid) return { erreur: 'hote_seul' };
    if (salon.jeu && salon.jeu.jeuId === JEU_FIVE &&
        !['fin'].includes(salon.jeu.phase))
      return { erreur: 'partie_en_cours' };
    salon.config = configValide(action.config);
    return { ok: true };
  }
  if (action.type === 'demarrer') {
    if (salon.hoteId !== uid) return { erreur: 'hote_seul' };
    return demarrerFive(salon, action.config || salon.config,
      rng, maintenant);
  }
  const p = salon.jeu;
  if (!p || p.jeuId !== JEU_FIVE) return { erreur: 'partie_absente' };
  if (!p.joueurs.includes(uid)) return { erreur: 'pas_membre' };
  if (action.type === 'rejouer') {
    if (salon.hoteId !== uid) return { erreur: 'hote_seul' };
    if (p.phase !== 'fin') return { erreur: 'phase_incorrecte' };
    return demarrerFive(salon, salon.config, rng, maintenant);
  }
  if (action.type === 'forcer') {
    if (salon.hoteId !== uid) return { erreur: 'hote_seul' };
    return forcerFive(salon, rng, maintenant);
  }
  if (action.type === 'suivante') {
    if (salon.hoteId !== uid) return { erreur: 'hote_seul' };
    if (p.phase !== 'revelation') return { erreur: 'phase_incorrecte' };
    return mancheSuivante(salon, rng, maintenant);
  }
  if (action.type === 'choisir' || action.type === 'passer') {
    if (!['choix', 'collision'].includes(p.phase))
      return { erreur: 'phase_incorrecte' };
    if (p.choixSecret[uid]) return { erreur: 'deja_choisi' };
    if (p.finA && maintenant > p.finA + GRACE_MS)
      return { erreur: 'temps_ecoule' };
    if (action.type === 'passer') {
      p.choixSecret[uid] = 'passe';
    } else {
      const joueurId = action.action && action.action.joueurId
        ? action.action.joueurId : action.joueurId;
      const joueur = JOUEUR_PAR_ID.get(joueurId);
      if (!joueur || !compatible(joueur, p.combo, p.config.variante))
        return { erreur: 'choix_incompatible' };
      if (p.utilises.includes(joueurId) || p.brules.includes(joueurId))
        return { erreur: 'deja_utilise' };
      p.choixSecret[uid] = joueurId;
    }
    if (p.joueurs.every((id) => p.choixSecret[id]))
      return resoudre(salon, maintenant);
    return { ok: true };
  }
  return { erreur: 'action_inconnue' };
}

// Secours hôte : un absent ne bloque jamais la partie.
export function forcerFive(salon, rng = Math.random,
    maintenant = Date.now()) {
  const p = salon && salon.jeu;
  if (!p || p.jeuId !== JEU_FIVE) return { erreur: 'partie_absente' };
  if (p.phase === 'roulette') { ouvrirChoix(salon, maintenant); return { ok: true }; }
  if (['choix', 'collision'].includes(p.phase))
    return resoudre(salon, maintenant);
  if (p.phase === 'revelation')
    return mancheSuivante(salon, rng, maintenant);
  return { erreur: 'phase_incorrecte' };
}

export function tickFive(salon, maintenant = Date.now(),
    rng = Math.random) {
  const p = salon && salon.jeu;
  if (!p || p.jeuId !== JEU_FIVE || !p.finA || maintenant < p.finA)
    return false;
  if (p.phase === 'roulette') ouvrirChoix(salon, maintenant);
  else if (['choix', 'collision'].includes(p.phase))
    resoudre(salon, maintenant);
  else if (p.phase === 'revelation')
    mancheSuivante(salon, rng, maintenant);
  else return false;
  return true;
}
export function echeanceFive(salon) {
  const p = salon && salon.jeu;
  if (!p || p.jeuId !== JEU_FIVE) return null;
  return p.finA || null;
}
// Départ définitif d'un participant (parti du salon) : abandon, fin.
// Une simple déconnexion ne termine rien : le chrono continue et la
// reconnexion reprend la partie.
export function avanceDepartFive(salon, maintenant = Date.now()) {
  const p = salon && salon.jeu;
  if (!p || p.jeuId !== JEU_FIVE || p.phase === 'fin') return false;
  const membres = new Set((salon.joueurs || []).map((j) => j.id));
  const parti = p.joueurs.find((id) => !membres.has(id));
  if (!parti) return false;
  const gagnant = p.joueurs.find((id) => id !== parti &&
    membres.has(id)) || null;
  p.abandon = { par: parti, gagnant };
  terminer(salon, gagnant ? [gagnant] : [],
    gagnant ? pseudoDe(salon, gagnant) +
      ' gagne : l’adversaire a quitté le salon.'
      : 'Partie abandonnée.');
  return true;
}

// Vue personnalisée : aucun secret adverse. Pendant la roulette le
// combo reste serveur (les rouleaux tournent à vide côté client).
export function vueFive(salon, uid = '') {
  const p = salon && salon.jeu;
  if (!p || p.jeuId !== JEU_FIVE) return null;
  const copie = JSON.parse(JSON.stringify(p));
  copie.aChoisi = Object.fromEntries(p.joueurs.map((id) =>
    [id, !!p.choixSecret[id]]));
  copie.monChoix = p.choixSecret[uid] && p.choixSecret[uid] !== 'passe'
    ? p.choixSecret[uid] : null;
  copie.jaiPasse = p.choixSecret[uid] === 'passe';
  delete copie.choixSecret;
  if (copie.phase === 'roulette') copie.combo = null;
  copie.rouleaux = { pays: PAYS_ROULEAU, cibles: CIBLES_ROULEAU };
  copie.banqueVersion = BANQUE_VERSION;
  return copie;
}
export const _interne = { tirerCombo, scoresEquipes, COMBOS };
