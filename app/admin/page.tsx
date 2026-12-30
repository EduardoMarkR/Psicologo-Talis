import type { Metadata } from "next";
import Link from "next/link";
import LinhaConsulta from "@/components/LinhaConsulta";
import { exigirAdmin } from "@/lib/auth";
import { deDataEHora, diaIso, moeda, somarDias } from "@/lib/datas";
import type { ConsultaComPaciente } from "@/lib/tipos";

export const metadata: Metadata = { title: "Painel" };

const SELECT_CONSULTA = "*, pacientes(id, nome, nome_social, telefone, precisa_legenda, usa_libras, prefere_chat)";

export default async function Painel() {
  const { supabase } = await exigirAdmin();
  const hoje = diaIso(new Date());
  const inicioHoje = deDataEHora(hoje, "00:00").toISOString();
  const fimHoje = deDataEHora(somarDias(hoje, 1), "00:00").toISOString();
  const em7dias = deDataEHora(somarDias(hoje, 8), "00:00").toISOString();
  const inicioMes = deDataEHora(`${hoje.slice(0, 8)}01`, "00:00").toISOString();

  const [hojeRes, semanaRes, pendRes, faltasRes, pacRes, cfgRes, dispRes] = await Promise.all([
    supabase.from("consultas").select(SELECT_CONSULTA).gte("inicio", inicioHoje).lt("inicio", fimHoje)
      .not("status", "in", "(cancelada_paciente,cancelada_profissional)").order("inicio"),
    supabase.from("consultas").select("id", { count: "exact", head: true }).eq("status", "agendada").gte("inicio", fimHoje).lt("inicio", em7dias),
    supabase.from("consultas").select("valor").eq("pagamento_status", "pendente").in("status", ["realizada", "falta"]),
    supabase.from("consultas").select("id", { count: "exact", head: true }).eq("status", "falta").gte("inicio", inicioMes),
    supabase.from("pacientes").select("id", { count: "exact", head: true }).eq("ativo", true),
    supabase.from("profissional").select("crp, nome").eq("id", 1).single(),
    supabase.from("disponibilidade").select("id", { count: "exact", head: true }),
  ]);

  const consultasHoje = (hojeRes.data ?? []) as ConsultaComPaciente[];
  const aReceber = (pendRes.data ?? []).reduce((s, c) => s + Number(c.valor), 0);
  const precisamApoio = consultasHoje.filter(
    (c, i, todas) =>
      (c.pacientes?.precisa_legenda || c.pacientes?.usa_libras) &&
      todas.findIndex((x) => x.pacientes?.id === c.pacientes?.id) === i,
  );

  const numeros = [
    { rotulo: "Sessões hoje", valor: String(consultasHoje.length), href: "/admin/agenda" },
    { rotulo: "Próximos 7 dias", valor: String(semanaRes.count ?? 0), href: "/admin/agenda" },
    { rotulo: "A receber", valor: moeda(aReceber), href: "/admin/financeiro" },
    { rotulo: "Faltas no mês", valor: String(faltasRes.count ?? 0), href: "/admin/financeiro" },
    { rotulo: "Pacientes ativos", valor: String(pacRes.count ?? 0), href: "/admin/pacientes" },
  ];

  return (
    <div className="space-y-8">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="titulo-pagina">Olá, {cfgRes.data?.nome || "Talis"}!</h1>
          <p className="text-texto-suave">Resumo do consultório hoje.</p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Link href="/admin/agenda#nova" className="btn-primario">Agendar consulta</Link>
          <Link href="/admin/pacientes/novo" className="btn-contorno">Novo paciente</Link>
        </div>
      </div>

      {(!cfgRes.data?.crp || !dispRes.count) && (
        <div className="aviso-alerta">
          <p className="font-bold">Complete a configuração</p>
          <p>
            {!cfgRes.data?.crp && "Cadastre seu CRP e CPF (aparecem nos recibos). "}
            {!dispRes.count && "Cadastre seus horários de atendimento (os pacientes só reagendam nesses horários). "}
            <Link href="/admin/configuracoes" className="font-bold underline">Ir para Configurações</Link>
          </p>
        </div>
      )}

      <ul className="grid grid-cols-2 gap-3 md:grid-cols-5">
        {numeros.map((n) => (
          <li key={n.rotulo}>
            <Link href={n.href} className="cartao block hover:border-azul-escuro">
              <span className="block text-sm text-texto-suave">{n.rotulo}</span>
              <span className="block text-2xl font-bold">{n.valor}</span>
            </Link>
          </li>
        ))}
      </ul>

      {precisamApoio.length > 0 && (
        <div className="aviso-info">
          <p className="font-bold">Acessibilidade nas sessões de hoje</p>
          <ul className="mt-1 list-disc pl-5">
            {precisamApoio.map((c) => (
              <li key={c.id}>
                {c.pacientes?.nome_social || c.pacientes?.nome}:{" "}
                {[c.pacientes?.precisa_legenda && "ative a legenda da sua fala", c.pacientes?.usa_libras && "usa Libras"]
                  .filter(Boolean)
                  .join(" · ")}
              </li>
            ))}
          </ul>
        </div>
      )}

      <section className="cartao" aria-labelledby="hoje">
        <h2 id="hoje" className="text-xl font-bold">Sessões de hoje</h2>
        {consultasHoje.length ? (
          <ul className="divide-y divide-borda">{consultasHoje.map((c) => <LinhaConsulta key={c.id} c={c} />)}</ul>
        ) : (
          <p className="mt-2 text-texto-suave">Nenhuma sessão hoje.</p>
        )}
      </section>
    </div>
  );
}
