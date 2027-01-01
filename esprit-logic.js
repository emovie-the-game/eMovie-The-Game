// eMovie — univers « L'Esprit » : 25 jeux (chimie, maths, philo,
// physique, psychologie), logique pure partagée local + Cloudflare.
// Le serveur est arbitre en ligne : secrets dans etat.prive (par
// joueur) ou etat.secret (jamais envoyé), vue personnalisée.
// Aucun fait inventé : mécaniques et contenus de jeu seulement.
export const JEU_ESPRIT = 'esprit';

export const DISCIPLINES = [
  { id: 'chimie', nom: 'Chimie', icone: '⚗️' },
  { id: 'maths', nom: 'Mathématiques', icone: '➗' },
  { id: 'philo', nom: 'Philosophie', icone: '🏛️' },
  { id: 'physique', nom: 'Physique', icone: '🔭' },
  { id: 'psycho', nom: 'Psychologie', icone: '💭' },
];

export const JEUX_ESPRIT = [
  { id: 'molecule-express', discipline: 'chimie', nom: 'Molécule Express', icone: '⚗️', min: 2, max: 8, duree: '5 min', regle: 'Draft d’atomes aux dés, forme les molécules qui rapportent le plus.' },
  { id: 'charge-zero', discipline: 'chimie', nom: 'Charge Zéro', icone: '🧲', min: 2, max: 8, duree: '5 min', regle: 'Lance les ions, arrête-toi sur une charge totale de zéro.' },
  { id: 'bras-de-fer-ph', discipline: 'chimie', nom: 'Bras de fer pH', icone: '🧪', min: 2, max: 8, duree: '5 min', regle: 'Acide contre base : mise tes gouttes en secret, tire le curseur de ton côté.' },
  { id: 'valence', discipline: 'chimie', nom: 'Valence', icone: '🔗', min: 2, max: 4, duree: '10 min', regle: 'Pose des atomes sur la grille et complète des molécules.' },
  { id: 'formule-secrete', discipline: 'chimie', nom: 'Formule Secrète', icone: '🔐', min: 2, max: 8, duree: '5 min', regle: 'Casse le code de 4 symboles en 8 essais.' },
  { id: 'cible-folle', discipline: 'maths', nom: 'Cible Folle', icone: '🎯', min: 2, max: 8, duree: '5 min', regle: 'Combine 5 dés pour atteindre la cible en 60 secondes.' },
  { id: 'empire-rectangles', discipline: 'maths', nom: 'Empire des Rectangles', icone: '🗺️', min: 2, max: 4, duree: '10 min', regle: 'Les dés donnent un rectangle : conquiers la plus grande surface.' },
  { id: 'dernier-jeton', discipline: 'maths', nom: 'Le Dernier Jeton', icone: '🪙', min: 2, max: 8, duree: '5 min', regle: 'Retire 1, 2 ou 3 jetons. Qui prend le dernier perd la manche.' },
  { id: 'bataille-zones', discipline: 'maths', nom: 'Bataille des Zones', icone: '🛡️', min: 2, max: 8, duree: '5 min', regle: 'Répartis 20 soldats en secret sur 5 zones.' },
  { id: 'tresor-distance', discipline: 'maths', nom: 'Trésor à Distance', icone: '💎', min: 2, max: 8, duree: '5 min', regle: 'Cache ton trésor, on ne te donne que la distance.' },
  { id: 'contre-exemple', discipline: 'philo', nom: 'Chasse au Contre-exemple', icone: '🏹', min: 2, max: 8, duree: '10 min', regle: 'Défends ta définition contre les contre-exemples.' },
  { id: 'bateau-thesee', discipline: 'philo', nom: 'Le Bateau de Thésée', icone: '⛵', min: 2, max: 8, duree: '5 min', regle: 'Transforme l’objet trait par trait, sans toucher à son essence.' },
  { id: 'voile-ignorance', discipline: 'philo', nom: 'Le Voile d’Ignorance', icone: '🎭', min: 2, max: 6, duree: '5 min', regle: 'Partage les biens sans savoir quel lot il te restera.' },
  { id: 'pacte-poignard', discipline: 'philo', nom: 'Pacte ou Poignard', icone: '🤝', min: 2, max: 8, duree: '5 min', regle: 'Confiance ou trahison, en secret, tour après tour.' },
  { id: 'avocat-absurde', discipline: 'philo', nom: 'L’Avocat de l’Absurde', icone: '⚖️', min: 2, max: 8, duree: '10 min', regle: 'Défends une thèse absurde contre les objections.' },
  { id: 'grand-prix-inertie', discipline: 'physique', nom: 'Grand Prix Inertie', icone: '🏎️', min: 2, max: 4, duree: '10 min', regle: 'Ta vitesse ne change que d’un cran par tour. Franchis l’arrivée.' },
  { id: 'bascule', discipline: 'physique', nom: 'Bascule', icone: '⚖️', min: 2, max: 8, duree: '5 min', regle: 'Pose tes poids sans faire pencher la balance.' },
  { id: 'court-circuit', discipline: 'physique', nom: 'Court-Circuit', icone: '💡', min: 2, max: 8, duree: '10 min', regle: 'Trace le fil jusqu’à la lampe, ou barre la route.' },
  { id: 'laser-miroirs', discipline: 'physique', nom: 'Laser Miroirs', icone: '🔦', min: 2, max: 8, duree: '10 min', regle: 'Pose des miroirs et guide le rayon vers les étoiles.' },
  { id: 'flotte-ou-coule', discipline: 'physique', nom: 'Flotte ou Coule', icone: '🚢', min: 2, max: 8, duree: '5 min', regle: 'Charge le bateau… ou crie « Coule ! » au bon moment.' },
  { id: 'piege-couleur', discipline: 'psycho', nom: 'Piège Couleur', icone: '🎨', min: 2, max: 8, duree: '5 min', regle: 'Dis la couleur du carré, pas le mot. Vite, sans te tromper.' },
  { id: 'valise-fantome', discipline: 'psycho', nom: 'La Valise Fantôme', icone: '🧳', min: 2, max: 8, duree: '5 min', regle: 'Répète toute la valise dans l’ordre, puis ajoute un objet.' },
  { id: 'ton-cache', discipline: 'psycho', nom: 'Ton Caché', icone: '🎙️', min: 2, max: 8, duree: '5 min', regle: 'Une phrase, un ton secret : les autres devinent l’émotion.' },
  { id: 'ancre', discipline: 'psycho', nom: 'L’Ancre', icone: '⚓', min: 2, max: 8, duree: '5 min', regle: 'Estime juste, sans te laisser influencer par le nombre annoncé.' },
  { id: 'dans-ta-tete', discipline: 'psycho', nom: 'Dans Ta Tête', icone: '💭', min: 2, max: 8, duree: '5 min', regle: 'Prévois le choix secret de la cible, indice vrai ou faux.' },
];
export const JEU_PAR_ID = Object.fromEntries(JEUX_ESPRIT.map((j) => [j.id, j]));

const propre = (s, max = 120) => String(s ?? '').trim().slice(0, max);
const norm = (s) => propre(s, 200).toLowerCase().normalize('NFD')
  .replace(/[̀-ͯ]/g, '').replace(/[^a-z0-9]+/g, ' ').trim();
const ids = (salon) => salon.joueurs.map((j) => j.id);
const connectes = (salon) => salon.joueurs.filter((j) => j.connecte !== false);
const membre = (salon, id) => salon.joueurs.some((j) => j.id === id);
const pseudoDe = (salon, id) =>
  (salon.joueurs.find((j) => j.id === id) || {}).pseudo || 'Joueur';
const de = (rng) => 1 + Math.floor(rng() * 6);
const melanger = (a, rng) => {
  const x = [...a];
  for (let i = x.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1)); [x[i], x[j]] = [x[j], x[i]];
  }
  return x;
};
const choix = (a, rng) => a[Math.floor(rng() * a.length)];

function scoresInit(salon) {
  const s = {}; for (const j of salon.joueurs) s[j.id] = 0; return s;
}
function terminer(salon, message) {
  const p = salon.jeu;
  p.phase = 'fin'; p.message = message || p.message || '';
  const max = Math.max(...Object.values(p.scores));
  p.gagnants = ids(salon).filter((id) => p.scores[id] === max);
  salon.statut = 'termine';
  return { ok: true };
}
function mancheSuivante(salon, rng, maintenant) {
  const p = salon.jeu;
  if (p.manche >= p.manchesTotal) return terminer(salon);
  p.manche++;
  demarrerManche(salon, rng, maintenant);
  return { ok: true };
}
// Joueurs dont on attend une action simultanée.
function attendus(salon) {
  const p = salon.jeu, e = p.etat;
  if (!p || p.phase !== 'jeu') return [];
  const fait = e.fait || {};
  return (e.attendus || []).filter((id) => !fait[id] &&
    salon.joueurs.some((j) => j.id === id && j.connecte !== false));
}
function tousFaits(salon) { return attendus(salon).length === 0; }

export function demarrerEsprit(salon, config, rng = Math.random, maintenant = Date.now()) {
  const jeuId = (config && config.jeu) || (salon.config && salon.config.jeu) || '';
  const meta = JEU_PAR_ID[jeuId];
  if (!meta) return { erreur: 'jeu_inconnu' };
  const presents = connectes(salon);
  if (presents.length < meta.min) return { erreur: 'pas_assez_de_joueurs' };
  if (presents.length > meta.max) return { erreur: 'salon_plein' };
  salon.joueurs = presents;
  salon.config = { jeu: jeuId };
  salon.jeu = {
    jeuId: JEU_ESPRIT, jeu: jeuId, phase: 'jeu',
    manche: 1, manchesTotal: manchesPour(jeuId, presents.length),
    tour: 0, scores: scoresInit(salon), etat: {}, message: '',
    gagnants: [], demarreA: maintenant,
  };
  salon.statut = 'en_cours';
  demarrerManche(salon, rng, maintenant);
  return { ok: true };
}
function manchesPour(jeuId, n) {
  switch (jeuId) {
    case 'molecule-express': case 'valence': case 'tresor-distance':
    case 'laser-miroirs': case 'grand-prix-inertie': case 'piege-couleur':
      return 3;
    case 'charge-zero': case 'bras-de-fer-ph': case 'dernier-jeton':
    case 'bataille-zones': case 'bascule': case 'valise-fantome': return 5;
    case 'court-circuit': return 4;
    case 'empire-rectangles': case 'flotte-ou-coule': return 1;
    case 'pacte-poignard': return 10; // fin aléatoire dès le 5e tour
    case 'voile-ignorance': return n;
    case 'formule-secrete': case 'contre-exemple': case 'bateau-thesee':
    case 'avocat-absurde': return 2 * n;
    case 'ton-cache': case 'ancre': case 'dans-ta-tete': return 3 * n;
    case 'cible-folle': return 7;
    default: return 3;
  }
}

