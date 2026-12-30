"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { after } from "next/server";
import { exigirAdmin } from "@/lib/auth";
import { deDataEHora, somarDias } from "@/lib/datas";
import { removerEvento, sincronizarConsulta } from "@/lib/google";
import { criarClienteAdmin } from "@/lib/supabase/server";
import type { StatusConsulta } from "@/lib/tipos";

export type Resultado = { erro?: string; ok?: string; senha?: string; email?: string };

const txt = (f: FormData, k: string) => String(f.get(k) ?? "").trim();
const bool = (f: FormData, k: string) => f.get(k) === "on";
const num = (f: FormData, k: string) => {
  const v = txt(f, k).replace(",", ".");
  return v === "" ? null : Number(v);
};

function atualizarTelas() {
  revalidatePath("/", "layout");
}

/** Atualiza o Google Agenda depois de responder (não deixa a tela esperando). */
function sincronizar(...ids: string[]) {
  after(async () => {
    for (const id of ids) await sincronizarConsulta(id);
  });
}

function senhaProvisoria() {
  // Sem letras/números parecidos (0/O, 1/l) para facilitar a digitação
  const chars = "abcdefghjkmnpqrstuvwxyzABCDEFGHJKLMNPQRSTUVWXYZ23456789";
  const bytes = crypto.getRandomValues(new Uint32Array(10));
  return Array.from(bytes, (b) => chars[b % chars.length]).join("");
}

function erroBanco(msg?: string, code?: string) {
  if (code === "23P01") return "Já existe uma consulta nesse horário.";
  if (code === "23503") return "Este registro está ligado a outros dados e não pode ser removido.";
  return msg || "Algo deu errado. Tente de novo.";
}

function dadosPaciente(f: FormData) {
  return {
    nome: txt(f, "nome"),
    nome_social: txt(f, "nome_social"),
    pronomes: txt(f, "pronomes"),
    email: txt(f, "email").toLowerCase(),
    telefone: txt(f, "telefone"),
    cpf: txt(f, "cpf"),
    data_nascimento: txt(f, "data_nascimento") || null,
    contato_emergencia: txt(f, "contato_emergencia"),
    valor_sessao: num(f, "valor_sessao"),
    precisa_legenda: bool(f, "precisa_legenda"),
    prefere_chat: bool(f, "prefere_chat"),
    usa_libras: bool(f, "usa_libras"),
    baixa_visao: bool(f, "baixa_visao"),
    ler_mensagens_em_voz: bool(f, "ler_mensagens_em_voz"),
    outras_necessidades: txt(f, "outras_necessidades"),
  };
}

/** Cada paciente tem o próprio valor (não existe valor padrão). 0 = gratuito. */
function validarValor(v: number | null) {
  if (v === null) return "Informe o valor da sessão deste paciente (use 0 para atendimento gratuito).";
  if (Number.isNaN(v) || v < 0) return "Valor inválido. Use só números, por exemplo 60 ou 75,50.";
  return null;
}

// ---------------------------------------------------------------- Pacientes

export async function criarPaciente(_: Resultado, f: FormData): Promise<Resultado> {
  const { supabase } = await exigirAdmin();
  const dados = dadosPaciente(f);
  if (!dados.nome) return { erro: "Informe o nome." };
  const erroValor = validarValor(dados.valor_sessao);
  if (erroValor) return { erro: erroValor };

  const { data, error } = await supabase.from("pacientes").insert(dados).select("id").single();
  if (error) return { erro: erroBanco(error.message, error.code) };

  atualizarTelas();
  redirect(`/admin/pacientes/${data.id}?novo=1`);
}

export async function atualizarPaciente(id: string, _: Resultado, f: FormData): Promise<Resultado> {
  const { supabase } = await exigirAdmin();
  const dados = { ...dadosPaciente(f), ativo: bool(f, "ativo") };
  if (!dados.nome) return { erro: "Informe o nome." };
  const erroValor = validarValor(dados.valor_sessao);
  if (erroValor) return { erro: erroValor };
  const { error } = await supabase.from("pacientes").update(dados).eq("id", id);
  if (error) return { erro: erroBanco(error.message, error.code) };
  atualizarTelas();
  return { ok: "Dados salvos." };
}

