"use client";

import { useActionState, type ReactNode } from "react";
import type { Resultado } from "@/app/paciente/actions";

export default function FormPaciente({
  acao,
  children,
  botao,
  botaoClasse = "btn-primario",
  className = "mt-4 space-y-4",
}: {
  acao: (estado: Resultado, form: FormData) => Promise<Resultado>;
  children: ReactNode;
  botao: string;
  botaoClasse?: string;
  className?: string;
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
        {enviando ? "Aguarde…" : botao}
      </button>
    </form>
  );
}
