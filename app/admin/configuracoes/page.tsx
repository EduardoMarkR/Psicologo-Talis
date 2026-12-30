import type { Metadata } from "next";
import FormAcao from "@/components/FormAcao";
import { exigirAdmin } from "@/lib/auth";
import { data, DIAS_SEMANA } from "@/lib/datas";
import type { Profissional } from "@/lib/tipos";
import { statusGoogle } from "@/lib/google";
import {
  adicionarBloqueio,
  adicionarDisponibilidade,
  desconectarGoogle,
  removerBloqueio,
  removerDisponibilidade,
  salvarConfiguracoes,
  salvarPaginaInicial,
  sincronizarFuturas,
} from "../actions";

export const metadata: Metadata = { title: "Configurações" };

const MSG_GOOGLE: Record<string, [string, string]> = {
  ok: ["aviso-ok", "Google Agenda conectado! As próximas consultas vão aparecer na sua agenda."],
  erro: ["aviso-erro", "Não foi possível conectar ao Google. Tente de novo."],
  "sem-token": ["aviso-erro", "O Google não liberou o acesso permanente. Remova o acesso do app em myaccount.google.com/permissions e conecte de novo."],
  "sem-chaves": ["aviso-alerta", "Faltam as chaves do Google (GOOGLE_CLIENT_ID e GOOGLE_CLIENT_SECRET). Veja o guia de configuração."],
};

