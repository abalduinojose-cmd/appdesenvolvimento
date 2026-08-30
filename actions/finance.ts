/**
 * Mutações do app. Não são mais server actions: o site é estático, então elas
 * rodam no navegador e falam direto com o Postgres. Quem chama recarrega os
 * dados depois, no lugar do antigo revalidatePath.
 */
import { z, type ZodError } from "zod";

import { repositorio } from "@/lib/data";
import { mensagemDoErro } from "@/lib/data/erros";
import type { FinanceEntry } from "@/lib/data/types";
import { categoriaSchema } from "@/lib/schemas/goals";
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
    return { ok: true };
  } catch {
    return { ok: false, erro: "Não consegui excluir o lançamento." };
  }
}

export async function editarLancamento(
  id: unknown,
  dados: unknown,
): Promise<ResultadoDoLancamento> {
  const identificador = z.uuid().safeParse(id);
  if (!identificador.success) {
    return { ok: false, erro: "Lançamento inválido." };
  }

  const analise = lancamentoSchema.safeParse(dados);
  if (!analise.success) {
    return { ok: false, erro: primeiraMensagem(analise.error) };
  }

  try {
    const lancamento = await repositorio().atualizarLancamento(
      identificador.data,
      analise.data,
    );
    return { ok: true, lancamento };
  } catch (erro) {
    return {
      ok: false,
      erro: mensagemDoErro(erro, "Não consegui salvar o lançamento."),
    };
  }
}

export async function salvarCategoria(
  dados: unknown,
): Promise<ResultadoSimples> {
  const analise = z
    .object({ id: z.uuid().nullable() })
    .extend(categoriaSchema.shape)
    .safeParse(dados);
  if (!analise.success) {
    return { ok: false, erro: primeiraMensagem(analise.error) };
  }

  const { id, ...categoria } = analise.data;

  try {
    if (id) await repositorio().atualizarCategoria(id, categoria);
    else await repositorio().criarCategoria(categoria);
    return { ok: true };
  } catch (erro) {
    return {
      ok: false,
      erro: mensagemDoErro(erro, "Não consegui salvar a categoria."),
    };
  }
}

export async function excluirCategoria(id: unknown): Promise<ResultadoSimples> {
  const analise = z.uuid().safeParse(id);
  if (!analise.success) return { ok: false, erro: "Categoria inválida." };

  try {
    await repositorio().removerCategoria(analise.data);
    return { ok: true };
  } catch (erro) {
    return {
      ok: false,
      erro: mensagemDoErro(erro, "Não consegui excluir a categoria."),
    };
  }
}
