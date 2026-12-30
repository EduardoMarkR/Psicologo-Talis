"use client";

import type { ReactNode } from "react";

/** Botão de envio que pede confirmação antes (para ações que não têm volta). */
export default function BotaoConfirmar({
  mensagem,
  children,
  className = "btn-perigo",
}: {
  mensagem: string;
  children: ReactNode;
  className?: string;
}) {
  return (
    <button
      type="submit"
      className={className}
      onClick={(e) => {
        if (!window.confirm(mensagem)) e.preventDefault();
      }}
    >
      {children}
    </button>
  );
}