/** Cria o login do paciente (ou gera nova senha provisória). A senha aparece uma única vez. */
export async function gerarAcesso(id: string): Promise<Resultado> {
  const { supabase } = await exigirAdmin();
  const { data: p } = await supabase.from("pacientes").select("id, nome, email, user_id").eq("id", id).single();
  if (!p) return { erro: "Paciente não encontrado." };
  if (!p.email) return { erro: "Cadastre um e-mail para o paciente antes de criar o acesso." };

  const admin = criarClienteAdmin();
  const senha = senhaProvisoria();
  let userId = p.user_id as string | null;

  if (userId) {
    const { error } = await admin.auth.admin.updateUserById(userId, { password: senha, email: p.email });
    if (error) return { erro: "Não foi possível gerar a nova senha: " + error.message };
  } else {
    const { data, error } = await admin.auth.admin.createUser({
      email: p.email,
      password: senha,
      email_confirm: true,
      user_metadata: { nome: p.nome },
    });
    if (error || !data.user) {
      return { erro: error?.message?.includes("already") ? "Este e-mail já tem um login. Use outro e-mail." : "Não foi possível criar o acesso: " + error?.message };
    }
    userId = data.user.id;
    await admin.from("pacientes").update({ user_id: userId }).eq("id", id);
  }

  await admin.from("perfis").upsert({ id: userId, papel: "paciente", trocar_senha: true });
  atualizarTelas();
  return { ok: "Acesso pronto.", senha, email: p.email };
}

export async function adicionarAnotacao(pacienteId: string, f: FormData) {
  const { supabase } = await exigirAdmin();
  const texto = txt(f, "texto");
  if (texto) await supabase.from("anotacoes").insert({ paciente_id: pacienteId, texto });
  revalidatePath(`/admin/pacientes/${pacienteId}`);
}

export async function excluirAnotacao(id: string, pacienteId: string) {
  const { supabase } = await exigirAdmin();
  await supabase.from("anotacoes").delete().eq("id", id);
  revalidatePath(`/admin/pacientes/${pacienteId}`);
}

// ---------------------------------------------------------------- Consultas

export async function agendarConsulta(_: Resultado, f: FormData): Promise<Resultado> {
  const { supabase, user } = await exigirAdmin();
  const pacienteId = txt(f, "paciente_id");
  const dia = txt(f, "dia");
  const horaIni = txt(f, "hora");
  const repetir = Math.min(Math.max(Number(txt(f, "repetir") || "1"), 1), 52);
  if (!pacienteId || !dia || !horaIni) return { erro: "Escolha o paciente, o dia e o horário." };

  const [{ data: cfg }, { data: pac }] = await Promise.all([
    supabase.from("profissional").select("duracao_min").eq("id", 1).single(),
    supabase.from("pacientes").select("valor_sessao").eq("id", pacienteId).single(),
  ]);
  const duracao = cfg?.duracao_min ?? 50;
  // Valor desta consulta: o digitado no formulário ou, se vazio, o valor cadastrado do paciente.
  const valorInformado = num(f, "valor");
  const valor = valorInformado ?? (pac?.valor_sessao === null || pac?.valor_sessao === undefined ? null : Number(pac.valor_sessao));
  const erroValor = validarValor(valor);
  if (erroValor || valor === null) {
    return { erro: valorInformado === null ? "Este paciente ainda não tem valor cadastrado. Informe o valor desta sessão." : erroValor! };
  }

  const linhas = Array.from({ length: repetir }, (_, i) => {
    const inicio = deDataEHora(somarDias(dia, i * 7), horaIni);
    return {
      paciente_id: pacienteId,
      inicio: inicio.toISOString(),
      fim: new Date(inicio.getTime() + duracao * 60_000).toISOString(),
      valor,
      pagamento_status: valor === 0 ? "isento" : "pendente",
    };
  });

  let criadas = 0;
  const conflitos: string[] = [];
  const novas: string[] = [];
  for (const linha of linhas) {
    const { data, error } = await supabase.from("consultas").insert(linha).select("id").single();
    if (error) {
      if (error.code === "23P01") conflitos.push(new Date(linha.inicio).toLocaleDateString("pt-BR", { timeZone: "America/Sao_Paulo" }));
      else return { erro: erroBanco(error.message, error.code) };
    } else {
      criadas++;
      novas.push(data.id);
      await supabase.from("eventos_consulta").insert({ consulta_id: data.id, tipo: "agendada", detalhes: "Agendada pelo psicólogo.", autor: user.id });
    }
  }

  atualizarTelas();
  sincronizar(...novas);
  if (!criadas) return { erro: "Horário ocupado. Nenhuma consulta foi criada." };
  return {
    ok: `${criadas} consulta(s) agendada(s).` + (conflitos.length ? ` Não agendadas por conflito: ${conflitos.join(", ")}.` : ""),
  };
}

