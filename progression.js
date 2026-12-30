'use strict';
/* QIDUEL PROMPT 009 — XP, niveaux, univers, badges, titres, missions,
   récompenses, inventaire. Local réel depuis résultats validés uniquement,
   synchronisé avec le compte quand il répond, jamais de faux gain. */
const QIDUEL_PROG = (() => {
  const UNIVERS = { football:{nom:'Le stade',icone:'⚽'}, culture:{nom:'Pop Culture',icone:'🍿'},
    connaissance:{nom:'Connaissance générale',icone:'🧠'}, esprit:{nom:'L’Esprit',icone:'🌀'}, soiree:{nom:'La soirée',icone:'🎉'} };
  /* Configuration XP unique (guide progression, validée par Dawells) :
     partie terminée 20, victoire +15, découverte +50, missions
     40/jour et 200/semaine, badges par palier, plafond 500 XP de
     parties par jour (hors missions/badges), abandon = 0. */
  const CONFIG_XP = { partie:20, victoire:15, decouverte:50,
    missionJour:40, missionSemaine:200,
    badges:{ bronze:25, argent:50, or:100, platine:200, legende:400 },
    plafondJourParties:500 };
  const PLAFOND_JOUR = CONFIG_XP.plafondJourParties;
  const PLAFOND_PARTIE = CONFIG_XP.partie + CONFIG_XP.victoire + CONFIG_XP.decouverte;
  /* Titres du guide : Rookie (1), Titulaire (10), Capitaine (20),
     Légende (50) ; paliers intermédiaires conservés. */
  const TITRES_NIVEAU = [[1,'Rookie'],[3,'Challenger'],[5,'Stratège'],[7,'Visionnaire'],[10,'Titulaire'],[14,'Maître du Quiz'],[20,'Capitaine'],[30,'Mythe vivant'],[50,'Légende']];
  /* Coercitions défensives : une valeur restaurée (chaîne, NaN, Infinity)
     ne doit jamais bloquer ni fausser le calcul. */
  const nombre = (v, defaut = 0) => { const n = Number(v); return Number.isFinite(n) ? n : defaut; };
  const entier = (v, min, max, defaut = min) => Math.min(max, Math.max(min, Math.floor(nombre(v, defaut))));
  const objet = v => (v && typeof v === 'object' && !Array.isArray(v)) ? v : {};
  const tableau = v => Array.isArray(v) ? v : [];
  const chaine = (v, max = 200) => typeof v === 'string' ? v.slice(0, max) : '';
  const dateValide = v => { if (v == null || v === '' || typeof v === 'boolean') return null;
    const d = v instanceof Date ? new Date(v.getTime()) : new Date(v); return Number.isFinite(d.getTime()) ? d : null; };
  /* Courbe du guide : passer du niveau n au suivant coûte
     100 + 50*(n-1) XP. Total pour atteindre n :
     100*(n-1) + 25*(n-1)*(n-2)  (niv.10=2700, 20=10450, 50=63700). */
  const seuil = n => { const k = entier(n, 1, 100000, 1) - 1;
    return 100 * k + 25 * k * Math.max(0, k - 1); };
  const coutNiveau = n => 100 + 50 * (entier(n, 1, 100000, 1) - 1);
  /* Forme fermée : résoudre 25k^2+75k-xp=0, borné même si xp énorme. */
  function niveau(xp){ const x = Math.min(1e12, Math.max(0, nombre(xp)));
    const k = Math.floor((-75 + Math.sqrt(5625 + 100 * x)) / 50);
    return Math.min(999, Math.max(1, k + 1)); }
  function titreNiveau(n){ const niv = entier(n, 1, 999, 1); let t = TITRES_NIVEAU[0][1];
    TITRES_NIVEAU.forEach(([p, nom]) => { if (niv >= p) t = nom; }); return t; }
  function progressionNiveau(xpBrut){ const xp = Math.max(0, nombre(xpBrut));
    const n = niveau(xp), a = seuil(n), b = seuil(n + 1);
    return { niveau:n, titre:titreNiveau(n), xp, seuilActuel:a, seuilSuivant:b,
      manquant:Math.max(0, b - xp),
      pct:Math.min(100, Math.max(0, Math.round(100 * (xp - a) / Math.max(1, b - a)))) }; }
  const niveauUnivers = xp => niveau(xp);

  /* XP d'une partie terminée, valeurs du guide uniquement.
     ctx.xpJour = XP de parties déjà gagnée aujourd'hui (plafond 500,
     missions/badges hors plafond). Abandon = 0. */
  function calculerXP(ctxBrut){
    const ctx = objet(ctxBrut);
    if (ctx.abandonne || ctx.issue === 'abandon') return 0;
    let xp = CONFIG_XP.partie;
    if (ctx.issue === 'victoire') xp += CONFIG_XP.victoire;
    if (ctx.decouverte) xp += CONFIG_XP.decouverte;
    const resteJour = Math.max(0, CONFIG_XP.plafondJourParties
      - Math.max(0, nombre(ctx.xpJour)));
    return Math.min(xp, resteJour);
  }

  /* Badges configurables : condition = fonction des stats + historique. */
  const BADGES = [
    ['premiere-victoire','Première victoire','🏆','performance','commun','Gagner 1 partie',s=>s.victoires>=1],
    ['dix-victoires','Dix victoires','🔟','performance','rare','Gagner 10 parties',s=>s.victoires>=10],
    ['cent-parties','Cent parties','💯','progression','epique','Jouer 100 parties',s=>s.parties>=100],
    ['serie-5','Série de cinq','🔥','performance','rare','5 victoires de suite',s=>s.meilleureSerie>=5],
    ['expert-football','Expert football','⚽','collection','rare','10 parties football',s=>(s.parUnivers.football||0)>=10],
    ['culture-pop','Culture pop confirmée','🧠','collection','rare','10 parties Pop Culture',s=>((s.parUnivers.culture||0)+(s.parUnivers.anime||0)+(s.parUnivers.cinema||0))>=10],
    ['champion-bluff','Champion du bluff','🎭','competition','epique','Gagner L’imposteur', (s,h)=>h.some(x=>x.jeuId==='imposteur'&&x.issue==='victoire')],
    ['stratege','Stratège','🧠','competition','rare','Gagner Meilleur trio', (s,h)=>h.some(x=>x.jeuId==='meilleur-trio'&&x.issue==='victoire')],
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
      meilleureSerie:Math.max(0, nombre(s.meilleureSerie)), niveau:entier(s.niveau, 1, 999, 1),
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
    return TITRES.map(t => ({...t, debloque: !!t.test(s, h, e)})); }

  /* Missions : progression calculée depuis l'historique daté + actions. */
  const jourCle = d => { const x = dateValide(d); return x ? x.toISOString().slice(0, 10) : ''; };
  function semaineCle(d){ const src = dateValide(d); if (!src) return '';
    const x = new Date(Date.UTC(src.getUTCFullYear(), src.getUTCMonth(), src.getUTCDate()));
    const j = (x.getUTCDay() + 6) % 7; x.setUTCDate(x.getUTCDate() - j); return 'S' + jourCle(x); }
  const MISSIONS = [
    ['quot-3-parties','quotidienne','Jouer 3 parties',3,30,(h)=>h.length],
    ['quot-1-victoire','quotidienne','Gagner 1 partie',1,25,(h)=>h.filter(x=>x.issue==='victoire').length],
    ['quot-2-jeux','quotidienne','Tester 2 mini-jeux différents',2,25,(h)=>new Set(h.map(x=>x.jeuId)).size],
    ['quot-inviter','quotidienne','Inviter un ami',1,15,(h,a)=>a.invitations||0],
    ['hebdo-5-victoires','hebdomadaire','Remporter 5 victoires',5,80,(h)=>h.filter(x=>x.issue==='victoire').length],
    ['hebdo-3-univers','hebdomadaire','Stade + Pop Culture',2,70,(h)=>new Set(h.map(x=>(x.univers==='anime'||x.univers==='cinema')?'culture':x.univers)).size],
    ['hebdo-equipe','hebdomadaire','Parties à 4 joueurs ou plus',2,60,(h)=>h.filter(x=>(x.joueurs||0)>=4).length],
    ['spec-serie-3','speciale','Série de 3 victoires',3,100,(h)=>{let m=0,c=0;[...h].reverse().forEach(x=>{c=x.issue==='victoire'?c+1:0;m=Math.max(m,c);});return m;}],
    ['spec-badge','speciale','Débloquer un badge',1,50,(h,a)=>a.badges||0],
  ].map(([id,type,nom,objectif,xp,mesure])=>({id,type,nom,objectif,xp,mesure}));
  function missions(historique = [], actions = {}, maintenant = new Date()){
    const quand = dateValide(maintenant) || new Date();
    const jour = jourCle(quand), sem = semaineCle(quand);
    const hist = historiqueSain(historique), act = objet(actions);
    return MISSIONS.map(m => {
      const periode = m.type === 'quotidienne' ? jour : m.type === 'hebdomadaire' ? sem : 'speciale';
      const h = hist.filter(x => { const d = jourCle(x.date);
        return m.type === 'quotidienne' ? d === jour
          : m.type === 'hebdomadaire' ? (d !== '' && semaineCle(x.date) === sem) : true; });
      const progres = Math.min(m.objectif, Math.max(0, nombre(m.mesure(h, act))));
      return { id:m.id, type:m.type, nom:m.nom, objectif:m.objectif, xp:m.xp, periode, progres, terminee:progres >= m.objectif };
    });
  }

  const RECOMPENSES_NIVEAU = { 2:'Avatar rare débloqué', 3:'Cadre Lime victoire', 4:'Avatar épique débloqué', 5:'Cadre Or légende + titre Le Stratège', 6:'Avatar légendaire Buteur', 7:'Titre Le Visionnaire', 10:'Titre Le Maître du Quiz' };
  function etatInitial(){ return { version:2, actif:true, titreEquipe:'', missionsReclamees:[], actions:{invitations:0}, journalXP:[], compteurs:compteursVides() }; }
  /* Réparation d'un état restauré : les champs valides sont conservés,
     les formes cassées sont coercées ou écartées entrée par entrée. */
  function reparerEtat(brut){
    const e = objet(brut), base = etatInitial();
    const reclamees = [...new Set(tableau(e.missionsReclamees)
      .filter(x => typeof x === 'string' && x).map(x => x.slice(0, 120)))].slice(0, 2000);
    const journalXP = tableau(e.journalXP)
      .filter(j => j && typeof j === 'object' && Number.isFinite(Number(j.xp)))
      .map(j => ({ ...j, date: dateValide(j.date) ? new Date(j.date).toISOString() : new Date(0).toISOString(),
        xp: Math.max(-100000, Math.min(100000, Number(j.xp))), raison: chaine(j.raison, 80) }))
      .slice(0, 2000);
    return { ...base, ...e, version:2, actif:e.actif !== false,
      compteurs: reparerCompteurs(e.compteurs),
      titreEquipe: chaine(e.titreEquipe, 60), missionsReclamees: reclamees,
      actions: { ...base.actions, ...objet(e.actions),
        invitations: entier(objet(e.actions).invitations, 0, 1000000, 0) },
      journalXP };
  }
  function restaurer(json){
    try { const e = JSON.parse(json);
      return (e && typeof e === 'object' && !Array.isArray(e)) ? reparerEtat(e) : etatInitial();
    } catch { return etatInitial(); }
  }
  /* Réclame les missions terminées une seule fois par période, XP bonus journalisé. */
  function reclamerMissions(etat, liste){
    if (!etat || typeof etat !== 'object') return { xp:0, nouvelles:[] };
    Object.assign(etat, reparerEtat(etat));
    let xp = 0; const nouvelles = [];
    tableau(liste).forEach(m => { if (!m || typeof m !== 'object' || !m.id) return;
      const cle = String(m.id).slice(0, 80) + '|' + String(m.periode || '').slice(0, 40);
      const gain = Math.max(0, Math.min(100000, nombre(m.xp)));
      if (m.terminee && !etat.missionsReclamees.includes(cle)) {
        etat.missionsReclamees.push(cle); xp += gain; nouvelles.push(m); } });
    if (xp) etat.journalXP.unshift({ date:new Date().toISOString(), xp, raison:'missions' });
    return { xp, nouvelles };
  }
  function xpBonus(etat){ const e = objet(etat);
    return tableau(e.journalXP).reduce((a, j) =>
      a + (j && typeof j === 'object' ? Math.max(-100000, Math.min(100000, nombre(j.xp))) : 0), 0); }
  const universCle = u => (u==='anime'||u==='cinema'||u==='musique') ? 'culture'
    : (u==='stade' ? 'football' : (UNIVERS[u] ? u : 'football'));
  function xpUnivers(historique = []){ const u = { football:0, culture:0, connaissance:0, soiree:0 };
    historiqueSain(historique).forEach(h => { u[universCle(h.univers)] += Math.max(0, nombre(h.xp)); });
    return u; }


  /* ---------- Compteurs cumulés versionnés (v2) ----------
     L'historique récent reste plafonné à 100 entrées côté social ;
     ces compteurs persistent au-delà (badges 150/500, niveau 50).
     Migration sans perte : amorcés depuis l'historique connu, jamais
     d'effacement des anciennes données. */
  const compteurJeuVide = () => ({ parties:0, victoires:0, serie:0,
    meilleureSerie:0, sansFaute:0, meilleurScore:0 });
  const compteurUniversVide = () => ({ parties:0, victoires:0, xp:0 });
  function compteursVides(){ return { version:2, migre:false, parties:0,
    victoires:0, defaites:0, egalites:0, xpParties:0, serieActuelle:0,
    meilleureSerie:0, parJeu:{}, parUnivers:{}, evenements:[],
    xpJour:{ date:'', xp:0 } }; }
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
      xpParties:Math.max(0, nombre(c.xpParties)),
      serieActuelle:entier(c.serieActuelle,0,1e9,0),
      meilleureSerie:entier(c.meilleureSerie,0,1e9,0),
      parJeu, parUnivers,
      evenements:[...new Set(tableau(c.evenements)
        .filter(x => typeof x === 'string' && x).map(x => x.slice(0, 120)))].slice(-5000),
      xpJour:{ date:chaine(objet(c.xpJour).date, 10),
        xp:Math.max(0, nombre(objet(c.xpJour).xp)) } };
  }
  /* Amorçage unique depuis l'historique existant (ancien -> nouveau,
     sans rien effacer). Les ids d'historique deviennent des
     événements déjà comptés : aucun double gain à la migration. */
  function migrerCompteurs(compteurs, historique){
    const c = reparerCompteurs(compteurs);
    if (c.migre) return c;
    [...historiqueSain(historique)].reverse().forEach(h => {
      appliquerEvenement(c, { id:h.id, jeu:h.jeuId, univers:h.univers,
        resultat:h.issue, score:h.score, xpFourni:Math.max(0, nombre(h.xp)),
        date:h.date }, { migration:true }); });
    c.migre = true; return c;
  }
  /* Applique un événement de fin de partie aux compteurs.
     Idempotent par id ; abandon = rien ; plafond jour parties seul. */
  function appliquerEvenement(compteurs, evBrut, options = {}){
    const c = compteurs, ev = objet(evBrut);
    const id = chaine(ev.id, 120), jeu = chaine(ev.jeu || ev.jeuId, 80);
    if (!id || !jeu) return { compte:false, raison:'événement incomplet', xp:0 };
    if (c.evenements.includes(id)) return { compte:false, raison:'déjà compté', xp:0 };
    if (ev.abandonne || ev.resultat === 'abandon' || ev.issue === 'abandon')
      return { compte:false, raison:'partie abandonnée', xp:0 };
    const resultat = ['victoire','defaite','egalite'].includes(ev.resultat || ev.issue)
      ? (ev.resultat || ev.issue) : 'defaite';
    const univers = universCle(ev.univers);
    const jour = jourCle(ev.date) || jourCle(new Date());
    if (c.xpJour.date !== jour) c.xpJour = { date:jour, xp:0 };
    const decouverte = !c.parJeu[jeu];
    let xp;
    if (options.migration || ev.xpFourni != null) {
      xp = Math.max(0, Math.min(100000, nombre(ev.xpFourni)));
      c.xpJour.xp += xp;
    } else {
      xp = calculerXP({ issue:resultat, decouverte, xpJour:c.xpJour.xp });
      c.xpJour.xp += xp;
    }
    c.evenements.push(id); if (c.evenements.length > 5000)
      c.evenements = c.evenements.slice(-5000);
    c.parties++; c.xpParties += xp;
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
    pu.parties++; pu.xp += xp; if (resultat === 'victoire') pu.victoires++;
    return { compte:true, xp, decouverte, univers, jeu, resultat };
  }

  const api = { UNIVERS, CONFIG_XP, coutNiveau, universCle,
    compteursVides, reparerCompteurs, migrerCompteurs, appliquerEvenement, PLAFOND_JOUR, PLAFOND_PARTIE, seuil, niveau, titreNiveau, progressionNiveau,
    niveauUnivers, calculerXP, BADGES, badges, TITRES, titres, MISSIONS, missions, jourCle, semaineCle,
    RECOMPENSES_NIVEAU, etatInitial, reparerEtat, restaurer, reclamerMissions, xpBonus, xpUnivers };
  if (typeof document === 'undefined') return api;

  /* ---------- UI navigateur ---------- */
  const $ = s => document.querySelector(s);
  const esc = s => String(s ?? '').replace(/[&<>"]/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
  const CLE = 'qiduel-progression-v1';
  let brut = null; try { brut = localStorage.getItem(CLE); } catch {}
  let etat = restaurer(brut || 'null');
  /* Quarantaine : si le contenu stocké est illisible ou d'une forme
     inconnue, on en garde une copie avant toute réécriture réparée. */
  try { const lu = JSON.parse(brut || 'null');
    if (brut && (!lu || typeof lu !== 'object' || Array.isArray(lu)))
      localStorage.setItem(CLE + ':quarantaine', brut);
  } catch { try { if (brut) localStorage.setItem(CLE + ':quarantaine', brut); } catch {} }
  const sauver = () => { try { localStorage.setItem(CLE, JSON.stringify(etat)); return true; }
    catch { return false; } };
  function assurerMigration(historique){
    try { if (!etat.compteurs || !etat.compteurs.migre) {
      etat.compteurs = migrerCompteurs(etat.compteurs, historique || []); sauver(); } }
    catch { /* la progression ne doit jamais bloquer le jeu */ }
    return etat.compteurs || compteursVides();
  }
  function contexte(){
    const S = window.QIDUEL_SOCIAL;
    const socBrut = S ? S.etat() : null;
    const soc = { historique: tableau(socBrut && socBrut.historique),
      profil: objet(socBrut && socBrut.profil) };
    const stBrut = S ? S.stats(soc.historique) : null;
    const st = { xp:0, niveau:1, parties:0, victoires:0, parJeu:{}, parUnivers:{}, meilleureSerie:0,
      ...objet(stBrut) };
    st.parJeu = objet(st.parJeu); st.parUnivers = objet(st.parUnivers);
    const compteurs = assurerMigration(soc.historique);
    /* Compteurs cumulés : les stats ne redescendent plus après
       100 parties (historique récent plafonné). */
    st.parties = Math.max(st.parties, compteurs.parties);
    st.victoires = Math.max(st.victoires, compteurs.victoires);
    st.meilleureSerie = Math.max(st.meilleureSerie, compteurs.meilleureSerie);
    Object.entries(compteurs.parJeu).forEach(([id, j]) => {
      st.parJeu[id] = Math.max(nombre(st.parJeu[id]), j.parties); });
    Object.entries(compteurs.parUnivers).forEach(([u, v]) => {
      st.parUnivers[u] = Math.max(nombre(st.parUnivers[u]), v.parties); });
    const xpTotal = Math.max(Math.max(0, nombre(st.xp)), compteurs.xpParties)
      + xpBonus(etat);
    const bd = badges({...st, niveau:niveau(xpTotal)}, soc.historique, { missionsSpeciales: etat.missionsReclamees.filter(c => c.startsWith('spec-')).length });
    return { soc, st, xpTotal, bd, compteurs };
  }
  function apresResultat(){
    const { soc, st, xpTotal, bd } = contexte();
    const liste = missions(soc.historique, { invitations: etat.actions.invitations || 0, badges: bd.length });
    const rec = reclamerMissions(etat, liste); sauver();
    if (rec.nouvelles.length && window.QIDUEL_NOTIFS) rec.nouvelles.forEach(m =>
      window.QIDUEL_NOTIFS.recevoir({ type:'defi-termine', cle:'mission|' + m.id + '|' + m.periode,
        titre:'Mission terminée : ' + m.nom, texte:'+' + m.xp + ' XP bonus.', action:{ kind:'ouvrir-profil' } }));
    return { xpTotal: xpTotal + rec.xp, missions: rec.nouvelles };
  }
  function ouvrirProgression(){
    let f = $('#feuille-progression');
    if (!f) { f = document.createElement('section'); f.className = 'feuille feuille-large'; f.id = 'feuille-progression';
      f.setAttribute('aria-labelledby', 't-progression'); document.body.appendChild(f); }
    const { soc, st, xpTotal, bd, compteurs } = contexte();
    const p = progressionNiveau(xpTotal);
    const xuHist = xpUnivers(soc.historique), xu = {};
    Object.keys(UNIVERS).forEach(u => { xu[u] = Math.max(xuHist[u] || 0,
      (compteurs.parUnivers[u] || {}).xp || 0); });
    const liste = missions(soc.historique, { invitations: etat.actions.invitations || 0, badges: bd.length });
    const tt = titres({...st, niveau:p.niveau}, soc.historique, { badges: bd.length });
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
    ].filter(x => filtre === 'tout' || x.type === filtre);
    f.innerHTML = `<h2 id="t-progression">⭐ Progression</h2>
      <div class="prog-hero"><b>Niveau ${p.niveau} · ${esc(p.titre)}</b><span>${xpTotal} XP · encore ${p.manquant} XP pour le niveau ${p.niveau + 1}</span>
      <div class="prog-barre" role="progressbar" aria-valuenow="${p.pct}" aria-valuemin="0" aria-valuemax="100"><i style="width:${p.pct}%"></i></div>
      ${RECOMPENSES_NIVEAU[p.niveau + 1] ? `<small>Prochaine récompense : ${esc(RECOMPENSES_NIVEAU[p.niveau + 1])}</small>` : ''}</div>
      <h3>Univers</h3><div class="profil-stats">${Object.entries(UNIVERS).map(([id, u]) =>
        `<div><b>${u.icone} Niv. ${niveauUnivers(xu[id])}</b><span>${u.nom} · ${xu[id]} XP</span></div>`).join('')}</div>
      <h3>Missions</h3>${liste.map(m => `<div class="ami-ligne"><span>${m.terminee ? '✅' : '🎯'} <b>${esc(m.nom)}</b> <small>${m.type} · ${m.progres}/${m.objectif} · +${m.xp} XP</small></span></div>`).join('')}
      <h3>Collection & inventaire</h3>
      <div class="chips">${['tout','badges','titres','avatars','cadres'].map(x =>
        `<button type="button" class="chip" data-filtre-inv="${x}" ${filtre === x ? 'aria-current="true"' : ''}>${x}</button>`).join('')}</div>
      <div class="avatar-galerie">${inv.map(x => `<button type="button" ${x.titreId && x.ok ? `data-equiper-titre="${esc(x.titreId)}"` : 'disabled'} class="${x.ok ? 'choisi' : ''}"><span>${esc(x.icone)}</span><b>${esc(x.nom)}</b><small>${esc(x.detail)}</small></button>`).join('')}</div>
      <section class="compte-carte prog-sync">
        <div class="compte-haut"><h3>☁️ Progression synchronisée</h3><span class="compte-etat ${window.EMOVIE_COMPTE?.etat().snapshot?'ok':'invite'}">${window.EMOVIE_COMPTE?.etat().snapshot?'À jour':'Sur cet appareil'}</span></div>
        <p>Ta progression se synchronise avec ton compte quand tu es en ligne. Hors ligne, elle est gardée sur cet appareil puis envoyée dès le retour du réseau${window.EMOVIE_COMPTE&&window.EMOVIE_COMPTE.fileProgression().length?' · '+window.EMOVIE_COMPTE.fileProgression().length+' résultat(s) en attente d’envoi':''}.</p>
        <p class="salon-note">XP gagnée uniquement depuis des parties validées, plafonds anti-farming actifs. Aucune récompense fondamentale payante.</p>
        <button class="btn-partie" type="button" data-sync-progression>🔄 Synchroniser ma progression</button>
        <button class="btn-partie secondaire" type="button" data-basculer-progression>${etat.actif !== false ? '⏸️ Mettre la progression en pause' : '▶️ Réactiver la progression'}</button>
      </section>
      <button class="fermer" type="button" data-fermer-progression>Fermer</button>`;
    if (window.ouvrirFeuille) window.ouvrirFeuille('feuille-progression');
    else { f.classList.add('ouvert'); $('#fond')?.classList.add('ouvert'); }
    f.querySelector('[data-fermer-progression]').onclick = () => { f.classList.remove('ouvert'); $('#fond')?.classList.remove('ouvert'); };
    f.querySelector('[data-sync-progression]').onclick = async (e) => {
      const b = e.currentTarget; if (b.disabled) return; b.disabled = true;
      try {
        const C = window.EMOVIE_COMPTE;
        if (!C) { window.toast?.('Synchronisation bientôt disponible'); return; }
        const rp = await C.synchroniserProgression();
        const r = await C.synchroniser({ force: true });
        window.toast?.(r.ok && rp.ok ? 'Progression synchronisée' : (rp.ok ? r.message : rp.message));
        ouvrirProgression();
      } finally { b.disabled = false; }
    };
    f.querySelector('[data-basculer-progression]').onclick = () => {
      definirActif(etat.actif === false); ouvrirProgression();
      window.toast?.(etat.actif ? 'Progression réactivée' : 'Progression en pause : le jeu continue normalement'); };
    f.querySelectorAll('[data-filtre-inv]').forEach(b => b.onclick = () => { f.dataset.filtre = b.dataset.filtreInv; ouvrirProgression(); });
    f.querySelectorAll('[data-equiper-titre]').forEach(b => b.onclick = () => {
      etat.titreEquipe = etat.titreEquipe === b.dataset.equiperTitre ? '' : b.dataset.equiperTitre; sauver(); ouvrirProgression();
      window.toast?.(etat.titreEquipe ? 'Titre équipé sur ton profil' : 'Titre retiré'); });
  }
  /* Événement unique de fin de partie (guide) : chaque jeu envoie
     {id, jeu, mode, univers, resultat, score, dureeMs, joueurs,
     sansFaute}. try/catch : un échec ici ne casse jamais la partie.
     Interrupteur : désactivée, la progression ne compte rien et le
     jeu est identique. Un même id ne compte qu'une fois. */
  function finDePartie(ev){
    try { window.EMOVIE_AUDIO?.evenement(ev.resultat==='victoire'?'grandeVictoire':ev.resultat==='egalite'?'egalite':'grandeDefaite',{id:ev.id}); } catch {}
    try {
      if (etat.actif === false) return { compte:false, raison:'progression désactivée', xp:0 };
      const S = window.QIDUEL_SOCIAL;
      const compteurs = assurerMigration(S ? tableau(S.etat().historique) : []);
      const xpAvant = compteurs.xpParties + xpBonus(etat);
      const r = appliquerEvenement(compteurs, ev);
      if (r.compte) sauver();
      const xpApres = compteurs.xpParties + xpBonus(etat);
      return { ...r, niveauAvant:niveau(xpAvant), niveauApres:niveau(xpApres),
        xpTotal:xpApres };
    } catch { return { compte:false, raison:'progression indisponible', xp:0 }; }
  }
  function definirActif(v){ etat.actif = !!v; sauver(); return etat.actif; }
  api.ouvrirProgression = ouvrirProgression; api.apresResultat = apresResultat; api.etat = () => etat;
  api.finDePartie = finDePartie; api.definirActif = definirActif;
  api.actif = () => etat.actif !== false;
  api.compteurs = () => assurerMigration(
    window.QIDUEL_SOCIAL ? tableau(window.QIDUEL_SOCIAL.etat().historique) : []);
  api.noterInvitation = () => { etat.actions = objet(etat.actions);
    etat.actions.invitations = entier(etat.actions.invitations, 0, 1000000, 0) + 1; sauver(); apresResultat(); };
  return api;
})();
if (typeof window !== 'undefined') window.QIDUEL_PROG = QIDUEL_PROG;
if (typeof module !== 'undefined' && module.exports) module.exports = QIDUEL_PROG;
