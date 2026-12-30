"use client";

export default function BotaoImprimir() {
  return (
    <button type="button" className="btn-primario" onClick={() => window.print()}>
      Imprimir ou salvar PDF
    </button>
  );
}
