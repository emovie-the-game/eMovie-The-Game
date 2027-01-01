// eMovie — Connaissance générale en ligne : 22 jeux + Soirée,
// logique pure partagée (copie cloudflare/src + app). Serveur arbitre :
// secrets dans etat.secret (jamais envoyés), prive par joueur seulement.
// Banques reprises telles quelles des jeux locaux (mini-jeux20.js,
// sans-depasser.js) : aucun fait nouveau inventé.
export const JEU_CONNAISSANCE = 'connaissance';
export const JEUX_CG = [
  { id:'duel-savoirs', nom:'Le Duel des Savoirs', icone:'🧠', min:2, max:4, duree:'4 min', regle:'Quiz au buzzer : bonne réponse = 100 pts + bonus rapidité, erreur = l’autre peut voler.' },
  { id:'frise-temps', nom:'La Frise du Temps', icone:'🗓️', min:2, max:4, duree:'5 min', regle:'Place tes cartes événement au bon endroit sur la frise, sans voir les dates.' },
  { id:'geopointeur', nom:'GéoPointeur', icone:'📍', min:2, max:4, duree:'4 min', regle:'Pose ton épingle sur la carte muette : plus tu es proche, plus tu marques.' },
  { id:'conquete-monde', nom:'Conquête du Monde', icone:'🗺️', min:2, max:4, duree:'6 min', regle:'Bonne réponse = un territoire. Attaque un voisin en duel d’estimation.' },
  { id:'juste-chiffre', nom:'Le Juste Chiffre', icone:'🔢', min:2, max:4, duree:'5 min', regle:'Estime en secret, puis mise tes jetons sur l’estimation la plus proche.' },
  { id:'arbre-vivant', nom:'Arbre du Vivant', icone:'🦉', min:2, max:4, duree:'3 min', regle:'Classe les animaux le plus vite possible. Attention aux pièges !' },
  { id:'vrai-faux-bluff', nom:'Vrai, Faux ou Bluff', icone:'🤥', min:2, max:4, duree:'4 min', regle:'Annonce un fait… ou modifie un détail. L’autre dit Vrai ou Bluff.' },
  { id:'capitale-express', nom:'Capitale Express', icone:'🏙️', min:2, max:4, duree:'3 min', regle:'Un pays apparaît : buzze et choisis sa capitale parmi 4.' },
  { id:'cible-personnages', nom:'5 Indices, 1 Cible — Personnages', icone:'🎯', min:2, max:8, duree:'4 min', regle:'5 indices, 1 personnage célèbre. Trouve dès le 1er indice : 100 pts, puis 80, 60, 40, 20.' },
  { id:'avant-apres', nom:'Avant ou Après ?', icone:'⏳', min:2, max:4, duree:'4 min', regle:'Deux événements : lequel est arrivé en premier ? Bonus si tu estimes l’écart.' },
  { id:'cible-mots', nom:'5 Indices, 1 Cible — Mots', icone:'🎯', min:2, max:8, duree:'4 min', regle:'5 indices, 1 mot caché. Trouve dès le 1er indice : 100 pts, puis 80, 60, 40, 20.' },
  { id:'intrus-savant', nom:'Intrus Savant', icone:'🧩', min:2, max:4, duree:'5 min', regle:'16 éléments, 4 familles cachées : pays, animaux, inventions, planètes…' },
  { id:'bombe-categories', nom:'La Bombe à Catégories', icone:'💣', min:2, max:8, duree:'4 min', regle:'Une catégorie, une bombe au minuteur caché. Réponds et passe-la !' },
  { id:'duel-chiffres', nom:'Duel des Chiffres', icone:'⚖️', min:2, max:4, duree:'3 min', regle:'Qui est le plus grand, le plus lourd, le plus ancien ? Choix secret, révélation.' },
  { id:'cible-lieux', nom:'5 Indices, 1 Cible — Lieux', icone:'🎯', min:2, max:8, duree:'4 min', regle:'5 indices, 1 lieu célèbre. Trouve dès le 1er indice : 100 pts, puis 80, 60, 40, 20.' },
  { id:'laboratoire-express', nom:'Laboratoire Express', icone:'🧪', min:2, max:4, duree:'3 min', regle:'Symboles, planètes, organes, unités : défis scientifiques au buzzer.' },
  { id:'histoire-emojis', nom:'Histoire en Émojis', icone:'🏛️', min:2, max:4, duree:'4 min', regle:'Des émojis racontent un événement ou une invention. Buzze et écris la réponse.' },
  { id:'grand-tri', nom:'Le Grand Tri', icone:'🗂️', min:2, max:4, duree:'3 min', regle:'Trie vite et juste : vivant, naturel, Europe, avant 1900…' },
  { id:'mot-interdit-savant', nom:'Mot Interdit Savant', icone:'🚫', min:2, max:4, duree:'5 min', regle:'Fais deviner un lieu, un animal ou une invention sans les 5 mots interdits.' },
  { id:'finale-genies', nom:'Finale des Génies', icone:'👑', min:2, max:4, duree:'6 min', regle:'Le mélange final : quiz, estimation, bluff, émojis… points doublés à la fin.' },
  { id:'antidraft-connaissance', nom:'Antidraft — Le Lien Logique', icone:'🧵', min:2, max:8, duree:'5 min', regle:'Une catégorie secrète relie des réponses. Propose, observe, devine le point commun !' },
  { id:'sans-depasser-connaissance', nom:'Sans Dépasser ! — Connaissance générale', icone:'🚧', min:2, max:6, duree:'3 min', regle:'Sommets, fleuves, événements : approche la cible sans la dépasser. Dépassement = 0 !' },
  { id:'soiree-connaissance', nom:'Soirée Connaissance générale', icone:'🧠', min:2, max:4, duree:'15 min', regle:'5 jeux au sort, points de classement 5/3/2/1 à chaque jeu.' },
];
export const CG_PAR_ID = Object.fromEntries(JEUX_CG.map((j) => [j.id, j]));

const propre = (s, max = 120) => String(s ?? '').trim().slice(0, max);
const norm = (s) => propre(s, 200).toLowerCase().normalize('NFD')
  .replace(/[̀-ͯ]/g, '').replace(/[^a-z0-9]+/g, ' ').trim();
const ids = (salon) => salon.joueurs.map((j) => j.id);
const connectes = (salon) => salon.joueurs.filter((j) => j.connecte !== false);
const membre = (salon, id) => salon.joueurs.some((j) => j.id === id);
const pseudoDe = (salon, id) =>
  (salon.joueurs.find((j) => j.id === id) || {}).pseudo || 'Joueur';
const melanger = (a, rng) => { const x = [...a];
  for (let i = x.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1)); [x[i], x[j]] = [x[j], x[i]]; }
  return x; };
const choix = (a, rng) => a[Math.floor(rng() * a.length)];
function reponseOk(saisie, attendu) {
  const a = norm(saisie), b = norm(attendu);
  if (!a || !b) return false;
  if (a === b) return true;
  const motsB = b.split(' ').filter((m) => m.length > 2);
  return motsB.length > 0 && motsB.every((m) => a.split(' ').includes(m));
}
function distKm(lat1, lon1, lat2, lon2) {
  const R = 6371, d = Math.PI / 180;
  const h = Math.sin((lat2 - lat1) * d / 2) ** 2 +
    Math.cos(lat1 * d) * Math.cos(lat2 * d) *
    Math.sin((lon2 - lon1) * d / 2) ** 2;
  return 2 * R * Math.asin(Math.min(1, Math.sqrt(h)));
}
const pointsGeoKm = (km) => km <= 100 ? 300 : km <= 300 ? 250 :
  km <= 700 ? 200 : km <= 1500 ? 150 : km <= 3000 ? 100 :
  km <= 6000 ? 50 : 10;

function manchesPour(jeu, n) {
  switch (jeu) {
    case 'duel-savoirs': case 'capitale-express':
    case 'laboratoire-express': case 'duel-chiffres':
    case 'histoire-emojis': case 'finale-genies': return 8;
    case 'frise-temps': case 'intrus-savant': return 4;
    case 'geopointeur': case 'conquete-monde': case 'avant-apres':
    case 'sans-depasser-connaissance': return 6;
    case 'juste-chiffre': return 5;
    case 'arbre-vivant': case 'grand-tri': return 10;
    case 'vrai-faux-bluff': case 'mot-interdit-savant': return 2 * n;
    case 'cible-personnages': case 'cible-mots': case 'cible-lieux': return 5;
    case 'bombe-categories': return 3;
    case 'antidraft-connaissance': return 1;
    default: return 5;
  }
}
export function demarrerConnaissance(salon, config, rng = Math.random,
    maintenant = Date.now()) {
  const jeuId = (config && config.jeu) ||
    (salon.config && salon.config.jeu) || '';
  const meta = CG_PAR_ID[jeuId];
  if (!meta) return { erreur: 'jeu_inconnu' };
  const presents = connectes(salon);
  if (presents.length < meta.min) return { erreur: 'pas_assez_de_joueurs' };
  if (presents.length > meta.max) return { erreur: 'salon_plein' };
  salon.joueurs = presents;
  salon.config = { jeu: jeuId };
  const scores = {}; for (const j of presents) scores[j.id] = 0;
  salon.jeu = { jeuId: JEU_CONNAISSANCE, jeu: jeuId, phase: 'jeu',
    manche: 1, manchesTotal: manchesPour(jeuId, presents.length),
    scores, etat: {}, message: '', gagnants: [], demarreA: maintenant };
  salon.statut = 'en_cours';
  if (jeuId === 'soiree-connaissance') {
    const pool = JEUX_CG.filter((j) => j.id !== 'soiree-connaissance' &&
      j.min <= presents.length && j.max >= presents.length &&
      j.id !== 'antidraft-connaissance' && j.id !== 'bombe-categories');
    salon.jeu.etat.soiree = { jeux: melanger(pool, rng).slice(0, 5)
      .map((j) => j.id), idx: 0, debutScores: { ...scores } };
    salon.jeu.jeu = salon.jeu.etat.soiree.jeux[0];
    salon.jeu.manchesTotal = Math.min(3,
      manchesPour(salon.jeu.jeu, presents.length));
  }
  demarrerManche(salon, rng, maintenant);
  return { ok: true };
}
function terminer(salon, message) {
  const p = salon.jeu;
  p.phase = 'fin'; p.message = message || p.message || '';
  const max = Math.max(...Object.values(p.scores));
  p.gagnants = ids(salon).filter((id) => p.scores[id] === max);
  salon.statut = 'termine';
  return { ok: true };
}
function finManche(salon, resume) {
  const p = salon.jeu, e = p.etat;
  e.resume = resume || '';
  e.deadline = null;
  if (p.manche >= p.manchesTotal) {
    if (e.soiree) return finJeuSoiree(salon, resume);
    // Bonus territoires Conquête à la fin.
    if (p.jeu === 'conquete-monde' && e.territoires)
      for (const id of ids(salon))
        p.scores[id] += 100 * e.territoires.filter((t) => t === id).length;
    p.phase = 'revelation';
    return { ok: true };
  }
  p.phase = 'revelation';
  return { ok: true };
}
function pointsClassement(scores) {
  const tries = Object.entries(scores).sort((a, b) => b[1] - a[1]);
  const pts = [5, 3, 2, 1], out = {};
  let rang = 0;
  for (let i = 0; i < tries.length; i++) {
    if (i > 0 && tries[i][1] < tries[i - 1][1]) rang = i;
    out[tries[i][0]] = pts[Math.min(rang, 3)] || 1;
  }
  return out;
}
function finJeuSoiree(salon, resume) {
  const p = salon.jeu, e = p.etat, s = e.soiree;
  const delta = {};
  for (const id of ids(salon)) delta[id] = p.scores[id] - s.debutScores[id];
  const cl = pointsClassement(delta);
  for (const id of ids(salon)) p.scores[id] = s.debutScores[id] + cl[id];
  e.resume = (resume || '') + ' · Classement du jeu : ' +
    ids(salon).map((id) => pseudoDe(salon, id) + ' +' + cl[id]).join(' · ');
  e.soireeDernier = true;
  p.phase = 'revelation';
  return { ok: true };
}
function mancheSuivante(salon, rng, maintenant) {
  const p = salon.jeu, e = p.etat;
  if (e.soiree && e.soireeDernier) {
    const s = e.soiree;
    if (s.idx >= s.jeux.length - 1) return terminer(salon,
      'Soirée terminée !');
    s.idx++; e.soireeDernier = false;
    s.debutScores = { ...p.scores };
    p.jeu = s.jeux[s.idx];
    p.manche = 1;
    p.manchesTotal = Math.min(3, manchesPour(p.jeu, salon.joueurs.length));
    demarrerManche(salon, rng, maintenant);
    return { ok: true };
  }
  if (p.manche >= p.manchesTotal) return terminer(salon);
  p.manche++;
  demarrerManche(salon, rng, maintenant);
  return { ok: true };
}
function attendus(salon) {
  const p = salon.jeu, e = p.etat;
  if (!p || p.phase !== 'jeu') return [];
  return (e.attendus || []).filter((id) => !(e.fait || {})[id] &&
    salon.joueurs.some((j) => j.id === id && j.connecte !== false));
}
const tousFaits = (salon) => attendus(salon).length === 0;

