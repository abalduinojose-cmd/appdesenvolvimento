"use client";

import { useState, useTransition } from "react";

import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";

export function ConfirmarExclusao({
  aberto,
  titulo,
  descricao,
  rotuloDoBotao = "Excluir definitivamente",
  aoFechar,
  aoConfirmar,
}: {
  aberto: boolean;
  titulo: string;
  descricao: string;
  rotuloDoBotao?: string;
  aoFechar: () => void;
  aoConfirmar: () => Promise<{ ok: boolean; erro?: string }>;
}) {
  const [erro, setErro] = useState<string | null>(null);
  const [pendente, iniciar] = useTransition();

  function confirmar() {
    setErro(null);
    iniciar(async () => {
      const resultado = await aoConfirmar();
      if (resultado.ok) aoFechar();
      else setErro(resultado.erro ?? "Não consegui concluir.");
    });
  }

  return (
    <AlertDialog
      open={aberto}
      onOpenChange={(estado) => {
        if (!estado) {
          setErro(null);
          aoFechar();
        }
      }}
    >
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>{titulo}</AlertDialogTitle>
          <AlertDialogDescription>{descricao}</AlertDialogDescription>
        </AlertDialogHeader>

        {erro && <p className="text-sm text-danger">{erro}</p>}

        <AlertDialogFooter>
          <AlertDialogCancel disabled={pendente}>Cancelar</AlertDialogCancel>
          <AlertDialogAction
            disabled={pendente}
            onClick={(evento) => {
              evento.preventDefault();
              confirmar();
            }}
            className="bg-danger text-white hover:bg-danger/90"
          >
            {pendente ? "Excluindo..." : rotuloDoBotao}
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}
