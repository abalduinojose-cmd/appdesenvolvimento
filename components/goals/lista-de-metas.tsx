"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { Archive, ArchiveRestore, Pencil, Plus, Trash2 } from "lucide-react";
import { useState, useTransition } from "react";
import { useForm } from "react-hook-form";

import { definirStatusDaMeta, excluirMeta, salvarMeta } from "@/actions/goals";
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
import { Textarea } from "@/components/ui/textarea";
import type { Area, Goal } from "@/lib/data/types";
import { formatarDiaCurto, hojeISO } from "@/lib/date";
import { formatarNumero } from "@/lib/format";
import {
  formularioDeMetaSchema,
  type ValoresDaMeta,
} from "@/lib/schemas/goals";
import { cn } from "@/lib/utils";

const STATUS: Record<Goal["status"], string> = {
  active: "ativa",
  done: "concluída",
  paused: "pausada",
  archived: "arquivada",
};

const TIPOS: Record<Goal["type"], string> = {
  binary: "sim ou não",
  numeric: "numérica",
  milestone: "marcos",
};

function descrever(meta: Goal): string {
  const partes = [TIPOS[meta.type]];

  if (meta.target_value !== null) {
    partes.push(
      `alvo ${formatarNumero(meta.target_value)}${meta.unit ? ` ${meta.unit}` : ""}`,
    );
  }
  if (meta.due_date) partes.push(`prazo ${formatarDiaCurto(meta.due_date)}`);

  return partes.join(" · ");
}

export function ListaDeMetas({
  metas,
  areas,
  aoMudar,
}: {
  metas: Goal[];
  areas: Area[];
  aoMudar: () => Promise<void>;
}) {
  const [emEdicao, setEmEdicao] = useState<Goal | null>(null);
  const [criando, setCriando] = useState(false);
  const [paraExcluir, setParaExcluir] = useState<Goal | null>(null);
  const [mostrarArquivadas, setMostrarArquivadas] = useState(false);
  const [, iniciar] = useTransition();

  const visiveis = metas.filter(
    (meta) => mostrarArquivadas || meta.status !== "archived",
  );
  const arquivadas = metas.filter((meta) => meta.status === "archived").length;
  const areaPorId = new Map(areas.map((area) => [area.id, area]));

  return (
    <Secao
      titulo="Metas"
      descricao="Objetivos de prazo mais longo, acompanhados pelos hábitos e pelo financeiro."
      acoes={
        <Button
          variant="outline"
          disabled={areas.length === 0}
          onClick={() => setCriando(true)}
        >
          <Plus className="size-4" />
          Nova meta
        </Button>
      }
    >
      <ul className="divide-y divide-border">
        {visiveis.map((meta) => {
          const area = areaPorId.get(meta.area_id);
          const arquivada = meta.status === "archived";

          return (
            <li
              key={meta.id}
              className={cn(
                "flex items-center gap-3 py-2.5 first:pt-0 last:pb-0",
                arquivada && "opacity-60",
              )}
            >
              <span
                aria-hidden
                className="size-2.5 shrink-0 rounded-full"
                style={{
                  backgroundColor: area?.color ?? "var(--muted-foreground)",
                }}
              />
              <div className="min-w-0 flex-1">
                <p className="truncate text-sm font-medium">
                  {meta.title}
                  <span className="ml-2 text-xs font-normal text-muted-foreground">
                    {STATUS[meta.status]}
                  </span>
                </p>
                <p className="truncate text-xs text-muted-foreground">
                  {area?.name} · {descrever(meta)}
                </p>
              </div>

              <Button
                variant="ghost"
                size="icon"
                className="size-9"
                aria-label={`Editar ${meta.title}`}
                onClick={() => setEmEdicao(meta)}
              >
                <Pencil className="size-4" />
              </Button>
              <Button
                variant="ghost"
                size="icon"
                className="size-9"
                aria-label={
                  arquivada
                    ? `Reativar ${meta.title}`
                    : `Arquivar ${meta.title}`
                }
                onClick={() =>
                  iniciar(async () => {
                    await definirStatusDaMeta(
                      meta.id,
                      arquivada ? "active" : "archived",
                    );
                    await aoMudar();
                  })
                }
              >
                {arquivada ? (
                  <ArchiveRestore className="size-4" />
                ) : (
                  <Archive className="size-4" />
                )}
              </Button>
              <Button
                variant="ghost"
                size="icon"
                className="size-9"
                aria-label={`Excluir ${meta.title}`}
                onClick={() => setParaExcluir(meta)}
              >
                <Trash2 className="size-4" />
              </Button>
            </li>
          );
        })}

        {visiveis.length === 0 && (
          <li className="py-2 text-sm text-muted-foreground">
            Nenhuma meta cadastrada.
          </li>
        )}
      </ul>

      {arquivadas > 0 && (
        <button
          type="button"
          onClick={() => setMostrarArquivadas((atual) => !atual)}
          className="mt-3 text-xs text-muted-foreground underline-offset-2 hover:text-foreground hover:underline"
        >
          {mostrarArquivadas
            ? "esconder arquivadas"
            : `mostrar ${arquivadas} arquivada(s)`}
        </button>
      )}

      {(criando || emEdicao) && (
        <FormularioDeMeta
          meta={emEdicao}
          areas={areas}
          aoMudar={aoMudar}
          aoFechar={() => {
            setCriando(false);
            setEmEdicao(null);
          }}
        />
      )}

      <ConfirmarExclusao
        aberto={paraExcluir !== null}
        titulo={`Excluir ${paraExcluir?.title ?? ""}?`}
        descricao="A exclusão é definitiva. Os hábitos ligados a esta meta continuam existindo, apenas soltos. Se a ideia é só tirar da frente, use arquivar."
        aoFechar={() => setParaExcluir(null)}
        aoConfirmar={async () => {
          const r = await excluirMeta(paraExcluir?.id);
          if (r.ok) await aoMudar();
          return r;
        }}
      />
    </Secao>
  );
}

