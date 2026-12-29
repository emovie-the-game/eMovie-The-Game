var __defProp = Object.defineProperty;
var __name = (target, value) => __defProp(target, "name", { value, configurable: true });

// src/room-logic.js
var FORMATS = {
  "1v1": { joueursMax: 2, equipes: 2 },
  "2v2": { joueursMax: 4, equipes: 2 },
  "4v4": { joueursMax: 8, equipes: 2 },
  libre: { joueursMax: 8, equipes: 0 }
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
    deja.connecte = true;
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
  if (salon.joueurs.length < 2) return { erreur: "pas_assez_de_joueurs" };
  if (!salon.joueurs.every((j) => j.pret || j.id === salon.hoteId))
    return { erreur: "pas_tous_prets" };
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
function partir(salon, id) {
  salon.joueurs = salon.joueurs.filter((j) => j.id !== id);
  if (salon.hoteId === id) salon.hoteId = salon.joueurs[0]?.id || null;
  salon.seq++;
  return { ok: true, vide: salon.joueurs.length === 0 };
}
__name(partir, "partir");
function deconnecter(salon, id, maintenant = Date.now()) {
  const j = salon.joueurs.find((x) => x.id === id);
  if (j) {
    j.connecte = false;
    j.dernierVu = maintenant;
    salon.seq++;
  }
  return { ok: true };
}
__name(deconnecter, "deconnecter");
function vuePublique(salon) {
  return {
    code: salon.code,
    format: salon.format,
    jeuId: salon.jeuId,
    statut: salon.statut,
    joueursMax: salon.joueursMax,
    hoteId: salon.hoteId,
    seq: salon.seq,
    expireA: salon.expireA,
    joueurs: salon.joueurs.map(({ id, pseudo, avatar, equipe, pret, connecte }) => ({ id, pseudo, avatar, equipe, pret, connecte }))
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
  diffuser() {
    const msg = JSON.stringify({ type: "etat", salon: vuePublique(this.salon) });
    for (const ws of this.ctx.getWebSockets()) {
      try {
        ws.send(msg);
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
      await this.ctx.storage.setAlarm(this.salon.expireA);
      return json({ salon: vuePublique(this.salon) });
    }
    if (!this.salon || Date.now() > this.salon.expireA)
      return json({ erreur: "salon_introuvable" }, 404);
    if (url.pathname === "/etat") return json({ salon: vuePublique(this.salon) });
    if (url.pathname === "/ws") {
      if (requete.headers.get("upgrade") !== "websocket")
        return json({ erreur: "websocket_requis" }, 426);
      const paire = new WebSocketPair();
      const [client, serveur] = Object.values(paire);
      const uid = url.searchParams.get("uid");
      this.ctx.acceptWebSocket(serveur, [uid]);
      serveur.serializeAttachment({ uid, pseudo: url.searchParams.get("pseudo") || "" });
      serveur.send(JSON.stringify({ type: "etat", salon: vuePublique(this.salon) }));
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
      default:
        r = { erreur: "action_inconnue" };
    }
    if (r.erreur) {
      ws.send(JSON.stringify({ type: "erreur", erreur: r.erreur }));
      return;
    }
    this.ecrire();
    this.diffuser();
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
  async webSocketClose(ws) {
    const { uid } = ws.deserializeAttachment() || {};
    if (this.salon && uid && this.ctx.getWebSockets(uid).length <= 1) {
      deconnecter(this.salon, uid);
      this.ecrire();
      this.diffuser();
    }
  }
  async alarm() {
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
