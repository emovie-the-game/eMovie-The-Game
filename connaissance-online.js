'use strict';
/* eMovie — Connaissance générale en ligne (salons Cloudflare).
   Rendu générique par sous-phase ; le serveur arbitre tout. */
(function (global) {
  var JEUX = {
    'duel-savoirs': ['🧠', 'Le Duel des Savoirs', 2, 4],
    'frise-temps': ['🗓️', 'La Frise du Temps', 2, 4],
    'geopointeur': ['📍', 'GéoPointeur', 2, 4],
    'conquete-monde': ['🗺️', 'Conquête du Monde', 2, 4],
    'juste-chiffre': ['🔢', 'Le Juste Chiffre', 2, 4],
    'arbre-vivant': ['🦉', 'Arbre du Vivant', 2, 4],
    'vrai-faux-bluff': ['🤥', 'Vrai, Faux ou Bluff', 2, 4],
    'capitale-express': ['🏙️', 'Capitale Express', 2, 4],
    'cible-personnages': ['🎯', '5 Indices, 1 Cible — Personnages', 2, 8],
    'avant-apres': ['⏳', 'Avant ou Après ?', 2, 4],
    'cible-mots': ['🎯', '5 Indices, 1 Cible — Mots', 2, 8],
    'intrus-savant': ['🧩', 'Intrus Savant', 2, 4],
    'bombe-categories': ['💣', 'La Bombe à Catégories', 2, 8],
    'duel-chiffres': ['⚖️', 'Duel des Chiffres', 2, 4],
    'cible-lieux': ['🎯', '5 Indices, 1 Cible — Lieux', 2, 8],
    'laboratoire-express': ['🧪', 'Laboratoire Express', 2, 4],
    'histoire-emojis': ['🏛️', 'Histoire en Émojis', 2, 4],
    'grand-tri': ['🗂️', 'Le Grand Tri', 2, 4],
    'mot-interdit-savant': ['🚫', 'Mot Interdit Savant', 2, 4],
    'finale-genies': ['👑', 'Finale des Génies', 2, 4],
    'antidraft-connaissance': ['🧵', 'Antidraft — Le Lien Logique', 2, 8],
    'sans-depasser-connaissance': ['🚧', 'Sans Dépasser ! — Connaissance générale', 2, 6],
    'soiree-connaissance': ['🧠', 'Soirée Connaissance générale', 2, 4],
  };
  function esc(s) {
    return String(s == null ? '' : s).replace(/[&<>"]/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c];
    });
  }
  function ouvrir(jeuId, codeInvitation, direct) {
    var meta = JEUX[jeuId];
    var CF = global.EMOVIE_SALONS_CF;
    if (!meta || !CF || !CF.ouvrirJeuCF) {
      if (global.toast) global.toast('Salons en ligne indisponibles.');
      return;
    }
    var credite = false, debut = Date.now(), sel = [];
    CF.ouvrirJeuCF({
      jeuId: 'connaissance', nom: meta[1], icone: meta[0],
      accroche: meta[2] + ' à ' + meta[3] + ' joueurs, chacun son téléphone',
      regle: 'Salon par code : invite tes amis, tout le monde prêt, l’hôte lance.',
      minJoueurs: meta[2], joueursMax: meta[3], format: 'libre',
      config: { jeu: jeuId }, codeInvitation: codeInvitation || '', rejoindreAuto: !!direct,
      lienInvitation: function (code) {
        var L2 = global.QIDUEL_LOBBIES;
        return L2 && L2.lienInvitation ? L2.lienInvitation(global.location.href, code)
          : String(global.location.href).replace(/#.*$/, '') + '?salon=' + encodeURIComponent(code);
      },
      cleRendu: function (salon, monId) {
        var p = salon.partie;
        if (!p) return 'lobby|' + salon.seq;
        var e = p.etat || {};
        return [p.phase, p.jeu, p.manche, e.sousPhase, e.tourId,
          e.fait && e.fait[monId] ? 1 : 0,
          (e.historique || []).length, e.indice,
          p.phase !== 'jeu' ? salon.seq : ''].join('|');
      },
      rendrePartie: function (ctx, partie, jeSuisHote) {
        var salon = ctx.salon, monId = ctx.monId, e = partie.etat || {};
        var jeuMeta = JEUX[partie.jeu] || meta;
        function pseudo(id) {
          var j = salon.joueurs.find(function (x) { return x.id === id; });
          return j ? j.pseudo : 'Joueur';
        }
        function envoyer(action) {
          ctx.envoyer({ type: 'jeu', action: 'action', actionClient: action });
        }
        if (partie.phase === 'fin' && !credite) {
          credite = true;
          try {
            if (global.QIDUEL_PROG) global.QIDUEL_PROG.finDePartie({
              // Id stable par partie (partieNo serveur), pas seq.
              id: 'cg-' + ctx.code + '-' + (salon.partieNo || 0),
              jeu: 'connaissance-' + jeuId, mode: 'online',
              univers: 'connaissance',
              resultat: partie.gagnants.includes(monId) ? 'victoire' : 'defaite',
              score: partie.scores[monId] || 0,
              dureeMs: Date.now() - debut, joueurs: salon.joueurs.length,
            });
          } catch (err) { /* jamais bloquant */ }
        }
        var html = '<p class="partie-etape">' + jeuMeta[0] + ' ' +
          esc(jeuMeta[1]) + ' · manche ' + partie.manche + '/' +
          partie.manchesTotal + ' · salon ' + esc(salon.code) + '</p>' +
          '<div class="scores-partie">' + salon.joueurs.map(function (j) {
            return '<span class="' + (e.tourId === j.id ? 'actif' : '') + '">' +
              esc(j.pseudo) + (j.id === monId ? ' (toi)' : '') + ' · ' +
              (partie.scores[j.id] || 0) + '</span>';
          }).join('') + '</div>' +
          '<p class="partie-note" id="cg-message" role="alert"></p>';
        if (partie.phase === 'fin') {
          html += '<h2>🏆 ' + esc(partie.gagnants.map(pseudo).join(' et ')) +
            ' gagne !</h2>' +
            (jeSuisHote ? '<button class="btn-partie" id="cg-rejouer">↻ Rejouer</button>' : '') +
            '<button class="btn-partie secondaire" id="cg-quitter">Quitter</button>';
          ctx.montrer(html); brancherFin(); return;
        }
        if (partie.phase === 'revelation') {
          html += '<h2>Manche terminée</h2><p class="partie-note">' +
            esc(e.resume || '') + '</p>' +
            (jeSuisHote
              ? '<button class="btn-partie btn-pret-geant" id="cg-suivante">Manche suivante →</button>'
              : '<p class="partie-note">L’hôte lance la manche suivante…</p>') +
            '<button class="btn-partie secondaire" id="cg-quitter">Quitter</button>';
          ctx.montrer(html); brancherFin(); return;
        }
        var fait = e.fait && e.fait[monId];
        var monTour = !e.tourId || e.tourId === monId;
        if (e.question) html += '<h2>' + esc(e.question) + '</h2>';
        if (e.resume) html += '<p class="partie-note">' + esc(e.resume) + '</p>';
        if (fait) html += '<p class="partie-note">✓ Réponse envoyée. On attend les autres…</p>';
        else if (!monTour && e.tourId)
          html += '<p class="partie-note">À ' + esc(pseudo(e.tourId)) + ' de jouer…</p>';

        if (!fait && monTour) {
          if (e.sousPhase === 'qcm' || e.sousPhase === 'avant' ||
              e.sousPhase === 'vote-bluff') {
            var choix = e.sousPhase === 'vote-bluff'
              ? ['✓ Vrai', '🤥 Bluff'] : (e.choix || []);
            html += '<div class="mj-choix">' + choix.map(function (c, i) {
              return '<button class="btn-partie" data-cg-choix="' + i + '">' +
                esc(c) + '</button>';
            }).join('') + '</div>';
            if (e.sousPhase === 'avant')
              html += '<label>Écart estimé (années, bonus)<input id="cg-ecart" type="number" inputmode="numeric"></label>';
          } else if (e.sousPhase === 'ordre' || e.sousPhase === 'grille') {
            html += '<p class="partie-note">' + (e.sousPhase === 'ordre'
              ? 'Touche les 4 événements du plus ancien au plus récent.'
              : 'Touche les 4 éléments d’une même famille cachée.') + '</p>' +
              '<div class="mj-choix">' + (e.elements || []).map(function (x) {
                return '<button class="btn-partie secondaire" data-cg-element="' +
                  esc(x) + '">' + esc(x) + '</button>';
              }).join('') + '</div><p class="partie-note" id="cg-sel"></p>' +
              '<button class="btn-partie" id="cg-valider-sel">Valider</button>';
          } else if (e.sousPhase === 'carte') {
            html += '<p class="partie-note">Touche la carte à l’endroit estimé.</p>' +
              '<div id="cg-carte" role="button" aria-label="Carte du monde" style="position:relative;height:260px;border-radius:20px;background:linear-gradient(180deg,#123,#0B0B0B);border:2px solid #FF2E4D;overflow:hidden">' +
              '<span style="position:absolute;left:8%;top:18%">🌎</span>' +
              '<span style="position:absolute;left:46%;top:14%">🌍</span>' +
              '<span style="position:absolute;left:72%;top:22%">🌏</span>' +
              '<span id="cg-epingle" style="position:absolute;display:none">📍</span></div>' +
              '<button class="btn-partie" id="cg-valider-carte" disabled>Valider l’épingle</button>';
          } else if (e.sousPhase === 'estimation' ||
              e.sousPhase === 'estimation-finale') {
            html += '<label>Ta estimation<input id="cg-nombre" type="number" inputmode="decimal"></label>' +
              '<button class="btn-partie" id="cg-valider-nombre">Valider en secret</button>';
          } else if (e.sousPhase === 'mise') {
            html += '<p class="partie-note">Estimations révélées. Mise tes jetons sur la plus proche !</p>' +
              '<div class="mj-choix">' + salon.joueurs
                .filter(function (j) { return e.estimations && e.estimations[j.id] != null; })
                .map(function (j) {
                  return '<button class="btn-partie" data-cg-mise="' + j.id + '">' +
                    esc(j.pseudo) + ' : ' + e.estimations[j.id] + '</button>';
                }).join('') + '</div>';
          } else if (e.sousPhase === 'cible') {
            html += '<div class="mj-regles">' + (e.indices || []).map(function (x, i) {
              return '<p>Indice ' + (i + 1) + ' : ' + esc(x) + '</p>';
            }).join('') + '</div>' + champTexte('Ta réponse…');
          } else if (e.sousPhase === 'annonce' && e.prive) {
            html += '<div class="mj-regles"><p>✓ Vrai : ' + esc(e.prive.vrai) +
              '</p><p>🤥 Bluff : ' + esc(e.prive.bluff) + '</p></div>' +
              '<button class="btn-partie" data-cg-choix="0">Annoncer le vrai</button>' +
              '<button class="btn-partie" data-cg-choix="1">Annoncer le bluff</button>';
          } else if (e.sousPhase === 'vote-bluff' || e.annonce) {
            html += '<p class="partie-note">« ' + esc(e.annonce || '') + ' »</p>';
          } else if (e.sousPhase === 'description' && e.prive) {
            html += '<div class="mj-regles"><p>Mot secret : <b>' +
              esc(e.prive.mot) + '</b></p><p>Interdits : ' +
              esc((e.prive.interdits || []).join(', ')) + '</p></div>' +
              champTexte('Ton indice, sans les mots interdits…');
          } else if (e.sousPhase === 'devinette') {
            html += '<p class="partie-note">Indice : « ' +
              esc(e.description || '') + ' »</p>' + champTexte('Le mot secret…');
          } else if (e.sousPhase === 'territoire') {
            html += '<p class="partie-note">Choisis un territoire à conquérir.</p>' +
              grilleTerritoires(e, salon);
          } else if (e.sousPhase === 'bombe') {
            html += '<h2>💣 ' + esc(e.categorie || '') + '</h2>' +
              champTexte('Ta réponse, vite !');
          } else if (e.sousPhase === 'antidraft') {
            html += champTexte('Ta proposition…') +
              '<label>Ou devine le thème (1 chance)<input id="cg-theme" maxlength="80"></label>' +
              '<button class="btn-partie secondaire" id="cg-deviner-theme">🧵 Deviner le thème</button>';
          } else if (e.sousPhase === 'sans-depasser') {
            html += '<p class="partie-note">' + esc(e.categorie || '') + ' · ' +
              esc(e.consigne || '') + '</p><h2>Cible : ' + e.cible + ' ' +
              esc(e.unite || '') + '</h2><div class="mj-choix">' +
              (e.elements || []).map(function (x) {
                return '<button class="btn-partie secondaire" data-cg-sd="' +
                  esc(x.nom) + '">' + esc(x.nom) + '<small> ' +
                  esc(x.meta || '') + '</small></button>';
              }).join('') + '</div>';
          } else if (e.sousPhase === 'texte') {
            html += champTexte('Ta réponse…');
          }
        } else {
          if (e.sousPhase === 'cible')
            html += '<div class="mj-regles">' + (e.indices || []).map(function (x, i) {
              return '<p>Indice ' + (i + 1) + ' : ' + esc(x) + '</p>';
            }).join('') + '</div>';
          if (e.annonce) html += '<p class="partie-note">« ' + esc(e.annonce) + ' »</p>';
          if (e.description) html += '<p class="partie-note">Indice : « ' + esc(e.description) + ' »</p>';
          if (e.sousPhase === 'bombe')
            html += '<h2>💣 ' + esc(e.categorie || '') + '</h2>';
          if (e.territoires) html += grilleTerritoires(e, salon);
        }
        if (e.historique && e.historique.length) {
          html += '<div class="mj-regles">' + e.historique.slice(-12).map(function (h) {
            return '<p>' + (h.ok ? '✓' : '✕') + ' ' + esc(h.texte) +
              (h.joueur ? ' — ' + esc(pseudo(h.joueur)) : '') + '</p>';
          }).join('') + '</div>';
        }
        if (jeSuisHote)
          html += '<button class="btn-partie secondaire" id="cg-forcer">Un téléphone a disparu : avancer</button>';
        html += '<button class="btn-partie secondaire" id="cg-quitter">Quitter</button>';
        ctx.montrer(html);
        brancherFin();
        document.querySelectorAll('[data-cg-choix]').forEach(function (b) {
          b.onclick = function () {
            var ec = document.getElementById('cg-ecart');
            envoyer({ valeur: Number(b.dataset.cgChoix),
              ecart: ec && ec.value !== '' ? Number(ec.value) : null });
          };
        });
        sel = [];
        document.querySelectorAll('[data-cg-element]').forEach(function (b) {
          b.onclick = function () {
            var v = b.dataset.cgElement, i = sel.indexOf(v);
            if (i >= 0) sel.splice(i, 1);
            else if (sel.length < 4) sel.push(v);
            b.style.outline = sel.includes(v) ? '3px solid #FF2E4D' : '';
            var z = document.getElementById('cg-sel');
            if (z) z.textContent = sel.length + '/4 : ' + sel.join(' → ');
          };
        });
        var vs = document.getElementById('cg-valider-sel');
        if (vs) vs.onclick = function () {
          if (sel.length !== 4) { ctx.message('Choisis exactement 4 éléments.'); return; }
          envoyer({ valeur: sel.slice() });
        };
        var carte = document.getElementById('cg-carte'), pos = null;
        if (carte) carte.onclick = function (ev) {
          var r = carte.getBoundingClientRect();
          var x = (ev.clientX - r.left) / r.width;
          var y = (ev.clientY - r.top) / r.height;
          pos = { lat: Math.round((90 - y * 180) * 100) / 100,
            lon: Math.round((x * 360 - 180) * 100) / 100 };
          var pin = document.getElementById('cg-epingle');
          pin.style.display = 'block';
          pin.style.left = (x * 100) + '%'; pin.style.top = (y * 100) + '%';
          document.getElementById('cg-valider-carte').disabled = false;
        };
        var vc = document.getElementById('cg-valider-carte');
        if (vc) vc.onclick = function () { if (pos) envoyer(pos); };
        var vn = document.getElementById('cg-valider-nombre');
        if (vn) vn.onclick = function () {
          var v = document.getElementById('cg-nombre').value;
          if (v === '') { ctx.message('Écris un nombre.'); return; }
          envoyer({ valeur: Number(v) });
        };
        document.querySelectorAll('[data-cg-mise]').forEach(function (b) {
          b.onclick = function () {
            envoyer({ cible: b.dataset.cgMise, jetons: 3 });
          };
        });
        document.querySelectorAll('[data-cg-sd]').forEach(function (b) {
          b.onclick = function () { envoyer({ texte: b.dataset.cgSd }); };
        });
        var vt = document.getElementById('cg-valider-texte');
        if (vt) vt.onclick = function () {
          var v = document.getElementById('cg-texte').value.trim();
          if (!v) { ctx.message('Écris quelque chose d’abord.'); return; }
          envoyer({ texte: v });
        };
        var dt = document.getElementById('cg-deviner-theme');
        if (dt) dt.onclick = function () {
          var v = document.getElementById('cg-theme').value.trim();
          if (!v) { ctx.message('Écris le thème deviné.'); return; }
          envoyer({ kind: 'deviner', texte: v });
        };
        function champTexte(ph) {
          return '<label class="sr" for="cg-texte">' + esc(ph) + '</label>' +
            '<input id="cg-texte" maxlength="200" autocomplete="off" placeholder="' +
            esc(ph) + '"><button class="btn-partie" id="cg-valider-texte">Envoyer</button>';
        }
        function grilleTerritoires(e2, salon2) {
          return '<div style="display:grid;grid-template-columns:repeat(3,1fr);gap:8px">' +
            (e2.territoires || []).map(function (t, i) {
              var nom = t ? pseudo(t) : 'Libre';
              return '<button class="btn-partie secondaire" data-cg-terr="' + i +
                '" style="min-height:64px">🗺️<br><small>' + esc(nom) +
                '</small></button>';
            }).join('') + '</div>';
        }
        document.querySelectorAll('[data-cg-terr]').forEach(function (b) {
          b.onclick = function () {
            if (e.sousPhase === 'territoire' && e.tourId === monId)
              envoyer({ valeur: Number(b.dataset.cgTerr) });
          };
        });
        function brancherFin() {
          var q = document.getElementById('cg-quitter');
          if (q) q.onclick = ctx.quitter;
          var r = document.getElementById('cg-rejouer');
          if (r) r.onclick = function () {
            credite = false; debut = Date.now();
            ctx.envoyer({ type: 'rejouer' });
          };
          var s = document.getElementById('cg-suivante');
          if (s) s.onclick = function () {
            ctx.envoyer({ type: 'jeu', action: 'suivante' });
          };
          var f = document.getElementById('cg-forcer');
          if (f) f.onclick = function () { ctx.envoyer({ type: 'forcer' }); };
        }
      },
    });
  }
  global.EMOVIE_CG_ONLINE = { ouvrir: ouvrir, JEUX: JEUX };
})(typeof window !== 'undefined' ? window : globalThis);
