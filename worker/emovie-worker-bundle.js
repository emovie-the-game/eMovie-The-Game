var __defProp = Object.defineProperty;
var __name = (target, value) => __defProp(target, "name", { value, configurable: true });

// src/pilote-logic.js
var JEU_PILOTE = "pilote-quiz";
var NB_QUESTIONS = 5;
var DUREE_QUESTION_MS = 15e3;
var DUREE_REVELATION_MS = 4e3;
var POINTS_BONNE = 100;
var BONUS_VITESSE_MAX = 50;
var QUESTIONS = [
  { texte: "Quelle est la capitale de la France ?", choix: ["Lyon", "Paris", "Marseille", "Lille"], bonne: 1 },
  { texte: "Quelle est la capitale d'Ha\xEFti ?", choix: ["Cap-Ha\xEFtien", "Les Cayes", "Port-au-Prince", "Gona\xEFves"], bonne: 2 },
  { texte: "Quelle plan\xE8te est surnomm\xE9e la plan\xE8te rouge ?", choix: ["V\xE9nus", "Jupiter", "Mars", "Saturne"], bonne: 2 },
  { texte: "Combien font 7 \xD7 8 ?", choix: ["54", "56", "63", "48"], bonne: 1 },
  { texte: "Quel est le plus grand oc\xE9an de la Terre ?", choix: ["Atlantique", "Indien", "Arctique", "Pacifique"], bonne: 3 },
  { texte: "Quel est le symbole chimique de l'eau ?", choix: ["CO2", "H2O", "O2", "NaCl"], bonne: 1 },
  { texte: "Sur quel continent se trouve le d\xE9sert du Sahara ?", choix: ["Asie", "Am\xE9rique du Sud", "Afrique", "Australie"], bonne: 2 },
  { texte: "Quelle est la monnaie du Japon ?", choix: ["Won", "Yuan", "Yen", "Ringgit"], bonne: 2 },
  { texte: "Quel est le plus grand mammif\xE8re du monde ?", choix: ["\xC9l\xE9phant", "Baleine bleue", "Girafe", "Hippopotame"], bonne: 1 },
  { texte: "Combien de joueurs de football sont sur le terrain par \xE9quipe ?", choix: ["9", "10", "11", "12"], bonne: 2 },
  { texte: "Bleu m\xE9lang\xE9 avec du jaune donne quelle couleur ?", choix: ["Violet", "Orange", "Vert", "Rose"], bonne: 2 },
  { texte: "Quelle est la capitale de l'Espagne ?", choix: ["Barcelone", "Madrid", "S\xE9ville", "Valence"], bonne: 1 },
  { texte: "Quel organe pompe le sang dans le corps ?", choix: ["Foie", "Poumon", "C\u0153ur", "Rein"], bonne: 2 },
  { texte: "En quelle ann\xE9e a eu lieu le premier pas sur la Lune ?", choix: ["1959", "1969", "1979", "1989"], bonne: 1 },
  { texte: "Quel pays a remport\xE9 la Coupe du monde de football 2022 ?", choix: ["France", "Br\xE9sil", "Argentine", "Croatie"], bonne: 2 }
];
function melanger(indices, rng) {
  const a = [...indices];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}
