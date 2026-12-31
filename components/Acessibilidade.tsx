"use client";

import { useEffect, useId, useRef, useState } from "react";

type Prefs = {
  fonte: number; // 0 a 3
  altoContraste: boolean;
  espacamento: boolean;
  sublinharLinks: boolean;
  reduzirMovimento: boolean;
};

const PADRAO: Prefs = { fonte: 0, altoContraste: false, espacamento: false, sublinharLinks: false, reduzirMovimento: false };
const CHAVE = "acessibilidade";

/** Script que aplica as preferências antes da página aparecer (evita "piscar"). */
export const SCRIPT_PREFS = `try{var p=JSON.parse(localStorage.getItem('${CHAVE}')||'{}');var h=document.documentElement;if(p.fonte)h.dataset.fonte=p.fonte;if(p.altoContraste)h.classList.add('alto-contraste');if(p.espacamento)h.classList.add('espacamento');if(p.sublinharLinks)h.classList.add('sublinhar-links');if(p.reduzirMovimento)h.classList.add('reduzir-movimento');}catch(e){}`;

function aplicar(p: Prefs) {
  const h = document.documentElement;
  if (p.fonte) h.dataset.fonte = String(p.fonte);
  else delete h.dataset.fonte;
  h.classList.toggle("alto-contraste", p.altoContraste);
  h.classList.toggle("espacamento", p.espacamento);
  h.classList.toggle("sublinhar-links", p.sublinharLinks);
  h.classList.toggle("reduzir-movimento", p.reduzirMovimento);
}

export default function Acessibilidade() {
  const [aberto, setAberto] = useState(false);
  const [prefs, setPrefs] = useState<Prefs>(PADRAO);
  const [lendo, setLendo] = useState(false);
  const painelId = useId();
  const botaoRef = useRef<HTMLButtonElement>(null);
  const painelRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    try {
      // eslint-disable-next-line react-hooks/set-state-in-effect
      setPrefs({ ...PADRAO, ...JSON.parse(localStorage.getItem(CHAVE) || "{}") });
    } catch {}
  }, []);

  useEffect(() => {
    if (!aberto) return;
    const fechar = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setAberto(false);
        botaoRef.current?.focus();
      }
    };
    document.addEventListener("keydown", fechar);
    painelRef.current?.querySelector<HTMLElement>("button")?.focus();
    return () => document.removeEventListener("keydown", fechar);
  }, [aberto]);

  function mudar(parcial: Partial<Prefs>) {
    const novo = { ...prefs, ...parcial };
    setPrefs(novo);
    aplicar(novo);
    localStorage.setItem(CHAVE, JSON.stringify(novo));
  }

  function ouvirPagina() {
    if (!("speechSynthesis" in window)) return;
    if (lendo) {
      speechSynthesis.cancel();
      setLendo(false);
      return;
    }
    const texto = document.querySelector("main")?.innerText ?? "";
    const fala = new SpeechSynthesisUtterance(texto);
    fala.lang = "pt-BR";
    fala.rate = 0.95;
    fala.onend = () => setLendo(false);
    speechSynthesis.cancel();
    speechSynthesis.speak(fala);
    setLendo(true);
  }

  const opcao = (rotulo: string, ativo: boolean, chave: keyof Prefs) => (
    <button
      type="button"
      role="switch"
      aria-checked={ativo}
      onClick={() => mudar({ [chave]: !ativo } as Partial<Prefs>)}
      className={`flex w-full items-center justify-between gap-3 rounded-xl border-2 px-4 py-3 text-left font-bold ${
        ativo ? "border-azul-escuro bg-azul-claro text-azul-escuro" : "border-borda"
      }`}
    >
      {rotulo}
      <span aria-hidden="true" className="text-sm">{ativo ? "Ligado" : "Desligado"}</span>
    </button>
  );

  return (
    <div className="relative">
      <button
        ref={botaoRef}
        type="button"
        className="btn-contorno min-h-9 gap-1.5 rounded-lg px-2.5 py-1.5 text-sm"
        aria-expanded={aberto}
        aria-controls={painelId}
        onClick={() => setAberto((v) => !v)}
      >
        <span aria-hidden="true" className="text-base sm:text-sm">♿</span>
        <span className="sr-only sm:not-sr-only">Acessibilidade</span>
      </button>

      {aberto && (
        <div
          ref={painelRef}
          id={painelId}
          role="region"
          aria-label="Opções de acessibilidade"
          className="fixed right-3 top-20 z-50 max-h-[calc(100vh-6rem)] w-[min(22rem,calc(100vw-1.5rem))] space-y-3 overflow-y-auto rounded-2xl border-2 border-borda bg-fundo p-4 shadow-xl"
        >
          <div>
            <p className="rotulo" id={`${painelId}-fonte`}>Tamanho do texto</p>
            <div className="flex gap-2" role="group" aria-labelledby={`${painelId}-fonte`}>
              <button type="button" className="btn-contorno btn-pequeno flex-1" onClick={() => mudar({ fonte: Math.max(0, prefs.fonte - 1) })} aria-label="Diminuir texto">A−</button>
              <button type="button" className="btn-contorno btn-pequeno flex-1" onClick={() => mudar({ fonte: 0 })} aria-label="Texto no tamanho normal">A</button>
              <button type="button" className="btn-contorno btn-pequeno flex-1" onClick={() => mudar({ fonte: Math.min(3, prefs.fonte + 1) })} aria-label="Aumentar texto">A+</button>
            </div>
          </div>
          {opcao("Alto contraste", prefs.altoContraste, "altoContraste")}
          {opcao("Espaço maior entre letras", prefs.espacamento, "espacamento")}
          {opcao("Destacar links", prefs.sublinharLinks, "sublinharLinks")}
          {opcao("Reduzir animações", prefs.reduzirMovimento, "reduzirMovimento")}
          <button type="button" className="btn-primario w-full" onClick={ouvirPagina}>
            {lendo ? "Parar leitura" : "Ouvir esta página"}
          </button>
          <p className="text-sm text-texto-suave">
            Para Libras, use o botão azul do VLibras no canto da tela. Feche este menu com a tecla Esc.
          </p>
        </div>
      )}
    </div>
  );
}
