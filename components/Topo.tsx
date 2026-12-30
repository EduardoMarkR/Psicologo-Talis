import Image from "next/image";
import Link from "next/link";
import { SITE } from "@/lib/site";
import Acessibilidade from "./Acessibilidade";
import NavLinks from "./NavLinks";

export default function Topo({
  links = [],
  sair = false,
  inicio = "/",
}: {
  links?: { href: string; rotulo: string }[];
  sair?: boolean;
  inicio?: string;
}) {
  return (
    <header className="border-b border-borda bg-fundo">
      <div className="faixa-trans" aria-hidden="true" />
      <div className="mx-auto flex max-w-6xl flex-wrap items-center gap-4 px-4 py-3">
        <Link href={inicio} className="flex items-center gap-3 rounded-xl">
          <span className="relative block h-12 w-12 overflow-hidden rounded-full border border-borda">
            <Image src="/logo.png" alt="" fill sizes="48px" className="logo object-cover" priority />
          </span>
          <span className="leading-tight">
            <span className="block text-xl font-bold">{SITE.nome}</span>
            <span className="block text-sm text-texto-suave">{SITE.titulo}</span>
          </span>
        </Link>

        {links.length > 0 && <NavLinks links={links} />}

        <div className="ml-auto flex items-center gap-2">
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