/* ---------- Données de jeu (contenus, pas des faits) ---------- */
const MOTS_DEFINIR = ['ami', 'art', 'héros', 'liberté', 'jeu', 'maison',
  'oiseau', 'intelligence', 'sport', 'musique', 'vérité', 'famille'];
const THESES_ABSURDES = [
  'Les chaussettes ont des droits.', 'Il faut interdire les lundis.',
  'Les chats devraient voter.', 'Dormir devrait être un sport olympique.',
  'Les parapluies sont des armes secrètes.',
  'On devrait payer les gens pour ne rien faire.',
  'Les miroirs nous espionnent.', 'Manger des bonbons rend plus intelligent.',
  'Les nuages sont des moutons du ciel.',
  'Il faut donner un permis pour rire en public.',
];
const OBJETS_THESEE = [
  { nom: 'Moto', traits: [['Couleur', 'rouge', 'bleue'], ['Roues', '2 roues', '3 roues'],
    ['Bruit', 'bruyante', 'silencieuse'], ['Vitesse', 'rapide', 'lente'],
    ['Énergie', 'à essence', 'électrique']] },
  { nom: 'Maison', traits: [['Toit', 'en tuiles', 'plat'], ['Murs', 'en pierre', 'en bois'],
    ['Fenêtres', 'petites', 'géantes'], ['Jardin', 'avec jardin', 'sans jardin'],
    ['Étages', '1 étage', '3 étages']] },
  { nom: 'Robot', traits: [['Voix', 'métallique', 'humaine'], ['Bras', '2 bras', '4 bras'],
    ['Yeux', 'lumineux', 'éteints'], ['Taille', 'petit', 'géant'],
    ['Humeur', 'joyeux', 'grognon']] },
  { nom: 'Bateau', traits: [['Voiles', 'blanches', 'noires'], ['Coque', 'en bois', 'en métal'],
    ['Mât', 'un mât', 'deux mâts'], ['Vitesse', 'lent', 'rapide'],
    ['Nom', '« Éclair »', '« Tortue »']] },
  { nom: 'Arbre', traits: [['Feuilles', 'vertes', 'rouges'], ['Tronc', 'droit', 'tordu'],
    ['Fruits', 'des pommes', 'des oranges'], ['Hauteur', 'petit', 'immense'],
    ['Racines', 'profondes', 'en surface']] },
];
const BIENS_VOILE = ['🏠 Maison', '🍞 Nourriture', '💊 Santé', '📚 Livres',
  '🎸 Musique', '🚲 Vélo'];
const EMOTIONS = ['joie', 'colère', 'peur', 'tristesse', 'surprise', 'ennui'];
const OPTIONS_TETE = [
  ['La plage', 'La montagne', 'La ville', 'Le lit'],
  ['Pizza', 'Burger', 'Sushi', 'Salade'],
  ['Football', 'Basket', 'Tennis', 'Natation'],
  ['Un film', 'Un livre', 'Un jeu vidéo', 'Une sieste'],
  ['Le matin', 'Le midi', 'Le soir', 'La nuit'],
  ['Chien', 'Chat', 'Perroquet', 'Poisson'],
];
const COULEURS = [
  { nom: 'rouge', carre: '🟥' }, { nom: 'bleu', carre: '🟦' },
  { nom: 'vert', carre: '🟩' }, { nom: 'jaune', carre: '🟨' },
  { nom: 'violet', carre: '🟪' }, { nom: 'orange', carre: '🟧' },
];
const CIRCUITS = [
  ['############', '#S........F#', '#..##......#', '#..##..##..#',
   '#......##.F#', '#S....##...#', '#..........#', '############'],
  ['############', '#S....#...F#', '#.##..#....#', '#.##.....#.#',
   '#....###.#.#', '#S.......#F#', '#..##......#', '############'],
  ['############', '#S.........#', '#.########.#', '#.#......#.#',
   '#.#.####.#F#', '#S#....#...#', '#......##.F#', '############'],
];

function demarrerManche(salon, rng, maintenant) {
  const p = salon.jeu, joueurs = ids(salon), n = joueurs.length;
  const m = p.manche;
  // v1.0.50 : sans ce retour en phase jeu, les manches 2+ restaient
  // en phase revelation et chaque « suivante » sautait une manche.
  p.phase = 'jeu';
  p.tour = (m - 1) % n;
  p.message = '';
  const e = { fait: {}, prive: {}, secret: null };
  p.etat = e;
  switch (p.jeu) {
    case 'molecule-express': {
      const faces = ['H', 'H', 'C', 'O', 'N', 'Cl'];
      e.pool = Array.from({ length: 9 }, () => faces[de(rng) - 1]);
      e.mains = {}; joueurs.forEach((id) => { e.mains[id] = []; });
      e.sousPhase = 'draft';
      p.message = 'À tour de rôle, prends un atome.';
      break;
    }
    case 'charge-zero':
      e.ions = []; e.charge = 0; e.sousPhase = 'lancer';
      p.message = 'Lance des ions, arrête-toi sur zéro.';
      break;
    case 'bras-de-fer-ph':
      e.curseur = 7; e.tourManche = 1;
      e.camps = {}; joueurs.forEach((id, i) =>
        { e.camps[id] = (i + m) % 2 === 0 ? 'acide' : 'base'; });
      e.gouttes = {}; joueurs.forEach((id) => { e.gouttes[id] = 10; });
      e.mises = {}; e.attendus = [...joueurs]; e.sousPhase = 'mise';
      p.message = 'Mise 0 à 3 gouttes en secret.';
      break;
    case 'valence':
      e.grille = Array(25).fill(null); e.liaisons = [];
      e.passes = 0; e.sousPhase = 'pose';
      p.message = 'Pose un atome et relie-le à ses voisins.';
      break;
    case 'formule-secrete': {
      e.codeur = joueurs[(m - 1) % n];
      e.decodeur = joueurs[m % n];
      e.essais = []; e.sousPhase = 'code';
      p.tour = joueurs.indexOf(e.codeur);
      p.message = pseudoDe(salon, e.codeur) + ' cache un code de 4 symboles.';
      break;
    }
    case 'cible-folle':
      e.des = Array.from({ length: 5 }, () => de(rng));
      e.cible = de(rng) * 10 + de(rng);
      e.reponses = {}; e.attendus = [...joueurs];
      e.deadline = maintenant + 60000; e.sousPhase = 'calcul';
      p.message = 'Atteins ' + e.cible + ' avec les dés.';
      break;
    case 'empire-rectangles': {
      e.grille = Array(100).fill(-1);
      const coins = [0, 99, 9, 90];
      joueurs.forEach((id, i) => { e.grille[coins[i]] = i; });
      e.des = [de(rng), de(rng)]; e.passesConsecutives = 0;
      e.sousPhase = 'pose';
      p.message = 'Colle ton rectangle à ton territoire.';
      break;
    }
    case 'dernier-jeton':
      e.jetons = 21; e.sousPhase = 'retrait';
      p.message = '21 jetons. Ne prends pas le dernier !';
      break;
    case 'bataille-zones':
      e.allocations = {}; e.attendus = [...joueurs]; e.sousPhase = 'repartition';
      p.message = 'Répartis 20 soldats sur les 5 zones, en secret.';
      break;
    case 'tresor-distance':
      e.secret = { tresors: {} }; e.attendus = [...joueurs];
      e.sousPhase = 'cache'; e.trouve = null;
      p.message = 'Cache ton trésor sur la grille.';
      break;
    case 'contre-exemple':
      e.defenseur = joueurs[(m - 1) % n];
      e.mot = MOTS_DEFINIR[(m - 1) % MOTS_DEFINIR.length];
      e.definition = ''; e.propositions = []; e.corrections = 0;
      e.sousPhase = 'definition'; p.tour = joueurs.indexOf(e.defenseur);
      p.message = pseudoDe(salon, e.defenseur) + ' définit « ' + e.mot + ' ».';
      break;
    case 'bateau-thesee': {
      e.gardien = joueurs[(m - 1) % n];
      e.transformateur = joueurs[m % n];
      const obj = OBJETS_THESEE[(m - 1) % OBJETS_THESEE.length];
      e.objet = obj.nom;
      e.traits = obj.traits.map(([nom, a, b]) =>
        ({ nom, valeur: a, alternative: b, change: false }));
      e.secret = { essentiel: Math.floor(rng() * 5) };
      e.prive[e.gardien] = { essentiel: e.secret.essentiel };
      e.gainManche = 0; e.sousPhase = 'transformation';
      p.tour = joueurs.indexOf(e.transformateur);
      p.message = pseudoDe(salon, e.transformateur) +
        ' transforme : ' + e.objet + '.';
      break;
    }
    case 'voile-ignorance':
      e.partageur = joueurs[(m - 1) % n];
      e.valeurs = {}; e.attendus = [...joueurs]; e.sousPhase = 'valeurs';
      p.message = 'Donne 10 points de valeur aux 6 biens, en secret.';
      break;
    case 'pacte-poignard': {
      const ordre = joueurs.map((_, i) => joueurs[(i + m - 1) % n]);
      e.paires = [];
      for (let i = 0; i + 1 < ordre.length; i += 2)
        e.paires.push([ordre[i], ordre[i + 1]]);
      e.bye = ordre.length % 2 ? ordre[ordre.length - 1] : null;
      e.choix = {}; e.attendus = e.paires.flat(); e.sousPhase = 'choix';
      p.message = 'Négociez, puis 🤝 ou 🗡️ en secret.';
      break;
    }
    case 'avocat-absurde':
      e.avocat = joueurs[(m - 1) % n];
      e.these = THESES_ABSURDES[(m - 1) % THESES_ABSURDES.length];
      e.objections = []; e.sousPhase = 'objections';
      e.attendus = joueurs.filter((id) => id !== e.avocat);
      p.message = pseudoDe(salon, e.avocat) + ' défend : « ' + e.these + ' »';
      break;
    case 'grand-prix-inertie': {
      e.circuit = CIRCUITS[(m - 1) % CIRCUITS.length];
      const departs = [];
      e.circuit.forEach((ligne, y) => [...ligne].forEach((c, x) => {
        if (c === 'S') departs.push([x, y]);
      }));
      e.voitures = {};
      joueurs.forEach((id, i) => {
        const d = departs[i % departs.length];
        e.voitures[id] = { x: d[0], y: d[1], vx: 0, vy: 0, fini: 0 };
      });
      e.mouvements = {}; e.attendus = [...joueurs]; e.tours = 0;
      e.sousPhase = 'conduite';
      p.message = 'Choisis ton changement de vitesse (−1, 0 ou +1).';
      break;
    }
    case 'bascule':
      e.somme = 0; e.poses = {}; // position -> {joueur, poids}
      e.poids = {}; joueurs.forEach((id) => { e.poids[id] = [1, 2, 3, 4]; });
      e.sousPhase = 'pose';
      p.message = 'Pose un poids. La somme doit rester entre −10 et +10.';
      break;
    case 'court-circuit': {
      e.camps = {}; joueurs.forEach((id, i) =>
        { e.camps[id] = (i + m) % 2 === 0 ? 'electricien' : 'saboteur'; });
      e.fils = []; e.barres = []; e.sousPhase = 'trace';
      p.tour = joueurs.findIndex((id) => e.camps[id] === 'electricien');
      p.message = 'Électriciens : reliez la pile à la lampe.';
      break;
    }
    case 'laser-miroirs': {
      e.grille = Array(36).fill(null);
      const libres = melanger([...Array(36).keys()]
        .filter((i) => i % 6 !== 0), rng);
      e.etoiles = libres.slice(0, 3); e.touchees = [];
      e.passes = 0; e.sousPhase = 'miroir';
      p.message = 'Pose un miroir / ou \\ pour toucher les étoiles.';
      break;
    }
    case 'flotte-ou-coule':
      e.vies = {}; joueurs.forEach((id) => { e.vies[id] = 3; });
      nouvelleCharge(salon, rng);
      p.message = 'Ajoute une caisse, ou crie « Coule ! ».';
      break;
    case 'piege-couleur': {
      // Passage du joueur de la manche : 3 passages chacun, à tour de rôle.
      e.passageDe = joueurs[(m - 1) % n];
      e.cartes = Array.from({ length: 10 }, () => {
        const mot = Math.floor(rng() * 6);
        let carre = Math.floor(rng() * 6);
        if (carre === mot) carre = (carre + 1) % 6;
        return { mot, carre };
      });
      e.index = 0; e.erreurs = 0; e.debut = null; e.sousPhase = 'pret';
      p.tour = joueurs.indexOf(e.passageDe);
      p.message = pseudoDe(salon, e.passageDe) + ' : prêt ? 10 cartes chrono.';
      break;
    }
    case 'valise-fantome':
      e.sequence = []; e.sousPhase = 'ajout';
      p.message = 'Répète la valise, puis ajoute un objet.';
      break;
    case 'ton-cache':
      e.acteur = joueurs[(m - 1) % n];
      e.secret = { emotion: EMOTIONS[de(rng) - 1] };
      e.prive[e.acteur] = { emotion: e.secret.emotion };
      e.votes = {}; e.sousPhase = 'jeu';
      p.tour = joueurs.indexOf(e.acteur);
      p.message = pseudoDe(salon, e.acteur) +
        ' dit « Le bus arrive à midi » avec son ton secret.';
      break;
    case 'ancre': {
      e.presentateur = joueurs[(m - 1) % n];
      const nombre = 20 + Math.floor(rng() * 61);
      e.secret = { nombre };
      e.prive[e.presentateur] = { nombre };
      e.points = Array.from({ length: nombre }, () =>
        [Math.round(rng() * 1000) / 10, Math.round(rng() * 1000) / 10]);
      e.ancre = null; e.estimations = {}; e.sousPhase = 'ancre';
      p.tour = joueurs.indexOf(e.presentateur);
      p.message = pseudoDe(salon, e.presentateur) +
        ' montre les points 3 secondes, puis annonce un nombre.';
      break;
    }
    case 'dans-ta-tete':
      e.cible = joueurs[(m - 1) % n];
      e.propositionsOptions = []; e.options = null; e.indice = '';
      e.secret = { choix: null }; e.paris = {};
      e.attendus = joueurs.filter((id) => id !== e.cible);
      e.sousPhase = 'options';
      p.message = 'Proposez des options pour ' + pseudoDe(salon, e.cible) + '.';
      break;
    default:
      e.sousPhase = 'jeu';
  }
}
function nouvelleCharge(salon, rng) {
  const p = salon.jeu, e = p.etat;
  e.secret = { des: {} };
  for (const j of salon.joueurs) {
    if (e.vies[j.id] > 0) {
      const d = de(rng);
      e.secret.des[j.id] = d;
      e.prive[j.id] = { de: d };
    }
  }
  e.charge = 0; e.dernierChargeur = null; e.sousPhase = 'charge';
  // Tour au premier joueur en vie à partir du tour courant.
  const joueurs = ids(salon);
  for (let k = 0; k < joueurs.length; k++) {
    const i = (p.tour + k) % joueurs.length;
    if (e.vies[joueurs[i]] > 0) { p.tour = i; break; }
  }
}

