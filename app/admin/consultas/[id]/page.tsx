import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import BotaoConfirmar from "@/components/BotaoConfirmar";
import FormAcao from "@/components/FormAcao";
import { SeloPagamento, SeloStatus, SelosAcessibilidade } from "@/components/Selos";
import { exigirAdmin } from "@/lib/auth";
import { dataHoraPorExtenso, diaIso, hora, moeda, salaAberta } from "@/lib/datas";
import { nomeExibicao, type ConsultaComPaciente, type StatusConsulta } from "@/lib/tipos";
import { linkWhatsApp } from "@/lib/whatsapp";
import {
  alterarStatus,
  excluirConsulta,
  mudarPagamento,
  reagendarAdmin,
  registrarPagamento,
  salvarObservacaoConsulta,
} from "../../actions";

export const metadata: Metadata = { title: "Consulta" };

const fmtEvento = new Intl.DateTimeFormat("pt-BR", { timeZone: "America/Sao_Paulo", dateStyle: "short", timeStyle: "short" });

const ACOES_STATUS: { status: StatusConsulta; rotulo: string; classe: string }[] = [
  { status: "realizada", rotulo: "Marcar como realizada", classe: "btn-contorno" },
  { status: "falta", rotulo: "Falta não justificada (cobrar)", classe: "btn-contorno" },
  { status: "falta_justificada", rotulo: "Falta justificada (não cobrar)", classe: "btn-contorno" },
  { status: "cancelada_profissional", rotulo: "Desmarcar (pelo psicólogo)", classe: "btn-perigo" },
  { status: "agendada", rotulo: "Voltar para agendada", classe: "btn-contorno" },
];

