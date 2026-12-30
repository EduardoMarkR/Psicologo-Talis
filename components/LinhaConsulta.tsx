import Link from "next/link";
import { hora, salaAberta } from "@/lib/datas";
import { nomeExibicao, type ConsultaComPaciente } from "@/lib/tipos";
import { linkWhatsApp } from "@/lib/whatsapp";
import { dataHoraPorExtenso } from "@/lib/datas";
import { SeloPagamento, SeloStatus, SelosAcessibilidade } from "./Selos";

/** Uma consulta na lista do admin (agenda e painel). */
export default function LinhaConsulta({ c }: { c: ConsultaComPaciente }) {
  const p = c.pacientes;
  const lembrete = linkWhatsApp(
    p?.telefone,
    `Olá, ${nomeExibicao(p)}! Lembrete da sua sessão: ${dataHoraPorExtenso(c.inicio)}. ` +
      `Para entrar, acesse sua área no site e clique em "Entrar na sessão".`,
  );
  const aberta = c.status === "agendada" && salaAberta(c.inicio, c.fim);

  return (
    <li className="flex flex-wrap items-center gap-x-4 gap-y-2 py-3">
      <span className="w-28 shrink-0 text-lg font-bold">
        {hora(c.inicio)}–{hora(c.fim)}
      </span>
      <span className="min-w-48 flex-1">
        <Link href={`/admin/consultas/${c.id}`} className="font-bold text-azul-escuro hover:underline">
          {nomeExibicao(p)}
        </Link>{" "}
        <SelosAcessibilidade p={p} />
      </span>
      <span className="flex flex-wrap gap-2">
        <SeloStatus status={c.status} />
        {c.status !== "agendada" && <SeloPagamento status={c.pagamento_status} />}
      </span>
      <span className="flex flex-wrap gap-2">
        {aberta && (
          <Link href={`/sala/${c.id}`} className="btn-secundario btn-pequeno">Entrar na sala</Link>
        )}
        {c.status === "agendada" && lembrete && (
          <a href={lembrete} target="_blank" rel="noopener noreferrer" className="btn-contorno btn-pequeno">
            Lembrete no WhatsApp
          </a>
        )}
        <Link href={`/admin/consultas/${c.id}`} className="btn-contorno btn-pequeno">Detalhes</Link>
      </span>
    </li>
  );
}
