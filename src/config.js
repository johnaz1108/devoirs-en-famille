// Projet Supabase « devoirs-en-famille ». La clé publishable est publique par nature (protégée par les règles RLS).
export const CONFIG = {
  supabaseUrl: import.meta.env.VITE_SUPABASE_URL ?? "https://mjgnmatkoiahihzqkxzo.supabase.co",
  supabaseKey: import.meta.env.VITE_SUPABASE_KEY ?? "sb_publishable_ivVzmNGif5iIS7O4FiwgFw_SN3z5yug",
};
export const MODEL = "claude-opus-5-5";
