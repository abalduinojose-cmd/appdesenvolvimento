import type { Goal } from "@/lib/data/types";
import type { ISODate } from "@/lib/date";
import { diferencaEmDias } from "@/lib/domain/week";

export type ProgressoDaMeta = {
  acumulado: number;
  alvo: number;
  /** Acumulado sobre o alvo. Em meta de redução, passar de 1 é ruim. */
  fracao: number;
  atingida: boolean;
  /** Null quando a meta não tem prazo. */
  diasRestantes: number | null;
  /** Onde o acumulado deveria estar a esta altura do prazo. */
  esperado: number | null;
  noRitmo: boolean | null;
  /**
   * Quanto ainda cabe por dia até o prazo. Em meta de aumento é o que falta
   * conquistar; em meta de redução é o que ainda dá para gastar.
   */
  ritmoNecessario: number | null;
};

/**
 * Progresso de uma meta numérica. `direction` inverte o que significa estar
 * bem: em 'increase' o objetivo é chegar ao alvo, em 'decrease' é não passar
 * dele.
 */
export function progressoDaMeta(
  meta: Goal,
  acumulado: number,
  hoje: ISODate,
): ProgressoDaMeta {
  const alvo = meta.target_value ?? 0;
  const reduzir = meta.direction === "decrease";

  const fracao = alvo > 0 ? acumulado / alvo : acumulado > 0 ? 1 : 0;
  const atingida = reduzir ? acumulado <= alvo : acumulado >= alvo;

  if (!meta.due_date) {
    return {
      acumulado,
      alvo,
      fracao,
      atingida,
      diasRestantes: null,
      esperado: null,
      noRitmo: null,
      ritmoNecessario: null,
    };
  }

  const totalDeDias = diferencaEmDias(meta.start_date, meta.due_date) + 1;
  const decorridos = Math.min(
    totalDeDias,
    Math.max(1, diferencaEmDias(meta.start_date, hoje) + 1),
  );
  const diasRestantes = Math.max(0, diferencaEmDias(hoje, meta.due_date));

  const esperado = totalDeDias > 0 ? (alvo * decorridos) / totalDeDias : alvo;

  // em meta de redução, estar abaixo do esperado é estar bem
  const noRitmo = reduzir
    ? acumulado <= esperado
    : acumulado >= alvo || acumulado >= esperado;

  // no último dia não há mais o que diluir: o que falta é o que falta
  const folga = Math.max(0, alvo - acumulado);
  const ritmoNecessario = diasRestantes > 0 ? folga / diasRestantes : folga;

  return {
    acumulado,
    alvo,
    fracao,
    atingida,
    diasRestantes,
    esperado,
    noRitmo,
    ritmoNecessario,
  };
}
