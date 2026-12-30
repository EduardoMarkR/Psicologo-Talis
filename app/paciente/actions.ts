"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { after } from "next/server";
import { exigirPaciente } from "@/lib/auth";
import { conflita, ocupadosGoogle, sincronizarConsulta } from "@/lib/google";

export type Resultado = { erro?: string; ok?: string };

// Toda a regra (24h, dono da consulta, horário livre) é conferida pelo banco de dados.
// Aqui só repassamos o pedido e mostramos a mensagem em português.

export async function desmarcar(id: string, _: Resultado, f: FormData): Promise<Resultado> {
  const { supabase } = await exigirPaciente();
  const { error } = await supabase.rpc("paciente_cancelar", {
    p_consulta: id,
    p_motivo: String(f.get("motivo") ?? "").slice(0, 500),
  });
  if (error) return { erro: error.message };
  after(() => sincronizarConsulta(id));
  revalidatePath("/", "layout");
  redirect("/paciente?ok=desmarcada");
}

export async function reagendar(id: string, _: Resultado, f: FormData): Promise<Resultado> {
  const { supabase } = await exigirPaciente();
  const novo = String(f.get("horario") ?? "");
  if (!novo) return { erro: "Escolha um horário." };

  // Confere também a agenda do Google do profissional
  const ini = new Date(novo);
  const { data: cfg } = await supabase.from("profissional").select("duracao_min").eq("id", 1).single();
  const fim = new Date(ini.getTime() + (cfg?.duracao_min ?? 50) * 60_000);
  if (conflita(await ocupadosGoogle(ini, fim), ini.getTime(), fim.getTime())) {
    return { erro: "Este horário não está mais disponível. Escolha outro." };
  }

  const { error } = await supabase.rpc("paciente_reagendar", { p_consulta: id, p_novo_inicio: novo });
  if (error) return { erro: error.message };
  after(() => sincronizarConsulta(id));
  revalidatePath("/", "layout");
  redirect("/paciente?ok=reagendada");
}

export async function salvarPreferencias(_: Resultado, f: FormData): Promise<Resultado> {
  const { supabase } = await exigirPaciente();
  const b = (k: string) => f.get(k) === "on";
  const t = (k: string) => String(f.get(k) ?? "").trim();
  const { error } = await supabase.rpc("paciente_atualizar_preferencias", {
    p_telefone: t("telefone"),
    p_pronomes: t("pronomes"),
    p_nome_social: t("nome_social"),
    p_precisa_legenda: b("precisa_legenda"),
    p_prefere_chat: b("prefere_chat"),
    p_usa_libras: b("usa_libras"),
    p_baixa_visao: b("baixa_visao"),
    p_ler_mensagens_em_voz: b("ler_mensagens_em_voz"),
    p_outras: t("outras_necessidades"),
  });
  if (error) return { erro: error.message };
  revalidatePath("/", "layout");
  return { ok: "Preferências salvas." };
}
