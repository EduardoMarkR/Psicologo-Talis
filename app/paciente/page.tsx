import type { Metadata } from "next";
import Link from "next/link";
import { SeloPagamento, SeloStatus } from "@/components/Selos";
import { exigirPaciente } from "@/lib/auth";
import { dataCurta, dataHoraPorExtenso, hora, horasAte, moeda, salaAberta } from "@/lib/datas";
import { nomeExibicao, type Consulta } from "@/lib/tipos";

export const metadata: Metadata = { title: "Minhas consultas" };

const MENSAGENS: Record<string, string> = {
  desmarcada: "Consulta desmarcada. Não haverá cobrança.",
  reagendada: "Consulta reagendada com sucesso.",
};

export default async function MinhasConsultas(props: PageProps<"/paciente">) {
  const { supabase, paciente } = await exigirPaciente();
  const sp = await props.searchParams;
  const [{ data: consultas }, { data: cfg }] = await Promise.all([
    supabase.from("consultas").select("*").order("inicio", { ascending: true }),
    supabase.from("profissional").select("antecedencia_horas, nome").eq("id", 1).single(),
  ]);
  const limite = cfg?.antecedencia_horas ?? 24;
  const todas = (consultas ?? []) as Consulta[];
  const proximas = todas.filter((c) => c.status === "agendada");
  const historico = todas.filter((c) => c.status !== "agendada").reverse();
  const aPagar = todas.filter((c) => c.pagamento_status === "pendente" && (c.status === "realizada" || c.status === "falta"));
  const ok = typeof sp.ok === "string" ? MENSAGENS[sp.ok] : null;

  return (
    <div className="space-y-8">
      <div>
        <h1 className="titulo-pagina">Olá, {nomeExibicao(paciente)}!</h1>
        <p className="text-texto-suave">Aqui estão suas consultas com {cfg?.nome || "Talis"}.</p>
      </div>

      {ok && <p className="aviso-ok" role="status">{ok}</p>}

      <div className="aviso-info">
        <p className="font-bold">Regra para desmarcar ou reagendar</p>
        <p>
          Você pode desmarcar ou mudar o horário até <strong>{limite} horas antes</strong> da consulta.
          Depois disso não é mais possível. Se você não entrar na sessão, ela conta como <strong>falta</strong> e é cobrada.
        </p>
      </div>

      {aPagar.length > 0 && (
        <div className="aviso-alerta">
          <p className="font-bold">Pagamentos em aberto: {moeda(aPagar.reduce((s, c) => s + Number(c.valor), 0))}</p>
          <p>Combine o pagamento com o consultório. O recibo aparece em “Recibos” assim que o pagamento for registrado.</p>
        </div>
      )}

      <section aria-labelledby="t-prox" className="space-y-4">
        <h2 id="t-prox" className="text-2xl font-bold">Próximas consultas</h2>
        {proximas.length === 0 && <p className="cartao text-texto-suave">Você não tem consultas marcadas.</p>}
        <ul className="space-y-4">
          {proximas.map((c) => {
            const horas = horasAte(c.inicio);
            const podeAlterar = horas >= limite;
            const aberta = salaAberta(c.inicio, c.fim);
            return (
              <li key={c.id} className={`cartao space-y-3 ${aberta ? "border-2 border-rosa-escuro" : ""}`}>
                <p className="text-xl font-bold">{dataHoraPorExtenso(c.inicio)}</p>
                <p className="text-texto-suave">Sessão online por vídeo · {hora(c.inicio)} às {hora(c.fim)}</p>
                <div className="flex flex-wrap gap-2">
                  {aberta ? (
                    <Link href={`/sala/${c.id}`} className="btn-secundario text-lg">Entrar na sessão agora</Link>
                  ) : (
                    <span className="selo-azul">A sala abre 15 minutos antes</span>
                  )}
                  {podeAlterar ? (
                    <>
                      <Link href={`/paciente/reagendar/${c.id}`} className="btn-contorno">Mudar horário</Link>
                      <Link href={`/paciente/desmarcar/${c.id}`} className="btn-perigo">Desmarcar</Link>
                    </>
                  ) : (
                    !aberta && (
                      <p className="w-full text-sm text-texto-suave">
                        Faltam menos de {limite} horas: esta consulta não pode mais ser desmarcada nem mudada.
                      </p>
                    )
                  )}
                  <a href={`/consulta/${c.id}/calendario`} className="btn-contorno">Salvar na minha agenda</a>
                </div>
              </li>
            );
          })}
        </ul>
      </section>

      {historico.length > 0 && (
        <section aria-labelledby="t-hist" className="cartao">
          <h2 id="t-hist" className="text-2xl font-bold">Histórico</h2>
          <div className="overflow-x-auto">
            <table className="tabela mt-3">
              <thead><tr><th scope="col">Data</th><th scope="col">Situação</th><th scope="col">Valor</th><th scope="col">Pagamento</th></tr></thead>
              <tbody>
                {historico.map((c) => (
                  <tr key={c.id}>
                    <td>{dataCurta(c.inicio)} {hora(c.inicio)}</td>
                    <td><SeloStatus status={c.status} /></td>
                    <td>{moeda(c.valor)}</td>
                    <td>
                      {c.pagamento_status === "pago" ? (
                        <Link href={`/recibo/${c.id}`} className="font-bold text-azul-escuro underline">Ver recibo</Link>
                      ) : (
                        <SeloPagamento status={c.pagamento_status} />
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      )}
    </div>
  );
}
