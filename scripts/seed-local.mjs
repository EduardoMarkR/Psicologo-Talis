// Dados de exemplo SÓ para a prévia local (Supabase no Docker). Nunca rode no Supabase real do Talis.
// Uso: node --env-file=.env.local scripts/seed-local.mjs
//
// Logins de teste criados:
//   Admin (Talis):  talis@teste.local  /  Talis@2026
//   Paciente Ana:   ana@teste.local    /  Paciente@2026   (precisa de legenda, usa Libras)
//   Paciente Bruno: bruno@teste.local  /  Paciente@2026   (prefere chat, atendimento gratuito)
import { createClient } from "@supabase/supabase-js";

const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
if (!url?.includes("127.0.0.1") && !url?.includes("localhost")) {
  console.error("Este script só roda no Supabase local. URL atual:", url);
  process.exit(1);
}
const db = createClient(url, process.env.SUPABASE_SERVICE_ROLE_KEY, { auth: { persistSession: false } });

async function criarLogin(email, senha, nome) {
  const { data: lista } = await db.auth.admin.listUsers();
  const existente = lista.users.find((u) => u.email === email);
  if (existente) return existente.id;
  const { data, error } = await db.auth.admin.createUser({ email, password: senha, email_confirm: true, user_metadata: { nome } });
  if (error) throw error;
  return data.user.id;
}

const min = 60_000;
const hora = 60 * min;
const agora = Date.now();
const iso = (t) => new Date(t).toISOString();
const ok = (r) => {
  if (r.error) throw r.error;
  return r.data;
};

// Limpa dados de exemplo anteriores
ok(await db.from("consultas").delete().neq("id", "00000000-0000-0000-0000-000000000000"));
ok(await db.from("anotacoes").delete().neq("id", "00000000-0000-0000-0000-000000000000"));
ok(await db.from("pacientes").delete().neq("id", "00000000-0000-0000-0000-000000000000"));
ok(await db.from("disponibilidade").delete().neq("id", "00000000-0000-0000-0000-000000000000"));

// 1) Talis (primeiro login = admin)
const talisId = await criarLogin("talis@teste.local", "Talis@2026", "Talis");
ok(await db.from("perfis").upsert({ id: talisId, papel: "admin", trocar_senha: false }));
ok(
  await db
    .from("profissional")
    .update({
      nome: "Talis", crp: "06/000000 (exemplo)", cpf: "000.000.000-00", cidade: "São Paulo/SP", duracao_min: 50, intervalo_min: 10,
      // Textos de EXEMPLO da seção "Sobre" — o Talis troca pelos dele em Configurações
      sobre: "[Texto de exemplo] Sou psicólogo e atendo online pessoas de todo o Brasil.\n\nTrabalho com a comunidade LGBTQIA+ e com pessoas com deficiência, buscando um espaço de escuta acolhedor, sem julgamentos.",
      metodologia: "[Texto de exemplo] Aqui o Talis conta sua abordagem (por exemplo, a linha teórica que segue) e como são as sessões: duração, frequência e o que esperar do processo.",
    })
    .eq("id", 1),
);

// 2) Horários: segunda a sexta, 9h–12h e 14h–19h
const faixas = [];
for (const dia of [1, 2, 3, 4, 5]) {
  faixas.push({ dia_semana: dia, hora_inicio: "09:00", hora_fim: "12:00" });
  faixas.push({ dia_semana: dia, hora_inicio: "14:00", hora_fim: "19:00" });
}
ok(await db.from("disponibilidade").insert(faixas));

// 3) Pacientes
const anaUser = await criarLogin("ana@teste.local", "Paciente@2026", "Ana");
const brunoUser = await criarLogin("bruno@teste.local", "Paciente@2026", "Bruno");
for (const id of [anaUser, brunoUser]) ok(await db.from("perfis").upsert({ id, papel: "paciente", trocar_senha: false }));

const [ana] = ok(
  await db
    .from("pacientes")
    .insert({
      user_id: anaUser, nome: "Ana Paula Souza", nome_social: "Ana", pronomes: "ela/dela", email: "ana@teste.local",
      telefone: "(11) 90000-0001", valor_sessao: 80, precisa_legenda: true, usa_libras: true, ler_mensagens_em_voz: false,
    })
    .select("id"),
);
const [bruno] = ok(
  await db
    .from("pacientes")
    .insert({
      user_id: brunoUser, nome: "Bruno Lima", pronomes: "ele/dele", email: "bruno@teste.local",
      telefone: "(11) 90000-0002", prefere_chat: true, ler_mensagens_em_voz: true, valor_sessao: 0,
    })
    .select("id"),
);
ok(await db.from("anotacoes").insert({ paciente_id: ana.id, texto: "Exemplo de anotação sigilosa: só o Talis vê." }));

// 4) Consultas da Ana
const sessao = (inicio, extra = {}) => ({ paciente_id: ana.id, inicio: iso(inicio), fim: iso(inicio + 50 * min), valor: 80, ...extra });
const consultas = ok(
  await db
    .from("consultas")
    .insert([
      sessao(agora - 5 * min), // acontecendo agora: a sala está aberta
      sessao(agora + 10 * hora), // menos de 24h: não pode desmarcar
      sessao(agora + 3 * 24 * hora), // mais de 24h: pode desmarcar/reagendar
      sessao(agora - 7 * 24 * hora, { status: "realizada", paciente_entrou_em: iso(agora - 7 * 24 * hora) }),
      sessao(agora - 14 * 24 * hora, { status: "falta" }),
      { paciente_id: bruno.id, inicio: iso(agora + 2 * 24 * hora), fim: iso(agora + 2 * 24 * hora + 50 * min), valor: 0, pagamento_status: "isento" },
    ], { defaultToNull: false })
    .select("id, status"),
);
// A sessão realizada já foi paga (gera recibo nº 1)
const realizada = consultas.find((c) => c.status === "realizada");
ok(await db.from("consultas").update({ pagamento_status: "pago", forma_pagamento: "Pix" }).eq("id", realizada.id));

console.log("Dados de exemplo criados. Logins no topo deste arquivo.");
