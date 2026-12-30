"use server";

import { redirect } from "next/navigation";
import { usuarioAtual } from "@/lib/auth";
import { criarClienteAdmin } from "@/lib/supabase/server";

export async function trocarSenha(_: { erro: string }, form: FormData) {
  const senha = String(form.get("senha") ?? "");
  const confirmar = String(form.get("confirmar") ?? "");
  if (senha.length < 8) return { erro: "A senha precisa ter pelo menos 8 caracteres." };
  if (senha !== confirmar) return { erro: "As duas senhas não são iguais." };

  const u = await usuarioAtual();
  if (!u) redirect("/entrar");

  const { error } = await u.supabase.auth.updateUser({ password: senha });
  if (error) return { erro: "Não foi possível salvar. Tente uma senha diferente." };

  // O paciente não pode alterar o próprio perfil; a chave do servidor desliga o aviso.
  await criarClienteAdmin().from("perfis").update({ trocar_senha: false }).eq("id", u.user.id);
  redirect(u.papel === "admin" ? "/admin" : "/paciente");
}
