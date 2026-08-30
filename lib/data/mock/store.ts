import { promises as fs } from "node:fs";
import path from "node:path";

import {
  gerarBancoLocal,
  VERSAO_DA_BASE,
  type BancoLocal,
} from "@/lib/data/mock/seed";

/**
 * Base local em arquivo, usada enquanto o Supabase não entra. Fica fora do git
 * e é recriada a partir da semente quando não existe ou muda de versão.
 */
const PASTA = path.join(process.cwd(), ".data");
const ARQUIVO = path.join(PASTA, "db.json");

let emMemoria: BancoLocal | null = null;
let fila: Promise<unknown> = Promise.resolve();

/** Serializa as escritas para dois saves simultâneos não se sobrescreverem. */
function emSerie<T>(tarefa: () => Promise<T>): Promise<T> {
  const proxima = fila.then(tarefa, tarefa);
  fila = proxima.catch(() => undefined);
  return proxima;
}

async function gravar(banco: BancoLocal): Promise<void> {
  await fs.mkdir(PASTA, { recursive: true });
  await fs.writeFile(ARQUIVO, JSON.stringify(banco), "utf8");
}

export async function carregarBanco(): Promise<BancoLocal> {
  if (emMemoria) return emMemoria;

  return emSerie(async () => {
    if (emMemoria) return emMemoria;

    try {
      const bruto = await fs.readFile(ARQUIVO, "utf8");
      const banco = JSON.parse(bruto) as BancoLocal;
      if (banco.versao === VERSAO_DA_BASE) {
        emMemoria = banco;
        return banco;
      }
    } catch {
      // sem arquivo ainda: cai na semente
    }

    // COM_HISTORICO=1 semeia um ano de dados falsos para ver as telas cheias
    const banco = gerarBancoLocal(undefined, {
      comHistorico: process.env.COM_HISTORICO === "1",
    });
    await gravar(banco);
    emMemoria = banco;
    return banco;
  });
}

export async function alterarBanco<T>(
  mutacao: (banco: BancoLocal) => T | Promise<T>,
): Promise<T> {
  const banco = await carregarBanco();
  return emSerie(async () => {
    const resultado = await mutacao(banco);
    emMemoria = banco;
    await gravar(banco);
    return resultado;
  });
}
