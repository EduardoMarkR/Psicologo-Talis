// Teste da sala na prévia local: simula a paciente Ana entrando na sala da consulta de agora,
// mandando uma legenda e uma mensagem de chat para o Talis (que deve estar na sala no navegador).
// Uso: node --experimental-websocket --env-file=.env.local scripts/teste-sala-local.mjs
import { createClient } from "@supabase/supabase-js";

const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
if (!url?.includes("127.0.0.1") && !url?.includes("localhost")) process.exit(1);
const sb = createClient(url, process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY, { auth: { persistSession: false } });

const { error: e1 } = await sb.auth.signInWithPassword({ email: "ana@teste.local", password: "Paciente@2026" });
if (e1) throw e1;

const agora = new Date().toISOString();
const { data: c } = await sb.from("consultas").select("id").eq("status", "agendada").lte("inicio", agora).gte("fim", agora).single();
console.log("Consulta de agora:", c?.id);

const { error: e2 } = await sb.rpc("registrar_entrada", { p_consulta: c.id });
console.log("registrar_entrada:", e2 ? "ERRO " + e2.message : "ok");

await sb.realtime.setAuth();
const ch = sb.channel(`sala:${c.id}`, { config: { private: true, broadcast: { self: false }, presence: { key: "paciente" } } });
ch.on("broadcast", { event: "sinal" }, ({ payload }) => console.log("sinal recebido:", payload.type));
ch.on("presence", { event: "sync" }, () => console.log("presença:", Object.keys(ch.presenceState()).join(", ")));

await new Promise((ok) =>
  ch.subscribe(async (status) => {
    console.log("canal:", status);
    if (status === "SUBSCRIBED") {
      await ch.track({ papel: "paciente" });
      await ch.send({ type: "broadcast", event: "sinal", payload: { type: "pronto", resposta: false, de: "paciente" } });
      ok();
    }
  }),
);

const dados = (d) => ch.send({ type: "broadcast", event: "dados", payload: { json: JSON.stringify(d) } });
await new Promise((r) => setTimeout(r, 1500));
await dados({ t: "legenda", id: 1, texto: "Oi Talis, estou te ouvindo pela legenda", final: true });
await dados({ t: "chat", id: crypto.randomUUID(), texto: "Olá! Mensagem de teste pelo chat.", em: Date.now() });
console.log("legenda e chat enviados");

// Teste de segurança: outro canal (de consulta que não é dela) deve ser recusado
const intruso = sb.channel("sala:00000000-0000-0000-0000-000000000000", { config: { private: true } });
await new Promise((ok) => intruso.subscribe((s) => { if (s !== "SUBSCRIBED" || true) { console.log("canal de outra consulta:", s); ok(); } }));

await new Promise((r) => setTimeout(r, 20000));
process.exit(0);
