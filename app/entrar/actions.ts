"use server";

import { redirect } from "next/navigation";
import { criarClienteServidor } from "@/lib/supabase/server";

export async function entrar(_: { erro: string }, form: FormData) {
  const email = String(form.get("email") ?? "").trim();
  const senha = String(form.get("senha") ?? "");
  if (!email || !senha) return { erro: "Preencha o e-mail e a senha." };

  const supabase = await criarClienteServidor();
  const { data, error } = await supabase.auth.signInWithPassword({ email, password: senha });
  if (error || !data.user) return { erro: "E-mail ou senha incorretos. Confira e tente de novo." };

  const { data: perfil } = await supabase.from("perfis").select("papel, trocar_senha").eq("id", data.user.id).single();
  if (perfil?.trocar_senha) redirect("/trocar-senha");
  redirect(perfil?.papel === "admin" ? "/admin" : "/paciente");
}
