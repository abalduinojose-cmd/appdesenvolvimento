import {
  addDays,
  differenceInCalendarDays,
  endOfMonth,
  endOfWeek,
  getISOWeek,
  getISOWeekYear,
  startOfMonth,
  startOfWeek,
} from "date-fns";

import { paraData, paraISO, type ISODate } from "@/lib/date";

/** A semana começa na segunda. */
export const INICIO_DA_SEMANA = 1 as const;

/** 0 = domingo ... 6 = sábado, igual ao extract(dow) do Postgres. */
export function diaDaSemana(iso: ISODate): number {
  return paraData(iso).getDay();
}

export function inicioDaSemana(iso: ISODate): ISODate {
  return paraISO(
    startOfWeek(paraData(iso), { weekStartsOn: INICIO_DA_SEMANA }),
  );
}

export function fimDaSemana(iso: ISODate): ISODate {
  return paraISO(endOfWeek(paraData(iso), { weekStartsOn: INICIO_DA_SEMANA }));
}

/** Chave ordenável e estável na virada de ano, ex: "2026-W35". */
export function chaveDaSemana(iso: ISODate): string {
  const data = paraData(iso);
  const semana = String(getISOWeek(data)).padStart(2, "0");
  return `${getISOWeekYear(data)}-W${semana}`;
}

export function inicioDoMes(iso: ISODate): ISODate {
  return paraISO(startOfMonth(paraData(iso)));
}

export function fimDoMes(iso: ISODate): ISODate {
  return paraISO(endOfMonth(paraData(iso)));
}

/** Chave ordenável do mês, ex: "2026-08". */
export function chaveDoMes(iso: ISODate): string {
  return iso.slice(0, 7);
}

export function somarDias(iso: ISODate, dias: number): ISODate {
  return paraISO(addDays(paraData(iso), dias));
}

export function diferencaEmDias(de: ISODate, ate: ISODate): number {
  return differenceInCalendarDays(paraData(ate), paraData(de));
}

export function diasNoIntervalo(de: ISODate, ate: ISODate): ISODate[] {
  const total = diferencaEmDias(de, ate);
  if (total < 0) return [];
  return Array.from({ length: total + 1 }, (_, i) => somarDias(de, i));
}