export default async function Configuracoes(props: PageProps<"/admin/configuracoes">) {
  const { supabase } = await exigirAdmin();
  const sp = await props.searchParams;
  const msgGoogle = typeof sp.google === "string" ? MSG_GOOGLE[sp.google] : null;
  const google = await statusGoogle();
  const [{ data: cfg }, { data: disp }, { data: bloq }] = await Promise.all([
    supabase.from("profissional").select("*").eq("id", 1).single<Profissional>(),
    supabase.from("disponibilidade").select("*").order("dia_semana").order("hora_inicio"),
    supabase.from("bloqueios").select("*").gte("fim", new Date().toISOString()).order("inicio"),
  ]);

  const campo = (nome: keyof Profissional, rotulo: string, extra: React.InputHTMLAttributes<HTMLInputElement> = {}, ajuda?: string) => (
    <div>
      <label htmlFor={nome} className="rotulo">{rotulo}</label>
      {ajuda && <span id={`${nome}-ajuda`} className="ajuda">{ajuda}</span>}
      <input id={nome} name={nome} defaultValue={String(cfg?.[nome] ?? "")} aria-describedby={ajuda ? `${nome}-ajuda` : undefined} className="campo" {...extra} />
    </div>
  );

  return (
    <div className="space-y-8">
      <h1 className="titulo-pagina">Configurações</h1>

      <section className="cartao space-y-3" aria-labelledby="t-google">
        <h2 id="t-google" className="text-xl font-bold">Google Agenda</h2>
        {msgGoogle && <p className={msgGoogle[0]} role="status">{msgGoogle[1]}</p>}
        {!google.configurado ? (
          <p className="aviso-alerta">
            A integração ainda não foi ativada no servidor (faltam as chaves do Google). Siga o passo “Google Agenda” do guia de configuração.
          </p>
        ) : google.conectado ? (
          <>
            <p className="aviso-ok">
              Conectado{google.email && <> à conta <strong>{google.email}</strong></>}. Consultas marcadas, mudadas ou desmarcadas
              atualizam sua agenda sozinhas, e os horários ocupados no Google ficam bloqueados para os pacientes reagendarem.
            </p>
            <div className="flex flex-wrap gap-2">
              <form action={sincronizarFuturas}>
                <button className="btn-contorno">Enviar consultas futuras para o Google</button>
              </form>
              <form action={desconectarGoogle}>
                <button className="btn-perigo">Desconectar</button>
              </form>
            </div>
          </>
        ) : (
          <>
            <p>Conecte sua conta Google para as sessões aparecerem na sua agenda e seus compromissos pessoais bloquearem horários.</p>
            <a href="/api/google/conectar" className="btn-primario">Conectar Google Agenda</a>
          </>
        )}
      </section>

      <section className="cartao" aria-labelledby="t-sobre">
        <div className="mb-4 flex flex-wrap items-baseline justify-between gap-2">
          <h2 id="t-sobre" className="text-xl font-bold">Página inicial: sobre você</h2>
          <a href="/#sobre" target="_blank" className="font-bold text-azul-escuro underline">Ver site ↗</a>
        </div>
        <FormAcao acao={salvarPaginaInicial} botao="Salvar página inicial" className="grid gap-5 md:grid-cols-[220px_1fr]" botaoClasse="btn-primario md:col-start-2 md:justify-self-start">
          <div className="space-y-3">
            <div className="relative mx-auto aspect-square w-44 overflow-hidden rounded-full border-4 border-rosa bg-fundo-suave">
              {cfg?.foto_url ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={cfg.foto_url} alt="Sua foto atual" className="h-full w-full object-cover" />
              ) : (
                <span className="flex h-full items-center justify-center p-4 text-center text-sm text-texto-suave">Sem foto ainda</span>
              )}
            </div>
            <div>
              <label htmlFor="foto" className="rotulo">{cfg?.foto_url ? "Trocar foto" : "Enviar foto"}</label>
              <span id="foto-ajuda" className="ajuda">JPG, PNG ou WEBP, até 5 MB. Prefira uma foto quadrada, de rosto.</span>
              <input id="foto" name="foto" type="file" accept="image/jpeg,image/png,image/webp" aria-describedby="foto-ajuda" className="campo text-sm" />
            </div>
            {cfg?.foto_url && (
              <label className="flex items-center gap-2">
                <input type="checkbox" name="remover_foto" className="h-5 w-5" /> Remover a foto
              </label>
            )}
          </div>
          <div className="space-y-4">
            <div>
              <label htmlFor="foto_descricao" className="rotulo">Descrição da foto (para leitores de tela)</label>
              <span id="fd-ajuda" className="ajuda">Ex.: “Talis sorrindo, de camisa azul, em frente a uma estante de livros”.</span>
              <input id="foto_descricao" name="foto_descricao" defaultValue={cfg?.foto_descricao ?? ""} aria-describedby="fd-ajuda" className="campo" />
            </div>
            <div>
              <label htmlFor="sobre" className="rotulo">Sobre mim</label>
              <span id="sobre-ajuda" className="ajuda">Sua formação, trajetória e quem você atende. Deixe uma linha em branco para separar parágrafos.</span>
              <textarea id="sobre" name="sobre" rows={6} defaultValue={cfg?.sobre ?? ""} aria-describedby="sobre-ajuda" className="campo" />
            </div>
            <div>
              <label htmlFor="metodologia" className="rotulo">Como eu trabalho (metodologia)</label>
              <span id="met-ajuda" className="ajuda">Sua abordagem e como são as sessões. Deixe uma linha em branco para separar parágrafos.</span>
              <textarea id="metodologia" name="metodologia" rows={6} defaultValue={cfg?.metodologia ?? ""} aria-describedby="met-ajuda" className="campo" />
            </div>
            <p className="text-sm text-texto-suave">Se “Sobre mim” e “Como eu trabalho” ficarem vazios, a seção não aparece no site.</p>
          </div>
        </FormAcao>
      </section>

      <section className="cartao" aria-labelledby="t-dados">
        <h2 id="t-dados" className="mb-4 text-xl font-bold">Seus dados e regras</h2>
        <FormAcao acao={salvarConfiguracoes} botao="Salvar" className="grid gap-4 md:grid-cols-2" botaoClasse="btn-primario md:col-span-2 md:justify-self-start">
          {campo("nome", "Nome profissional", { required: true })}
          {campo("crp", "CRP", {}, "Aparece nos recibos. Ex.: 06/123456")}
          {campo("cpf", "CPF", { inputMode: "numeric" }, "Aparece nos recibos (exigido pela Receita).")}
          {campo("telefone", "Telefone", { type: "tel" })}
          {campo("email", "E-mail profissional", { type: "email" })}
          {campo("cidade", "Cidade/UF", {}, "Usada no recibo: “São Paulo/SP, 30 de dezembro de 2026”.")}
          <div className="md:col-span-2">{campo("endereco", "Endereço (opcional, para o recibo)")}</div>
          {campo("duracao_min", "Duração da sessão (minutos)", { type: "number", min: 15, max: 180 })}
          {campo("intervalo_min", "Intervalo entre sessões (minutos)", { type: "number", min: 0, max: 120 })}
          <div className="aviso-info md:col-span-2">
            O valor da sessão é definido em cada paciente, no cadastro dele.
            <br />
            Regra fixa: o paciente só desmarca ou reagenda com <strong>{cfg?.antecedencia_horas ?? 24} horas</strong> de antecedência.
            Se não entrar na sala, a sessão vira falta não justificada e é cobrada.
          </div>
        </FormAcao>
      </section>

      <section className="cartao space-y-4" aria-labelledby="t-disp">
        <div>
          <h2 id="t-disp" className="text-xl font-bold">Horários de atendimento</h2>
          <p className="text-sm text-texto-suave">O paciente só consegue reagendar para horários livres dentro destas faixas.</p>
        </div>
        {disp?.length ? (
          <ul className="divide-y divide-borda">
            {disp.map((d) => (
              <li key={d.id} className="flex items-center justify-between gap-3 py-2">
                <span><strong>{DIAS_SEMANA[d.dia_semana]}</strong> das {d.hora_inicio.slice(0, 5)} às {d.hora_fim.slice(0, 5)}</span>
                <form action={removerDisponibilidade.bind(null, d.id)}>
                  <button className="btn-perigo btn-pequeno" aria-label={`Remover ${DIAS_SEMANA[d.dia_semana]} das ${d.hora_inicio.slice(0, 5)}`}>Remover</button>
                </form>
              </li>
            ))}
          </ul>
        ) : (
          <p className="aviso-alerta">Nenhum horário cadastrado ainda.</p>
        )}
        <form action={adicionarDisponibilidade} className="space-y-3 rounded-xl border-2 border-dashed border-borda p-4">
          <fieldset>
            <legend className="rotulo">Dias da semana</legend>
            <div className="flex flex-wrap gap-2">
              {DIAS_SEMANA.map((nome, i) => (
                <label key={nome} className="flex items-center gap-2 rounded-lg border-2 border-borda px-3 py-2">
                  <input type="checkbox" name="dia_semana" value={i} className="h-5 w-5" /> {nome}
                </label>
              ))}
            </div>
          </fieldset>
          <div className="flex flex-wrap items-end gap-3">
            <div>
              <label htmlFor="hora_inicio" className="rotulo">Das</label>
              <input id="hora_inicio" name="hora_inicio" type="time" required className="campo" />
            </div>
            <div>
              <label htmlFor="hora_fim" className="rotulo">Até</label>
              <input id="hora_fim" name="hora_fim" type="time" required className="campo" />
            </div>
            <button className="btn-primario">Adicionar horário</button>
          </div>
        </form>
      </section>

      <section className="cartao space-y-4" aria-labelledby="t-bloq">
        <div>
          <h2 id="t-bloq" className="text-xl font-bold">Folgas, férias e feriados</h2>
          <p className="text-sm text-texto-suave">Nestes dias ninguém consegue reagendar. Consultas já marcadas não mudam.</p>
        </div>
        {bloq?.length ? (
          <ul className="divide-y divide-borda">
            {bloq.map((b) => (
              <li key={b.id} className="flex items-center justify-between gap-3 py-2">
                <span>
                  <strong>{data(b.inicio)}</strong> até <strong>{data(new Date(new Date(b.fim).getTime() - 1).toISOString())}</strong>
                  {b.motivo && ` — ${b.motivo}`}
                </span>
                <form action={removerBloqueio.bind(null, b.id)}>
                  <button className="btn-perigo btn-pequeno">Remover</button>
                </form>
              </li>
            ))}
          </ul>
        ) : (
          <p className="text-texto-suave">Nenhuma folga marcada.</p>
        )}
        <form action={adicionarBloqueio} className="flex flex-wrap items-end gap-3 rounded-xl border-2 border-dashed border-borda p-4">
          <div>
            <label htmlFor="de" className="rotulo">De</label>
            <input id="de" name="de" type="date" required className="campo" />
          </div>
          <div>
            <label htmlFor="ate" className="rotulo">Até</label>
            <input id="ate" name="ate" type="date" className="campo" />
          </div>
          <div className="min-w-48 flex-1">
            <label htmlFor="motivo" className="rotulo">Motivo</label>
            <input id="motivo" name="motivo" placeholder="ex.: Férias" className="campo" />
          </div>
          <button className="btn-primario">Adicionar</button>
        </form>
      </section>
    </div>
  );
}