/* ---------- Actions ---------- */
const tourId = (salon) => ids(salon)[salon.jeu.tour];
function avancerTour(salon) {
  const p = salon.jeu, joueurs = ids(salon);
  for (let k = 1; k <= joueurs.length; k++) {
    const i = (p.tour + k) % joueurs.length;
    if (p.jeu === 'flotte-ou-coule' && p.etat.vies[joueurs[i]] <= 0) continue;
    p.tour = i; return;
  }
}
function finManche(salon, resume) {
  const p = salon.jeu;
  p.phase = 'revelation';
  p.etat.resume = resume;
  p.message = resume;
  return { ok: true };
}
const estTour = (salon, uid) => tourId(salon) === uid;

const RECETTES = [
  [{ H: 2 }, 'H₂', 2], [{ O: 2 }, 'O₂', 2], [{ N: 2 }, 'N₂', 2],
  [{ H: 1, Cl: 1 }, 'HCl', 2], [{ H: 2, O: 1 }, 'H₂O', 3],
  [{ C: 1, O: 2 }, 'CO₂', 4], [{ N: 1, H: 3 }, 'NH₃', 5],
  [{ C: 1, H: 4 }, 'CH₄', 6],
];
function meilleuresMolecules(main) {
  const compte = {};
  main.forEach((a) => { compte[a] = (compte[a] || 0) + 1; });
  let meilleur = { points: 0, formules: [] };
  const chercher = (reste, points, formules) => {
    if (points > meilleur.points) meilleur = { points, formules: [...formules] };
    for (const [besoin, nom, pts] of RECETTES) {
      if (Object.entries(besoin).every(([a, q]) => (reste[a] || 0) >= q)) {
        const suite = { ...reste };
        Object.entries(besoin).forEach(([a, q]) => { suite[a] -= q; });
        chercher(suite, points + pts, [...formules, nom]);
      }
    }
  };
  chercher(compte, 0, []);
  return meilleur;
}
const IONS = [
  { nom: 'Na⁺', charge: 1 }, { nom: 'Ca²⁺', charge: 2 },
  { nom: 'Al³⁺', charge: 3 }, { nom: 'Cl⁻', charge: -1 },
  { nom: 'O²⁻', charge: -2 }, { nom: 'N³⁻', charge: -3 },
];

