"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { Download, Pencil, Plus, Trash2 } from "lucide-react";
import { useMemo, useState, useTransition } from "react";
import { useForm } from "react-hook-form";

import {
  adicionarLancamento,
  editarLancamento,
  excluirLancamento,
} from "@/actions/finance";
import { Secao } from "@/components/common/section";
import { Campo, CLASSE_DE_SELECT } from "@/components/goals/campos";
import { ConfirmarExclusao } from "@/components/goals/confirmar";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import type { FinanceCategory, FinanceEntry } from "@/lib/data/types";
import { formatarDiaCurto, hojeISO, type ISODate } from "@/lib/date";
import { paraCentavos, somarCentavos } from "@/lib/domain/money";
import { formatarNumero, formatarReais, lerValorEmReais } from "@/lib/format";
import {
  formularioDeLancamentoSchema,
  type ValoresDoLancamento,
} from "@/lib/schemas/finance";
import { cn } from "@/lib/utils";

type Props = {
  lancamentos: FinanceEntry[];
  categorias: FinanceCategory[];
  intervalo: { de: ISODate; ate: ISODate };
  aoMudar: () => Promise<void>;
};

export function LivroCaixa({
  lancamentos,
  categorias,
  intervalo,
  aoMudar,
}: Props) {
  const [emEdicao, setEmEdicao] = useState<FinanceEntry | null>(null);
  const [criando, setCriando] = useState(false);
  const [paraExcluir, setParaExcluir] = useState<FinanceEntry | null>(null);

  const nomeDaCategoria = useMemo(
    () => new Map(categorias.map((categoria) => [categoria.id, categoria])),
    [categorias],
  );

  const receita = somarCentavos(
    lancamentos
      .filter((item) => item.kind === "income")
      .map((item) => paraCentavos(item.amount)),
  );
  const despesa = somarCentavos(
    lancamentos
      .filter((item) => item.kind === "expense")
      .map((item) => paraCentavos(item.amount)),
  );
  const saldo = receita - despesa;

  function baixarCsv() {
    const linhas = [
      ["data", "tipo", "categoria", "descricao", "valor"].join(";"),
      ...lancamentos.map((item) =>
        [
          item.entry_date,
          item.kind === "income" ? "entrada" : "saida",
          nomeDaCategoria.get(item.category_id)?.name ?? "",
          (item.description ?? "").replace(/;/g, ","),
          item.amount.toFixed(2).replace(".", ","),
        ].join(";"),
      ),
    ];

    // o BOM faz o Excel em pt-BR abrir os acentos certos
    const conteudo = `\ufeff${linhas.join("\r\n")}\r\n`;
    const url = URL.createObjectURL(
      new Blob([conteudo], { type: "text/csv;charset=utf-8" }),
    );

    const link = document.createElement("a");
    link.href = url;
    link.download = `lancamentos-${intervalo.de}-a-${intervalo.ate}.csv`;
    link.click();
    URL.revokeObjectURL(url);
  }

  return (
    <Secao
      titulo="Lançamentos"
      descricao={`${formatarNumero(lancamentos.length)} lançamento(s) de ${formatarDiaCurto(intervalo.de)} a ${formatarDiaCurto(intervalo.ate)}.`}
      acoes={
        <div className="flex gap-2">
          <Button
            variant="outline"
            onClick={baixarCsv}
            disabled={lancamentos.length === 0}
          >
            <Download className="size-4" />
            CSV
          </Button>
          <Button onClick={() => setCriando(true)}>
            <Plus className="size-4" />
            Lançar
          </Button>
        </div>
      }
    >
      {lancamentos.length === 0 ? (
        <p className="py-4 text-sm text-muted-foreground">
          Nenhum lançamento no período e nos filtros escolhidos.
        </p>
      ) : (
        <>
          <ul className="divide-y divide-border">
            {lancamentos.map((item) => {
              const categoria = nomeDaCategoria.get(item.category_id);

              return (
                // duas linhas: em 390px a descrição não cabe ao lado do valor
                <li key={item.id} className="py-2.5 text-sm first:pt-0">
                  <div className="flex items-baseline gap-2">
                    <span className="w-14 shrink-0 text-xs text-muted-foreground tabular-nums">
                      {formatarDiaCurto(item.entry_date)}
                    </span>
                    <span className="min-w-0 flex-1 truncate">
                      {item.description || categoria?.name}
                    </span>
                    <span
                      className={cn(
                        "shrink-0 tabular-nums",
                        item.kind === "income"
                          ? "text-success"
                          : "text-foreground",
                      )}
                    >
                      {item.kind === "income" ? "+" : "-"}
                      {formatarReais(paraCentavos(item.amount))}
                    </span>
                  </div>

                  <div className="mt-0.5 flex items-center gap-2 pl-16">
                    <span
                      aria-hidden
                      className="size-1.5 shrink-0 rounded-full"
                      style={{
                        backgroundColor:
                          categoria?.color ?? "var(--muted-foreground)",
                      }}
                    />
                    <span className="min-w-0 flex-1 truncate text-xs text-muted-foreground">
                      {categoria?.name}
                    </span>

                    <Button
                      variant="ghost"
                      size="icon"
                      className="size-9"
                      aria-label="Editar lançamento"
                      onClick={() => setEmEdicao(item)}
                    >
                      <Pencil className="size-4" />
                    </Button>
                    <Button
                      variant="ghost"
                      size="icon"
                      className="size-9"
                      aria-label="Excluir lançamento"
                      onClick={() => setParaExcluir(item)}
                    >
                      <Trash2 className="size-4" />
                    </Button>
                  </div>
                </li>
              );
            })}
          </ul>

          <dl className="mt-4 grid grid-cols-3 gap-3 border-t border-border pt-3 text-sm">
            <div>
              <dt className="text-[11px] tracking-wide text-muted-foreground uppercase">
                Entradas
              </dt>
              <dd className="mt-0.5 font-medium text-success tabular-nums">
                {formatarReais(receita)}
              </dd>
            </div>
            <div>
              <dt className="text-[11px] tracking-wide text-muted-foreground uppercase">
                Saídas
              </dt>
              <dd className="mt-0.5 font-medium tabular-nums">
                {formatarReais(despesa)}
              </dd>
            </div>
            <div>
              <dt className="text-[11px] tracking-wide text-muted-foreground uppercase">
                Saldo
              </dt>
              <dd
                className={cn(
                  "mt-0.5 font-medium tabular-nums",
                  saldo >= 0 ? "text-success" : "text-danger",
                )}
              >
                {formatarReais(saldo)}
              </dd>
            </div>
          </dl>
        </>
      )}

      {(criando || emEdicao) && (
        <FormularioDeLancamento
          lancamento={emEdicao}
          categorias={categorias}
          padraoDeData={intervalo.ate}
          aoMudar={aoMudar}
          aoFechar={() => {
            setCriando(false);
            setEmEdicao(null);
          }}
        />
      )}

      <ConfirmarExclusao
        aberto={paraExcluir !== null}
        titulo="Excluir lançamento?"
        descricao="A exclusão é definitiva e muda o fechamento do mês."
        aoFechar={() => setParaExcluir(null)}
        aoConfirmar={async () => {
          const r = await excluirLancamento(paraExcluir?.id);
          if (r.ok) await aoMudar();
          return r;
        }}
      />
    </Secao>
  );
}

