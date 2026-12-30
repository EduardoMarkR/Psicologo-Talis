import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import FormPaciente from "@/components/FormPaciente";
import { exigirPaciente } from "@/lib/auth";
import { dataHoraPorExtenso, deDataEHora, diaIso, hora, horasAte, somarDias } from "@/lib/datas";
import { conflita, ocupadosGoogle } from "@/lib/google";
import type { Consulta } from "@/lib/tipos";
import { reagendar } from "../../actions";

export const metadata: Metadata = { title: "Mudar horário" };

const fmtDia = new Intl.DateTimeFormat("pt-BR", { timeZone: "America/Sao_Paulo", weekday: "long", day: "2-digit", month: "long" });

export default async function Reagendar(props: PageProps<"/paciente/reagendar/[id]">) {
  const { id } = await props.params;
  const { supabase } = await exigirPaciente();
  const hoje = diaIso(new Date());
  const [{ data: c }, { data: cfg }, { data: livres }] = await Promise.all([
    supabase.from("consultas").select("*").eq("id", id).single<Consulta>(),
    supabase.from("profissional").select("antecedencia_horas").eq("id", 1).single(),
    supabase.rpc("horarios_livres", { p_de: hoje, p_ate: somarDias(hoje, 35) }),
  ]);
  if (!c) notFound();
  const limite = cfg?.antecedencia_horas ?? 24;
  const pode = c.status === "agendada" && horasAte(c.inicio) >= limite;

  // Tira os horários em que o profissional tem compromisso no Google Agenda
  const ocupados = await ocupadosGoogle(new Date(), deDataEHora(somarDias(hoje, 36), "00:00"));

  const porDia = new Map<string, string[]>();
  for (const h of (livres ?? []) as { inicio: string; fim: string }[]) {
    if (conflita(ocupados, new Date(h.inicio).getTime(), new Date(h.fim).getTime())) continue;
    const iso = new Date(h.inicio).toISOString();
    const d = diaIso(iso);
    porDia.set(d, [...(porDia.get(d) ?? []), iso]);
  }

  return (
    <div className="space-y-6">
      <Link href="/paciente" className="font-bold text-azul-escuro underline">← Voltar</Link>
      <h1 className="titulo-pagina">Mudar horário</h1>
      <p className="cartao">
        Consulta atual: <strong className="capitalize">{dataHoraPorExtenso(c.inicio)}</strong>
      </p>

      {!pode ? (
        <p className="aviso-erro">
          Esta consulta não pode mais ser mudada: faltam menos de {limite} horas ou ela já aconteceu.
        </p>
      ) : porDia.size === 0 ? (
        <p className="aviso-alerta">Não há horários livres nas próximas semanas. Fale com o consultório.</p>
      ) : (
        <FormPaciente acao={reagendar.bind(null, c.id)} botao="Confirmar novo horário" className="space-y-6">
          <p>Escolha um dos horários livres abaixo:</p>
          {[...porDia.entries()].map(([dia, horarios]) => (
            <fieldset key={dia} className="cartao">
              <legend className="px-1 text-lg font-bold capitalize">{fmtDia.format(new Date(horarios[0]))}</legend>
              <div className="mt-2 flex flex-wrap gap-2">
                {horarios.map((h) => (
                  <label key={h} className="cursor-pointer">
                    <input type="radio" name="horario" value={h} required className="peer sr-only" />
                    <span className="block rounded-xl border-2 border-borda px-4 py-3 text-lg font-bold peer-checked:border-azul-escuro peer-checked:bg-azul-escuro peer-checked:text-white peer-focus-visible:ring-4 peer-focus-visible:ring-[var(--foco)]">
                      {hora(h)}
                    </span>
                  </label>
                ))}
              </div>
            </fieldset>
          ))}
        </FormPaciente>
      )}
    </div>
  );
}
