import type { Metadata } from "next";
import { redirect } from "next/navigation";
import Topo from "@/components/Topo";
import { usuarioAtual } from "@/lib/auth";
import FormEntrar from "./FormEntrar";

export const metadata: Metadata = { title: "Entrar" };

export default async function Entrar() {
  const u = await usuarioAtual();
  if (u) redirect(u.papel === "admin" ? "/admin" : "/paciente");

  return (
    <>
      <Topo />
      <main id="conteudo" className="flex flex-1 items-start justify-center px-4 py-12">
        <div className="cartao w-full max-w-md">
          <h1 className="titulo-pagina">Entrar</h1>
          <p className="mt-1 text-texto-suave">Use o e-mail e a senha que você recebeu.</p>
          <FormEntrar />
          <p className="mt-6 text-sm text-texto-suave">
            Esqueceu a senha? Peça uma senha provisória nova pelo contato do consultório.
          </p>
        </div>
      </main>
    </>
  );
}
