// Página inicial NOVA, inspirada no cartão de divulgação do Talis.
// A página atual continua em "/". Esta fica em "/novo" até o Talis escolher.
import type { Metadata } from "next";
import { Kaushan_Script } from "next/font/google";
import Image from "next/image";
import Paragrafos from "@/components/Paragrafos";
import Rodape from "@/components/Rodape";
import Topo from "@/components/Topo";
import { CARTAO, FAQ, SITE } from "@/lib/site";
import { carregarApresentacao } from "@/lib/vitrine";

// Letra de pincel do cartão: usada só no nome e nas frases curtas.
const pincel = Kaushan_Script({ subsets: ["latin"], weight: "400", variable: "--font-pincel" });

export const metadata: Metadata = {
  title: "Prévia da nova página",
  robots: { index: false, follow: false },
};

type Apresentacao = { nome: string; crp: string; foto_url: string | null; foto_descricao: string; sobre: string; metodologia: string };

const RECURSOS = [
  { icone: "💬", titulo: "Legenda ao vivo", texto: "O que é falado na sessão aparece escrito na tela, na hora. Nada é gravado." },
  { icone: "⌨️", titulo: "Chat por texto", texto: "Prefere escrever? Dá para conversar por texto durante a chamada." },
  { icone: "🤟", titulo: "Libras", texto: "Tradutor VLibras em todo o site. Informe se precisa de intérprete." },
  { icone: "🔊", titulo: "Leitura em voz alta", texto: "O site lê as páginas e as mensagens do chat para você." },
  { icone: "🔍", titulo: "Texto grande e alto contraste", texto: "Ajuste o tamanho das letras e as cores no botão Acessibilidade." },
  { icone: "🏳️‍⚧️", titulo: "Espaço seguro", texto: "Respeito ao seu nome social e aos seus pronomes em todo o atendimento." },
];

/** Ícones de traço, como os do cartão. */
function Icone({ nome }: { nome: string }) {
  const comum = { width: 48, height: 48, viewBox: "0 0 48 48", fill: "none", stroke: "currentColor", strokeWidth: 2.2, strokeLinecap: "round" as const, strokeLinejoin: "round" as const, "aria-hidden": true };
  if (nome === "cerebro")
    return (
      <svg {...comum}>
        <path d="M24 9c-2-3-7-3-9 0-4 0-6 4-5 7-3 2-3 7 0 9-1 4 2 8 6 8 1 3 5 5 8 3V9Z" />
        <path d="M24 9c2-3 7-3 9 0 4 0 6 4 5 7 3 2 3 7 0 9 1 4-2 8-6 8-1 3-5 5-8 3" />
        <path d="M24 16h-5m5 8h-7m7 8h-4M24 20h6m-6 8h8" />
        <path d="M24 36v5" />
      </svg>
    );
  if (nome === "coracao")
    return (
      <svg {...comum}>
        <path d="M24 40S7 30 7 18a8.5 8.5 0 0 1 17-3 8.5 8.5 0 0 1 17 3c0 12-17 22-17 22Z" />
      </svg>
    );
  if (nome === "acolhimento")
    return (
      <svg {...comum}>
        <path d="M24 41S6 31 6 18a8.5 8.5 0 0 1 18-4 8.5 8.5 0 0 1 18 4c0 13-18 23-18 23Z" />
        <path d="m14 25 6-5 5 3 4-3 6 6m-15 0 4 4m-1-7 6 6m-3-8 5 5" />
      </svg>
    );
  return (
    <svg {...comum} stroke="url(#arco-iris)" strokeWidth={4}>
      <defs>
        <linearGradient id="arco-iris" x1="0" x2="1">
          <stop offset="0" stopColor="#e11d48" />
          <stop offset=".25" stopColor="#f59e0b" />
          <stop offset=".5" stopColor="#16a34a" />
          <stop offset=".75" stopColor="#2563eb" />
          <stop offset="1" stopColor="#9333ea" />
        </linearGradient>
      </defs>
      <path d="M24 24c-4-5-7-8-11-8a8 8 0 0 0 0 16c4 0 7-3 11-8Zm0 0c4 5 7 8 11 8a8 8 0 0 0 0-16c-4 0-7 3-11 8Z" />
    </svg>
  );
}

/** Dois traços de pincel (rosa e azul), como no cartão. */
function Pinceladas({ className = "" }: { className?: string }) {
  return (
    <span aria-hidden="true" className={`pinceladas ${className}`}>
      <span />
      <span />
    </span>
  );
}