function base(salon, maintenant, delaiSec) {
  const p = salon.jeu;
  const soiree = p.etat.soiree || null;
  p.etat = { fait: {}, reponses: {}, attendus: ids(salon),
    deadline: delaiSec ? maintenant + delaiSec * 1000 : null,
    debutManche: maintenant, prive: {}, secret: {}, historique: [],
    ...(soiree ? { soiree } : {}) };
  return p.etat;
}
function qcmDepuis(banque, rng) {
  const q = choix(banque, rng);
  const ordre = melanger(q[1].map((_, i) => i), rng);
  return { question: q[0], choix: ordre.map((i) => q[1][i]),
    bonne: ordre.indexOf(q[2]), explication: q[3] || '' };
}
function demarrerManche(salon, rng, maintenant) {
  const p = salon.jeu, jeu = p.jeu, joueurs = ids(salon);
  p.phase = 'jeu'; p.message = '';
  const e = base(salon, maintenant, 30);
  e.type = jeu;
  switch (jeu) {
    case 'duel-savoirs': case 'laboratoire-express': {
      const q = qcmDepuis(jeu === 'duel-savoirs' ? B.QUIZ_CG : B.QUIZ_LABO, rng);
      Object.assign(e, { sousPhase: 'qcm', question: q.question, choix: q.choix });
      e.secret = { bonne: q.bonne, explication: q.explication }; break; }
    case 'capitale-express': {
      const c = choix(B.CAPITALES, rng);
      const autres = melanger(B.CAPITALES.filter((x) => x !== c), rng)
        .slice(0, 3).map((x) => x[1]);
      const choixArr = melanger([c[1], ...autres], rng);
      Object.assign(e, { sousPhase: 'qcm',
        question: 'Quelle est la capitale de ce pays : ' + c[0] + ' ?',
        choix: choixArr });
      e.secret = { bonne: choixArr.indexOf(c[1]), explication: c[0] + ' → ' + c[1] }; break; }
    case 'conquete-monde': {
      const q = qcmDepuis(B.QUIZ_CG, rng);
      e.territoires = (salon._cgTerritoires && p.manche > 1)
        ? salon._cgTerritoires : Array(9).fill(null);
      Object.assign(e, { sousPhase: 'qcm', question: q.question, choix: q.choix });
      e.secret = { bonne: q.bonne, explication: q.explication }; break; }
    case 'frise-temps': {
      const evs = melanger(B.EVENEMENTS, rng).slice(0, 4);
      e.sousPhase = 'ordre'; e.deadline = maintenant + 45000;
      e.elements = melanger(evs.map((x) => x[0]), rng);
      e.secret = { ordre: [...evs].sort((a, b) => a[1] - b[1]) }; break; }
    case 'geopointeur': {
      const l = choix(B.LIEUX, rng);
      e.sousPhase = 'carte'; e.question = 'Où se trouve : ' + l[0] + ' ?';
      e.secret = { nom: l[0], lat: l[1], lon: l[2] }; break; }
    case 'juste-chiffre': {
      const q = choix(B.ESTIMATIONS, rng);
      e.sousPhase = 'estimation'; e.question = q[0];
      e.secret = { valeur: q[1] }; break; }
    case 'arbre-vivant': {
      const a = choix(B.ANIMAUX, rng);
      const cats = [...new Set(B.ANIMAUX.map((x) => x[1]))];
      e.sousPhase = 'qcm'; e.question = 'Dans quelle famille : ' + a[0] + ' ?';
      e.choix = melanger(cats, rng);
      e.secret = { bonne: e.choix.indexOf(a[1]), explication: a[0] + ' : ' + a[1] };
      e.deadline = maintenant + 15000; break; }
    case 'grand-tri': {
      const a = choix(B.GRAND_TRI, rng);
      const cats = [...new Set(B.GRAND_TRI.map((x) => x[1]))]
        .filter((c) => c !== a[1]);
      e.choix = melanger([a[1], ...melanger(cats, rng).slice(0, 3)], rng);
      e.sousPhase = 'qcm'; e.question = 'Où ranger : ' + a[0] + ' ?';
      e.secret = { bonne: e.choix.indexOf(a[1]), explication: a[0] + ' : ' + a[1] };
      e.deadline = maintenant + 15000; break; }
    case 'vrai-faux-bluff': {
      const f = choix(B.FAITS, rng);
      e.sousPhase = 'annonce';
      e.tourId = joueurs[(p.manche - 1) % joueurs.length];
      e.attendus = [e.tourId];
      e.prive[e.tourId] = { vrai: f[0], bluff: f[1] };
      e.secret = { vrai: f[0], bluff: f[1] };
      e.question = pseudoDe(salon, e.tourId) +
        ' va annoncer un fait… vrai ou bluff ?'; break; }
    case 'avant-apres': {
      const [a, b] = melanger(B.EVENEMENTS, rng).slice(0, 2);
      e.sousPhase = 'avant'; e.choix = [a[0], b[0]];
      e.question = 'Lequel est arrivé en premier ?';
      e.secret = { bonne: a[1] <= b[1] ? 0 : 1, annees: [a[1], b[1]],
        ecart: Math.abs(a[1] - b[1]) }; break; }
    case 'duel-chiffres': {
      const d = choix(B.DUELS_CHIFFRES, rng);
      e.sousPhase = 'qcm'; e.choix = [d[0], d[2]];
      e.question = 'Lequel est le plus grand (' + d[4] + ') ?';
      e.secret = { bonne: d[1] >= d[3] ? 0 : 1,
        explication: d[0] + ' : ' + d[1] + ' ' + d[4] + ' · ' +
          d[2] + ' : ' + d[3] + ' ' + d[4] }; break; }
    case 'histoire-emojis': {
      const q = choix(B.EMOJI_HISTOIRE, rng);
      e.sousPhase = 'texte'; e.question = q[0];
      e.secret = { reponse: q[1] }; break; }
    case 'cible-personnages': case 'cible-mots': case 'cible-lieux': {
      const banque = jeu === 'cible-personnages' ? B.PERSONNAGES
        : jeu === 'cible-mots' ? B.MOTS_MYSTERE : B.LIEUX_MYSTERE;
      const c = choix(banque, rng);
      e.sousPhase = 'cible'; e.indice = 0;
      e.indices = [c[1][0]];
      e.deadline = maintenant + 15000;
      e.secret = { reponse: c[0], indices: c[1] }; break; }
    case 'intrus-savant': {
      const g = choix(B.INTRUS_SAVANT, rng);
      e.sousPhase = 'grille'; e.deadline = maintenant + 60000;
      e.elements = melanger(g.flat(), rng);
      e.secret = { familles: g }; break; }
    case 'bombe-categories': {
      const c = choix(B.BOMBES_CG, rng);
      e.sousPhase = 'bombe'; e.categorie = c[0];
      e.vies = e.vies || Object.fromEntries(joueurs.map((id) => [id, 3]));
      if (p.manche > 1 && salon._cgVies) e.vies = salon._cgVies;
      e.tourId = choix(joueurs.filter((id) => e.vies[id] > 0), rng) || joueurs[0];
      e.attendus = [e.tourId]; e.dits = [];
      e.deadline = maintenant + (25000 + Math.floor(rng() * 35000));
      e.secret = { valides: c[1] }; break; }
    case 'mot-interdit-savant': {
      const c = choix(B.MOTS_INTERDITS_SAVANT, rng);
      e.sousPhase = 'description';
      e.tourId = joueurs[(p.manche - 1) % joueurs.length];
      e.attendus = [e.tourId]; e.deadline = maintenant + 60000;
      e.prive[e.tourId] = { mot: c[0], interdits: c[1] };
      e.secret = { reponse: c[0], interdits: c[1] };
      e.question = pseudoDe(salon, e.tourId) +
        ' décrit un mot secret sans les mots interdits…'; break; }
    case 'antidraft-connaissance': {
      const themes = B.ANTIDRAFT.connaissance.themes;
      const t = choix(themes, rng);
      const exemple = choix(t.valides, rng);
      e.sousPhase = 'antidraft'; e.deadline = null;
      e.tourId = joueurs[0]; e.attendus = [e.tourId];
      e.historique = [{ nom: exemple, ok: true, exemple: true }];
      e.trouves = [norm(exemple)]; e.chances = {};
      e.secret = { theme: t.nom, valides: t.valides };
      e.question = 'Exemple valide : ' + exemple +
        '. Propose à tour de rôle, devine le thème (1 chance chacun).'; break; }
    case 'sans-depasser-connaissance': {
      const cat = choix(B.SANS_DEP_CG, rng);
      const exact = choix(cat.elements, rng);
      const autres = melanger(cat.elements.filter((x) => x !== exact), rng)
        .slice(0, 11);
      e.sousPhase = 'sans-depasser'; e.deadline = maintenant + 45000;
      e.categorie = cat.nom; e.unite = cat.unite; e.consigne = cat.consigne;
      e.cible = exact.valeur;
      e.elements = melanger([exact, ...autres], rng)
        .map((x) => ({ nom: x.nom, meta: x.meta }));
      e.secret = { valeurs: Object.fromEntries(
        cat.elements.map((x) => [x.nom, x.valeur])) }; break; }
    case 'finale-genies': {
      const types = ['qcm', 'capitale', 'emoji', 'estimation'];
      const t = types[(p.manche - 1) % types.length];
      e.multiplicateur = p.manche > p.manchesTotal / 2 ? 2 : 1;
      if (t === 'qcm') { const q = qcmDepuis(B.QUIZ_CG, rng);
        Object.assign(e, { sousPhase: 'qcm', question: q.question, choix: q.choix });
        e.secret = { bonne: q.bonne, explication: q.explication }; }
      else if (t === 'capitale') { const c = choix(B.CAPITALES, rng);
        const autres = melanger(B.CAPITALES.filter((x) => x !== c), rng)
          .slice(0, 3).map((x) => x[1]);
        e.choix = melanger([c[1], ...autres], rng);
        e.sousPhase = 'qcm';
        e.question = 'Quelle est la capitale de ce pays : ' + c[0] + ' ?';
        e.secret = { bonne: e.choix.indexOf(c[1]), explication: c[0] + ' → ' + c[1] }; }
      else if (t === 'emoji') { const q = choix(B.EMOJI_HISTOIRE, rng);
        e.sousPhase = 'texte'; e.question = q[0];
        e.secret = { reponse: q[1] }; }
      else { const q = choix(B.ESTIMATIONS, rng);
        e.sousPhase = 'estimation-finale'; e.question = q[0];
        e.secret = { valeur: q[1] }; }
      break; }
    default: break;
  }
}

