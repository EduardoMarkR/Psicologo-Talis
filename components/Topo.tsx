import Image from "next/image";
import Link from "next/link";
import { SITE } from "@/lib/site";
import Acessibilidade from "./Acessibilidade";
import NavLinks from "./NavLinks";

export default function Topo({
  links = [],
  sair = false,
  inicio = "/",
  entrar = false,
}: {
  links?: { href: string; rotulo: string }[];
  sair?: boolean;
  inicio?: string;
  /** Mostra o botão "Entrar na minha área" no canto direito (páginas públicas). */
  entrar?: boolean;
}) {
  return (
    <header className="border-b border-borda bg-fundo">
      <div className="faixa-trans" aria-hidden="true" />
      <div className="flex w-full flex-wrap items-center gap-x-3 gap-y-2 px-3 py-3 sm:gap-x-4 sm:px-6">
        <Link href={inicio} className="flex items-center gap-2 rounded-xl sm:gap-3">
          <span className="relative block h-12 w-12 overflow-hidden rounded-full border border-borda">
            <Image src="/logo.png" alt="" fill sizes="48px" className="logo object-cover" priority />
          </span>
          <span className="leading-tight">
            <span className="block text-xl font-bold">{SITE.nome}</span>
            <span className="block text-sm text-texto-suave">{SITE.titulo}</span>
          </span>
        </Link>

        {links.length > 0 && <NavLinks links={links} />}

        <div className="ml-auto flex items-center gap-1.5 sm:gap-2">
          {entrar && (
            <Link href="/entrar" className="btn-primario min-h-9 rounded-lg px-3 py-1.5 text-sm">
              <span className="sm:hidden">Entrar</span>
              <span className="hidden sm:inline">Entrar na minha área</span>
            </Link>
          )}
          <Acessibilidade />
          {sair && (
            <form action="/sair" method="post">
              <button className="btn-contorno btn-pequeno" type="submit">Sair</button>
            </form>
          )}
        </div>
      </div>
    </header>
  );
}
