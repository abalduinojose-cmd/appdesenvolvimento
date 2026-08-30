"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { Pencil, Plus, Trash2 } from "lucide-react";
import { useState, useTransition } from "react";
import { useForm } from "react-hook-form";

import { excluirArea, salvarArea } from "@/actions/goals";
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
import type { Area } from "@/lib/data/types";
import { areaSchema, type ValoresDaArea } from "@/lib/schemas/goals";

export function ListaDeAreas({
  areas,
  contagens,
  aoMudar,
}: {
  areas: Area[];
  contagens: Record<string, { habitos: number; metas: number }>;
  aoMudar: () => Promise<void>;
}) {
  const [emEdicao, setEmEdicao] = useState<Area | null>(null);
  const [criando, setCriando] = useState(false);
  const [paraExcluir, setParaExcluir] = useState<Area | null>(null);

  const aberto = criando || emEdicao !== null;

  return (
    <Secao
      titulo="Áreas"
      descricao="Cada hábito e cada meta pertence a uma área."
      acoes={
        <Button variant="outline" onClick={() => setCriando(true)}>
          <Plus className="size-4" />
          Nova área
        </Button>
      }
    >
      <ul className="divide-y divide-border">
        {areas.map((area) => {
          const contagem = contagens[area.id] ?? { habitos: 0, metas: 0 };

          return (
            <li
              key={area.id}
              className="flex items-center gap-3 py-2.5 first:pt-0 last:pb-0"
            >
              <span
                aria-hidden
                className="size-2.5 shrink-0 rounded-full"
                style={{ backgroundColor: area.color }}
              />
              <div className="min-w-0 flex-1">
                <p className="truncate text-sm font-medium">{area.name}</p>
                <p className="text-xs text-muted-foreground">
                  {area.kind === "personal" ? "pessoal" : "profissional"} ·{" "}
                  {contagem.habitos} hábito(s) · {contagem.metas} meta(s)
                </p>
              </div>

              <Button
                variant="ghost"
                size="icon"
                className="size-9"
                aria-label={`Editar ${area.name}`}
                onClick={() => setEmEdicao(area)}
              >
                <Pencil className="size-4" />
              </Button>
              <Button
                variant="ghost"
                size="icon"
                className="size-9"
                aria-label={`Excluir ${area.name}`}
                onClick={() => setParaExcluir(area)}
              >
                <Trash2 className="size-4" />
              </Button>
            </li>
          );
        })}

        {areas.length === 0 && (
          <li className="py-2 text-sm text-muted-foreground">
            Nenhuma área cadastrada.
          </li>
        )}
      </ul>

      {aberto && (
        <FormularioDeArea
          area={emEdicao}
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
        descricao="Área não tem arquivamento: a exclusão é definitiva. Só funciona se ela não tiver mais hábitos nem metas."
        aoFechar={() => setParaExcluir(null)}
        aoConfirmar={async () => {
          const r = await excluirArea(paraExcluir?.id);
          if (r.ok) await aoMudar();
          return r;
        }}
      />
    </Secao>
  );
}

function FormularioDeArea({
  area,
  aoMudar,
  aoFechar,
}: {
  area: Area | null;
  aoMudar: () => Promise<void>;
  aoFechar: () => void;
}) {
  const [erro, setErro] = useState<string | null>(null);
  const [salvando, iniciar] = useTransition();

  const { register, handleSubmit, watch, setValue, formState } =
    useForm<ValoresDaArea>({
      resolver: zodResolver(areaSchema),
      defaultValues: {
        name: area?.name ?? "",
        kind: area?.kind ?? "personal",
        color: area?.color ?? "#ff9d2e",
      },
    });

  function enviar(valores: ValoresDaArea) {
    setErro(null);
    iniciar(async () => {
      const resultado = await salvarArea({ id: area?.id ?? null, ...valores });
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
          <DialogTitle>{area ? "Editar área" : "Nova área"}</DialogTitle>
        </DialogHeader>

        <form onSubmit={handleSubmit(enviar)} className="space-y-4">
          <Campo
            id="area-nome"
            rotulo="Nome"
            erro={formState.errors.name?.message}
          >
            <Input id="area-nome" autoFocus {...register("name")} />
          </Campo>

          <Campo id="area-tipo" rotulo="Tipo">
            <select
              id="area-tipo"
              className={CLASSE_DE_SELECT}
              {...register("kind")}
            >
              <option value="personal">Pessoal</option>
              <option value="professional">Profissional</option>
            </select>
          </Campo>

          <Campo
            id="area-cor"
            rotulo="Cor"
            erro={formState.errors.color?.message}
            dica="Usada no ponto ao lado do nome da área."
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
