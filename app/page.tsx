import Image from "next/image";
import Link from "next/link";
import Topo from "@/components/Topo";
import { FAQ, SITE } from "@/lib/site";
import { criarClienteServidor } from "@/lib/supabase/server";

const RECURSOS = [
  { icone: "💬", titulo: "Legenda ao vivo", texto: "O que é falado na sessão aparece escrito na tela, na hora. Nada é gravado." },
  { icone: "⌨️", titulo: "Chat por texto", texto: "Prefere escrever? Dá para conversar por texto durante a chamada." },
  { icone: "🤟", titulo: "Libras", texto: "Tradutor VLibras em todo o site. Informe se precisa de intérprete." },
  { icone: "🔊", titulo: "Leitura em voz alta", texto: "O site lê as páginas e as mensagens do chat para você." },
  { icone: "🔍", titulo: "Texto grande e alto contraste", texto: "Ajuste o tamanho das letras e as cores no botão Acessibilidade." },
  { icone: "🏳️‍⚧️", titulo: "Espaço seguro", texto: "Respeito ao seu nome social e aos seus pronomes em todo o atendimento." },
];

type Apresentacao = { nome: string; crp: string; foto_url: string | null; foto_descricao: string; sobre: string; metodologia: string };

/** Texto do admin em parágrafos (linha em branco separa parágrafos). */
function Paragrafos({ texto }: { texto: string }) {
  return (
    <>
      {texto.split(/\n\s*\n/).map((p, i) => (
        <p key={i} className="mt-3 whitespace-pre-line text-lg leading-relaxed">{p.trim()}</p>
      ))}
    </>
  );
}

export default async function Inicio() {
  const supabase = await criarClienteServidor();
  const { data } = await supabase.rpc("pagina_inicial").maybeSingle<Apresentacao>();
  const temSobre = Boolean(data?.sobre?.trim() || data?.metodologia?.trim());
  const nome = data?.nome || SITE.nome;

  const links = [
    ...(temSobre ? [{ href: "/#sobre", rotulo: "Sobre" }] : []),
    { href: "/#recursos", rotulo: "Acessibilidade" },
    { href: "/#duvidas", rotulo: "Dúvidas" },
  ];

  return (
    <>
      <Topo links={links} />
      <main id="conteudo" className="flex-1">
        <section className="bg-gradient-to-b from-azul-claro via-rosa-claro to-fundo">
          <div className="mx-auto grid max-w-6xl items-center gap-10 px-4 py-16 md:grid-cols-[1.3fr_1fr]">
            <div>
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

        {temSobre && data && (
          <section id="sobre" className="scroll-mt-4" aria-labelledby="t-sobre">
            <div className="mx-auto grid max-w-6xl gap-10 px-4 py-14 md:grid-cols-[300px_1fr]">
              <div className="mx-auto w-full max-w-[280px] md:mx-0">
                <div className="relative aspect-square overflow-hidden rounded-full border-8 border-rosa-claro shadow-lg">
                  {data.foto_url ? (
                    <Image
                      src={data.foto_url}
                      alt={data.foto_descricao || `Foto de ${nome}`}
                      fill
                      sizes="280px"
                      unoptimized
                      className="object-cover"
                    />
                  ) : (
                    <Image src="/logo.png" alt="" fill sizes="280px" className="logo object-cover" />
                  )}
                </div>
                <p className="mt-4 text-center text-xl font-bold md:text-left">{nome}</p>
                <p className="text-center text-texto-suave md:text-left">
                  {SITE.titulo}
                  {data.crp && !data.crp.includes("exemplo") && <> · CRP {data.crp}</>}
                </p>
              </div>
              <div>
                {data.sobre?.trim() && (
                  <>
                    <h2 id="t-sobre" className="text-3xl font-bold">Sobre mim</h2>
                    <Paragrafos texto={data.sobre} />
                  </>
                )}
                {data.metodologia?.trim() && (
                  <div className={data.sobre?.trim() ? "mt-10" : ""}>
                    <h2 id={data.sobre?.trim() ? undefined : "t-sobre"} className="text-3xl font-bold">Como eu trabalho</h2>
                    <Paragrafos texto={data.metodologia} />
                  </div>
                )}
              </div>
            </div>
          </section>
        )}

        <section className="mx-auto max-w-6xl scroll-mt-4 px-4 py-14" id="recursos" aria-labelledby="t-recursos">
          <h2 id="t-recursos" className="text-3xl font-bold">Feito para todas as pessoas</h2>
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

        <section id="duvidas" className="mx-auto max-w-3xl scroll-mt-4 px-4 py-14" aria-labelledby="t-duvidas">
          <h2 id="t-duvidas" className="text-3xl font-bold">Dúvidas frequentes</h2>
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
          <p className="mt-6 text-texto-suave">
            Ficou outra dúvida?{" "}
            <a href={`https://www.instagram.com/${SITE.instagram}`} className="font-bold text-azul-escuro underline" target="_blank" rel="noopener noreferrer">
              Fale pelo Instagram
            </a>
            .
          </p>
        </section>
      </main>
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
    </>
  );
}