__name(melanger, "melanger");
function demarrerPartie(salon, maintenant = Date.now(), rng = Math.random) {
  const ordre = melanger(QUESTIONS.map((_, i) => i), rng).slice(0, NB_QUESTIONS);
  const scores = {};
  for (const j of salon.joueurs) scores[j.id] = { points: 0, bonnes: 0 };
  salon.partie = {
    jeuId: JEU_PILOTE,
    phase: "question",
    manche: 0,
    ordre,
    debutManche: maintenant,
    finManche: maintenant + DUREE_QUESTION_MS,
    finRevelation: 0,
    reponses: {},
    scores,
    actionsVues: [],
    gainsManche: {}
  };
  salon.seq++;
  return { ok: true };
}
__name(demarrerPartie, "demarrerPartie");
var questionActuelle = /* @__PURE__ */ __name((partie) => QUESTIONS[partie.ordre[partie.manche]], "questionActuelle");
function reveler(salon, maintenant) {
  const p = salon.partie;
  const q = questionActuelle(p);
  p.gainsManche = {};
  for (const [id, r] of Object.entries(p.reponses)) {
    const correct = r.choix === q.bonne;
    const restant = Math.max(0, p.finManche - r.recuA);
    const gain = correct ? POINTS_BONNE + Math.round(BONUS_VITESSE_MAX * restant / DUREE_QUESTION_MS) : 0;
    p.gainsManche[id] = gain;
    if (!p.scores[id]) p.scores[id] = { points: 0, bonnes: 0 };
    p.scores[id].points += gain;
    if (correct) p.scores[id].bonnes++;
  }
  p.phase = "revelation";
  p.finRevelation = maintenant + DUREE_REVELATION_MS;
  salon.seq++;
}
__name(reveler, "reveler");
function verifierFinManche(salon, maintenant = Date.now()) {
  const p = salon.partie;
  if (!p || p.phase !== "question") return false;
  const presents = salon.joueurs.filter((j) => j.connecte);
  const concernes = presents.length ? presents : salon.joueurs;
  if (concernes.length && concernes.every((j) => p.reponses[j.id])) {
    reveler(salon, maintenant);
    return true;
  }
  return false;
}
__name(verifierFinManche, "verifierFinManche");
function repondre(salon, id, { choix, actionId } = {}, maintenant = Date.now()) {
  const p = salon.partie;
  if (!p) return { erreur: "partie_absente" };
  if (!salon.joueurs.some((j) => j.id === id)) return { erreur: "pas_membre" };
  const aid = String(actionId || "");
  if (!/^[A-Za-z0-9-]{8,64}$/.test(aid)) return { erreur: "action_invalide" };
  if (p.actionsVues.includes(aid)) return { ok: true, doublon: true };
  if (p.phase !== "question") return { erreur: "manche_fermee" };
  if (maintenant > p.finManche) return { erreur: "trop_tard" };
  if (!Number.isInteger(choix) || choix < 0 || choix > 3)
    return { erreur: "choix_invalide" };
  if (p.reponses[id]) return { erreur: "deja_repondu" };
  p.actionsVues.push(aid);
  if (p.actionsVues.length > 500) p.actionsVues = p.actionsVues.slice(-500);
  p.reponses[id] = { choix, recuA: maintenant };
  salon.seq++;
  verifierFinManche(salon, maintenant);
  return { ok: true };
}
__name(repondre, "repondre");
function tickPartie(salon, maintenant = Date.now()) {
  const p = salon.partie;
  if (!p) return false;
  if (p.phase === "question" && maintenant >= p.finManche) {
    reveler(salon, maintenant);
    return true;
  }
  if (p.phase === "revelation" && maintenant >= p.finRevelation) {
    if (p.manche + 1 >= NB_QUESTIONS) {
      p.phase = "fin";
    } else {
      p.manche++;
      p.reponses = {};
      p.gainsManche = {};
      p.phase = "question";
      p.debutManche = maintenant;
      p.finManche = maintenant + DUREE_QUESTION_MS;
    }
    salon.seq++;
    return true;
  }
  return false;
}
__name(tickPartie, "tickPartie");
function rejouer(salon, id, maintenant = Date.now(), rng = Math.random) {
  if (salon.hoteId !== id) return { erreur: "hote_seul" };
  if (!salon.partie || salon.partie.phase !== "fin")
    return { erreur: "partie_en_cours" };
  const connectes3 = salon.joueurs.filter((j) => j.connecte);
  if (connectes3.length < 2) return { erreur: "pas_assez_de_joueurs" };
  salon.joueurs = connectes3;
  return demarrerPartie(salon, maintenant, rng);
}
__name(rejouer, "rejouer");
function echeancePartie(salon) {
  const p = salon.partie;
  if (!p) return null;
  if (p.phase === "question") return p.finManche;
  if (p.phase === "revelation") return p.finRevelation;
  return null;
}
__name(echeancePartie, "echeancePartie");
function vuePartie(salon) {
  const p = salon.partie;
  if (!p) return null;
  const scores = salon.joueurs.map((j) => ({
    id: j.id,
    pseudo: j.pseudo,
    points: (p.scores[j.id] || {}).points || 0,
    bonnes: (p.scores[j.id] || {}).bonnes || 0
  })).sort((a, b) => b.points - a.points);
  const vue = {
    jeuId: p.jeuId,
    phase: p.phase,
    manche: Math.min(p.manche + 1, NB_QUESTIONS),
    totalManches: NB_QUESTIONS,
    scores,
    aRepondu: Object.keys(p.reponses),
    finA: p.phase === "question" ? p.finManche : p.phase === "revelation" ? p.finRevelation : null,
    serveurA: Date.now()
  };
  if (p.phase === "question" || p.phase === "revelation") {
    const q = questionActuelle(p);
    vue.question = { texte: q.texte, choix: q.choix };
  }
  if (p.phase === "revelation") {
    const q = questionActuelle(p);
    vue.bonneReponse = q.bonne;
    vue.reponses = Object.entries(p.reponses).map(([id, r]) => ({
      id,
      choix: r.choix,
      correct: r.choix === q.bonne,
      gain: p.gainsManche[id] || 0
    }));
  }
  return vue;
}
__name(vuePartie, "vuePartie");

