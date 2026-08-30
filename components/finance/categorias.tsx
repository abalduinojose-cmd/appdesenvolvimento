"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { Pencil, Plus, Trash2 } from "lucide-react";
import { useState, useTransition } from "react";
import { useForm } from "react-hook-form";

import { excluirCategoria, salvarCategoria } from "@/actions/finance";
import { Secao } from "@/components/common/section";
import {
  Campo,
  CLASSE_DE_SELECT,
  SeletorDeCor,
} from "@/components/goals/campos";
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
import type { FinanceCategory } from "@/lib/data/types";
import { categoriaSchema, type ValoresDaCategoria } from "@/lib/schemas/goals";

export function CategoriasFinanceiras({
  categorias,
  usos,
  aoMudar,
}: {
  categorias: FinanceCategory[];
  usos: Record<string, number>;
  aoMudar: () => Promise<void>;
}) {
  const [emEdicao, setEmEdicao] = useState<FinanceCategory | null>(null);
  const [criando, setCriando] = useState(false);
  const [paraExcluir, setParaExcluir] = useState<FinanceCategory | null>(null);

  const grupos = [
    { tipo: "income" as const, titulo: "Entradas" },
    { tipo: "expense" as const, titulo: "Saídas" },
  ];

  return (
    <Secao
      titulo="Categorias"
      descricao="Uma categoria só pode ser excluída quando não tem mais lançamentos."
      acoes={
        <Button variant="outline" onClick={() => setCriando(true)}>
          <Plus className="size-4" />
          Nova categoria
        </Button>
      }
    >
      <div className="grid gap-4 sm:grid-cols-2">
        {grupos.map((grupo) => (
          <div key={grupo.tipo}>
            <p className="mb-2 text-[11px] tracking-wide text-muted-foreground uppercase">
              {grupo.titulo}
            </p>
            <ul className="divide-y divide-border">
              {categorias
                .filter((categoria) => categoria.kind === grupo.tipo)
                .map((categoria) => (
                  <li
                    key={categoria.id}
                    className="flex items-center gap-2.5 py-2 first:pt-0 last:pb-0"
                  >
                    <span
                      aria-hidden
                      className="size-2.5 shrink-0 rounded-full"
                      style={{ backgroundColor: categoria.color }}
                    />
                    <span className="min-w-0 flex-1 truncate text-sm">
                      {categoria.name}
                    </span>
                    <span className="shrink-0 text-xs text-muted-foreground tabular-nums">
                      {usos[categoria.id] ?? 0}
                    </span>
                    <Button
                      variant="ghost"
                      size="icon"
                      className="size-9"
                      aria-label={`Editar ${categoria.name}`}
                      onClick={() => setEmEdicao(categoria)}
                    >
                      <Pencil className="size-4" />
                    </Button>
                    <Button
                      variant="ghost"
                      size="icon"
                      className="size-9"
                      aria-label={`Excluir ${categoria.name}`}
                      onClick={() => setParaExcluir(categoria)}
                    >
                      <Trash2 className="size-4" />
                    </Button>
                  </li>
                ))}
            </ul>
          </div>
        ))}
      </div>

      {(criando || emEdicao) && (
        <FormularioDeCategoria
          categoria={emEdicao}
          aoMudar={aoMudar}
          aoFechar={() => {
            setCriando(false);
            setEmEdicao(null);
          }}
        />
      )}

      <ConfirmarExclusao
        aberto={paraExcluir !== null}
        titulo={`Excluir ${paraExcluir?.name ?? ""}?`}
        descricao="A exclusão é definitiva e só passa se nenhum lançamento estiver usando esta categoria."
        aoFechar={() => setParaExcluir(null)}
        aoConfirmar={async () => {
          const r = await excluirCategoria(paraExcluir?.id);
          if (r.ok) await aoMudar();
          return r;
        }}
      />
    </Secao>
  );
}

function FormularioDeCategoria({
  categoria,
  aoMudar,
  aoFechar,
}: {
  categoria: FinanceCategory | null;
  aoMudar: () => Promise<void>;
  aoFechar: () => void;
}) {
  const [erro, setErro] = useState<string | null>(null);
  const [salvando, iniciar] = useTransition();

  const { register, handleSubmit, watch, setValue, formState } =
    useForm<ValoresDaCategoria>({
      resolver: zodResolver(categoriaSchema),
      defaultValues: {
        name: categoria?.name ?? "",
        kind: categoria?.kind ?? "expense",
        color: categoria?.color ?? "#8b86a8",
      },
    });

  function enviar(valores: ValoresDaCategoria) {
    setErro(null);
    iniciar(async () => {
      const resultado = await salvarCategoria({
        id: categoria?.id ?? null,
        ...valores,
      });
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
            {categoria ? "Editar categoria" : "Nova categoria"}
          </DialogTitle>
        </DialogHeader>

        <form onSubmit={handleSubmit(enviar)} className="space-y-4">
          <Campo
            id="categoria-nome"
            rotulo="Nome"
            erro={formState.errors.name?.message}
          >
            <Input id="categoria-nome" autoFocus {...register("name")} />
          </Campo>

          <Campo id="categoria-tipo" rotulo="Tipo">
            <select
              id="categoria-tipo"
              className={CLASSE_DE_SELECT}
              {...register("kind")}
            >
              <option value="expense">Saída</option>
              <option value="income">Entrada</option>
            </select>
          </Campo>

          <Campo
            id="categoria-cor"
            rotulo="Cor"
            erro={formState.errors.color?.message}
          >
            <SeletorDeCor
              valor={watch("color")}
              aoEscolher={(cor) =>
                setValue("color", cor, { shouldDirty: true })
              }
            />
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
