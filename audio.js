'use strict';
/* eMovie — AudioManager central.
   Effets originaux synthétisés en Web Audio (aucun asset tiers, aucune
   licence à gérer, zéro téléchargement). Les musiques de fond du
   propriétaire se brancheront via EMOVIE_AUDIO.definirTheme(nom,url)
   + jouerTheme(nom) : fondu, ducking et volumes déjà gérés. */
(function () {
  var CLE = 'emovie-audio-v1';
  var defauts = { effets: true, musique: true, general: 0.9, volumeEffets: 0.8, volumeMusique: 0.55 };
  var prefs = Object.assign({}, defauts);
  try { Object.assign(prefs, JSON.parse(localStorage.getItem(CLE) || '{}')); } catch (e) {}
  ['general','volumeEffets','volumeMusique'].forEach(function(k){ prefs[k]=Math.min(1,Math.max(0,+prefs[k]||0)); });
  var ctx = null, master = null, busEffets = null, busMusique = null;
  var vus = new Map(), derniers = {}, actifs = new Set();
  var themes = {}, themeActuel = null, elementTheme = null, duckTimer = null;
  /* motif: [fréquence Hz, début s, durée s, type, gain] — 0 = bruit filtré */
  var SONS = {
    clic:{p:1,m:[[620,0,.045,'triangle',.16]]},
    navigation:{p:1,m:[[520,0,.05,'sine',.14],[760,.045,.06,'sine',.12]]},
    retour:{p:1,m:[[720,0,.05,'sine',.13],[470,.05,.07,'sine',.12]]},
    ouvrir:{p:1,m:[[440,0,.05,'triangle',.12],[660,.05,.07,'triangle',.12]]},
    fermer:{p:1,m:[[660,0,.05,'triangle',.11],[420,.05,.07,'triangle',.1]]},
    selection:{p:1,m:[[880,0,.055,'sine',.16]]},
    confirmation:{p:2,m:[[659,0,.07,'triangle',.18],[988,.065,.1,'triangle',.18]]},
    validation:{p:2,m:[[523,0,.06,'triangle',.17],[784,.06,.08,'triangle',.17],[1047,.13,.11,'triangle',.16]]},
    joker:{p:2,m:[[784,0,.06,'square',.07],[988,.06,.06,'square',.07],[1319,.12,.12,'square',.07]]},
    revelation:{p:2,m:[[392,0,.09,'triangle',.16],[587,.08,.09,'triangle',.16],[880,.16,.16,'triangle',.17]]},
    debutManche:{p:2,m:[[523,0,.09,'triangle',.18],[659,.09,.09,'triangle',.18],[784,.18,.16,'triangle',.2]]},
    finManche:{p:2,m:[[784,0,.09,'triangle',.17],[659,.09,.09,'triangle',.17],[523,.18,.17,'triangle',.18]]},
    correct:{p:3,m:[[784,0,.08,'triangle',.22],[1047,.075,.1,'triangle',.22],[1319,.16,.16,'sine',.2]]},
    faux:{p:3,m:[[185,0,.22,'sawtooth',.16],[147,.02,.24,'square',.08]]},
    victoire:{p:3,m:[[523,0,.11,'triangle',.2],[659,.11,.11,'triangle',.2],[784,.22,.11,'triangle',.21],[1047,.33,.3,'triangle',.23]]},
    defaite:{p:3,m:[[392,0,.16,'triangle',.18],[330,.16,.16,'triangle',.18],[262,.32,.34,'triangle',.19]]},
    grandeVictoire:{p:4,m:[[523,0,.12,'triangle',.21],[659,.12,.12,'triangle',.21],[784,.24,.12,'triangle',.22],[1047,.36,.22,'triangle',.24],[784,.58,.1,'triangle',.18],[1047,.68,.45,'triangle',.25]]},
    grandeDefaite:{p:4,m:[[330,0,.2,'triangle',.19],[294,.2,.2,'triangle',.19],[262,.4,.24,'triangle',.19],[196,.64,.5,'triangle',.2]]},
    egalite:{p:2,m:[[523,0,.12,'sine',.16],[523,.16,.18,'sine',.16]]},
    recompense:{p:2,m:[[988,0,.07,'sine',.18],[1319,.07,.07,'sine',.18],[1568,.14,.16,'sine',.18]]},
    bonus:{p:2,m:[[880,0,.06,'square',.07],[1175,.06,.12,'square',.07]]},
    notification:{p:2,m:[[740,0,.07,'sine',.15],[988,.08,.1,'sine',.14]]},
    alerte:{p:2,m:[[988,0,.09,'square',.08],[988,.13,.09,'square',.08]]},
    tick:{p:2,m:[[1050,0,.035,'sine',.12]]},
    tempsEcoule:{p:3,m:[[880,0,.12,'square',.1],[659,.13,.12,'square',.1],[440,.26,.28,'square',.1]]},
    compteRebours:{p:2,m:[[660,0,.07,'sine',.15]]},
    rejoindre:{p:2,m:[[587,0,.07,'triangle',.16],[880,.07,.12,'triangle',.16]]},
    quitter:{p:1,m:[[587,0,.07,'triangle',.13],[392,.07,.11,'triangle',.13]]},
    score:{p:2,m:[[1047,0,.05,'sine',.14],[1319,.05,.08,'sine',.13]]}
  };
  function sauver(){ try{localStorage.setItem(CLE,JSON.stringify(prefs));}catch(e){} }
  function assurer(){
    if(ctx) { if(ctx.state==='suspended') ctx.resume().catch(function(){}); return true; }
    var AC = window.AudioContext || window.webkitAudioContext;
    if(!AC) return false;
    try{
      ctx=new AC(); master=ctx.createGain(); busEffets=ctx.createGain(); busMusique=ctx.createGain();
      busEffets.connect(master); busMusique.connect(master); master.connect(ctx.destination); appliquerVolumes();
      return true;
    }catch(e){ return false; }
  }
  function appliquerVolumes(){
    if(!ctx) return; var t=ctx.currentTime;
    master.gain.setTargetAtTime(prefs.general,t,.02);
    busEffets.gain.setTargetAtTime(prefs.effets?prefs.volumeEffets:0,t,.02);
    busMusique.gain.setTargetAtTime(prefs.musique?prefs.volumeMusique:0,t,.05);
    if(elementTheme) elementTheme.volume=Math.min(1,prefs.general*prefs.volumeMusique*(prefs.musique?1:0));
  }
  function duck(){
    if(!elementTheme||!prefs.musique) return;
    elementTheme.volume=Math.min(1,prefs.general*prefs.volumeMusique*.35);
    clearTimeout(duckTimer); duckTimer=setTimeout(appliquerVolumes,650);
  }
  function jouer(nom, options){
    options=options||{};
    var son=SONS[nom]; if(!son||!prefs.effets||prefs.volumeEffets<=0||prefs.general<=0) return false;
    var maintenant=Date.now();
    if(options.id){ if(vus.has(options.id)) return false; vus.set(options.id,maintenant);
      if(vus.size>500){ vus.forEach(function(v,k){ if(maintenant-v>600000) vus.delete(k); }); } }
    var delai = son.p<=1 ? 70 : 35;
    if(derniers[nom] && maintenant-derniers[nom]<delai) return false;
    if(son.p<=1 && actifs.size>=3) return false;
    if(!assurer()) return false;
    derniers[nom]=maintenant; if(son.p>=3) duck();
    son.m.forEach(function(n){
      var o=ctx.createOscillator(), g=ctx.createGain(), debut=ctx.currentTime+n[1];
      o.type=n[3]; o.frequency.setValueAtTime(n[0],debut);
      g.gain.setValueAtTime(0.0001,debut);
      g.gain.exponentialRampToValueAtTime(n[4],debut+.012);
      g.gain.exponentialRampToValueAtTime(0.0001,debut+n[2]);
      o.connect(g); g.connect(busEffets); actifs.add(o);
      o.onended=function(){ actifs.delete(o); try{o.disconnect();g.disconnect();}catch(e){} };
      o.start(debut); o.stop(debut+n[2]+.03);
    });
    return true;
  }
  function definirTheme(nom,url){ themes[nom]=url||null; }
  function arreterTheme(){
    if(!elementTheme) return; var el=elementTheme; elementTheme=null; themeActuel=null;
    var pas=setInterval(function(){ el.volume=Math.max(0,el.volume-.08); if(el.volume<=0){clearInterval(pas);el.pause();} },50);
  }
  function jouerTheme(nom){
    var url=themes[nom]; if(!url||!prefs.musique) { if(!url) themeActuel=nom; return false; }
    if(themeActuel===nom&&elementTheme&&!elementTheme.paused) return true;
    arreterTheme(); themeActuel=nom;
    elementTheme=new Audio(url); elementTheme.loop=true; elementTheme.preload='auto'; elementTheme.volume=0;
    var cible=Math.min(1,prefs.general*prefs.volumeMusique);
    elementTheme.play().then(function(){
      var el=elementTheme, pas=setInterval(function(){ if(el!==elementTheme){clearInterval(pas);return;}
        el.volume=Math.min(cible,el.volume+.05); if(el.volume>=cible)clearInterval(pas); },60);
    }).catch(function(){});
    return true;
  }
  function regler(cle,valeur){
    if(!(cle in prefs)) return;
    prefs[cle]=typeof defauts[cle]==='boolean'?!!valeur:Math.min(1,Math.max(0,+valeur||0));
    sauver(); appliquerVolumes();
    if(cle==='musique'&&!prefs.musique) arreterTheme();
    if(cle==='musique'&&prefs.musique&&themeActuel) jouerTheme(themeActuel);
  }
  function classer(bouton){
    if(bouton.dataset.audio) return bouton.dataset.audio;
    var texte=(bouton.textContent||'').trim().toLowerCase(), cls=bouton.className||'';
    if(/retour|précédent|precedent|←/.test(texte)) return 'retour';
    if(/fermer|compris|annuler|✕|×/.test(texte)) return 'fermer';
    if(/quitter|abandonner/.test(texte)) return 'quitter';
    if(/rejoindre|entrer dans le salon/.test(texte)) return 'rejoindre';
    if(/joker/.test(texte)) return 'joker';
    if(/valider|confirmer|envoyer|prêt|pret|lancer|jouer|créer|creer|commencer|recommencer|revanche/.test(texte)) return 'confirmation';
    if(/choix|reponse|réponse|suggestion|chip|onglet|nav|mode|carte/.test(cls)) return 'selection';
    if(bouton.hasAttribute('data-ouvrir')) return 'ouvrir';
    return 'clic';
  }
  document.addEventListener('pointerdown',function(e){
    var b=e.target.closest&&e.target.closest('button,[role="button"],a.btn,input[type="checkbox"]');
    if(!b||b.disabled||b.getAttribute('aria-disabled')==='true') return;
    assurer(); jouer(classer(b));
  },true);
  /* Résultats réels affichés par les jeux : détection du texte final,
     jamais de la simple sélection. Id par élément+texte = pas de doublon
     sur re-rendu/reconnexion du même écran. */
  var motifs=[
    [/✓\s*Correct|Bonne réponse|C'est juste/i,'correct'],
    [/✕\s*Faux|Mauvaise réponse|Raté/i,'faux'],
    [/Grande victoire|Champion|Tu remportes|Vainqueur final/i,'grandeVictoire'],
    [/Victoire|Tu as gagné|Gagné !/i,'victoire'],
    [/Défaite|Tu as perdu|Perdu !/i,'defaite'],
    [/Égalité|Match nul/i,'egalite'],
    [/Badge débloqué|Récompense|Niveau \d+ atteint/i,'recompense'],
    [/Manche \d+|À toi de jouer/i,'debutManche']
  ];
  function scanner(racine){
    if(!racine||racine.nodeType!==1) return;
    var candidats=racine.matches&&racine.matches('h2,h3,p,strong,.verdict,.resultat')?[racine]:[];
    if(racine.querySelectorAll) candidats=candidats.concat(Array.from(racine.querySelectorAll('h2,h3,.verdict,.resultat')).slice(0,40));
    candidats.forEach(function(el){
      var texte=(el.textContent||'').trim().slice(0,160); if(!texte) return;
      for(var i=0;i<motifs.length;i++) if(motifs[i][0].test(texte)){
        var id=motifs[i][1]+':'+texte;
        if(el.dataset.audioVu!==id){ el.dataset.audioVu=id; jouer(motifs[i][1],{id:id+':'+Math.floor(Date.now()/4000)}); }
        break;
      }
    });
  }
  if(window.MutationObserver){
    new MutationObserver(function(muts){ muts.forEach(function(m){ m.addedNodes.forEach(scanner); }); })
      .observe(document.documentElement,{childList:true,subtree:true});
  }
  /* Chronos visibles : tick discret à 5..1 s, son final à 0, une fois
     par élément et par valeur. */
  setInterval(function(){
    document.querySelectorAll('[role="timer"],.chrono-sec,.mj-chrono-sec,#pilote-chrono,#imp-chrono').forEach(function(el){
      if(!el.offsetParent) return;
      var m=(el.textContent||'').match(/(\d+)\s*s/); if(!m) return;
      var s=+m[1], cle='t'+s;
      if(el.dataset.audioChrono===cle) return; el.dataset.audioChrono=cle;
      if(s>=1&&s<=5) jouer('tick'); else if(s===0) jouer('tempsEcoule');
    });
  },300);
  function brancherReglages(){
    var map={'reg-audio-effets':'effets','reg-audio-musique':'musique','reg-audio-general':'general','reg-audio-volume-effets':'volumeEffets','reg-audio-volume-musique':'volumeMusique'};
    Object.keys(map).forEach(function(id){
      var el=document.getElementById(id); if(!el) return;
      if(el.type==='checkbox') el.checked=!!prefs[map[id]]; else el.value=Math.round(prefs[map[id]]*100);
      el.addEventListener('input',function(){ regler(map[id],el.type==='checkbox'?el.checked:el.value/100); });
      el.addEventListener('change',function(){ if(map[id]==='effets'&&prefs.effets) jouer('confirmation'); });
    });
  }
  if(document.readyState==='loading') document.addEventListener('DOMContentLoaded',brancherReglages); else brancherReglages();
  window.EMOVIE_AUDIO={jouer:jouer,regler:regler,prefs:function(){return Object.assign({},prefs);},
    definirTheme:definirTheme,jouerTheme:jouerTheme,arreterTheme:arreterTheme,
    themes:{menu:null,selection:null,partie:null,suspense:null,resultats:null},
    sons:Object.keys(SONS),_classer:classer,_sons:SONS};
  Object.keys(window.EMOVIE_AUDIO.themes).forEach(function(n){ definirTheme(n,null); });
  if(typeof module!=='undefined'&&module.exports) module.exports=window.EMOVIE_AUDIO;
})();
