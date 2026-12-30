"use client";

import { useActionState, useState } from "react";
import type { Resultado } from "../../actions";

export default function GerarAcesso({
  acao,
  temAcesso,
  telefone,
  nome,
}: {
  acao: (estado: Resultado) => Promise<Resultado>;
  temAcesso: boolean;
  telefone: string;
  nome: string;
}) {
  const [estado, enviar, enviando] = useActionState(acao, {});
  const [copiado, setCopiado] = useState(false);

  const mensagem = estado.senha
    ? `Olá, ${nome}! Seu acesso à área do paciente:\nSite: ${typeof window !== "undefined" ? window.location.origin : ""}/entrar\nE-mail: ${estado.email}\nSenha provisória: ${estado.senha}\nNo primeiro acesso você vai criar sua própria senha.`
    : "";
  const fone = telefone.replace(/\D/g, "");
  const whats = fone ? `https://wa.me/${fone.length <= 11 ? "55" + fone : fone}?text=${encodeURIComponent(mensagem)}` : null;

  return (
    <div className="space-y-3">
      <p className="text-texto-suave">
        {temAcesso
          ? "Já tem acesso. Se a pessoa esqueceu a senha, gere uma provisória nova."
          : "Crie o login para a pessoa ver as consultas e os recibos e entrar nas sessões."}
      </p>
      <form action={enviar}>
        <button type="submit" className="btn-primario" disabled={enviando}>
          {enviando ? "Gerando…" : temAcesso ? "Gerar nova senha provisória" : "Criar acesso do paciente"}
        </button>
      </form>
      <div role="status" aria-live="polite">
        {estado.erro && <p className="aviso-erro">{estado.erro}</p>}
        {estado.senha && (
          <div className="aviso-ok space-y-2">
            <p className="font-bold">Acesso pronto. Esta senha aparece só agora:</p>
            <p>E-mail: <strong>{estado.email}</strong></p>
            <p>Senha provisória: <strong className="font-mono text-xl tracking-wider">{estado.senha}</strong></p>
            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                className="btn-contorno btn-pequeno"
                onClick={async () => {
                  await navigator.clipboard.writeText(mensagem);
                  setCopiado(true);
                }}
              >
                {copiado ? "Mensagem copiada!" : "Copiar mensagem"}
              </button>
              {whats && (
                <a href={whats} target="_blank" rel="noopener noreferrer" className="btn-secundario btn-pequeno">
                  Enviar pelo WhatsApp
                </a>
              )}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
