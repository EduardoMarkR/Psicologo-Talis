import type { Metadata } from "next";
import { redirect } from "next/navigation";
import Topo from "@/components/Topo";
import { usuarioAtual } from "@/lib/auth";
import FormTrocarSenha from "./FormTrocarSenha";

export const metadata: Metadata = { title: "Criar nova senha" };

export default async function TrocarSenha() {
  const u = await usuarioAtual();
  if (!u) redirect("/entrar");

  return (
    <>
      <Topo sair />
      <main id="conteudo" className="flex flex-1 items-start justify-center px-4 py-12">
        <div className="cartao w-full max-w-md">
          <h1 className="titulo-pagina">Crie sua senha</h1>
          <p className="mt-1 text-texto-suave">
            {u.trocarSenha
              ? "Você entrou com uma senha provisória. Escolha uma senha só sua para continuar."
              : "Escolha uma nova senha."}
          </p>
          <FormTrocarSenha />
        </div>
      </main>
    </>
  );
}
