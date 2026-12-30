"use client";

import { useActionState } from "react";
import { trocarSenha } from "./actions";

export default function FormTrocarSenha() {
  const [estado, acao, enviando] = useActionState(trocarSenha, { erro: "" });
  return (
    <form action={acao} className="mt-6 space-y-4">
      {estado.erro && <p className="aviso-erro" role="alert">{estado.erro}</p>}
      <div>
        <label htmlFor="senha" className="rotulo">Nova senha</label>
        <span id="senha-ajuda" className="ajuda">Pelo menos 8 caracteres.</span>
        <input id="senha" name="senha" type="password" minLength={8} required autoComplete="new-password" aria-describedby="senha-ajuda" className="campo" />
      </div>
      <div>
        <label htmlFor="confirmar" className="rotulo">Repita a nova senha</label>
        <input id="confirmar" name="confirmar" type="password" minLength={8} required autoComplete="new-password" className="campo" />
      </div>
      <button type="submit" className="btn-primario w-full" disabled={enviando}>
        {enviando ? "Salvando…" : "Salvar senha"}
      </button>
    </form>
  );
}
