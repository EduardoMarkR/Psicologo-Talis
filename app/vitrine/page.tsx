import type { Metadata } from "next";
import Link from "next/link";
import Rodape from "@/components/Rodape";
import Topo from "@/components/Topo";

export const metadata: Metadata = { title: "Prévia", robots: { index: false, follow: false } };

/** Mostrada no modo vitrine para login, admin, sala etc. */
export default function Vitrine() {
  return (
    <>
      <Topo />
      <main id="conteudo" className="mx-auto w-full max-w-xl flex-1 px-4 py-16">
        <div className="cartao">
          <h1 className="text-3xl font-bold">Esta parte ainda não está disponível</h1>
          <p className="mt-3 text-lg text-texto-suave">
            Este endereço é uma prévia para escolher o visual da página inicial. A área de login, o painel e a sala de atendimento
            funcionam no site oficial, depois da publicação.
          </p>
          <div className="mt-6 flex flex-wrap gap-3">
            <Link href="/" className="btn-primario">Ver a opção 1</Link>
            <Link href="/novo" className="btn-contorno">Ver a opção 2</Link>
          </div>
        </div>
      </main>
      <Rodape />
    </>
  );
}
