import { ROTULO_PAGAMENTO, ROTULO_STATUS, type StatusConsulta, type StatusPagamento } from "@/lib/tipos";

const COR_STATUS: Record<StatusConsulta, string> = {
  agendada: "selo-azul",
  realizada: "selo-verde",
  falta: "selo-vermelho",
  falta_justificada: "selo-amarelo",
  cancelada_paciente: "selo-cinza",
  cancelada_profissional: "selo-cinza",
};

const COR_PAGAMENTO: Record<StatusPagamento, string> = {
  pendente: "selo-amarelo",
  pago: "selo-verde",
  isento: "selo-cinza",
  nao_cobrado: "selo-cinza",
};

export function SeloStatus({ status }: { status: StatusConsulta }) {
  return <span className={COR_STATUS[status]}>{ROTULO_STATUS[status]}</span>;
}

export function SeloPagamento({ status }: { status: StatusPagamento }) {
  return <span className={COR_PAGAMENTO[status]}>{ROTULO_PAGAMENTO[status]}</span>;
}

export function SelosAcessibilidade({
  p,
}: {
  p: { precisa_legenda?: boolean; usa_libras?: boolean; prefere_chat?: boolean; baixa_visao?: boolean } | null;
}) {
  if (!p) return null;
  const itens = [
    p.precisa_legenda && "Legenda",
    p.usa_libras && "Libras",
    p.prefere_chat && "Chat",
    p.baixa_visao && "Baixa visão",
  ].filter(Boolean) as string[];
  if (!itens.length) return null;
  return (
    <span className="inline-flex flex-wrap gap-1" aria-label={`Acessibilidade: ${itens.join(", ")}`}>
      {itens.map((i) => (
        <span key={i} className="selo-rosa !px-2 !py-0.5 !text-xs" aria-hidden="true">{i}</span>
      ))}
    </span>
  );
}
