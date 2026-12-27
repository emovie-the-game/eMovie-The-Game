/* QIDUEL — Bibliothèque football & moteur de connaissances (PROMPT 011).
   Échantillon réel vérifié, pas une encyclopédie complète : 103 clubs (10 grands championnats + LDC Écosse/Belgique) et
   250 joueurs actuels populaires (v79 : 240 vedettes + 10 profils challenge, surtout top 20 UEFA) réutilisés de la base iFutiball de Dawells (effectifs
   2026/27, snapshot 2026-09-12, sources EA FC/PesLig étiquetées dans
   iFutiball, usage fan gratuit assumé par Dawells, retrait sur demande),
   palmarès clubs vérifié 2026-12-21, 64 entraîneurs iFutiball.
   Sélections, compétitions, stades, maillots, records et légendes :
   échantillon curé de faits établis, chaque record porte période et
   périmètre, aucune statistique inventée, inconnu = null affiché « — ».
   Images : portraits dans le pack images chargé à la demande, replis
   dessinés initiales/couleurs jamais bloquants. Chargé à la demande. */
(function (global) {
  'use strict';
  var EXTRACT = {"ligues":[["english","English League","Angleterre"],["spanish","Spanish League","Espagne"],["italian","Italian League","Italie"],["german","German League","Allemagne"],["ligue1","Ligue 1 McDonald's","France"],["portugal","Liga Portugal Betclic","Portugal"],["eredivisie","VriendenLoterij Eredivisie","Pays-Bas"],["scotland","Scottish Premiership","Écosse"],["belgium","Belgian League","Belgique"],["turkey","Trendyol Süper Lig","Turquie"],["brazil","Brasileirão","Brésil"],["argentina","Argentine League","Argentine"]],"clubs":[["Arsenal","Londres","Angleterre","#ef0107","english",5,[14,14,0,0,0]],["Manchester United","Manchester","Angleterre","#da291c","english",4.5,[20,13,3,1,0]],["Manchester City","Manchester","Angleterre","#6cabdd","english",5,[10,8,1,0,0]],["Liverpool","Liverpool","Angleterre","#c8102e","english",5,[20,8,6,3,0]],["Chelsea","Londres","Angleterre","#034694","english",4.5,[6,8,2,2,1]],["Tottenham Hotspur","Londres","Angleterre","#132257","english",4,[2,8,0,3,0]],["Newcastle United","Newcastle","Angleterre","#241f20","english",4,[4,6,0,0,0]],["Aston Villa","Birmingham","Angleterre","#670e36","english",4,[7,7,1,1,0]],["FC Barcelone","Barcelone","Espagne","#a50044","spanish",5,[29,32,5,0,0]],["Real Madrid","Madrid","Espagne","#00529f","spanish",5,[36,20,15,2,0]],["Atlético Madrid","Madrid","Espagne","#cb3524","spanish",4.5,[11,10,0,3,0]],["Real Sociedad","Saint-Sébastien","Espagne","#0067b1","spanish",4,null],["Athletic Club","Bilbao","Espagne","#ee2523","spanish",4,[8,24,0,0,0]],["Villarreal CF","Villarreal","Espagne","#ffe667","spanish",4,null],["Inter Milan","Milan","Italie","#0068a8","italian",5,[21,10,3,3,0]],["AC Milan","Milan","Italie","#fb090b","italian",4.5,[19,5,7,0,0]],["Juventus","Turin","Italie","#111111","italian",4.5,[36,15,2,3,0]],["SSC Napoli","Naples","Italie","#12a0d7","italian",4.5,[4,6,0,1,0]],["Atalanta Bergame","Bergame","Italie","#1e71b8","italian",4,null],["Lazio Rome","Rome","Italie","#87d8f7","italian",4,[2,7,0,0,0]],["AS Roma","Rome","Italie","#8e1f2f","italian",4,[3,9,0,0,1]],["FC Bayern München","Munich","Allemagne","#dc052d","german",5,[35,21,6,1,0]],["Borussia Dortmund","Dortmund","Allemagne","#fde100","german",4.5,[8,5,1,0,0]],["Bayer Leverkusen","Leverkusen","Allemagne","#e32221","german",4.5,[1,2,0,1,0]],["RB Leipzig","Leipzig","Allemagne","#dd001f","german",4,null],["Eintracht Francfort","Francfort","Allemagne","#e1000f","german",4,[1,5,0,2,0]],["VfB Stuttgart","Stuttgart","Allemagne","#e32219","german",4,[5,4,0,0,0]],["Paris Saint-Germain","Paris","France","#004170","ligue1",5,[14,16,2,0,0]],["Olympique de Marseille","Marseille","France","#2faee0","ligue1",4,[9,10,1,0,0]],["AS Monaco","Monaco","France","#e63312","ligue1",4,[8,5,0,0,0]],["LOSC Lille","Lille","France","#e01e13","ligue1",4,[4,6,0,0,0]],["Olympique Lyonnais","Lyon","France","#da0012","ligue1",4,[7,5,0,0,0]],["SL Benfica","Lisbonne","Portugal","#e30613","portugal",4.5,[38,26,2,0,0]],["FC Porto","Porto","Portugal","#00428c","portugal",4.5,[31,20,2,2,0]],["Sporting CP","Lisbonne","Portugal","#008057","portugal",4.5,[21,18,0,0,0]],["SC Braga","Braga","Portugal","#d71920","portugal",4,[0,3,0,0,0]],["Ajax Amsterdam","Amsterdam","Pays-Bas","#d2122e","eredivisie",4,[36,20,4,1,0]],["PSV Eindhoven","Eindhoven","Pays-Bas","#ed1c24","eredivisie",4,[27,11,1,1,0]],["Feyenoord Rotterdam","Rotterdam","Pays-Bas","#e30613","eredivisie",4,[16,14,1,2,0]],["Celtic FC","Glasgow","Écosse","#018749","scotland",4,[56,43,1,0,0]],["Rangers FC","Glasgow","Écosse","#1b458f","scotland",4,[55,34,0,0,0]],["Club Brugge","Bruges","Belgique","#0057a8","belgium",4,[20,12,0,0,0]],["Galatasaray","Istanbul","Turquie","#fdb912","turkey",4,[26,19,0,1,0]],["Fenerbahçe","Istanbul","Turquie","#ffed00","turkey",4,[19,7,0,0,0]],["Beşiktaş","Istanbul","Turquie","#111111","turkey",4,[16,11,0,0,0]],["CR Flamengo","Rio de Janeiro","Brésil","#e30613","brazil",4.5,null],["SE Palmeiras","São Paulo","Brésil","#006437","brazil",4.5,null],["Botafogo FR","Rio de Janeiro","Brésil","#111111","brazil",4,null],["São Paulo FC","São Paulo","Brésil","#e30613","brazil",4,null],["SC Corinthians","São Paulo","Brésil","#111111","brazil",4,null],["Fluminense FC","Rio de Janeiro","Brésil","#7a1226","brazil",4,null],["Cruzeiro EC","Belo Horizonte","Brésil","#0057a8","brazil",4,null],["Atlético Mineiro","Belo Horizonte","Brésil","#111111","brazil",4,null],["CA River Plate","Buenos Aires","Argentine","#e30613","argentina",4.5,null],["CA Boca Juniors","Buenos Aires","Argentine","#003da5","argentina",4.5,null],["Racing Club","Avellaneda","Argentine","#6cb4e4","argentina",4,null],["AFC Bournemouth","Bournemouth","Angleterre","#b50e12","english",3.5,null],["Brentford","Londres","Angleterre","#e30613","english",3.5,null],["Brighton & Hove Albion","Brighton","Angleterre","#0057b8","english",3.5,null],["Crystal Palace","Londres","Angleterre","#1b458f","english",3.5,null],["Everton","Liverpool","Angleterre","#003399","english",3.5,null],["Fulham","Londres","Angleterre","#111111","english",3.5,null],["Nottingham Forest","Nottingham","Angleterre","#dd0000","english",3.5,null],["Leeds United","Leeds","Angleterre","#ffcd00","english",3,null],["Sunderland","Sunderland","Angleterre","#eb172b","english",3,null],["Celta Vigo","Vigo","Espagne","#8ac3ee","spanish",3.5,null],["Real Betis","Séville","Espagne","#00954c","spanish",3.5,null],["Sevilla FC","Séville","Espagne","#f43333","spanish",3.5,null],["Valencia CF","Valence","Espagne","#f5a300","spanish",3.5,null],["Deportivo La Corogne","La Corogne","Espagne","#005ca9","spanish",2.5,null],["Bologna FC","Bologne","Italie","#a21c26","italian",3.5,null],["Como 1907","Côme","Italie","#0057a8","italian",3.5,null],["Fiorentina","Florence","Italie","#582c83","italian",3.5,null],["Torino FC","Turin","Italie","#881f1d","italian",3,null],["Udinese","Udine","Italie","#111111","italian",3,null],["Borussia Mönchengladbach","Mönchengladbach","Allemagne","#111111","german",3.5,null],["Mainz 05","Mayence","Allemagne","#c3141e","german",3.5,null],["SC Freiburg","Fribourg","Allemagne","#e2001a","german",3.5,null],["TSG Hoffenheim","Sinsheim","Allemagne","#1c63b7","german",3.5,null],["Union Berlin","Berlin","Allemagne","#eb1923","german",3.5,null],["VfL Wolfsburg","Wolfsburg","Allemagne","#65b32e","german",3.5,null],["Werder Bremen","Brême","Allemagne","#1d9053","german",3.5,null],["OGC Nice","Nice","France","#e30613","ligue1",3.5,null],["RC Lens","Lens","France","#ffd200","ligue1",3.5,null],["RC Strasbourg","Strasbourg","France","#009fe3","ligue1",3.5,null],["Stade Rennais","Rennes","France","#e30613","ligue1",3.5,null],["Vitória Guimarães","Guimarães","Portugal","#111111","portugal",3.5,null],["CD Santa Clara","Ponta Delgada","Portugal","#e30613","portugal",3,null],["Estoril Praia","Estoril","Portugal","#ffd200","portugal",3,null],["Gil Vicente","Barcelos","Portugal","#e30613","portugal",3,null],["Rio Ave FC","Vila do Conde","Portugal","#007a33","portugal",3,null],["AZ Alkmaar","Alkmaar","Pays-Bas","#e30613","eredivisie",3.5,null],["FC Twente","Enschede","Pays-Bas","#e30613","eredivisie",3.5,null],["FC Utrecht","Utrecht","Pays-Bas","#e30613","eredivisie",3.5,null],["NEC Nimègue","Nimègue","Pays-Bas","#e30613","eredivisie",3,null],["İstanbul Başakşehir","Istanbul","Turquie","#f26522","turkey",3.5,null],["Trabzonspor","Trabzon","Turquie","#7a1e2b","turkey",3.5,null],["Konyaspor","Konya","Turquie","#007a33","turkey",3,null],["Samsunspor","Samsun","Turquie","#e30613","turkey",3,null],["KAA Gent","Gand","Belgique","#0057a8","belgium",3.5,null],["Royal Antwerp","Anvers","Belgique","#e30613","belgium",3.5,null],["RSC Anderlecht","Bruxelles","Belgique","#5b2d86","belgium",3.5,null],["Union Saint-Gilloise","Bruxelles","Belgique","#ffd200","belgium",3.5,null]],"postes":[["GB","Gardien de but","Gardiens"],["DG","Défenseur gauche","Défense"],["DC","Défenseur central","Défense"],["DD","Défenseur droit","Défense"],["MDF","Milieu défensif","Milieu"],["MC","Milieu central","Milieu"],["MO","Milieu offensif","Milieu"],["MG","Milieu gauche","Milieu"],["MD","Milieu droit","Milieu"],["AG","Ailier gauche","Attaque"],["AD","Ailier droit","Attaque"],["SA","Second attaquant","Attaque"],["BU","Buteur / avant-centre","Attaque"]],"joueurs":[["David Raya",0,31,1,"Espagne",0,0,1],["Riccardo Calafiori",1,24,33,"Italie",0,5,1],["William Saliba",2,25,2,"France",0,7,1],["Gabriel",2,29,6,"Brésil",0,9,1],["Jurriën Timber",3,25,12,"Pays-Bas",0,12,1],["Zubimendi",4,27,36,"Espagne",0,13,1],["Declan Rice",4,27,41,"Angleterre",0,14,1],["Martin Ødegaard",5,28,8,"Norvège",0,15,1],["Eberechi Eze",6,28,10,"Angleterre",0,18,1],["Gabriel Martinelli",9,25,null,"Brésil",0,22,1],["Bukayo Saka",10,25,7,"Angleterre",0,23,1],["Viktor Gyökeres",12,28,14,"Suède",0,26,1],["Kai Havertz",12,27,29,"Allemagne",0,27,1],["Matthijs de Ligt",2,27,4,"Pays-Bas",1,36,1],["Lisandro Martínez",2,28,6,"Argentine",1,38,1],["Kobbie Mainoo",4,21,37,"Angleterre",1,44,1],["Bruno Fernandes",6,32,8,"Portugal",1,52,1],["Matheus Cunha",7,27,10,"Brésil",1,53,1],["Amad",8,24,16,"Côte d'Ivoire",1,55,1],["Bryan Mbeumo",8,27,19,"Cameroun",1,56,1],["Marcus Rashford",9,29,9,"Angleterre",1,58,1],["Benjamin Šeško",12,23,30,"Slovénie",1,60,1],["Gianluigi Donnarumma",0,27,1,"Italie",2,63,1],["Rúben Dias",2,29,3,"Portugal",2,69,1],["Joško Gvardiol",2,24,24,"Croatie",2,72,1],["Matheus Nunes",3,28,27,"Portugal",2,76,1],["Phil Foden",6,26,47,"Angleterre",2,83,1],["Jérémy Doku",9,24,11,"Belgique",2,86,1],["Omar Marmoush",9,27,null,"Égypte",2,88,1],["Rayan Cherki",10,23,10,"France",2,89,1],["Erling Haaland",12,26,9,"Norvège",2,92,1],["Alisson",0,34,1,"Brésil",3,93,1],["Virgil van Dijk",2,35,4,"Pays-Bas",3,102,1],["Jeremie Frimpong",3,26,30,"Pays-Bas",3,107,1],["Ryan Gravenberch",4,24,38,"Pays-Bas",3,109,1],["Alexis Mac Allister",5,27,10,"Argentine",3,113,1],["Florian Wirtz",6,23,7,"Allemagne",3,115,1],["Dominik Szoboszlai",6,26,8,"Hongrie",3,116,1],["Alexander Isak",12,27,9,"Suède",3,123,1],["Hugo Ekitiké",12,24,22,"France",3,124,1],["Levi Colwill",2,23,6,"Angleterre",4,133,1],["Reece James",3,27,24,"Angleterre",4,140,1],["Moisés Caicedo",4,25,25,"Équateur",4,143,1],["Enzo Fernández",5,25,null,"Argentine",4,147,1],["Cole Palmer",6,24,10,"Angleterre",4,148,1],["Pedro Neto",8,26,7,"Portugal",4,152,1],["Estêvão",8,19,41,"Brésil",4,154,1],["João Pedro",12,25,9,"Brésil",4,155,1],["Micky van de Ven",2,25,37,"Pays-Bas",5,172,1],["Pedro Porro",3,27,23,"Espagne",5,177,1],["Rodrigo Bentancur",4,29,30,"Uruguay",5,180,1],["Conor Gallagher",5,26,8,"Angleterre",5,181,1],["James Maddison",5,30,10,"Angleterre",5,182,1],["Dejan Kulusevski",5,26,21,"Suède",5,185,1],["Xavi Simons",6,23,7,"Pays-Bas",5,189,1],["Mohammed Kudus",8,26,20,"Ghana",5,195,1],["Richarlison",12,29,9,"Brésil",5,197,1],["Sven Botman",2,26,4,"Pays-Bas",6,206,1],["Tino Livramento",3,24,2,"Angleterre",6,210,1],["Joelinton",5,30,7,"Brésil",6,213,1],["Harvey Barnes",9,29,11,"Angleterre",6,219,1],["Anthony Elanga",10,24,19,"Suède",6,222,1],["Nick Woltemade",12,24,null,"Allemagne",6,226,1],["Emiliano Martínez",0,34,null,"Argentine",7,229,1],["Pau Torres",2,29,14,"Espagne",7,235,1],["Matty Cash",3,29,2,"Pologne",7,238,1],["Boubacar Kamara",4,27,8,"France",7,241,1],["Amadou Onana",4,25,24,"Belgique",7,242,1],["John McGinn",8,32,7,"Écosse",7,252,1],["Leon Bailey",8,29,null,"Jamaïque",7,256,1],["Ollie Watkins",12,30,null,"Angleterre",7,260,1],["Balde",1,23,3,"Espagne",8,264,1],["Pau Cubarsí",2,19,5,"Espagne",8,265,1],["Jules Koundé",3,28,23,"France",8,271,1],["Frenkie de Jong",5,29,21,"Pays-Bas",8,277,1],["Pedri",5,24,null,"Espagne",8,279,1],["Dani Olmo",6,28,20,"Espagne",8,280,1],["Fermín",6,23,null,"Espagne",8,281,1],["Raphinha",9,30,11,"Brésil",8,283,1],["Lamine Yamal",10,19,10,"Espagne",8,286,1],["Thibaut Courtois",0,34,1,"Belgique",9,290,1],["Cucurella",1,28,17,"Espagne",9,293,1],["Éder Militão",2,28,3,"Brésil",9,297,1],["Dean Huijsen",2,21,4,"Espagne",9,298,1],["Antonio Rüdiger",2,33,22,"Allemagne",9,300,1],["Trent Alexander-Arnold",3,28,12,"Angleterre",9,301,1],["Aurélien Tchouaméni",4,26,14,"France",9,304,1],["Eduardo Camavinga",5,24,6,"France",9,305,1],["Federico Valverde",5,28,8,"Uruguay",9,306,1],["Jude Bellingham",6,23,5,"Angleterre",9,311,1],["Arda Güler",8,21,15,"Turquie",9,312,1],["Vini Jr.",9,26,7,"Brésil",9,314,1],["Rodrygo",9,25,11,"Brésil",9,315,1],["Kylian Mbappé",12,27,10,"France",9,320,1],["Jan Oblak",0,33,13,"Slovénie",10,323,1],["Cristian Romero",2,28,21,"Argentine",10,327,1],["José María Giménez",2,31,null,"Uruguay",10,331,1],["Marcos Llorente",3,31,14,"Espagne",10,332,1],["Pablo Barrios",5,23,8,"Espagne",10,339,1],["Álex Baena",7,25,10,"Espagne",10,342,1],["Giuliano",8,24,20,"Argentine",10,345,1],["Alexander Sørloth",12,31,9,"Norvège",10,349,1],["Julián Alvarez",12,26,19,"Argentine",10,351,1],["Takefusa Kubo",8,25,null,"Japon",11,371,1],["Oyarzabal",12,29,10,"Espagne",11,375,1],["Unai Simón",0,29,1,"Espagne",12,377,1],["Nico Williams",9,24,null,"Espagne",12,402,1],["Iñaki Williams",10,32,9,"Ghana",12,404,1],["Nicolas Pépé",10,31,19,"Côte d'Ivoire",13,428,1],["Gerard Moreno",12,34,7,"Espagne",13,429,1],["Georges Mikautadze",12,26,9,"Géorgie",13,430,1],["Federico Dimarco",1,29,32,"Italie",14,437,1],["Alessandro Bastoni",2,27,95,"Italie",14,443,1],["Hakan Çalhanoğlu",4,32,20,"Turquie",14,446,1],["Henrikh Mkhitaryan",5,37,22,"Arménie",14,452,1],["Nicolò Barella",5,29,23,"Italie",14,453,1],["Marcus Thuram",12,29,9,"France",14,456,1],["Lautaro Martínez",12,29,10,"Argentine",14,457,1],["Mike Maignan",0,31,16,"France",15,461,1],["Adrien Rabiot",5,31,12,"France",15,475,1],["Christian Pulisic",6,28,11,"États-Unis",15,483,1],["Rafael Leão",9,27,null,"Portugal",15,487,1],["Christopher Nkunku",12,29,null,"France",15,490,1],["Santiago Giménez",12,25,null,"Mexique",15,491,1],["Bremer",2,29,3,"Brésil",16,498,1],["Manuel Locatelli",4,28,5,"Italie",16,505,1],["Khéphren Thuram",5,25,19,"France",16,507,1],["Teun Koopmeiners",6,28,8,"Pays-Bas",16,511,1],["Kenan Yıldız",6,21,10,"Turquie",16,512,1],["Jonathan David",12,26,null,"Canada",16,520,1],["Alessandro Buongiorno",2,27,4,"Italie",17,526,1],["Giovanni Di Lorenzo",3,33,22,"Italie",17,533,1],["Scott McTominay",5,30,8,"Écosse",17,537,1],["Stanislav Lobotka",5,32,68,"Slovaquie",17,538,1],["Kevin De Bruyne",6,35,11,"Belgique",17,541,1],["David Neres",9,29,7,"Brésil",17,548,1],["Rasmus Højlund",12,23,19,"Danemark",17,550,1],["Marco Carnesecchi",0,26,29,"Italie",18,555,1],["Giorgio Scalvini",2,23,42,"Italie",18,563,1],["Raoul Bellanova",3,26,16,"Italie",18,565,1],["Mario Pašalić",5,31,8,"Croatie",18,567,1],["Éderson",5,27,13,"Brésil",18,568,1],["Charles De Ketelaere",6,25,17,"Belgique",18,572,1],["Gianluca Scamacca",12,27,9,"Italie",18,579,1],["Nikola Krstović",12,26,90,"Monténégro",18,581,0],["Boulaye Dia",12,30,null,"Sénégal",19,610,1],["Mile Svilar",0,27,99,"Serbie",20,615,1],["Gianluca Mancini",2,30,23,"Italie",20,621,1],["Bryan Cristante",5,31,4,"Italie",20,626,1],["Kouadio Manu Koné",5,25,17,"France",20,627,1],["Lorenzo Pellegrini",6,30,7,"Italie",20,630,1],["Matías Soulé",6,23,18,"Argentine",20,631,1],["Paulo Dybala",6,33,21,"Argentine",20,632,1],["Donyell Malen",12,27,14,"Pays-Bas",20,636,0],["Manuel Neuer",0,40,1,"Allemagne",21,639,1],["Alphonso Davies",1,26,19,"Canada",21,643,1],["Dayot Upamecano",2,28,2,"France",21,644,1],["Jonathan Tah",2,30,4,"Allemagne",21,646,1],["Joshua Kimmich",4,31,6,"Allemagne",21,651,1],["Aleksandar Pavlović",4,22,45,"Allemagne",21,652,1],["Jamal Musiala",6,23,10,"Allemagne",21,659,1],["Luis Díaz",7,29,14,"Colombie",21,661,1],["Michael Olise",8,25,17,"France",21,664,1],["Harry Kane",12,33,9,"Angleterre",21,667,1],["Gregor Kobel",0,29,1,"Suisse",22,668,1],["Nico Schlotterbeck",2,27,4,"Allemagne",22,675,1],["Julian Ryerson",3,29,26,"Norvège",22,681,1],["Jobe Bellingham",5,21,7,"Angleterre",22,683,1],["Marcel Sabitzer",5,32,20,"Autriche",22,685,1],["Maximilian Beier",6,24,14,"Allemagne",22,688,1],["Serhou Guirassy",12,30,9,"Guinée",22,695,1],["Fábio Silva",12,24,21,"Portugal",22,696,0],["Jarell Quansah",2,23,4,"Angleterre",23,702,1],["Edmond Tapsoba",2,27,12,"Burkina Faso",23,705,1],["Aleix García",5,29,24,"Espagne",23,712,1],["Exequiel Palacios",5,28,null,"Argentine",23,713,1],["Malik Tillman",6,24,10,"États-Unis",23,715,1],["Ibrahim Maza",6,21,30,"Algérie",23,718,0],["Patrik Schick",12,30,14,"Tchéquie",23,724,1],["Victor Boniface",12,25,22,"Nigéria",23,725,1],["Antonio Nusa",9,21,7,"Norvège",24,751,1],["Johan Bakayoko",10,23,11,"Belgique",24,754,1],["Nuno Mendes",1,24,25,"Portugal",27,828,1],["Marquinhos",2,32,5,"Brésil",27,829,1],["Willian Pacho",2,25,51,"Équateur",27,832,1],["Achraf Hakimi",3,28,2,"Maroc",27,834,1],["Fabián Ruiz",5,30,8,"Espagne",27,837,1],["Vitinha",5,26,17,"Portugal",27,838,1],["Warren Zaïre-Emery",5,20,33,"France",27,841,1],["João Neves",5,22,87,"Portugal",27,842,1],["Khvicha Kvaratskhelia",9,25,7,"Géorgie",27,845,1],["Bradley Barcola",9,24,null,"France",27,848,1],["Désiré Doué",10,21,14,"France",27,849,1],["Ousmane Dembélé",12,29,10,"France",27,852,1],["Leonardo Balerdi",2,27,null,"Argentine",28,862,1],["Pierre-Emile Højbjerg",4,31,23,"Danemark",28,865,1],["Igor Paixão",7,26,14,"Brésil",28,870,1],["Amine Gouiri",12,26,9,"Algérie",28,875,1],["Vanderson",3,25,2,"Brésil",29,888,1],["Denis Zakaria",4,30,6,"Suisse",29,891,1],["Alexandr Golovin",6,30,10,"Russie",29,896,1],["Folarin Balogun",12,25,9,"États-Unis",29,902,1],["Olivier Giroud",12,40,9,"France",30,929,1],["Malick Fofana",7,21,null,"Belgique",31,960,1],["Loïs Openda",12,26,17,"Belgique",31,964,1],["Anatoliy Trubin",0,25,1,"Ukraine",32,967,1],["Alexander Bah",3,29,6,"Danemark",32,977,1],["Fredrik Aursnes",5,31,8,"Norvège",32,981,1],["Richard Ríos",5,26,null,"Colombie",32,984,1],["Georgiy Sudakov",6,24,10,"Ukraine",32,985,1],["Andreas Schjelderup",9,22,21,"Norvège",32,989,1],["Dodi Lukébakio",10,29,11,"Belgique",32,992,0],["Vangelis Pavlidis",12,28,14,"Grèce",32,994,1],["Diogo Costa",0,27,null,"Portugal",33,999,1],["Jakub Kiwior",2,26,4,"Pologne",33,1003,1],["Alan Varela",4,25,22,"Argentine",33,1010,1],["Gabri Veiga",5,24,10,"Espagne",33,1013,1],["William Gomes",10,20,7,"Brésil",33,1020,0],["Pepê",10,29,11,"Brésil",33,1021,1],["Samu",12,22,9,"Espagne",33,1023,1],["Rui Silva",0,32,null,"Portugal",34,1028,1],["Gonçalo Inácio",2,25,25,"Portugal",34,1030,1],["Daniel Bragança",5,27,null,"Portugal",34,1041,1],["Pedro Gonçalves",7,28,58,"Portugal",34,1048,1],["Geny Catamo",8,25,10,"Mozambique",34,1049,1],["Fotis Ioannidis",12,26,7,"Grèce",34,1052,0],["Luis Javier Suárez",12,29,97,"Colombie",34,1054,1],["Marc-André ter Stegen",0,34,1,"Allemagne",36,1084,1],["Ivan Perišić",9,37,5,"Croatie",37,1138,1],["Kieran Tierney",1,29,63,"Écosse",39,1182,1],["Joel Ordoñez",2,22,4,"Équateur",41,1243,1],["Brandon Mechele",2,33,44,"Belgique",41,1244,1],["Hans Vanaken",6,34,20,"Belgique",41,1254,1],["Carlos Forbs",8,22,9,"Portugal",41,1258,1],["Nicolò Tresoldi",12,22,7,"Allemagne",41,1261,1],["Romeo Vermant",12,22,17,"Belgique",41,1262,0],["Lucas Torreira",4,30,34,"Uruguay",42,1280,1],["İlkay Gündoğan",5,36,20,"Allemagne",42,1283,1],["Leroy Sané",8,30,10,"Allemagne",42,1287,1],["Victor Osimhen",12,27,45,"Nigéria",42,1290,1],["Ederson",0,33,31,"Brésil",43,1292,1],["N'Golo Kanté",4,35,91,"France",43,1310,1],["Kerem Aktürkoğlu",7,28,7,"Turquie",43,1315,1],["Romelu Lukaku",12,33,9,"Belgique",43,1322,1],["Isco",6,34,22,"Espagne",66,10395,1],["Riquelme",7,26,17,"Espagne",66,10396,0],["Abde",9,25,10,"Maroc",66,10398,1],["Antony",10,26,7,"Brésil",66,10399,1],["Cucho Hernández",12,27,9,"Colombie",66,10401,1],["Fran García",1,27,11,"Espagne",66,10380,0]],"coachs":[["Pep Guardiola","Espagne","4-3-3","Capitaine du Barça de Cruyff, puis entraîneur le plus titré de sa génération (Barça, Bayern, City).","Manchester B / cartes Manager Pack"],["Xabi Alonso","Espagne","3-4-2-1","Milieu légendaire (Liverpool, Real, Bayern, Espagne championne du monde), entraîneur du Leverkusen invaincu champion.","Cartes Manager Pack"],["Johan Cruyff","Pays-Bas","3-4-3","Le joueur qui a inventé le football moderne, puis l'entraîneur du Dream Team du Barça.","Cartes Manager Pack 91-92 / 93-94"],["Franz Beckenbauer","Allemagne","3-5-2","Le Kaiser : champion du monde joueur (1974) et entraîneur (1990).","Cartes Manager Pack 1990"],["Didier Deschamps","France","4-2-3-1","Capitaine champion du monde 1998, sélectionneur champion du monde 2018.","Sélection de France"],["Frank Rijkaard","Pays-Bas","4-3-3","Milieu immense de l'Ajax et de Milan, entraîneur du Barça champion d'Europe 2006.","Cartes Manager Pack 05-06"],["Zico","Brésil","4-2-3-1","Le Pelé blanc, légende de Flamengo et du Brésil, devenu entraîneur voyageur.","Carte Manager Pack 2006"],["Xavi Hernández","Espagne","4-3-3","Le métronome du Barça et de l'Espagne, entraîneur du Barça champion 2023.","FC Barcelona (carte club)"],["Cesc Fàbregas","Espagne","4-2-3-1","Champion du monde et d'Europe, entraîneur de Côme qu'il a fait monter.","Carte campagne 25-26"],["Steven Gerrard","Angleterre","4-3-3","Capitaine légendaire de Liverpool, entraîneur champion avec les Rangers.","Carte Manager Pack 20-21"],["Frank Lampard","Angleterre","4-2-3-1","Meilleur buteur de l'histoire de Chelsea, entraîneur de Chelsea et Coventry.","Coventry B / carte Manager Pack"],["Patrick Vieira","France","4-3-3","Champion du monde 1998, capitaine des Invincibles d'Arsenal.","Carte Manager Pack 19-20"],["Gennaro Gattuso","Italie","4-3-3","Le pitbull de Milan, champion du monde 2006, entraîneur de caractère.","Carte campagne 2025"],["Patrick Kluivert","Pays-Bas","4-3-3","Buteur de la finale de Ligue des champions 1995 à 18 ans, légende des Pays-Bas.","Carte Manager Pack 2025"],["Ronald Koeman","Pays-Bas","4-3-3","Défenseur buteur légendaire du Barça, sélectionneur des Pays-Bas.","Sélection des Pays-Bas / cartes Manager Pack"],["Fabio Cannavaro","Italie","4-4-2","Ballon d'Or 2006, capitaine de l'Italie championne du monde.","Carte manager recensée"],["Dragan Stojković","Serbie","4-2-3-1","Génie de l'Étoile Rouge et de Marseille, sélectionneur de la Serbie.","Carte Manager Pack 2021"],["Vincent Kompany","Belgique","4-2-3-1","Capitaine légendaire de Manchester City, entraîneur du Bayern.","FC Bayern München (carte club)"],["Cristian Chivu","Roumanie","3-5-2","Capitaine du triplé de l'Inter 2010, devenu entraîneur de l'Inter.","Internazionale Milano"],["Roberto Mancini","Italie","4-3-3","Légende de la Sampdoria, entraîneur champion d'Europe 2021 avec l'Italie.","Carte manager recensée"],["Michael Carrick","Angleterre","4-2-3-1","Milieu élégant de Manchester United, entraîneur de Middlesbrough.","Carte manager recensée"],["Jürgen Klopp","Allemagne","4-3-3","Défenseur pro à Mayence, entraîneur légendaire de Dortmund et Liverpool.","Liverpool R 18-19 / cartes Manager Pack"],["Arsène Wenger","France","4-3-1-2","Petite carrière pro à Strasbourg, puis 22 ans à Arsenal et les Invincibles.","Arsenal FC 02-03"],["Fabio Capello","Italie","4-4-2","Milieu pro de la Juve et Milan, entraîneur du Milan invincible et du Real.","Carte Manager Pack 91-92"],["Antonio Conte","Italie","3-5-2","Capitaine de la Juventus, entraîneur champion en Italie et en Angleterre.","Chelsea B 16-17"],["Mikel Arteta","Espagne","4-3-3","Milieu pro d'Everton et Arsenal, entraîneur d'Arsenal.","Arsenal FC"],["Hansi Flick","Allemagne","4-3-3","Milieu pro du Bayern, entraîneur du sextuplé du Bayern puis du Barça.","FC Barcelona"],["Massimiliano Allegri","Italie","3-5-2","Milieu pro de Serie A, entraîneur multi-champion avec la Juventus.","AC Milan (carte club)"],["Simone Inzaghi","Italie","3-5-2","Buteur pro de la Lazio, entraîneur de la Lazio et de l'Inter finaliste européenne.","Internazionale Milano (cartes club)"],["Luciano Spalletti","Italie","4-3-3","Milieu pro modeste, entraîneur du Napoli champion 2023.","Sélection d'Italie"],["Gian Piero Gasperini","Italie","3-4-2-1","Milieu pro de la Juventus, architecte de l'Atalanta européenne.","Carte Manager Pack 24-25"],["Niko Kovač","Croatie","3-4-2-1","Milieu pro du Bayern et de la Croatie, entraîneur de Dortmund.","Borussia Dortmund"],["Ruben Amorim","Portugal","3-4-2-1","Milieu pro de Benfica, entraîneur du Sporting champion puis de Manchester United.","Carte campagne / Manchester United"],["Vincenzo Montella","Italie","4-2-3-1","Buteur pro de la Roma, sélectionneur de la Turquie.","Sélection de Turquie"],["Rudi Garcia","France","4-3-3","Milieu pro de Lille, entraîneur champion de France avec Lille.","Sélection de Belgique"],["Ståle Solbakken","Norvège","4-4-2","Milieu pro norvégien, entraîneur de Copenhague et de la Norvège.","Sélection de Norvège"],["Okan Buruk","Turquie","4-2-3-1","Milieu pro de Galatasaray et de l'Inter, entraîneur champion avec Galatasaray.","Carte Manager Pack 24-25"],["Luis de la Fuente","Espagne","4-3-3","Défenseur pro de Bilbao, sélectionneur de l'Espagne championne d'Europe 2024.","Carte Manager Pack 2024"],["Lionel Scaloni","Argentine","4-3-3","Défenseur pro du Deportivo, sélectionneur de l'Argentine championne du monde 2022.","Sélection d'Argentine"],["Gareth Southgate","Angleterre","3-4-2-1","Défenseur pro d'Aston Villa, sélectionneur finaliste de l'Euro avec l'Angleterre.","Sélection d'Angleterre"],["Erik ten Hag","Pays-Bas","4-2-3-1","Défenseur pro néerlandais, entraîneur de l'Ajax demi-finaliste européenne.","Manchester United (carte club)"],["Stefano Pioli","Italie","4-2-3-1","Défenseur pro de la Juventus, entraîneur du Milan champion 2022.","AC Milan (carte club)"],["Paulo Fonseca","Portugal","4-2-3-1","Défenseur pro modeste au Portugal, entraîneur de Lille et Milan.","AC Milan (carte club)"],["Mauricio Pochettino","Argentine","4-2-3-1","Défenseur pro de l'Espanyol et du PSG, entraîneur de Tottenham finaliste européenne.","Carte manager recensée"],["Ange Postecoglou","Australie","4-3-3","Défenseur pro australien, entraîneur du Celtic et de Tottenham.","Carte manager recensée"],["Vincenzo Italiano","Italie","4-2-3-1","Milieu pro italien, entraîneur de la Fiorentina et de Bologne.","Carte manager recensée"],["Zlatko Dalić","Croatie","4-3-3","Milieu pro croate, sélectionneur de la Croatie finaliste du Mondial 2018.","Carte manager recensée"],["Jorge Jesus","Portugal","4-4-2","Milieu pro portugais, entraîneur de Benfica et Flamengo champion d'Amérique.","Carte manager recensée"],["Sérgio Conceição","Portugal","4-4-2","Ailier pro de Porto et de la Lazio, entraîneur champion avec Porto.","Carte manager recensée"],["Walid Regragui","Maroc","4-3-3","Défenseur pro du Racing et d'Ajaccio, sélectionneur du Maroc demi-finaliste du Mondial 2022.","Carte manager recensée"],["Nuri Şahin","Turquie","4-2-3-1","Milieu pro de Dortmund et du Real, devenu entraîneur de Dortmund.","Carte manager recensée"],["Djamel Belmadi","Algérie","4-3-3","Milieu pro de Marseille et City, sélectionneur de l'Algérie championne d'Afrique 2019.","Carte manager recensée"],["Éric Chelle","Mali","4-3-3","Défenseur pro de Valenciennes et Lens, sélectionneur du Mali puis du Nigeria.","Carte manager recensée"],["Gabriel Milito","Argentine","4-3-3","Défenseur pro du Barça et de l'Argentine, entraîneur en Amérique du Sud.","Carte manager recensée"],["Paolo Zanetti","Italie","3-3-2-2","Milieu pro italien, entraîneur de l'Udinese. Formation du jeu vérifiée.","Udinese (entraîneur par défaut)"],["Paolo Vanoli","Italie","4-3-2-1","Défenseur pro italien, entraîneur de la Fiorentina. Formation du jeu vérifiée.","Fiorentina (entraîneur par défaut)"],["Petit","Portugal","4-3-3","Milieu pro de Boavista et Benfica, entraîneur de Santa Clara.","CD Santa Clara"],["José Mourinho","Portugal","4-2-3-1","Jamais joueur pro de haut niveau : traducteur et adjoint devenu le Special One, champion d'Europe avec Porto et l'Inter.","Madrid Chamartin B 11-12 / cartes Manager"],["Thomas Tuchel","Allemagne","3-4-2-1","Carrière joueur amateur stoppée par blessure, devenu entraîneur champion d'Europe avec Chelsea.","Sélection d'Angleterre / Bayern (carte club)"],["Julian Nagelsmann","Allemagne","3-4-2-1","Jamais pro : entraîneur à 28 ans en Bundesliga, sélectionneur de l'Allemagne.","Sélection d'Allemagne"],["Maurizio Sarri","Italie","4-3-3","Ancien banquier, entraîneur amateur devenu champion d'Italie avec la Juventus.","Carte manager recensée"],["Brendan Rodgers","Irlande du Nord","4-3-3","Carrière joueur brisée par blessure, entraîneur de Liverpool et du Celtic.","Carte manager recensée"],["Francesco Farioli","Italie","4-3-3","Jamais joueur pro : passé par l'analyse et le staff de De Zerbi, entraîneur de l'Ajax.","Carte manager recensée"],["Marco Silva","Portugal","4-2-3-1","Défenseur pro modeste au Portugal, entraîneur de Fulham en Premier League.","Carte manager recensée"]]};
  var SOURCE = { nom: 'Base iFutiball de Dawells (effectifs 2026/27)', date: '2026-09-12', fiabilite: 'confirme', note: 'Usage fan gratuit assumé, retrait sur demande. Âges au snapshot.' };
  var SOURCE_PALMARES = { nom: 'Palmarès iFutiball vérifié', date: '2026-12-21', fiabilite: 'confirme', note: 'Fin de saison 2025-26, définitions homogènes.' };
  var SOURCE_CURE = { nom: 'Échantillon curé eMovie, faits établis', date: '2026-12-23', fiabilite: 'confirme' };

  function norm(s) { return (typeof s === 'string' || typeof s === 'number' ? String(s) : '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-z0-9 ]/g, ' ').replace(/\s+/g, ' ').trim(); }
  function slug(s) { return norm(s).replace(/ /g, '-'); }
  function distance(a, b) { a = chaineF(a,200); b = chaineF(b,200);
    var m = a.length, n = b.length, d = [], i, j; for (i = 0; i <= m; i++) d[i] = [i]; for (j = 0; j <= n; j++) d[0][j] = j; for (i = 1; i <= m; i++) for (j = 1; j <= n; j++) d[i][j] = Math.min(d[i-1][j]+1, d[i][j-1]+1, d[i-1][j-1] + (a[i-1] === b[j-1] ? 0 : 1)); return d[m][n]; }

  function objetF(v) { return (v && typeof v === 'object' && !Array.isArray(v)) ? v : {}; }
  function tableauF(v) { return Array.isArray(v) ? v : []; }
  function nombreF(v, defaut) { var n = Number(v); return Number.isFinite(n) ? n : (defaut || 0); }
  function chaineF(v, max) { return typeof v === 'string' ? v.slice(0, max || 120) : ''; }
  function rngSainF(rng) { var f = typeof rng === 'function' ? rng : Math.random;
    return function () { var x = nombreF(f(), 0);
      return Math.min(0.999999, Math.max(0, x - Math.floor(x))); }; }
  function couleurValideF(v) {
    return typeof v === 'string' && /^#[0-9a-fA-F]{3,8}$/.test(v.trim()) ? v.trim() : null; }
  var POSTES = EXTRACT.postes.map(function (p) { return { code: p[0], label: p[1], ligne: p[2] }; });
  var LIGUES = EXTRACT.ligues.map(function (l) { return { id: 'ligue-' + l[0], type: 'competition', nom: l[1], pays: l[2], zone: l[2], format: 'Championnat, première division', source: SOURCE }; });
  /* Top 20 coefficients UEFA cinq saisons, vérifié le 2026-12-27. */
  var UEFA_TOP20 = ['Real Madrid','FC Bayern München','Arsenal','Paris Saint-Germain','Inter Milan','FC Barcelone','Manchester City','Liverpool','Borussia Dortmund','Bayer Leverkusen','Atlético Madrid','Aston Villa','AS Roma','FC Porto','SL Benfica','Sporting CP','Atalanta Bergame','Club Brugge','Real Betis','Tottenham Hotspur'];
  var CLUBS = EXTRACT.clubs.map(function (c, i) {
    var rangUefa = UEFA_TOP20.indexOf(c[0]);
    return { id: 'club-' + slug(c[0]), type: 'club', nom: c[0], ville: c[1], pays: c[2], couleur: c[3], ligue: 'ligue-' + c[4], force: c[5], uefaRang: rangUefa >= 0 ? rangUefa + 1 : null, forceNote: 'estimation iFutiball, pas une donnée officielle',
      palmares: c[6] ? { championnats: c[6][0], coupes: c[6][1], ligueDesChampions: c[6][2], europaLeague: c[6][3], conferenceLeague: c[6][4], source: SOURCE_PALMARES } : null,
      fondation: null, stade: null, source: SOURCE, maj: '2026-09-12' };
  });
  var clubParId = {}; CLUBS.forEach(function (c) { clubParId[c.id] = c; });
  var JOUEURS = EXTRACT.joueurs.map(function (p, i) {
    var club = CLUBS[p[5]];
    return { id: 'joueur-' + slug(p[0]) + '-' + (p[6] != null ? p[6] : i), type: 'joueur', nom: p[0], poste: POSTES[p[1]] ? POSTES[p[1]].code : null, posteLabel: POSTES[p[1]] ? POSTES[p[1]].label : null,
      age: p[2], numero: p[3], nationalite: p[4], club: club.id, championnat: club.ligue, epoque: 'actuel', vedette: p[7] !== 0, challenge: p[7] === 0, naissance: null, taille: null, pied: null,
      selection: null, palmares: null, source: SOURCE, maj: '2026-09-12', fiabilite: 'confirme' };
  });
  var LEGENDES_BASE = [
    ["Pelé", "Brésil", "BU", ["Santos", "New York Cosmos"], "1956-1977", "3 Coupes du monde (1958, 1962, 1970)"],
    ["Diego Maradona", "Argentine", "MO", ["Boca Juniors", "FC Barcelone", "Naples"], "1976-1997", "Coupe du monde 1986"],
    ["Johan Cruyff", "Pays-Bas", "BU", ["Ajax", "FC Barcelone"], "1964-1984", "3 Ballons d’Or (1971, 1973, 1974)"],
    ["Zinédine Zidane", "France", "MO", ["Bordeaux", "Juventus", "Real Madrid"], "1989-2006", "Coupe du monde 1998, Euro 2000"],
    ["Ronaldo Nazário", "Brésil", "BU", ["PSV", "FC Barcelone", "Inter", "Real Madrid"], "1993-2011", "2 Coupes du monde (1994, 2002)"],
    ["Lionel Messi", "Argentine", "AD", ["FC Barcelone", "Paris Saint-Germain", "Inter Miami"], "2004-", "Coupe du monde 2022"],
    ["Cristiano Ronaldo", "Portugal", "BU", ["Sporting CP", "Manchester United", "Real Madrid", "Juventus", "Al-Nassr"], "2002-", "Euro 2016"],
    ["Franz Beckenbauer", "Allemagne", "DC", ["Bayern Munich", "New York Cosmos"], "1964-1983", "Coupe du monde 1974"],
    ["Michel Platini", "France", "MO", ["Nancy", "Saint-Étienne", "Juventus"], "1972-1987", "Euro 1984, 3 Ballons d’Or"],
    ["Lev Yachine", "URSS", "GB", ["Dynamo Moscou"], "1950-1970", "Ballon d’Or 1963, seul gardien lauréat"],
    ["Paolo Maldini", "Italie", "DC", ["AC Milan"], "1984-2009", "5 Ligues des champions"],
    ["Xavi Hernández", "Espagne", "MC", ["FC Barcelone", "Al Sadd"], "1998-2019", "Coupe du monde 2010, 2 Euros"],
    ["Andrés Iniesta", "Espagne", "MC", ["FC Barcelone", "Vissel Kobe"], "2002-2024", "But vainqueur en finale du Mondial 2010"],
    ["George Weah", "Liberia", "BU", ["Monaco", "Paris Saint-Germain", "AC Milan"], "1985-2003", "Ballon d’Or 1995"],
    ["Samuel Eto’o", "Cameroun", "BU", ["Real Madrid", "Majorque", "FC Barcelone", "Inter"], "1997-2019", "2 CAN (2000, 2002), 3 Ligues des champions"],
    ["Didier Drogba", "Côte d’Ivoire", "BU", ["Marseille", "Chelsea", "Galatasaray"], "1998-2018", "Ligue des champions 2012"],
    ["Luka Modrić", "Croatie", "MC", ["Dinamo Zagreb", "Tottenham", "Real Madrid"], "2005-", "Ballon d’Or 2018"],
    ["Ronaldinho", "Brésil", "MO", ["Grêmio", "Paris Saint-Germain", "FC Barcelone", "AC Milan"], "1998-2018", "Coupe du monde 2002, Ballon d’Or 2005"],
    ["Gianluigi Buffon", "Italie", "GB", ["Parme", "Juventus", "Paris Saint-Germain"], "1995-2023", "Coupe du monde 2006"],
    ["Marta", "Brésil", "BU", ["Umeå", "Orlando Pride"], "2000-", "6 fois joueuse mondiale FIFA"],
    ["Stanley Matthews", "Angleterre", "AD", ["Stoke City", "Blackpool"], "1932-1965", "Premier Ballon d’Or (1956)"],
    ["Alfredo Di Stéfano", "Argentine / Espagne", "SA", ["River Plate", "Millonarios", "Real Madrid"], "1945-1966", "Ballons d’Or 1957 et 1959, 5 Coupes d’Europe"],
    ["Raymond Kopa", "France", "AD", ["Reims", "Real Madrid"], "1951-1967", "Ballon d’Or 1958, 3 Coupes d’Europe"],
    ["Luis Suárez", "Espagne", "MO", ["FC Barcelone", "Inter"], "1954-1973", "Ballon d’Or 1960, Euro 1964", "legende-luis-suarez-espagne"],
    ["Omar Sívori", "Argentine / Italie", "SA", ["River Plate", "Juventus", "Naples"], "1954-1969", "Ballon d’Or 1961"],
    ["Josef Masopust", "Tchécoslovaquie", "MC", ["Dukla Prague"], "1952-1970", "Ballon d’Or 1962, finale du Mondial 1962"],
    ["Denis Law", "Écosse", "BU", ["Manchester United", "Torino"], "1956-1974", "Ballon d’Or 1964"],
    ["Eusébio", "Portugal", "BU", ["Benfica"], "1957-1979", "Ballon d’Or 1965, 2 Coupes d’Europe"],
    ["Bobby Charlton", "Angleterre", "MO", ["Manchester United"], "1956-1976", "Ballon d’Or et Coupe du monde 1966"],
    ["Flórián Albert", "Hongrie", "BU", ["Ferencváros"], "1958-1974", "Ballon d’Or 1967"],
    ["George Best", "Irlande du Nord", "AD", ["Manchester United"], "1963-1984", "Ballon d’Or et Coupe d’Europe 1968"],
    ["Gianni Rivera", "Italie", "MO", ["AC Milan"], "1959-1979", "Ballon d’Or 1969, Euro 1968"],
    ["Gerd Müller", "Allemagne", "BU", ["Bayern Munich"], "1963-1982", "Ballon d’Or 1970, Euro 1972, Coupe du monde 1974"],
    ["Oleg Blokhin", "URSS / Ukraine", "AG", ["Dynamo Kiev"], "1969-1990", "Ballon d’Or 1975"],
    ["Allan Simonsen", "Danemark", "AD", ["Borussia Mönchengladbach", "FC Barcelone"], "1971-1989", "Ballon d’Or 1977"],
    ["Kevin Keegan", "Angleterre", "SA", ["Liverpool", "Hambourg"], "1968-1984", "Ballons d’Or 1978 et 1979"],
    ["Karl-Heinz Rummenigge", "Allemagne", "BU", ["Bayern Munich", "Inter"], "1974-1989", "Ballons d’Or 1980 et 1981, Euro 1980"],
    ["Paolo Rossi", "Italie", "BU", ["Juventus"], "1973-1987", "Ballon d’Or et Coupe du monde 1982"],
    ["Igor Belanov", "URSS / Ukraine", "BU", ["Dynamo Kiev"], "1978-1996", "Ballon d’Or 1986"],
    ["Ruud Gullit", "Pays-Bas", "MO", ["PSV", "AC Milan"], "1979-1998", "Ballon d’Or 1987, Euro 1988"],
    ["Marco van Basten", "Pays-Bas", "BU", ["Ajax", "AC Milan"], "1981-1995", "3 Ballons d’Or, Euro 1988"],
    ["Lothar Matthäus", "Allemagne", "MC", ["Borussia Mönchengladbach", "Bayern Munich", "Inter"], "1979-2000", "Ballon d’Or et Coupe du monde 1990"],
    ["Jean-Pierre Papin", "France", "BU", ["Marseille", "AC Milan", "Bayern Munich"], "1984-1999", "Ballon d’Or 1991"],
    ["Roberto Baggio", "Italie", "SA", ["Fiorentina", "Juventus", "AC Milan", "Inter"], "1982-2004", "Ballon d’Or 1993"],
    ["Hristo Stoitchkov", "Bulgarie", "AG", ["CSKA Sofia", "FC Barcelone"], "1982-2003", "Ballon d’Or 1994, demi-finale du Mondial 1994"],
    ["Matthias Sammer", "Allemagne", "DC", ["VfB Stuttgart", "Borussia Dortmund"], "1985-1998", "Ballon d’Or et Euro 1996"],
    ["Rivaldo", "Brésil", "MO", ["Deportivo La Corogne", "FC Barcelone", "AC Milan"], "1991-2015", "Ballon d’Or 1999, Coupe du monde 2002"],
    ["Luís Figo", "Portugal", "AD", ["Sporting CP", "FC Barcelone", "Real Madrid", "Inter"], "1989-2009", "Ballon d’Or 2000"],
    ["Michael Owen", "Angleterre", "BU", ["Liverpool", "Real Madrid", "Manchester United"], "1996-2013", "Ballon d’Or 2001"],
    ["Pavel Nedvěd", "Tchéquie", "MG", ["Sparta Prague", "Lazio Rome", "Juventus"], "1991-2009", "Ballon d’Or 2003"],
    ["Andriy Shevchenko", "Ukraine", "BU", ["Dynamo Kiev", "AC Milan", "Chelsea"], "1994-2012", "Ballon d’Or 2004"],
    ["Fabio Cannavaro", "Italie", "DC", ["Parme", "Inter", "Juventus", "Real Madrid"], "1992-2011", "Ballon d’Or et Coupe du monde 2006"],
    ["Kaká", "Brésil", "MO", ["São Paulo", "AC Milan", "Real Madrid"], "2001-2017", "Ballon d’Or 2007, Coupe du monde 2002"],
    ["Karim Benzema", "France", "BU", ["Olympique lyonnais", "Real Madrid", "Al-Ittihad"], "2004-", "Ballon d’Or 2022, 5 Ligues des champions"],
    ["Rodri", "Espagne", "MDF", ["Villarreal", "Atlético Madrid", "Manchester City"], "2013-", "Ballon d’Or et Euro 2024"],
    ["Ousmane Dembélé", "France", "AD", ["Rennes", "Borussia Dortmund", "FC Barcelone", "Paris Saint-Germain"], "2015-", "Ballon d’Or 2025, Coupe du monde 2018"],
    ["Ada Hegerberg", "Norvège", "BU", ["Stabæk", "Olympique lyonnais"], "2010-", "Premier Ballon d’Or féminin (2018)"],
    ["Megan Rapinoe", "États-Unis", "AG", ["Seattle Reign"], "2009-2023", "Ballon d’Or 2019, 2 Coupes du monde (2015, 2019)"],
    ["Alexia Putellas", "Espagne", "MO", ["Espanyol", "FC Barcelone"], "2010-", "Ballons d’Or 2021 et 2022, Coupe du monde 2023"],
    ["Aitana Bonmatí", "Espagne", "MC", ["FC Barcelone"], "2016-", "Ballons d’Or 2023, 2024 et 2025, Coupe du monde 2023"],
    ["Giuseppe Meazza", "Italie", "SA", ["Inter", "AC Milan"], "1927-1947", "2 Coupes du monde (1934, 1938)"],
    ["Matthias Sindelar", "Autriche", "SA", ["Austria Vienne"], "1924-1939", "Capitaine du Wunderteam autrichien"],
    ["Leônidas", "Brésil", "BU", ["Flamengo", "São Paulo"], "1930-1950", "Meilleur buteur du Mondial 1938"],
    ["Ferenc Puskás", "Hongrie", "SA", ["Honvéd", "Real Madrid"], "1943-1966", "3 Coupes d’Europe, finale du Mondial 1954"],
    ["Just Fontaine", "France", "BU", ["Reims"], "1953-1962", "13 buts au Mondial 1958, record sur une édition"],
    ["Garrincha", "Brésil", "AD", ["Botafogo"], "1953-1972", "2 Coupes du monde (1958, 1962)"],
    ["Didi", "Brésil", "MC", ["Botafogo", "Real Madrid"], "1946-1966", "2 Coupes du monde (1958, 1962)"],
    ["Jairzinho", "Brésil", "AD", ["Botafogo", "Marseille"], "1962-1982", "Coupe du monde 1970"],
    ["Carlos Alberto", "Brésil", "DD", ["Santos", "Fluminense"], "1963-1982", "Capitaine champion du monde 1970"],
    ["Bobby Moore", "Angleterre", "DC", ["West Ham"], "1958-1978", "Capitaine champion du monde 1966"],
    ["Gordon Banks", "Angleterre", "GB", ["Leicester City", "Stoke City"], "1958-1978", "Coupe du monde 1966"],
    ["Dino Zoff", "Italie", "GB", ["Naples", "Juventus"], "1961-1983", "Euro 1968, Coupe du monde 1982"],
    ["Mario Kempes", "Argentine", "BU", ["Rosario Central", "Valence"], "1970-1996", "Coupe du monde 1978"],
    ["Daniel Passarella", "Argentine", "DC", ["River Plate", "Fiorentina", "Inter"], "1974-1989", "2 Coupes du monde (1978, 1986)"],
    ["Zico", "Brésil", "MO", ["Flamengo", "Udinese"], "1971-1994", "Coupe Libertadores et Coupe intercontinentale 1981"],
    ["Sócrates", "Brésil", "MO", ["Corinthians", "Fiorentina"], "1974-1989", "Capitaine du Brésil 1982"],
    ["Romário", "Brésil", "BU", ["Vasco da Gama", "PSV", "FC Barcelone"], "1985-2009", "Coupe du monde 1994"],
    ["Cafu", "Brésil", "DD", ["São Paulo", "Roma", "AC Milan"], "1989-2008", "2 Coupes du monde (1994, 2002)"],
    ["Roberto Carlos", "Brésil", "DG", ["Palmeiras", "Real Madrid"], "1991-2015", "Coupe du monde 2002"],
    ["Kenny Dalglish", "Écosse", "SA", ["Celtic", "Liverpool"], "1969-1990", "3 Coupes d’Europe avec Liverpool"],
    ["Hugo Sánchez", "Mexique", "BU", ["Atlético Madrid", "Real Madrid"], "1976-1997", "5 fois meilleur buteur de Liga"],
    ["Franco Baresi", "Italie", "DC", ["AC Milan"], "1977-1997", "Coupe du monde 1982, 3 Coupes d’Europe"],
    ["Andrea Pirlo", "Italie", "MC", ["Inter", "AC Milan", "Juventus"], "1995-2017", "Coupe du monde 2006"],
    ["Francesco Totti", "Italie", "SA", ["Roma"], "1992-2017", "Coupe du monde 2006"],
    ["Iker Casillas", "Espagne", "GB", ["Real Madrid", "Porto"], "1998-2020", "Coupe du monde 2010, 2 Euros"],
    ["Carles Puyol", "Espagne", "DC", ["FC Barcelone"], "1999-2014", "Euro 2008, Coupe du monde 2010"],
    ["Sergio Ramos", "Espagne", "DC", ["Séville", "Real Madrid", "Paris Saint-Germain"], "2004-", "Coupe du monde 2010, 2 Euros"],
    ["Raúl", "Espagne", "BU", ["Real Madrid", "Schalke 04"], "1994-2015", "3 Ligues des champions"],
    ["Thierry Henry", "France", "BU", ["Monaco", "Juventus", "Arsenal", "FC Barcelone"], "1994-2014", "Coupe du monde 1998, Euro 2000"],
    ["Patrick Vieira", "France", "MDF", ["AC Milan", "Arsenal", "Juventus", "Inter"], "1993-2011", "Coupe du monde 1998, Euro 2000"],
    ["Lilian Thuram", "France", "DD", ["Monaco", "Parme", "Juventus", "FC Barcelone"], "1991-2008", "Coupe du monde 1998, Euro 2000"],
    ["Kylian Mbappé", "France", "BU", ["Monaco", "Paris Saint-Germain", "Real Madrid"], "2015-", "Coupe du monde 2018"],
    ["Miroslav Klose", "Allemagne", "BU", ["Kaiserslautern", "Werder Brême", "Bayern Munich", "Lazio Rome"], "1999-2016", "Coupe du monde 2014, record de buts en Mondial (16)"],
    ["Philipp Lahm", "Allemagne", "DD", ["Bayern Munich", "VfB Stuttgart"], "2002-2017", "Capitaine champion du monde 2014"],
    ["Toni Kroos", "Allemagne", "MC", ["Bayern Munich", "Bayer Leverkusen", "Real Madrid"], "2007-2024", "Coupe du monde 2014, 6 Ligues des champions"],
    ["Peter Schmeichel", "Danemark", "GB", ["Brøndby", "Manchester United"], "1981-2003", "Euro 1992"],
    ["Arjen Robben", "Pays-Bas", "AD", ["PSV", "Chelsea", "Real Madrid", "Bayern Munich"], "2000-2021", "Ligue des champions 2013"],
    ["Zlatan Ibrahimović", "Suède", "BU", ["Ajax", "Juventus", "Inter", "FC Barcelone", "AC Milan", "Paris Saint-Germain", "Manchester United", "LA Galaxy"], "1999-2023", "Champion dans 4 pays (Pays-Bas, Italie, Espagne, France)"],
    ["Robert Lewandowski", "Pologne", "BU", ["Borussia Dortmund", "Bayern Munich", "FC Barcelone"], "2006-", "Ligue des champions 2020"],
    ["Kevin De Bruyne", "Belgique", "MO", ["Genk", "Chelsea", "Wolfsburg", "Manchester City", "Naples"], "2008-", "Ligue des champions 2023"],
    ["Neymar", "Brésil", "AG", ["Santos", "FC Barcelone", "Paris Saint-Germain", "Al-Hilal"], "2009-", "Ligue des champions 2015, or olympique 2016"],
    ["Luis Suárez", "Uruguay", "BU", ["Ajax", "Liverpool", "FC Barcelone", "Atlético Madrid", "Inter Miami"], "2005-", "Copa América 2011", "legende-luis-suarez-uruguay"],
    ["Javier Zanetti", "Argentine", "DD", ["Talleres", "Inter"], "1992-2014", "Ligue des champions 2010"],
    ["David Beckham", "Angleterre", "MD", ["Manchester United", "Real Madrid", "LA Galaxy", "AC Milan", "Paris Saint-Germain"], "1992-2013", "Ligue des champions 1999"],
    ["Ryan Giggs", "Pays de Galles", "MG", ["Manchester United"], "1990-2014", "2 Ligues des champions"],
    ["Steven Gerrard", "Angleterre", "MC", ["Liverpool", "LA Galaxy"], "1998-2016", "Ligue des champions 2005"],
    ["Wayne Rooney", "Angleterre", "BU", ["Everton", "Manchester United", "DC United", "Derby County"], "2002-2021", "Ligue des champions 2008"],
    ["Eric Cantona", "France", "SA", ["Auxerre", "Marseille", "Leeds United", "Manchester United"], "1983-1997", "4 titres de champion d’Angleterre avec Manchester United"],
    ["Gheorghe Hagi", "Roumanie", "MO", ["Steaua Bucarest", "Real Madrid", "Brescia", "FC Barcelone", "Galatasaray"], "1982-2001", "Quart de finale du Mondial 1994"],
    ["Davor Šuker", "Croatie", "BU", ["Dinamo Zagreb", "Séville", "Real Madrid", "Arsenal"], "1984-2003", "3e du Mondial 1998, meilleur buteur"],
    ["Michael Laudrup", "Danemark", "MO", ["Brøndby", "Juventus", "FC Barcelone", "Real Madrid"], "1981-1998", "Ligue des champions 1992"],
    ["Henrik Larsson", "Suède", "BU", ["Helsingborg", "Feyenoord", "Celtic", "FC Barcelone", "Manchester United"], "1989-2009", "Ligue des champions 2006"],
    ["Jari Litmanen", "Finlande", "SA", ["Reipas Lahti", "Ajax", "FC Barcelone", "Liverpool"], "1987-2011", "Ligue des champions 1995"],
    ["Gareth Bale", "Pays de Galles", "AD", ["Southampton", "Tottenham", "Real Madrid", "LAFC"], "2006-2023", "5 Ligues des champions"],
    ["Roger Milla", "Cameroun", "BU", ["Tonnerre Yaoundé", "Monaco", "Saint-Étienne"], "1970-1996", "2 CAN, quart de finale du Mondial 1990"],
    ["Abedi Pelé", "Ghana", "MO", ["Marseille", "Olympique lyonnais", "Torino"], "1980-2000", "CAN 1982, Ligue des champions 1993"],
    ["Jay-Jay Okocha", "Nigeria", "MO", ["Eintracht Francfort", "Fenerbahçe", "Paris Saint-Germain", "Bolton"], "1992-2008", "Or olympique 1996"],
    ["Nwankwo Kanu", "Nigeria", "BU", ["Ajax", "Inter", "Arsenal"], "1992-2012", "Ligue des champions 1995, or olympique 1996"],
    ["Yaya Touré", "Côte d’Ivoire", "MC", ["Monaco", "FC Barcelone", "Manchester City"], "2001-2019", "Ligue des champions 2009, CAN 2015"],
    ["Mohamed Salah", "Égypte", "AD", ["Bâle", "Chelsea", "Roma", "Liverpool"], "2010-", "Ligue des champions 2019"],
    ["Sadio Mané", "Sénégal", "AG", ["Metz", "Red Bull Salzbourg", "Southampton", "Liverpool", "Bayern Munich", "Al-Nassr"], "2011-", "Ligue des champions 2019, CAN 2021"],
    ["Rabah Madjer", "Algérie", "BU", ["NA Hussein Dey", "Porto", "Valence"], "1978-1992", "Coupe d’Europe 1987, CAN 1990"],
    ["Cha Bum-kun", "Corée du Sud", "BU", ["Darmstadt", "Eintracht Francfort", "Bayer Leverkusen"], "1972-1989", "2 Coupes UEFA"],
    ["Hidetoshi Nakata", "Japon", "MO", ["Perugia", "Roma", "Parme", "Fiorentina", "Bolton"], "1995-2006", "Premier Japonais cadre en Serie A"],
    ["Park Ji-sung", "Corée du Sud", "MC", ["Kyoto Sanga", "PSV", "Manchester United", "QPR"], "2000-2014", "Ligue des champions 2008"],
    ["Ali Daei", "Iran", "BU", ["Persepolis", "Bayern Munich", "Hertha Berlin"], "1988-2007", "Longtemps recordman de buts en sélection"],
    ["Son Heung-min", "Corée du Sud", "AG", ["Hambourg", "Bayer Leverkusen", "Tottenham", "LAFC"], "2010-", "Ligue Europa 2025, capitaine de la Corée du Sud"],
    ["Wynton Rufer", "Nouvelle-Zélande", "BU", ["Aarau", "Werder Brême", "Kaiserslautern"], "1980-1998", "Coupe des vainqueurs de coupe 1992"],
    ["Rafael Márquez", "Mexique", "DC", ["Atlas", "Monaco", "FC Barcelone", "New York Red Bulls"], "1996-2018", "2 Ligues des champions"],
    ["Landon Donovan", "États-Unis", "SA", ["Bayer Leverkusen", "LA Galaxy", "Everton"], "1999-2018", "Recordman de buts de la sélection américaine (partagé)"],
    ["Keylor Navas", "Costa Rica", "GB", ["Saprissa", "Levante", "Real Madrid", "Paris Saint-Germain"], "2005-", "3 Ligues des champions"],
    ["Dwight Yorke", "Trinité-et-Tobago", "BU", ["Aston Villa", "Manchester United", "Blackburn Rovers"], "1989-2009", "Ligue des champions 1999"],
    ["Carlos Valderrama", "Colombie", "MO", ["Deportivo Cali", "Montpellier", "Tampa Bay Mutiny"], "1981-2002", "Capitaine emblématique de la Colombie"],
    ["René Higuita", "Colombie", "GB", ["Atlético Nacional", "Valladolid"], "1985-2010", "Copa Libertadores 1989"],
    ["Enzo Francescoli", "Uruguay", "MO", ["Montevideo Wanderers", "River Plate", "Matra Racing", "Marseille", "Cagliari", "Torino"], "1980-1997", "3 Copa América"],
    ["Diego Forlán", "Uruguay", "BU", ["Independiente", "Manchester United", "Villarreal", "Atlético Madrid", "Inter"], "1998-2019", "Copa América 2011, meilleur joueur du Mondial 2010"],
    ["Alexis Sánchez", "Chili", "AG", ["Cobreloa", "Udinese", "FC Barcelone", "Arsenal", "Manchester United", "Inter", "Marseille"], "2005-", "2 Copa América (2015, 2016)"],
    ["Teófilo Cubillas", "Pérou", "MO", ["Alianza Lima", "Bâle", "Porto", "Fort Lauderdale Strikers"], "1966-1989", "Copa América 1975"],
    ["Mia Hamm", "États-Unis", "BU", ["Washington Freedom"], "1987-2004", "2 Coupes du monde (1991, 1999)"],
    ["Michelle Akers", "États-Unis", "MC", ["Tyresö FF"], "1985-2000", "2 Coupes du monde (1991, 1999)"],
    ["Carli Lloyd", "États-Unis", "MO", ["Houston Dash", "NJ/NY Gotham"], "2003-2021", "2 Coupes du monde (2015, 2019)"],
    ["Alex Morgan", "États-Unis", "BU", ["Portland Thorns", "Orlando Pride", "San Diego Wave"], "2010-2024", "Coupe du monde 2019"],
    ["Birgit Prinz", "Allemagne", "BU", ["FSV Francfort", "Carolina Courage", "1. FFC Francfort"], "1992-2011", "2 Coupes du monde (2003, 2007)"],
    ["Nadine Angerer", "Allemagne", "GB", ["Bayern Munich", "Turbine Potsdam", "Portland Thorns"], "1995-2015", "2 Coupes du monde (2003, 2007)"],
    ["Homare Sawa", "Japon", "MO", ["INAC Kobe", "Atlanta Beat"], "1991-2015", "Coupe du monde 2011"],
    ["Sun Wen", "Chine", "BU", ["Shanghai", "Atlanta Beat"], "1989-2006", "Finale du Mondial 1999, meilleure joueuse et buteuse"],
    ["Christine Sinclair", "Canada", "BU", ["Portland Thorns"], "2000-2024", "Or olympique 2020, record de buts en sélection"],
    ["Formiga", "Brésil", "MDF", ["São Paulo", "Paris Saint-Germain"], "1993-2021", "7 Coupes du monde disputées"],
    ["Sam Kerr", "Australie", "BU", ["Perth Glory", "Chicago Red Stars", "Chelsea"], "2009-", "Capitaine de l’Australie, Souliers d’or en 3 championnats"],
    ["Wendie Renard", "France", "DC", ["Olympique lyonnais"], "2006-", "8 Ligues des champions avec Lyon"]
  ].map(function (l) { return { id: l[6] || 'legende-' + slug(l[0]), type: 'joueur', nom: l[0], nationalite: l[1], poste: l[2], clubsHistoriques: l[3], epoque: l[4], palmares: l[5], club: null, age: null, numero: null, source: SOURCE_CURE, maj: '2026-12-25', fiabilite: 'confirme' }; });
  /* Héros nationaux : un par pays ayant participé à la Coupe du monde
     masculine (1930-2022) sans légende ci-dessus. Badge discret joueur. */
  var HEROS_NATIONAUX = [
    ["Dragan Stojković", "Serbie", "MO", ["Étoile Rouge de Belgrade", "Olympique de Marseille", "Nagoya Grampus"], "1982-2001", "Coupe d’Europe 1991, quart de finale du Mondial 1990", "heros-dragan-stojkovic"],
    ["Stéphane Chapuisat", "Suisse", "BU", ["Lausanne-Sport", "Bayer Uerdingen", "Borussia Dortmund"], "1987-2006", "Ligue des champions 1997", "heros-stephane-chapuisat"],
    ["Angelos Charisteas", "Grèce", "BU", ["Aris Salonique", "Werder Brême", "Ajax Amsterdam"], "1997-2013", "But vainqueur de l’Euro 2004", "heros-angelos-charisteas"],
    ["Robbie Keane", "Irlande", "BU", ["Wolverhampton", "Tottenham Hotspur", "Los Angeles Galaxy"], "1997-2018", "Meilleur buteur de l’Irlande, Mondial 2002", "heros-robbie-keane"],
    ["Andrey Arshavin", "Russie", "MO", ["Zénith Saint-Pétersbourg", "Arsenal"], "2000-2018", "Coupe UEFA 2008, demi-finale de l’Euro 2008", "heros-andrey-arshavin"],
    ["Marek Hamšík", "Slovaquie", "MO", ["Slovan Bratislava", "Naples", "Trabzonspor"], "2004-2023", "Capitaine au Mondial 2010, icône de Naples", "heros-marek-hamsik"],
    ["Zlatko Zahovič", "Slovénie", "MO", ["Partizan Belgrade", "FC Porto", "Valence", "Benfica"], "1989-2005", "Euro 2000 et Mondial 2002, premiers grands tournois slovènes", "heros-zlatko-zahovic"],
    ["Rüştü Reçber", "Turquie", "GB", ["Antalyaspor", "Fenerbahçe", "FC Barcelone", "Beşiktaş"], "1991-2012", "Troisième du Mondial 2002", "heros-rustu-recber"],
    ["Eiður Guðjohnsen", "Islande", "BU", ["Bolton Wanderers", "Chelsea", "FC Barcelone"], "1994-2016", "Ligue des champions 2009, Euro 2016", "heros-eiur-gujohnsen"],
    ["José Luis Chilavert", "Paraguay", "GB", ["San Lorenzo", "Real Saragosse", "Vélez Sarsfield", "Strasbourg"], "1982-2004", "Gardien buteur, Mondiaux 1998 et 2002", "heros-jose-luis-chilavert"],
    ["Antonio Valencia", "Équateur", "AD", ["Wigan Athletic", "Manchester United"], "2003-2021", "Premier League et Ligue Europa avec Manchester United", "heros-antonio-valencia"],
    ["Marco Etcheverry", "Bolivie", "MO", ["Bolívar", "Albacete", "D.C. United"], "1986-2004", "Mondial 1994, icône de D.C. United", "heros-marco-etcheverry"],
    ["Carlos Pavón", "Honduras", "BU", ["Real España", "Morelia", "Los Angeles Galaxy"], "1992-2012", "Figure du Honduras au Mondial 2010", "heros-carlos-pavon"],
    ["Jorge González", "Salvador", "MO", ["CD FAS", "Cadix"], "1975-2000", "Mondial 1982, icône de Cadix", "heros-jorge-gonzalez"],
    ["Román Torres", "Panama", "DC", ["Millonarios", "Seattle Sounders"], "2005-2025", "But de la qualification au Mondial 2018, capitaine au Mondial", "heros-roman-torres"],
    ["Theodore Whitmore", "Jamaïque", "MO", ["Seba United", "Hull City", "Livingston"], "1993-2006", "Doublé au Mondial 1998 contre le Japon", "heros-theodore-whitmore"],
    ["Héctor Socorro", "Cuba", "BU", ["Iberia La Habana", "Puentes Grandes"], "1933-1939", "Quart de finale du Mondial 1938", "heros-hector-socorro"],
    ["Emmanuel Sanon", "Haïti", "BU", ["Don Bosco", "Beerschot"], "1971-1983", "But contre l’Italie au Mondial 1974", "heros-emmanuel-sanon"],
    ["Mustapha Hadji", "Maroc", "MO", ["Nancy", "Sporting CP", "Deportivo La Corogne", "Coventry City"], "1991-2010", "Ballon d’or africain 1998", "heros-mustapha-hadji"],
    ["Tarak Dhiab", "Tunisie", "MO", ["Espérance de Tunis", "Al-Ahli Djeddah"], "1972-1990", "Meilleur joueur africain 1977, Mondial 1978", "heros-tarak-dhiab"],
    ["Lucas Radebe", "Afrique du Sud", "DC", ["Kaizer Chiefs", "Leeds United"], "1989-2005", "Capitaine de Leeds et de l’Afrique du Sud", "heros-lucas-radebe"],
    ["Fabrice Akwa", "Angola", "BU", ["Benfica", "Al-Wakrah"], "1994-2010", "But de la qualification au Mondial 2006", "heros-fabrice-akwa"],
    ["Emmanuel Adebayor", "Togo", "BU", ["Metz", "Monaco", "Arsenal", "Manchester City", "Tottenham Hotspur"], "2001-2023", "Ballon d’or africain 2008, Mondial 2006", "heros-emmanuel-adebayor"],
    ["Ndaye Mulamba", "RD Congo", "BU", ["AS Vita Club"], "1972-1982", "9 buts à la CAN 1974, Mondial 1974", "heros-ndaye-mulamba"],
    ["Saeed Al-Owairan", "Arabie saoudite", "AD", ["Al-Shabab"], "1988-2001", "But solo contre la Belgique au Mondial 1994", "heros-saeed-al-owairan"],
    ["Pak Doo-ik", "Corée du Nord", "BU", ["Moranbong"], "1963-1969", "But vainqueur contre l’Italie au Mondial 1966", "heros-pak-doo-ik"],
    ["Younis Mahmoud", "Irak", "BU", ["Al-Talaba", "Al-Gharafa", "Al-Ahli Doha"], "2001-2016", "Capitaine champion d’Asie 2007", "heros-younis-mahmoud"],
    ["Faisal Al-Dakhil", "Koweït", "BU", ["Qadsia SC"], "1973-1989", "CAN 1980, Mondial 1982", "heros-faisal-al-dakhil"],
    ["Ali Mabkhout", "Émirats arabes unis", "BU", ["Al-Jazira"], "2009-", "Meilleur buteur de l’histoire des Émirats", "heros-ali-mabkhout"],
    ["Hassan Al-Haydos", "Qatar", "MO", ["Al-Sadd"], "2007-", "Capitaine champion d’Asie 2019 et 2023", "heros-hassan-al-haydos"],
    ["Bambang Pamungkas", "Indonésie", "BU", ["Persija Jakarta", "Selangor"], "1999-2019", "Icône de Persija et de l’Indonésie", "heros-bambang-pamungkas"],
    ["Mordechai Spiegler", "Israël", "BU", ["Maccabi Netanya", "Paris Saint-Germain", "New York Cosmos"], "1963-1978", "But d’Israël au Mondial 1970", "heros-mordechai-spiegler"],
    ["Edin Džeko", "Bosnie-Herzégovine", "BU", ["Wolfsburg", "Manchester City", "Roma", "Inter Milan", "Fenerbahçe"], "2003-", "Mondial 2014, Premier League avec Manchester City", "heros-edin-dzeko"]
  ].map(function (l) { return { id: l[6], type: 'joueur', nom: l[0], nationalite: l[1], poste: l[2], clubsHistoriques: l[3], epoque: l[4], palmares: l[5], club: null, age: null, numero: null, herosNational: true, source: SOURCE_CURE, maj: '2026-12-25', fiabilite: 'confirme' }; });
  var LEGENDES = LEGENDES_BASE.concat(HEROS_NATIONAUX);
  var ENTRAINEURS = EXTRACT.coachs.map(function (c) { return { id: 'coach-' + slug(c[0]), type: 'entraineur', nom: c[0], nationalite: c[1], formation: c[2], resume: c[3], statut: c[4], source: { nom: 'Base entraîneurs iFutiball, cartes manager eFootball vérifiées', date: '2026-12-21', fiabilite: 'confirme' }, maj: '2026-12-21' }; });
  var SELECTIONS = [
    ['France','UEFA','FFF'],['Brésil','CONMEBOL','CBF'],['Argentine','CONMEBOL','AFA'],['Espagne','UEFA','RFEF'],['Angleterre','UEFA','FA'],['Allemagne','UEFA','DFB'],['Italie','UEFA','FIGC'],['Portugal','UEFA','FPF'],['Pays-Bas','UEFA','KNVB'],['Belgique','UEFA','URBSFA'],['Croatie','UEFA','HNS'],['Uruguay','CONMEBOL','AUF'],['Mexique','CONCACAF','FMF'],['États-Unis','CONCACAF','USSF'],['Maroc','CAF','FRMF'],['Sénégal','CAF','FSF'],['Cameroun','CAF','FECAFOOT'],['Côte d’Ivoire','CAF','FIF'],['Nigeria','CAF','NFF'],['Japon','AFC','JFA'],['Corée du Sud','AFC','KFA'],['Haïti','CONCACAF','FHF'],['Canada','CONCACAF','Canada Soccer'],['Danemark','UEFA','DBU']
  ].map(function (s) { return { id: 'selection-' + slug(s[0]), type: 'selection', nom: s[0], confederation: s[1], federation: s[2], source: SOURCE_CURE, maj: '2026-12-23' }; });
  var COMPETITIONS = LIGUES.concat([
    ['Ligue des champions','UEFA','Europe','Groupes puis élimination directe'],['Europa League','UEFA','Europe','Groupes puis élimination directe'],['Conference League','UEFA','Europe','Groupes puis élimination directe'],
    ['Coupe du monde','FIFA','Monde','Groupes puis élimination directe, tous les 4 ans'],['Euro','UEFA','Europe','Groupes puis élimination directe, tous les 4 ans'],
    ['Copa América','CONMEBOL','Amérique du Sud','Groupes puis élimination directe'],['CAN','CAF','Afrique','Groupes puis élimination directe'],['Gold Cup','CONCACAF','Amérique du Nord et centrale','Groupes puis élimination directe'],
    ['Coupe du monde féminine','FIFA','Monde','Groupes puis élimination directe, tous les 4 ans']
  ].map(function (c) { return { id: 'competition-' + slug(c[0]), type: 'competition', nom: c[0], organisateur: c[1], zone: c[2], format: c[3], source: SOURCE_CURE, maj: '2026-12-23' }; }));
  var STADES = [
    ['Camp Nou','Barcelone','Espagne','FC Barcelone',99354,1957],['Santiago Bernabéu','Madrid','Espagne','Real Madrid',83186,1947],['Wembley','Londres','Angleterre','Sélection d’Angleterre',90000,2007],
    ['Old Trafford','Manchester','Angleterre','Manchester United',74310,1910],['Anfield','Liverpool','Angleterre','Liverpool',61276,1884],['Parc des Princes','Paris','France','Paris Saint-Germain',47929,1972],
    ['Stade Vélodrome','Marseille','France','Olympique de Marseille',67394,1937],['San Siro','Milan','Italie','AC Milan et Inter',75923,1926],['Signal Iduna Park','Dortmund','Allemagne','Borussia Dortmund',81365,1974],
    ['Allianz Arena','Munich','Allemagne','Bayern Munich',75024,2005],['Estádio da Luz','Lisbonne','Portugal','Benfica',64642,2003],['Johan Cruyff Arena','Amsterdam','Pays-Bas','Ajax',55865,1996],
    ['Celtic Park','Glasgow','Écosse','Celtic',60411,1892],['Maracanã','Rio de Janeiro','Brésil','Flamengo et Fluminense',78838,1950],['La Bombonera','Buenos Aires','Argentine','Boca Juniors',54000,1940],
    ['Azteca','Mexico','Mexique','Club América et sélection du Mexique',83264,1966],['Stade Mohammed V','Casablanca','Maroc','Raja et Wydad',45000,1955],['FNB Stadium','Johannesburg','Afrique du Sud','Kaizer Chiefs',94736,1989],
    ['Saitama Stadium','Saitama','Japon','Urawa Red Diamonds',63700,2001],['MetLife Stadium','East Rutherford','États-Unis',null,82500,2010]
  ].map(function (s) { return { id: 'stade-' + slug(s[0]), type: 'stade', nom: s[0], ville: s[1], pays: s[2], clubResident: s[3], capacite: s[4], inauguration: s[5], capaciteNote: 'capacité usuelle publiée, peut varier selon configuration', source: SOURCE_CURE, maj: '2026-12-23' }; });
  var MAILLOTS = [
    ['Real Madrid','domicile','blanc','#ffffff'],['FC Barcelone','domicile','bleu et grenat','#a50044'],['Paris Saint-Germain','domicile','bleu marine, bande centrale','#004170'],
    ['Olympique de Marseille','domicile','blanc, accents ciel','#2faee0'],['Liverpool','domicile','rouge','#c8102e'],['Arsenal','domicile','rouge, manches blanches','#ef0107'],
    ['Chelsea','domicile','bleu royal','#034694'],['Manchester City','domicile','bleu ciel','#6cabdd'],['Juventus','domicile','rayures noir et blanc','#111111'],
    ['AC Milan','domicile','rayures rouge et noir','#fb090b'],['Inter','domicile','rayures bleu et noir','#0068a8'],['Bayern Munich','domicile','rouge','#dc052d'],
    ['Borussia Dortmund','domicile','jaune et noir','#fde100'],['Ajax','domicile','blanc, bande rouge centrale','#d2122e'],['Celtic','domicile','cerceaux vert et blanc','#018749'],
    ['France','domicile','bleu','#002654'],['Brésil','domicile','jaune, short bleu','#ffdf00'],['Argentine','domicile','rayures ciel et blanc','#75aadb'],
    ['Allemagne','domicile','blanc','#ffffff'],['Pays-Bas','domicile','orange','#ff6600']
  ].map(function (m) { return { id: 'maillot-' + slug(m[0]) + '-' + m[1], type: 'maillot', nom: 'Maillot ' + m[0], equipe: m[0], genre: m[1], couleurs: m[2], couleurDominante: m[3], saison: 'identité classique, saison non figée', visuel: 'repli dessiné, aucune image copiée', source: SOURCE_CURE, maj: '2026-12-23' }; });
  var RECORDS = [
    ['Plus de Coupes du monde gagnées par un joueur','Pelé, 3 titres','1958-1970','Coupe du monde masculine'],
    ['Plus de buts en Coupe du monde masculine','Miroslav Klose, 16 buts','2002-2014','Coupe du monde masculine'],
    ['Plus de Ballons d’Or','Lionel Messi, 8','2009-2023','Ballon d’Or France Football'],
    ['Plus de Ligues des champions par un club','Real Madrid, 15 titres','1956-2024','Coupe d’Europe des clubs champions et Ligue des champions'],
    ['Plus de buts en une saison de Premier League','Erling Haaland, 36 buts','2022-2023','Premier League, saison de 38 journées'],
    ['Plus de buts en une saison de Liga','Lionel Messi, 50 buts','2011-2012','LaLiga'],
    ['Joueur le plus capé en sélection masculine','Cristiano Ronaldo, plus de 200 sélections','2003-','Équipe nationale masculine, compteur évolutif'],
    ['Plus longue invincibilité en championnat anglais','Arsenal, 49 matchs sans défaite','2003-2004','Premier League'],
    ['Plus de titres de champion d’Angleterre','Liverpool et Manchester United, 20 chacun','1892-2025','Première division anglaise, First Division puis Premier League'],
    ['Premier vainqueur de la Coupe du monde','Uruguay','1930','Coupe du monde masculine'],
    ['Plus de buts en carrière officielle reconnus par l’IFFHS','Cristiano Ronaldo, plus de 900 buts','2002-','Matchs officiels club et sélection, compteur évolutif'],
    ['Gardien seul Ballon d’Or','Lev Yachine','1963','Ballon d’Or France Football']
  ].map(function (r) { return { id: 'record-' + slug(r[0]), type: 'record', nom: r[0], valeur: r[1], periode: r[2], perimetre: r[3], source: SOURCE_CURE, maj: '2026-12-23', fiabilite: 'confirme' }; });

  var TOUT = JOUEURS.concat(LEGENDES, CLUBS, SELECTIONS, COMPETITIONS, ENTRAINEURS, STADES, MAILLOTS, RECORDS);
  var parId = {}; TOUT.forEach(function (e) { parId[e.id] = e; });
  var index = TOUT.map(function (e) { return { e: e, cle: norm(e.nom + ' ' + (e.nationalite || '') + ' ' + (e.pays || '') + ' ' + (e.ville || '') + ' ' + (e.equipe || '') + ' ' + (clubParId[e.club] ? clubParId[e.club].nom : '')) }; });

  function valider() {
    var erreurs = [], ids = {}, noms = {};
    TOUT.forEach(function (e) {
      if (!e.id || !e.type || !e.nom) erreurs.push('fiche incomplète ' + (e.id || '?'));
      if (ids[e.id]) erreurs.push('id doublon ' + e.id); ids[e.id] = 1;
      if (e.type === 'joueur' && e.club && !clubParId[e.club]) erreurs.push('club inconnu ' + e.nom);
      if (!e.source || !e.source.nom) erreurs.push('source manquante ' + e.nom);
      var cle = e.type + '|' + norm(e.nom) + '|' + (e.club || (norm(e.nationalite || '') + '|' + (e.epoque || '')));
      if (noms[cle]) erreurs.push('doublon probable ' + e.nom); noms[cle] = 1;
    });
    return { ok: erreurs.length === 0, erreurs: erreurs, total: TOUT.length };
  }
  function rechercher(q, filtresBrut) {
    var filtres = objetF(filtresBrut);
    var nq = norm(q), mots = nq.split(' ').filter(Boolean);
    var res = index.filter(function (x) {
      var e = x.e;
      if (filtres.type && e.type !== filtres.type) return false;
      if (filtres.nationalite && norm(e.nationalite) !== norm(filtres.nationalite)) return false;
      if (filtres.poste && e.poste !== filtres.poste) return false;
      if (filtres.club && e.club !== filtres.club && e.id !== filtres.club) return false;
      if (filtres.championnat && e.championnat !== filtres.championnat && e.ligue !== filtres.championnat) return false;
      if (filtres.epoque === 'actuel' && e.epoque !== 'actuel') return false;
      if (filtres.epoque === 'legende' && !(e.type === 'joueur' && e.epoque !== 'actuel')) return false;
      if (filtres.ageMax != null && Number.isFinite(Number(filtres.ageMax))
        && !(e.age != null && nombreF(e.age) <= Number(filtres.ageMax))) return false;
      if (filtres.ageMin != null && Number.isFinite(Number(filtres.ageMin))
        && !(e.age != null && nombreF(e.age) >= Number(filtres.ageMin))) return false;
      if (filtres.palmares && !(e.palmares && (typeof e.palmares === 'string'
        || nombreF(objetF(e.palmares).ligueDesChampions) > 0
        || nombreF(objetF(e.palmares).championnats) > 0))) return false;
      if (!mots.length) return true;
      return mots.every(function (m) { if (x.cle.indexOf(m) >= 0) return true; if (m.length < 4) return false; return x.cle.split(' ').some(function (w) { return Math.abs(w.length - m.length) <= 1 && distance(m, w) <= 1; }); });
    }).map(function (x) { return x.e; });
    var suggestions = [];
    if (!res.length && nq.length >= 3) suggestions = index.map(function (x) { return { e: x.e, d: Math.min.apply(null, x.cle.split(' ').map(function (w) { return distance(nq, w); })) }; })
      .filter(function (x) { return x.d <= 2; }).sort(function (a, b) { return a.d - b.d; }).slice(0, 5).map(function (x) { return x.e; });
    return { resultats: res, total: res.length, suggestions: suggestions };
  }
  function relations(eBrut) {
    var e = objetF(eBrut);
    if (!chaineF(e.type,40)) return {};
    var r = {};
    if (e.type === 'joueur' && e.club) {
      r.club = clubParId[e.club];
      r.coequipiers = JOUEURS.filter(function (j) { return j.club === e.club && j.id !== e.id; }).slice(0, 12);
      r.competition = parId[e.championnat] || null;
      r.selection = SELECTIONS.filter(function (s) { return norm(s.nom) === norm(e.nationalite); })[0] || null;
      r.entraineurs = ENTRAINEURS.filter(function (c) { return r.club
        && norm(c.statut).indexOf(norm(chaineF(r.club.nom,60).split(' ')[0])) >= 0; }).slice(0, 3);
    }
    if (e.type === 'club') {
      r.effectif = JOUEURS.filter(function (j) { return j.club === e.id; });
      r.competition = parId[e.ligue] || null;
      r.stade = STADES.filter(function (s) { return norm(s.clubResident || '')
        .indexOf(norm(chaineF(e.nom,60).split(' ')[0])) >= 0; })[0] || null;
      r.maillot = MAILLOTS.filter(function (m) { return norm(m.equipe) === norm(e.nom); })[0] || null;
    }
    if (e.type === 'selection') r.joueurs = JOUEURS.filter(function (j) { return norm(j.nationalite) === norm(e.nom); }).slice(0, 24);
    if (e.type === 'competition') r.clubs = CLUBS.filter(function (c) { return c.ligue === e.id; });
    if (e.type === 'stade') r.club = CLUBS.filter(function (c) { return norm(e.clubResident || '')
      .indexOf(norm(chaineF(c.nom,60).split(' ')[0])) >= 0; })[0] || null;
    return r;
  }
  var vus = {};
  function aleatoire(criteresBrut, rngBrut) {
    var criteres = objetF(criteresBrut), rng = rngSainF(rngBrut);
    var pool = rechercher(chaineF(criteres.recherche,120), criteres).resultats;
    if (criteres.mecanique) pool = pool.filter(function (e) {
      return MECANIQUES[criteres.mecanique]
        && tableauF(MECANIQUES[criteres.mecanique].types).indexOf(e.type) >= 0; });
    var frais = pool.filter(function (e) { return !vus[e.id]; });
    if (!frais.length) { pool.forEach(function (e) { delete vus[e.id]; }); frais = pool; }
    if (!frais.length) return null;
    var choix = frais[Math.floor(rng() * frais.length)]; vus[choix.id] = 1; return choix;
  }
  var MECANIQUES = {
    'deviner-joueur': { types: ['joueur'], libelle: 'Deviner un joueur' }, 'retrouver-club': { types: ['club'], libelle: 'Retrouver un club' },
    'reconnaitre-maillot': { types: ['maillot'], libelle: 'Reconnaître un maillot' }, 'identifier-stade': { types: ['stade'], libelle: 'Identifier un stade' },
    'deviner-nationalite': { types: ['joueur', 'selection'], libelle: 'Deviner une nationalité' }, 'reconstituer-carriere': { types: ['joueur'], libelle: 'Reconstituer une carrière' },
    'retrouver-coequipiers': { types: ['joueur', 'club'], libelle: 'Retrouver les coéquipiers' }, 'quiz-stats': { types: ['record', 'club'], libelle: 'Quiz statistiques' },
    'classement-joueurs': { types: ['joueur'], libelle: 'Classement de joueurs' }, 'composition-xi': { types: ['joueur'], libelle: 'Composition d’un XI' },
    'mercato': { types: ['joueur', 'club'], libelle: 'Mercato' }, 'encheres': { types: ['joueur'], libelle: 'Enchères' },
    'defis-historiques': { types: ['joueur', 'record', 'competition'], libelle: 'Défis historiques' }, 'imposteur': { types: ['joueur', 'club', 'selection'], libelle: 'Jeu d’imposteur' }
  };
  function compositionXI(clubId, rngBrut) {
    var rng = rngSainF(rngBrut); void rng;
    var eff = JOUEURS.filter(function (j) { return j.club === clubId; });
    var schema = ['GB','DG','DC','DC','DD','MDF','MC','MO','AG','BU','AD'], pris = {}, xi = [];
    schema.forEach(function (poste) {
      var cands = eff.filter(function (j) { return j.poste === poste && !pris[j.id]; });
      if (!cands.length) cands = eff.filter(function (j) { return !pris[j.id]; });
      if (cands.length) { var j = cands[0]; pris[j.id] = 1; xi.push({ poste: poste, joueur: j }); }
    });
    return xi;
  }
  function stats() { var s = {}; TOUT.forEach(function (e) { s[e.type] = (s[e.type] || 0) + 1; }); s.total = TOUT.length; return s; }

  /* ---------- Interface exploration ---------- */
  function esc(s) { return String(s == null ? '—' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  function initiales(nom) { return chaineF(nom,60).split(' ').filter(Boolean)
    .slice(0, 2).map(function (w) { return w[0]; }).join('').toUpperCase() || '?'; }
  var TYPE_LABEL = { joueur: 'Joueur', club: 'Club', selection: 'Sélection', competition: 'Compétition', entraineur: 'Entraîneur', stade: 'Stade', maillot: 'Maillot', record: 'Record' };
  function sousTitre(eBrut) {
    var e = objetF(eBrut);
    if (e.type === 'joueur') return [chaineF(e.posteLabel,60) || chaineF(e.poste,20),
      clubParId[e.club] ? clubParId[e.club].nom
        : tableauF(e.clubsHistoriques).filter(function (x) { return chaineF(x,60); }).join(', '),
      chaineF(e.nationalite,60),
      nombreF(e.age) ? nombreF(e.age) + ' ans' : chaineF(e.epoque,40),
      e.herosNational ? '⭐ Héros national' : '']
      .filter(Boolean).join(' · ');
    if (e.type === 'club') return [chaineF(e.ville,60), chaineF(e.pays,60),
      parId[e.ligue] ? parId[e.ligue].nom : ''].filter(Boolean).join(' · ');
    if (e.type === 'stade') return [chaineF(e.ville,60), chaineF(e.pays,60),
      nombreF(e.capacite) ? nombreF(e.capacite).toLocaleString('fr-FR') + ' places' : '']
      .filter(Boolean).join(' · ');
    if (e.type === 'maillot') return chaineF(e.genre,40) + ' · ' + chaineF(e.couleurs,80);
    if (e.type === 'record') return chaineF(e.valeur,80) + ' · ' + chaineF(e.periode,60);
    return [e.pays, e.zone, e.confederation, e.nationalite, e.format]
      .map(function (x) { return chaineF(x,80); }).filter(Boolean).join(' · ');
  }
  function carte(eBrut) {
    var e = objetF(eBrut);
    var coul = couleurValideF(e.couleur) || couleurValideF(e.couleurDominante) || '#22c55e';
    return '<button class="foot-carte" type="button" data-foot="' + esc(e.id) + '"><span class="foot-avatar" style="background:' + coul + '">' + esc(initiales(e.nom)) + '</span>' +
      '<span class="foot-txt"><b>' + esc(e.nom) + '</b><small>' + esc(TYPE_LABEL[e.type] || e.type) + ' · ' + esc(sousTitre(e)) + '</small></span></button>';
  }
  var etatUI = { q: '', type: '', poste: '', nationalite: '', page: 24 };
  function ouvrir() {
    var f = document.querySelector('#feuille-football');
    if (!f) {
      f = document.createElement('section'); f.className = 'feuille feuille-large'; f.id = 'feuille-football';
      document.body.appendChild(f);
    }
    var s = stats();
    var filtres = { type: etatUI.type, poste: etatUI.poste, nationalite: etatUI.nationalite };
    var r = rechercher(etatUI.q, filtres);
    var nats = Array.from(new Set(JOUEURS.map(function (j) { return j.nationalite; }))).sort();
    f.innerHTML = '<h2>⚽ Bibliothèque football</h2>' +
      '<p>' + nombreF(JOUEURS.length).toLocaleString('fr-FR') + ' joueurs, ' + nombreF(LEGENDES_BASE.length) + ' légendes, ' + nombreF(HEROS_NATIONAUX.length) + ' héros nationaux, ' + nombreF(s.club) + ' clubs, ' + nombreF(s.entraineur) + ' entraîneurs, ' + nombreF(s.selection) + ' sélections, ' + nombreF(s.competition) + ' compétitions, ' + nombreF(s.stade) + ' stades, ' + nombreF(s.maillot) + ' maillots, ' + nombreF(s.record) + ' records. </p>' +
      '<input class="rech-input" id="foot-q" type="search" autocomplete="off" placeholder="Joueur, club, stade, record… (fautes tolérées)" value="' + esc(etatUI.q === '' ? '' : etatUI.q) + '">' +
      '<div class="filtres"><label>Type<select id="foot-type"><option value="">Tous</option>' + Object.keys(TYPE_LABEL).map(function (t) { return '<option value="' + esc(t) + '"' + (etatUI.type === t ? ' selected' : '') + '>' + esc(TYPE_LABEL[t]) + 's</option>'; }).join('') + '</select></label>' +
      '<label>Poste<select id="foot-poste"><option value="">Tous</option>' + POSTES.map(function (p) { return '<option value="' + esc(p.code) + '"' + (etatUI.poste === p.code ? ' selected' : '') + '>' + esc(p.code) + ' · ' + esc(p.label) + '</option>'; }).join('') + '</select></label>' +
      '<label>Nationalité<select id="foot-nat"><option value="">Toutes</option>' + nats.map(function (n) { return '<option' + (etatUI.nationalite === n ? ' selected' : '') + '>' + esc(n) + '</option>'; }).join('') + '</select></label></div>' +
      '<p role="status">' + nombreF(r.total) + ' résultat' + (r.total > 1 ? 's' : '') + (r.total > etatUI.page ? ' · ' + nombreF(etatUI.page) + ' affichés' : '') + '</p>' +
      '<div class="foot-liste">' + r.resultats.slice(0, etatUI.page).map(carte).join('') + '</div>' +
      (r.suggestions.length ? '<p>Aucun résultat exact. Tu cherchais peut-être :</p>' + r.suggestions.map(carte).join('') : '') +
      (r.total > etatUI.page ? '<button class="suggestion" type="button" id="foot-plus">Afficher plus</button>' : '') +
      '<h3>Requêtes mini-jeux, exemples vivants</h3><div class="foot-meca">' +
      Object.keys(MECANIQUES).map(function (m) { return '<button class="suggestion" type="button" data-meca="' + esc(m) + '">' + esc(MECANIQUES[m].libelle) + '</button>'; }).join('') + '</div>' +
      '<div id="foot-detail"></div><button class="fermer" type="button" data-fermer>Fermer</button>';
    f.classList.add('ouvert'); var fond = document.querySelector('#fond'); if (fond) fond.classList.add('ouvert');
    var timer = null;
    f.querySelector('#foot-q').addEventListener('input', function (ev) {
      clearTimeout(timer);
      var valeur = ev.target.value;
      timer = setTimeout(function () { etatUI.q = valeur; etatUI.page = 24; ouvrir();
        var inp = document.querySelector('#foot-q');
        if (inp) { inp.focus();
          try { inp.setSelectionRange(inp.value.length, inp.value.length); } catch (e) {} }
      }, 180); });
    [['#foot-type', 'type'], ['#foot-poste', 'poste'], ['#foot-nat', 'nationalite']].forEach(function (p) {
      f.querySelector(p[0]).addEventListener('change', function (ev) { etatUI[p[1]] = ev.target.value; etatUI.page = 24; ouvrir(); });
    });
    var plus = f.querySelector('#foot-plus'); if (plus) plus.onclick = function () { etatUI.page += 24; ouvrir(); };
    f.querySelectorAll('[data-foot]').forEach(function (b) { b.onclick = function () { detail(parId[b.dataset.foot]); }; });
    f.querySelectorAll('[data-meca]').forEach(function (b) { b.onclick = function () {
      var e = aleatoire({ mecanique: b.dataset.meca });
      if (e) { detail(e, 'Tirage « ' + MECANIQUES[b.dataset.meca].libelle + ' », sans répétition tant que le vivier n’est pas épuisé :'); }
    }; });
    var fermer = f.querySelector('[data-fermer]'); if (fermer) fermer.onclick = function () { f.classList.remove('ouvert'); if (fond) fond.classList.remove('ouvert'); };
  }
  function ligneRel(titre, items) {
    if (!tableauF(items).length) return '';
    return '<h4>' + esc(titre) + '</h4><div class="foot-liste">' + tableauF(items).slice(0, 12).map(carte).join('') + '</div>';
  }
  function detail(eBrut, intro) {
    var e = objetF(eBrut);
    if (!chaineF(e.id,140)) return;
    var zone = document.querySelector('#foot-detail'); if (!zone) return;
    var r = relations(e);
    var champs = [];
    Object.keys(e).forEach(function (k) {
      if (['id', 'type', 'nom', 'source', 'palmares', 'herosNational'].indexOf(k) >= 0) return;
      var v = e[k]; if (v == null || v === '') v = '—';
      if (Array.isArray(v)) v = v.map(function (x) { return chaineF(x,120); }).join(', ');
      else if (v && typeof v === 'object') v = '—';
      if (k === 'club' && clubParId[v]) v = clubParId[v].nom;
      if (k === 'championnat' || k === 'ligue') v = parId[v] ? parId[v].nom : v;
      champs.push('<div class="foot-champ"><span>' + esc(k) + '</span><b>' + esc(v) + '</b></div>');
    });
    var palm = '';
    if (e.palmares && typeof e.palmares === 'object') palm = '<p>🏆 ' + nombreF(e.palmares.championnats) + ' championnats · ' + nombreF(e.palmares.coupes) + ' coupes · ' + nombreF(e.palmares.ligueDesChampions) + ' Ligue des champions · ' + nombreF(e.palmares.europaLeague) + ' Europa · ' + nombreF(e.palmares.conferenceLeague) + ' Conférence</p>';
    else if (e.palmares) palm = '<p>🏆 ' + esc(e.palmares) + '</p>';
    zone.innerHTML = (intro ? '<p>' + esc(intro) + '</p>' : '') + '<h3>' + esc(e.nom) + '</h3><p>' + esc(TYPE_LABEL[e.type] || e.type) + ' · ' + esc(sousTitre(e)) + '</p>' + palm +
      '<div class="foot-champs">' + champs.join('') + '</div>' +
      ligneRel('Club', r.club ? [r.club] : []) + ligneRel('Compétition', r.competition ? [r.competition] : []) +
      ligneRel('Sélection', r.selection ? [r.selection] : []) + ligneRel('Coéquipiers', r.coequipiers) +
      ligneRel('Effectif', r.effectif) + ligneRel('Joueurs de la sélection', r.joueurs) +
      ligneRel('Clubs de la compétition', r.clubs) + ligneRel('Stade', r.stade ? [r.stade] : []) +
      ligneRel('Maillot', r.maillot ? [r.maillot] : []) + ligneRel('Entraîneur lié', r.entraineurs);
    zone.querySelectorAll('[data-foot]').forEach(function (b) { b.onclick = function () { detail(parId[b.dataset.foot]); }; });
    zone.scrollIntoView({ behavior: 'smooth', block: 'start' });
  }

  var api = { JOUEURS: JOUEURS, LEGENDES: LEGENDES, HEROS_NATIONAUX: HEROS_NATIONAUX, HEROS_NATIONAUX: HEROS_NATIONAUX, HEROS_NATIONAUX: HEROS_NATIONAUX, HEROS_NATIONAUX: HEROS_NATIONAUX, CLUBS: CLUBS, SELECTIONS: SELECTIONS, COMPETITIONS: COMPETITIONS, ENTRAINEURS: ENTRAINEURS, STADES: STADES, MAILLOTS: MAILLOTS, RECORDS: RECORDS, POSTES: POSTES, MECANIQUES: MECANIQUES,
    rechercher: rechercher, relations: relations, aleatoire: aleatoire, compositionXI: compositionXI, valider: valider, stats: stats, ouvrir: ouvrir, parId: function (id) { return parId[id]; } };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  global.QIDUEL_FOOT = api;
})(typeof window !== 'undefined' ? window : globalThis);
