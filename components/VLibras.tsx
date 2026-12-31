"use client";

import Script from "next/script";

declare global {
  interface Window {
    VLibras?: { Widget: new (url: string) => unknown };
  }
}

/** Tradutor de Libras gratuito do Governo Federal (vlibras.gov.br). */
export default function VLibras() {
  return (
    <>
      <div {...{ vw: "" }} className="enabled">
        <div {...{ "vw-access-button": "" }} className="active" />
        <div {...{ "vw-plugin-wrapper": "" }}>
          <div className="vw-plugin-top-wrapper" />
        </div>
      </div>
      <Script
        src="https://vlibras.gov.br/app/vlibras-plugin.js"
        strategy="afterInteractive"
        onLoad={() => {
          if (window.VLibras) new window.VLibras.Widget("https://vlibras.gov.br/app");
          // No celular, leva o botão do VLibras para o canto de baixo, sem cobrir o texto.
          // O botão fica num "shadow DOM", então o CSS do site não chega nele.
          let tentativas = 0;
          const ajustar = window.setInterval(() => {
            const raiz = document.getElementById("vlibras-access-wrapper")?.shadowRoot;
            if (raiz && !raiz.getElementById("posicao-celular")) {
              const estilo = document.createElement("style");
              estilo.id = "posicao-celular";
              estilo.textContent = "@media (max-width: 639px) { #vlibras-access { top: auto !important; bottom: 16px !important; } }";
              raiz.appendChild(estilo);
            }
            if (raiz || ++tentativas > 40) window.clearInterval(ajustar);
          }, 250);
        }}
      />
    </>
  );
}
