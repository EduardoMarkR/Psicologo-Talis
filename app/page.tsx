import Image from "next/image";
import Link from "next/link";
import Topo from "@/components/Topo";
import { SITE } from "@/lib/site";

const RECURSOS = [
  { icone: "💬", titulo: "Legenda ao vivo", texto: "O que é falado na sessão aparece escrito na tela, na hora. Nada é gravado." },
  { icone: "⌨️", titulo: "Chat por texto", texto: "Prefere escrever? Dá para conversar por texto durante a chamada." },
  { icone: "🤟", titulo: "Libras", texto: "Tradutor VLibras em todo o site. Informe se precisa de intérprete." },
  { icone: "🔊", titulo: "Leitura em voz alta", texto: "O site lê as páginas e as mensagens do chat para você." },
  { icone: "🔍", titulo: "Texto grande e alto contraste", texto: "Ajuste o tamanho das letras e as cores no botão Acessibilidade." },
  { icone: "🏳️‍⚧️", titulo: "Espaço seguro", texto: "Respeito ao seu nome social e aos seus pronomes em todo o atendimento." },
];

export default function Inicio() {
  return (
    <>
      <Topo />
      <main id="conteudo" className="flex-1">
        <section className="bg-gradient-to-b from-azul-claro via-rosa-claro to-fundo">
          <div className="mx-auto grid max-w-6xl items-center gap-10 px-4 py-16 md:grid-cols-[1.3fr_1fr]">
            <div>
              <p className="selo-rosa mb-4">Atendimento social · Online</p>
              <h1 className="text-4xl font-bold leading-tight md:text-5xl">{SITE.chamada}</h1>
              <p className="mt-5 max-w-xl text-lg text-texto-suave">{SITE.descricao}</p>
              <div className="mt-8 flex flex-wrap gap-3">
                <Link href="/entrar" className="btn-primario">Entrar na minha área</Link>
                {SITE.whatsapp && (
                  <a href={`https://wa.me/${SITE.whatsapp}`} className="btn-contorno" target="_blank" rel="noopener noreferrer">
                    Falar no WhatsApp
                  </a>
                )}
                <a href={`https://www.instagram.com/${SITE.instagram}`} className="btn-contorno" target="_blank" rel="noopener noreferrer">
                  Instagram @{SITE.instagram}
                </a>
              </div>
            </div>
            <div className="mx-auto w-full max-w-xs">
              <div className="relative aspect-square overflow-hidden rounded-full border-8 border-fundo shadow-xl">
                <Image src="/logo.png" alt={`Logo de ${SITE.nome}: um cérebro desenhado em linhas coloridas`} fill sizes="320px" className="logo object-cover" priority />
              </div>
            </div>
          </div>
        </section>

        <section className="mx-auto max-w-6xl px-4 py-14" aria-labelledby="recursos">
          <h2 id="recursos" className="text-3xl font-bold">Feito para todas as pessoas</h2>
          <p className="mt-2 text-texto-suave">Recursos de acessibilidade para pessoas com deficiência, sem custo extra.</p>
          <ul className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {RECURSOS.map((r) => (
              <li key={r.titulo} className="cartao">
                <span className="text-3xl" aria-hidden="true">{r.icone}</span>
                <h3 className="mt-2 text-xl font-bold">{r.titulo}</h3>
                <p className="mt-1 text-texto-suave">{r.texto}</p>
              </li>
            ))}
          </ul>
        </section>

        <section className="bg-fundo-suave" aria-labelledby="como">
          <div className="mx-auto max-w-6xl px-4 py-14">
            <h2 id="como" className="text-3xl font-bold">Como funciona</h2>
            <ol className="mt-6 grid gap-4 md:grid-cols-3">
              <li className="cartao"><strong className="text-azul-escuro">1.</strong> Você recebe seu acesso e entra na sua área com e-mail e senha.</li>
              <li className="cartao"><strong className="text-azul-escuro">2.</strong> No horário marcado, clique em “Entrar na sessão”. A chamada é aqui mesmo, sem instalar nada.</li>
              <li className="cartao"><strong className="text-azul-escuro">3.</strong> Precisa desmarcar? Faça isso na sua área com pelo menos 24 horas de antecedência.</li>
            </ol>
          </div>
        </section>
      </main>
      <footer className="border-t border-borda">
        <div className="faixa-trans" aria-hidden="true" />
        <p className="mx-auto max-w-6xl px-4 py-6 text-sm text-texto-suave">
          © {new Date().getFullYear()} {SITE.nome} · {SITE.titulo}. Em caso de emergência, ligue 188 (CVV) ou 192 (SAMU).
        </p>
      </footer>
    </>
  );
}
