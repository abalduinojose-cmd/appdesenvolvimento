"use client";

import {
  Angry,
  Battery,
  BatteryCharging,
  BatteryFull,
  BatteryLow,
  BatteryMedium,
  Frown,
  Laugh,
  Meh,
  Smile,
  type LucideIcon,
} from "lucide-react";

import { cn } from "@/lib/utils";

type Opcao = { valor: number; icone: LucideIcon; legenda: string };

const HUMOR: Opcao[] = [
  { valor: 1, icone: Angry, legenda: "péssimo" },
  { valor: 2, icone: Frown, legenda: "ruim" },
  { valor: 3, icone: Meh, legenda: "neutro" },
  { valor: 4, icone: Smile, legenda: "bom" },
  { valor: 5, icone: Laugh, legenda: "ótimo" },
];

const ENERGIA: Opcao[] = [
  { valor: 1, icone: Battery, legenda: "no zero" },
  { valor: 2, icone: BatteryLow, legenda: "baixa" },
  { valor: 3, icone: BatteryMedium, legenda: "média" },
  { valor: 4, icone: BatteryFull, legenda: "boa" },
  { valor: 5, icone: BatteryCharging, legenda: "cheia" },
];

function EscalaDeIcones({
  rotulo,
  opcoes,
  valor,
  aoEscolher,
}: {
  rotulo: string;
  opcoes: Opcao[];
  valor: number | null;
  aoEscolher: (valor: number | null) => void;
}) {
  const escolhida = opcoes.find((opcao) => opcao.valor === valor);

  return (
    <div>
      <div className="mb-2 flex items-baseline justify-between">
        <span className="text-sm font-medium">{rotulo}</span>
        <span className="text-xs text-muted-foreground">
          {escolhida ? escolhida.legenda : "sem resposta"}
        </span>
      </div>

      <div className="grid grid-cols-5 gap-2">
        {opcoes.map((opcao) => {
          const Icone = opcao.icone;
          const ativo = valor === opcao.valor;

          return (
            <button
              key={opcao.valor}
              type="button"
              aria-label={`${rotulo}: ${opcao.legenda}`}
              aria-pressed={ativo}
              onClick={() => aoEscolher(ativo ? null : opcao.valor)}
              className={cn(
                "flex h-12 items-center justify-center rounded-lg border transition-colors",
                ativo
                  ? "border-primary bg-primary text-primary-foreground"
                  : "border-border bg-secondary/40 text-muted-foreground hover:border-input hover:text-foreground",
              )}
            >
              <Icone className="size-5" />
            </button>
          );
        })}
      </div>
    </div>
  );
}

export function EscalaDeHumor({
  valor,
  aoEscolher,
}: {
  valor: number | null;
  aoEscolher: (valor: number | null) => void;
}) {
  return (
    <EscalaDeIcones
      rotulo="Humor"
      opcoes={HUMOR}
      valor={valor}
      aoEscolher={aoEscolher}
    />
  );
}

export function EscalaDeEnergia({
  valor,
  aoEscolher,
}: {
  valor: number | null;
  aoEscolher: (valor: number | null) => void;
}) {
  return (
    <EscalaDeIcones
      rotulo="Energia"
      opcoes={ENERGIA}
      valor={valor}
      aoEscolher={aoEscolher}
    />
  );
}

const NOTAS = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10];

export function EscalaDeNota({
  valor,
  aoEscolher,
}: {
  valor: number | null;
  aoEscolher: (valor: number | null) => void;
}) {
  return (
    <div>
      <div className="mb-2 flex items-baseline justify-between">
        <span className="text-sm font-medium">Nota do dia</span>
        <span className="text-xs text-muted-foreground tabular-nums">
          {valor ? `${valor} de 10` : "sem resposta"}
        </span>
      </div>

      <div className="grid grid-cols-5 gap-2">
        {NOTAS.map((nota) => {
          const ativo = valor === nota;

          return (
            <button
              key={nota}
              type="button"
              aria-label={`Nota ${nota}`}
              aria-pressed={ativo}
              onClick={() => aoEscolher(ativo ? null : nota)}
              className={cn(
                "h-11 rounded-lg border text-sm font-medium tabular-nums transition-colors",
                ativo
                  ? "border-primary bg-primary text-primary-foreground"
                  : "border-border bg-secondary/40 text-muted-foreground hover:border-input hover:text-foreground",
              )}
            >
              {nota}
            </button>
          );
        })}
      </div>
    </div>
  );
}