// src/imposteur-logic.js
var JEU_IMPOSTEUR = "foot-imposteur";
var IMPOSTEUR_MIN = 4;
var IMPOSTEUR_MAX = 12;
var SUJETS = [
  ["Bukayo Saka", "Arsenal"],
  ["William Saliba", "Arsenal"],
  ["Martin \xD8degaard", "Arsenal"],
  ["Erling Haaland", "Manchester City"],
  ["Gianluigi Donnarumma", "Manchester City"],
  ["Virgil van Dijk", "Liverpool"],
  ["Alisson", "Liverpool"],
  ["Alexander Isak", "Liverpool"],
  ["Cole Palmer", "Chelsea"],
  ["Bruno Fernandes", "Manchester United"],
  ["Marcus Rashford", "Manchester United"],
  ["Lamine Yamal", "FC Barcelone"],
  ["Kylian Mbapp\xE9", "Real Madrid"],
  ["Vin\xEDcius J\xFAnior", "Real Madrid"],
  ["Jude Bellingham", "Real Madrid"],
  ["Harry Kane", "Bayern Munich"],
  ["Jamal Musiala", "Bayern Munich"],
  ["Lautaro Mart\xEDnez", "Inter Milan"],
  ["Khvicha Kvaratskhelia", "Paris Saint-Germain"],
  ["Ousmane Demb\xE9l\xE9", "Paris Saint-Germain"],
  ["Mohamed Salah", "Liverpool"],
  ["Son Heung-min", "Tottenham Hotspur"],
  ["Declan Rice", "Arsenal"],
  ["Rodri", "Manchester City"],
  ["Trent Alexander-Arnold", "Real Madrid"],
  ["Raphinha", "FC Barcelone"],
  ["Pedri", "FC Barcelone"],
  ["Florian Wirtz", "Liverpool"],
  ["J\xE9r\xE9my Doku", "Manchester City"],
  ["Gabriel", "Arsenal"]
];
function normTexte(p) {
  return String(p || "").toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "").replace(/ø/g, "o").replace(/æ/g, "ae").replace(/œ/g, "oe").replace(/[^a-z0-9 ]/g, " ");
}
__name(normTexte, "normTexte");
var connectes = /* @__PURE__ */ __name((salon) => salon.joueurs.filter((j) => j.connecte), "connectes");
var membre = /* @__PURE__ */ __name((salon, id) => salon.joueurs.some((j) => j.id === id), "membre");
function demarrerImposteur(salon, rng = Math.random) {
  const presents = connectes(salon);
  if (presents.length < IMPOSTEUR_MIN) return { erreur: "pas_assez_de_joueurs" };
  if (presents.length > IMPOSTEUR_MAX) return { erreur: "salon_plein" };
  salon.joueurs = presents;
  const manche = salon.partie && salon.partie.jeuId === JEU_IMPOSTEUR ? salon.partie.manche + 1 : 1;
  const imposteur = presents[Math.floor(rng() * presents.length)];
  const [sujet, club] = SUJETS[Math.floor(rng() * SUJETS.length)];
  salon.partie = {
    jeuId: JEU_IMPOSTEUR,
    manche,
    phase: "secret",
    sujet,
    club,
    imposteurId: imposteur.id,
    vus: {},
    indices: {},
    votes: {}
  };
  salon.seq++;
  return { ok: true };
}
__name(demarrerImposteur, "demarrerImposteur");
function avancerSiComplet(salon) {
  const p = salon.partie;
  if (!p) return false;
  const presents = connectes(salon);
  if (!presents.length) return false;
  const faits = p.phase === "secret" ? p.vus : p.phase === "indices" ? p.indices : p.phase === "vote" ? p.votes : null;
  if (!faits) return false;
  if (!presents.every((j) => faits[j.id] !== void 0)) return false;
  p.phase = p.phase === "secret" ? "indices" : p.phase === "indices" ? "discussion" : "revelation";
  salon.seq++;
  return true;
}
__name(avancerSiComplet, "avancerSiComplet");
function verifierAvanceImposteur(salon) {
  return avancerSiComplet(salon);
}
__name(verifierAvanceImposteur, "verifierAvanceImposteur");
function imposteurVu(salon, id) {
  const p = salon.partie;
  if (!p || p.phase !== "secret") return { erreur: "phase_incorrecte" };
  if (!membre(salon, id)) return { erreur: "pas_membre" };
  if (p.vus[id]) return { ok: true, doublon: true };
  p.vus[id] = true;
  salon.seq++;
  avancerSiComplet(salon);
  return { ok: true };
}
__name(imposteurVu, "imposteurVu");
function imposteurIndice(salon, id, texte) {
  const p = salon.partie;
  if (!p || p.phase !== "indices") return { erreur: "phase_incorrecte" };
  if (!membre(salon, id)) return { erreur: "pas_membre" };
  const propre2 = String(texte || "").trim().slice(0, 80);
  if (!propre2) return { erreur: "indice_vide" };
  const entoure = " " + normTexte(propre2) + " ";
  for (const mot of normTexte(p.sujet).split(" ")) {
    if (mot.length > 2 && entoure.includes(" " + mot + " "))
      return { erreur: "indice_nom_interdit" };
  }
  p.indices[id] = propre2;
  salon.seq++;
  avancerSiComplet(salon);
  return { ok: true };
}
__name(imposteurIndice, "imposteurIndice");
function imposteurOuvrirVote(salon, id) {
  const p = salon.partie;
  if (salon.hoteId !== id) return { erreur: "hote_seul" };
  if (!p || p.phase !== "discussion") return { erreur: "phase_incorrecte" };
  p.phase = "vote";
  salon.seq++;
  return { ok: true };
}
__name(imposteurOuvrirVote, "imposteurOuvrirVote");
function imposteurVote(salon, id, cibleId) {
  const p = salon.partie;
  if (!p || p.phase !== "vote") return { erreur: "phase_incorrecte" };
  if (!membre(salon, id)) return { erreur: "pas_membre" };
  if (cibleId === id) return { erreur: "vote_soi_meme" };
  if (!membre(salon, cibleId)) return { erreur: "cible_introuvable" };
  p.votes[id] = cibleId;
  salon.seq++;
  avancerSiComplet(salon);
  return { ok: true };
}
__name(imposteurVote, "imposteurVote");
function imposteurForcer(salon, id) {
  const p = salon.partie;
  if (salon.hoteId !== id) return { erreur: "hote_seul" };
  if (!p) return { erreur: "partie_absente" };
  const suivante = {
    secret: "indices",
    indices: "discussion",
    discussion: "vote",
    vote: "revelation"
  }[p.phase];
  if (!suivante) return { erreur: "deja_revele" };
  p.phase = suivante;
  salon.seq++;
  return { ok: true };
}
__name(imposteurForcer, "imposteurForcer");
function imposteurRejouer(salon, id, rng = Math.random) {
  if (salon.hoteId !== id) return { erreur: "hote_seul" };
  if (!salon.partie || salon.partie.phase !== "revelation")
    return { erreur: "partie_en_cours" };
  return demarrerImposteur(salon, rng);
}
__name(imposteurRejouer, "imposteurRejouer");
function revelation(salon) {
  const p = salon.partie;
  const n = salon.joueurs.length;
  const contre = Object.values(p.votes).filter((c) => c === p.imposteurId).length;
  const demasque = contre > n / 2;
  const pseudo = /* @__PURE__ */ __name((id) => (salon.joueurs.find((j) => j.id === id) || {}).pseudo || "?", "pseudo");
  return {
    imposteurId: p.imposteurId,
    imposteurPseudo: pseudo(p.imposteurId),
    sujet: p.sujet,
    club: p.club,
    demasque,
    votesContre: contre,
    seuil: Math.floor(n / 2) + 1,
    joueurs: n,
    votes: Object.entries(p.votes).map(([votant, cible]) => ({
      votant: pseudo(votant),
      cible: pseudo(cible)
    })),
    scores: salon.joueurs.map((j) => ({
      id: j.id,
      pseudo: j.pseudo,
      points: (p.indices[j.id] ? 10 : 0) + (p.votes[j.id] === p.imposteurId ? 100 : 0) + (j.id === p.imposteurId && !demasque ? 150 : 0)
    })).sort((a, b) => b.points - a.points)
  };
}
__name(revelation, "revelation");
function vueImposteur(salon, pourId) {
  const p = salon.partie;
  if (!p || p.jeuId !== JEU_IMPOSTEUR) return null;
  const moiImposteur = p.imposteurId === pourId;
  const vue = {
    jeuId: p.jeuId,
    manche: p.manche,
    phase: p.phase,
    monSecret: p.phase === "revelation" || !moiImposteur ? { imposteur: moiImposteur, sujet: p.sujet, club: p.club } : { imposteur: true },
    aVu: Object.keys(p.vus),
    aIndice: Object.keys(p.indices),
    aVote: Object.keys(p.votes),
    indices: ["discussion", "vote", "revelation"].includes(p.phase) ? salon.joueurs.filter((j) => p.indices[j.id]).map((j) => ({ pseudo: j.pseudo, texte: p.indices[j.id] })) : []
  };
  if (p.phase === "revelation") vue.revelation = revelation(salon);
  return vue;
}
__name(vueImposteur, "vueImposteur");

