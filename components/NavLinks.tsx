"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

export default function NavLinks({ links }: { links: { href: string; rotulo: string }[] }) {
  const atual = usePathname();
  return (
    <nav aria-label="Menu principal" className="order-last w-full md:order-none md:w-auto">
      <ul className="flex flex-wrap gap-1">
        {links.map((l) => {
          const ativo = l.href === atual || (l.href.split("/").length > 2 && atual.startsWith(l.href));
          return (
            <li key={l.href}>
              <Link
                href={l.href}
                aria-current={ativo ? "page" : undefined}
                className={`block rounded-lg px-3 py-2 font-bold ${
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
