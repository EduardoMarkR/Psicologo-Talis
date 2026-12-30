import "server-only";
import { redirect } from "next/navigation";
import { cache } from "react";
import { criarClienteServidor } from "./supabase/server";
import type { Paciente } from "./tipos";

export const usuarioAtual = cache(async () => {
  const supabase = await criarClienteServidor();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return null;
  const { data: perfil } = await supabase.from("perfis").select("papel, trocar_senha").eq("id", user.id).single();
  return { supabase, user, papel: (perfil?.papel ?? "paciente") as "admin" | "paciente", trocarSenha: !!perfil?.trocar_senha };
});

export async function exigirAdmin() {
  const u = await usuarioAtual();
  if (!u) redirect("/entrar");
  if (u.papel !== "admin") redirect("/paciente");
  return u;
}

export async function exigirPaciente() {
  const u = await usuarioAtual();
  if (!u) redirect("/entrar");
  if (u.papel === "admin") redirect("/admin");
  if (u.trocarSenha) redirect("/trocar-senha");
  const { data: paciente } = await u.supabase.from("pacientes").select("*").eq("user_id", u.user.id).single<Paciente>();
  return { ...u, paciente };
}
