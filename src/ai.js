import { CONFIG, MODEL } from "./config.js";
import { session } from "./store.js";

export const serveur = () => !!CONFIG.supabaseUrl;
const KEY = "dv-cle-api";
export const cleLocale = {
  get: () => { try { return localStorage.getItem(KEY) || "" } catch { return "" } },
  set: v => { try { v ? localStorage.setItem(KEY, v.trim()) : localStorage.removeItem(KEY) } catch {} },
};
export const pret = () => serveur() ? !!session() : !!cleLocale.get();

// Paramètres communs à l'appel direct et au serveur
export function params(b) {
  return {
    model: MODEL,
    max_tokens: 64000,
    betas: ["server-side-fallback-2026-07-01"],
    fallbacks: "default",
    system: b.system,
    messages: b.messages,
    output_config: { effort: b.effort || "high", ...(b.schema ? { format: { type: "json_schema", schema: b.schema } } : {}) },
  };
}

/** Demande à Claude. content = texte ou blocs ; images = [{data, media_type}] (base64). */
export async function ask({ system, text, images = [], messages, schema, effort, onText, signal, long }) {
  const content = [...images.map(bloc), { type: "text", text }];
  const b = { system, messages: messages || [{ role: "user", content }], schema, effort };
  // Gros document sur serveur : traitement en arrière-plan, sans limite de durée
  if (serveur() && long) { const r = await appel({ ...b, lot: true }); return { lot: (await r.json()).id } }
  try {
    const out = serveur() ? await viaServeur(b, onText, signal) : await viaDirect(b, onText, signal);
    return lire(out, schema);
  } catch (e) {
    // Réponse coupée par la limite de durée du serveur : on bascule en arrière-plan
    if (e.coupe) { const r = await appel({ ...b, lot: true }); return { lot: (await r.json()).id } }
    throw e;
  }
}
function lire(out, schema) {
  if (!schema) return out;
  try { return JSON.parse(out) } catch { throw new Error("La réponse est arrivée incomplète. Réessaie.") }
}
async function appel(body, signal) {
  const s = session();
  if (!s) throw new Error("Connecte-toi d'abord (espace parent > Réglages).");
  const r = await fetch(CONFIG.supabaseUrl + "/functions/v1/claude", {
    method: "POST", signal,
    headers: { "content-type": "application/json", apikey: CONFIG.supabaseKey, authorization: "Bearer " + s.access_token },
    body: JSON.stringify(body),
  });
  if (!r.ok) { let m = ""; try { m = (await r.json()).erreur } catch {} throw new Error(m || "Le serveur ne répond pas (" + r.status + ").") }
  return r;
}
/** Suit un traitement en arrière-plan : renvoie null tant que ce n'est pas fini. */
export async function suivreLot(id, schema) {
  const r = await (await appel({ lotId: id })).json();
  if (r.statut !== "fini") return null;
  if (r.erreur) throw new Error(r.erreur);
  fin(r.stop);
  return lire(r.texte, schema);
}

function fin(stop) {
  if (stop === "refusal") throw new Error("Claude a refusé cette demande. Reformule ou change les photos.");
  if (stop === "max_tokens") throw new Error("La réponse était trop longue. Envoie moins de pages à la fois.");
}

async function viaDirect(b, onText, signal) {
  const apiKey = cleLocale.get();
  if (!apiKey) throw new Error("Ajoute ta clé API dans l'espace parent > Réglages.");
  const { default: Anthropic } = await import("@anthropic-ai/sdk");
  const client = new Anthropic({ apiKey, dangerouslyAllowBrowser: true });
  let acc = "";
  try {
    const stream = client.beta.messages.stream(params(b), { signal });
    stream.on("text", d => { acc += d; onText?.(acc) });
    const msg = await stream.finalMessage();
    fin(msg.stop_reason);
    return msg.content.filter(x => x.type === "text").map(x => x.text).join("");
  } catch (e) {
    if (e instanceof Anthropic.AuthenticationError) throw new Error("Clé API refusée : vérifie-la dans les réglages.");
    if (e instanceof Anthropic.RateLimitError) throw new Error("Trop de demandes d'un coup : réessaie dans une minute.");
    if (e instanceof Anthropic.APIConnectionError) throw new Error("Pas de connexion internet.");
    throw e;
  }
}

async function viaServeur(b, onText, signal) {
  const r = await appel(b, signal);
  const rd = r.body.getReader(), dec = new TextDecoder();
  let buf = "", acc = "";
  for (;;) {
    const { value, done } = await rd.read();
    if (done) break;
    buf += dec.decode(value, { stream: true });
    let i;
    while ((i = buf.indexOf("\n")) >= 0) {
      const line = buf.slice(0, i); buf = buf.slice(i + 1);
      if (!line) continue;
      const m = JSON.parse(line);
      if (m.d) { acc += m.d; onText?.(acc) }
      if (m.error) throw new Error(m.error);
      if (m.stop) { fin(m.stop); return acc }
    }
  }
  throw Object.assign(new Error("Réponse coupée."), { coupe: true });
}

/** Pièce jointe (photo, PDF, texte) -> bloc de message Claude. */
export function bloc(i) {
  if (i.media_type === "application/pdf") return { type: "document", source: { type: "base64", media_type: "application/pdf", data: i.data }, title: i.nom };
  if (i.texte != null) return { type: "document", source: { type: "text", media_type: "text/plain", data: i.texte }, title: i.nom };
  return { type: "image", source: { type: "base64", media_type: i.media_type, data: i.data } };
}

const MAX_PDF = 20 * 1024 * 1024;
/** N'importe quel document -> pièce jointe : photo, PDF, Word (.docx) ou texte. */
export async function fichier(f) {
  const n = f.name || "document", ext = n.split(".").pop().toLowerCase();
  if (f.type.startsWith("image/")) return photo(f);
  if (f.type === "application/pdf" || ext === "pdf") {
    if (f.size > MAX_PDF) throw new Error(`« ${n} » est trop lourd (20 Mo maximum).`);
    const b = new Uint8Array(await f.arrayBuffer()); let s = ""; for (let i = 0; i < b.length; i += 0x8000) s += String.fromCharCode(...b.subarray(i, i + 0x8000));
    return { nom: n, data: btoa(s), media_type: "application/pdf", icone: "📄" };
  }
  if (ext === "docx") {
    const { default: mammoth } = await import("mammoth/mammoth.browser.js");
    const { value } = await mammoth.extractRawText({ arrayBuffer: await f.arrayBuffer() });
    return { nom: n, texte: value, icone: "📝" };
  }
  if (f.type.startsWith("text/") || ["txt", "md", "csv", "rtf", "html", "htm"].includes(ext)) return { nom: n, texte: await f.text(), icone: "📝" };
  throw new Error(`« ${n} » : format non pris en charge. Envoie une photo, un PDF, un Word (.docx) ou un texte. Pour un ancien .doc ou un .odt, enregistre-le en PDF.`);
}

/** Photo -> JPEG base64 réduit (1600 px max). */
export function photo(file) {
  return new Promise((res, rej) => {
    const img = new Image();
    img.onload = () => {
      const s = Math.min(1, 1600 / Math.max(img.width, img.height));
      const c = document.createElement("canvas");
      c.width = Math.round(img.width * s); c.height = Math.round(img.height * s);
      c.getContext("2d").drawImage(img, 0, 0, c.width, c.height);
      const url = c.toDataURL("image/jpeg", 0.85);
      res({ url, data: url.split(",")[1], media_type: "image/jpeg" });
    };
    img.onerror = rej;
    img.src = URL.createObjectURL(file);
  });
}