export default async function DetalheConsulta(props: PageProps<"/admin/consultas/[id]">) {
  const { id } = await props.params;
  const { supabase } = await exigirAdmin();
  const [{ data: c }, { data: eventos }] = await Promise.all([
    supabase
      .from("consultas")
      .select("*, pacientes(id, nome, nome_social, telefone, precisa_legenda, usa_libras, prefere_chat)")
      .eq("id", id)
      .single<ConsultaComPaciente>(),
    supabase.from("eventos_consulta").select("*").eq("consulta_id", id).order("em", { ascending: false }),
  ]);
  if (!c) notFound();

  const p = c.pacientes;
  const aberta = c.status === "agendada" && salaAberta(c.inicio, c.fim);
  const cobranca = linkWhatsApp(
    p?.telefone,
    `Olá, ${nomeExibicao(p)}! Consta em aberto o valor de ${moeda(c.valor)} referente à sessão de ${dataHoraPorExtenso(c.inicio)}. ` +
      `Assim que pagar, o recibo fica disponível na sua área do site.`,
  );

  return (
    <div className="space-y-6">
      <Link href="/admin/agenda" className="font-bold text-azul-escuro underline">← Voltar para a agenda</Link>

      <div className="cartao space-y-3">
        <h1 className="titulo-pagina capitalize">{dataHoraPorExtenso(c.inicio)}</h1>
        <p className="text-lg">
          Paciente:{" "}
          <Link href={`/admin/pacientes/${p?.id}`} className="font-bold text-azul-escuro underline">{nomeExibicao(p)}</Link>{" "}
          <SelosAcessibilidade p={p} />
        </p>
        <p className="flex flex-wrap gap-2">
          <SeloStatus status={c.status} /> <SeloPagamento status={c.pagamento_status} />
          {c.recibo_numero && <span className="selo-cinza">Recibo nº {c.recibo_numero}</span>}
        </p>
        <p className="text-texto-suave">
          {hora(c.inicio)} às {hora(c.fim)} · Valor {moeda(c.valor)}
          {c.paciente_entrou_em ? ` · Paciente entrou às ${hora(c.paciente_entrou_em)}` : " · Paciente ainda não entrou na sala"}
          {c.vezes_reagendada > 0 && ` · Reagendada ${c.vezes_reagendada}x pelo paciente`}
        </p>
        {c.motivo_cancelamento && <p>Motivo informado: {c.motivo_cancelamento}</p>}
        <div className="flex flex-wrap gap-2 pt-2">
          {aberta && <Link href={`/sala/${c.id}`} className="btn-secundario">Entrar na sala</Link>}
          {c.pagamento_status === "pago" && <Link href={`/recibo/${c.id}`} className="btn-contorno">Ver recibo</Link>}
          <a href={`/consulta/${c.id}/calendario`} className="btn-contorno">Adicionar à agenda (.ics)</a>
        </div>
      </div>

      <div className="grid gap-6 md:grid-cols-2">
        <section className="cartao space-y-3" aria-labelledby="t-status">
          <h2 id="t-status" className="text-xl font-bold">Situação da sessão</h2>
          <div className="flex flex-col gap-2">
            {ACOES_STATUS.filter((a) => a.status !== c.status).map((a) => (
              <form key={a.status} action={alterarStatus.bind(null, c.id, a.status)}>
                <button type="submit" className={`${a.classe} w-full`}>{a.rotulo}</button>
              </form>
            ))}
          </div>
        </section>

        <section className="cartao space-y-3" aria-labelledby="t-pag">
          <h2 id="t-pag" className="text-xl font-bold">Pagamento</h2>
          {c.pagamento_status === "pago" ? (
            <>
              <p className="aviso-ok">Pago{c.forma_pagamento ? ` via ${c.forma_pagamento}` : ""}. Recibo nº {c.recibo_numero}.</p>
              <form action={mudarPagamento.bind(null, c.id, "pendente")}>
                <button className="btn-perigo w-full">Desfazer pagamento</button>
              </form>
            </>
          ) : c.pagamento_status === "pendente" ? (
            <>
              <form action={registrarPagamento.bind(null, c.id)} className="flex flex-wrap items-end gap-2">
                <div className="flex-1">
                  <label htmlFor="forma" className="rotulo">Forma de pagamento</label>
                  <select id="forma" name="forma" className="campo">
                    <option>Pix</option>
                    <option>Dinheiro</option>
                    <option>Transferência</option>
                    <option>Cartão</option>
                  </select>
                </div>
                <button className="btn-primario">Marcar como pago</button>
              </form>
              <form action={mudarPagamento.bind(null, c.id, "isento")}>
                <button className="btn-contorno w-full">Dispensar cobrança</button>
              </form>
              {cobranca && (
                <a href={cobranca} target="_blank" rel="noopener noreferrer" className="btn-contorno w-full">Lembrar pagamento no WhatsApp</a>
              )}
            </>
          ) : (
            <form action={mudarPagamento.bind(null, c.id, "pendente")}>
              <p className="mb-2 text-texto-suave">Esta sessão não está sendo cobrada.</p>
              <button className="btn-contorno w-full">Passar a cobrar</button>
            </form>
          )}
        </section>

        <section className="cartao" aria-labelledby="t-reag">
          <h2 id="t-reag" className="text-xl font-bold">Mudar data</h2>
          <p className="text-sm text-texto-suave">Você pode mudar a qualquer momento. A regra das 24h vale só para o paciente.</p>
          <FormAcao acao={reagendarAdmin.bind(null, c.id)} botao="Reagendar" className="mt-3 grid gap-3 sm:grid-cols-2" botaoClasse="btn-primario sm:col-span-2">
            <div>
              <label htmlFor="dia" className="rotulo">Novo dia</label>
              <input id="dia" name="dia" type="date" required defaultValue={diaIso(c.inicio)} className="campo" />
            </div>
            <div>
              <label htmlFor="hora" className="rotulo">Novo horário</label>
              <input id="hora" name="hora" type="time" required defaultValue={hora(c.inicio)} className="campo" />
            </div>
          </FormAcao>
        </section>

        <section className="cartao" aria-labelledby="t-obs">
          <h2 id="t-obs" className="text-xl font-bold">Valor e observação</h2>
          <form action={salvarObservacaoConsulta.bind(null, c.id)} className="mt-3 space-y-3">
            <div>
              <label htmlFor="valor" className="rotulo">Valor (R$)</label>
              <input id="valor" name="valor" inputMode="decimal" defaultValue={String(c.valor)} className="campo" />
            </div>
            <div>
              <label htmlFor="observacao" className="rotulo">Observação (o paciente não vê)</label>
              <textarea id="observacao" name="observacao" rows={3} defaultValue={c.observacao} className="campo" />
            </div>
            <button className="btn-primario">Salvar</button>
          </form>
        </section>
      </div>

      <section className="cartao" aria-labelledby="t-hist">
        <h2 id="t-hist" className="text-xl font-bold">Histórico</h2>
        <ul className="mt-2 space-y-1">
          {(eventos ?? []).map((e) => (
            <li key={e.id}>
              <span className="text-texto-suave">{fmtEvento.format(new Date(e.em))}</span> — {e.detalhes || e.tipo}
            </li>
          ))}
        </ul>
      </section>

      <form action={excluirConsulta.bind(null, c.id)}>
        <BotaoConfirmar mensagem="Apagar esta consulta e todo o histórico dela? Isso não pode ser desfeito.">
          Excluir consulta (apagar registro)
        </BotaoConfirmar>
      </form>
    </div>
  );
}
