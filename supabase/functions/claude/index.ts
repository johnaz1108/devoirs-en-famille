// Proxy Claude : garde la clé API côté serveur, réservé aux comptes autorisés (table autorises).
// POST { system, messages, schema?, effort? }            -> flux NDJSON {d} ... {stop}
// POST { lot: true, system, messages, schema?, effort? } -> { id } (traitement en arrière-plan, sans limite de durée)
// POST { lotId }                                         -> { statut, texte?, stop?, erreur? }
import Anthropic from "npm:@anthropic-ai/sdk@1.21.0";
import { createClient } from "npm:@supabase/supabase-js@2.120.1";

const MODEL = "claude-opus-5-5";
let client: Anthropic | null = null;
const cors = {
  "access-control-allow-origin": "*",
  "access-control-allow-headers": "authorization, apikey, content-type, x-client-info",
  "access-control-allow-methods": "POST, OPTIONS",
};
const json = (o: unknown, status = 200) => new Response(JSON.stringify(o), { status, headers: { ...cors, "content-type": "application/json" } });

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: cors });
  const sb = createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_ANON_KEY")!, {
    global: { headers: { Authorization: req.headers.get("authorization") ?? "" } },
  });
  const { data: { user } } = await sb.auth.getUser();
  const { data: ok } = user ? await sb.rpc("est_autorise") : { data: false };
  if (!user || ok !== true) return json({ erreur: "Ce compte n'est pas autorisé." }, 403);
  if (!Deno.env.get("ANTHROPIC_API_KEY")) return json({ erreur: "La clé API n'est pas encore enregistrée sur le serveur." }, 503);
  client ??= new Anthropic();

  const b = await req.json();

  // Suivi d'un traitement en arrière-plan
  if (typeof b.lotId === "string") {
    try {
      const lot = await client.messages.batches.retrieve(b.lotId);
      if (lot.processing_status !== "ended") return json({ statut: "en_cours" });
      for await (const r of await client.messages.batches.results(b.lotId)) {
        if (r.result.type === "succeeded") {
          const m = r.result.message;
          return json({ statut: "fini", stop: m.stop_reason, texte: m.content.filter((x) => x.type === "text").map((x) => (x as { text: string }).text).join("") });
        }
        return json({ statut: "fini", erreur: "Le traitement a échoué (" + r.result.type + "). Réessaie." });
      }
      return json({ statut: "fini", erreur: "Aucun résultat." });
    } catch (e) {
      return json({ erreur: e instanceof Anthropic.APIError ? "Erreur Claude (" + e.status + ")." : "Erreur du serveur." }, 502);
    }
  }

  if (!Array.isArray(b.messages) || b.messages.length > 60) return json({ erreur: "Requête invalide." }, 400);
  const effort = ["low", "medium", "high", "xhigh"].includes(b.effort) ? b.effort : "high";
  const base = {
    model: MODEL,
    max_tokens: 64000,
    system: typeof b.system === "string" ? b.system : undefined,
    messages: b.messages,
    output_config: { effort, ...(b.schema ? { format: { type: "json_schema" as const, schema: b.schema } } : {}) },
  };

  // Lancement en arrière-plan (gros documents)
  if (b.lot) {
    try {
      const lot = await client.messages.batches.create({ requests: [{ custom_id: "demande", params: base }] });
      return json({ id: lot.id });
    } catch (e) {
      return json({ erreur: e instanceof Anthropic.APIError ? "Erreur Claude (" + e.status + ")." : "Erreur du serveur." }, 502);
    }
  }

  // Réponse en direct (flux)
  const enc = new TextEncoder();
  const body = new ReadableStream({
    async start(ctl) {
      const send = (o: unknown) => ctl.enqueue(enc.encode(JSON.stringify(o) + "\n"));
      try {
        const stream = client!.beta.messages.stream({ ...base, betas: ["server-side-fallback-2026-07-01"], fallbacks: "default" });
        stream.on("text", (d) => send({ d }));
        const msg = await stream.finalMessage();
        send({ stop: msg.stop_reason });
      } catch (e) {
        if (e instanceof Anthropic.RateLimitError) send({ error: "Trop de demandes d'un coup : réessaie dans une minute." });
        else if (e instanceof Anthropic.APIError) send({ error: "Erreur Claude (" + e.status + ")." });
        else send({ error: "Erreur du serveur." });
      }
      ctl.close();
    },
  });
  return new Response(body, { headers: { ...cors, "content-type": "application/x-ndjson" } });
});