function actionChimieMaths(salon, uid, a, rng, maintenant) {
  const p = salon.jeu, e = p.etat, joueurs = ids(salon);
  switch (p.jeu) {
    case 'molecule-express': {
      if (e.sousPhase === 'draft') {
        if (!estTour(salon, uid)) return { erreur: 'pas_ton_tour' };
        const i = e.pool.indexOf(a.atome);
        if (i < 0) return { erreur: 'atome_absent' };
        e.pool.splice(i, 1); e.mains[uid].push(a.atome);
        if (!e.pool.length) {
          e.sousPhase = 'formation'; e.attendus = [...joueurs]; e.fait = {};
          p.message = 'Forme tes molécules !';
        } else avancerTour(salon);
        return { ok: true };
      }
      if (e.sousPhase === 'formation') {
        if (e.fait[uid]) return { erreur: 'deja_fait' };
        const r = meilleuresMolecules(e.mains[uid]);
        e.fait[uid] = r; p.scores[uid] += r.points;
        if (tousFaits(salon)) {
          const resume = joueurs.map((id) => pseudoDe(salon, id) + ' : ' +
            (e.fait[id].formules.join(' + ') || 'rien') +
            ' (+' + e.fait[id].points + ')').join(' · ');
          return finManche(salon, resume);
        }
        return { ok: true };
      }
      return { erreur: 'phase_incorrecte' };
    }
    case 'charge-zero': {
      if (!estTour(salon, uid)) return { erreur: 'pas_ton_tour' };
      if (a.kind === 'lancer') {
        if (e.ions.length >= 6) return { erreur: 'max_lancers' };
        const ion = IONS[de(rng) - 1];
        e.ions.push(ion.nom); e.charge += ion.charge;
        if (Math.abs(e.charge) > 4)
          return finTourCharge(salon, rng, maintenant,
            pseudoDe(salon, uid) + ' dépasse : tour perdu (0).');
        if (e.ions.length >= 6 && e.charge !== 0)
          return finTourCharge(salon, rng, maintenant,
            pseudoDe(salon, uid) + ' : 6 lancers sans zéro (0).');
        p.message = 'Charge : ' + (e.charge > 0 ? '+' : '') + e.charge;
        return { ok: true };
      }
      if (a.kind === 'stop') {
        if (e.charge !== 0 || e.ions.length < 2)
          return { erreur: 'pas_zero' };
        const pts = e.ions.length;
        p.scores[uid] += pts;
        return finTourCharge(salon, rng, maintenant,
          pseudoDe(salon, uid) + ' neutre : +' + pts + ' (' +
          e.ions.join(' ') + ').');
      }
      return { erreur: 'action_inconnue' };
    }
    case 'bras-de-fer-ph': {
      if (e.sousPhase !== 'mise') return { erreur: 'phase_incorrecte' };
      if (e.fait[uid]) return { erreur: 'deja_fait' };
      const mise = Math.max(0, Math.min(3, Math.round(Number(a.mise) || 0),
        e.gouttes[uid]));
      e.mises[uid] = mise; e.gouttes[uid] -= mise; e.fait[uid] = true;
      if (!tousFaits(salon)) return { ok: true };
      let acide = 0, base = 0;
      joueurs.forEach((id) => {
        if (e.camps[id] === 'acide') acide += e.mises[id] || 0;
        else base += e.mises[id] || 0;
      });
      e.curseur = Math.max(0, Math.min(14, e.curseur + (base - acide)));
      const resumeMise = 'Acide ' + acide + ' · Base ' + base +
        ' → pH ' + e.curseur + '.';
      e.mises = {}; e.fait = {};
      if (e.curseur <= 3 || e.curseur >= 11 || e.tourManche >= 5) {
        const gagnant = e.curseur < 7 ? 'acide' : e.curseur > 7 ? 'base' : null;
        if (gagnant) joueurs.forEach((id) => {
          if (e.camps[id] === gagnant) p.scores[id] += 1;
        });
        return finManche(salon, resumeMise + (gagnant
          ? ' Camp ' + gagnant + ' gagne la manche (+1).'
          : ' Égalité à pH 7, personne ne marque.'));
      }
      e.tourManche++;
      p.message = resumeMise + ' Tour ' + e.tourManche + '/5, pH ' + e.curseur + '.';
      return { ok: true };
    }
    case 'valence': {
      if (!estTour(salon, uid)) return { erreur: 'pas_ton_tour' };
      if (a.kind === 'passer') {
        e.passes++;
        if (e.passes >= joueurs.length)
          return finManche(salon, 'Plus personne ne pose : grille terminée.');
        avancerTour(salon); return { ok: true };
      }
      const VAL = { H: 1, O: 2, N: 3, C: 4 };
      const cell = Math.round(Number(a.cell));
      if (!VAL[a.atome] || !(cell >= 0 && cell < 25) || e.grille[cell])
        return { erreur: 'pose_invalide' };
      const voisins = voisinsGrille(cell, 5);
      const liens = [...new Set((a.liens || []).map(Number))];
      if (liens.length > VAL[a.atome] ||
          liens.some((v) => !voisins.includes(v) || !e.grille[v] ||
            valenceLibre(e, v) <= 0))
        return { erreur: 'liaison_invalide' };
      e.grille[cell] = { atome: a.atome, par: uid, scoree: false };
      liens.forEach((v) => e.liaisons.push([cell, v]));
      e.passes = 0;
      // Molécule complète : composante connexe entièrement saturée.
      const comp = composante(e, cell);
      let gain = 0;
      if (comp.length >= 2 && comp.every((c) => valenceLibre(e, c) === 0) &&
          comp.some((c) => !e.grille[c].scoree)) {
        gain = comp.length;
        comp.forEach((c) => { e.grille[c].scoree = true; });
        p.scores[uid] += gain;
      }
      p.message = gain ? 'Molécule complète : +' + gain + ' !'
        : pseudoDe(salon, uid) + ' pose ' + a.atome + '.';
      if (e.grille.every(Boolean))
        return finManche(salon, 'Grille pleine. ' + p.message);
      avancerTour(salon);
      return { ok: true };
    }
    case 'formule-secrete': {
      const SYMBOLES = ['H', 'C', 'N', 'O', 'S', 'P'];
      if (e.sousPhase === 'code') {
        if (uid !== e.codeur) return { erreur: 'pas_ton_tour' };
        const code = (a.code || []).map((s) => propre(s, 2));
        if (code.length !== 4 || code.some((s) => !SYMBOLES.includes(s)))
          return { erreur: 'code_invalide' };
        e.secret = { code }; e.sousPhase = 'devine';
        p.tour = joueurs.indexOf(e.decodeur);
        p.message = pseudoDe(salon, e.decodeur) + ' : 8 essais pour casser le code.';
        return { ok: true };
      }
      if (e.sousPhase === 'devine') {
        if (uid !== e.decodeur) return { erreur: 'pas_ton_tour' };
        const prop = (a.code || []).map((s) => propre(s, 2));
        if (prop.length !== 4 || prop.some((s) => !SYMBOLES.includes(s)))
          return { erreur: 'code_invalide' };
        const code = e.secret.code;
        let noirs = 0; const resteCode = [], resteProp = [];
        prop.forEach((s, i) => {
          if (s === code[i]) noirs++;
          else { resteCode.push(code[i]); resteProp.push(s); }
        });
        let blancs = 0;
        resteProp.forEach((s) => {
          const i = resteCode.indexOf(s);
          if (i >= 0) { blancs++; resteCode.splice(i, 1); }
        });
        e.essais.push({ prop, noirs, blancs });
        if (noirs === 4) {
          p.scores[e.codeur] += e.essais.length - 1;
          return finManche(salon, 'Code cassé en ' + e.essais.length +
            ' essais : ' + code.join('-') + '. Codeur +' +
            (e.essais.length - 1) + '.');
        }
        if (e.essais.length >= 8) {
          p.scores[e.codeur] += 8 + 2;
          return finManche(salon, 'Code intact : ' + code.join('-') +
            '. Codeur +10.');
        }
        p.message = '●'.repeat(noirs) + '○'.repeat(blancs) +
          ' — essai ' + e.essais.length + '/8.';
        return { ok: true };
      }
      return { erreur: 'phase_incorrecte' };
    }
    case 'cible-folle': {
      if (e.sousPhase !== 'calcul') return { erreur: 'phase_incorrecte' };
      if (e.fait[uid]) return { erreur: 'deja_fait' };
      const valeur = evaluerExpression(a.expression, e.des);
      if (valeur === null) return { erreur: 'expression_invalide' };
      e.reponses[uid] = { expression: propre(a.expression, 60), valeur };
      e.fait[uid] = true;
      if (tousFaits(salon)) return resoudreCible(salon);
      return { ok: true };
    }
    case 'empire-rectangles': {
      if (!estTour(salon, uid)) return { erreur: 'pas_ton_tour' };
      const moi = joueurs.indexOf(uid);
      if (a.kind === 'passer') {
        e.passesConsecutives++;
        if (e.passesConsecutives >= joueurs.length * 2) {
          joueurs.forEach((id, i) => {
            p.scores[id] = e.grille.filter((c) => c === i).length;
          });
          return terminer(salon, 'Empires figés : ' + joueurs.map((id) =>
            pseudoDe(salon, id) + ' ' + p.scores[id] + ' cases').join(' · '));
        }
        e.des = [de(rng), de(rng)]; avancerTour(salon);
        return { ok: true };
      }
      const w = a.inverse ? e.des[1] : e.des[0];
      const h = a.inverse ? e.des[0] : e.des[1];
      const x = Math.round(Number(a.x)), y = Math.round(Number(a.y));
      if (!(x >= 0 && y >= 0 && x + w <= 10 && y + h <= 10))
        return { erreur: 'hors_grille' };
      let libre = true, touche = false;
      for (let dy = 0; dy < h; dy++) for (let dx = 0; dx < w; dx++) {
        if (e.grille[(y + dy) * 10 + x + dx] !== -1) libre = false;
      }
      for (let dy = -1; dy <= h; dy++) for (let dx = -1; dx <= w; dx++) {
        const cx = x + dx, cy = y + dy;
        if (cx >= 0 && cx < 10 && cy >= 0 && cy < 10 &&
            e.grille[cy * 10 + cx] === moi &&
            (dx === -1 || dx === w || dy === -1 || dy === h) &&
            !(Math.abs(dx === -1 || dx === w ? 1 : 0) &&
              Math.abs(dy === -1 || dy === h ? 1 : 0) &&
              (dx === -1 || dx === w) && (dy === -1 || dy === h)))
          touche = true;
      }
      if (!libre || !touche) return { erreur: 'pose_invalide' };
      for (let dy = 0; dy < h; dy++) for (let dx = 0; dx < w; dx++)
        e.grille[(y + dy) * 10 + x + dx] = moi;
      e.passesConsecutives = 0;
      e.des = [de(rng), de(rng)]; avancerTour(salon);
      p.message = pseudoDe(salon, uid) + ' prend ' + (w * h) + ' cases.';
      return { ok: true };
    }
    case 'dernier-jeton': {
      if (!estTour(salon, uid)) return { erreur: 'pas_ton_tour' };
      const k = Math.round(Number(a.nombre));
      if (!(k >= 1 && k <= 3) || k > e.jetons) return { erreur: 'retrait_invalide' };
      e.jetons -= k;
      if (e.jetons === 0) {
        joueurs.forEach((id) => { if (id !== uid) p.scores[id] += 1; });
        return finManche(salon, pseudoDe(salon, uid) +
          ' prend le dernier jeton : les autres +1.');
      }
      p.message = 'Il reste ' + e.jetons + ' jetons.';
      avancerTour(salon);
      return { ok: true };
    }
    case 'bataille-zones': {
      if (e.fait[uid]) return { erreur: 'deja_fait' };
      const alloc = (a.zones || []).map((v) =>
        Math.max(0, Math.round(Number(v) || 0)));
      if (alloc.length !== 5 || alloc.reduce((s, v) => s + v, 0) !== 20)
        return { erreur: 'repartition_invalide' };
      e.allocations[uid] = alloc; e.fait[uid] = true;
      if (!tousFaits(salon)) return { ok: true };
      const resume = [];
      for (let z = 0; z < 5; z++) {
        const max = Math.max(...joueurs.map((id) => e.allocations[id][z]));
        const vainqueurs = joueurs.filter((id) => e.allocations[id][z] === max);
        if (vainqueurs.length === 1 && max > 0) {
          p.scores[vainqueurs[0]] += z + 1;
          resume.push('Zone ' + (z + 1) + ' : ' +
            pseudoDe(salon, vainqueurs[0]) + ' +' + (z + 1));
        } else resume.push('Zone ' + (z + 1) + ' : égalité');
      }
      return finManche(salon, resume.join(' · '));
    }
    case 'tresor-distance': {
      if (e.sousPhase === 'cache') {
        if (e.fait[uid]) return { erreur: 'deja_fait' };
        const cell = Math.round(Number(a.cell));
        if (!(cell >= 0 && cell < 49)) return { erreur: 'case_invalide' };
        e.secret.tresors[uid] = cell; e.fait[uid] = true;
        if (tousFaits(salon)) {
          e.sousPhase = 'cherche'; e.fait = {}; e.attendus = []; e.essais = [];
          p.tour = (p.manche - 1) % joueurs.length;
          p.message = 'Cherche le trésor du voisin de gauche.';
        }
        return { ok: true };
      }
      if (e.sousPhase === 'cherche') {
        if (!estTour(salon, uid)) return { erreur: 'pas_ton_tour' };
        const cell = Math.round(Number(a.cell));
        if (!(cell >= 0 && cell < 49)) return { erreur: 'case_invalide' };
        const cible = joueurs[(joueurs.indexOf(uid) + 1) % joueurs.length];
        const t = e.secret.tresors[cible];
        const dist = Math.abs((cell % 7) - (t % 7)) +
          Math.abs(Math.floor(cell / 7) - Math.floor(t / 7));
        e.essais.push({ par: uid, cible, cell, dist });
        if (dist === 0) {
          p.scores[uid] += 3;
          return finManche(salon, pseudoDe(salon, uid) +
            ' trouve le trésor de ' + pseudoDe(salon, cible) + ' : +3 !');
        }
        p.message = 'Distance : ' + dist + ' cases.';
        avancerTour(salon);
        return { ok: true };
      }
      return { erreur: 'phase_incorrecte' };
    }
    default: return null;
  }
}
function finTourCharge(salon, rng, maintenant, resume) {
  const p = salon.jeu;
  if (Math.max(...Object.values(p.scores)) >= 15)
    return terminer(salon, resume + ' 15 points atteints !');
  // Un « tour » de manche = chaque joueur joue une fois.
  if (p.tour >= ids(salon).length - 1) return finManche(salon, resume);
  p.tour++;
  p.etat.ions = []; p.etat.charge = 0;
  p.message = resume + ' Au tour de ' + pseudoDe(salon, tourId(salon)) + '.';
  return { ok: true };
}
function voisinsGrille(cell, taille) {
  const x = cell % taille, y = Math.floor(cell / taille), r = [];
  if (x > 0) r.push(cell - 1);
  if (x < taille - 1) r.push(cell + 1);
  if (y > 0) r.push(cell - taille);
  if (y < taille - 1) r.push(cell + taille);
  return r;
}
function valenceLibre(e, cell) {
  const VAL = { H: 1, O: 2, N: 3, C: 4 };
  const degre = e.liaisons.filter(([u, v]) => u === cell || v === cell).length;
  return VAL[e.grille[cell].atome] - degre;
}
function composante(e, depart) {
  const vus = new Set([depart]), file = [depart];
  while (file.length) {
    const c = file.pop();
    e.liaisons.forEach(([u, v]) => {
      const autre = u === c ? v : v === c ? u : null;
      if (autre !== null && !vus.has(autre)) { vus.add(autre); file.push(autre); }
    });
  }
  return [...vus];
}
// Évalue une expression + − × ÷ ( ) avec les dés, chacun au plus une fois.
export function evaluerExpression(expr, des) {
  const s = String(expr || '').replace(/,/g, '.').replace(/[xX*]/g, '×')
    .replace(/\//g, '÷').replace(/-/g, '−');
  if (!/^[\d\s+−×÷().]+$/.test(s) || s.length > 60) return null;
  const jetons = s.match(/\d+(?:\.\d+)?|[+−×÷()]/g) || [];
  const nombres = jetons.filter((t) => /^\d/.test(t)).map(Number);
  const reste = [...des];
  for (const nb of nombres) {
    const i = reste.indexOf(nb);
    if (i < 0) return null;
    reste.splice(i, 1);
  }
  let pos = 0;
  const primaire = () => {
    const t = jetons[pos++];
    if (t === '(') { const v = expression(); if (jetons[pos++] !== ')') throw 0; return v; }
    if (t === '−') return -primaire();
    const v = Number(t);
    if (!Number.isFinite(v)) throw 0;
    return v;
  };
  const terme = () => {
    let v = primaire();
    while (jetons[pos] === '×' || jetons[pos] === '÷') {
      const op = jetons[pos++], d = primaire();
      if (op === '÷' && d === 0) throw 0;
      v = op === '×' ? v * d : v / d;
    }
    return v;
  };
  const expression = () => {
    let v = terme();
    while (jetons[pos] === '+' || jetons[pos] === '−') {
      const op = jetons[pos++], d = terme();
      v = op === '+' ? v + d : v - d;
    }
    return v;
  };
  try {
    const v = expression();
    if (pos !== jetons.length || !Number.isFinite(v)) return null;
    return Math.round(v * 1000) / 1000;
  } catch { return null; }
}
function resoudreCible(salon) {
  const p = salon.jeu, e = p.etat, joueurs = ids(salon);
  const ecarts = joueurs.map((id) => e.reponses[id]
    ? Math.abs(e.reponses[id].valeur - e.cible) : Infinity);
  const min = Math.min(...ecarts);
  const resume = joueurs.map((id, i) => {
    if (!e.reponses[id]) return pseudoDe(salon, id) + ' : rien';
    const pts = ecarts[i] === 0 ? 3 : ecarts[i] === min ? 1 : 0;
    p.scores[id] += pts;
    return pseudoDe(salon, id) + ' ' + e.reponses[id].expression + ' = ' +
      e.reponses[id].valeur + ' (+' + pts + ')';
  }).join(' · ');
  return finManche(salon, 'Cible ' + e.cible + ' — ' + resume);
}

function actionPhiloPhysiquePsycho(salon, uid, a, rng, maintenant) {
  const p = salon.jeu, e = p.etat, joueurs = ids(salon);
  switch (p.jeu) {
    case 'contre-exemple': {
      if (e.sousPhase === 'definition') {
        if (uid !== e.defenseur) return { erreur: 'pas_ton_tour' };
        const d = propre(a.texte, 200);
        if (d.length < 3) return { erreur: 'texte_vide' };
        e.definition = d; e.propositions = []; e.fait = {};
        e.attendus = joueurs.filter((id) => id !== e.defenseur);
        e.sousPhase = 'propositions';
        p.message = '« ' + e.mot + ' : ' + d + ' » — à vous les contre-exemples !';
        return { ok: true };
      }
      if (e.sousPhase === 'propositions') {
        if (uid === e.defenseur || e.fait[uid]) return { erreur: 'deja_fait' };
        const t = propre(a.texte, 200);
        if (t) e.propositions.push({ par: uid, texte: t, votes: {} });
        e.fait[uid] = true;
        if (tousFaits(salon)) {
          e.sousPhase = 'defense'; e.attendus = [];
          p.message = e.propositions.length
            ? pseudoDe(salon, e.defenseur) + ' peut corriger (encore ' +
              (2 - e.corrections) + ') ou défendre.'
            : 'Aucun contre-exemple !';
          if (!e.propositions.length) {
            p.scores[e.defenseur] += 3;
            return finManche(salon, 'Définition intacte : défenseur +3.');
          }
        }
        return { ok: true };
      }
      if (e.sousPhase === 'defense') {
        if (uid !== e.defenseur) return { erreur: 'pas_ton_tour' };
        if (a.kind === 'corriger') {
          if (e.corrections >= 2) return { erreur: 'plus_de_correction' };
          const d = propre(a.texte, 200);
          if (d.length < 3) return { erreur: 'texte_vide' };
          e.corrections++; e.definition = d; e.propositions = [];
          e.fait = {}; e.sousPhase = 'propositions';
          p.message = 'Nouvelle définition : « ' + d + ' »';
          return { ok: true };
        }
        if (a.kind === 'defendre') {
          e.sousPhase = 'votes'; e.fait = {};
          e.attendus = [...joueurs];
          p.message = 'Votez : chaque contre-exemple casse-t-il la définition ?';
          return { ok: true };
        }
        return { erreur: 'action_inconnue' };
      }
      if (e.sousPhase === 'votes') {
        if (e.fait[uid]) return { erreur: 'deja_fait' };
        const votes = Array.isArray(a.votes) ? a.votes : [];
        e.propositions.forEach((prop, i) => {
          if (prop.par !== uid) prop.votes[uid] = !!votes[i];
        });
        e.fait[uid] = true;
        if (!tousFaits(salon)) return { ok: true };
        let valides = 0;
        const resume = e.propositions.map((prop) => {
          const vs = Object.values(prop.votes);
          const oui = vs.filter(Boolean).length;
          const admis = prop.votes[e.defenseur] === true;
          const valide = admis || oui * 2 > vs.length;
          if (valide) { valides++; p.scores[prop.par] += 1; }
          return '« ' + prop.texte + ' » ' + (valide ? '✓ +1' : '✕');
        }).join(' · ');
        if (!valides) p.scores[e.defenseur] += 3;
        return finManche(salon, resume + (valides
          ? '' : ' — définition sauvée, défenseur +3.'));
      }
      return { erreur: 'phase_incorrecte' };
    }
    case 'bateau-thesee': {
      if (uid !== e.transformateur) return { erreur: 'pas_ton_tour' };
      if (a.kind === 'stop') {
        p.scores[uid] += e.gainManche;
        return finManche(salon, pseudoDe(salon, uid) + ' s’arrête : +' +
          e.gainManche + '. L’essentiel était « ' +
          e.traits[e.secret.essentiel].nom + ' ».');
      }
      const i = Math.round(Number(a.trait));
      if (!(i >= 0 && i < 5) || e.traits[i].change)
        return { erreur: 'trait_invalide' };
      if (i === e.secret.essentiel) {
        return finManche(salon, '💥 Trait essentiel touché (« ' +
          e.traits[i].nom + ' ») : tout est perdu pour ' +
          pseudoDe(salon, uid) + '.');
      }
      e.traits[i].change = true;
      e.traits[i].valeur = e.traits[i].alternative;
      e.gainManche++;
      if (e.gainManche >= 4) {
        p.scores[uid] += e.gainManche;
        return finManche(salon, 'Quatre traits changés sans toucher à ' +
          'l’essentiel : +' + e.gainManche + ' !');
      }
      p.message = '+' + e.gainManche + ' en jeu. Continuer ou s’arrêter ?';
      return { ok: true };
    }
    case 'voile-ignorance': {
      if (e.sousPhase === 'valeurs') {
        if (e.fait[uid]) return { erreur: 'deja_fait' };
        const v = (a.valeurs || []).map((x) =>
          Math.max(0, Math.round(Number(x) || 0)));
        if (v.length !== 6 || v.reduce((s, x) => s + x, 0) !== 10)
          return { erreur: 'valeurs_invalides' };
        e.valeurs[uid] = v; e.fait[uid] = true;
        if (tousFaits(salon)) {
          e.sousPhase = 'lots'; e.fait = {}; e.attendus = [];
          p.tour = joueurs.indexOf(e.partageur);
          p.message = pseudoDe(salon, e.partageur) +
            ' compose ' + joueurs.length + ' lots avec les 6 biens.';
        }
        return { ok: true };
      }
      if (e.sousPhase === 'lots') {
        if (uid !== e.partageur) return { erreur: 'pas_ton_tour' };
        const lots = a.lots;
        if (!Array.isArray(lots) || lots.length !== joueurs.length)
          return { erreur: 'lots_invalides' };
        const biens = lots.flat().map(Number).sort((x, y) => x - y);
        if (biens.join() !== '0,1,2,3,4,5' ||
            lots.some((l) => !Array.isArray(l) || !l.length))
          return { erreur: 'lots_invalides' };
        e.lots = lots.map((l) => l.map(Number));
        e.pris = {}; e.sousPhase = 'choix';
        e.ordreChoix = joueurs.filter((id) => id !== e.partageur);
        p.message = 'Choisissez un lot, le partageur prendra le dernier.';
        return { ok: true };
      }
      if (e.sousPhase === 'choix') {
        const attendu = e.ordreChoix.find((id) => e.pris[id] === undefined);
        if (uid !== attendu) return { erreur: 'pas_ton_tour' };
        const lot = Math.round(Number(a.lot));
        if (!(lot >= 0 && lot < e.lots.length) ||
            Object.values(e.pris).includes(lot))
          return { erreur: 'lot_invalide' };
        e.pris[uid] = lot;
        if (Object.keys(e.pris).length < joueurs.length - 1) return { ok: true };
        const dernier = e.lots.findIndex((_, i) =>
          !Object.values(e.pris).includes(i));
        e.pris[e.partageur] = dernier;
        const resume = joueurs.map((id) => {
          const gain = e.lots[e.pris[id]]
            .reduce((s, b) => s + e.valeurs[id][b], 0);
          p.scores[id] += gain;
          return pseudoDe(salon, id) + ' +' + gain;
        }).join(' · ');
        return finManche(salon, 'Lots révélés — ' + resume);
      }
      return { erreur: 'phase_incorrecte' };
    }
    case 'pacte-poignard': {
      if (e.fait[uid] || !e.attendus.includes(uid))
        return { erreur: 'deja_fait' };
      if (!['pacte', 'poignard'].includes(a.choix))
        return { erreur: 'choix_invalide' };
      e.choix[uid] = a.choix; e.fait[uid] = true;
      if (!tousFaits(salon)) return { ok: true };
      const resume = e.paires.map(([x, y]) => {
        const cx = e.choix[x], cy = e.choix[y];
        let px = 0, py = 0;
        if (cx === 'pacte' && cy === 'pacte') { px = 3; py = 3; }
        else if (cx === 'poignard' && cy === 'poignard') { px = 1; py = 1; }
        else if (cx === 'poignard') px = 5; else py = 5;
        p.scores[x] += px; p.scores[y] += py;
        return pseudoDe(salon, x) + ' ' + (cx === 'pacte' ? '🤝' : '🗡️') +
          ' +' + px + ' · ' + pseudoDe(salon, y) + ' ' +
          (cy === 'pacte' ? '🤝' : '🗡️') + ' +' + py;
      }).join(' — ');
      if (p.manche >= 5 && (de(rng) === 1 || p.manche >= 10)) {
        return terminer(salon, resume + ' — le dé a parlé, partie terminée !');
      }
      return finManche(salon, resume);
    }
    case 'avocat-absurde': {
      if (e.sousPhase === 'objections') {
        if (uid === e.avocat || e.fait[uid]) return { erreur: 'deja_fait' };
        const t = propre(a.texte, 200);
        if (t) e.objections.push({ par: uid, texte: t, reponse: '', votes: {} });
        e.fait[uid] = true;
        if (tousFaits(salon)) {
          if (!e.objections.length) {
            p.scores[e.avocat] += 5;
            return finManche(salon, 'Aucune objection : avocat +5.');
          }
          e.sousPhase = 'reponses'; e.attendus = [];
          p.message = pseudoDe(salon, e.avocat) + ' répond à chaque objection.';
        }
        return { ok: true };
      }
      if (e.sousPhase === 'reponses') {
        if (uid !== e.avocat) return { erreur: 'pas_ton_tour' };
        const reps = Array.isArray(a.reponses) ? a.reponses : [];
        e.objections.forEach((o, i) => { o.reponse = propre(reps[i], 200); });
        e.sousPhase = 'votes'; e.fait = {}; e.attendus = [...joueurs];
        p.message = 'Votez : les réponses tiennent-elles ?';
        return { ok: true };
      }
      if (e.sousPhase === 'votes') {
        if (e.fait[uid]) return { erreur: 'deja_fait' };
        const votes = Array.isArray(a.votes) ? a.votes : [];
        e.objections.forEach((o, i) => {
          if (uid !== e.avocat && o.par !== uid) o.votes[uid] = !!votes[i];
        });
        e.fait[uid] = true;
        if (!tousFaits(salon)) return { ok: true };
        let gain = 0;
        e.objections.forEach((o) => {
          const vs = Object.values(o.votes);
          if (o.reponse && vs.filter(Boolean).length * 2 > vs.length) gain++;
        });
        gain = Math.min(5, gain);
        p.scores[e.avocat] += gain;
        return finManche(salon, 'Plaidoirie : ' + gain + '/' +
          e.objections.length + ' réponses convaincantes, avocat +' + gain + '.');
      }
      return { erreur: 'phase_incorrecte' };
    }
    case 'grand-prix-inertie': {
      if (e.fait[uid]) return { erreur: 'deja_fait' };
      const dvx = Math.max(-1, Math.min(1, Math.round(Number(a.dvx) || 0)));
      const dvy = Math.max(-1, Math.min(1, Math.round(Number(a.dvy) || 0)));
      e.mouvements[uid] = [dvx, dvy]; e.fait[uid] = true;
      if (!tousFaits(salon)) return { ok: true };
      e.tours++;
      const resume = [];
      for (const id of joueurs) {
        const v = e.voitures[id];
        if (v.fini) continue;
        v.vx += e.mouvements[id][0]; v.vy += e.mouvements[id][1];
        const pas = Math.max(Math.abs(v.vx), Math.abs(v.vy));
        let crash = false;
        for (let s = 1; s <= pas; s++) {
          const x = v.x + Math.round(v.vx * s / pas);
          const y = v.y + Math.round(v.vy * s / pas);
          const c = (e.circuit[y] || '')[x];
          if (!c || c === '#') { crash = true; break; }
          v.x = x; v.y = y;
          if (c === 'F') {
            const deja = joueurs.filter((j) => e.voitures[j].fini).length;
            v.fini = deja + 1;
            p.scores[id] += v.fini === 1 ? 3 : v.fini === 2 ? 1 : 0;
            resume.push('🏁 ' + pseudoDe(salon, id) + ' ' +
              (v.fini === 1 ? '1er +3' : v.fini === 2 ? '2e +1' : 'arrivé'));
            break;
          }
        }
        if (crash) { v.vx = 0; v.vy = 0; resume.push('💥 ' + pseudoDe(salon, id)); }
      }
      e.mouvements = {}; e.fait = {};
      const finis = joueurs.filter((id) => e.voitures[id].fini).length;
      if (finis >= Math.min(2, joueurs.length) || e.tours >= 30)
        return finManche(salon, (resume.join(' · ') || 'Course terminée.'));
      p.message = (resume.join(' · ') || 'Tour ' + e.tours) +
        ' — à vos vitesses !';
      return { ok: true };
    }
    case 'bascule': {
      if (!estTour(salon, uid)) return { erreur: 'pas_ton_tour' };
      const poids = Math.round(Number(a.poids));
      const pos = Math.round(Number(a.position));
      if (!e.poids[uid].includes(poids) || pos === 0 ||
          pos < -5 || pos > 5 || e.poses[pos])
        return { erreur: 'pose_invalide' };
      e.poids[uid] = e.poids[uid].filter((w) => w !== poids);
      e.poses[pos] = { par: uid, poids };
      e.somme += poids * pos;
      if (Math.abs(e.somme) > 10) {
        joueurs.forEach((id) => { if (id !== uid) p.scores[id] += 1; });
        return finManche(salon, '💥 Bascule à ' + e.somme + ' ! ' +
          pseudoDe(salon, uid) + ' fait tomber : les autres +1.');
      }
      /* 3+ joueurs : plus de poids que de positions. Si toutes
         les positions sont prises sans chute, la manche se termine
         (sinon blocage : aucun coup légal restant). */
      if (joueurs.every((id) => !e.poids[id].length) ||
          Object.keys(e.poses).length >= 10)
        return finManche(salon, 'Tous les poids posés, somme ' + e.somme +
          ' : manche nulle, bravo l’équilibre !');
      p.message = 'Somme : ' + e.somme + ' (entre −10 et +10).';
      avancerTour(salon);
      return { ok: true };
    }
    case 'court-circuit': {
      if (!estTour(salon, uid)) return { erreur: 'pas_ton_tour' };
      const u = Math.round(Number(a.de)), v = Math.round(Number(a.vers));
      if (!(u >= 0 && u < 25 && v >= 0 && v < 25) ||
          !voisinsGrille(u, 5).includes(v))
        return { erreur: 'liaison_invalide' };
      const cle = Math.min(u, v) + '-' + Math.max(u, v);
      if (e.fils.includes(cle) || e.barres.includes(cle))
        return { erreur: 'liaison_prise' };
      if (e.camps[uid] === 'electricien') e.fils.push(cle);
      else e.barres.push(cle);
      const relie = cheminExiste(e.fils, (c) => c % 5 === 0, (c) => c % 5 === 4);
      const possible = cheminExiste(
        toutesLiaisons().filter((l) => !e.barres.includes(l)),
        (c) => c % 5 === 0, (c) => c % 5 === 4);
      if (relie || !possible) {
        const camp = relie ? 'electricien' : 'saboteur';
        joueurs.forEach((id) => { if (e.camps[id] === camp) p.scores[id] += 1; });
        return finManche(salon, relie
          ? '💡 La lampe s’allume ! Électriciens +1.'
          : '✂️ Plus aucun chemin : saboteurs +1.');
      }
      // Tour au camp adverse (membre suivant de ce camp).
      const campSuivant = e.camps[uid] === 'electricien'
        ? 'saboteur' : 'electricien';
      for (let k = 1; k <= joueurs.length; k++) {
        const i = (p.tour + k) % joueurs.length;
        if (e.camps[joueurs[i]] === campSuivant) { p.tour = i; break; }
      }
      p.message = campSuivant === 'electricien'
        ? 'Aux électriciens de tracer.' : 'Aux saboteurs de barrer.';
      return { ok: true };
    }
    case 'laser-miroirs': {
      if (!estTour(salon, uid)) return { erreur: 'pas_ton_tour' };
      if (a.kind === 'passer') {
        e.passes++;
        if (e.passes >= joueurs.length)
          return finManche(salon, 'Personne ne pose plus de miroir.');
        avancerTour(salon); return { ok: true };
      }
      const cell = Math.round(Number(a.cell));
      if (!(cell >= 0 && cell < 36) || cell % 6 === 0 ||
          e.grille[cell] || e.etoiles.includes(cell) ||
          !['/', '\\'].includes(a.miroir))
        return { erreur: 'pose_invalide' };
      e.grille[cell] = a.miroir; e.passes = 0;
      const touchees = rayonLaser(e);
      const nouvelles = touchees.filter((s) => !e.touchees.includes(s));
      e.touchees.push(...nouvelles);
      if (nouvelles.length) p.scores[uid] += nouvelles.length;
      p.message = nouvelles.length
        ? '⭐ Étoile touchée : +' + nouvelles.length + ' !'
        : 'Le rayon passe…';
      if (e.touchees.length >= 3)
        return finManche(salon, 'Les 3 étoiles sont touchées ! ' + p.message);
      avancerTour(salon);
      return { ok: true };
    }
    case 'flotte-ou-coule': {
      if (!estTour(salon, uid) || e.vies[uid] <= 0)
        return { erreur: 'pas_ton_tour' };
      if (a.kind === 'caisse') {
        const k = Math.round(Number(a.poids));
        if (!(k >= 1 && k <= 4)) return { erreur: 'caisse_invalide' };
        e.charge += k; e.dernierChargeur = uid;
        p.message = 'Charge : ' + e.charge + '.';
        avancerTour(salon);
        return { ok: true };
      }
      if (a.kind === 'coule') {
        if (!e.charge || uid === e.dernierChargeur)
          return { erreur: 'accusation_invalide' };
        const capacite = Object.values(e.secret.des)
          .reduce((s, d) => s + d, 0) + 6;
        const perdant = e.charge > capacite ? e.dernierChargeur : uid;
        e.vies[perdant]--;
        const resume = 'Capacité ' + capacite + ', charge ' + e.charge +
          ' : ' + pseudoDe(salon, perdant) + ' perd une vie (' +
          e.vies[perdant] + ' restantes).';
        const vivants = joueurs.filter((id) => e.vies[id] > 0);
        if (vivants.length <= 1) {
          if (vivants[0]) p.scores[vivants[0]] += 3;
          joueurs.forEach((id) => { p.scores[id] += Math.max(0, e.vies[id]); });
          return terminer(salon, resume + ' 🏆 ' +
            (vivants[0] ? pseudoDe(salon, vivants[0]) : 'Personne') +
            ' reste à flot !');
        }
        p.tour = joueurs.indexOf(uid);
        nouvelleCharge(salon, rng);
        p.message = resume + ' Nouvelle charge, nouveaux dés secrets.';
        return { ok: true };
      }
      return { erreur: 'action_inconnue' };
    }
    case 'piege-couleur': {
      if (uid !== e.passageDe) return { erreur: 'pas_ton_tour' };
      if (e.sousPhase === 'pret' && a.kind === 'go') {
        e.sousPhase = 'cartes'; e.debut = maintenant;
        return { ok: true };
      }
      if (e.sousPhase === 'cartes' && a.kind === 'repondre') {
        const carte = e.cartes[e.index];
        if (a.couleur !== COULEURS[carte.carre].nom) e.erreurs++;
        e.index++;
        if (e.index >= 10) {
          const temps = (maintenant - e.debut) / 1000 + e.erreurs * 2;
          e.dernierTemps = Math.round(temps * 10) / 10;
          // Score = opposé du temps cumulé : le plus rapide gagne.
          p.scores[uid] = Math.round((p.scores[uid] - temps) * 10) / 10;
          return finManche(salon, pseudoDe(salon, uid) + ' : ' +
            e.dernierTemps + ' s (' + e.erreurs + ' erreurs).');
        }
        return { ok: true };
      }
      return { erreur: 'phase_incorrecte' };
    }
    case 'valise-fantome': {
      if (!estTour(salon, uid)) return { erreur: 'pas_ton_tour' };
      const recit = (a.sequence || []).map((s) => propre(s, 40)).filter(Boolean);
      const attendu = e.sequence;
      const juste = recit.length === attendu.length + 1 &&
        attendu.every((obj, i) => norm(recit[i]) === norm(obj)) &&
        !attendu.some((obj) => norm(obj) === norm(recit[recit.length - 1]));
      if (!juste) {
        joueurs.forEach((id) => { if (id !== uid) p.scores[id] += 1; });
        return finManche(salon, '🧳 ' + pseudoDe(salon, uid) +
          ' se trompe : les autres +1. La valise contenait : ' +
          (attendu.join(', ') || 'rien') + '.');
      }
      e.sequence = recit;
      if (recit.length >= 12) {
        joueurs.forEach((id) => { p.scores[id] += 1; });
        return finManche(salon, '🧳 Valise pleine (12 objets) sans faute : chacun +1 !');
      }
      p.message = 'Valise : ' + recit.length + ' objets. Au suivant !';
      avancerTour(salon);
      return { ok: true };
    }
    case 'ton-cache': {
      if (e.sousPhase === 'jeu') {
        if (uid !== e.acteur) return { erreur: 'pas_ton_tour' };
        e.sousPhase = 'votes'; e.fait = {};
        e.attendus = joueurs.filter((id) => id !== e.acteur);
        p.message = 'Quelle émotion avez-vous entendue ?';
        return { ok: true };
      }
      if (e.sousPhase === 'votes') {
        if (uid === e.acteur || e.fait[uid]) return { erreur: 'deja_fait' };
        if (!EMOTIONS.includes(a.emotion)) return { erreur: 'emotion_invalide' };
        e.votes[uid] = a.emotion; e.fait[uid] = true;
        if (!tousFaits(salon)) return { ok: true };
        let bons = 0;
        joueurs.forEach((id) => {
          if (e.votes[id] === e.secret.emotion) { bons++; p.scores[id] += 1; }
        });
        p.scores[e.acteur] += bons;
        return finManche(salon, 'C’était « ' + e.secret.emotion + ' » : ' +
          bons + ' bonne(s) réponse(s), acteur +' + bons + '.');
      }
      return { erreur: 'phase_incorrecte' };
    }
    case 'ancre': {
      if (e.sousPhase === 'ancre') {
        if (uid !== e.presentateur) return { erreur: 'pas_ton_tour' };
        const nb = Math.round(Number(a.nombre));
        if (!(nb >= 1 && nb <= 1000)) return { erreur: 'nombre_invalide' };
        e.ancre = nb; e.sousPhase = 'estimations'; e.fait = {};
        e.attendus = joueurs.filter((id) => id !== e.presentateur);
        p.message = '« ' + nb + ' ? » — à vous d’estimer, sans vous laisser influencer.';
        return { ok: true };
      }
      if (e.sousPhase === 'estimations') {
        if (uid === e.presentateur || e.fait[uid])
          return { erreur: 'deja_fait' };
        const nb = Math.round(Number(a.nombre));
        if (!(nb >= 1 && nb <= 1000)) return { erreur: 'nombre_invalide' };
        e.estimations[uid] = nb; e.fait[uid] = true;
        if (!tousFaits(salon)) return { ok: true };
        const reel = e.secret.nombre;
        const resume = joueurs.filter((id) => id !== e.presentateur)
          .map((id) => {
            const ok = Math.abs(e.estimations[id] - reel) <= reel * 0.2;
            if (ok) p.scores[id] += 2; else p.scores[e.presentateur] += 1;
            return pseudoDe(salon, id) + ' ' + e.estimations[id] +
              (ok ? ' ✓ +2' : ' ✕');
          }).join(' · ');
        return finManche(salon, 'Il y en avait ' + reel + ' — ' + resume);
      }
      return { erreur: 'phase_incorrecte' };
    }
    case 'dans-ta-tete': {
      if (e.sousPhase === 'options') {
        if (uid === e.cible || e.fait[uid]) return { erreur: 'deja_fait' };
        const t = propre(a.texte, 40);
        if (t) e.propositionsOptions.push(t);
        e.fait[uid] = true;
        if (tousFaits(salon)) {
          const banque = choix(OPTIONS_TETE, rng);
          e.options = [...new Set(e.propositionsOptions)].slice(0, 4);
          for (const o of banque) {
            if (e.options.length >= 4) break;
            if (!e.options.includes(o)) e.options.push(o);
          }
          e.sousPhase = 'choix'; e.attendus = [];
          p.message = pseudoDe(salon, e.cible) +
            ' choisit en secret et donne un indice.';
        }
        return { ok: true };
      }
      if (e.sousPhase === 'choix') {
        if (uid !== e.cible) return { erreur: 'pas_ton_tour' };
        const i = Math.round(Number(a.option));
        if (!(i >= 0 && i < e.options.length))
          return { erreur: 'option_invalide' };
        e.secret.choix = i;
        e.indice = propre(a.indice, 120);
        e.sousPhase = 'paris'; e.fait = {};
        e.attendus = joueurs.filter((id) => id !== e.cible);
        p.message = 'Indice de ' + pseudoDe(salon, e.cible) + ' : « ' +
          (e.indice || '…') + ' » — pariez !';
        return { ok: true };
      }
      if (e.sousPhase === 'paris') {
        if (uid === e.cible || e.fait[uid]) return { erreur: 'deja_fait' };
        const i = Math.round(Number(a.option));
        if (!(i >= 0 && i < e.options.length))
          return { erreur: 'option_invalide' };
        e.paris[uid] = i; e.fait[uid] = true;
        if (!tousFaits(salon)) return { ok: true };
        let trompes = 0;
        joueurs.forEach((id) => {
          if (id === e.cible) return;
          if (e.paris[id] === e.secret.choix) p.scores[id] += 2;
          else trompes++;
        });
        p.scores[e.cible] += trompes;
        return finManche(salon, pseudoDe(salon, e.cible) + ' avait choisi « ' +
          e.options[e.secret.choix] + ' » : ' + trompes +
          ' trompé(s), cible +' + trompes + '.');
      }
      return { erreur: 'phase_incorrecte' };
    }
    default: return null;
  }
}
function toutesLiaisons() {
  const r = [];
  for (let c = 0; c < 25; c++) voisinsGrille(c, 5).forEach((v) => {
    if (v > c) r.push(c + '-' + v);
  });
  return r;
}
function cheminExiste(liaisons, estDepart, estArrivee) {
  const adj = {};
  liaisons.forEach((l) => {
    const [u, v] = l.split('-').map(Number);
    (adj[u] = adj[u] || []).push(v);
    (adj[v] = adj[v] || []).push(u);
  });
  const vus = new Set(), file = [];
  for (let c = 0; c < 25; c++) if (estDepart(c)) { vus.add(c); file.push(c); }
  while (file.length) {
    const c = file.pop();
    if (estArrivee(c)) return true;
    (adj[c] || []).forEach((v) => {
      if (!vus.has(v)) { vus.add(v); file.push(v); }
    });
  }
  return false;
}
export function rayonLaser(e) {
  // Entrée à gauche, ligne 3 (y=2), direction droite.
  let x = 0, y = 2, dx = 1, dy = 0;
  const touchees = [], vus = new Set();
  for (let pas = 0; pas < 200; pas++) {
    const cle = x + ',' + y + ',' + dx + ',' + dy;
    if (vus.has(cle)) break;
    vus.add(cle);
    const cell = y * 6 + x;
    if (e.etoiles.includes(cell) && !touchees.includes(cell))
      touchees.push(cell);
    const miroir = e.grille[cell];
    if (miroir === '/') { const t = dx; dx = -dy; dy = -t; }
    else if (miroir === '\\') { const t = dx; dx = dy; dy = t; }
    x += dx; y += dy;
    if (x < 0 || x >= 6 || y < 0 || y >= 6) break;
  }
  return touchees;
}

export function agirEsprit(salon, uid, action, rng = Math.random,
    maintenant = Date.now()) {
  if (!salon || !action || typeof action.type !== 'string')
    return { erreur: 'action_inconnue' };
  if (!membre(salon, uid)) return { erreur: 'pas_membre' };
  if (action.type === 'demarrer') {
    if (salon.hoteId !== uid) return { erreur: 'hote_seul' };
    return demarrerEsprit(salon, action.config || salon.config, rng, maintenant);
  }
  const p = salon.jeu;
  if (!p || p.jeuId !== JEU_ESPRIT) return { erreur: 'partie_absente' };
  if (action.type === 'rejouer') {
    if (salon.hoteId !== uid) return { erreur: 'hote_seul' };
    if (p.phase !== 'fin') return { erreur: 'phase_incorrecte' };
    return demarrerEsprit(salon, salon.config, rng, maintenant);
  }
  if (p.phase === 'revelation') {
    if (action.type === 'suivante') {
      // Hôte en ligne ; en local l'hôte est le téléphone, même règle.
      if (salon.hoteId !== uid) return { erreur: 'hote_seul' };
      return mancheSuivante(salon, rng, maintenant);
    }
    return { erreur: 'phase_incorrecte' };
  }
  if (p.phase !== 'jeu') return { erreur: 'phase_incorrecte' };
  if (action.type === 'forcer') {
    if (salon.hoteId !== uid) return { erreur: 'hote_seul' };
    return forcerEsprit(salon, rng, maintenant);
  }
  if (action.type !== 'action') return { erreur: 'action_inconnue' };
  const a = action.action || {};
  return actionChimieMaths(salon, uid, a, rng, maintenant) ||
    actionPhiloPhysiquePsycho(salon, uid, a, rng, maintenant) ||
    { erreur: 'action_inconnue' };
}
// Secours hôte : un absent ne bloque jamais la partie.
export function forcerEsprit(salon, rng = Math.random, maintenant = Date.now()) {
  const p = salon.jeu, e = p.etat;
  if (p.phase !== 'jeu') return { erreur: 'phase_incorrecte' };
  // Simultané : on résout avec les réponses reçues (absents = rien).
  if (e.attendus && e.attendus.length) {
    e.attendus = e.attendus.filter((id) => e.fait && e.fait[id]);
    const a = { kind: '__forcer__' };
    // Re-déclenche la résolution via une fausse action du dernier fait :
    // plus simple, on marque les absents comme faits avec valeur neutre
    // selon le jeu, puis on laisse le prochain appel résoudre. Ici on
    // résout directement les cas simultanés connus.
    return resoudreSimultaneForce(salon, rng, maintenant);
  }
  // Tour par tour : on passe le tour du joueur bloqué.
  avancerTour(salon);
  p.message = 'Tour passé par l’hôte.';
  return { ok: true };
}
function resoudreSimultaneForce(salon, rng, maintenant) {
  const p = salon.jeu, e = p.etat, joueurs = ids(salon);
  const absents = (e.attendus || []).filter((id) => !(e.fait || {})[id]);
  // Valeurs neutres pour les absents, puis résolution normale en
  // rejouant la logique de fin de phase simultanée.
  for (const id of absents) {
    e.fait[id] = true;
    if (p.jeu === 'bras-de-fer-ph') { e.mises[id] = 0; }
    if (p.jeu === 'bataille-zones') e.allocations[id] = [4, 4, 4, 4, 4];
    if (p.jeu === 'pacte-poignard') e.choix[id] = 'pacte';
    if (p.jeu === 'cible-folle') { /* pas de réponse */ }
  }
  e.attendus = (e.attendus || []).filter((id) => e.fait[id]);
  if (!tousFaits(salon)) return { ok: true };
  // Les résolutions vivent dans les actions : on simule le dernier
  // envoi déjà fait en rappelant le handler avec un doublon neutre
  // n'est pas possible ; on résout donc ici les cas simultanés.
  switch (p.jeu) {
    case 'cible-folle': return resoudreCible(salon);
    case 'molecule-express': {
      if (e.sousPhase !== 'formation') break;
      for (const id of joueurs) if (!e.fait[id] || e.fait[id] === true) {
        const r = meilleuresMolecules(e.mains[id] || []);
        e.fait[id] = r; p.scores[id] += r.points;
      }
      return finManche(salon, joueurs.map((id) => pseudoDe(salon, id) +
        ' : ' + (e.fait[id].formules.join(' + ') || 'rien')).join(' · '));
    }
    default: break;
  }
  // Autres simultanés : l'hôte avance à la manche suivante sans
  // points (absent bloquant), résumé honnête.
  return finManche(salon, 'Manche avancée par l’hôte (joueur absent).');
}
export function tickEsprit(salon, maintenant = Date.now()) {
  const p = salon && salon.jeu;
  if (!p || p.jeuId !== JEU_ESPRIT || p.phase !== 'jeu') return false;
  if (p.jeu === 'cible-folle' && p.etat.deadline &&
      maintenant >= p.etat.deadline) {
    resoudreCible(salon);
    return true;
  }
  return false;
}
export function echeanceEsprit(salon) {
  const p = salon && salon.jeu;
  if (!p || p.phase !== 'jeu') return null;
  return p.etat.deadline || null;
}
export function avanceDepartEsprit(salon, maintenant = Date.now()) {
  const p = salon && salon.jeu;
  if (!p || p.jeuId !== JEU_ESPRIT || p.phase !== 'jeu') return false;
  // Simultané : si tous les connectés ont fait, on résout sans l'absent.
  if (p.etat.attendus && tousFaits(salon) &&
      p.etat.attendus.some((id) => !(p.etat.fait || {})[id])) {
    forcerEsprit(salon, Math.random, maintenant);
    return true;
  }
  return false;
}
// Vue personnalisée : secrets retirés, prive = seulement le mien.
export function vueEsprit(salon, uid = '') {
  const p = salon.jeu;
  if (!p || p.jeuId !== JEU_ESPRIT) return null;
  const copie = JSON.parse(JSON.stringify(p));
  const e = copie.etat || {};
  const monPrive = (e.prive || {})[uid] || null;
  delete e.secret;
  e.prive = monPrive;
  // Choix simultanés/secrets : masqués SYSTÉMATIQUEMENT en phase
  // jeu, quel que soit le jeu (v1.0.50). L'ancienne liste par jeu a
  // laissé fuir e.mouvements (Grand Prix) : un nouveau champ secret
  // doit être ajouté ICI, sinon il part chez tout le monde. Le
  // client Esprit n'affiche aucun de ces champs pendant la manche
  // (le résumé de révélation passe par e.resume/message).
  if (copie.phase === 'jeu') {
    for (const champ of ['allocations', 'mises', 'choix', 'reponses',
      'valeurs', 'paris', 'votes', 'estimations', 'mouvements'])
      if (champ in e) e[champ] = {};
    if (copie.jeu === 'ancre' && e.sousPhase === 'estimations') e.points = [];
    // Piège Couleur : seule la carte courante part (les futures
    // restent serveur) ; la forme tableau+index du client est gardée.
    if (copie.jeu === 'piege-couleur' && Array.isArray(e.cartes))
      e.cartes = e.cartes.map((c, i) => (i === e.index ? c : null));
  }
  copie.attendus = attendus(salon);
  copie.tourId = tourId(salon);
  return copie;
}
export const _interne = { meilleuresMolecules, manchesPour, attendus };
