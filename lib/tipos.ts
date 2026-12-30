export type StatusConsulta =
  | "agendada"
  | "realizada"
  | "falta"
  | "falta_justificada"
  | "cancelada_paciente"
  | "cancelada_profissional";

export type StatusPagamento = "pendente" | "pago" | "isento" | "nao_cobrado";

export interface Profissional {
  id: number;
  nome: string;
  crp: string;
  cpf: string;
  telefone: string;
  email: string;
  cidade: string;
  endereco: string;
  duracao_min: number;
  intervalo_min: number;
  antecedencia_horas: number;
  foto_url: string | null;
  foto_descricao: string;
  sobre: string;
  metodologia: string;
}

export interface Paciente {
  id: string;
  user_id: string | null;
  nome: string;
  nome_social: string;
  pronomes: string;
  email: string;
  telefone: string;
  cpf: string;
  data_nascimento: string | null;
  contato_emergencia: string;
  valor_sessao: number | null;
  ativo: boolean;
  precisa_legenda: boolean;
  prefere_chat: boolean;
  usa_libras: boolean;
  baixa_visao: boolean;
  ler_mensagens_em_voz: boolean;
  outras_necessidades: string;
  criado_em: string;
}

export interface Consulta {
  id: string;
  paciente_id: string;
  inicio: string;
  fim: string;
  status: StatusConsulta;
  valor: number;
  pagamento_status: StatusPagamento;
  forma_pagamento: string;
  pago_em: string | null;
  recibo_numero: number | null;
  paciente_entrou_em: string | null;
  profissional_entrou_em: string | null;
  cancelada_em: string | null;
  motivo_cancelamento: string;
  vezes_reagendada: number;
  observacao: string;
  criado_em: string;
}

export type ConsultaComPaciente = Consulta & {
  pacientes: Pick<Paciente, "id" | "nome" | "nome_social" | "telefone" | "precisa_legenda" | "usa_libras" | "prefere_chat"> | null;
};

export const ROTULO_STATUS: Record<StatusConsulta, string> = {
  agendada: "Agendada",
  realizada: "Realizada",
  falta: "Falta não justificada",
  falta_justificada: "Falta justificada",
  cancelada_paciente: "Desmarcada pelo paciente",
  cancelada_profissional: "Desmarcada pelo psicólogo",
};

export const ROTULO_PAGAMENTO: Record<StatusPagamento, string> = {
  pendente: "A pagar",
  pago: "Pago",
  isento: "Sem cobrança",
  nao_cobrado: "Não cobrado",
};

export function nomeExibicao(p: { nome: string; nome_social?: string | null } | null | undefined) {
  if (!p) return "—";
  return p.nome_social?.trim() ? p.nome_social : p.nome;
}
