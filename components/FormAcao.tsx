"use client";

import { useActionState, type ReactNode } from "react";
import type { Resultado } from "@/app/admin/actions";

/** Formulário com mensagem de sucesso/erro anunciada para leitores de tela. */
export default function FormAcao({
  acao,
  children,
  botao,
  className = "space-y-4",
  botaoClasse = "btn-primario",
}: {
  acao: (estado: Resultado, form: FormData) => Promise<Resultado>;
  children: ReactNode;
  botao: string;
  className?: string;
  botaoClasse?: string;
}) {
  const [estado, enviar, enviando] = useActionState(acao, {});
  return (
    <form action={enviar} className={className}>
      {children}
      <div role="status" aria-live="polite">
        {estado.erro && <p className="aviso-erro">{estado.erro}</p>}
        {estado.ok && <p className="aviso-ok">{estado.ok}</p>}
      </div>
      <button type="submit" className={botaoClasse} disabled={enviando}>
        {enviando ? "Salvando…" : botao}
      </button>
    </form>
  );
}
