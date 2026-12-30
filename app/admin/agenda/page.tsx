import type { Metadata } from "next";
import Link from "next/link";
import FormAcao from "@/components/FormAcao";
import LinhaConsulta from "@/components/LinhaConsulta";
import { exigirAdmin } from "@/lib/auth";
import { deDataEHora, diaIso, diaPorExtenso, hora, inicioDaSemana, maiuscula, moeda, somarDias } from "@/lib/datas";
import { nomeExibicao, type ConsultaComPaciente } from "@/lib/tipos";
import { agendarConsulta } from "../actions";

export const metadata: Metadata = { title: "Agenda" };

const SEMANA = ["Seg", "Ter", "Qua", "Qui", "Sex", "Sáb", "Dom"];
const SEMANA_LONGA = ["Segunda", "Terça", "Quarta", "Quinta", "Sexta", "Sábado", "Domingo"];
const fmtMes = new Intl.DateTimeFormat("pt-BR", { timeZone: "America/Sao_Paulo", month: "long", year: "numeric" });
const CANCELADAS = ["cancelada_paciente", "cancelada_profissional"];
const OCUPAM = ["agendada", "realizada", "falta"];

type Resumo = { sessoes: number; faltas: number; livres: string[]; folga: boolean };

const plural = (n: number, um: string, varios: string) => `${n} ${n === 1 ? um : varios}`;

function rotuloDia(dia: string, r: Resumo, passado: boolean) {
  const partes = [diaPorExtenso(deDataEHora(dia, "12:00"))];
  partes.push(r.sessoes ? plural(r.sessoes, "sessão", "sessões") : "sem sessões");
  if (r.faltas) partes.push(plural(r.faltas, "falta", "faltas"));
  if (r.folga) partes.push("folga");
  else if (!passado && r.livres.length) partes.push(plural(r.livres.length, "horário livre", "horários livres"));
  return partes.join(", ");
}