function FormularioDeLancamento({
  lancamento,
  categorias,
  padraoDeData,
  aoMudar,
  aoFechar,
}: {
  lancamento: FinanceEntry | null;
  categorias: FinanceCategory[];
  padraoDeData: ISODate;
  aoMudar: () => Promise<void>;
  aoFechar: () => void;
}) {
  const [erro, setErro] = useState<string | null>(null);
  const [salvando, iniciar] = useTransition();
  const hoje = hojeISO();

  const [data, setData] = useState<ISODate>(
    lancamento?.entry_date ?? (padraoDeData > hoje ? hoje : padraoDeData),
  );

  const { register, handleSubmit, watch, setValue, formState } =
    useForm<ValoresDoLancamento>({
      resolver: zodResolver(formularioDeLancamentoSchema),
      defaultValues: {
        kind: lancamento?.kind ?? "expense",
        valor: lancamento ? lancamento.amount.toFixed(2).replace(".", ",") : "",
        category_id:
          lancamento?.category_id ??
          categorias.find((categoria) => categoria.kind === "expense")?.id ??
          "",
        description: lancamento?.description ?? "",
      },
    });

  const tipo = watch("kind");
  const doTipo = categorias.filter((categoria) => categoria.kind === tipo);

  function trocarTipo(novo: "income" | "expense") {
    setValue("kind", novo);
    const primeira = categorias.find((categoria) => categoria.kind === novo);
    setValue("category_id", primeira?.id ?? "");
  }

  function enviar(valores: ValoresDoLancamento) {
    const valor = lerValorEmReais(valores.valor);
    if (valor === null) return;

    setErro(null);

    iniciar(async () => {
      const payload = {
        entry_date: data,
        kind: valores.kind,
        amount: valor,
        category_id: valores.category_id,
        description: valores.description.trim() || null,
      };

      const resultado = lancamento
        ? await editarLancamento(lancamento.id, payload)
        : await adicionarLancamento(payload);

      if (!resultado.ok) {
        setErro(resultado.erro);
        return;
      }
      await aoMudar();
      aoFechar();
    });
  }

  return (
    <Dialog open onOpenChange={(estado) => !estado && aoFechar()}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>
            {lancamento ? "Editar lançamento" : "Novo lançamento"}
          </DialogTitle>
        </DialogHeader>

        <form onSubmit={handleSubmit(enviar)} className="space-y-4">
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

          <div className="grid grid-cols-2 gap-3">
            <Campo id="lancamento-data" rotulo="Data">
              <Input
                id="lancamento-data"
                type="date"
                value={data}
                max={hoje}
                onChange={(evento) =>
                  evento.target.value && setData(evento.target.value)
                }
              />
            </Campo>

            <Campo
              id="lancamento-valor"
              rotulo="Valor"
              erro={formState.errors.valor?.message}
            >
              <Input
                id="lancamento-valor"
                inputMode="decimal"
                placeholder="0,00"
                {...register("valor")}
              />
            </Campo>
          </div>

          <Campo
            id="lancamento-categoria"
            rotulo="Categoria"
            erro={formState.errors.category_id?.message}
          >
            <select
              id="lancamento-categoria"
              className={CLASSE_DE_SELECT}
              {...register("category_id")}
            >
              {doTipo.map((categoria) => (
                <option key={categoria.id} value={categoria.id}>
                  {categoria.name}
                </option>
              ))}
            </select>
          </Campo>

          <Campo
            id="lancamento-descricao"
            rotulo="Descrição"
            erro={formState.errors.description?.message}
          >
            <Input id="lancamento-descricao" {...register("description")} />
          </Campo>

          {erro && <p className="text-sm text-danger">{erro}</p>}

          <DialogFooter>
            <Button type="button" variant="ghost" onClick={aoFechar}>
              Cancelar
            </Button>
            <Button type="submit" disabled={salvando}>
              {salvando ? "Salvando..." : "Salvar"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
