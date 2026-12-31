'use strict';
/* eMovie : The Game — photo de profil modifiable, visible par tous.
   Chaque joueur choisit sa photo (import téléphone ou photo Google),
   la recadre au pouce, elle est ré-encodée 256x256 (EXIF supprimé),
   gardée sur l'appareil et synchronisée au compte via le Worker
   (lecture publique, écriture réservée au propriétaire du compte).
   Spark et Werd, les deux bots potes, ont leur vraie photo,
   embarquée dans ce fichier : visible partout, même hors ligne,
   sans upload. Werd : robot menthe/bleu, lunettes cool. */
const EMOVIE_PHOTO = (() => {
  const SPARK_SRC = 'data:image/webp;base64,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';
  const WERD_SRC = 'data:image/webp;base64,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';
  const CLE = 'emovie-photo-profil-v1';
  const esc = (s) => String(s ?? '').replace(/[&<>"'`]/g,
    (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;', '`': '&#96;' }[c]));
  const estUid = (uid) =>
    /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(String(uid || ''));
  const numeroSpark = (pseudo) => {
    const m = String(pseudo || '').trim().match(/^Spark(?:\s+(\d+))?$/i);
    return m ? (m[1] ? Number(m[1]) : 1) : 0;
  };
  const estSpark = (joueur) => !!joueur &&
    (joueur.avatar === 'spark' || numeroSpark(joueur.pseudo) > 0);
  const numeroWerd = (pseudo) => {
    const m = String(pseudo || '').trim().match(/^Werd(?:\s+(\d+))?$/i);
    return m ? (m[1] ? Number(m[1]) : 1) : 0;
  };
  const estWerd = (joueur) => !!joueur &&
    (joueur.avatar === 'werd' || numeroWerd(joueur.pseudo) > 0);
  /* Validation d'un fichier choisi, avant décodage. SVG refusé (XSS). */
  function validerFichierMeta(type, taille) {
    const t = String(type || '').toLowerCase();
    if (t === 'image/svg+xml') return { ok: false, message: 'Ce format d’image n’est pas accepté. Choisis une photo JPG ou PNG.' };
    if (!/^image\/(jpeg|png|webp|gif|heic|heif|bmp|avif)$/.test(t) && t !== '')
      return { ok: false, message: 'Ce fichier n’est pas une image. Choisis une photo.' };
    if (Number(taille) > 15 * 1024 * 1024)
      return { ok: false, message: 'Photo trop lourde (15 Mo maximum).' };
    return { ok: true };
  }
  /* Géométrie du recadrage carré : source -> carré 256, zoom >= 1,
     décalage borné pour ne jamais sortir de l'image. Pur, testable. */
  function calculerRecadrage(larg, haut, zoom, dx, dy) {
    const coteBase = Math.min(larg, haut);
    const cote = coteBase / Math.max(1, Math.min(4, Number(zoom) || 1));
    const maxX = (larg - cote) / 2, maxY = (haut - cote) / 2;
    const borner = (v, max) => Math.max(-max, Math.min(max, Number(v) || 0));
    return { sx: (larg - cote) / 2 + borner(dx, maxX),
      sy: (haut - cote) / 2 + borner(dy, maxY), cote };
  }
  const api = { SPARK_SRC, WERD_SRC, estUid, estSpark, numeroSpark,
    estWerd, numeroWerd, validerFichierMeta,
    calculerRecadrage };
  if (typeof document === 'undefined') return api;

  /* ---------- État local ---------- */
  let ma = null;
  try { ma = JSON.parse(localStorage.getItem(CLE) || 'null'); } catch { ma = null; }
  if (!ma || typeof ma !== 'object') ma = { uid: '', dataUrl: '', maj: 0 };
  const sauverMa = () => { try { localStorage.setItem(CLE, JSON.stringify(ma)); } catch {} };
  const baseWorker = () => (typeof QIDUEL_ONLINE !== 'undefined' && QIDUEL_ONLINE &&
    QIDUEL_ONLINE.cloudflareUrl) || '';
  const urlPhoto = (uid, maj) => baseWorker() + '/photo?uid=' +
    encodeURIComponent(uid) + (maj ? '&v=' + maj : '');
  /* uid -> maj connue (0 = pas de photo), vérifié par lots. */
  const connues = new Map();
  let verificationEnCours = null;
  const aVerifier = new Set();

  function monUid() {
    try { return (window.EMOVIE_COMPTE && EMOVIE_COMPTE.etat().uid) || ''; }
    catch { return ''; }
  }
  function srcPour(joueur) {
    if (!joueur) return '';
    if (estWerd(joueur)) return WERD_SRC;
    if (estSpark(joueur)) return SPARK_SRC;
    const uid = joueur.id || joueur.userId || joueur.user_id || '';
    if (!estUid(uid)) return '';
    if (uid === monUid() && ma.dataUrl && ma.uid === uid) return ma.dataUrl;
    if (connues.has(uid)) return connues.get(uid) ? urlPhoto(uid, connues.get(uid)) : '';
    return '';
  }
  /* Pastille joueur : photo si elle existe, sinon le repli (emoji ou
     initiale) reste visible. L'img se charge par-dessus quand le lot
     de vérification confirme une photo ; cassée = elle disparaît. */
  function pastille(joueur, repli, classe = 'pastille-joueur') {
    const src = srcPour(joueur);
    const uid = joueur && (joueur.id || joueur.userId || joueur.user_id || '');
    const num = joueur ? Math.max(numeroSpark(joueur.pseudo), numeroWerd(joueur.pseudo)) : 0;
    const badge = num > 1 ? '<i class="photo-badge">' + num + '</i>' : '';
    const img = src
      ? '<img class="photo-img" src="' + esc(src) + '" alt="" loading="lazy" onerror="this.remove()">'
      : (estUid(uid)
        ? '<img class="photo-img" data-photo-uid="' + esc(uid) + '" alt="" loading="lazy" hidden onerror="this.remove()">'
        : '');
    if (img && !src) planifierVerification(uid);
    return '<span class="' + classe + ' photo-pastille">' +
      '<span class="photo-repli">' + esc(repli || '?') + '</span>' + img + badge + '</span>';
  }
  function imgSpark(classe = 'photo-spark') {
    return '<img class="' + classe + '" src="' + SPARK_SRC + '" alt="Spark" loading="lazy">';
  }
  function imgWerd(classe = 'photo-spark') {
    return '<img class="' + classe + '" src="' + WERD_SRC + '" alt="Werd" loading="lazy">';
  }
  function planifierVerification(uid) {
    if (!uid || connues.has(uid)) return;
    aVerifier.add(uid);
    if (verificationEnCours) return;
    verificationEnCours = setTimeout(verifierLot, 60);
  }
  async function verifierLot() {
    verificationEnCours = null;
    const uids = [...aVerifier].slice(0, 100);
    uids.forEach((u) => aVerifier.delete(u));
    if (!uids.length || !baseWorker()) return;
    try {
      const r = await fetch(baseWorker() + '/photos?uids=' +
        encodeURIComponent(uids.join(',')));
      if (!r.ok) return;
      const d = await r.json().catch(() => ({}));
      const photos = (d && d.photos) || {};
      uids.forEach((u) => connues.set(u, Number(photos[u]) || 0));
      document.querySelectorAll('img[data-photo-uid]').forEach((img) => {
        const maj = connues.get(img.dataset.photoUid);
        if (maj) {
          img.src = urlPhoto(img.dataset.photoUid, maj);
          img.hidden = false;
          img.removeAttribute('data-photo-uid');
        } else img.remove();
      });
    } catch { /* hors ligne : les replis restent, rien ne casse */ }
    if (aVerifier.size) verificationEnCours = setTimeout(verifierLot, 60);
  }

  /* ---------- Synchronisation de ma photo ---------- */
  async function session() {
    try { return window.EMOVIE_COMPTE ? await EMOVIE_COMPTE.auth() : null; }
    catch { return null; }
  }
  async function envoyerServeur(dataUrl) {
    const s = await session();
    if (!s || !s.access_token || !baseWorker()) return { ok: false };
    const r = await fetch(baseWorker() + '/photo', {
      method: 'POST',
      headers: { authorization: 'Bearer ' + s.access_token,
        'content-type': 'application/json' },
      body: JSON.stringify({ photo: dataUrl }),
    }).catch(() => null);
    if (!r || !r.ok) return { ok: false };
    const d = await r.json().catch(() => ({}));
    return { ok: true, maj: Number(d.maj) || Date.now() };
  }
  async function definirPhoto(dataUrl) {
    const uid = monUid();
    ma = { uid, dataUrl, maj: Date.now() };
    sauverMa();
    if (uid) connues.set(uid, ma.maj);
    const r = await envoyerServeur(dataUrl);
    if (r.ok) { ma.maj = r.maj; sauverMa(); if (uid) connues.set(uid, r.maj); }
    annoncer();
    return r;
  }
  async function supprimerPhoto() {
    const uid = monUid();
    ma = { uid, dataUrl: '', maj: 0 };
    sauverMa();
    if (uid) connues.set(uid, 0);
    const s = await session();
    if (s && s.access_token && baseWorker()) {
      await fetch(baseWorker() + '/photo', { method: 'DELETE',
        headers: { authorization: 'Bearer ' + s.access_token } }).catch(() => null);
    }
    annoncer();
  }
  function annoncer() {
    try { window.dispatchEvent(new CustomEvent('emovie:photo')); } catch {}
    if (window.QIDUEL_SOCIAL && QIDUEL_SOCIAL.sauver) QIDUEL_SOCIAL.sauver();
  }
  /* Au démarrage / changement de compte : le serveur fait foi pour ma
     photo (autre appareil), sinon ma photo locale part au serveur. */
  let syncFaitePour = '';
  async function synchroniser() {
    const s = await session();
    const uid = (s && s.user && s.user.id) || monUid();
    if (!estUid(uid) || syncFaitePour === uid || !baseWorker()) return;
    syncFaitePour = uid;
    if (ma.uid && ma.uid !== uid) { ma = { uid, dataUrl: '', maj: 0 }; sauverMa(); }
    try {
      const r = await fetch(baseWorker() + '/photos?uids=' + encodeURIComponent(uid));
      if (!r.ok) return;
      const d = await r.json().catch(() => ({}));
      const majServeur = Number(d && d.photos && d.photos[uid]) || 0;
      connues.set(uid, majServeur);
      if (majServeur && majServeur !== ma.maj) {
        const rp = await fetch(urlPhoto(uid, majServeur));
        if (rp.ok) {
          const blob = await rp.blob();
          const dataUrl = await new Promise((res) => {
            const lecteur = new FileReader();
            lecteur.onload = () => res(String(lecteur.result || ''));
            lecteur.onerror = () => res('');
            lecteur.readAsDataURL(blob);
          });
          if (dataUrl) { ma = { uid, dataUrl, maj: majServeur }; sauverMa(); annoncer(); }
        }
      } else if (!majServeur && ma.dataUrl && ma.uid === uid) {
        const envoi = await envoyerServeur(ma.dataUrl);
        if (envoi.ok) { ma.maj = envoi.maj; sauverMa(); connues.set(uid, envoi.maj); }
      } else if (!majServeur && ma.dataUrl && !ma.uid) {
        ma.uid = uid; sauverMa();
        const envoi = await envoyerServeur(ma.dataUrl);
        if (envoi.ok) { ma.maj = envoi.maj; sauverMa(); connues.set(uid, envoi.maj); }
      }
    } catch { /* hors ligne : la copie locale reste affichée */ }
  }

  /* ---------- Éditeur : import, recadrage, Google, suppression ---------- */
  function installerCss() {
    if (document.getElementById('emovie-photo-css')) return;
    const style = document.createElement('style');
    style.id = 'emovie-photo-css';
    style.textContent =
      '.photo-pastille{position:relative;overflow:hidden;flex:0 0 auto}' +
      '.photo-pastille .photo-img{position:absolute;inset:0;width:100%;height:100%;object-fit:cover;border-radius:50%}' +
      '.photo-pastille .photo-badge{position:absolute;right:-1px;bottom:-1px;z-index:2;min-width:14px;height:14px;padding:0 3px;border-radius:8px;background:#D90429;color:#fff;font-size:10px;font-style:normal;font-weight:900;display:grid;place-items:center;border:1.5px solid #0B0B0B}' +
      '.photo-spark{width:1.35em;height:1.35em;border-radius:50%;object-fit:cover;vertical-align:-0.32em}' +
      '.profil-avatar{position:relative;overflow:hidden}' +
      '.profil-avatar .photo-img{position:absolute;inset:0;width:100%;height:100%;object-fit:cover}' +
      'header .avatar{position:relative;overflow:hidden}' +
      'header .avatar .photo-img{position:absolute;inset:0;width:100%;height:100%;object-fit:cover;border-radius:50%}' +
      '#feuille-photo *{box-sizing:border-box}' +
      '#feuille-photo .photo-actuelle{width:112px;height:112px;border-radius:50%;margin:8px auto;display:grid;place-items:center;font-size:52px;background:rgba(255,255,255,.07);border:3px solid #D90429;box-shadow:0 0 22px rgba(217,4,41,.5);position:relative;overflow:hidden}' +
      '#feuille-photo .photo-actuelle img{position:absolute;inset:0;width:100%;height:100%;object-fit:cover}' +
      '#feuille-photo .photo-actions{display:grid;gap:10px;margin:14px 0}' +
      '#feuille-photo .photo-actions button{min-height:52px;border-radius:16px;font-weight:900;font-size:16px;cursor:pointer;border:1px solid rgba(255,255,255,.2);background:rgba(255,255,255,.07);color:#fff}' +
      '#feuille-photo .photo-actions .principal{border:0;background:linear-gradient(135deg,#FF2E4D,#D90429);box-shadow:0 0 18px rgba(217,4,41,.45)}' +
      '#feuille-photo .photo-actions .danger{color:#FF8FA3}' +
      '#feuille-photo .photo-note{text-align:center;opacity:.85}' +
      '#feuille-photo .photo-cadre{width:min(78vw,320px);aspect-ratio:1;margin:10px auto;border-radius:50%;overflow:hidden;position:relative;background:#171717;border:3px solid #D90429;box-shadow:0 0 22px rgba(217,4,41,.5);touch-action:none;cursor:grab}' +
      '#feuille-photo .photo-cadre img{position:absolute;max-width:none;user-select:none;-webkit-user-drag:none;pointer-events:none}' +
      '#feuille-photo .photo-zoom{width:100%;min-height:48px;accent-color:#D90429}' +
      '.comp-ava.photo-pastille{width:36px;height:36px;display:grid;place-items:center;border-radius:50%;background:rgba(255,255,255,.07);font-size:20px}' +
      '.chat-pastille{width:24px;height:24px;display:inline-grid;place-items:center;border-radius:50%;vertical-align:-6px;font-size:13px;background:rgba(255,255,255,.1)}' +
      '.btn-photo-profil{width:100%;min-height:52px;border-radius:16px;border:1px solid rgba(255,255,255,.22);background:rgba(255,255,255,.07);color:#fff;font-weight:900;font-size:16px;cursor:pointer;margin:0 0 10px}';
    document.head.appendChild(style);
  }
  function feuillePhoto() {
    let f = document.getElementById('feuille-photo');
    if (f) return f;
    f = document.createElement('section');
    f.className = 'feuille feuille-large';
    f.id = 'feuille-photo';
    f.setAttribute('aria-labelledby', 't-photo');
    document.body.appendChild(f);
    return f;
  }
  function montrer(f) {
    if (window.ouvrirFeuille) window.ouvrirFeuille('feuille-photo');
    else { f.classList.add('ouvert'); document.getElementById('fond')?.classList.add('ouvert'); }
  }
  function fermer(f) {
    f.classList.remove('ouvert');
    document.getElementById('fond')?.classList.remove('ouvert');
  }
  async function photoGoogleUrl() {
    const s = await session();
    const meta = (s && s.user && s.user.user_metadata) || {};
    const url = meta.avatar_url || meta.picture || '';
    return /^https:\/\//.test(url) ? url : '';
  }
  async function ouvrirEditeur() {
    installerCss();
    const f = feuillePhoto();
    const google = await photoGoogleUrl();
    const profil = (window.QIDUEL_SOCIAL && QIDUEL_SOCIAL.etat().profil) || {};
    const av = ((window.QIDUEL_SOCIAL && QIDUEL_SOCIAL.AVATARS) || [])
      .find((a) => a.id === profil.avatar);
    f.innerHTML = '<h2 id="t-photo">📷 Ta photo de profil</h2>' +
      '<div class="photo-actuelle">' + esc((av && av.icone) || '👤') +
      (ma.dataUrl ? '<img src="' + esc(ma.dataUrl) + '" alt="Ta photo">' : '') + '</div>' +
      '<p class="photo-note">Ta photo sera visible par les autres joueurs.</p>' +
      '<div class="photo-actions">' +
      '<button type="button" class="principal" data-photo-import>📷 Importer une photo</button>' +
      (google ? '<button type="button" data-photo-google>Utiliser ma photo Google</button>' : '') +
      (ma.dataUrl ? '<button type="button" class="danger" data-photo-supprimer>Supprimer ma photo</button>' : '') +
      '<button type="button" data-photo-fermer>Fermer</button></div>' +
      '<input type="file" accept="image/*" hidden data-photo-fichier>';
    montrer(f);
    const entree = f.querySelector('[data-photo-fichier]');
    f.querySelector('[data-photo-import]').onclick = () => entree.click();
    f.querySelector('[data-photo-fermer]').onclick = () => fermer(f);
    entree.onchange = () => {
      const fichier = entree.files && entree.files[0];
      entree.value = '';
      if (fichier) preparerRecadrage(f, fichier);
    };
    const btnGoogle = f.querySelector('[data-photo-google]');
    if (btnGoogle) btnGoogle.onclick = async () => {
      btnGoogle.disabled = true;
      try {
        const r = await fetch(google);
        if (!r.ok) throw new Error('google');
        preparerRecadrage(f, await r.blob());
      } catch {
        window.toast?.('Photo Google impossible à récupérer, importe une photo.');
        btnGoogle.disabled = false;
      }
    };
    const btnSuppr = f.querySelector('[data-photo-supprimer]');
    if (btnSuppr) btnSuppr.onclick = async () => {
      if (!btnSuppr.dataset.confirme) {
        btnSuppr.dataset.confirme = '1';
        btnSuppr.textContent = 'Confirmer la suppression';
        return;
      }
      btnSuppr.disabled = true;
      await supprimerPhoto();
      window.toast?.('Photo supprimée, retour à ton avatar');
      ouvrirEditeur();
    };
  }
  async function preparerRecadrage(f, source) {
    const meta = validerFichierMeta(source.type, source.size);
    if (!meta.ok) { window.toast?.(meta.message); return; }
    let bitmap = null;
    try {
      bitmap = await createImageBitmap(source);
    } catch {
      try {
        bitmap = await new Promise((res, rej) => {
          const img = new Image();
          const url = URL.createObjectURL(source);
          img.onload = () => { URL.revokeObjectURL(url); res(img); };
          img.onerror = () => { URL.revokeObjectURL(url); rej(new Error('image')); };
          img.src = url;
        });
      } catch {
        window.toast?.('Cette image ne peut pas être lue. Essaie une autre photo.');
        return;
      }
    }
    const larg = bitmap.width, haut = bitmap.height;
    if (!larg || !haut) { window.toast?.('Cette image ne peut pas être lue.'); return; }
    const urlApercu = URL.createObjectURL(source);
    let zoom = 1, dx = 0, dy = 0;
    f.innerHTML = '<h2 id="t-photo">📷 Cadre ton visage</h2>' +
      '<p class="photo-note">Glisse la photo, zoome, puis valide.</p>' +
      '<div class="photo-cadre" data-photo-cadre><img alt="" src="' + urlApercu + '"></div>' +
      '<label>Zoom<input class="photo-zoom" type="range" min="1" max="3" step="0.01" value="1" data-photo-zoom></label>' +
      '<div class="photo-actions">' +
      '<button type="button" class="principal" data-photo-valider>✅ Utiliser cette photo</button>' +
      '<button type="button" data-photo-retour>Retour</button></div>';
    montrer(f);
    const cadre = f.querySelector('[data-photo-cadre]');
    const img = cadre.querySelector('img');
    const placer = () => {
      const taille = cadre.clientWidth || 300;
      const { cote } = calculerRecadrage(larg, haut, zoom, 0, 0);
      const echelle = taille / cote;
      const r = calculerRecadrage(larg, haut, zoom, dx, dy);
      dx = r.sx - (larg - cote) / 2;
      dy = r.sy - (haut - cote) / 2;
      img.style.width = (larg * echelle) + 'px';
      img.style.height = (haut * echelle) + 'px';
      img.style.left = (-r.sx * echelle) + 'px';
      img.style.top = (-r.sy * echelle) + 'px';
    };
    img.onload = placer;
    placer();
    let glisse = null;
    cadre.addEventListener('pointerdown', (e) => {
      glisse = { x: e.clientX, y: e.clientY, dx, dy };
      cadre.setPointerCapture(e.pointerId);
    });
    cadre.addEventListener('pointermove', (e) => {
      if (!glisse) return;
      const taille = cadre.clientWidth || 300;
      const { cote } = calculerRecadrage(larg, haut, zoom, 0, 0);
      const echelle = taille / cote;
      dx = glisse.dx - (e.clientX - glisse.x) / echelle;
      dy = glisse.dy - (e.clientY - glisse.y) / echelle;
      placer();
    });
    const finGlisse = () => { glisse = null; };
    cadre.addEventListener('pointerup', finGlisse);
    cadre.addEventListener('pointercancel', finGlisse);
    f.querySelector('[data-photo-zoom]').oninput = (e) => {
      zoom = Number(e.target.value) || 1;
      placer();
    };
    f.querySelector('[data-photo-retour]').onclick = () => {
      URL.revokeObjectURL(urlApercu);
      ouvrirEditeur();
    };
    f.querySelector('[data-photo-valider]').onclick = async (e) => {
      const btn = e.currentTarget;
      btn.disabled = true;
      btn.textContent = 'Enregistrement…';
      try {
        const { sx, sy, cote } = calculerRecadrage(larg, haut, zoom, dx, dy);
        const canvas = document.createElement('canvas');
        canvas.width = 256; canvas.height = 256;
        const ctx = canvas.getContext('2d');
        ctx.fillStyle = '#171717';
        ctx.fillRect(0, 0, 256, 256);
        ctx.drawImage(bitmap, sx, sy, cote, cote, 0, 0, 256, 256);
        let dataUrl = '';
        for (const [type, qualite] of [['image/webp', 0.82], ['image/webp', 0.65],
            ['image/jpeg', 0.82], ['image/jpeg', 0.65], ['image/jpeg', 0.5]]) {
          dataUrl = canvas.toDataURL(type, qualite);
          if (dataUrl.startsWith('data:' + type) && dataUrl.length < 80000) break;
        }
        if (!/^data:image\/(webp|jpeg);base64,/.test(dataUrl) || dataUrl.length > 120000)
          throw new Error('compression');
        const r = await definirPhoto(dataUrl);
        URL.revokeObjectURL(urlApercu);
        window.toast?.(r.ok
          ? 'Photo enregistrée, visible par les autres joueurs 📷'
          : 'Photo gardée sur cet appareil, synchronisation à réessayer');
        if (window.QIDUEL_SOCIAL && QIDUEL_SOCIAL.ouvrirProfil)
          QIDUEL_SOCIAL.ouvrirProfil();
        else ouvrirEditeur();
      } catch {
        btn.disabled = false;
        btn.textContent = '✅ Utiliser cette photo';
        window.toast?.('Photo impossible à enregistrer, essaie une autre image.');
      }
    };
  }

  Object.assign(api, { pastille, imgSpark, imgWerd, srcPour, ouvrirEditeur,
    definirPhoto, supprimerPhoto, synchroniser, installerCss,
    maPhoto: () => ({ ...ma }), urlPhoto });
  installerCss();
  const demarrer = () => { synchroniser().catch(() => {}); };
  if (document.readyState === 'loading')
    document.addEventListener('DOMContentLoaded', () => setTimeout(demarrer, 800));
  else setTimeout(demarrer, 800);
  return api;
})();
if (typeof window !== 'undefined') window.EMOVIE_PHOTO = EMOVIE_PHOTO;
if (typeof module !== 'undefined' && module.exports) module.exports = EMOVIE_PHOTO;
