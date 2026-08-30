"use server";

import { revalidatePath } from "next/cache";
import { z, type ZodError } from "zod";

import { repositorio } from "@/lib/data";
import type { FinanceEntry } from "@/lib/data/types";
import { lancamentoSchema } from "@/lib/schemas/finance";

export type ResultadoDoLancamento =
  { ok: true; lancamento: FinanceEntry } | { ok: false; erro: string };

export type ResultadoSimples = { ok: true } | { ok: false; erro: string };

function primeiraMensagem(erro: ZodError): string {
  return erro.issues[0]?.message ?? "Não consegui validar o lançamento.";
}

export async function adicionarLancamento(
  dados: unknown,
): Promise<ResultadoDoLancamento> {
  const analise = lancamentoSchema.safeParse(dados);
  if (!analise.success) {
    return { ok: false, erro: primeiraMensagem(analise.error) };
  }

  try {
    const lancamento = await repositorio().criarLancamento(analise.data);
    revalidatePath("/today");
    revalidatePath("/");
    revalidatePath("/finance");
    return { ok: true, lancamento };
  } catch {
    return { ok: false, erro: "Não consegui salvar o lançamento." };
  }
}

export async function excluirLancamento(
  id: unknown,
): Promise<ResultadoSimples> {
  const analise = z.uuid().safeParse(id);
  if (!analise.success) {
    return { ok: false, erro: "Lançamento inválido." };
  }

  try {
    await repositorio().removerLancamento(analise.data);
    revalidatePath("/today");
    revalidatePath("/");
    revalidatePath("/finance");
    return { ok: true };
  } catch {
    return { ok: false, erro: "Não consegui excluir o lançamento." };
  }
}