// src/bracket-logic.js
var JEU_BRACKET = "bracket-debat";
var BRACKET_MIN = 2;
var BRACKET_MAX = 12;
var NOMS_BRACKET = [
  "Kylian Mbapp\xE9",
  "Erling Haaland",
  "Lamine Yamal",
  "Vin\xEDcius J\xFAnior",
  "Jude Bellingham",
  "Harry Kane",
  "Mohamed Salah",
  "Bukayo Saka",
  "Jamal Musiala",
  "Lautaro Mart\xEDnez",
  "Ousmane Demb\xE9l\xE9",
  "Raphinha",
  "Cole Palmer",
  "Rodri",
  "Virgil van Dijk",
  "Trent Alexander-Arnold"
];
var connectes2 = /* @__PURE__ */ __name((salon) => salon.joueurs.filter((j) => j.connecte), "connectes");
var membre2 = /* @__PURE__ */ __name((salon, id) => salon.joueurs.some((j) => j.id === id), "membre");
var NIVEAUX = ["Quarts de finale", "Demi-finales", "Finale"];
function melanger2(a, rng) {
  const x = [...a];
  for (let i = x.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [x[i], x[j]] = [x[j], x[i]];
  }
  return x;
}
__name(melanger2, "melanger");
function demarrerBracket(salon, rng = Math.random) {
  const presents = connectes2(salon);
  if (presents.length < BRACKET_MIN) return { erreur: "pas_assez_de_joueurs" };
  if (presents.length > BRACKET_MAX) return { erreur: "salon_plein" };
  salon.joueurs = presents;
  salon.partie = {
    jeuId: JEU_BRACKET,
    phase: "duel",
    niveau: 0,
    // 0 quarts, 1 demies, 2 finale
    noms: melanger2(NOMS_BRACKET, rng).slice(0, 8),
    vainqueurs: [],
    // vainqueurs du niveau en cours, dans l'ordre
    votes: {},
    // duel courant : id joueur -> 0 ou 1
    votesFinaux: {},
    // votes de la finale, pour le bareme 100/20
    historique: [],
    // { niveau, a, b, votesA, votesB, vainqueur }
    champion: null
  };
  salon.seq++;
  return { ok: true };
}
__name(demarrerBracket, "demarrerBracket");
var duelCourant = /* @__PURE__ */ __name((p) => {
  const i = p.vainqueurs.length * 2;
  return [p.noms[i], p.noms[i + 1]];
}, "duelCourant");
function trancherSiComplet(salon) {
  const p = salon.partie;
  if (!p || p.phase !== "duel") return false;
  const presents = connectes2(salon);
  if (!presents.length || !presents.every((j) => p.votes[j.id] !== void 0))
    return false;
  const [a, b] = duelCourant(p);
  const votesA = Object.values(p.votes).filter((v) => v === 0).length;
  const votesB = Object.values(p.votes).filter((v) => v === 1).length;
  const vainqueur = votesA >= votesB ? a : b;
  p.historique.push({ niveau: p.niveau, a, b, votesA, votesB, vainqueur });
  if (p.niveau === 2) p.votesFinaux = { ...p.votes };
  p.vainqueurs.push(vainqueur);
  p.votes = {};
  if (p.vainqueurs.length * 2 >= p.noms.length) {
    if (p.vainqueurs.length === 1) {
      p.champion = p.vainqueurs[0];
      p.phase = "fin";
    } else {
      p.noms = p.vainqueurs;
      p.vainqueurs = [];
      p.niveau++;
    }
  }
  salon.seq++;
  return true;
}
__name(trancherSiComplet, "trancherSiComplet");
function verifierAvanceBracket(salon) {
  return trancherSiComplet(salon);
}
__name(verifierAvanceBracket, "verifierAvanceBracket");
function bracketVoter(salon, id, choix) {
  const p = salon.partie;
  if (!p || p.phase !== "duel") return { erreur: "phase_incorrecte" };
  if (!membre2(salon, id)) return { erreur: "pas_membre" };
  if (choix !== 0 && choix !== 1) return { erreur: "choix_invalide" };
  if (p.votes[id] !== void 0) return { erreur: "deja_vote" };
  p.votes[id] = choix;
  salon.seq++;
  trancherSiComplet(salon);
  return { ok: true };
}
__name(bracketVoter, "bracketVoter");
function bracketForcer(salon, id) {
  const p = salon.partie;
  if (salon.hoteId !== id) return { erreur: "hote_seul" };
  if (!p || p.phase !== "duel") return { erreur: "phase_incorrecte" };
  if (!Object.keys(p.votes).length) return { erreur: "aucun_vote" };
  const presents = connectes2(salon).filter((j) => p.votes[j.id] !== void 0);
  const sauvegarde = salon.joueurs;
  salon.joueurs = presents.length ? presents : sauvegarde;
  const ok = trancherSiComplet(salon);
  salon.joueurs = sauvegarde;
  return ok ? { ok: true } : { erreur: "aucun_vote" };
}
__name(bracketForcer, "bracketForcer");
function bracketRejouer(salon, id, rng = Math.random) {
  if (salon.hoteId !== id) return { erreur: "hote_seul" };
  if (!salon.partie || salon.partie.phase !== "fin")
    return { erreur: "partie_en_cours" };
  return demarrerBracket(salon, rng);
}
__name(bracketRejouer, "bracketRejouer");
function vueBracket(salon, pourId) {
  const p = salon.partie;
  if (!p || p.jeuId !== JEU_BRACKET) return null;
  const vue = {
    jeuId: p.jeuId,
    phase: p.phase,
    niveau: NIVEAUX[p.niveau] || "Finale",
    duel: p.phase === "duel" ? p.vainqueurs.length + 1 : null,
    duelsNiveau: p.noms.length / 2,
    noms: p.phase === "duel" ? duelCourant(p) : [],
    aVote: Object.keys(p.votes),
    monVote: p.votes[pourId] !== void 0 ? p.votes[pourId] : null,
    historique: p.historique,
    champion: p.champion
  };
  if (p.phase === "fin") {
    const [fa, fb] = [
      p.historique[p.historique.length - 1].a,
      p.historique[p.historique.length - 1].b
    ];
    const choixChampion = p.champion === fa ? 0 : 1;
    vue.scores = salon.joueurs.map((j) => ({
      id: j.id,
      pseudo: j.pseudo,
      points: p.votesFinaux[j.id] === choixChampion ? 100 : 20
    })).sort((x, y) => y.points - x.points);
  }
  return vue;
}
__name(vueBracket, "vueBracket");