export async function alterarStatus(id: string, status: StatusConsulta) {
  const { supabase, user } = await exigirAdmin();
  const { data: c } = await supabase.from("consultas").select("valor, pagamento_status").eq("id", id).single();
  if (!c) return;

  let pagamento = c.pagamento_status as string;
  if (pagamento !== "pago") {
    if (status === "cancelada_profissional" || status === "cancelada_paciente") pagamento = "nao_cobrado";
    else if (status === "falta_justificada") pagamento = "isento";
    else pagamento = Number(c.valor) === 0 ? "isento" : "pendente";
  }

  await supabase
    .from("consultas")
    .update({
      status,
      pagamento_status: pagamento,
      cancelada_em: status.startsWith("cancelada") ? new Date().toISOString() : null,
    })
    .eq("id", id);
  await supabase.from("eventos_consulta").insert({ consulta_id: id, tipo: status, detalhes: "Alterado pelo psicólogo.", autor: user.id });
  atualizarTelas();
  sincronizar(id);
}

export async function reagendarAdmin(id: string, _: Resultado, f: FormData): Promise<Resultado> {
  const { supabase, user } = await exigirAdmin();
  const dia = txt(f, "dia");
  const horaIni = txt(f, "hora");
  if (!dia || !horaIni) return { erro: "Escolha o novo dia e horário." };

  const { data: c } = await supabase.from("consultas").select("inicio, fim").eq("id", id).single();
  if (!c) return { erro: "Consulta não encontrada." };
  const duracao = new Date(c.fim).getTime() - new Date(c.inicio).getTime();
  const inicio = deDataEHora(dia, horaIni);

  const { error } = await supabase
    .from("consultas")
    .update({ inicio: inicio.toISOString(), fim: new Date(inicio.getTime() + duracao).toISOString(), status: "agendada" })
    .eq("id", id);
  if (error) return { erro: erroBanco(error.message, error.code) };

  await supabase.from("eventos_consulta").insert({
    consulta_id: id,
    tipo: "reagendada_profissional",
    detalhes: `Nova data: ${dia} ${horaIni}`,
    autor: user.id,
  });
  atualizarTelas();
  sincronizar(id);
  return { ok: "Consulta reagendada." };
}

export async function salvarObservacaoConsulta(id: string, f: FormData) {
  const { supabase } = await exigirAdmin();
  await supabase.from("consultas").update({ observacao: txt(f, "observacao"), valor: num(f, "valor") ?? 0 }).eq("id", id);
  atualizarTelas();
}

export async function excluirConsulta(id: string) {
  const { supabase } = await exigirAdmin();
  const { data: c } = await supabase.from("consultas").select("google_event_id").eq("id", id).single();
  await removerEvento(c?.google_event_id ?? null);
  await supabase.from("consultas").delete().eq("id", id);
  atualizarTelas();
  redirect("/admin/agenda");
}

// ---------------------------------------------------------------- Pagamentos

export async function registrarPagamento(id: string, f: FormData) {
  const { supabase, user } = await exigirAdmin();
  const forma = txt(f, "forma") || "Pix";
  await supabase.from("consultas").update({ pagamento_status: "pago", forma_pagamento: forma }).eq("id", id);
  await supabase.from("eventos_consulta").insert({ consulta_id: id, tipo: "pago", detalhes: `Pagamento registrado (${forma}).`, autor: user.id });
  atualizarTelas();
}

export async function mudarPagamento(id: string, status: "pendente" | "isento") {
  const { supabase, user } = await exigirAdmin();
  await supabase.from("consultas").update({ pagamento_status: status }).eq("id", id);
  await supabase.from("eventos_consulta").insert({
    consulta_id: id,
    tipo: status === "isento" ? "isento" : "pagamento_desfeito",
    detalhes: status === "isento" ? "Cobrança dispensada." : "Pagamento voltou para 'a pagar'.",
    autor: user.id,
  });
  atualizarTelas();
}

// ---------------------------------------------------------------- Google Agenda

export async function sincronizarFuturas() {
  const { supabase } = await exigirAdmin();
  const { data } = await supabase
    .from("consultas")
    .select("id")
    .gte("inicio", new Date().toISOString())
    .in("status", ["agendada", "cancelada_paciente", "cancelada_profissional"]);
  for (const c of data ?? []) await sincronizarConsulta(c.id);
  revalidatePath("/admin/configuracoes");
}

