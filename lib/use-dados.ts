"use client";

import { useCallback, useEffect, useState } from "react";

import { mensagemDoErro } from "@/lib/data/erros";

export type EstadoDosDados<T> = {
  dados: T | null;
  erro: string | null;
  carregando: boolean;
  recarregar: () => Promise<void>;
};

/**
 * Busca dados no navegador. Substitui o que antes era leitura em Server
 * Component: sem servidor, quem busca é a tela, e quem grava chama recarregar.
 */
export function useDados<T>(carregar: () => Promise<T>): EstadoDosDados<T> {
  const [dados, setDados] = useState<T | null>(null);
  const [erro, setErro] = useState<string | null>(null);
  const [carregando, setCarregando] = useState(true);

  const recarregar = useCallback(async () => {
    setCarregando(true);
    try {
      setDados(await carregar());
      setErro(null);
    } catch (falha) {
      setErro(mensagemDoErro(falha, "Não consegui falar com o banco."));
    } finally {
      setCarregando(false);
    }
  }, [carregar]);

  useEffect(() => {
    void recarregar();
  }, [recarregar]);

  return { dados, erro, carregando, recarregar };
}
