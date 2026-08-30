"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { Plus, Trash2 } from "lucide-react";
import { useOptimistic, useState, useTransition } from "react";
import { useForm } from "react-hook-form";

import { adicionarLancamento, excluirLancamento } from "@/actions/finance";
import type { FinanceCategory, FinanceEntry } from "@/lib/data/types";
import type { ISODate } from "@/lib/date";
import { paraCentavos, somarCentavos } from "@/lib/domain/money";
import { formatarReais, lerValorEmReais } from "@/lib/format";
import {
  formularioDeLancamentoSchema,
  type ValoresDoLancamento,
} from "@/lib/schemas/finance";
import { cn } from "@/lib/utils";

type Acao =
  { tipo: "adicionar"; item: FinanceEntry } | { tipo: "remover"; id: string };

export function FinanceiroRapido({
  data,
  categorias,
  lancamentos,
  aoMudar,
}: {
  data: ISODate;
  categorias: FinanceCategory[];
  lancamentos: FinanceEntry[];
  aoMudar: () => Promise<void>;
}) {
  const [erro, setErro] = useState<string | null>(null);
  const [pendente, iniciar] = useTransition();

  const [otimistas, aplicar] = useOptimistic(
    lancamentos,
    (estado: FinanceEntry[], acao: Acao) =>
      acao.tipo === "adicionar"
        ? [...estado, acao.item]
        : estado.filter((lancamento) => lancamento.id !== acao.id),
  );

  const primeiraDespesa = categorias.find((c) => c.kind === "expense");

  const { register, handleSubmit, watch, setValue, reset, formState } =
    useForm<ValoresDoLancamento>({
      resolver: zodResolver(formularioDeLancamentoSchema),
      defaultValues: {
        kind: "expense",
        valor: "",
        category_id: primeiraDespesa?.id ?? "",
        description: "",
      },
    });

  const tipo = watch("kind");
  const categoriasDoTipo = categorias.filter(
    (categoria) => categoria.kind === tipo,
  );
  const nomeDaCategoria = new Map(categorias.map((c) => [c.id, c.name]));

  function trocarTipo(novo: "income" | "expense") {
    setValue("kind", novo);
    const primeira = categorias.find((categoria) => categoria.kind === novo);
    setValue("category_id", primeira?.id ?? "");
  }

  function adicionar(valores: ValoresDoLancamento) {
    const valor = lerValorEmReais(valores.valor);
    if (valor === null) return;

    setErro(null);
    const descricao = valores.description.trim() || null;

    iniciar(async () => {
      aplicar({
        tipo: "adicionar",
        item: {
          id: `provisorio-${Date.now()}`,
          user_id: "",
          entry_date: data,
          kind: valores.kind,
          amount: valor,
          category_id: valores.category_id,
          description: descricao,
          created_at: "",
          updated_at: "",
        },
      });

      const resultado = await adicionarLancamento({
        entry_date: data,
        kind: valores.kind,
        amount: valor,
        category_id: valores.category_id,
        description: descricao,
      });

      if (!resultado.ok) {
        setErro(resultado.erro);
        return;
      }

      reset({
        kind: valores.kind,
        valor: "",
        category_id: valores.category_id,
        description: "",
      });

      // o otimista só sobrevive enquanto a transição corre: releia antes do fim
      await aoMudar();
    });
  }

  function remover(id: string) {
    setErro(null);
    iniciar(async () => {
      aplicar({ tipo: "remover", id });
      const resultado = await excluirLancamento(id);
      if (!resultado.ok) {
        setErro(resultado.erro);
        return;
      }
      await aoMudar();
    });
  }

  const receita = somarCentavos(
    otimistas
      .filter((lancamento) => lancamento.kind === "income")
      .map((lancamento) => paraCentavos(lancamento.amount)),
  );
  const despesa = somarCentavos(
    otimistas
      .filter((lancamento) => lancamento.kind === "expense")
      .map((lancamento) => paraCentavos(lancamento.amount)),
  );
  const saldo = receita - despesa;

  const mensagem =
    erro ??
    formState.errors.valor?.message ??
    formState.errors.category_id?.message ??
    formState.errors.description?.message;

  return (
    <section className="rounded-xl border border-border bg-card p-4">
      <h2 className="font-heading text-sm font-semibold">Financeiro do dia</h2>
      <p className="mt-0.5 text-xs text-muted-foreground">
        Cada lançamento é salvo na hora, sem esperar o botão do fim.
      </p>

      <div
        className="mt-3 space-y-2"
        onKeyDown={(evento) => {
          // dentro do formulário do dia, Enter aqui lança em vez de salvar tudo
          if (evento.key === "Enter") {
            evento.preventDefault();
            void handleSubmit(adicionar)();
          }
        }}
      >
        <div className="grid grid-cols-2 gap-2">
          {(["expense", "income"] as const).map((opcao) => (
            <button
              key={opcao}
              type="button"
              aria-pressed={tipo === opcao}
              onClick={() => trocarTipo(opcao)}
              className={cn(
                "h-10 rounded-lg border text-sm font-medium transition-colors",
                tipo === opcao
                  ? opcao === "income"
                    ? "border-success bg-success-soft text-success"
                    : "border-danger bg-danger-soft text-danger"
                  : "border-border bg-secondary/40 text-muted-foreground hover:text-foreground",
              )}
            >
              {opcao === "income" ? "Entrada" : "Saída"}
            </button>
          ))}
        </div>

        <div className="flex gap-2">
          <input
            {...register("valor")}
            inputMode="decimal"
            placeholder="0,00"
            aria-label="Valor"
            className="h-11 w-32 rounded-lg border border-input bg-secondary/40 px-3 text-base font-medium tabular-nums focus-visible:border-primary focus-visible:outline-none"
          />
          <select
            {...register("category_id")}
            aria-label="Categoria"
            className="h-11 min-w-0 flex-1 rounded-lg border border-input bg-secondary/40 px-2 text-sm focus-visible:border-primary focus-visible:outline-none"
          >
            {categoriasDoTipo.map((categoria) => (
              <option key={categoria.id} value={categoria.id}>
                {categoria.name}
              </option>
            ))}
          </select>
        </div>

        <div className="flex gap-2">
          <input
            {...register("description")}
            placeholder="Descrição (opcional)"
            aria-label="Descrição"
            className="h-11 min-w-0 flex-1 rounded-lg border border-input bg-secondary/40 px-3 text-sm focus-visible:border-primary focus-visible:outline-none"
          />
          <button
            type="button"
            onClick={() => void handleSubmit(adicionar)()}
            disabled={pendente}
            aria-label="Adicionar lançamento"
            className="inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-lg bg-primary font-medium text-primary-foreground transition disabled:opacity-60"
          >
            <Plus className="size-5" />
          </button>
        </div>

        {mensagem && <p className="text-xs text-danger">{mensagem}</p>}
      </div>

      {otimistas.length > 0 ? (
        <>
          <ul className="mt-4 divide-y border-t border-border">
            {otimistas.map((lancamento) => (
              <li
                key={lancamento.id}
                className="flex items-center gap-3 py-2.5 text-sm"
              >
                <span
                  aria-hidden
                  className={cn(
                    "size-1.5 shrink-0 rounded-full",
                    lancamento.kind === "income" ? "bg-success" : "bg-danger",
                  )}
                />
                <span className="min-w-0 flex-1 truncate">
                  {lancamento.description ||
                    nomeDaCategoria.get(lancamento.category_id)}
                  {lancamento.description && (
                    <span className="ml-1.5 text-xs text-muted-foreground">
                      {nomeDaCategoria.get(lancamento.category_id)}
                    </span>
                  )}
                </span>
                <span
                  className={cn(
                    "shrink-0 tabular-nums",
                    lancamento.kind === "income"
                      ? "text-success"
                      : "text-foreground",
                  )}
                >
                  {lancamento.kind === "income" ? "+" : "-"}
                  {formatarReais(paraCentavos(lancamento.amount))}
                </span>
                <button
                  type="button"
                  onClick={() => remover(lancamento.id)}
                  aria-label="Excluir lançamento"
                  className="inline-flex size-9 shrink-0 items-center justify-center rounded-lg text-muted-foreground transition-colors hover:text-danger"
                >
                  <Trash2 className="size-4" />
                </button>
              </li>
            ))}
          </ul>

          <div className="mt-3 flex justify-between text-xs text-muted-foreground tabular-nums">
            <span>
              entrou {formatarReais(receita)} · saiu {formatarReais(despesa)}
            </span>
            <span
              className={cn(
                "font-medium",
                saldo >= 0 ? "text-success" : "text-danger",
              )}
            >
              saldo {formatarReais(saldo)}
            </span>
          </div>
        </>
      ) : (
        <p className="mt-4 text-sm text-muted-foreground">
          Nenhum lançamento neste dia.
        </p>
      )}
    </section>
  );
}
