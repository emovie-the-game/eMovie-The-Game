'use strict';
/* eMovie — Progression XP v3.
   Un seul module décide de l'XP. Les jeux envoient un événement de fin
   de partie ; aucun objectif quotidien, aucune série de jours, aucun
   plafond par jour. Migration v2 -> v3 sauvegardée, une seule fois,
   sans descente de niveau. */
const QIDUEL_PROG = (() => {
  const UNIVERS = { football:{nom:'Le stade',icone:'⚽'}, culture:{nom:'Pop Culture',icone:'🍿'},
    connaissance:{nom:'Connaissance générale',icone:'🧠'}, esprit:{nom:'L’Esprit',icone:'🌀'}, soiree:{nom:'La soirée',icone:'🎉'} };
  const CONFIG_XP = { partie:20, victoire:15, egalite:5, decouverte:50,
    premiereReussite:25, sansFaute:10, comboParPalier:2, comboPlafond:20,
    difficulte:{ normal:1, expert:1.25, dieu:1.5, difficile:1.25 },
    succes:{ bronze:25, argent:50, or:100 } };
  const PLAFOND_JOUR = Infinity;
  const PLAFOND_PARTIE = 250;
  const nombre = (v, defaut = 0) => { const n = Number(v); return Number.isFinite(n) ? n : defaut; };
  const entier = (v, min, max, defaut = min) => Math.min(max, Math.max(min, Math.floor(nombre(v, defaut))));
  const objet = v => (v && typeof v === 'object' && !Array.isArray(v)) ? v : {};
  const tableau = v => Array.isArray(v) ? v : [];
  const chaine = (v, max = 200) => typeof v === 'string' ? v.slice(0, max) : '';
  const dateValide = v => { if (v == null || v === '' || typeof v === 'boolean') return null;
    const d = v instanceof Date ? new Date(v.getTime()) : new Date(v);
    return Number.isFinite(d.getTime()) ? d : null; };

  /* Courbe douce : n -> n+1 coûte 100 + 25*(n-1). Sans plafond. */
  const coutNiveau = n => 100 + 25 * (entier(n, 1, 1000000, 1) - 1);
  const seuil = n => { const k = entier(n, 1, 1000000, 1) - 1;
    return 100 * k + 12.5 * k * Math.max(0, k - 1); };
  function niveau(xp){ const x = Math.min(1e15, Math.max(0, nombre(xp)));
    const k = Math.floor((-87.5 + Math.sqrt(7656.25 + 50 * x)) / 25);
    return Math.max(1, k + 1); }
  /* Ancienne courbe, seulement pour prouver la migration sans descente. */
  function niveauAncien(xp){ const x = Math.min(1e12, Math.max(0, nombre(xp)));
    return Math.max(1, Math.floor((-75 + Math.sqrt(5625 + 100 * x)) / 50) + 1); }
  const RANGS = [[1,'Rookie','🌱'],[10,'Titulaire','⚽'],[20,'Capitaine','🎖️'],
    [30,'Mythe','🔥'],[40,'Légende','👑'],[50,'Immortel','💎'],[60,'Éternel','🌌'],
    [70,'Cosmique','☄️'],[80,'Absolu','♾️'],[90,'Dieu du jeu','✨']];
  function rang(niv){ const n = entier(niv, 1, 1000000, 1);
    const palier = n < 10 ? 1 : Math.floor(n / 10) * 10;
    const connu = RANGS.filter(r => r[0] <= palier).pop();
    if (palier <= 90) return { niveau:palier, nom:connu[1], embleme:connu[2],
      prochain:palier === 1 ? 10 : palier + 10 };
    return { niveau:palier, nom:'Dieu du jeu ' + (Math.floor((palier - 90) / 10) + 1),
      embleme:'✨', prochain:palier === 1 ? 10 : palier + 10 }; }
  const TITRES_NIVEAU = [[1,'Rookie'],[3,'Challenger'],[5,'Stratège'],[7,'Visionnaire'],
    [10,'Titulaire'],[14,'Maître du Quiz'],[20,'Capitaine'],[30,'Mythe'],[40,'Légende'],[50,'Immortel']];
  function titreNiveau(n){ const niv = entier(n, 1, 1000000, 1);
    if (niv >= 50) return rang(niv).nom;
    let t = TITRES_NIVEAU[0][1];
    TITRES_NIVEAU.forEach(([p, nom]) => { if (niv >= p) t = nom; }); return t; }
  function progressionNiveau(xpBrut){ const xp = Math.max(0, nombre(xpBrut));
    const n = niveau(xp), a = seuil(n), b = seuil(n + 1);
    return { niveau:n, titre:titreNiveau(n), rang:rang(n), xp,
      seuilActuel:a, seuilSuivant:b, manquant:Math.max(0, b - xp),
      pct:Math.min(100, Math.max(0, Math.round(100 * (xp - a) / Math.max(1, b - a)))) }; }
  const niveauUnivers = xp => niveau(xp);

  /* Récompense cosmétique à chaque niveau, sans plafond et sans
     avantage en match. Les noms tournent par famille. */
  const COSMETIQUES = [
    ['Avatar','🎭',['Éclat','Nova','Comète','Orbitale','Supernova','Aurore']],
    ['Cadre','🖼️',['Néon','Rouge vif','Or pur','Diamant','Galaxie','Halo']],
    ['Titre','🏷️',['Duelliste','Visionnaire','Stratège','Champion','Mythe','Immortel']],
    ['Célébration','🎉',['Étincelles','Confettis rouges','Halo néon','Pluie d’étoiles','Explosion douce','Couronne de lumière']],
    ['Bannière','🚩',['Arène','Stade de nuit','Cinéma rouge','Ciel étoilé','Néon city','Finale']],
  ];
  function recompenseNiveau(niv){ const n = entier(niv, 2, 1000000, 2);
    const famille = COSMETIQUES[(n - 2) % COSMETIQUES.length];
    const cycle = Math.floor((n - 2) / COSMETIQUES.length);
    const nom = famille[2][cycle % famille[2].length] +
      (cycle >= famille[2].length ? ' ' + (Math.floor(cycle / famille[2].length) + 1) : '');
    return { niveau:n, type:famille[0], icone:famille[1],
      nom:famille[0] + ' ' + nom }; }
  const RECOMPENSES_NIVEAU = {};
  for (let n = 2; n <= 80; n++) RECOMPENSES_NIVEAU[n] = recompenseNiveau(n).nom;

  function multiplicateurDifficulte(d){
    if (typeof d === 'number' && Number.isFinite(d)) return Math.min(1.5, Math.max(1, d));
    const cle = chaine(d, 30).toLowerCase();
    return CONFIG_XP.difficulte[cle] || 1; }
  /* Détail ligne par ligne : c'est ce que l'animation affiche. */
  function detailXP(ctxBrut){
    const ctx = objet(ctxBrut), lignes = [];
    if (ctx.abandonne || ctx.issue === 'abandon' || ctx.resultat === 'abandon')
      return { total:0, lignes };
    const issue = ctx.issue || ctx.resultat;
    lignes.push({ label:'Partie terminée', xp:CONFIG_XP.partie });
    if (issue === 'victoire') lignes.push({ label:'Victoire', xp:CONFIG_XP.victoire });
    if (issue === 'egalite') lignes.push({ label:'Égalité', xp:CONFIG_XP.egalite });
    if (ctx.sansFaute) lignes.push({ label:'Sans-faute', xp:CONFIG_XP.sansFaute });
    const combo = entier(ctx.combo, 0, 10000, 0);
    if (combo >= 3) lignes.push({ label:'Combo ×' + combo,
      xp:Math.min(CONFIG_XP.comboPlafond, (combo - 2) * CONFIG_XP.comboParPalier) });
    const sousTotal = lignes.reduce((a, l) => a + l.xp, 0);
    const mult = multiplicateurDifficulte(ctx.difficulte);
    if (mult > 1) lignes.push({ label:'Difficulté ×' + String(mult).replace('.', ','),
      xp:Math.round(sousTotal * (mult - 1)) });
    if (ctx.decouverte) lignes.push({ label:'Nouveau jeu découvert', xp:CONFIG_XP.decouverte });
    if (ctx.premiereReussite) lignes.push({ label:'Première réussite', xp:CONFIG_XP.premiereReussite });
    return { total:lignes.reduce((a, l) => a + l.xp, 0), lignes }; }
  const calculerXP = ctx => detailXP(ctx).total;

  /* Succès permanents à paliers bronze / argent / or. */
  const SUCCES = [
    ['parties','Joueur fidèle','🎮',[10,50,200],c=>c.parties,'parties'],
    ['victoires','Vainqueur','🏆',[5,25,100],c=>c.victoires,'victoires'],
    ['serie','En feu','🔥',[3,5,10],c=>c.meilleureSerie,'victoires de suite'],
    ['sans-faute','Précision','🎯',[1,5,15],c=>c.sansFaute,'sans-faute'],
    ['explorateur','Explorateur','🧭',[5,15,30],c=>Object.keys(c.parJeu).length,'jeux différents'],
    ['univers','Polyvalent','🌌',[2,4,5],c=>Object.values(c.parUnivers).filter(u=>u.parties>0).length,'univers'],
    ['niveau','Ascension','⭐',[5,10,25],(c,xp)=>niveau(xp),'niveaux'],
  ].map(([id,nom,icone,paliers,mesure,unite])=>({id,nom,icone,paliers,mesure,unite}));
  const PALIERS = ['bronze','argent','or'];
  const PALIER_NOM = { bronze:'Bronze', argent:'Argent', or:'Or' };
  const PALIER_ICONE = { bronze:'🥉', argent:'🥈', or:'🥇' };
  function succesEtat(compteurs, xpTotal){
    const c = reparerCompteurs(compteurs), xp = Math.max(0, nombre(xpTotal));
    return SUCCES.map(s => { const valeur = Math.max(0, nombre(s.mesure(c, xp)));
      const paliers = s.paliers.map((objectif, i) => ({ palier:PALIERS[i],
        nom:PALIER_NOM[PALIERS[i]], icone:PALIER_ICONE[PALIERS[i]], objectif,
        xp:CONFIG_XP.succes[PALIERS[i]], debloque:valeur >= objectif,
        cle:s.id + '-' + PALIERS[i] }));
      const prochain = paliers.find(p => !p.debloque) || null;
      return { ...s, valeur, paliers, prochain,
        pct:prochain ? Math.min(100, Math.round(100 * valeur / prochain.objectif)) : 100 }; }); }

  /* Anciens badges conservés pour les écrans qui les lisent encore. */
  const BADGES = [
    ['premiere-victoire','Première victoire','🏆','performance','commun','Gagner 1 partie',s=>s.victoires>=1],
    ['dix-victoires','Dix victoires','🔟','performance','rare','Gagner 10 parties',s=>s.victoires>=10],
    ['cent-parties','Cent parties','💯','progression','epique','Jouer 100 parties',s=>s.parties>=100],
    ['serie-5','Série de cinq','🔥','performance','rare','5 victoires de suite',s=>s.meilleureSerie>=5],
    ['expert-football','Expert football','⚽','collection','rare','10 parties football',s=>(s.parUnivers.football||0)>=10],
    ['culture-pop','Culture pop confirmée','🧠','collection','rare','10 parties Pop Culture',s=>((s.parUnivers.culture||0)+(s.parUnivers.anime||0)+(s.parUnivers.cinema||0))>=10],
    ['champion-bluff','Champion du bluff','🎭','competition','epique','Gagner L’imposteur',(s,h)=>h.some(x=>x.jeuId==='imposteur'&&x.issue==='victoire')],
    ['stratege','Stratège','🧠','competition','rare','Gagner Meilleur trio',(s,h)=>h.some(x=>x.jeuId==='meilleur-trio'&&x.issue==='victoire')],
    ['polyvalent','Joueur polyvalent','🌌','collection','rare','Jouer au Stade et en Pop Culture',s=>(s.parUnivers.football||0)>0&&((s.parUnivers.culture||0)+(s.parUnivers.anime||0)+(s.parUnivers.cinema||0))>0],
    ['invincible','Invincible','🛡️','performance','legendaire','10 victoires de suite',s=>s.meilleureSerie>=10],
    ['explorateur','Explorateur','🧭','progression','commun','Tester 3 jeux différents',s=>Object.keys(s.parJeu).length>=3],
    ['niveau-5','Niveau 5','👑','progression','rare','Atteindre le niveau 5',s=>s.niveau>=5],
    ['premier-duel','Premier duel','⚔️','social','commun','Jouer 1 partie',s=>s.parties>=1],
    ['social','Âme sociale','👥','social','rare','Jouer avec 5 adversaires différents',(s,h)=>new Set(h.map(x=>x.id)).size>=5&&s.parties>=5],
    ['evenement','Participant événement','🎉','evenements','epique','Terminer une mission spéciale',(s,h,e)=>!!(e&&e.missionsSpeciales>=1)],
  ].map(([id,nom,icone,categorie,rarete,condition,test])=>({id,nom,icone,categorie,rarete,condition,test}));
  function statsSaines(stats){ const s = objet(stats);
    return { ...s, parties:Math.max(0, nombre(s.parties)), victoires:Math.max(0, nombre(s.victoires)),
      meilleureSerie:Math.max(0, nombre(s.meilleureSerie)), niveau:entier(s.niveau, 1, 1000000, 1),
      parUnivers:objet(s.parUnivers), parJeu:objet(s.parJeu) }; }
  const historiqueSain = h => tableau(h).filter(x => x && typeof x === 'object');
  function badges(stats, historique = [], extra = {}){
    return BADGES.filter(b => b.test(statsSaines(stats), historiqueSain(historique), objet(extra))); }
  const TITRES = [
    ['stratege','Le Stratège','Atteindre le niveau 5',s=>s.niveau>=5],
    ['visionnaire','Le Visionnaire','Atteindre le niveau 7',s=>s.niveau>=7],
    ['connaisseur','Le Connaisseur','Jouer 25 parties',s=>s.parties>=25],
    ['detectif','Le Détective','Gagner L’imposteur',(s,h)=>h.some(x=>x.jeuId==='imposteur'&&x.issue==='victoire')],
    ['champion','Le Champion','Gagner 10 parties',s=>s.victoires>=10],
    ['collectionneur','Le Collectionneur','Débloquer 6 badges',(s,h,e)=>(e.badges||0)>=6],
    ['maitre-quiz','Le Maître du Quiz','Atteindre le niveau 10',s=>s.niveau>=10],
  ].map(([id,nom,condition,test])=>({id,nom,condition,test}));
  function titres(stats, historique = [], extra = {}){
    const s = statsSaines(stats), h = historiqueSain(historique), e = objet(extra);
    return TITRES.map(t => ({...t, debloque:!!t.test(s, h, e)})); }

  /* Missions : retirées comme source d'XP (prompt XP v3). */
  const MISSIONS = [];
  const missions = () => [];
  const jourCle = d => { const x = dateValide(d); return x ? x.toISOString().slice(0, 10) : ''; };
  function semaineCle(d){ const src = dateValide(d); if (!src) return '';
    const x = new Date(Date.UTC(src.getUTCFullYear(), src.getUTCMonth(), src.getUTCDate()));
    const j = (x.getUTCDay() + 6) % 7; x.setUTCDate(x.getUTCDate() - j); return 'S' + jourCle(x); }
  const reclamerMissions = () => ({ xp:0, nouvelles:[] });

  const universCle = u => (u==='anime'||u==='cinema'||u==='musique'||u==='pop') ? 'culture'
    : (u==='stade' ? 'football' : (UNIVERS[u] ? u : 'football'));
  function xpUnivers(historique = []){ const u = { football:0, culture:0,
      connaissance:0, esprit:0, soiree:0 };
    historiqueSain(historique).forEach(h => { u[universCle(h.univers)] += Math.max(0, nombre(h.xp)); });
    return u; }

  const compteurJeuVide = () => ({ parties:0, victoires:0, serie:0,
    meilleureSerie:0, sansFaute:0, meilleurScore:0 });
  const compteurUniversVide = () => ({ parties:0, victoires:0, xp:0 });
  function compteursVides(){ return { version:3, migre:false, parties:0,
    victoires:0, defaites:0, egalites:0, sansFaute:0, dureeMs:0,
    xpParties:0, xpSucces:0, ajustementMigration:0, serieActuelle:0,
    meilleureSerie:0, parJeu:{}, parUnivers:{}, evenements:[],
    succesReclames:[], xpJour:{ date:'', xp:0 } }; }
  function reparerCompteurs(brut){
    const c = objet(brut), base = compteursVides();
    const parJeu = {}; Object.entries(objet(c.parJeu)).slice(0, 2000).forEach(([id, v]) => {
      const j = objet(v); parJeu[String(id).slice(0, 80)] = {
        parties:entier(j.parties,0,1e9,0), victoires:entier(j.victoires,0,1e9,0),
        serie:entier(j.serie,0,1e9,0), meilleureSerie:entier(j.meilleureSerie,0,1e9,0),
        sansFaute:entier(j.sansFaute,0,1e9,0),
        meilleurScore:Math.max(0, nombre(j.meilleurScore)) }; });
    const parUnivers = {}; Object.keys(UNIVERS).forEach(u => {
      const v = objet(objet(c.parUnivers)[u]);
      parUnivers[u] = { parties:entier(v.parties,0,1e9,0),
        victoires:entier(v.victoires,0,1e9,0), xp:Math.max(0, nombre(v.xp)) }; });
    return { ...base, migre:!!c.migre,
      parties:entier(c.parties,0,1e9,0), victoires:entier(c.victoires,0,1e9,0),
      defaites:entier(c.defaites,0,1e9,0), egalites:entier(c.egalites,0,1e9,0),
      sansFaute:entier(c.sansFaute,0,1e9,0), dureeMs:Math.max(0, nombre(c.dureeMs)),
      xpParties:Math.max(0, nombre(c.xpParties)),
      xpSucces:Math.max(0, nombre(c.xpSucces)),
      ajustementMigration:Math.max(0, nombre(c.ajustementMigration)),
      serieActuelle:entier(c.serieActuelle,0,1e9,0),
      meilleureSerie:entier(c.meilleureSerie,0,1e9,0),
      parJeu, parUnivers,
      evenements:[...new Set(tableau(c.evenements)
        .filter(x => typeof x === 'string' && x).map(x => x.slice(0, 120)))].slice(-5000),
      succesReclames:[...new Set(tableau(c.succesReclames)
        .filter(x => typeof x === 'string' && x).map(x => x.slice(0, 80)))].slice(0, 500),
      xpJour:{ date:chaine(objet(c.xpJour).date, 10),
        xp:Math.max(0, nombre(objet(c.xpJour).xp)) } }; }
  const xpTotalCompteurs = c => { const r = reparerCompteurs(c);
    return r.xpParties + r.xpSucces + r.ajustementMigration; };

  function appliquerEvenement(compteurs, evBrut, options = {}){
    const c = compteurs, ev = objet(evBrut);
    const id = chaine(ev.id, 120), jeu = chaine(ev.jeu || ev.jeuId, 80);
    if (!id || !jeu) return { compte:false, raison:'événement incomplet', xp:0, lignes:[] };
    if (c.evenements.includes(id)) return { compte:false, raison:'déjà compté', xp:0, lignes:[] };
    if (ev.abandonne || ev.resultat === 'abandon' || ev.issue === 'abandon')
      return { compte:false, raison:'partie abandonnée', xp:0, lignes:[] };
    const resultat = ['victoire','defaite','egalite'].includes(ev.resultat || ev.issue)
      ? (ev.resultat || ev.issue) : 'defaite';
    const univers = universCle(ev.univers);
    const xpAvant = xpTotalCompteurs(c);
    const decouverte = !c.parJeu[jeu];
    const premiereReussite = resultat === 'victoire' &&
      !(c.parJeu[jeu] && c.parJeu[jeu].victoires > 0);
    let detail;
    if (options.migration || ev.xpFourni != null) {
      const xp = Math.max(0, Math.min(100000, nombre(ev.xpFourni)));
      detail = { total:xp, lignes:xp ? [{ label:'XP conservée', xp }] : [] };
    } else {
      detail = detailXP({ issue:resultat, decouverte, premiereReussite,
        sansFaute:!!ev.sansFaute, combo:ev.combo, difficulte:ev.difficulte });
    }
    const xpPartie = detail.total;
    c.evenements.push(id); if (c.evenements.length > 5000)
      c.evenements = c.evenements.slice(-5000);
    c.parties++; c.xpParties += xpPartie;
    c.dureeMs += Math.max(0, nombre(ev.dureeMs));
    if (ev.sansFaute) c.sansFaute++;
    if (resultat === 'victoire') { c.victoires++; c.serieActuelle++; }
    else if (resultat === 'egalite') { c.egalites++; }
    else { c.defaites++; c.serieActuelle = 0; }
    c.meilleureSerie = Math.max(c.meilleureSerie, c.serieActuelle);
    const pj = c.parJeu[jeu] || (c.parJeu[jeu] = compteurJeuVide());
    pj.parties++; pj.meilleurScore = Math.max(pj.meilleurScore, Math.max(0, nombre(ev.score)));
    if (resultat === 'victoire') { pj.victoires++; pj.serie++; }
    else if (resultat === 'defaite') pj.serie = 0;
    pj.meilleureSerie = Math.max(pj.meilleureSerie, pj.serie);
    if (ev.sansFaute) pj.sansFaute++;
    const pu = c.parUnivers[univers] || (c.parUnivers[univers] = compteurUniversVide());
    pu.parties++; pu.xp += xpPartie; if (resultat === 'victoire') pu.victoires++;

    /* Succès : chaque palier crédité une seule fois. */
    const lignes = [...detail.lignes], succesNouveaux = [];
    let xpSucces = 0;
    if (!options.migration) {
      succesEtat(c, xpTotalCompteurs(c)).forEach(s => s.paliers.forEach(p => {
        if (p.debloque && !c.succesReclames.includes(p.cle)) {
          c.succesReclames.push(p.cle); xpSucces += p.xp;
          const gain = { id:p.cle, nom:s.nom, palier:p.nom, icone:p.icone, xp:p.xp };
          succesNouveaux.push(gain);
          lignes.push({ label:'Succès ' + s.nom + ' · ' + p.nom, xp:p.xp });
        } }));
      c.xpSucces += xpSucces;
    }
    const xpApres = xpTotalCompteurs(c);
    return { compte:true, xp:xpPartie + xpSucces, xpPartie, xpSucces,
      lignes, succes:succesNouveaux, decouverte, premiereReussite,
      univers, jeu, resultat, xpAvant, xpApres, xpTotal:xpApres,
      niveauAvant:niveau(xpAvant), niveauApres:niveau(xpApres),
      rangAvant:rang(niveau(xpAvant)), rangApres:rang(niveau(xpApres)) }; }

  function migrerCompteurs(compteurs, historique){
    const c = reparerCompteurs(compteurs);
    if (c.migre) return c;
    [...historiqueSain(historique)].reverse().forEach(h => {
      appliquerEvenement(c, { id:h.id, jeu:h.jeuId, univers:h.univers,
        resultat:h.issue, score:h.score, dureeMs:h.dureeMs,
        sansFaute:!!(h.sansFaute || (h.details && h.details.sansFaute)),
        xpFourni:Math.max(0, nombre(h.xp)), date:h.date }, { migration:true }); });
    c.migre = true; return c; }

  function etatInitial(){ return { version:3, actif:true, titreEquipe:'',
    missionsReclamees:[], actions:{ invitations:0 }, journalXP:[],
    compteurs:compteursVides(),
    preferences:{ celebrations:true, son:true, vibration:true },
    migrationV3:{ faite:false } }; }
  function reparerEtat(brut){
    const e = objet(brut), base = etatInitial();
    const journalXP = tableau(e.journalXP)
      .filter(j => j && typeof j === 'object' && Number.isFinite(Number(j.xp)))
      .map(j => ({ ...j, date:dateValide(j.date) ? new Date(j.date).toISOString() : new Date(0).toISOString(),
        xp:Math.max(-100000, Math.min(100000, Number(j.xp))), raison:chaine(j.raison, 80) }))
      .slice(0, 2000);
    const compteurs = reparerCompteurs(e.compteurs);
    /* Ancien journal bonus (missions/badges) : converti en ajustement
       de migration, jamais recompté ensuite. */
    if (nombre(e.version) < 3 && !compteurs.ajustementMigration) {
      compteurs.ajustementMigration = Math.max(0,
        journalXP.reduce((a, j) => a + j.xp, 0));
    }
    const prefs = objet(e.preferences);
    return { ...base, ...e, version:3, actif:e.actif !== false,
      compteurs, journalXP,
      titreEquipe:chaine(e.titreEquipe, 60),
      missionsReclamees:[...new Set(tableau(e.missionsReclamees)
        .filter(x => typeof x === 'string' && x).map(x => x.slice(0, 120)))].slice(0, 2000),
      actions:{ ...base.actions, ...objet(e.actions),
        invitations:entier(objet(e.actions).invitations, 0, 1000000, 0) },
      preferences:{ celebrations:prefs.celebrations !== false,
        son:prefs.son !== false, vibration:prefs.vibration !== false },
      migrationV3:objet(e.migrationV3) }; }
  function restaurer(json){
    try { const e = JSON.parse(json);
      return (e && typeof e === 'object' && !Array.isArray(e)) ? reparerEtat(e) : etatInitial();
    } catch { return etatInitial(); } }
  /* XP bonus historique, pour les anciens lecteurs. */
  function xpBonus(etat){ const c = reparerCompteurs(objet(etat).compteurs);
    return c.ajustementMigration + c.xpSucces; }

  /* Migration v3 pure et testable : conserve le total numérique,
     donc le niveau ne peut pas descendre avec la courbe plus douce.
     Les succès déjà atteints sont marqués réclamés (pas de pluie
     rétroactive), les suivants paieront normalement. */
  function migrerV3(etatBrut, historique = []){
    const etat = reparerEtat(etatBrut);
    if (etat.migrationV3 && etat.migrationV3.faite) return etat;
    etat.compteurs = migrerCompteurs(etat.compteurs, historique);
    const xpHistorique = historiqueSain(historique)
      .reduce((a, h) => a + Math.max(0, nombre(h.xp)), 0);
    const xpAvant = Math.max(xpTotalCompteurs(etat.compteurs), xpHistorique);
    if (xpTotalCompteurs(etat.compteurs) < xpAvant) {
      etat.compteurs.ajustementMigration +=
        xpAvant - xpTotalCompteurs(etat.compteurs);
    }
    const xpApres = xpTotalCompteurs(etat.compteurs);
    succesEtat(etat.compteurs, xpApres).forEach(s => s.paliers.forEach(p => {
      if (p.debloque && !etat.compteurs.succesReclames.includes(p.cle))
        etat.compteurs.succesReclames.push(p.cle); }));
    etat.migrationV3 = { faite:true, date:new Date().toISOString(),
      xpAvant, niveauAvant:niveauAncien(xpAvant),
      xpApres, niveauApres:niveau(xpApres) };
    return etat; }

  const api = { UNIVERS, CONFIG_XP, coutNiveau, seuil, niveau, niveauAncien,
    rang, titreNiveau, progressionNiveau, niveauUnivers, detailXP, calculerXP,
    SUCCES, succesEtat, recompenseNiveau, BADGES, badges, TITRES, titres,
    MISSIONS, missions, jourCle, semaineCle, RECOMPENSES_NIVEAU,
    etatInitial, reparerEtat, restaurer, reclamerMissions, xpBonus, xpUnivers,
    universCle, compteursVides, reparerCompteurs, migrerCompteurs,
    appliquerEvenement, xpTotalCompteurs, migrerV3,
    PLAFOND_JOUR, PLAFOND_PARTIE };
  if (typeof document === 'undefined') return api;

  /* ---------- UI navigateur ---------- */
  const $ = s => document.querySelector(s);
  const esc = s => String(s ?? '').replace(/[&<>"]/g,
    c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
  const CLE = 'qiduel-progression-v1';
  let brut = null; try { brut = localStorage.getItem(CLE); } catch {}
  let etat = restaurer(brut || 'null');
  try { const lu = JSON.parse(brut || 'null');
    if (brut && (!lu || typeof lu !== 'object' || Array.isArray(lu)))
      localStorage.setItem(CLE + ':quarantaine', brut);
    /* Sauvegarde avant migration v3, une seule fois. */
    if (brut && lu && typeof lu === 'object' && nombre(lu.version) < 3 &&
        !localStorage.getItem(CLE + ':avant-v3'))
      localStorage.setItem(CLE + ':avant-v3', brut);
  } catch { try { if (brut) localStorage.setItem(CLE + ':quarantaine', brut); } catch {} }
  const sauver = () => { try { localStorage.setItem(CLE, JSON.stringify(etat)); return true; }
    catch { return false; } };
  function assurerMigration(historique){
    try {
      if (!etat.migrationV3 || !etat.migrationV3.faite) {
        etat = migrerV3(etat, historique || []); sauver();
      } else if (!etat.compteurs || !etat.compteurs.migre) {
        etat.compteurs = migrerCompteurs(etat.compteurs, historique || []); sauver();
      }
    } catch { /* la progression ne doit jamais bloquer le jeu */ }
    return etat.compteurs || compteursVides(); }
  function xpTotal(){
    const hist = window.QIDUEL_SOCIAL
      ? tableau(window.QIDUEL_SOCIAL.etat().historique) : [];
    return xpTotalCompteurs(assurerMigration(hist)); }
  function contexte(){
    const S = window.QIDUEL_SOCIAL;
    const socBrut = S ? S.etat() : null;
    const soc = { historique:tableau(socBrut && socBrut.historique),
      profil:objet(socBrut && socBrut.profil) };
    const compteurs = assurerMigration(soc.historique);
    const total = xpTotalCompteurs(compteurs);
    const st = { parties:compteurs.parties, victoires:compteurs.victoires,
      defaites:compteurs.defaites, egalites:compteurs.egalites,
      meilleureSerie:compteurs.meilleureSerie, serieActuelle:compteurs.serieActuelle,
      sansFaute:compteurs.sansFaute, dureeMs:compteurs.dureeMs,
      xp:total, niveau:niveau(total), parJeu:{}, parUnivers:{} };
    Object.entries(compteurs.parJeu).forEach(([id, j]) => { st.parJeu[id] = j.parties; });
    Object.entries(compteurs.parUnivers).forEach(([u, v]) => { st.parUnivers[u] = v.parties; });
    st.tauxVictoire = st.parties ? Math.round(100 * st.victoires / st.parties) : 0;
    const bd = badges(st, soc.historique,
      { missionsSpeciales:etat.missionsReclamees.filter(c => c.startsWith('spec-')).length });
    return { soc, st, xpTotal:total, bd, compteurs,
      succes:succesEtat(compteurs, total) }; }
  function apresResultat(){
    const { xpTotal:total } = contexte();
    return { xpTotal:total, missions:[] }; }

  function ouvrirProgression(){
    let f = $('#feuille-progression');
    if (!f) { f = document.createElement('section');
      f.className = 'feuille feuille-large'; f.id = 'feuille-progression';
      f.setAttribute('aria-labelledby', 't-progression'); document.body.appendChild(f); }
    const { soc, st, xpTotal:total, bd, compteurs, succes } = contexte();
    const p = progressionNiveau(total), r = p.rang;
    const xu = {}; Object.keys(UNIVERS).forEach(u => {
      xu[u] = (compteurs.parUnivers[u] || {}).xp || 0; });
    const tt = titres(st, soc.historique, { badges:bd.length });
    const avatars = tableau(window.QIDUEL_SOCIAL && window.QIDUEL_SOCIAL.AVATARS)
      .filter(a => a && typeof a === 'object');
    const cadres = tableau(window.QIDUEL_SOCIAL && window.QIDUEL_SOCIAL.CADRES)
      .filter(c => c && typeof c === 'object');
    const filtre = f.dataset.filtre || 'tout';
    const inv = [
      ...bd.map(b => ({ type:'badges', icone:b.icone, nom:b.nom, detail:b.categorie + ' · ' + b.rarete, ok:true })),
      ...BADGES.filter(b => !bd.some(x => x.id === b.id)).map(b => ({ type:'badges', icone:'🔒', nom:b.nom, detail:b.condition, ok:false })),
      ...tt.map(t => ({ type:'titres', icone:'🏷️', nom:t.nom, detail:t.debloque ? (etat.titreEquipe === t.id ? 'Équipé' : 'Débloqué') : t.condition, ok:t.debloque, titreId:t.id })),
      ...avatars.map(a => ({ type:'avatars', icone:a.icone, nom:a.nom, detail:a.categorie + ' · ' + a.rarete + (p.niveau >= a.niveau ? '' : ' · niveau ' + a.niveau), ok:p.niveau >= a.niveau })),
      ...cadres.map(c => ({ type:'cadres', icone:'🖼️', nom:'Cadre ' + c.nom, detail:p.niveau >= c.niveau ? 'Disponible' : 'Niveau ' + c.niveau, ok:p.niveau >= c.niveau })),
      ...[2,3,4,5,6,7,8,9,10,15,20,25,30,40,50].map(n => {
        const rec = recompenseNiveau(n);
        return { type:'recompenses', icone:rec.icone, nom:rec.nom,
          detail:p.niveau >= n ? 'Débloquée' : 'Niveau ' + n, ok:p.niveau >= n }; }),
    ].filter(x => filtre === 'tout' || x.type === filtre);
    const debutChemin = Math.max(1, p.niveau - 2);
    const chemin = [];
    for (let n = debutChemin; n < debutChemin + 9; n++) chemin.push(n);
    const prochaines = [1,2,3].map(i => recompenseNiveau(p.niveau + i));
    const mins = Math.round((st.dureeMs || 0) / 60000);
    f.innerHTML = `<h2 id="t-progression">⭐ Progression</h2>
      <div class="prog-hero prog-hero-v3">
        <div class="prog-embleme" aria-hidden="true">${r.embleme}</div>
        <div class="prog-hero-texte">
          <span class="prog-rang">${esc(r.nom)} · rang dès le niveau ${r.niveau}</span>
          <b>Niveau ${p.niveau} · ${esc(p.titre)}</b>
          <span>${total.toLocaleString('fr-FR')} XP au total · encore ${p.manquant} XP pour le niveau ${p.niveau + 1}</span>
        </div>
        <div class="prog-barre" role="progressbar" aria-label="Progression vers le niveau ${p.niveau + 1}" aria-valuenow="${p.pct}" aria-valuemin="0" aria-valuemax="100"><i style="width:${p.pct}%"></i></div>
        <small>🎁 Niveau ${p.niveau + 1} : ${esc(recompenseNiveau(p.niveau + 1).nom)}</small>
      </div>
      <h3>🗺️ Chemin des niveaux</h3>
      <div class="prog-chemin" aria-label="Chemin des niveaux">${chemin.map(n => {
        const rec = recompenseNiveau(Math.max(2, n));
        const etatNiv = n < p.niveau ? 'fait' : n === p.niveau ? 'actuel' : 'verrouille';
        return `<div class="prog-etape ${etatNiv}"><span>${n < p.niveau ? '✓' : n === p.niveau ? r.embleme : '🔒'}</span><b>${n}</b><small>${n === 1 ? 'Départ' : esc(rec.nom)}</small></div>`;
      }).join('')}</div>
      <h3>🎁 Prochaines récompenses</h3>
      <div class="prog-recompenses">${prochaines.map(rec =>
        `<div><span>${rec.icone}</span><b>${esc(rec.nom)}</b><small>Niveau ${rec.niveau} · encore ${Math.max(0, seuil(rec.niveau) - total)} XP</small></div>`).join('')}</div>
      <h3>🏅 Succès</h3>
      <div class="prog-succes">${succes.map(s => `<article class="prog-succes-carte">
        <div class="prog-succes-tete"><span>${s.icone}</span><div><b>${esc(s.nom)}</b><small>${s.valeur} ${esc(s.unite)}${s.prochain ? ' · prochain palier ' + s.prochain.objectif : ' · terminé'}</small></div>
        <span class="prog-paliers">${s.paliers.map(pa =>
          `<i class="${pa.debloque ? 'ok' : ''}" title="${pa.nom} · ${pa.objectif}">${pa.icone}</i>`).join('')}</span></div>
        <div class="prog-barre petite" role="progressbar" aria-valuenow="${s.pct}" aria-valuemin="0" aria-valuemax="100"><i style="width:${s.pct}%"></i></div>
      </article>`).join('')}</div>
      <h3>📊 Statistiques</h3>
      <div class="profil-stats">${[['Parties',st.parties],['Victoires',st.victoires],
        ['Taux victoire',st.tauxVictoire + ' %'],['Meilleure série',st.meilleureSerie],
        ['Sans-faute',st.sansFaute],['Temps de jeu',mins + ' min']]
        .map(x => `<div><b>${x[1]}</b><span>${x[0]}</span></div>`).join('')}</div>
      <h3>Univers</h3><div class="profil-stats">${Object.entries(UNIVERS).map(([id, u]) =>
        `<div><b>${u.icone} Niv. ${niveauUnivers(xu[id])}</b><span>${u.nom} · ${xu[id]} XP</span></div>`).join('')}</div>
      <h3>Collection & inventaire</h3>
      <div class="chips">${['tout','badges','titres','avatars','cadres','recompenses'].map(x =>
        `<button type="button" class="chip" data-filtre-inv="${x}" ${filtre === x ? 'aria-current="true"' : ''}>${x}</button>`).join('')}</div>
      <div class="avatar-galerie">${inv.map(x => `<button type="button" ${x.titreId && x.ok ? `data-equiper-titre="${esc(x.titreId)}"` : 'disabled'} class="${x.ok ? 'choisi' : ''}"><span>${esc(x.icone)}</span><b>${esc(x.nom)}</b><small>${esc(x.detail)}</small></button>`).join('')}</div>
      <section class="compte-carte prog-sync">
        <div class="compte-haut"><h3>☁️ Progression synchronisée</h3><span class="compte-etat ${window.EMOVIE_COMPTE?.etat().snapshot?'ok':'invite'}">${window.EMOVIE_COMPTE?.etat().snapshot?'À jour':'Sur cet appareil'}</span></div>
        <p>Ta progression se synchronise avec ton compte quand tu es en ligne. Hors ligne, elle est gardée sur cet appareil puis envoyée dès le retour du réseau${window.EMOVIE_COMPTE&&window.EMOVIE_COMPTE.fileProgression().length?' · '+window.EMOVIE_COMPTE.fileProgression().length+' résultat(s) en attente d’envoi':''}.</p>
        <p class="salon-note">XP permanente, sans plafond par jour et sans objectif quotidien. Récompenses cosmétiques seulement, aucun avantage en match.</p>
        <div class="prog-reglages">
          <label><input type="checkbox" data-pref-prog="celebrations" ${etat.preferences.celebrations?'checked':''}> Célébrations XP</label>
          <label><input type="checkbox" data-pref-prog="son" ${etat.preferences.son?'checked':''}> Sons de progression</label>
          <label><input type="checkbox" data-pref-prog="vibration" ${etat.preferences.vibration?'checked':''}> Vibration de progression</label>
        </div>
        <button class="btn-partie" type="button" data-sync-progression>🔄 Synchroniser ma progression</button>
        <button class="btn-partie secondaire" type="button" data-basculer-progression>${etat.actif !== false ? '⏸️ Mettre la progression en pause' : '▶️ Réactiver la progression'}</button>
      </section>
      <button class="fermer" type="button" data-fermer-progression>Fermer</button>`;
    if (window.ouvrirFeuille) window.ouvrirFeuille('feuille-progression');
    else { f.classList.add('ouvert'); $('#fond')?.classList.add('ouvert'); }
    f.querySelector('[data-fermer-progression]').onclick = () => {
      f.classList.remove('ouvert'); $('#fond')?.classList.remove('ouvert'); };
    f.querySelector('[data-sync-progression]').onclick = async (e) => {
      const b = e.currentTarget; if (b.disabled) return; b.disabled = true;
      try {
        const C = window.EMOVIE_COMPTE;
        if (!C) { window.toast?.('Synchronisation bientôt disponible'); return; }
        const rp = await C.synchroniserProgression();
        const r2 = await C.synchroniser({ force:true });
        window.toast?.(r2.ok && rp.ok ? 'Progression synchronisée' : (rp.ok ? r2.message : rp.message));
        ouvrirProgression();
      } finally { b.disabled = false; } };
    f.querySelector('[data-basculer-progression]').onclick = () => {
      definirActif(etat.actif === false); ouvrirProgression();
      window.toast?.(etat.actif ? 'Progression réactivée' : 'Progression en pause : le jeu continue normalement'); };
    f.querySelectorAll('[data-pref-prog]').forEach(c => c.onchange = () => {
      etat.preferences[c.dataset.prefProg] = c.checked; sauver(); });
    f.querySelectorAll('[data-filtre-inv]').forEach(b => b.onclick = () => {
      f.dataset.filtre = b.dataset.filtreInv; ouvrirProgression(); });
    f.querySelectorAll('[data-equiper-titre]').forEach(b => b.onclick = () => {
      etat.titreEquipe = etat.titreEquipe === b.dataset.equiperTitre ? '' : b.dataset.equiperTitre;
      sauver(); ouvrirProgression();
      window.toast?.(etat.titreEquipe ? 'Titre équipé sur ton profil' : 'Titre retiré'); });
  }

  /* ---------- Célébration XP ---------- */
  const fileCelebrations = [];
  let celebrationEnCours = false;
  const animationsReduites = () =>
    document.documentElement.dataset.animations === 'reduites' ||
    (window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches);
  function afficherCelebration(res){
    if (!res || !res.compte || !(res.xp > 0) || !etat.preferences.celebrations) return;
    fileCelebrations.push(res);
    if (!celebrationEnCours) celebrationSuivante(); }
  function celebrationSuivante(){
    const res = fileCelebrations.shift();
    if (!res) { celebrationEnCours = false; return; }
    celebrationEnCours = true;
    const reduit = animationsReduites();
    const avant = progressionNiveau(res.xpAvant), apres = progressionNiveau(res.xpApres);
    const monteNiveau = res.niveauApres > res.niveauAvant;
    const monteRang = res.rangApres.niveau > res.rangAvant.niveau;
    const recompenses = [];
    for (let n = res.niveauAvant + 1; n <= res.niveauApres && recompenses.length < 4; n++)
      recompenses.push(recompenseNiveau(n));
    const el = document.createElement('div');
    el.className = 'xp-celebration' + (monteRang ? ' rang' : monteNiveau ? ' niveau' : '');
    el.setAttribute('role', 'dialog'); el.setAttribute('aria-live', 'polite');
    el.setAttribute('aria-label', 'XP gagnée : ' + res.xp);
    el.innerHTML = `<div class="xp-carte">
      ${monteNiveau && !reduit ? '<div class="xp-confettis" aria-hidden="true">' +
        Array.from({length:24}, (_, i) => `<i style="--i:${i}"></i>`).join('') + '</div>' : ''}
      <div class="xp-vol" aria-hidden="true">${res.lignes.slice(0, 6).map(l =>
        `<span>+${l.xp} XP</span>`).join('')}</div>
      <div class="xp-embleme">${apres.rang.embleme}</div>
      <p class="xp-titre">${monteRang ? 'Nouveau rang : ' + esc(apres.rang.nom) + ' !'
        : monteNiveau ? 'Niveau ' + apres.niveau + ' atteint !' : 'XP gagnée'}</p>
      <p class="xp-compteur">+<b data-xp-compteur>0</b> XP</p>
      <ul class="xp-lignes">${res.lignes.map(l =>
        `<li><span>${esc(l.label)}</span><b>+${l.xp} XP</b></li>`).join('')}</ul>
      ${recompenses.length ? `<p class="xp-recompense">🎁 ${recompenses.map(r =>
        esc(r.nom)).join(' · ')}</p>` : ''}
      <div class="prog-barre xp-barre" role="progressbar" aria-valuenow="${apres.pct}" aria-valuemin="0" aria-valuemax="100"><i style="width:${reduit ? apres.pct : avant.pct}%"></i></div>
      <p class="xp-total">Niveau ${apres.niveau} · ${res.xpApres.toLocaleString('fr-FR')} XP · encore ${apres.manquant} XP</p>
      <button type="button" class="btn btn-creer xp-continuer">Continuer</button>
    </div>`;
    document.body.appendChild(el);
    const compteur = el.querySelector('[data-xp-compteur]');
    const barre = el.querySelector('.xp-barre i');
    const lignes = [...el.querySelectorAll('.xp-lignes li')];
    let fini = false, minuteur = null, raf = null;
    const terminerAnimation = () => {
      if (fini) return; fini = true;
      if (raf) cancelAnimationFrame(raf);
      compteur.textContent = res.xp;
      lignes.forEach(l => l.classList.add('visible'));
      el.classList.add('finale');
      requestAnimationFrame(() => { barre.style.width = apres.pct + '%'; }); };
    const fermer = () => {
      if (minuteur) clearTimeout(minuteur);
      el.remove(); celebrationEnCours = false; celebrationSuivante(); };
    el.addEventListener('click', e => {
      if (e.target.closest('.xp-continuer') || fini) fermer();
      else terminerAnimation(); });
    try {
      if (etat.preferences.son) window.EMOVIE_AUDIO?.evenement(
        monteRang ? 'grandeVictoire' : monteNiveau ? 'recompense' : 'bonus',
        { id:'xp-' + res.xpApres + '-' + res.xp });
      if (etat.preferences.vibration &&
          localStorage.getItem('qiduel-vibration') !== 'non' && navigator.vibrate)
        navigator.vibrate(monteRang ? [30, 40, 30, 40, 60] : monteNiveau ? [25, 40, 45] : 12);
    } catch {}
    if (reduit) terminerAnimation();
    else {
      lignes.forEach((l, i) => setTimeout(() => l.classList.add('visible'), 180 + i * 220));
      const debut = performance.now(), duree = 850;
      const pas = t => { const k = Math.min(1, (t - debut) / duree);
        compteur.textContent = Math.round(res.xp * (1 - Math.pow(1 - k, 3)));
        if (k < 1 && !fini) raf = requestAnimationFrame(pas);
        else terminerAnimation(); };
      raf = requestAnimationFrame(pas);
      setTimeout(() => { barre.style.width = apres.pct + '%'; }, 120);
    }
    minuteur = setTimeout(fermer, monteRang ? 6500 : monteNiveau ? 5500 : 4200);
  }

  function finDePartie(ev){
    try { window.EMOVIE_AUDIO?.evenement(
      ev.resultat==='victoire' ? 'grandeVictoire' :
      ev.resultat==='egalite' ? 'egalite' : 'grandeDefaite', { id:ev.id }); } catch {}
    try {
      if (etat.actif === false) return { compte:false, raison:'progression désactivée', xp:0, lignes:[] };
      const S = window.QIDUEL_SOCIAL;
      const compteurs = assurerMigration(S ? tableau(S.etat().historique) : []);
      const r = appliquerEvenement(compteurs, ev);
      if (r.compte) { sauver(); afficherCelebration(r); }
      return r;
    } catch { return { compte:false, raison:'progression indisponible', xp:0, lignes:[] }; } }
  function definirActif(v){ etat.actif = !!v; sauver(); return etat.actif; }
  api.ouvrirProgression = ouvrirProgression; api.apresResultat = apresResultat;
  api.etat = () => etat; api.finDePartie = finDePartie;
  api.definirActif = definirActif; api.actif = () => etat.actif !== false;
  api.xpTotal = xpTotal; api.contexte = contexte;
  api.compteurs = () => assurerMigration(
    window.QIDUEL_SOCIAL ? tableau(window.QIDUEL_SOCIAL.etat().historique) : []);
  api.noterInvitation = () => { etat.actions = objet(etat.actions);
    etat.actions.invitations = entier(etat.actions.invitations, 0, 1000000, 0) + 1;
    sauver(); return etat.actions.invitations; };
  /* Migration dès le chargement si l'historique est déjà là ; sinon
     au premier contexte/événement, toujours une seule fois. */
  try { assurerMigration(window.QIDUEL_SOCIAL
    ? tableau(window.QIDUEL_SOCIAL.etat().historique) : []); } catch {}
  return api;
})();
if (typeof window !== 'undefined') window.QIDUEL_PROG = QIDUEL_PROG;
if (typeof module !== 'undefined' && module.exports) module.exports = QIDUEL_PROG;
