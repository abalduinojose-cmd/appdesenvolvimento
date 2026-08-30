"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { ArchiveRestore, Archive, Pencil, Plus, Trash2 } from "lucide-react";
import { useState, useTransition } from "react";
import { useForm } from "react-hook-form";

import {
  definirAtividadeDoHabito,
  excluirHabito,
  salvarHabito,
} from "@/actions/goals";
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
import type { Area, Goal, Habit } from "@/lib/data/types";
import { formatarNumero } from "@/lib/format";
import {
  formularioDeHabitoSchema,
  type ValoresDoHabito,
} from "@/lib/schemas/goals";
import { cn } from "@/lib/utils";

const DIAS = [
  { valor: 1, rotulo: "seg" },
  { valor: 2, rotulo: "ter" },
  { valor: 3, rotulo: "qua" },
  { valor: 4, rotulo: "qui" },
  { valor: 5, rotulo: "sex" },
  { valor: 6, rotulo: "sáb" },
  { valor: 0, rotulo: "dom" },
];

function descrever(habito: Habit): string {
  const janela =
    habito.period === "week"
      ? "por semana"
      : habito.period === "month"
        ? "por mês"
        : "por dia";

  const alvo = habito.unit
    ? `${formatarNumero(habito.target)} ${habito.unit}`
    : `${formatarNumero(habito.target)}x`;

  const dias =
    habito.period === "day" && habito.weekdays && habito.weekdays.length > 0
      ? ` · ${habito.weekdays
          .map((dia) => DIAS.find((item) => item.valor === dia)?.rotulo)
          .filter(Boolean)
          .join(", ")}`
      : "";

  return `${alvo} ${janela}${dias}`;
}

