import type { Metadata } from "next";
import Link from "next/link";
import { SeloStatus } from "@/components/Selos";
import { exigirAdmin } from "@/lib/auth";
import { dataCurta, deDataEHora, diaIso, hora, moeda } from "@/lib/datas";
import { nomeExibicao, type ConsultaComPaciente } from "@/lib/tipos";
import { registrarPagamento } from "../actions";

export const metadata: Metadata = { title: "Financeiro" };

const SEL = "*, pacientes(id, nome, nome_social, telefone, precisa_legenda, usa_libras, prefere_chat)";

function mesAnterior(m: string, delta: number) {
  const [a, mm] = m.split("-").map(Number);
  const d = new Date(Date.UTC(a, mm - 1 + delta, 1));
  return `${d.getUTCFullYear()}-${String(d.getUTCMonth() + 1).padStart(2, "0")}`;
}

export default async function Financeiro(props: PageProps<"/admin/financeiro">) {
  const { supabase } = await exigirAdmin();
  const sp = await props.searchParams;
  const mes = typeof sp.mes === "string" && /^\d{4}-\d{2}$/.test(sp.mes) ? sp.mes : diaIso(new Date()).slice(0, 7);
  const ini = deDataEHora(`${mes}-01`, "00:00").toISOString();
  const fim = deDataEHora(`${mesAnterior(mes, 1)}-01`, "00:00").toISOString();
  const nomeMes = new Date(`${mes}-15T12:00:00Z`).toLocaleDateString("pt-BR", { month: "long", year: "numeric" });

  const [{ data: pendentes }, { data: pagos }, { data: doMes }] = await Promise.all([
    supabase.from("consultas").select(SEL).eq("pagamento_status", "pendente").lte("inicio", new Date().toISOString()).order("inicio"),
    supabase.from("consultas").select(SEL).eq("pagamento_status", "pago").gte("pago_em", ini).lt("pago_em", fim).order("pago_em", { ascending: false }),
    supabase.from("consultas").select("status, valor, pagamento_status").gte("inicio", ini).lt("inicio", fim),
  ]);

  const pend = (pendentes ?? []) as ConsultaComPaciente[];
  const pg = (pagos ?? []) as ConsultaComPaciente[];
  const soma = (l: { valor: number }[]) => l.reduce((s, c) => s + Number(c.valor), 0);
  const mesLista = doMes ?? [];

  return (
    <div className="space-y-8">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <h1 className="titulo-pagina">Financeiro</h1>
        <nav aria-label="Escolher mês" className="flex items-center gap-2">
          <Link href={`/admin/financeiro?mes=${mesAnterior(mes, -1)}`} className="btn-contorno btn-pequeno">← Mês anterior</Link>
          <span className="font-bold capitalize">{nomeMes}</span>
          <Link href={`/admin/financeiro?mes=${mesAnterior(mes, 1)}`} className="btn-contorno btn-pequeno">Próximo mês →</Link>
        </nav>
      </div>

      <ul className="grid grid-cols-2 gap-3 md:grid-cols-4">
        <li className="cartao"><span className="block text-sm text-texto-suave">Recebido em {nomeMes}</span><span className="text-2xl font-bold">{moeda(soma(pg))}</span></li>
        <li className="cartao"><span className="block text-sm text-texto-suave">Em aberto (todos os meses)</span><span className="text-2xl font-bold">{moeda(soma(pend))}</span></li>
        <li className="cartao"><span className="block text-sm text-texto-suave">Sessões realizadas no mês</span><span className="text-2xl font-bold">{mesLista.filter((c) => c.status === "realizada").length}</span></li>
        <li className="cartao"><span className="block text-sm text-texto-suave">Faltas cobradas no mês</span><span className="text-2xl font-bold">{mesLista.filter((c) => c.status === "falta").length}</span></li>
      </ul>

      <section className="cartao" aria-labelledby="t-aberto">
        <h2 id="t-aberto" className="text-xl font-bold">A receber</h2>
        <p className="text-sm text-texto-suave">Sessões realizadas e faltas não justificadas que ainda não foram pagas.</p>
        {pend.length ? (
          <div className="overflow-x-auto">
            <table className="tabela mt-3">
              <thead><tr><th scope="col">Sessão</th><th scope="col">Paciente</th><th scope="col">Situação</th><th scope="col">Valor</th><th scope="col">Registrar pagamento</th></tr></thead>
              <tbody>
                {pend.map((c) => (
                  <tr key={c.id}>
                    <td><Link href={`/admin/consultas/${c.id}`} className="font-bold text-azul-escuro hover:underline capitalize">{dataCurta(c.inicio)} {hora(c.inicio)}</Link></td>
                    <td>{nomeExibicao(c.pacientes)}</td>
                    <td><SeloStatus status={c.status} /></td>
                    <td className="font-bold">{moeda(c.valor)}</td>
                    <td>
                      <form action={registrarPagamento.bind(null, c.id)} className="flex gap-2">
                        <label htmlFor={`forma-${c.id}`} className="sr-only">Forma de pagamento</label>
                        <select id={`forma-${c.id}`} name="forma" className="campo !min-h-10 !py-1">
                          <option>Pix</option><option>Dinheiro</option><option>Transferência</option><option>Cartão</option>
                        </select>
                        <button className="btn-primario btn-pequeno">Pago</button>
                      </form>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <p className="mt-2 aviso-ok">Nada em aberto. 🎉</p>
        )}
      </section>

      <section className="cartao" aria-labelledby="t-pagos">
        <h2 id="t-pagos" className="text-xl font-bold">Pagamentos recebidos em <span className="capitalize">{nomeMes}</span></h2>
        {pg.length ? (
          <div className="overflow-x-auto">
            <table className="tabela mt-3">
              <thead><tr><th scope="col">Recibo</th><th scope="col">Paciente</th><th scope="col">Sessão</th><th scope="col">Forma</th><th scope="col">Valor</th></tr></thead>
              <tbody>
                {pg.map((c) => (
                  <tr key={c.id}>
                    <td><Link href={`/recibo/${c.id}`} className="font-bold text-azul-escuro hover:underline">Nº {c.recibo_numero}</Link></td>
                    <td>{nomeExibicao(c.pacientes)}</td>
                    <td className="capitalize">{dataCurta(c.inicio)}</td>
                    <td>{c.forma_pagamento}</td>
                    <td>{moeda(c.valor)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <p className="mt-2 text-texto-suave">Nenhum pagamento registrado neste mês.</p>
        )}
      </section>
    </div>
  );
}
