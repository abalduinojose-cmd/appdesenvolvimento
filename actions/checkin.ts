/**
 * Mutações do app. Não são mais server actions: o site é estático, então elas
 * rodam no navegador e falam direto com o Postgres. Quem chama recarrega os
 * dados depois, no lugar do antigo revalidatePath.
 */
import type { ZodError } from "zod";

import { repositorio } from "@/lib/data";
import { montarResumo, type ResumoDoCheckin } from "@/lib/domain/checkin";
import { somarDias } from "@/lib/domain/week";
import { checkinSchema } from "@/lib/schemas/checkin";

export type ResultadoDoCheckin =
  { ok: true; resumo: ResumoDoCheckin } | { ok: false; erro: string };

/** Janela usada para calcular streak e recorde. */
const DIAS_DE_HISTORICO = 365;

function primeiraMensagem(erro: ZodError): string {
  return erro.issues[0]?.message ?? "Não consegui validar os dados do dia.";
}

export async function salvarCheckin(
  dados: unknown,
): Promise<ResultadoDoCheckin> {
  const analise = checkinSchema.safeParse(dados);
  if (!analise.success) {
    return { ok: false, erro: primeiraMensagem(analise.error) };
  }

  const repo = repositorio();

  try {
    await repo.salvarCheckin(analise.data);
  } catch {
    return { ok: false, erro: "Não consegui salvar o dia. Tente de novo." };
  }

  const data = analise.data.entry_date;
  const desde = somarDias(data, -(DIAS_DE_HISTORICO - 1));

  const [habitos, registros] = await Promise.all([
    repo.habitos(),
    repo.registrosDeHabito({ de: desde, ate: data }),
  ]);

  return {
    ok: true,
    resumo: montarResumo(habitos, registros, { data, desde }),
  };
}
