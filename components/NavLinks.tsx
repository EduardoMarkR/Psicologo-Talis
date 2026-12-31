"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

export default function NavLinks({ links }: { links: { href: string; rotulo: string }[] }) {
  const atual = usePathname();
  return (
    <nav aria-label="Menu principal" className="order-last -mx-2 w-[calc(100%+1rem)] md:order-none md:mx-0 md:w-auto">
      <ul className="flex flex-wrap gap-x-0.5 gap-y-1 sm:gap-1">
        {links.map((l) => {
          const ativo = l.href === atual || (l.href.split("/").length > 2 && atual.startsWith(l.href));
          return (
            <li key={l.href}>
              <Link
                href={l.href}
                aria-current={ativo ? "page" : undefined}
                className={`block rounded-lg px-2 py-2 text-[0.9rem] font-bold sm:px-3 sm:text-base ${
                  ativo ? "bg-azul-claro text-azul-escuro" : "text-texto hover:bg-fundo-suave"
                }`}
              >
                {l.rotulo}
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