const B = {"QUIZ_CG": [["Quelle est la capitale de l’Australie ?", ["Sydney", "Canberra", "Melbourne", "Perth"], 1, "Canberra est la capitale, Sydney la plus grande ville."], ["Combien de côtés a un hexagone ?", ["5", "6", "7", "8"], 1, "Hexa = six en grec."], ["Quel gaz respirent les plantes pour la photosynthèse ?", ["Oxygène", "Azote", "Dioxyde de carbone", "Hydrogène"], 2, "Elles rejettent de l’oxygène."], ["Qui a peint la Joconde ?", ["Van Gogh", "Picasso", "Léonard de Vinci", "Monet"], 2, "Peinte au début du XVIe siècle."], ["Quel est le plus grand océan ?", ["Atlantique", "Indien", "Arctique", "Pacifique"], 3, "Il couvre environ un tiers de la Terre."], ["Combien de minutes dans 2 h 30 ?", ["120", "140", "150", "180"], 2, "2×60 + 30 = 150."], ["Quel animal est un mammifère ?", ["Requin", "Dauphin", "Pieuvre", "Pingouin"], 1, "Le dauphin allaite ses petits."], ["Dans quel pays se trouve la tour de Pise ?", ["France", "Espagne", "Italie", "Grèce"], 2, "En Toscane, en Italie."], ["Quel est le symbole chimique de l’or ?", ["Ag", "Au", "Or", "Fe"], 1, "Au, du latin aurum."], ["Combien de joueurs dans une équipe de basket sur le terrain ?", ["5", "6", "7", "11"], 0, "Cinq contre cinq."], ["Quelle planète est la plus proche du Soleil ?", ["Vénus", "Mercure", "Mars", "Terre"], 1, "Mercure, la plus petite aussi."], ["Qui a écrit « Les Misérables » ?", ["Victor Hugo", "Molière", "Balzac", "Zola"], 0, "Publié en 1862."], ["Quel continent abrite le désert du Sahara ?", ["Asie", "Australie", "Afrique", "Amérique du Sud"], 2, "Le plus grand désert chaud du monde."], ["Combien font 15 % de 200 ?", ["15", "20", "30", "45"], 2, "10 % = 20, 5 % = 10."], ["Quel organe pompe le sang ?", ["Foie", "Poumon", "Cœur", "Rein"], 2, "Environ 100 000 battements par jour."], ["En quelle année l’homme a-t-il marché sur la Lune ?", ["1959", "1969", "1979", "1989"], 1, "Apollo 11, le 21 juillet 1969 (UTC)."], ["Quelle langue parle-t-on au Brésil ?", ["Espagnol", "Portugais", "Français", "Italien"], 1, "Héritage de la colonisation portugaise."], ["Quel instrument mesure la température ?", ["Baromètre", "Thermomètre", "Altimètre", "Sismographe"], 1, ""], ["Combien de continents compte-t-on généralement ?", ["5", "6", "7", "8"], 2, "Le modèle courant en compte sept."], ["Quel métal est liquide à température ambiante ?", ["Fer", "Mercure", "Cuivre", "Plomb"], 1, "Le mercure fond à −39 °C."], ["Qui a composé la Neuvième Symphonie ?", ["Mozart", "Bach", "Beethoven", "Chopin"], 2, "Avec l’« Ode à la joie »."], ["Quelle est la capitale du Japon ?", ["Kyoto", "Osaka", "Tokyo", "Nagoya"], 2, "Kyoto fut l’ancienne capitale."], ["Combien de pattes a une araignée ?", ["6", "8", "10", "12"], 1, "Huit : ce n’est pas un insecte."], ["Quel fleuve traverse l’Égypte ?", ["Euphrate", "Nil", "Jourdain", "Tigre"], 1, "Environ 6 650 km."]], "EVENEMENTS": [["Premier pas sur la Lune", 1969], ["Chute du mur de Berlin", 1989], ["Fin de la Seconde Guerre mondiale", 1945], ["Premier vol des frères Wright", 1903], ["Révolution française (prise de la Bastille)", 1789], ["Indépendance d’Haïti", 1804], ["Première Coupe du monde de football", 1930], ["Invention du World Wide Web (proposition de Tim Berners-Lee)", 1989], ["Premier iPhone", 2007], ["Découverte de la pénicilline par Fleming", 1928], ["Premier satellite Spoutnik", 1957], ["Abolition de l’esclavage en France (décret de 1848)", 1848], ["Ouverture du canal de Suez", 1869], ["Premier film des frères Lumière projeté en public", 1895], ["Création de l’ONU", 1945], ["Première ascension de l’Everest", 1953], ["Lancement de Facebook", 2004], ["Proclamation de la Déclaration des droits de l’homme", 1789], ["Premier train à vapeur commercial", 1825], ["Chute de l’Empire romain d’Occident", 476], ["Fondation de Rome (tradition)", -753], ["Mort de Jules César", -44], ["Début de l’ère chrétienne (an 1)", 1], ["Couronnement de Charlemagne", 800], ["Bataille de Hastings", 1066], ["Première croisade (prise de Jérusalem)", 1099], ["Invention de l’imprimerie par Gutenberg (vers)", 1450], ["Chute de Constantinople", 1453], ["Arrivée de Christophe Colomb aux Amériques", 1492], ["Publication de la théorie de Darwin", 1859], ["Premier métro de Londres", 1863], ["Découverte de la radioactivité par Becquerel", 1896], ["Début de la Première Guerre mondiale", 1914], ["Premier vol transatlantique en solo de Lindbergh", 1927], ["Découverte de l’ADN en double hélice (publication)", 1953], ["Premier homme dans l’espace (Gagarine)", 1961], ["Chute du mur de Berlin (9 novembre)", 1989], ["Lancement du télescope Hubble", 1990], ["Premier site web mis en ligne", 1991], ["Jeux olympiques de Paris", 2024]], "LIEUX": [["Paris", 48.85, 2.35], ["Le Caire", 30.04, 31.24], ["Tokyo", 35.68, 139.69], ["New York", 40.71, -74.01], ["Rio de Janeiro", -22.91, -43.17], ["Sydney", -33.87, 151.21], ["Port-au-Prince", 18.54, -72.34], ["Londres", 51.51, -0.13], ["Moscou", 55.76, 37.62], ["Delhi", 28.61, 77.21], ["Le Cap", -33.92, 18.42], ["Reykjavik", 64.15, -21.94], ["Mexico", 19.43, -99.13], ["Pékin", 39.9, 116.4], ["Nairobi", -1.29, 36.82], ["Toronto", 43.65, -79.38], ["Dakar", 14.72, -17.47], ["Buenos Aires", -34.6, -58.38], ["Mumbai", 19.08, 72.88], ["Bangkok", 13.76, 100.5], ["Lima", -12.05, -77.04], ["Oslo", 59.91, 10.75], ["Athènes", 37.98, 23.73], ["Le Cap-Haïtien", 19.76, -72.2]], "ESTIMATIONS": [["Hauteur de la tour Eiffel, antennes comprises (m)", 330], ["Nombre d’os chez un adulte", 206], ["Année de la chute du mur de Berlin", 1989], ["Longueur du Nil (km, environ)", 6650], ["Nombre de pays membres de l’ONU", 193], ["Vitesse du son dans l’air (m/s, environ)", 343], ["Hauteur de l’Everest (m)", 8849], ["Nombre de touches d’un piano standard", 88], ["Distance Terre–Lune (km, environ)", 384400], ["Nombre de joueurs d’échecs… pièces par joueur", 16], ["Année du premier pas sur la Lune", 1969], ["Température d’ébullition de l’eau au niveau de la mer (°C)", 100], ["Nombre de secondes dans une journée", 86400], ["Population mondiale en 2024 (milliards, environ)", 8], ["Longueur d’un marathon (km, arrondi)", 42], ["Nombre de lettres dans l’alphabet français", 26]], "ANIMAUX": [["Chauve-souris", "Mammifère"], ["Dauphin", "Mammifère"], ["Baleine bleue", "Mammifère"], ["Kangourou", "Mammifère"], ["Crocodile", "Reptile"], ["Serpent", "Reptile"], ["Tortue marine", "Reptile"], ["Caméléon", "Reptile"], ["Grenouille", "Amphibien"], ["Salamandre", "Amphibien"], ["Crapaud", "Amphibien"], ["Pingouin", "Oiseau"], ["Autruche", "Oiseau"], ["Hibou", "Oiseau"], ["Colibri", "Oiseau"], ["Requin", "Poisson"], ["Thon", "Poisson"], ["Hippocampe", "Poisson"], ["Papillon", "Arthropode"], ["Abeille", "Arthropode"], ["Fourmi", "Arthropode"], ["Pieuvre", "Mollusque"], ["Escargot", "Mollusque"], ["Moule", "Mollusque"], ["Araignée", "Arthropode"], ["Crabe", "Arthropode"], ["Scorpion", "Arthropode"], ["Ornithorynque", "Mammifère"], ["Manchot", "Oiseau"], ["Axolotl", "Amphibien"]], "FAITS": [["La tour Eiffel grandit d’environ 15 cm en été sous l’effet de la chaleur.", "La tour Eiffel grandit d’environ 15 mètres en été sous l’effet de la chaleur."], ["Les pieuvres ont trois cœurs.", "Les pieuvres ont cinq cœurs."], ["Le miel ne se périme pratiquement jamais.", "Le miel se périme après exactement 30 jours."], ["Un jour sur Vénus dure plus longtemps qu’une année sur Vénus.", "Un jour sur Mercure dure plus longtemps qu’une année sur Mercure."], ["Les bananes sont des baies, botaniquement.", "Les fraises sont des baies, botaniquement."], ["Le cœur d’une crevette se trouve dans sa tête.", "Le cœur d’une crevette se trouve dans sa queue."], ["Il y a plus d’arbres sur Terre que d’étoiles dans la Voie lactée.", "Il y a plus d’étoiles dans la Voie lactée que de grains de sable sur Terre."], ["Les flamants roses naissent gris.", "Les flamants roses naissent bleus."], ["L’Écosse a plus de 400 mots pour dire « neige ».", "L’Écosse a plus de 4 mots pour dire « neige »."], ["Un groupe de flamants s’appelle une « flamboyance » en anglais.", "Un groupe de corbeaux s’appelle une « flamboyance » en anglais."], ["Les dents humaines sont la seule partie du corps qui ne se régénère pas.", "Les ongles humains sont la seule partie du corps qui ne se régénère pas."], ["Le Sahara n’est pas le plus grand désert du monde : c’est l’Antarctique.", "Le Sahara n’est pas le plus grand désert du monde : c’est le Gobi."], ["Les vaches ont des meilleures amies et stressent sans elles.", "Les vaches reconnaissent plus de 1 000 visages humains."], ["Le premier programme informatique a été écrit par Ada Lovelace, au XIXe siècle.", "Le premier programme informatique a été écrit par Alan Turing, au XIXe siècle."], ["Haïti est le premier État noir indépendant moderne (1804).", "Haïti est devenu indépendant en 1904."], ["Les koalas ont des empreintes digitales très proches de celles des humains.", "Les kangourous ont des empreintes digitales très proches de celles des humains."]], "CAPITALES": [["France", "Paris"], ["Haïti", "Port-au-Prince"], ["Japon", "Tokyo"], ["Brésil", "Brasilia"], ["Canada", "Ottawa"], ["Australie", "Canberra"], ["Égypte", "Le Caire"], ["Italie", "Rome"], ["Espagne", "Madrid"], ["Allemagne", "Berlin"], ["Royaume-Uni", "Londres"], ["Mexique", "Mexico"], ["Argentine", "Buenos Aires"], ["Chine", "Pékin"], ["Inde", "New Delhi"], ["Russie", "Moscou"], ["Turquie", "Ankara"], ["Maroc", "Rabat"], ["Sénégal", "Dakar"], ["Nigeria", "Abuja"], ["Kenya", "Nairobi"], ["Afrique du Sud", "Pretoria"], ["Corée du Sud", "Séoul"], ["Indonésie", "Jakarta"], ["Pérou", "Lima"], ["Chili", "Santiago"], ["Colombie", "Bogota"], ["Cuba", "La Havane"], ["Jamaïque", "Kingston"], ["République dominicaine", "Saint-Domingue"], ["Islande", "Reykjavik"], ["Norvège", "Oslo"]], "PERSONNAGES": [["Marie Curie", ["Scientifique", "Née en Pologne, carrière en France", "Travaux sur la radioactivité", "Deux prix Nobel, en physique et en chimie", "Le polonium porte le nom de son pays natal"]], ["Albert Einstein", ["Physicien", "Né en Allemagne", "Théorie de la relativité", "Célèbre formule E = mc²", "Prix Nobel de physique en 1921"]], ["Léonard de Vinci", ["Artiste et inventeur italien", "Né au XVe siècle", "A peint la Joconde", "A dessiné des machines volantes", "Aussi anatomiste et ingénieur"]], ["Nelson Mandela", ["Homme d’État sud-africain", "27 ans de prison", "A lutté contre l’apartheid", "Premier président noir d’Afrique du Sud", "Prix Nobel de la paix 1993"]], ["Toussaint Louverture", ["Général et homme politique", "Né à Saint-Domingue, actuelle Haïti", "Figure de la Révolution haïtienne", "A aboli l’esclavage dans la colonie", "Mort en France en 1803"]], ["Jeanne d’Arc", ["Héroïne française", "Née vers 1412 en Lorraine", "A conduit l’armée française à Orléans", "Brûlée à Rouen en 1431", "Canonisée en 1920"]], ["Isaac Newton", ["Physicien anglais", "XVIIe siècle", "Loi de la gravitation universelle", "La pomme est sa légende la plus célèbre", "Aussi mathématicien, co-inventeur du calcul"]], ["Ada Lovelace", ["Mathématicienne anglaise", "XIXe siècle", "Fille du poète Lord Byron", "A écrit le premier programme informatique", "Un langage de programmation porte son prénom"]], ["Louis Pasteur", ["Scientifique français", "XIXe siècle", "Vaccin contre la rage", "Pasteurisation du lait", "A fondé un institut à son nom à Paris"]], ["Cléopâtre", ["Reine d’Égypte", "Dernier pharaon d’Égypte", "Parlait plusieurs langues", "Liée à Jules César puis Marc Antoine", "Morte en 30 avant J.-C."]], ["Christophe Colomb", ["Navigateur génois", "Au service de l’Espagne", "Arrivé aux Amériques en 1492", "A atteint Hispaniola, île d’Haïti", "Cherchait une route vers les Indes"]], ["Amelia Earhart", ["Aviatrice américaine", "Première femme à traverser l’Atlantique en solo", "Disparue en 1937 dans le Pacifique", "Pionnière de l’aviation", "Son avion a été retrouvé… jamais, mystère entier"]], ["Frida Kahlo", ["Peintre mexicaine", "Autoportraits célèbres", "Sourcils emblématiques", "Accident de bus à 18 ans", "Maison bleue à Coyoacán"]], ["Wolfgang Amadeus Mozart", ["Compositeur autrichien", "Enfant prodige", "Né à Salzbourg en 1756", "Opéras : Les Noces de Figaro, Don Giovanni", "Mort à 35 ans à Vienne"]], ["Katherine Johnson", ["Mathématicienne américaine", "A travaillé à la NASA", "Calculs des trajectoires orbitales", "Figure du film Les Figures de l’ombre", "Médaille présidentielle de la Liberté en 2015"]], ["Victor Hugo", ["Écrivain français", "XIXe siècle", "Les Misérables", "Notre-Dame de Paris", "Exilé à Guernesey sous Napoléon III"]]], "MOTS_MYSTERE": [["Volcan", ["Nature", "Montagne qui peut entrer en éruption", "Commence par V", "6 lettres", "Le Vésuve en est un"]], ["Photosynthèse", ["Biologie", "Les plantes fabriquent leur nourriture avec la lumière", "Commence par P", "14 lettres", "Elle rejette de l’oxygène"]], ["Gravité", ["Physique", "Force qui attire les objets vers la Terre", "Commence par G", "7 lettres", "Newton l’a décrite"]], ["Équateur", ["Géographie", "Ligne imaginaire au milieu de la Terre", "Commence par É", "8 lettres", "Il sépare les hémisphères nord et sud"]], ["Boussole", ["Invention", "Instrument qui indique le nord", "Commence par B", "8 lettres", "Son aiguille est aimantée"]], ["Caméléon", ["Animal", "Reptile qui change de couleur", "Commence par C", "8 lettres", "Sa langue est très longue"]], ["Télescope", ["Invention", "Instrument pour observer les étoiles", "Commence par T", "9 lettres", "Hubble en est un, dans l’espace"]], ["Archipel", ["Géographie", "Groupe d’îles proches", "Commence par A", "8 lettres", "Les Antilles en forment un"]], ["Squelette", ["Corps humain", "Ensemble des os du corps", "Commence par S", "9 lettres", "206 os chez l’adulte"]], ["Météore", ["Espace", "Étoile filante quand il traverse l’atmosphère", "Commence par M", "7 lettres", "S’il touche le sol, c’est une météorite"]], ["Fossile", ["Nature", "Trace d’un être vivant très ancien dans la roche", "Commence par F", "7 lettres", "Les dinosaures nous en ont laissé"]], ["Pénicilline", ["Médecine", "Premier antibiotique célèbre", "Commence par P", "11 lettres", "Découverte par Fleming en 1928"]], ["Marée", ["Nature", "Montée et descente de la mer", "Commence par M", "5 lettres", "Causée surtout par la Lune"]], ["Hibernation", ["Animal", "Long sommeil d’hiver de certains animaux", "Commence par H", "11 lettres", "L’ours la pratique"]], ["Alphabet", ["Langue", "Ensemble des lettres d’une langue", "Commence par A", "8 lettres", "26 lettres en français"]], ["Boomerang", ["Objet", "Arme de jet qui revient vers le lanceur", "Commence par B", "9 lettres", "Originaire d’Australie"]]], "INTRUS_SAVANT": [[["France", "Italie", "Espagne", "Portugal"], ["Japon", "Chine", "Corée du Sud", "Thaïlande"], ["Lion", "Tigre", "Guépard", "Léopard"], ["Mercure", "Vénus", "Mars", "Jupiter"]], [["Or", "Argent", "Cuivre", "Fer"], ["Chêne", "Pin", "Érable", "Bambou"], ["Requin", "Thon", "Saumon", "Truite"], ["Hiver", "Printemps", "Été", "Automne"]], [["Rouge", "Bleu", "Vert", "Jaune"], ["Lundi", "Mardi", "Jeudi", "Samedi"], ["Aigle", "Faucon", "Hibou", "Corbeau"], ["Nil", "Amazone", "Mississippi", "Danube"]], [["Piano", "Guitare", "Violon", "Trompette"], ["Football", "Basket", "Tennis", "Rugby"], ["Pomme", "Banane", "Mangue", "Ananas"], ["Paris", "Londres", "Madrid", "Rome"]], [["Sahara", "Gobi", "Kalahari", "Atacama"], ["Everest", "Kilimandjaro", "Mont Blanc", "Fuji"], ["Pacifique", "Atlantique", "Indien", "Arctique"], ["Cœur", "Foie", "Poumon", "Rein"]], [["Téléphone", "Ordinateur", "Télévision", "Radio"], ["Avion", "Train", "Bateau", "Vélo"], ["Chat", "Chien", "Cheval", "Vache"], ["École", "Hôpital", "Musée", "Bibliothèque"]]], "BOMBES_CG": [["Des capitales", ["paris", "londres", "madrid", "rome", "berlin", "lisbonne", "bruxelles", "amsterdam", "vienne", "athènes", "dublin", "stockholm", "oslo", "varsovie", "prague", "budapest", "tokyo", "pékin", "le caire", "dakar", "port-au-prince", "mexico", "ottawa", "canberra"]], ["Des pays d’Afrique", ["sénégal", "cameroun", "côte d’ivoire", "maroc", "algérie", "tunisie", "égypte", "nigeria", "ghana", "kenya", "mali", "congo", "madagascar", "éthiopie", "angola", "zambie"]], ["Des animaux", ["chien", "chat", "lion", "tigre", "éléphant", "girafe", "zèbre", "singe", "ours", "loup", "renard", "cheval", "vache", "cochon", "poule", "canard", "poisson", "requin", "baleine", "dauphin"]], ["Des fruits", ["pomme", "banane", "orange", "mangue", "ananas", "fraise", "raisin", "pastèque", "citron", "poire", "pêche", "kiwi", "papaye", "avocat", "cerise"]], ["Des planètes et astres", ["mercure", "vénus", "terre", "mars", "jupiter", "saturne", "uranus", "neptune", "lune", "soleil", "pluton"]], ["Des inventions", ["téléphone", "ampoule", "avion", "voiture", "ordinateur", "télévision", "radio", "imprimerie", "boussole", "télescope", "microscope", "vélo", "train", "internet", "photographie"]], ["Des couleurs", ["rouge", "bleu", "vert", "jaune", "orange", "violet", "rose", "noir", "blanc", "gris", "marron", "turquoise", "doré", "argenté"]], ["Des métiers", ["médecin", "professeur", "boulanger", "pompier", "policier", "pilote", "cuisinier", "artiste", "fermier", "infirmier", "journaliste", "architecte"]]], "DUELS_CHIFFRES": [["Tour Eiffel (antennes)", 330, "Statue de la Liberté (socle compris)", 93, "m"], ["Everest", 8849, "Mont Blanc", 4808, "m"], ["Nil (environ)", 6650, "Amazone (environ)", 6400, "km"], ["Os d’un adulte", 206, "Dents d’un adulte", 32, ""], ["Lunes de Jupiter (connues, 2024)", 95, "Lunes de Mars", 2, ""], ["Année de la Révolution française", 1789, "Année de l’indépendance d’Haïti", 1804, ""], ["Vitesse du son (environ)", 343, "Vitesse d’un guépard en pointe (environ)", 28, "m/s"], ["Profondeur de la fosse des Mariannes (environ)", 10935, "Hauteur de l’Everest", 8849, "m"], ["Pattes d’une araignée", 8, "Pattes d’un insecte", 6, ""], ["Joueurs de basket par équipe sur le terrain", 5, "Joueurs de volley par équipe sur le terrain", 6, ""], ["Température d’ébullition de l’eau (mer)", 100, "Température du corps humain (environ)", 37, "°C"], ["Superficie de la Russie (environ)", 17000000, "Superficie du Canada (environ)", 10000000, "km²"], ["Année du premier pas sur la Lune", 1969, "Année de la chute du mur de Berlin", 1989, ""], ["Cœurs d’une pieuvre", 3, "Cœurs d’un humain", 1, ""], ["Minutes dans une journée", 1440, "Secondes dans une heure", 3600, ""], ["Âge de la Terre (environ, milliards d’années)", 4.5, "Âge du Soleil (environ, milliards d’années)", 4.6, "milliards d’années"]], "LIEUX_MYSTERE": [["Tour Eiffel", ["Monument en fer", "Inaugurée en 1889", "330 m avec antennes", "Symbole de Paris", "Construite par Gustave Eiffel"]], ["Pyramides de Gizeh", ["Monuments très anciens", "En Égypte", "Tombeaux de pharaons", "La plus grande est celle de Khéops", "Près du Caire"]], ["Grande Muraille de Chine", ["Construction immense", "Visible sur des milliers de kilomètres", "Défense contre les invasions du nord", "En Chine", "Commencée il y a plus de 2 000 ans"]], ["Machu Picchu", ["Cité en altitude", "Dans les Andes", "Construite par les Incas", "Au Pérou", "Redécouverte en 1911"]], ["Sahara", ["Le plus grand désert chaud", "En Afrique du Nord", "Dunes de sable", "Presque aussi grand que les États-Unis", "Le Nil le traverse à l’est"]], ["Everest", ["Plus haut sommet du monde", "8 849 m", "Dans l’Himalaya", "Entre le Népal et la Chine", "Première ascension en 1953"]], ["Amazone", ["Fleuve immense", "En Amérique du Sud", "Traverse la plus grande forêt tropicale", "Se jette dans l’Atlantique", "Débit le plus important du monde"]], ["Citadelle Laferrière", ["Forteresse en montagne", "En Haïti", "Construite sous Henri Christophe", "Près de Milot", "Patrimoine mondial de l’UNESCO"]], ["Colisée", ["Amphithéâtre antique", "À Rome", "Combats de gladiateurs", "Construit au Ier siècle", "Peut accueillir des dizaines de milliers de spectateurs"]], ["Taj Mahal", ["Mausolée en marbre blanc", "En Inde", "À Agra", "Construit au XVIIe siècle", "Symbole d’amour d’un empereur pour son épouse"]], ["Grand Canyon", ["Gorge immense", "Aux États-Unis, en Arizona", "Creusé par le fleuve Colorado", "Roche rouge", "Parc national célèbre"]], ["Antarctique", ["Continent glacé", "Au pôle Sud", "Le plus grand désert du monde", "Aucun habitant permanent", "Des manchots y vivent"]], ["Big Ben", ["Tour d’horloge", "À Londres", "Près du Parlement", "Son nom est celui de sa cloche", "Au bord de la Tamise"]], ["Statue de la Liberté", ["Statue géante", "À New York", "Cadeau de la France", "Inaugurée en 1886", "Elle tient une torche"]], ["Mont Fuji", ["Volcan sacré", "Au Japon", "Symbole du pays", "3 776 m", "Près de Tokyo"]], ["Chutes du Niagara", ["Chutes d’eau célèbres", "Entre les États-Unis et le Canada", "Sur la rivière Niagara", "Très puissantes", "Destination touristique majeure"]]], "QUIZ_LABO": [["Symbole chimique de l’eau ?", ["CO2", "H2O", "O2", "NaCl"], 1, "Deux hydrogènes, un oxygène."], ["Symbole chimique du fer ?", ["Fe", "Ir", "Fr", "Pb"], 0, "Fe, du latin ferrum."], ["Quelle planète est surnommée la planète rouge ?", ["Vénus", "Mars", "Jupiter", "Saturne"], 1, "À cause de l’oxyde de fer."], ["Quel organe filtre le sang et produit l’urine ?", ["Foie", "Rein", "Rate", "Pancréas"], 1, "On en a deux."], ["Unité de la force ?", ["Joule", "Watt", "Newton", "Pascal"], 2, "Du nom d’Isaac Newton."], ["Quel gaz les humains rejettent-ils en respirant ?", ["Oxygène", "Dioxyde de carbone", "Azote", "Hélium"], 1, "Les plantes l’utilisent ensuite."], ["Combien de planètes dans le système solaire ?", ["7", "8", "9", "10"], 1, "Pluton est une planète naine depuis 2006."], ["Quel est l’organe le plus grand du corps ?", ["Cœur", "Foie", "Peau", "Poumon"], 2, "Environ 2 m² chez l’adulte."], ["À quelle température l’eau gèle-t-elle ?", ["0 °C", "4 °C", "−10 °C", "10 °C"], 0, "Au niveau de la mer."], ["Quel élément chimique porte le symbole O ?", ["Or", "Oxygène", "Osmium", "Argent"], 1, ""], ["Qui a formulé la loi de la gravitation ?", ["Galilée", "Newton", "Einstein", "Copernic"], 1, "Au XVIIe siècle."], ["Quel instrument sert à voir les cellules ?", ["Télescope", "Microscope", "Périscope", "Stéthoscope"], 1, ""], ["La lumière du Soleil met environ combien de temps à nous parvenir ?", ["8 secondes", "8 minutes", "1 heure", "1 jour"], 1, "Environ 8 min 20 s."], ["Quel métal est attiré par un aimant ?", ["Aluminium", "Cuivre", "Fer", "Or"], 2, "Le fer est ferromagnétique."], ["Combien de chromosomes dans une cellule humaine normale ?", ["23", "46", "48", "64"], 1, "23 paires."], ["Quel est le plus petit os du corps humain ?", ["Étrier (oreille)", "Phalange", "Rotule", "Clavicule"], 0, "Environ 3 mm."], ["Quelle force nous maintient au sol ?", ["Magnétisme", "Friction", "Gravité", "Pression"], 2, ""], ["Le pH d’une solution neutre est… ?", ["0", "7", "14", "1"], 1, "Comme l’eau pure."], ["Quel animal pond des œufs mais allaite ses petits ?", ["Kangourou", "Ornithorynque", "Autruche", "Chauve-souris"], 1, "Un mammifère très particulier."], ["Quelle partie de la cellule contient l’ADN ?", ["Noyau", "Membrane", "Cytoplasme", "Ribosome"], 0, "Chez les cellules eucaryotes."]], "EMOJI_HISTOIRE": [["🗼🇫🇷🎉", "Tour Eiffel"], ["🚀🌕👨‍🚀", "Premier pas sur la Lune"], ["🧱🇩🇪💥", "Chute du mur de Berlin"], ["✈️👬🇺🇸", "Premier vol des frères Wright"], ["🇭🇹⛓️💥", "Indépendance d’Haïti"], ["🍎🌳💡", "Gravité de Newton"], ["💡🔌🏠", "Ampoule électrique"], ["📞☎️👂", "Téléphone"], ["🚢🧊🇬🇧", "Naufrage du Titanic"], ["🏺🇪🇬👑", "Pyramides d’Égypte"], ["🖨️📚🇩🇪", "Imprimerie de Gutenberg"], ["🌍⛵🇪🇸", "Voyage de Christophe Colomb"], ["💉🦠🏆", "Vaccin"], ["🧬🔬👩‍🔬", "ADN"], ["🏰🇭🇹⛰️", "Citadelle Laferrière"], ["🎨🖼️😊", "La Joconde"], ["⚡🪁🌩️", "Paratonnerre de Franklin"], ["🚂💨🛤️", "Train à vapeur"], ["📻🎙️🌍", "Radio"], ["💻🌐🔗", "World Wide Web"]], "GRAND_TRI": [["Chien", "Vivant"], ["Pierre", "Non vivant"], ["Arbre", "Vivant"], ["Voiture", "Non vivant"], ["Poisson", "Vivant"], ["Sable", "Non vivant"], ["Oiseau", "Vivant"], ["Plastique", "Non vivant"], ["Champignon", "Vivant"], ["Verre", "Non vivant"], ["Bactérie", "Vivant"], ["Fer", "Non vivant"], ["Rivière", "Naturel"], ["Pont", "Artificiel"], ["Montagne", "Naturel"], ["Immeuble", "Artificiel"], ["Forêt", "Naturel"], ["Autoroute", "Artificiel"], ["Océan", "Naturel"], ["Barrage", "Artificiel"], ["Volcan", "Naturel"], ["Tunnel", "Artificiel"], ["Désert", "Naturel"], ["Port", "Artificiel"], ["France", "Europe"], ["Japon", "Hors Europe"], ["Italie", "Europe"], ["Brésil", "Hors Europe"], ["Espagne", "Europe"], ["Canada", "Hors Europe"], ["Allemagne", "Europe"], ["Égypte", "Hors Europe"], ["Portugal", "Europe"], ["Mexique", "Hors Europe"], ["Grèce", "Europe"], ["Inde", "Hors Europe"], ["Imprimerie de Gutenberg (vers 1450)", "Avant 1900"], ["Premier iPhone (2007)", "Après 1900"], ["Tour Eiffel (1889)", "Avant 1900"], ["Premier pas sur la Lune (1969)", "Après 1900"], ["Indépendance d’Haïti (1804)", "Avant 1900"], ["Chute du mur de Berlin (1989)", "Après 1900"], ["Train à vapeur commercial (1825)", "Avant 1900"], ["World Wide Web (1989-1991)", "Après 1900"], ["Canal de Suez (1869)", "Avant 1900"], ["Premier satellite Spoutnik (1957)", "Après 1900"], ["Révolution française (1789)", "Avant 1900"], ["Lancement de Facebook (2004)", "Après 1900"], ["Lion", "Animal"], ["Chêne", "Végétal"], ["Aigle", "Animal"], ["Rose", "Végétal"], ["Requin", "Animal"], ["Bambou", "Végétal"], ["Grenouille", "Animal"], ["Cactus", "Végétal"], ["Cheval", "Animal"], ["Tournesol", "Végétal"], ["Papillon", "Animal"], ["Manguier", "Végétal"], ["Microscope", "Science"], ["Smartphone", "Technologie"], ["Télescope", "Science"], ["Ordinateur", "Technologie"], ["Vaccin", "Science"], ["Internet", "Technologie"], ["ADN", "Science"], ["Robot", "Technologie"], ["Gravité", "Science"], ["Avion", "Technologie"], ["Photosynthèse", "Science"], ["Satellite", "Technologie"]], "MOTS_INTERDITS_SAVANT": [["Volcan", ["lave", "éruption", "montagne", "cratère", "magma"]], ["Photosynthèse", ["plante", "lumière", "oxygène", "feuille", "soleil"]], ["Pyramide", ["Égypte", "pharaon", "triangle", "tombeau", "Gizeh"]], ["Boussole", ["nord", "aiguille", "aimant", "direction", "orientation"]], ["Caméléon", ["couleur", "reptile", "langue", "camouflage", "yeux"]], ["Télescope", ["étoiles", "espace", "lentille", "astronomie", "planète"]], ["Sahara", ["désert", "sable", "Afrique", "dune", "chaud"]], ["Citadelle Laferrière", ["Haïti", "forteresse", "Christophe", "Milot", "montagne"]], ["Gravité", ["Newton", "pomme", "attraction", "Terre", "tomber"]], ["Baleine", ["océan", "mammifère", "géant", "nage", "plancton"]], ["Équateur", ["ligne", "Terre", "hémisphère", "milieu", "latitude"]], ["Vaccin", ["maladie", "piqûre", "immunité", "virus", "Pasteur"]], ["Archipel", ["îles", "groupe", "mer", "Antilles", "océan"]], ["Météore", ["étoile filante", "ciel", "atmosphère", "roche", "espace"]], ["Fossile", ["dinosaure", "roche", "ancien", "trace", "os"]], ["Marée", ["mer", "Lune", "montée", "plage", "océan"]]], "ANTIDRAFT": {"connaissance": {"titre": "🧵 Le Lien Logique", "placeholder": "Ta proposition…", "themes": [{"nom": "Des capitales européennes", "valides": ["Paris", "Rome", "Madrid", "Berlin", "Londres", "Lisbonne", "Bruxelles", "Amsterdam", "Vienne", "Varsovie", "Athènes", "Dublin"], "leurres": []}, {"nom": "Des mammifères", "valides": ["Dauphin", "Chauve-souris", "Baleine", "Lion", "Éléphant", "Cheval", "Kangourou", "Ours", "Chien", "Chat", "Girafe", "Zèbre"], "leurres": []}, {"nom": "Des planètes du Système solaire", "valides": ["Mercure", "Vénus", "Terre", "Mars", "Jupiter", "Saturne", "Uranus", "Neptune"], "leurres": []}, {"nom": "Des métaux", "valides": ["Or", "Argent", "Fer", "Cuivre", "Aluminium", "Zinc", "Plomb", "Étain", "Nickel", "Chrome", "Titane", "Mercure"], "leurres": []}, {"nom": "Des pays africains", "valides": ["Sénégal", "Cameroun", "Nigeria", "Égypte", "Maroc", "Algérie", "Tunisie", "Ghana", "Kenya", "Éthiopie", "Mali", "Côte d’Ivoire"], "leurres": []}, {"nom": "Des grands fleuves", "valides": ["Nil", "Amazone", "Mississippi", "Yangtsé", "Danube", "Rhin", "Seine", "Loire", "Rhône", "Congo", "Niger", "Zambèze"], "leurres": []}, {"nom": "Des inventions", "valides": ["Ampoule électrique", "Téléphone", "Avion", "Automobile", "Imprimerie", "Internet", "Radio", "Télévision", "Bicyclette", "Train", "Photographie", "Vaccin"], "leurres": []}, {"nom": "Des scientifiques célèbres", "valides": ["Albert Einstein", "Isaac Newton", "Marie Curie", "Louis Pasteur", "Charles Darwin", "Galilée", "Johannes Kepler", "Niels Bohr", "Nikola Tesla", "Thomas Edison", "Alexander Fleming", "Stephen Hawking"], "leurres": []}, {"nom": "Des organes du corps humain", "valides": ["Cœur", "Cerveau", "Poumon", "Foie", "Rein", "Peau", "Estomac", "Intestin", "Pancréas", "Rate", "Vessie", "Œil"], "leurres": []}, {"nom": "Des langues", "valides": ["Français", "Anglais", "Espagnol", "Portugais", "Allemand", "Italien", "Arabe", "Chinois", "Japonais", "Russe", "Hindi", "Créole haïtien"], "leurres": []}]}}, "SANS_DEP_CG": [{"id": "cg-sommets", "nom": "Hauteurs de sommets", "icone": "🏔️", "unite": "mètres d’altitude", "consigne": "Choisis le sommet dont la hauteur approche la cible sans la dépasser.", "elements": [{"id": "Everest", "nom": "Everest", "meta": "Himalaya", "valeur": 8849}, {"id": "Aconcagua", "nom": "Aconcagua", "meta": "Andes", "valeur": 6961}, {"id": "Denali", "nom": "Denali", "meta": "Alaska", "valeur": 6190}, {"id": "Kilimandjaro", "nom": "Kilimandjaro", "meta": "Tanzanie", "valeur": 5895}, {"id": "Elbrouz", "nom": "Elbrouz", "meta": "Caucase", "valeur": 5642}, {"id": "Mont Kenya", "nom": "Mont Kenya", "meta": "Kenya", "valeur": 5199}, {"id": "Vinson", "nom": "Vinson", "meta": "Antarctique", "valeur": 4892}, {"id": "Mont Blanc", "nom": "Mont Blanc", "meta": "Alpes", "valeur": 4808}, {"id": "Mont Fuji", "nom": "Mont Fuji", "meta": "Japon", "valeur": 3776}, {"id": "Mont Kosciuszko", "nom": "Mont Kosciuszko", "meta": "Australie", "valeur": 2228}, {"id": "Mont Cameroun", "nom": "Mont Cameroun", "meta": "Cameroun", "valeur": 4040}, {"id": "Toubkal", "nom": "Toubkal", "meta": "Maroc", "valeur": 4167}]}, {"id": "cg-fleuves", "nom": "Longueurs de fleuves", "icone": "🌊", "unite": "km de longueur (environ)", "consigne": "Choisis le fleuve dont la longueur approche la cible sans la dépasser.", "elements": [{"id": "Nil", "nom": "Nil", "meta": "Afrique", "valeur": 6650}, {"id": "Amazone", "nom": "Amazone", "meta": "Amérique du Sud", "valeur": 6400}, {"id": "Yangtsé", "nom": "Yangtsé", "meta": "Asie", "valeur": 6300}, {"id": "Congo", "nom": "Congo", "meta": "Afrique", "valeur": 4700}, {"id": "Mékong", "nom": "Mékong", "meta": "Asie", "valeur": 4350}, {"id": "Niger", "nom": "Niger", "meta": "Afrique", "valeur": 4200}, {"id": "Mississippi", "nom": "Mississippi", "meta": "Amérique du Nord", "valeur": 3730}, {"id": "Volga", "nom": "Volga", "meta": "Europe", "valeur": 3530}, {"id": "Danube", "nom": "Danube", "meta": "Europe", "valeur": 2850}, {"id": "Gange", "nom": "Gange", "meta": "Asie", "valeur": 2525}, {"id": "Paraná", "nom": "Paraná", "meta": "Amérique du Sud", "valeur": 4880}, {"id": "Léna", "nom": "Léna", "meta": "Sibérie", "valeur": 4400}]}, {"id": "cg-annees", "nom": "Années d’événements", "icone": "🗓️", "unite": "année de l’événement", "consigne": "Choisis l’événement arrivé au plus près de l’année cible, sans la dépasser.", "elements": [{"id": "Premier pas sur la Lune", "nom": "Premier pas sur la Lune", "meta": "Histoire", "valeur": 1969}, {"id": "Chute du mur de Berlin", "nom": "Chute du mur de Berlin", "meta": "Histoire", "valeur": 1989}, {"id": "Fin de la Seconde Guerre mondiale", "nom": "Fin de la Seconde Guerre mondiale", "meta": "Histoire", "valeur": 1945}, {"id": "Premier vol des frères Wright", "nom": "Premier vol des frères Wright", "meta": "Histoire", "valeur": 1903}, {"id": "Prise de la Bastille", "nom": "Prise de la Bastille", "meta": "Histoire", "valeur": 1789}, {"id": "Indépendance d’Haïti", "nom": "Indépendance d’Haïti", "meta": "Histoire", "valeur": 1804}, {"id": "Première Coupe du monde de football", "nom": "Première Coupe du monde de football", "meta": "Histoire", "valeur": 1930}, {"id": "Premier iPhone", "nom": "Premier iPhone", "meta": "Histoire", "valeur": 2007}, {"id": "Découverte de la pénicilline", "nom": "Découverte de la pénicilline", "meta": "Histoire", "valeur": 1928}, {"id": "Premier satellite Spoutnik", "nom": "Premier satellite Spoutnik", "meta": "Histoire", "valeur": 1957}, {"id": "Ouverture du canal de Suez", "nom": "Ouverture du canal de Suez", "meta": "Histoire", "valeur": 1869}, {"id": "Création de l’ONU", "nom": "Création de l’ONU", "meta": "Histoire", "valeur": 1945}, {"id": "Première ascension de l’Everest", "nom": "Première ascension de l’Everest", "meta": "Histoire", "valeur": 1953}, {"id": "Lancement de Facebook", "nom": "Lancement de Facebook", "meta": "Histoire", "valeur": 2004}, {"id": "Arrivée de Christophe Colomb aux Amériques", "nom": "Arrivée de Christophe Colomb aux Amériques", "meta": "Histoire", "valeur": 1492}, {"id": "Chute de Constantinople", "nom": "Chute de Constantinople", "meta": "Histoire", "valeur": 1453}, {"id": "Début de la Première Guerre mondiale", "nom": "Début de la Première Guerre mondiale", "meta": "Histoire", "valeur": 1914}, {"id": "Premier homme dans l’espace", "nom": "Premier homme dans l’espace", "meta": "Histoire", "valeur": 1961}]}]};

