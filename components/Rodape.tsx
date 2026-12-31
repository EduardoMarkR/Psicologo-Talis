import { SITE } from "@/lib/site";

export default function Rodape() {
  return (
    <footer className="border-t border-borda">
      <div className="faixa-trans" aria-hidden="true" />
      <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-x-6 gap-y-2 px-4 py-6 text-sm text-texto-suave">
        <p>© {new Date().getFullYear()} {SITE.nome} · {SITE.titulo}. Em caso de emergência, ligue 188 (CVV) ou 192 (SAMU).</p>
        <p>
          by{" "}
          <a href="https://marksolutions.dev.br" target="_blank" rel="noopener" className="font-bold text-texto-suave underline-offset-2 hover:underline">
            Mark Solutions
          </a>
        </p>
      </div>
    </footer>
  );
}
