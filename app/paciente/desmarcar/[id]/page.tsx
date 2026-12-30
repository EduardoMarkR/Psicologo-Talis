import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import FormPaciente from "@/components/FormPaciente";
import { exigirPaciente } from "@/lib/auth";
import { dataHoraPorExtenso, horasAte } from "@/lib/datas";
import type { Consulta } from "@/lib/tipos";
import { desmarcar } from "../../actions";

export const metadata: Metadata = { title: "Desmarcar consulta" };

export default async function Desmarcar(props: PageProps<"/paciente/desmarcar/[id]">) {
  const { id } = await props.params;
  const { supabase } = await exigirPaciente();
  const [{ data: c }, { data: cfg }] = await Promise.all([
    supabase.from("consultas").select("*").eq("id", id).single<Consulta>(),
    supabase.from("profissional").select("antecedencia_horas").eq("id", 1).single(),
  ]);
  if (!c) notFound();
  const limite = cfg?.antecedencia_horas ?? 24;
  const pode = c.status === "agendada" && horasAte(c.inicio) >= limite;

  return (
    <div className="space-y-6">
      <Link href="/paciente" className="font-bold text-azul-escuro underline">← Voltar</Link>
      <h1 className="titulo-pagina">Desmarcar consulta</h1>
      <p className="cartao text-xl font-bold capitalize">{dataHoraPorExtenso(c.inicio)}</p>

      {pode ? (
        <div className="cartao">
          <p>Ao desmarcar com mais de {limite} horas de antecedência, <strong>não há cobrança</strong>.</p>
          <p className="mt-1">Prefere só mudar o dia? <Link href={`/paciente/reagendar/${c.id}`} className="font-bold text-azul-escuro underline">Mudar horário</Link></p>
          <FormPaciente acao={desmarcar.bind(null, c.id)} botao="Sim, desmarcar consulta" botaoClasse="btn-perigo">
            <div>
              <label htmlFor="motivo" className="rotulo">Motivo (opcional)</label>
              <textarea id="motivo" name="motivo" rows={3} maxLength={500} className="campo" />
            </div>
          </FormPaciente>
        </div>
      ) : (
        <p className="aviso-erro">
          Esta consulta não pode mais ser desmarcada: faltam menos de {limite} horas ou ela já aconteceu.
          Se você não entrar na sessão, ela conta como falta e será cobrada.
        </p>
      )}
    </div>
  );
}
