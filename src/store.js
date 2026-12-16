// Données de la famille : localStorage, et synchronisation Supabase si configuré.
import { CONFIG } from "./config.js";

let sb = null, sess = null, uid = null;
const mem = {};
const P = "dv-";
const listeners = new Set();

export const session = () => sess;
export const onChange = f => listeners.add(f);

function lsGet(k) { try { return JSON.parse(localStorage.getItem(P + k)) } catch { return null } }
function lsSet(k, v) { try { v == null ? localStorage.removeItem(P + k) : localStorage.setItem(P + k, JSON.stringify(v)) } catch {} }

export function get(k, def = null) { return k in mem ? mem[k] : (mem[k] = lsGet(k)) ?? def }
export function keys(prefix) {
  const out = new Set(Object.keys(mem).filter(k => k.startsWith(prefix) && mem[k] != null));
  try { for (let i = 0; i < localStorage.length; i++) { const k = localStorage.key(i); if (k.startsWith(P + prefix)) out.add(k.slice(P.length)) } } catch {}
  return [...out];
}
export async function set(k, v) {
  mem[k] = v; lsSet(k, v);
  if (sb && uid) {
    const q = v == null ? sb.from("donnees").delete().eq("user_id", uid).eq("cle", k)
      : sb.from("donnees").upsert({ user_id: uid, cle: k, valeur: v, maj: new Date().toISOString() });
    const { error } = await q; if (error) console.warn(error.message);
  }
}

export async function init() {
  if (!CONFIG.supabaseUrl) return;
  const { createClient } = await import("@supabase/supabase-js");
  sb = createClient(CONFIG.supabaseUrl, CONFIG.supabaseKey);
  const { data } = await sb.auth.getSession();
  await setSession(data.session);
  sb.auth.onAuthStateChange((_e, s) => { setSession(s) });
}
async function setSession(s) {
  const changed = (s?.user?.id || null) !== uid;
  sess = s; uid = s?.user?.id || null;
  if (uid && changed) await pull();
  if (changed) listeners.forEach(f => f());
}
async function pull() {
  const { data, error } = await sb.from("donnees").select("cle,valeur").eq("user_id", uid);
  if (error) return console.warn(error.message);
  for (const r of data) { mem[r.cle] = r.valeur; lsSet(r.cle, r.valeur) }
}
export async function login(email, password) {
  const { error } = await sb.auth.signInWithPassword({ email, password });
  if (error) throw new Error(/confirm/i.test(error.message) ? "Adresse pas encore confirmée : clique sur le lien reçu par e-mail." : "E-mail ou mot de passe incorrect.");
}
export async function creerCompte(email, password) {
  const { data, error } = await sb.auth.signUp({ email, password });
  if (error) throw new Error(error.message);
  return !data.session; // true = confirmation par e-mail nécessaire
}
export async function changerMdp(password) {
  const { error } = await sb.auth.updateUser({ password });
  if (error) throw new Error(error.message);
}
export async function logout() { await sb?.auth.signOut() }
export const syncActive = () => !!sb;