// src/room-logic.js
var FORMATS = {
  "1v1": { joueursMax: 2, equipes: 2 },
  "2v2": { joueursMax: 4, equipes: 2 },
  "4v4": { joueursMax: 8, equipes: 2 },
  libre: { joueursMax: 8, equipes: 0 },
  groupe12: { joueursMax: 12, equipes: 0 }
  // Imposteur / Bracket (4-12, 2-12)
};
var DUREE_SALON_MS = 2 * 60 * 60 * 1e3;
function nouveauSalon({ code, format = "1v1", jeuId = "", maintenant = Date.now() }) {
  const f = FORMATS[format] || FORMATS["1v1"];
  return {
    code,
    format: FORMATS[format] ? format : "1v1",
    jeuId: String(jeuId || "").slice(0, 64),
    statut: "lobby",
    joueursMax: f.joueursMax,
    equipes: f.equipes,
    hoteId: null,
    joueurs: [],
    seq: 0,
    actionsRecentes: [],
    creeA: maintenant,
    expireA: maintenant + DUREE_SALON_MS
  };
}
__name(nouveauSalon, "nouveauSalon");
var propre = /* @__PURE__ */ __name((s, max) => String(s || "").trim().slice(0, max), "propre");
function rejoindre(salon, { id, pseudo, avatar = "" }, maintenant = Date.now()) {
  if (!salon || maintenant > salon.expireA) return { erreur: "salon_expire" };
  if (!id || !propre(pseudo, 24)) return { erreur: "identite_invalide" };
  const deja = salon.joueurs.find((j) => j.id === id);
  if (deja) {
    if (!deja.connecte) {
      deja.connecte = true;
      salon.seq++;
    }
    deja.dernierVu = maintenant;
    return { ok: true, dejaMembre: true };
  }
  if (salon.statut !== "lobby") return { erreur: "partie_commencee" };
  if (salon.joueurs.length >= salon.joueursMax) return { erreur: "salon_plein" };
  if (salon.joueurs.some((j) => j.pseudo.toLowerCase() === propre(pseudo, 24).toLowerCase()))
    return { erreur: "pseudo_pris" };
  let equipe = 0;
  if (salon.equipes > 0) {
    const comptes = Array.from({ length: salon.equipes }, (_, e) => salon.joueurs.filter((j) => j.equipe === e).length);
    equipe = comptes.indexOf(Math.min(...comptes));
  }
  salon.joueurs.push({
    id,
    pseudo: propre(pseudo, 24),
    avatar: propre(avatar, 8),
    equipe,
    pret: false,
    connecte: true,
    dernierVu: maintenant
  });
  if (!salon.hoteId) salon.hoteId = id;
  salon.seq++;
  return { ok: true };
}
__name(rejoindre, "rejoindre");
function definirPret(salon, id, pret) {
  const j = salon.joueurs.find((x) => x.id === id);
  if (!j) return { erreur: "pas_membre" };
  j.pret = !!pret;
  salon.seq++;
  return { ok: true };
}
__name(definirPret, "definirPret");
function changerEquipe(salon, id, equipe) {
  if (salon.statut !== "lobby" || salon.equipes === 0) return { erreur: "equipe_figee" };
  const j = salon.joueurs.find((x) => x.id === id);
  if (!j || !Number.isInteger(equipe) || equipe < 0 || equipe >= salon.equipes)
    return { erreur: "equipe_invalide" };
  const parEquipe = salon.joueursMax / salon.equipes;
  if (salon.joueurs.filter((x) => x.equipe === equipe && x.id !== id).length >= parEquipe)
    return { erreur: "equipe_pleine" };
  j.equipe = equipe;
  j.pret = false;
  salon.seq++;
  return { ok: true };
}
__name(changerEquipe, "changerEquipe");
function lancer(salon, id) {
  if (salon.hoteId !== id) return { erreur: "hote_seul" };
  if (salon.statut !== "lobby") return { erreur: "deja_lance" };
  const connectes3 = salon.joueurs.filter((j) => j.connecte);
  if (connectes3.length < 2) return { erreur: "pas_assez_de_joueurs" };
  if (!connectes3.every((j) => j.pret || j.id === salon.hoteId))
    return { erreur: "pas_tous_prets" };
  salon.joueurs = connectes3;
  salon.statut = "en_cours";
  salon.seq++;
  return { ok: true };
}
__name(lancer, "lancer");
function expulser(salon, hoteId, cibleId) {
  if (salon.hoteId !== hoteId) return { erreur: "hote_seul" };
  if (cibleId === hoteId) return { erreur: "auto_expulsion" };
  const avant = salon.joueurs.length;
  salon.joueurs = salon.joueurs.filter((j) => j.id !== cibleId);
  if (salon.joueurs.length === avant) return { erreur: "pas_membre" };
  salon.seq++;
  return { ok: true };
}
__name(expulser, "expulser");
var nouvelHote = /* @__PURE__ */ __name((salon) => (salon.joueurs.find((j) => j.connecte) || salon.joueurs[0] || {}).id || null, "nouvelHote");
function partir(salon, id) {
  if (!salon.joueurs.some((j) => j.id === id)) return { erreur: "pas_membre" };
  salon.joueurs = salon.joueurs.filter((j) => j.id !== id);
  if (salon.hoteId === id) salon.hoteId = nouvelHote(salon);
  salon.seq++;
  return { ok: true, vide: salon.joueurs.length === 0 };
}
__name(partir, "partir");
function deconnecter(salon, id, maintenant = Date.now()) {
  const j = salon.joueurs.find((x) => x.id === id);
  if (j && j.connecte) {
    j.connecte = false;
    j.dernierVu = maintenant;
    if (salon.hoteId === id) salon.hoteId = nouvelHote(salon);
    salon.seq++;
  }
  return { ok: true };
}
__name(deconnecter, "deconnecter");
function actionDejaVue(salon, actionId) {
  return !!actionId && Array.isArray(salon.actionsRecentes) && salon.actionsRecentes.includes(actionId);
}
__name(actionDejaVue, "actionDejaVue");
function noterAction(salon, actionId) {
  if (!actionId) return;
  if (!Array.isArray(salon.actionsRecentes)) salon.actionsRecentes = [];
  salon.actionsRecentes.push(actionId);
  if (salon.actionsRecentes.length > 200)
    salon.actionsRecentes = salon.actionsRecentes.slice(-200);
}
__name(noterAction, "noterAction");
function vuePublique(salon, pourId = "") {
  return {
    code: salon.code,
    format: salon.format,
    jeuId: salon.jeuId,
    statut: salon.statut,
    joueursMax: salon.joueursMax,
    hoteId: salon.hoteId,
    seq: salon.seq,
    expireA: salon.expireA,
    joueurs: salon.joueurs.map(({ id, pseudo, avatar, equipe, pret, connecte }) => ({ id, pseudo, avatar, equipe, pret, connecte })),
    partie: salon.jeuId === "foot-imposteur" ? vueImposteur(salon, pourId) : salon.jeuId === "bracket-debat" ? vueBracket(salon, pourId) : vuePartie(salon)
  };
}
__name(vuePublique, "vuePublique");

