// Todas as datas são mostradas no horário de Brasília.
// O Brasil não tem horário de verão desde 2019, então o fuso é sempre -03:00.
export const FUSO = "America/Sao_Paulo";
const OFFSET = "-03:00";

const fmtDataHora = new Intl.DateTimeFormat("pt-BR", {
  timeZone: FUSO,
  weekday: "long",
  day: "2-digit",
  month: "long",
  hour: "2-digit",
  minute: "2-digit",
});
const fmtData = new Intl.DateTimeFormat("pt-BR", { timeZone: FUSO, day: "2-digit", month: "2-digit", year: "numeric" });
const fmtDataCurta = new Intl.DateTimeFormat("pt-BR", { timeZone: FUSO, weekday: "short", day: "2-digit", month: "2-digit" });
const fmtHora = new Intl.DateTimeFormat("pt-BR", { timeZone: FUSO, hour: "2-digit", minute: "2-digit" });
const fmtIso = new Intl.DateTimeFormat("en-CA", { timeZone: FUSO, year: "numeric", month: "2-digit", day: "2-digit" });

/** Só a primeira letra maiúscula: "Quarta-feira, 30 de dezembro" */
export const maiuscula = (t: string) => t.charAt(0).toUpperCase() + t.slice(1);

export const dataHoraPorExtenso = (iso: string) => maiuscula(fmtDataHora.format(new Date(iso)));
export const data = (iso: string) => fmtData.format(new Date(iso));
export const dataCurta = (iso: string) => maiuscula(fmtDataCurta.format(new Date(iso)));
const fmtDiaSemana = new Intl.DateTimeFormat("pt-BR", { timeZone: FUSO, weekday: "long", day: "2-digit", month: "long" });
/** "Segunda-feira, 04 de janeiro" */
export const diaPorExtenso = (d: Date | string) => maiuscula(fmtDiaSemana.format(typeof d === "string" ? new Date(d) : d));
export const hora = (iso: string) => fmtHora.format(new Date(iso));

/** "2026-12-30" (dia no fuso de Brasília) */
export const diaIso = (d: Date | string) => fmtIso.format(typeof d === "string" ? new Date(d) : d);

/** Junta "2026-12-30" + "14:00" no horário de Brasília e devolve um Date. */
export function deDataEHora(dia: string, horaMin: string) {
  return new Date(`${dia}T${horaMin}:00${OFFSET}`);
}

export function somarDias(dia: string, n: number) {
  const d = new Date(`${dia}T12:00:00${OFFSET}`);
  d.setUTCDate(d.getUTCDate() + n);
  return diaIso(d);
}

/** Segunda-feira da semana do dia informado. */
export function inicioDaSemana(dia: string) {
  const d = new Date(`${dia}T12:00:00${OFFSET}`);
  const semana = d.getUTCDay(); // 0 = domingo
  return somarDias(dia, semana === 0 ? -6 : 1 - semana);
}

export const moeda = (v: number | null | undefined) =>
  (v ?? 0).toLocaleString("pt-BR", { style: "currency", currency: "BRL" });

export const DIAS_SEMANA = ["Domingo", "Segunda", "Terça", "Quarta", "Quinta", "Sexta", "Sábado"];

/** Horas que faltam até a consulta (negativo se já passou). */
export const horasAte = (iso: string) => (new Date(iso).getTime() - Date.now()) / 3_600_000;

/** A sala abre 15 min antes e fecha no fim da sessão. */
export function salaAberta(inicio: string, fim: string) {
  const agora = Date.now();
  return agora >= new Date(inicio).getTime() - 15 * 60_000 && agora <= new Date(fim).getTime();
}