function FormularioDeMeta({
  meta,
  areas,
  aoMudar,
  aoFechar,
}: {
  meta: Goal | null;
  areas: Area[];
  aoMudar: () => Promise<void>;
  aoFechar: () => void;
}) {
  const [erro, setErro] = useState<string | null>(null);
  const [salvando, iniciar] = useTransition();

  const { register, handleSubmit, watch, formState } = useForm<ValoresDaMeta>({
    resolver: zodResolver(formularioDeMetaSchema),
    defaultValues: {
      area_id: meta?.area_id ?? areas[0]?.id ?? "",
      title: meta?.title ?? "",
      description: meta?.description ?? "",
      type: meta?.type ?? "numeric",
      target_value:
        meta?.target_value !== null && meta?.target_value !== undefined
          ? String(meta.target_value)
          : "",
      unit: meta?.unit ?? "",
      direction: meta?.direction ?? "increase",
      start_date: meta?.start_date ?? hojeISO(),
      due_date: meta?.due_date ?? "",
      status: meta?.status ?? "active",
    },
  });

  const tipo = watch("type");

  function enviar(valores: ValoresDaMeta) {
    setErro(null);

    iniciar(async () => {
      const alvo = valores.target_value.trim();

      const resultado = await salvarMeta({
        id: meta?.id ?? null,
        area_id: valores.area_id,
        title: valores.title,
        description: valores.description.trim() || null,
        type: valores.type,
        target_value: alvo === "" ? null : Number(alvo),
        unit: valores.unit.trim() || null,
        direction: valores.direction,
        start_date: valores.start_date,
        due_date: valores.due_date || null,
        status: valores.status,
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
      <DialogContent className="max-h-[85vh] overflow-y-auto sm:max-w-md">
        <DialogHeader>
          <DialogTitle>{meta ? "Editar meta" : "Nova meta"}</DialogTitle>
        </DialogHeader>

        <form onSubmit={handleSubmit(enviar)} className="space-y-4">
          <Campo
            id="meta-titulo"
            rotulo="Título"
            erro={formState.errors.title?.message}
          >
            <Input id="meta-titulo" autoFocus {...register("title")} />
          </Campo>

          <Campo
            id="meta-descricao"
            rotulo="Descrição"
            erro={formState.errors.description?.message}
          >
            <Textarea
              id="meta-descricao"
              rows={2}
              {...register("description")}
            />
          </Campo>

          <div className="grid grid-cols-2 gap-3">
            <Campo
              id="meta-area"
              rotulo="Área"
              erro={formState.errors.area_id?.message}
            >
              <select
                id="meta-area"
                className={CLASSE_DE_SELECT}
                {...register("area_id")}
              >
                {areas.map((area) => (
                  <option key={area.id} value={area.id}>
                    {area.name}
                  </option>
                ))}
              </select>
            </Campo>

            <Campo id="meta-status" rotulo="Situação">
              <select
                id="meta-status"
                className={CLASSE_DE_SELECT}
                {...register("status")}
              >
                <option value="active">ativa</option>
                <option value="paused">pausada</option>
                <option value="done">concluída</option>
                <option value="archived">arquivada</option>
              </select>
            </Campo>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <Campo id="meta-tipo" rotulo="Tipo">
              <select
                id="meta-tipo"
                className={CLASSE_DE_SELECT}
                {...register("type")}
              >
                <option value="numeric">numérica</option>
                <option value="binary">sim ou não</option>
                <option value="milestone">marcos</option>
              </select>
            </Campo>

            <Campo id="meta-direcao" rotulo="Direção">
              <select
                id="meta-direcao"
                className={CLASSE_DE_SELECT}
                {...register("direction")}
              >
                <option value="increase">quanto maior, melhor</option>
                <option value="decrease">quanto menor, melhor</option>
              </select>
            </Campo>
          </div>

          {tipo === "numeric" && (
            <div className="grid grid-cols-2 gap-3">
              <Campo
                id="meta-alvo"
                rotulo="Alvo"
                erro={formState.errors.target_value?.message}
              >
                <Input
                  id="meta-alvo"
                  inputMode="decimal"
                  {...register("target_value")}
                />
              </Campo>
              <Campo
                id="meta-unidade"
                rotulo="Unidade"
                dica="R$, kg, clientes"
                erro={formState.errors.unit?.message}
              >
                <Input id="meta-unidade" {...register("unit")} />
              </Campo>
            </div>
          )}

          <div className="grid grid-cols-2 gap-3">
            <Campo
              id="meta-inicio"
              rotulo="Início"
              erro={formState.errors.start_date?.message}
            >
              <Input id="meta-inicio" type="date" {...register("start_date")} />
            </Campo>
            <Campo
              id="meta-prazo"
              rotulo="Prazo"
              erro={formState.errors.due_date?.message}
            >
              <Input id="meta-prazo" type="date" {...register("due_date")} />
            </Campo>
          </div>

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
