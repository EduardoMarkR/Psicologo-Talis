import type { Metadata } from "next";
import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import BotaoImprimir from "@/components/BotaoImprimir";
import { usuarioAtual } from "@/lib/auth";
import { data, moeda } from "@/lib/datas";
import { valorPorExtenso } from "@/lib/extenso";
import type { Consulta, Paciente, Profissional } from "@/lib/tipos";

export const metadata: Metadata = { title: "Recibo" };

const fmtLongo = new Intl.DateTimeFormat("pt-BR", { timeZone: "America/Sao_Paulo", day: "numeric", month: "long", year: "numeric" });

export default async function Recibo(props: PageProps<"/recibo/[id]">) {
  const { id } = await props.params;
  const u = await usuarioAtual();
  if (!u) redirect("/entrar");

  // As regras do banco garantem que o paciente só abre recibos dele.
  const { data: c } = await u.supabase
    .from("consultas")
    .select("*, pacientes(nome, nome_social, cpf)")
    .eq("id", id)
    .single<Consulta & { pacientes: Pick<Paciente, "nome" | "nome_social" | "cpf"> }>();
  const { data: prof } = await u.supabase.from("profissional").select("*").eq("id", 1).single<Profissional>();
  if (!c || c.pagamento_status !== "pago" || !prof) notFound();

  const p = c.pacientes;
  const referente =
    c.status === "falta"
      ? `sessão de psicoterapia agendada para ${data(c.inicio)} (falta não justificada, conforme combinado de atendimento)`
      : `sessão de psicoterapia online realizada em ${data(c.inicio)}`;

  return (
    <main id="conteudo" className="mx-auto w-full max-w-3xl flex-1 px-4 py-8 print:p-0">
      <div className="mb-6 flex flex-wrap gap-2 print:hidden">
        <Link href={u.papel === "admin" ? "/admin/financeiro" : "/paciente/recibos"} className="btn-contorno">← Voltar</Link>
        <BotaoImprimir />
      </div>

      <article className="cartao space-y-6 p-8 print:border-0 print:shadow-none" aria-labelledby="t-recibo">
        <div className="faixa-trans -mx-8 -mt-8 rounded-t-2xl print:hidden" aria-hidden="true" />
        <header className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <h1 id="t-recibo" className="text-3xl font-bold">RECIBO</h1>
            <p className="text-texto-suave">Nº {String(c.recibo_numero).padStart(5, "0")}</p>
          </div>
          <p className="text-3xl font-bold">{moeda(c.valor)}</p>
        </header>

        <p className="text-lg leading-relaxed">
          Recebi de <strong>{p.nome}</strong>
          {p.nome_social && p.nome_social !== p.nome && <> (nome social: {p.nome_social})</>}
          {p.cpf && <>, CPF {p.cpf}</>}, a importância de <strong>{moeda(c.valor)}</strong> ({valorPorExtenso(Number(c.valor))}),
          referente a {referente}
          {c.forma_pagamento && <>, pago via {c.forma_pagamento}</>}.
        </p>

        <p>{prof.cidade ? `${prof.cidade}, ` : ""}{fmtLongo.format(new Date(c.pago_em ?? c.inicio))}.</p>

        <div className="pt-10">
          <div className="w-72 border-t-2 border-texto pt-2">
            <p className="font-bold">{prof.nome}</p>
            <p>Psicólogo{prof.crp && ` · CRP ${prof.crp}`}</p>
            {prof.cpf && <p>CPF {prof.cpf}</p>}
            {prof.endereco && <p className="text-sm">{prof.endereco}</p>}
          </div>
        </div>
      </article>
    </main>
  );
}