// src/worker.js
var CORS = {
  "Access-Control-Allow-Origin": "https://emovie-the-game.github.io",
  "Access-Control-Allow-Headers": "authorization, content-type",
  "Access-Control-Allow-Methods": "GET, POST, OPTIONS"
};
var json = /* @__PURE__ */ __name((obj, status = 200) => new Response(JSON.stringify(obj), { status, headers: { ...CORS, "content-type": "application/json" } }), "json");
var b64url = /* @__PURE__ */ __name((buf) => btoa(String.fromCharCode(...new Uint8Array(buf))).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, ""), "b64url");
var deB64url = /* @__PURE__ */ __name((s) => Uint8Array.from(
  atob(s.replace(/-/g, "+").replace(/_/g, "/")),
  (c) => c.charCodeAt(0)
), "deB64url");
async function cleHmac(secret) {
  return crypto.subtle.importKey(
    "raw",
    new TextEncoder().encode(secret),
    { name: "HMAC", hash: "SHA-256" },
    false,
    ["sign", "verify"]
  );
}
__name(cleHmac, "cleHmac");
async function jetonInvite(env, pseudo) {
  const charge = {
    sub: "invite:" + crypto.randomUUID(),
    pseudo,
    exp: Math.floor(Date.now() / 1e3) + 2 * 3600
  };
  const corps = b64url(new TextEncoder().encode(JSON.stringify(charge)));
  const sig = await crypto.subtle.sign(
    "HMAC",
    await cleHmac(env.GUEST_SECRET),
    new TextEncoder().encode(corps)
  );
  return { jeton: corps + "." + b64url(sig), id: charge.sub };
}
__name(jetonInvite, "jetonInvite");
async function verifierInvite(env, jeton) {
  const [corps, sig] = String(jeton || "").split(".");
  if (!corps || !sig || !env.GUEST_SECRET) return null;
  const ok = await crypto.subtle.verify(
    "HMAC",
    await cleHmac(env.GUEST_SECRET),
    deB64url(sig),
    new TextEncoder().encode(corps)
  ).catch(() => false);
  if (!ok) return null;
  try {
    const c = JSON.parse(new TextDecoder().decode(deB64url(corps)));
    if (!c.sub || c.exp * 1e3 < Date.now()) return null;
    return { id: c.sub, pseudo: c.pseudo || "" };
  } catch {
    return null;
  }
}
__name(verifierInvite, "verifierInvite");
async function verifierSupabase(env, jeton) {
  const r = await fetch(env.SUPABASE_URL + "/auth/v1/user", {
    headers: { apikey: env.SUPABASE_PUBLISHABLE_KEY, authorization: "Bearer " + jeton }
  }).catch(() => null);
  if (!r || !r.ok) return null;
  const u = await r.json().catch(() => null);
  if (!u || !u.id) return null;
  const meta = u.user_metadata || {};
  return { id: u.id, pseudo: meta.pseudo || meta.name || meta.full_name || "" };
}
__name(verifierSupabase, "verifierSupabase");
async function identifier(env, requete, url) {
  const entete = requete.headers.get("authorization") || "";
  const jeton = entete.startsWith("Bearer ") ? entete.slice(7) : url.searchParams.get("jeton") || "";
  if (!jeton) return null;
  return await verifierInvite(env, jeton) || verifierSupabase(env, jeton);
}
__name(identifier, "identifier");
var ALPHABET = "ABCDEFGHJKMNPQRSTUVWXYZ23456789";
var nouveauCode = /* @__PURE__ */ __name(() => Array.from(
  crypto.getRandomValues(new Uint8Array(6)),
  (n) => ALPHABET[n % ALPHABET.length]
).join(""), "nouveauCode");
var worker_default = {
  async fetch(requete, env) {
    const url = new URL(requete.url);
    if (requete.method === "OPTIONS") return new Response(null, { headers: CORS });
    if (url.pathname === "/sante") return json({ ok: true, service: "emovie-salons" });
    if (url.pathname === "/invite" && requete.method === "POST") {
      if (!env.GUEST_SECRET) return json({ erreur: "invite_indisponible" }, 503);
      const corps = await requete.json().catch(() => ({}));
      const pseudo = String(corps.pseudo || "").trim().slice(0, 24);
      if (!pseudo) return json({ erreur: "pseudo_requis" }, 400);
      return json(await jetonInvite(env, pseudo));
    }
    const qui = await identifier(env, requete, url);
    if (!qui) return json({ erreur: "non_connecte" }, 401);
    if (url.pathname === "/salons" && requete.method === "POST") {
      const corps = await requete.json().catch(() => ({}));
      for (let essai = 0; essai < 5; essai++) {
        const code = nouveauCode();
        const stub = env.SALONS.get(env.SALONS.idFromName(code));
        const r = await stub.fetch("https://salon/init", {
          method: "POST",
          body: JSON.stringify({
            code,
            format: corps.format,
            jeuId: corps.jeuId,
            hote: { id: qui.id, pseudo: corps.pseudo || qui.pseudo, avatar: corps.avatar }
          })
        });
        if (r.ok) return json({ code, ...await r.json() }, 201);
        if (r.status !== 409) return json({ erreur: "creation_impossible" }, 500);
      }
      return json({ erreur: "creation_impossible" }, 500);
    }
    const m = url.pathname.match(/^\/salons\/([A-Z0-9]{6})(\/ws)?$/);
    if (m) {
      const stub = env.SALONS.get(env.SALONS.idFromName(m[1]));
      const cible = new URL(requete.url);
      cible.pathname = m[2] ? "/ws" : "/etat";
      cible.searchParams.set("uid", qui.id);
      cible.searchParams.set("pseudo", qui.pseudo || "");
      return stub.fetch(new Request(cible, requete));
    }
    return json({ erreur: "introuvable" }, 404);
  }
};
var Salon = class {
  static {
    __name(this, "Salon");
  }
  constructor(ctx) {
    this.ctx = ctx;
    try {
      ctx.setWebSocketAutoResponse(
        new WebSocketRequestResponsePair("ping", "pong")
      );
    } catch {
    }
    this.sql = ctx.storage.sql;
    this.sql.exec(`CREATE TABLE IF NOT EXISTS etat (cle TEXT PRIMARY KEY, valeur TEXT)`);
    this.salon = this.lire();
  }
  lire() {
    const ligne = [...this.sql.exec("SELECT valeur FROM etat WHERE cle='salon'")][0];
    return ligne ? JSON.parse(ligne.valeur) : null;
  }
  ecrire() {
    this.sql.exec("INSERT INTO etat(cle,valeur) VALUES('salon',?) ON CONFLICT(cle) DO UPDATE SET valeur=excluded.valeur", JSON.stringify(this.salon));
  }
  async programmerAlarme() {
    if (!this.salon) return;
    const echeance = echeancePartie(this.salon);
    const cible = echeance ? Math.min(echeance, this.salon.expireA) : this.salon.expireA;
    await this.ctx.storage.setAlarm(cible);
  }
  // Avance chrono/revelation si l'echeance serveur est passee.
  async avancerTemps() {
    if (this.salon && tickPartie(this.salon)) {
      this.ecrire();
      this.diffuser();
    }
    await this.programmerAlarme();
  }
  diffuser() {
    for (const ws of this.ctx.getWebSockets()) {
      try {
        const { uid } = ws.deserializeAttachment() || {};
        ws.send(JSON.stringify({
          type: "etat",
          salon: vuePublique(this.salon, uid || "")
        }));
      } catch {
      }
    }
  }
  async fetch(requete) {
    const url = new URL(requete.url);
    if (url.pathname === "/init" && requete.method === "POST") {
      if (this.salon && Date.now() < this.salon.expireA)
        return json({ erreur: "code_pris" }, 409);
      const corps = await requete.json();
      this.salon = nouveauSalon(corps);
      const r = rejoindre(this.salon, corps.hote || {});
      if (r.erreur) return json(r, 400);
      this.ecrire();
      await this.programmerAlarme();
      return json({ salon: vuePublique(this.salon, (corps.hote || {}).id || "") });
    }
    if (!this.salon || Date.now() > this.salon.expireA)
      return json({ erreur: "salon_introuvable" }, 404);
    await this.avancerTemps();
    if (url.pathname === "/etat") return json({ salon: vuePublique(this.salon, url.searchParams.get("uid") || "") });
    if (url.pathname === "/ws") {
      if (requete.headers.get("upgrade") !== "websocket")
        return json({ erreur: "websocket_requis" }, 426);
      const paire = new WebSocketPair();
      const [client, serveur] = Object.values(paire);
      const uid = url.searchParams.get("uid");
      this.ctx.acceptWebSocket(serveur, [uid]);
      serveur.serializeAttachment({ uid, pseudo: url.searchParams.get("pseudo") || "" });
      serveur.send(JSON.stringify({ type: "etat", salon: vuePublique(this.salon, uid || "") }));
      return new Response(null, { status: 101, webSocket: client });
    }
    return json({ erreur: "introuvable" }, 404);
  }
  async webSocketMessage(ws, brut) {
    const { uid, pseudo } = ws.deserializeAttachment() || {};
    let msg;
    try {
      msg = JSON.parse(brut);
    } catch {
      return;
    }
    if (!this.salon || !uid) return;
    await this.avancerTemps();
    if (msg.type === "sync") {
      ws.send(JSON.stringify({ type: "etat", salon: vuePublique(this.salon, uid) }));
      return;
    }
    const aid = typeof msg.actionId === "string" ? msg.actionId : "";
    if (aid && msg.type !== "rejoindre" && actionDejaVue(this.salon, aid)) {
      ws.send(JSON.stringify({
        type: "accuse",
        actionId: aid,
        doublon: true,
        seq: this.salon.seq
      }));
      return;
    }
    if (msg.type === "lancer" && this.salon.jeuId === JEU_IMPOSTEUR && this.salon.joueurs.filter((j) => j.connecte).length < IMPOSTEUR_MIN) {
      ws.send(JSON.stringify({
        type: "erreur",
        erreur: "pas_assez_de_joueurs",
        actionId: msg.actionId || null,
        seq: this.salon.seq
      }));
      return;
    }
    let r;
    switch (msg.type) {
      case "rejoindre":
        r = rejoindre(this.salon, { id: uid, pseudo: msg.pseudo || pseudo, avatar: msg.avatar });
        break;
      case "pret":
        r = definirPret(this.salon, uid, msg.pret);
        break;
      case "equipe":
        r = changerEquipe(this.salon, uid, msg.equipe);
        break;
      case "lancer":
        r = lancer(this.salon, uid);
        break;
      case "expulser":
        r = expulser(this.salon, uid, msg.cibleId);
        break;
      case "partir":
        r = partir(this.salon, uid);
        break;
      case "repondre":
        r = repondre(this.salon, uid, { choix: msg.choix, actionId: msg.actionId });
        break;
      case "rejouer":
        r = this.salon.jeuId === JEU_IMPOSTEUR ? imposteurRejouer(this.salon, uid) : this.salon.jeuId === JEU_BRACKET ? bracketRejouer(this.salon, uid) : rejouer(this.salon, uid);
        break;
      // Imposteur Football (etape 5) : memes actions que Supabase.
      case "vu":
        r = imposteurVu(this.salon, uid);
        break;
      case "indice":
        r = imposteurIndice(this.salon, uid, msg.texte);
        break;
      case "ouvrir-vote":
        r = imposteurOuvrirVote(this.salon, uid);
        break;
      case "vote":
        r = imposteurVote(this.salon, uid, msg.cibleId);
        break;
      // Bracket debat (etape 5).
      case "voter-bracket":
        r = bracketVoter(this.salon, uid, msg.choix);
        break;
      case "forcer":
        r = this.salon.jeuId === JEU_BRACKET ? bracketForcer(this.salon, uid) : imposteurForcer(this.salon, uid);
        break;
      default:
        r = { erreur: "action_inconnue" };
    }
    if (r.erreur) {
      ws.send(JSON.stringify({
        type: "erreur",
        erreur: r.erreur,
        actionId: msg.actionId || null,
        seq: this.salon.seq
      }));
      if (msg.type === "rejoindre" && [
        "salon_plein",
        "partie_commencee",
        "pseudo_pris",
        "salon_expire",
        "identite_invalide"
      ].includes(r.erreur)) {
        try {
          ws.close(4003, r.erreur);
        } catch {
        }
      }
      return;
    }
    if (aid && msg.type !== "rejoindre") noterAction(this.salon, aid);
    if (r.doublon) {
      ws.send(JSON.stringify({
        type: "accuse",
        actionId: msg.actionId,
        doublon: true,
        seq: this.salon.seq
      }));
      return;
    }
    if (msg.type === "lancer") {
      if (this.salon.jeuId === JEU_PILOTE) demarrerPartie(this.salon);
      else if (this.salon.jeuId === JEU_IMPOSTEUR) demarrerImposteur(this.salon);
      else if (this.salon.jeuId === JEU_BRACKET) demarrerBracket(this.salon);
    }
    if (msg.type === "partir" || msg.type === "expulser") {
      verifierFinManche(this.salon);
      verifierAvanceImposteur(this.salon);
      verifierAvanceBracket(this.salon);
    }
    this.ecrire();
    this.diffuser();
    ws.send(JSON.stringify({
      type: "accuse",
      actionId: msg.actionId || null,
      seq: this.salon.seq
    }));
    await this.programmerAlarme();
    if (msg.type === "expulser") {
      for (const autre of this.ctx.getWebSockets(msg.cibleId)) {
        try {
          autre.send(JSON.stringify({ type: "expulse" }));
          autre.close(4001, "expulse");
        } catch {
        }
      }
    }
  }
  async webSocketError(ws) {
    await this.webSocketClose(ws);
  }
  async webSocketClose(ws) {
    const { uid } = ws.deserializeAttachment() || {};
    if (this.salon && uid && this.ctx.getWebSockets(uid).length <= 1) {
      deconnecter(this.salon, uid);
      verifierFinManche(this.salon);
      verifierAvanceImposteur(this.salon);
      verifierAvanceBracket(this.salon);
      this.ecrire();
      this.diffuser();
      await this.programmerAlarme();
    }
  }
  async alarm() {
    if (this.salon && Date.now() < this.salon.expireA) {
      await this.avancerTemps();
      return;
    }
    for (const ws of this.ctx.getWebSockets()) {
      try {
        ws.close(4002, "expire");
      } catch {
      }
    }
    this.salon = null;
    await this.ctx.storage.deleteAll();
  }
};
export {
  Salon,
  worker_default as default
};
//# sourceMappingURL=worker.js.map