function lignes(salon, gains) {
  return ids(salon).map((id) => pseudoDe(salon, id) + ' ' +
    (gains[id] > 0 ? '+' : '') + (gains[id] || 0)).join(' · ');
}
function appliquer(salon, gains, resume) {
  const p = salon.jeu, mult = p.etat.multiplicateur || 1;
  for (const id of ids(salon)) p.scores[id] += (gains[id] || 0) * mult;
  return finManche(salon, resume + ' — ' + lignes(salon,
    Object.fromEntries(ids(salon).map((id) =>
      [id, (gains[id] || 0) * mult]))));
}
function resoudre(salon, rng, maintenant) {
  const p = salon.jeu, e = p.etat, joueurs = ids(salon);
  const gains = Object.fromEntries(joueurs.map((id) => [id, 0]));
  const rep = e.reponses || {};
  switch (e.sousPhase) {
    case 'qcm': {
      const bonnes = joueurs.filter((id) => rep[id] &&
        rep[id].valeur === e.secret.bonne)
        .sort((a, b) => rep[a].a - rep[b].a);
      bonnes.forEach((id, i) => { gains[id] = 100 + Math.max(0, 30 - i * 10); });
      joueurs.filter((id) => rep[id] && rep[id].valeur !== e.secret.bonne)
        .forEach((id) => { gains[id] = -20; });
      if (p.jeu === 'conquete-monde') {
        if (bonnes.length) {
          e.sousPhase = 'territoire'; e.tourId = bonnes[0];
          e.attendus = [bonnes[0]]; e.fait = {}; e.reponses = {};
          e.deadline = maintenant + 30000;
          e.gainsEnAttente = gains;
          e.resume = '✓ ' + pseudoDe(salon, bonnes[0]) +
            ' choisit un territoire…';
          return { ok: true };
        }
        return appliquer(salon, gains, '✕ Personne. ' +
          (e.secret.explication || ''));
      }
      return appliquer(salon, gains,
        (bonnes.length ? '✓ ' + e.choix[e.secret.bonne] : '✕ ' +
          e.choix[e.secret.bonne]) + '. ' + (e.secret.explication || ''));
    }
    case 'territoire': {
      const g = e.gainsEnAttente || gains;
      return appliquer(salon, g, 'Territoires : ' +
        joueurs.map((id) => pseudoDe(salon, id) + ' ' +
          e.territoires.filter((t) => t === id).length).join(' · '));
    }
    case 'ordre': {
      const bonOrdre = e.secret.ordre.map((x) => x[0]);
      for (const id of joueurs) {
        const prop = (rep[id] && rep[id].valeur) || [];
        let pts = 0;
        prop.forEach((nom, i) => { pts += nom === bonOrdre[i] ? 50 : -10; });
        gains[id] = pts;
      }
      return appliquer(salon, gains, 'Ordre : ' +
        e.secret.ordre.map((x) => x[0] + ' (' + x[1] + ')').join(' → '));
    }
    case 'carte': {
      const det = [];
      for (const id of joueurs) {
        if (!rep[id]) continue;
        const km = Math.round(distKm(rep[id].lat, rep[id].lon,
          e.secret.lat, e.secret.lon));
        gains[id] = pointsGeoKm(km);
        det.push(pseudoDe(salon, id) + ' à ' + km + ' km');
      }
      return appliquer(salon, gains, '📍 ' + e.secret.nom + ' — ' +
        det.join(' · '));
    }
    case 'estimation': { // Juste Chiffre phase 1 -> mises
      e.estimations = Object.fromEntries(joueurs.map((id) =>
        [id, rep[id] ? rep[id].valeur : null]));
      e.sousPhase = 'mise'; e.fait = {}; e.reponses = {};
      e.attendus = joueurs.filter((id) => e.estimations[id] != null);
      if (!e.attendus.length) return appliquer(salon, gains,
        'Réponse : ' + e.secret.valeur);
      e.deadline = maintenant + 30000;
      e.resume = 'Mise tes 3 jetons sur l’estimation la plus proche !';
      return { ok: true };
    }
    case 'mise': {
      const cible = e.secret.valeur;
      const ecarts = joueurs.filter((id) => e.estimations[id] != null)
        .map((id) => ({ id, ecart: Math.abs(e.estimations[id] - cible) }))
        .sort((a, b) => a.ecart - b.ecart);
      const meilleur = ecarts[0];
      if (meilleur) gains[meilleur.id] += 100;
      for (const id of joueurs) {
        const mise = rep[id] && rep[id].valeur;
        if (mise && meilleur && mise.cible === meilleur.id)
          gains[id] += 50 * Math.min(3, mise.jetons || 0);
      }
      return appliquer(salon, gains, 'Réponse : ' + cible +
        (meilleur ? ' · plus proche : ' + pseudoDe(salon, meilleur.id) +
          ' (' + e.estimations[meilleur.id] + ')' : ''));
    }
    case 'estimation-finale': {
      const cible = e.secret.valeur;
      const tries = joueurs.filter((id) => rep[id])
        .sort((a, b) => Math.abs(rep[a].valeur - cible) -
          Math.abs(rep[b].valeur - cible));
      tries.forEach((id, i) => { gains[id] = [100, 60, 30, 10][i] || 0; });
      return appliquer(salon, gains, 'Réponse : ' + cible);
    }
    case 'avant': {
      for (const id of joueurs) {
        if (!rep[id]) continue;
        if (rep[id].valeur === e.secret.bonne) {
          gains[id] = 100;
          const est = rep[id].ecart;
          if (typeof est === 'number' && e.secret.ecart > 0 &&
              Math.abs(est - e.secret.ecart) <= e.secret.ecart * 0.25)
            gains[id] += 50;
        } else gains[id] = -20;
      }
      return appliquer(salon, gains, e.choix[0] + ' (' +
        e.secret.annees[0] + ') · ' + e.choix[1] + ' (' +
        e.secret.annees[1] + ') — écart ' + e.secret.ecart + ' ans');
    }
    case 'texte': {
      const bonnes = joueurs.filter((id) => rep[id] &&
        reponseOk(rep[id].texte, e.secret.reponse))
        .sort((a, b) => rep[a].a - rep[b].a);
      bonnes.forEach((id, i) => { gains[id] = 100 + Math.max(0, 30 - i * 10); });
      joueurs.filter((id) => rep[id] &&
        !reponseOk(rep[id].texte, e.secret.reponse))
        .forEach((id) => { gains[id] = -15; });
      return appliquer(salon, gains, 'Réponse : ' + e.secret.reponse);
    }
    case 'cible': {
      return appliquer(salon, gains, 'C’était : ' + e.secret.reponse);
    }
    case 'grille': {
      for (const id of joueurs) {
        const prop = (rep[id] && rep[id].valeur) || [];
        const fam = e.secret.familles.find((f) =>
          prop.length === 4 && prop.every((x) => f.includes(x)));
        gains[id] = fam ? 150 : prop.length ? -20 : 0;
      }
      return appliquer(salon, gains, 'Familles : ' +
        e.secret.familles.map((f) => f.join(', ')).join(' | '));
    }
    case 'vote-bluff': {
      const narrateur = e.tourId;
      for (const id of joueurs) {
        if (id === narrateur || !rep[id]) continue;
        const devine = rep[id].valeur === (e.secret.estBluff ? 1 : 0);
        if (devine) gains[id] = e.secret.estBluff ? 150 : 100;
        else gains[narrateur] += 50;
      }
      return appliquer(salon, gains, e.secret.estBluff
        ? '🤥 C’était un BLUFF ! Vrai fait : ' + e.secret.vrai
        : '✓ C’était VRAI !');
    }
    case 'devinette': { // Mot Interdit : personne n'a trouvé à temps
      gains[e.tourId] = -20;
      return appliquer(salon, gains, 'Le mot était : ' + e.secret.reponse);
    }
    case 'sans-depasser': {
      const det = [];
      for (const id of joueurs) {
        const nom = rep[id] && rep[id].texte;
        if (!nom) continue;
        const v = e.secret.valeurs[nom];
        if (v == null) continue;
        let pts = 0;
        if (v === e.cible) pts = 150;
        else if (v < e.cible) {
          const r = (e.cible - v) / Math.abs(e.cible || 1);
          pts = r <= 0.02 ? 120 : r <= 0.05 ? 100 : r <= 0.10 ? 80 :
            r <= 0.20 ? 50 : r <= 0.40 ? 25 : 10;
        }
        gains[id] = pts;
        det.push(pseudoDe(salon, id) + ' : ' + nom + ' (' + v + ')');
      }
      return appliquer(salon, gains, 'Cible ' + e.cible + ' ' + e.unite +
        ' — ' + det.join(' · '));
    }
    default:
      return appliquer(salon, gains, 'Manche terminée.');
  }
}
function tourSuivant(salon, rng, maintenant) {
  const p = salon.jeu, e = p.etat, joueurs = ids(salon);
  const i = joueurs.indexOf(e.tourId);
  for (let k = 1; k <= joueurs.length; k++) {
    const cand = joueurs[(i + k) % joueurs.length];
    if (salon.joueurs.find((j) => j.id === cand && j.connecte !== false) &&
        (p.jeu !== 'bombe-categories' || e.vies[cand] > 0)) {
      e.tourId = cand; e.attendus = [cand]; e.fait = {};
      return cand;
    }
  }
  return null;
}
export function agirConnaissance(salon, uid, action, rng = Math.random,
    maintenant = Date.now()) {
  if (!salon || !action || typeof action.type !== 'string')
    return { erreur: 'action_inconnue' };
  if (!membre(salon, uid)) return { erreur: 'pas_membre' };
  if (action.type === 'demarrer') {
    if (salon.hoteId !== uid) return { erreur: 'hote_seul' };
    return demarrerConnaissance(salon, action.config || salon.config,
      rng, maintenant);
  }
  const p = salon.jeu;
  if (!p || p.jeuId !== JEU_CONNAISSANCE) return { erreur: 'partie_absente' };
  if (action.type === 'rejouer') {
    if (salon.hoteId !== uid) return { erreur: 'hote_seul' };
    if (p.phase !== 'fin') return { erreur: 'phase_incorrecte' };
    return demarrerConnaissance(salon, salon.config, rng, maintenant);
  }
  if (p.phase === 'revelation') {
    if (action.type === 'suivante') {
      if (salon.hoteId !== uid) return { erreur: 'hote_seul' };
      return mancheSuivante(salon, rng, maintenant);
    }
    return { erreur: 'phase_incorrecte' };
  }
  if (p.phase !== 'jeu') return { erreur: 'phase_incorrecte' };
  if (action.type === 'forcer') {
    if (salon.hoteId !== uid) return { erreur: 'hote_seul' };
    return forcerConnaissance(salon, rng, maintenant);
  }
  if (action.type !== 'action') return { erreur: 'action_inconnue' };
  const a = action.action || {}, e = p.etat, joueurs = ids(salon);
  const simultane = (enregistrer) => {
    if (!(e.attendus || []).includes(uid)) return { erreur: 'pas_ton_tour' };
    if (e.fait[uid]) return { erreur: 'deja_fait' };
    const r = enregistrer();
    if (r) return r;
    e.fait[uid] = true;
    if (tousFaits(salon)) return resoudre(salon, rng, maintenant);
    return { ok: true };
  };
  switch (e.sousPhase) {
    case 'qcm': case 'avant':
      return simultane(() => {
        const v = Number(a.valeur);
        if (!Number.isInteger(v) || v < 0 || v >= e.choix.length)
          return { erreur: 'choix_invalide' };
        e.reponses[uid] = { valeur: v, a: maintenant,
          ecart: typeof a.ecart === 'number' ? a.ecart : null };
      });
    case 'ordre': case 'grille':
      return simultane(() => {
        const v = Array.isArray(a.valeur) ? a.valeur.map(String) : [];
        if (v.length !== 4 || new Set(v).size !== 4 ||
            !v.every((x) => e.elements.includes(x)))
          return { erreur: 'choix_invalide' };
        e.reponses[uid] = { valeur: v, a: maintenant };
      });
    case 'carte':
      return simultane(() => {
        const lat = Number(a.lat), lon = Number(a.lon);
        if (!isFinite(lat) || !isFinite(lon) || Math.abs(lat) > 90 ||
            Math.abs(lon) > 180) return { erreur: 'choix_invalide' };
        e.reponses[uid] = { lat, lon, a: maintenant };
      });
    case 'estimation': case 'estimation-finale':
      return simultane(() => {
        const v = Number(a.valeur);
        if (!isFinite(v)) return { erreur: 'choix_invalide' };
        e.reponses[uid] = { valeur: v, a: maintenant };
      });
    case 'mise':
      return simultane(() => {
        if (!joueurs.includes(a.cible) || e.estimations[a.cible] == null)
          return { erreur: 'choix_invalide' };
        e.reponses[uid] = { valeur: { cible: a.cible,
          jetons: Math.max(1, Math.min(3, Number(a.jetons) || 1)) },
          a: maintenant };
      });
    case 'texte':
      return simultane(() => {
        const t = propre(a.texte, 80);
        if (!t) return { erreur: 'texte_vide' };
        e.reponses[uid] = { texte: t, a: maintenant };
      });
    case 'sans-depasser':
      return simultane(() => {
        const t = propre(a.texte, 80);
        if (!e.elements.some((x) => x.nom === t))
          return { erreur: 'choix_invalide' };
        e.reponses[uid] = { texte: t, a: maintenant };
      });
    case 'cible': {
      if (e.fait[uid]) return { erreur: 'deja_fait' };
      const t = propre(a.texte, 80);
      if (!t) return { erreur: 'texte_vide' };
      if (reponseOk(t, e.secret.reponse)) {
        const pts = [100, 80, 60, 40, 20][Math.min(4, e.indice)];
        p.scores[uid] += pts;
        return finManche(salon, '🎯 ' + pseudoDe(salon, uid) +
          ' trouve : ' + e.secret.reponse + ' (+' + pts + ')');
      }
      e.fait[uid] = true;
      e.historique.push({ joueur: uid, texte: t, ok: false });
      if (tousFaits(salon)) return resoudre(salon, rng, maintenant);
      return { ok: true };
    }
    case 'annonce': {
      if (uid !== e.tourId) return { erreur: 'pas_ton_tour' };
      const bluff = a.valeur === 1 || a.valeur === 'bluff';
      e.secret.estBluff = bluff;
      e.annonce = bluff ? e.secret.bluff : e.secret.vrai;
      e.sousPhase = 'vote-bluff'; e.fait = {}; e.reponses = {};
      e.attendus = joueurs.filter((id) => id !== uid);
      e.deadline = maintenant + 30000;
      return { ok: true };
    }
    case 'vote-bluff':
      return simultane(() => {
        e.reponses[uid] = { valeur: Number(a.valeur) === 1 ? 1 : 0,
          a: maintenant };
      });
    case 'description': {
      if (uid !== e.tourId) return { erreur: 'pas_ton_tour' };
      const t = propre(a.texte, 200);
      if (!t) return { erreur: 'texte_vide' };
      const nt = ' ' + norm(t) + ' ';
      const faute = [e.secret.reponse, ...e.secret.interdits]
        .find((m) => nt.includes(' ' + norm(m) + ' '));
      if (faute) return { erreur: 'mot_interdit' };
      e.description = t;
      e.sousPhase = 'devinette'; e.fait = {}; e.reponses = {};
      e.attendus = joueurs.filter((id) => id !== uid);
      e.deadline = maintenant + 45000;
      return { ok: true };
    }
    case 'devinette': {
      if (uid === e.tourId) return { erreur: 'pas_ton_tour' };
      if (e.fait[uid]) return { erreur: 'deja_fait' };
      const t = propre(a.texte, 80);
      if (!t) return { erreur: 'texte_vide' };
      if (reponseOk(t, e.secret.reponse)) {
        p.scores[uid] += 100; p.scores[e.tourId] += 50;
        return finManche(salon, '🎯 ' + pseudoDe(salon, uid) +
          ' trouve : ' + e.secret.reponse + ' (+100, descripteur +50)');
      }
      e.fait[uid] = true;
      e.historique.push({ joueur: uid, texte: t, ok: false });
      if (tousFaits(salon)) return resoudre(salon, rng, maintenant);
      return { ok: true };
    }
    case 'territoire': {
      if (uid !== e.tourId) return { erreur: 'pas_ton_tour' };
      const cell = Number(a.valeur);
      if (!Number.isInteger(cell) || cell < 0 || cell > 8)
        return { erreur: 'choix_invalide' };
      e.territoires[cell] = uid;
      salon._cgTerritoires = e.territoires;
      e.gainsEnAttente[uid] += 50;
      return resoudre(salon, rng, maintenant);
    }
    case 'bombe': {
      if (uid !== e.tourId) return { erreur: 'pas_ton_tour' };
      const t = propre(a.texte, 60), nt = norm(t);
      if (!t) return { erreur: 'texte_vide' };
      const valide = e.secret.valides.some((v) => norm(v) === nt) &&
        !e.dits.includes(nt);
      if (!valide) {
        e.historique.push({ joueur: uid, texte: t, ok: false });
        return { erreur: 'reponse_invalide' };
      }
      e.dits.push(nt);
      e.historique.push({ joueur: uid, texte: t, ok: true });
      p.scores[uid] += 10;
      tourSuivant(salon, rng, maintenant);
      return { ok: true };
    }
    case 'antidraft': {
      if (uid !== e.tourId) return { erreur: 'pas_ton_tour' };
      if (a.kind === 'deviner') {
        if (e.chances[uid]) return { erreur: 'deja_fait' };
        e.chances[uid] = true;
        const t = propre(a.texte, 80);
        if (reponseOk(t, e.secret.theme)) {
          const validesTrouvees = e.historique
            .filter((h) => h.ok && !h.exemple).length;
          const jackpot = 400 + 100 * validesTrouvees;
          p.scores[uid] += jackpot;
          return finManche(salon, '🧵 ' + pseudoDe(salon, uid) +
            ' devine le thème : ' + e.secret.theme + ' (+' + jackpot + ')');
        }
        const pertes = e.historique
          .filter((h) => h.ok && h.joueur === uid).length * 100;
        p.scores[uid] -= pertes;
        e.historique.push({ joueur: uid, texte: 'Thème ? ' + t, ok: false });
        if (joueurs.every((id) => e.chances[id]))
          return finManche(salon, 'Personne n’a trouvé. Thème : ' +
            e.secret.theme);
        tourSuivant(salon, rng, maintenant);
        return { ok: true };
      }
      const t = propre(a.texte, 80), nt = norm(t);
      if (!t) return { erreur: 'texte_vide' };
      if (e.trouves.includes(nt)) return { erreur: 'deja_fait' };
      const trouve = e.secret.valides.find((v) => norm(v) === nt) ||
        e.secret.valides.find((v) => {
          const mots = norm(v).split(' ');
          return nt.length >= 4 && mots[mots.length - 1] === nt;
        });
      if (trouve) {
        e.trouves.push(norm(trouve));
        p.scores[uid] += 100;
        e.historique.push({ joueur: uid, texte: trouve, ok: true });
      } else {
        e.historique.push({ joueur: uid, texte: t, ok: false });
      }
      if (e.trouves.length >= e.secret.valides.length)
        return finManche(salon, 'Toutes les réponses trouvées ! Thème : ' +
          e.secret.theme);
      e.toursAntidraft = (e.toursAntidraft || 0) + 1;
      if (e.toursAntidraft >= 48)
        return finManche(salon, 'Limite de tours atteinte. Thème : ' +
          e.secret.theme);
      tourSuivant(salon, rng, maintenant);
      return { ok: true };
    }
    default:
      return { erreur: 'action_inconnue' };
  }
}
export function forcerConnaissance(salon, rng = Math.random,
    maintenant = Date.now()) {
  const p = salon.jeu, e = p.etat;
  if (p.phase !== 'jeu') return { erreur: 'phase_incorrecte' };
  if (e.sousPhase === 'bombe') return exploserBombe(salon, rng, maintenant);
  if (['annonce', 'description', 'territoire'].includes(e.sousPhase)) {
    if (e.sousPhase === 'territoire') return resoudre(salon, rng, maintenant);
    return finManche(salon, 'Manche avancée par l’hôte (joueur absent).');
  }
  if (e.sousPhase === 'antidraft') {
    tourSuivant(salon, rng, maintenant);
    p.message = 'Tour passé par l’hôte.';
    return { ok: true };
  }
  return resoudre(salon, rng, maintenant);
}
function exploserBombe(salon, rng, maintenant) {
  const p = salon.jeu, e = p.etat;
  const victime = e.tourId;
  e.vies[victime] = Math.max(0, (e.vies[victime] || 3) - 1);
  salon._cgVies = e.vies;
  const vivants = ids(salon).filter((id) => e.vies[id] > 0);
  const resume = '💥 La bombe explose sur ' + pseudoDe(salon, victime) +
    ' ! Vies : ' + ids(salon).map((id) => pseudoDe(salon, id) + ' ' +
      '❤️'.repeat(e.vies[id])).join(' · ');
  if (vivants.length <= 1) {
    if (vivants.length) p.scores[vivants[0]] += 200;
    p.manche = p.manchesTotal;
  }
  return finManche(salon, resume);
}
export function tickConnaissance(salon, maintenant = Date.now()) {
  const p = salon && salon.jeu;
  if (!p || p.jeuId !== JEU_CONNAISSANCE || p.phase !== 'jeu') return false;
  const e = p.etat;
  if (!e.deadline || maintenant < e.deadline) return false;
  if (e.sousPhase === 'cible') {
    if (e.indice < 4) {
      e.indice++;
      e.indices = e.secret.indices.slice(0, e.indice + 1);
      e.fait = {};
      e.deadline = maintenant + 15000;
      return true;
    }
    resoudre(salon, Math.random, maintenant);
    return true;
  }
  if (e.sousPhase === 'bombe') {
    exploserBombe(salon, Math.random, maintenant);
    return true;
  }
  if (['annonce', 'description'].includes(e.sousPhase)) {
    finManche(salon, '⏰ Temps écoulé.');
    return true;
  }
  resoudre(salon, Math.random, maintenant);
  return true;
}
export function echeanceConnaissance(salon) {
  const p = salon && salon.jeu;
  if (!p || p.phase !== 'jeu') return null;
  return p.etat.deadline || null;
}
export function avanceDepartConnaissance(salon, maintenant = Date.now()) {
  const p = salon && salon.jeu;
  if (!p || p.jeuId !== JEU_CONNAISSANCE || p.phase !== 'jeu') return false;
  const e = p.etat;
  if (e.tourId && !salon.joueurs.some((j) => j.id === e.tourId &&
      j.connecte !== false)) {
    if (e.sousPhase === 'bombe') {
      tourSuivant(salon, Math.random, maintenant);
      e.deadline = maintenant + 30000;
      return true;
    }
    if (e.sousPhase === 'antidraft') {
      tourSuivant(salon, Math.random, maintenant);
      return true;
    }
  }
  if (e.attendus && e.attendus.length && tousFaits(salon) &&
      e.attendus.some((id) => !(e.fait || {})[id])) {
    resoudre(salon, Math.random, maintenant);
    return true;
  }
  return false;
}
export function vueConnaissance(salon, uid = '') {
  const p = salon.jeu;
  if (!p || p.jeuId !== JEU_CONNAISSANCE) return null;
  const copie = JSON.parse(JSON.stringify(p));
  const e = copie.etat || {};
  const monPrive = (e.prive || {})[uid] || null;
  delete e.secret;
  delete e.gainsEnAttente;
  e.prive = monPrive;
  // Réponses simultanées masquées systématiquement en phase jeu
  // (v1.0.50) ; les estimations ne sont publiques qu'en sous-phase
  // « mise », où le jeu les révèle exprès pour parier dessus.
  // Tout nouveau champ secret/simultané doit être ajouté ici (ou
  // dans e.secret, jamais envoyé), sinon il fuit chez tout le monde.
  if (copie.phase === 'jeu') {
    e.reponses = {};
    if (e.sousPhase !== 'mise') e.estimations = {};
  }
  copie.attendus = attendus(salon);
  copie.tourId = e.tourId || null;
  return copie;
}
export const _interne = { manchesPour, pointsClassement, reponseOk };