export default async function Agenda(props: PageProps<"/admin/agenda">) {
  const { supabase } = await exigirAdmin();
  const sp = await props.searchParams;
  const agora = new Date();
  const hoje = diaIso(agora);
  const mes = typeof sp.mes === "string" && /^\d{4}-\d{2}$/.test(sp.mes) ? sp.mes : hoje.slice(0, 7);
  const diaSel = typeof sp.dia === "string" && /^\d{4}-\d{2}-\d{2}$/.test(sp.dia) ? sp.dia : null;
  const mostrarCanceladas = sp.canceladas === "1";

  // Grade do mês: de segunda a domingo, cobrindo o mês inteiro
  const primeiro = `${mes}-01`;
  const ultimo = somarDias(`${somarDias(primeiro, 31).slice(0, 7)}-01`, -1);
  const inicioGrade = inicioDaSemana(primeiro);
  const fimGrade = somarDias(inicioDaSemana(ultimo), 6);
  const dias: string[] = [];
  for (let d = inicioGrade; d <= fimGrade; d = somarDias(d, 1)) dias.push(d);
  const de = deDataEHora(inicioGrade, "00:00").toISOString();
  const ate = deDataEHora(somarDias(fimGrade, 1), "00:00").toISOString();

  const [{ data: consultas }, { data: pacientes }, { data: disp }, { data: bloq }, { data: cfg }] = await Promise.all([
    supabase
      .from("consultas")
      .select("*, pacientes(id, nome, nome_social, telefone, precisa_legenda, usa_libras, prefere_chat)")
      .gte("inicio", de)
      .lt("inicio", ate)
      .order("inicio"),
    supabase.from("pacientes").select("id, nome, nome_social, valor_sessao").eq("ativo", true).order("nome"),
    supabase.from("disponibilidade").select("dia_semana, hora_inicio, hora_fim"),
    supabase.from("bloqueios").select("inicio, fim").lt("inicio", ate).gt("fim", de),
    supabase.from("profissional").select("duracao_min, intervalo_min").eq("id", 1).single(),
  ]);

  const todas = (consultas ?? []) as ConsultaComPaciente[];
  const duracao = cfg?.duracao_min ?? 50;
  const passo = duracao + (cfg?.intervalo_min ?? 10);
  const sobrepoe = (a1: number, a2: number, b1: number, b2: number) => a1 < b2 && b1 < a2;
  const ocupados = todas.filter((c) => OCUPAM.includes(c.status)).map((c) => [new Date(c.inicio).getTime(), new Date(c.fim).getTime()]);
  const folgas = (bloq ?? []).map((b) => [new Date(b.inicio).getTime(), new Date(b.fim).getTime()]);

  const resumo = new Map<string, Resumo>();
  for (const d of dias) {
    const doDia = todas.filter((c) => diaIso(c.inicio) === d && !CANCELADAS.includes(c.status));
    const ini = deDataEHora(d, "00:00").getTime();
    const folga = folgas.some(([b1, b2]) => sobrepoe(ini, ini + 86_400_000, b1, b2));
    const semana = new Date(`${d}T12:00:00-03:00`).getUTCDay();
    const livres: string[] = [];
    for (const faixa of (disp ?? []).filter((x) => x.dia_semana === semana)) {
      const fim = deDataEHora(d, faixa.hora_fim.slice(0, 5)).getTime();
      for (let t = deDataEHora(d, faixa.hora_inicio.slice(0, 5)).getTime(); t + duracao * 60_000 <= fim; t += passo * 60_000) {
        const t2 = t + duracao * 60_000;
        if (t <= agora.getTime()) continue;
        if (ocupados.some(([a, b]) => sobrepoe(t, t2, a, b)) || folgas.some(([a, b]) => sobrepoe(t, t2, a, b))) continue;
        livres.push(new Date(t).toISOString());
      }
    }
    resumo.set(d, { sessoes: doDia.length, faltas: doDia.filter((c) => c.status === "falta").length, livres, folga });
  }

  const mesAnterior = somarDias(primeiro, -1).slice(0, 7);
  const proximoMes = somarDias(ultimo, 1).slice(0, 7);
  const url = (p: { mes?: string; dia?: string | null; canceladas?: boolean }) => {
    const q = new URLSearchParams({ mes: p.mes ?? mes });
    if (p.dia) q.set("dia", p.dia);
    if (p.canceladas ?? mostrarCanceladas) q.set("canceladas", "1");
    return `/admin/agenda?${q}`;
  };
  const tituloMes = maiuscula(fmtMes.format(deDataEHora(primeiro, "12:00")));

  const listaSel = diaSel
    ? todas.filter((c) => diaIso(c.inicio) === diaSel && (mostrarCanceladas || !CANCELADAS.includes(c.status)))
    : [];
  const resumoSel = diaSel ? resumo.get(diaSel) : undefined;
  const livresSel = diaSel && resumoSel && !resumoSel.folga ? resumoSel.livres : [];
  const diaFormulario = diaSel && diaSel >= hoje ? diaSel : hoje;
  const horaFormulario = typeof sp.hora === "string" && /^\d{2}:\d{2}$/.test(sp.hora) ? sp.hora : "";

  return (
    <div className="space-y-8">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <h1 className="titulo-pagina">Agenda</h1>
        <Link href="#nova" className="btn-primario">Agendar consulta</Link>
      </div>

      <section className="cartao space-y-4" aria-labelledby="t-mes">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2 id="t-mes" className="text-2xl font-bold">{tituloMes}</h2>
          <nav aria-label="Navegar entre meses" className="flex flex-wrap gap-2">
            <Link href={url({ mes: mesAnterior })} className="btn-contorno btn-pequeno">← Mês anterior</Link>
            <Link href={url({ mes: hoje.slice(0, 7), dia: hoje })} className="btn-contorno btn-pequeno">Hoje</Link>
            <Link href={url({ mes: proximoMes })} className="btn-contorno btn-pequeno">Próximo mês →</Link>
          </nav>
        </div>

        <p className="flex flex-wrap gap-x-4 gap-y-1 text-sm text-texto-suave" aria-hidden="true">
          <span><span className="selo-azul">2</span> sessões</span>
          <span><span className="selo-amarelo">1</span> falta</span>
          <span><span className="font-bold text-sucesso">3 livres</span> horários livres</span>
          <span><span className="selo-cinza">Folga</span></span>
        </p>

        {/* Computador e tablet: calendário */}
        <table className="hidden w-full table-fixed border-collapse sm:table">
          <caption className="sr-only">Calendário de {tituloMes}. Escolha um dia para ver os detalhes.</caption>
          <thead>
            <tr>
              {SEMANA.map((s, i) => (
                <th key={s} scope="col" abbr={SEMANA_LONGA[i]} className="pb-2 text-center text-sm font-bold text-texto-suave">{s}</th>
              ))}
            </tr>
          </thead>
          <tbody>
            {Array.from({ length: dias.length / 7 }, (_, s) => (
              <tr key={s}>
                {dias.slice(s * 7, s * 7 + 7).map((d) => {
                  const r = resumo.get(d)!;
                  const foraDoMes = !d.startsWith(mes);
                  const passado = d < hoje;
                  const sel = d === diaSel;
                  return (
                    <td key={d} className="border border-borda p-0 align-top">
                      <Link
                        href={`${url({ mes: d.slice(0, 7), dia: d })}#detalhes`}
                        aria-label={rotuloDia(d, r, passado)}
                        aria-current={sel ? "date" : undefined}
                        className={`flex h-full min-h-24 flex-col gap-1 p-2 hover:bg-fundo-suave ${
                          sel ? "bg-azul-claro ring-4 ring-inset ring-azul-escuro" : ""
                        } ${foraDoMes ? "opacity-50" : ""} ${r.folga ? "bg-fundo-suave" : ""}`}
                      >
                        <span
                          className={`text-lg font-bold ${
                            d === hoje ? "flex h-8 w-8 items-center justify-center rounded-full bg-azul-escuro text-white" : ""
                          }`}
                        >
                          {Number(d.slice(8))}
                        </span>
                        <span className="flex flex-wrap gap-1 text-xs" aria-hidden="true">
                          {r.sessoes > 0 && <span className="selo-azul">{r.sessoes}</span>}
                          {r.faltas > 0 && <span className="selo-amarelo">{r.faltas}</span>}
                          {r.folga && <span className="selo-cinza">Folga</span>}
                        </span>
                        {!r.folga && !passado && r.livres.length > 0 && (
                          <span className="text-xs font-bold text-sucesso" aria-hidden="true">{r.livres.length} livres</span>
                        )}
                      </Link>
                    </td>
                  );
                })}
              </tr>
            ))}
          </tbody>
        </table>

        {/* Celular: lista dos dias do mês */}
        <ul className="divide-y divide-borda sm:hidden">
          {dias.filter((d) => d.startsWith(mes)).map((d) => {
            const r = resumo.get(d)!;
            const passado = d < hoje;
            return (
              <li key={d}>
                <Link
                  href={`${url({ dia: d })}#detalhes`}
                  aria-current={d === diaSel ? "date" : undefined}
                  className={`flex items-center justify-between gap-3 px-2 py-3 ${d === diaSel ? "bg-azul-claro" : ""}`}
                >
                  <span className="font-bold">
                    {diaPorExtenso(deDataEHora(d, "12:00"))}
                    {d === hoje && <span className="selo-azul ml-2">Hoje</span>}
                  </span>
                  <span className="text-right text-sm text-texto-suave">
                    {r.folga ? "Folga" : r.sessoes ? plural(r.sessoes, "sessão", "sessões") : passado ? "—" : `${r.livres.length} livres`}
                    {r.faltas > 0 && <> · {plural(r.faltas, "falta", "faltas")}</>}
                  </span>
                </Link>
              </li>
            );
          })}
        </ul>
      </section>

      {diaSel ? (
        <section id="detalhes" className="cartao scroll-mt-6 space-y-4" aria-labelledby="t-detalhes" tabIndex={-1}>
          <div className="flex flex-wrap items-center justify-between gap-3">
            <h2 id="t-detalhes" className="text-xl font-bold">
              {diaPorExtenso(deDataEHora(diaSel, "12:00"))} {diaSel === hoje && <span className="selo-azul ml-2">Hoje</span>}
            </h2>
            <div className="flex flex-wrap gap-2">
              <Link href={url({ dia: diaSel, canceladas: !mostrarCanceladas }) + "#detalhes"} className="btn-contorno btn-pequeno">
                {mostrarCanceladas ? "Esconder desmarcadas" : "Mostrar desmarcadas"}
              </Link>
              <Link href={url({ dia: null })} className="btn-contorno btn-pequeno">Fechar</Link>
            </div>
          </div>
          {resumoSel?.folga && <p className="aviso-alerta">Dia marcado como folga em Configurações.</p>}
          {listaSel.length ? (
            <ul className="divide-y divide-borda">{listaSel.map((c) => <LinhaConsulta key={c.id} c={c} />)}</ul>
          ) : (
            <p className="text-texto-suave">Sem consultas neste dia.</p>
          )}
          {livresSel.length > 0 && (
            <div>
              <h3 className="font-bold">Horários livres <span className="font-normal text-texto-suave">(clique para agendar)</span></h3>
              <p className="mt-1 flex flex-wrap gap-2">
                {livresSel.map((h) => (
                  <Link key={h} href={`${url({ dia: diaSel })}&hora=${hora(h)}#nova`} className="selo-verde hover:underline" aria-label={`Agendar às ${hora(h)}`}>
                    {hora(h)}
                  </Link>
                ))}
              </p>
            </div>
          )}
          {diaSel >= hoje && (
            <Link href={`${url({ dia: diaSel })}#nova`} className="btn-secundario btn-pequeno">Agendar neste dia</Link>
          )}
        </section>
      ) : (
        <p className="aviso-info">Clique em um dia do calendário para ver as consultas e os horários livres.</p>
      )}

      <section id="nova" className="cartao scroll-mt-6" aria-labelledby="nova-titulo">
        <h2 id="nova-titulo" className="text-xl font-bold">Agendar consulta</h2>
        {pacientes?.length ? (
          <FormAcao key={diaFormulario + horaFormulario} acao={agendarConsulta} botao="Agendar" className="mt-4 grid gap-4 md:grid-cols-2">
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
              <input id="dia" name="dia" type="date" required min={hoje} defaultValue={diaFormulario} className="campo" />
            </div>
            <div>
              <label htmlFor="hora" className="rotulo">Horário de início</label>
              <input id="hora" name="hora" type="time" required step={300} defaultValue={horaFormulario} className="campo" />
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
