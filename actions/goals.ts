"use server";

import { revalidatePath } from "next/cache";
import { z, type ZodError } from "zod";

import { repositorio } from "@/lib/data";
import { mensagemDoErro } from "@/lib/data/erros";
import {
  areaSchema,
  habitoSchema,
  metaSchema,
  statusDeMetaSchema,
} from "@/lib/schemas/goals";

export type Resultado = { ok: true } | { ok: false; erro: string };

function primeiraMensagem(erro: ZodError): string {
  return erro.issues[0]?.message ?? "Não consegui validar os dados.";
}

/** Tudo que muda uma meta ou hábito muda também o que as outras telas leem. */
function revalidarTudo(): void {
  revalidatePath("/goals");
  revalidatePath("/today");
  revalidatePath("/");
  revalidatePath("/history");
}

const comId = z.object({ id: z.uuid().nullable() });

export async function salvarArea(dados: unknown): Promise<Resultado> {
  const analise = comId.extend(areaSchema.shape).safeParse(dados);
  if (!analise.success)
    return { ok: false, erro: primeiraMensagem(analise.error) };

  const { id, ...area } = analise.data;

  try {
    if (id) await repositorio().atualizarArea(id, area);
    else await repositorio().criarArea(area);
    revalidarTudo();
    return { ok: true };
  } catch (erro) {
    return {
      ok: false,
      erro: mensagemDoErro(erro, "Não consegui salvar a área."),
    };
  }
}

export async function excluirArea(id: unknown): Promise<Resultado> {
  const analise = z.uuid().safeParse(id);
  if (!analise.success) return { ok: false, erro: "Área inválida." };

  try {
    await repositorio().removerArea(analise.data);
    revalidarTudo();
    return { ok: true };
  } catch (erro) {
    return {
      ok: false,
      erro: mensagemDoErro(erro, "Não consegui excluir a área."),
    };
  }
}

export async function salvarMeta(dados: unknown): Promise<Resultado> {
  const analise = z
    .object({ id: z.uuid().nullable() })
    .and(metaSchema)
    .safeParse(dados);
  if (!analise.success)
    return { ok: false, erro: primeiraMensagem(analise.error) };

  const { id, ...meta } = analise.data;

  try {
    if (id) await repositorio().atualizarMeta(id, meta);
    else await repositorio().criarMeta(meta);
    revalidarTudo();
    return { ok: true };
  } catch (erro) {
    return {
      ok: false,
      erro: mensagemDoErro(erro, "Não consegui salvar a meta."),
    };
  }
}

export async function definirStatusDaMeta(
  id: unknown,
  status: unknown,
): Promise<Resultado> {
  const analise = z
    .object({ id: z.uuid(), status: statusDeMetaSchema })
    .safeParse({ id, status });
  if (!analise.success) return { ok: false, erro: "Meta inválida." };

  try {
    await repositorio().definirStatusDaMeta(
      analise.data.id,
      analise.data.status,
    );
    revalidarTudo();
    return { ok: true };
  } catch (erro) {
    return {
      ok: false,
      erro: mensagemDoErro(erro, "Não consegui mudar a meta."),
    };
  }
}

export async function excluirMeta(id: unknown): Promise<Resultado> {
  const analise = z.uuid().safeParse(id);
  if (!analise.success) return { ok: false, erro: "Meta inválida." };

  try {
    await repositorio().removerMeta(analise.data);
    revalidarTudo();
    return { ok: true };
  } catch (erro) {
    return {
      ok: false,
      erro: mensagemDoErro(erro, "Não consegui excluir a meta."),
    };
  }
}

export async function salvarHabito(dados: unknown): Promise<Resultado> {
  const analise = z
    .object({ id: z.uuid().nullable() })
    .and(habitoSchema)
    .safeParse(dados);
  if (!analise.success)
    return { ok: false, erro: primeiraMensagem(analise.error) };

  const { id, ...habito } = analise.data;

  try {
    if (id) await repositorio().atualizarHabito(id, habito);
    else await repositorio().criarHabito(habito);
    revalidarTudo();
    return { ok: true };
  } catch (erro) {
    return {
      ok: false,
      erro: mensagemDoErro(erro, "Não consegui salvar o hábito."),
    };
  }
}

export async function definirAtividadeDoHabito(
  id: unknown,
  ativo: unknown,
): Promise<Resultado> {
  const analise = z
    .object({ id: z.uuid(), ativo: z.boolean() })
    .safeParse({ id, ativo });
  if (!analise.success) return { ok: false, erro: "Hábito inválido." };

  try {
    await repositorio().definirAtividadeDoHabito(
      analise.data.id,
      analise.data.ativo,
    );
    revalidarTudo();
    return { ok: true };
  } catch (erro) {
    return {
      ok: false,
      erro: mensagemDoErro(erro, "Não consegui mudar o hábito."),
    };
  }
}

export async function excluirHabito(id: unknown): Promise<Resultado> {
  const analise = z.uuid().safeParse(id);
  if (!analise.success) return { ok: false, erro: "Hábito inválido." };

  try {
    await repositorio().removerHabito(analise.data);
    revalidarTudo();
    return { ok: true };
  } catch (erro) {
    return {
      ok: false,
      erro: mensagemDoErro(erro, "Não consegui excluir o hábito."),
    };
  }
}
