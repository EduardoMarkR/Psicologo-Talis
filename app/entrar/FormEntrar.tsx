"use client";

import { useActionState, useState } from "react";
import { entrar } from "./actions";

export default function FormEntrar() {
  const [estado, acao, enviando] = useActionState(entrar, { erro: "" });
  const [mostrar, setMostrar] = useState(false);

  return (
    <form action={acao} className="mt-6 space-y-4" noValidate>
      {estado.erro && (
        <p className="aviso-erro" role="alert">{estado.erro}</p>
      )}
      <div>
        <label htmlFor="email" className="rotulo">E-mail</label>
        <input id="email" name="email" type="email" autoComplete="email" required className="campo" />
      </div>
      <div>
        <label htmlFor="senha" className="rotulo">Senha</label>
        <div className="flex gap-2">
          <input id="senha" name="senha" type={mostrar ? "text" : "password"} autoComplete="current-password" required className="campo" />
          <button type="button" className="btn-contorno btn-pequeno shrink-0" onClick={() => setMostrar((v) => !v)} aria-pressed={mostrar}>
            {mostrar ? "Ocultar" : "Mostrar"}
          </button>
        </div>
      </div>
      <button type="submit" className="btn-primario w-full" disabled={enviando}>
        {enviando ? "Entrando…" : "Entrar"}
      </button>
    </form>
  );
}