export default async function InicioNovo() {
  const data: Apresentacao | null = await carregarApresentacao();
  const nome = data?.nome || SITE.nome;
  const crp = data?.crp && !data.crp.includes("exemplo") ? data.crp : "";
  const temSobre = Boolean(data?.sobre?.trim() || data?.metodologia?.trim());

  const links = [
    { href: "/novo#atuacao", rotulo: "Atuação" },
    ...(temSobre ? [{ href: "/novo#sobre", rotulo: "Sobre" }] : []),
    { href: "/novo#recursos", rotulo: "Acessibilidade" },
    { href: "/novo#duvidas", rotulo: "Dúvidas" },
  ];

  return (
    <div className={`${pincel.variable} contents`}>
      <Topo links={links} inicio="/novo" entrar />
      <main id="conteudo" className="flex-1">
        {/* Topo no estilo do cartão */}
        <section className="aquarela" aria-labelledby="t-nome">
          <div className="mx-auto grid max-w-6xl items-center gap-10 px-4 py-14 md:grid-cols-[340px_1fr] md:py-20">
            <div className="order-2 mx-auto w-full max-w-[220px] md:order-1 md:max-w-[300px]">
              <div className="anel-aquarela relative aspect-square rounded-full p-3">
                <div className="relative h-full w-full overflow-hidden rounded-full border-4 border-fundo bg-fundo shadow-xl">
                  <Image src="/logo.png" alt={`Logo de ${SITE.nome}: um cérebro desenhado em linhas coloridas`} fill sizes="300px" className="logo object-cover" priority />
                </div>
              </div>
            </div>

            <div className="order-1 text-center md:order-2 md:text-left">
              <p className="letra-pincel text-balance text-2xl text-texto md:text-3xl">“{CARTAO.frase}”</p>
              <Pinceladas className="mx-auto mt-2 w-48 md:mx-0" />
              <h1 id="t-nome" className="letra-pincel mt-6 text-5xl leading-tight text-texto md:text-7xl">
                {nome}
              </h1>
              <Pinceladas className="mx-auto mt-1 w-64 md:mx-0" />
              <p className="mt-4 text-3xl font-bold">{SITE.titulo}</p>
              {crp && (
                <p className="mt-2 flex items-center justify-center gap-3 text-xl text-texto-suave md:justify-start">
                  <span aria-hidden="true" className="h-px w-10 bg-texto-suave" />
                  CRP {crp}
                  <span aria-hidden="true" className="h-px w-10 bg-texto-suave" />
                </p>
              )}
              <div className="mt-8 flex flex-col items-center gap-3 sm:flex-row sm:flex-wrap sm:justify-center [&>*]:w-full [&>*]:max-w-xs sm:[&>*]:w-auto sm:[&>*]:max-w-none md:justify-start">
                {SITE.whatsapp && (
                  <a href={`https://wa.me/${SITE.whatsapp}`} className="btn-contorno" target="_blank" rel="noopener noreferrer">
                    WhatsApp {SITE.telefone}
                  </a>
                )}
                <a href={`https://www.instagram.com/${SITE.instagram}`} className="btn-instagram" target="_blank" rel="noopener noreferrer">
                  @{SITE.instagram}
                </a>
              </div>
            </div>
          </div>
        </section>

        {/* Áreas de atuação (coluna da esquerda do cartão) */}
        <section id="atuacao" className="mx-auto max-w-6xl scroll-mt-4 px-4 py-14" aria-labelledby="t-atuacao">
          <h2 id="t-atuacao" className="text-2xl font-bold sm:text-3xl">Como posso te acompanhar</h2>
          <ul className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {CARTAO.areas.map((a) => (
              <li key={a.titulo} className="cartao text-center">
                <span className="mx-auto inline-flex text-texto">
                  <Icone nome={a.icone} />
                </span>
                <h3 className="mt-3 text-xl font-bold">{a.titulo}</h3>
                <p className="mt-1 text-texto-suave">{a.texto}</p>
              </li>
            ))}
          </ul>
        </section>

        {temSobre && data && (
          <section id="sobre" className="scroll-mt-4 bg-fundo-suave" aria-labelledby="t-sobre">
            <div className="mx-auto grid max-w-6xl gap-10 px-4 py-14 md:grid-cols-[320px_1fr]">
              <div className="mx-auto w-full max-w-[260px] sm:max-w-[320px] md:mx-0">
                <div className="anel-aquarela rounded-[2rem] p-2">
                  <div className="relative aspect-[3/4] overflow-hidden rounded-[1.6rem] bg-fundo">
                    {data.foto_url ? (
                      <Image src={data.foto_url} alt={data.foto_descricao || `Foto de ${nome}`} fill sizes="320px" unoptimized className="object-cover" />
                    ) : (
                      <Image src="/logo.png" alt="" fill sizes="320px" className="logo object-cover" />
                    )}
                  </div>
                </div>
                <p className="mt-4 text-center text-xl font-bold">{nome}</p>
                <p className="text-center text-texto-suave">
                  {SITE.titulo}
                  {crp && <> · CRP {crp}</>}
                </p>
              </div>
              <div>
                {data.sobre?.trim() && (
                  <>
                    <h2 id="t-sobre" className="text-2xl font-bold sm:text-3xl">Sobre mim</h2>
                    <Paragrafos texto={data.sobre} />
                  </>
                )}
                {data.metodologia?.trim() && (
                  <div className={data.sobre?.trim() ? "mt-10" : ""}>
                    <h2 id={data.sobre?.trim() ? undefined : "t-sobre"} className="text-2xl font-bold sm:text-3xl">Como eu trabalho</h2>
                    <Paragrafos texto={data.metodologia} />
                  </div>
                )}
              </div>
            </div>
          </section>
        )}

        {/* Faixa do slogan, com a ilustração do cartão */}
        <section className="aquarela" aria-labelledby="t-slogan">
          <div className="mx-auto grid max-w-6xl items-center gap-8 px-4 py-12 md:grid-cols-[380px_1fr]">
            <div className="relative mx-auto aspect-[480/372] w-full max-w-[380px]">
              <Image
                src="/talis-ilustracao.jpg"
                alt={`Ilustração de ${SITE.nome} agachado, fazendo carinho em um gato preto e branco`}
                fill
                sizes="380px"
                loading="eager"
                className="ilustracao object-contain"
              />
            </div>
            <div className="text-center md:text-left">
              <h2 id="t-slogan" className="letra-pincel text-balance text-4xl leading-tight md:text-5xl">{CARTAO.slogan}</h2>
              <Pinceladas className="mx-auto mt-2 w-72 md:mx-0" />
              <ul className="mx-auto mt-6 grid max-w-xs grid-cols-2 justify-items-center gap-x-4 gap-y-2 text-xl sm:mx-0 sm:flex sm:max-w-none sm:flex-wrap sm:justify-center sm:gap-x-1 md:justify-start" aria-label="Valores do atendimento">
                {CARTAO.valores.map((v, i) => (
                  <li key={v} className="flex items-center gap-1">
                    {i > 0 && <span aria-hidden="true" className="hidden px-2 text-texto-suave sm:inline">|</span>}
                    {v}
                  </li>
                ))}
              </ul>
            </div>
          </div>
        </section>

        <section className="mx-auto max-w-6xl scroll-mt-4 px-4 py-14" id="recursos" aria-labelledby="t-recursos">
          <h2 id="t-recursos" className="text-2xl font-bold sm:text-3xl">Feito para todas as pessoas</h2>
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
            <h2 id="como" className="text-2xl font-bold sm:text-3xl">Como funciona</h2>
            <ol className="mt-6 grid gap-4 md:grid-cols-3">
              <li className="cartao"><strong className="text-azul-escuro">1.</strong> Você recebe seu acesso e entra na sua área com e-mail e senha.</li>
              <li className="cartao"><strong className="text-azul-escuro">2.</strong> No horário marcado, clique em “Entrar na sessão”. A chamada é aqui mesmo, sem instalar nada.</li>
              <li className="cartao"><strong className="text-azul-escuro">3.</strong> Precisa desmarcar? Faça isso na sua área com pelo menos 24 horas de antecedência.</li>
            </ol>
          </div>
        </section>

        <section id="duvidas" className="mx-auto max-w-3xl scroll-mt-4 px-4 py-14" aria-labelledby="t-duvidas">
          <h2 id="t-duvidas" className="text-2xl font-bold sm:text-3xl">Dúvidas frequentes</h2>
          <div className="mt-6 space-y-3">
            {FAQ.map((f) => (
              <details key={f.pergunta} className="cartao group">
                <summary className="flex cursor-pointer list-none items-center justify-between gap-4 rounded-lg text-lg font-bold">
                  {f.pergunta}
                  <span aria-hidden="true" className="text-2xl text-azul-escuro transition-transform group-open:rotate-45">+</span>
                </summary>
                <p className="mt-3 text-lg leading-relaxed text-texto-suave">{f.resposta}</p>
              </details>
            ))}
          </div>
        </section>

        {/* Contato */}
        <section className="aquarela" aria-labelledby="t-contato">
          <div className="mx-auto max-w-3xl px-4 py-12 text-center">
            <h2 id="t-contato" className="text-2xl font-bold sm:text-3xl">Vamos conversar?</h2>
            <p className="mt-2 text-lg text-texto-suave">Mande uma mensagem para marcar a primeira conversa.</p>
            <div className="mt-6 flex flex-col items-center gap-3 sm:flex-row sm:flex-wrap sm:justify-center [&>*]:w-full [&>*]:max-w-xs sm:[&>*]:w-auto sm:[&>*]:max-w-none">
              {SITE.whatsapp && (
                <a href={`https://wa.me/${SITE.whatsapp}`} className="btn-primario" target="_blank" rel="noopener noreferrer">
                  WhatsApp {SITE.telefone}
                </a>
              )}
              <a href={`https://www.instagram.com/${SITE.instagram}`} className="btn-instagram" target="_blank" rel="noopener noreferrer">
                Instagram @{SITE.instagram}
              </a>
            </div>
          </div>
        </section>
      </main>
      <Rodape />
    </div>
  );
}