export function ListaDeHabitos({
  habitos,
  areas,
  metas,
  aoMudar,
}: {
  habitos: Habit[];
  areas: Area[];
  metas: Goal[];
  aoMudar: () => Promise<void>;
}) {
  const [emEdicao, setEmEdicao] = useState<Habit | null>(null);
  const [criando, setCriando] = useState(false);
  const [paraExcluir, setParaExcluir] = useState<Habit | null>(null);
  const [mostrarArquivados, setMostrarArquivados] = useState(false);
  const [, iniciar] = useTransition();

  const visiveis = habitos.filter(
    (habito) => mostrarArquivados || habito.active,
  );
  const arquivados = habitos.filter((habito) => !habito.active).length;
  const nomeDaArea = new Map(areas.map((area) => [area.id, area]));

  return (
    <Secao
      titulo="Hábitos"
      descricao="A janela e o alvo definem como cada hábito é cobrado no check-in."
      acoes={
        <Button
          variant="outline"
          disabled={areas.length === 0}
          onClick={() => setCriando(true)}
        >
          <Plus className="size-4" />
          Novo hábito
        </Button>
      }
    >
      <ul className="divide-y divide-border">
        {visiveis.map((habito) => {
          const area = nomeDaArea.get(habito.area_id);

          return (
            <li
              key={habito.id}
              className={cn(
                "flex items-center gap-3 py-2.5 first:pt-0 last:pb-0",
                !habito.active && "opacity-60",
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
                  {habito.title}
                  {!habito.active && (
                    <span className="ml-2 text-xs font-normal text-muted-foreground">
                      arquivado
                    </span>
                  )}
                </p>
                <p className="truncate text-xs text-muted-foreground">
                  {area?.name} · {descrever(habito)}
                </p>
              </div>

              <Button
                variant="ghost"
                size="icon"
                className="size-9"
                aria-label={`Editar ${habito.title}`}
                onClick={() => setEmEdicao(habito)}
              >
                <Pencil className="size-4" />
              </Button>
              <Button
                variant="ghost"
                size="icon"
                className="size-9"
                aria-label={
                  habito.active
                    ? `Arquivar ${habito.title}`
                    : `Reativar ${habito.title}`
                }
                onClick={() =>
                  iniciar(async () => {
                    await definirAtividadeDoHabito(habito.id, !habito.active);
                    await aoMudar();
                  })
                }
              >
                {habito.active ? (
                  <Archive className="size-4" />
                ) : (
                  <ArchiveRestore className="size-4" />
                )}
              </Button>
              <Button
                variant="ghost"
                size="icon"
                className="size-9"
                aria-label={`Excluir ${habito.title}`}
                onClick={() => setParaExcluir(habito)}
              >
                <Trash2 className="size-4" />
              </Button>
            </li>
          );
        })}

        {visiveis.length === 0 && (
          <li className="py-2 text-sm text-muted-foreground">
            Nenhum hábito ativo.
          </li>
        )}
      </ul>

      {arquivados > 0 && (
        <button
          type="button"
          onClick={() => setMostrarArquivados((atual) => !atual)}
          className="mt-3 text-xs text-muted-foreground underline-offset-2 hover:text-foreground hover:underline"
        >
          {mostrarArquivados
            ? "esconder arquivados"
            : `mostrar ${arquivados} arquivado(s)`}
        </button>
      )}

      {(criando || emEdicao) && (
        <FormularioDeHabito
          habito={emEdicao}
          areas={areas}
          metas={metas}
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
        descricao="Isso apaga o hábito e todo o histórico de registros dele. Se a ideia é só parar de cobrar, use arquivar."
        aoFechar={() => setParaExcluir(null)}
        aoConfirmar={async () => {
          const r = await excluirHabito(paraExcluir?.id);
          if (r.ok) await aoMudar();
          return r;
        }}
      />
    </Secao>
  );
}

function FormularioDeHabito({
  habito,
  areas,
  metas,
  aoMudar,
  aoFechar,
}: {
  habito: Habit | null;
  areas: Area[];
  metas: Goal[];
  aoMudar: () => Promise<void>;
  aoFechar: () => void;
}) {
  const [erro, setErro] = useState<string | null>(null);
  const [salvando, iniciar] = useTransition();

  const { register, handleSubmit, watch, setValue, formState } =
    useForm<ValoresDoHabito>({
      resolver: zodResolver(formularioDeHabitoSchema),
      defaultValues: {
        area_id: habito?.area_id ?? areas[0]?.id ?? "",
        goal_id: habito?.goal_id ?? "",
        title: habito?.title ?? "",
        tracking: habito?.tracking ?? "quantity",
        unit: habito?.unit ?? "",
        period: habito?.period ?? "day",
        target: String(habito?.target ?? 1),
        weekdays: habito?.weekdays ?? [],
      },
    });

  const janela = watch("period");
  const rastreio = watch("tracking");
  const dias = watch("weekdays");

  function alternarDia(valor: number) {
    const atual = dias ?? [];
    const proximo = atual.includes(valor)
      ? atual.filter((dia) => dia !== valor)
      : [...atual, valor].sort((a, b) => a - b);
    setValue("weekdays", proximo, { shouldDirty: true });
  }

  function enviar(valores: ValoresDoHabito) {
    setErro(null);

    iniciar(async () => {
      const resultado = await salvarHabito({
        id: habito?.id ?? null,
        area_id: valores.area_id,
        goal_id: valores.goal_id || null,
        title: valores.title,
        tracking: valores.tracking,
        // hábito booleano não tem unidade para exibir
        unit:
          valores.tracking === "boolean" ? null : valores.unit.trim() || null,
        period: valores.period,
        target: Number(valores.target),
        // weekdays só faz sentido na janela diária
        weekdays:
          valores.period === "day" && valores.weekdays.length > 0
            ? valores.weekdays
            : null,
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
          <DialogTitle>{habito ? "Editar hábito" : "Novo hábito"}</DialogTitle>
        </DialogHeader>

        <form onSubmit={handleSubmit(enviar)} className="space-y-4">
          <Campo
            id="habito-titulo"
            rotulo="Nome"
            erro={formState.errors.title?.message}
          >
            <Input id="habito-titulo" autoFocus {...register("title")} />
          </Campo>

          <div className="grid grid-cols-2 gap-3">
            <Campo
              id="habito-area"
              rotulo="Área"
              erro={formState.errors.area_id?.message}
            >
              <select
                id="habito-area"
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

            <Campo id="habito-meta" rotulo="Meta ligada">
              <select
                id="habito-meta"
                className={CLASSE_DE_SELECT}
                {...register("goal_id")}
              >
                <option value="">nenhuma</option>
                {metas.map((meta) => (
                  <option key={meta.id} value={meta.id}>
                    {meta.title}
                  </option>
                ))}
              </select>
            </Campo>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <Campo id="habito-rastreio" rotulo="Como marca">
              <select
                id="habito-rastreio"
                className={CLASSE_DE_SELECT}
                {...register("tracking")}
              >
                <option value="quantity">quantidade</option>
                <option value="boolean">fiz ou não fiz</option>
              </select>
            </Campo>

            <Campo id="habito-janela" rotulo="Janela">
              <select
                id="habito-janela"
                className={CLASSE_DE_SELECT}
                {...register("period")}
              >
                <option value="day">por dia</option>
                <option value="week">por semana</option>
                <option value="month">por mês</option>
              </select>
            </Campo>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <Campo
              id="habito-alvo"
              rotulo="Alvo na janela"
              erro={formState.errors.target?.message}
            >
              <Input
                id="habito-alvo"
                inputMode="decimal"
                {...register("target")}
              />
            </Campo>

            {rastreio === "quantity" && (
              <Campo
                id="habito-unidade"
                rotulo="Unidade"
                dica="min, km, clientes"
                erro={formState.errors.unit?.message}
              >
                <Input id="habito-unidade" {...register("unit")} />
              </Campo>
            )}
          </div>

          {janela === "day" && (
            <Campo
              id="habito-dias"
              rotulo="Dias cobrados"
              dica="Nenhum marcado significa todos os dias."
            >
              <div className="flex flex-wrap gap-1.5">
                {DIAS.map((dia) => {
                  const ativo = (dias ?? []).includes(dia.valor);
                  return (
                    <button
                      key={dia.valor}
                      type="button"
                      aria-pressed={ativo}
                      onClick={() => alternarDia(dia.valor)}
                      className={cn(
                        "h-9 rounded-lg border px-2.5 text-xs font-medium transition-colors",
                        ativo
                          ? "border-primary bg-primary text-primary-foreground"
                          : "border-border bg-secondary/40 text-muted-foreground hover:text-foreground",
                      )}
                    >
                      {dia.rotulo}
                    </button>
                  );
                })}
              </div>
            </Campo>
          )}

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
