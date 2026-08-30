"use client";

import { Check } from "lucide-react";
import { useState, useTransition } from "react";

import { enviarLinkDeAcesso } from "@/actions/auth";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

export function FormularioDeLogin({ erroInicial }: { erroInicial?: string }) {
  const [email, setEmail] = useState("");
  const [erro, setErro] = useState<string | null>(erroInicial ?? null);
  const [enviadoPara, setEnviadoPara] = useState<string | null>(null);
  const [enviando, iniciar] = useTransition();

  function enviar(evento: React.FormEvent) {
    evento.preventDefault();
    setErro(null);

    iniciar(async () => {
      const resultado = await enviarLinkDeAcesso(email.trim());
      if (resultado.ok) setEnviadoPara(resultado.email);
      else setErro(resultado.erro);
    });
  }

  if (enviadoPara) {
    return (
      <div className="rounded-xl border border-success/30 bg-success-soft/40 p-4">
        <p className="flex items-center gap-2 text-sm font-medium text-success">
          <Check className="size-4" />
          Link enviado
        </p>
        <p className="mt-2 text-sm text-muted-foreground">
          Abra o e-mail em <span className="dado-mono">{enviadoPara}</span> e
          toque no link. Ele vale por uma hora.
        </p>
        <button
          type="button"
          onClick={() => setEnviadoPara(null)}
          className="mt-3 text-xs text-muted-foreground underline-offset-2 hover:text-foreground hover:underline"
        >
          usar outro e-mail
        </button>
      </div>
    );
  }

  return (
    <form onSubmit={enviar} className="space-y-4">
      <div className="space-y-2">
        <Label htmlFor="email">E-mail</Label>
        <Input
          id="email"
          name="email"
          type="email"
          inputMode="email"
          autoComplete="email"
          autoFocus
          required
          value={email}
          onChange={(evento) => setEmail(evento.target.value)}
          placeholder="voce@exemplo.com"
        />
      </div>

      {erro && <p className="text-sm text-danger">{erro}</p>}

      <Button type="submit" className="h-11 w-full" disabled={enviando}>
        {enviando ? "Enviando..." : "Enviar link de acesso"}
      </Button>
    </form>
  );
}