export async function desconectarGoogle() {
  await exigirAdmin();
  await criarClienteAdmin().from("integracao_google").delete().eq("id", 1);
  revalidatePath("/admin/configuracoes");
}

// ---------------------------------------------------------------- Configurações

export async function salvarConfiguracoes(_: Resultado, f: FormData): Promise<Resultado> {
  const { supabase } = await exigirAdmin();
  const { error } = await supabase
    .from("profissional")
    .update({
      nome: txt(f, "nome"),
      crp: txt(f, "crp"),
      cpf: txt(f, "cpf"),
      telefone: txt(f, "telefone"),
      email: txt(f, "email"),
      cidade: txt(f, "cidade"),
      endereco: txt(f, "endereco"),
      duracao_min: num(f, "duracao_min") ?? 50,
      intervalo_min: num(f, "intervalo_min") ?? 10,
      atualizado_em: new Date().toISOString(),
    })
    .eq("id", 1);
  if (error) return { erro: erroBanco(error.message, error.code) };
  atualizarTelas();
  return { ok: "Configurações salvas." };
}

const TIPOS_FOTO: Record<string, string> = { "image/jpeg": "jpg", "image/png": "png", "image/webp": "webp" };

/** Seção "Sobre" da página inicial: foto, apresentação e metodologia. */
export async function salvarPaginaInicial(_: Resultado, f: FormData): Promise<Resultado> {
  const { supabase } = await exigirAdmin();
  const { data: atual } = await supabase.from("profissional").select("foto_url").eq("id", 1).single();
  const dados: Record<string, string | null> = {
    sobre: txt(f, "sobre"),
    metodologia: txt(f, "metodologia"),
    foto_descricao: txt(f, "foto_descricao"),
    atualizado_em: new Date().toISOString(),
  };

  const admin = criarClienteAdmin();
  const caminhoAntigo = atual?.foto_url?.split("/object/public/site/")[1] ?? null;
  const foto = f.get("foto");
  const removerFoto = bool(f, "remover_foto");

  if (foto instanceof File && foto.size > 0) {
    const ext = TIPOS_FOTO[foto.type];
    if (!ext) return { erro: "A foto precisa ser JPG, PNG ou WEBP." };
    if (foto.size > 5 * 1024 * 1024) return { erro: "A foto pode ter no máximo 5 MB." };
    const caminho = `profissional/foto-${Date.now()}.${ext}`;
    const { error } = await admin.storage.from("site").upload(caminho, foto, { contentType: foto.type, cacheControl: "31536000" });
    if (error) return { erro: "Não foi possível enviar a foto: " + error.message };
    dados.foto_url = admin.storage.from("site").getPublicUrl(caminho).data.publicUrl;
  } else if (removerFoto) {
    dados.foto_url = null;
  }

  const { error } = await supabase.from("profissional").update(dados).eq("id", 1);
  if (error) return { erro: erroBanco(error.message, error.code) };
  if (caminhoAntigo && "foto_url" in dados) await admin.storage.from("site").remove([caminhoAntigo]);

  atualizarTelas();
  return { ok: "Página inicial atualizada. Confira em “Ver site”." };
}

export async function adicionarDisponibilidade(f: FormData) {
  const { supabase } = await exigirAdmin();
  const dias = f.getAll("dia_semana").map(Number);
  const hora_inicio = txt(f, "hora_inicio");
  const hora_fim = txt(f, "hora_fim");
  if (!dias.length || !hora_inicio || !hora_fim || hora_fim <= hora_inicio) return;
  await supabase.from("disponibilidade").insert(dias.map((dia_semana) => ({ dia_semana, hora_inicio, hora_fim })));
  atualizarTelas();
}

export async function removerDisponibilidade(id: string) {
  const { supabase } = await exigirAdmin();
  await supabase.from("disponibilidade").delete().eq("id", id);
  atualizarTelas();
}

export async function adicionarBloqueio(f: FormData) {
  const { supabase } = await exigirAdmin();
  const de = txt(f, "de");
  const ate = txt(f, "ate") || de;
  if (!de) return;
  await supabase.from("bloqueios").insert({
    inicio: deDataEHora(de, "00:00").toISOString(),
    fim: deDataEHora(somarDias(ate, 1), "00:00").toISOString(),
    motivo: txt(f, "motivo"),
  });
  atualizarTelas();
}

export async function removerBloqueio(id: string) {
  const { supabase } = await exigirAdmin();
  await supabase.from("bloqueios").delete().eq("id", id);
  atualizarTelas();
}
