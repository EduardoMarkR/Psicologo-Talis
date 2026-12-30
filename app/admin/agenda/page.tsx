import type { Metadata } from "next";
import Link from "next/link";
import FormAcao from "@/components/FormAcao";
import LinhaConsulta from "@/components/LinhaConsulta";
import { exigirAdmin } from "@/lib/auth";
import { data, deDataEHora, diaIso, diaPorExtenso, inicioDaSemana, moeda, somarDias } from "@/lib/datas";
import { nomeExibicao, type ConsultaComPaciente } from "@/lib/tipos";
import { agendarConsulta } from "../actions";

export const metadata: Metadata = { title: "Agenda" };


export default async function Agenda(props: PageProps<"/admin/agenda">) {
  const { supabase } = await exigirAdmin();
  const sp = await props.searchParams;
  const hoje = diaIso(new Date());
  const semana = inicioDaSemana(typeof sp.semana === "string" ? sp.semana : hoje);
  const mostrarCanceladas = sp.canceladas === "1";

  let consulta = supabase
    .from("consultas")
    .select("*, pacientes(id, nome, nome_social, telefone, precisa_legenda, usa_libras, prefere_chat)")
    .gte("inicio", deDataEHora(semana, "00:00").toISOString())
    .lt("inicio", deDataEHora(somarDias(semana, 7), "00:00").toISOString())
    .order("inicio");
  if (!mostrarCanceladas) consulta = consulta.not("status", "in", "(cancelada_paciente,cancelada_profissional)");

  const [{ data: consultas }, { data: pacientes }] = await Promise.all([
    consulta,
    supabase.from("pacientes").select("id, nome, nome_social, valor_sessao").eq("ativo", true).order("nome"),
  ]);

  const dias = Array.from({ length: 7 }, (_, i) => somarDias(semana, i));
  const porDia = new Map<string, ConsultaComPaciente[]>();
  for (const c of (consultas ?? []) as ConsultaComPaciente[]) {
    const d = diaIso(c.inicio);
    porDia.set(d, [...(porDia.get(d) ?? []), c]);
  }
  const link = (s: string) => `/admin/agenda?semana=${s}${mostrarCanceladas ? "&canceladas=1" : ""}`;

  return (
    <div className="space-y-8">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <h1 className="titulo-pagina">Agenda</h1>
        <nav aria-label="Navegar entre semanas" className="flex flex-wrap items-center gap-2">
          <Link href={link(somarDias(semana, -7))} className="btn-contorno btn-pequeno">← Semana anterior</Link>
          <Link href={link(inicioDaSemana(hoje))} className="btn-contorno btn-pequeno">Hoje</Link>
          <Link href={link(somarDias(semana, 7))} className="btn-contorno btn-pequeno">Próxima semana →</Link>
        </nav>
      </div>

      <p className="text-texto-suave">
        Semana de {data(deDataEHora(semana, "12:00").toISOString())} a {data(deDataEHora(somarDias(semana, 6), "12:00").toISOString())} ·{" "}
        <Link className="font-bold text-azul-escuro underline" href={`/admin/agenda?semana=${semana}${mostrarCanceladas ? "" : "&canceladas=1"}`}>
          {mostrarCanceladas ? "Esconder desmarcadas" : "Mostrar desmarcadas"}
        </Link>
      </p>

      <div className="space-y-4">
        {dias.map((d) => {
          const lista = porDia.get(d) ?? [];
          return (
            <section key={d} className={`cartao ${d === hoje ? "border-2 border-azul-escuro" : ""}`} aria-label={diaPorExtenso(deDataEHora(d, "12:00"))}>
              <h2 className="text-lg font-bold">
                {diaPorExtenso(deDataEHora(d, "12:00"))} {d === hoje && <span className="selo-azul ml-2">Hoje</span>}
              </h2>
              {lista.length ? (
                <ul className="divide-y divide-borda">{lista.map((c) => <LinhaConsulta key={c.id} c={c} />)}</ul>
              ) : (
                <p className="text-texto-suave">Sem consultas.</p>
              )}
            </section>
          );
        })}
      </div>

      <section id="nova" className="cartao scroll-mt-6" aria-labelledby="nova-titulo">
        <h2 id="nova-titulo" className="text-xl font-bold">Agendar consulta</h2>
        {pacientes?.length ? (
          <FormAcao acao={agendarConsulta} botao="Agendar" className="mt-4 grid gap-4 md:grid-cols-2">
            <div className="md:col-span-2">
              <label htmlFor="paciente_id" className="rotulo">Paciente</label>
              <select id="paciente_id" name="paciente_id" required className="campo">
                <option value="">Escolha…</option>
                {pacientes.map((p) => (
                  <option key={p.id} value={p.id}>
                    {nomeExibicao(p)} —{" "}
                    {p.valor_sessao === null ? "sem valor cadastrado" : Number(p.valor_sessao) === 0 ? "gratuito" : moeda(p.valor_sessao)}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label htmlFor="dia" className="rotulo">Dia</label>
              <input id="dia" name="dia" type="date" required min={hoje} defaultValue={hoje} className="campo" />
            </div>
            <div>
              <label htmlFor="hora" className="rotulo">Horário de início</label>
              <input id="hora" name="hora" type="time" required step={300} className="campo" />
            </div>
            <div>
              <label htmlFor="valor" className="rotulo">Valor desta sessão (R$)</label>
              <span id="valor-ajuda" className="ajuda">Deixe vazio para usar o valor cadastrado do paciente. Use 0 para sessão gratuita.</span>
              <input id="valor" name="valor" inputMode="decimal" aria-describedby="valor-ajuda" className="campo" />
            </div>
            <div>
              <label htmlFor="repetir" className="rotulo">Repetir toda semana</label>
              <span id="repetir-ajuda" className="ajuda">Quantas semanas seguidas (1 = só esta).</span>
              <input id="repetir" name="repetir" type="number" min={1} max={52} defaultValue={1} aria-describedby="repetir-ajuda" className="campo" />
            </div>
          </FormAcao>
        ) : (
          <p className="mt-2">
            Cadastre um paciente primeiro. <Link href="/admin/pacientes/novo" className="font-bold text-azul-escuro underline">Novo paciente</Link>
          </p>
        )}
      </section>
    </div>
  );
}
