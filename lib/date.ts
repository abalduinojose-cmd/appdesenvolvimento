import { format } from "date-fns";
import { ptBR } from "date-fns/locale";
import { formatInTimeZone } from "date-fns-tz";

/** O dia do check-in é sempre resolvido neste fuso antes de virar string. */
export const FUSO = "America/Sao_Paulo";

/** Data pura no formato YYYY-MM-DD. Nunca timestamp. */
export type ISODate = string;

export function hojeISO(agora: Date = new Date()): ISODate {
  return formatInTimeZone(agora, FUSO, "yyyy-MM-dd");
}

/**
 * Âncora local à meia-noite. Toda a aritmética de datas do app roda em cima
 * disso, então o ida e volta ISO -> Date -> ISO não muda de dia em fuso nenhum.
 */
export function paraData(iso: ISODate): Date {
  const [ano, mes, dia] = iso.split("-").map(Number);
  return new Date(ano, mes - 1, dia);
}

export function paraISO(data: Date): ISODate {
  return format(data, "yyyy-MM-dd");
}

export function ehISODate(valor: string): boolean {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(valor)) return false;
  return !Number.isNaN(paraData(valor).getTime());
}

export function formatarDiaCurto(iso: ISODate): string {
  return format(paraData(iso), "d 'de' MMM", { locale: ptBR });
}

export function formatarDiaLongo(iso: ISODate): string {
  return format(paraData(iso), "EEEE, d 'de' MMMM", { locale: ptBR });
}

export function formatarMesCurto(iso: ISODate): string {
  return format(paraData(iso), "MMM/yy", { locale: ptBR });
}

export function nomeDoDiaDaSemana(iso: ISODate): string {
  return format(paraData(iso), "EEEE", { locale: ptBR });
}

export function nomeDoMesCurto(iso: ISODate): string {
  return format(paraData(iso), "MMM", { locale: ptBR });
}
