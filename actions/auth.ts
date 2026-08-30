"use server";

import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { z } from "zod";

import { temSupabase } from "@/lib/supabase/config";
import { clienteDeServidor } from "@/lib/supabase/server";

export type ResultadoDeLogin =
  { ok: true; email: string } | { ok: false; erro: string };

const emailSchema = z.email("Informe um e-mail válido");

/** Onde o link do e-mail vai cair de volta. */
async function origem(): Promise<string> {
  const configurada = process.env.NEXT_PUBLIC_SITE_URL;
  if (configurada) return configurada.replace(/\/$/, "");

  const cabecalhos = await headers();
  const host = cabecalhos.get("x-forwarded-host") ?? cabecalhos.get("host");
  const protocolo = cabecalhos.get("x-forwarded-proto") ?? "http";

  return `${protocolo}://${host}`;
}

export async function enviarLinkDeAcesso(
  dados: unknown,
): Promise<ResultadoDeLogin> {
  if (!temSupabase()) {
    return {
      ok: false,
      erro: "O Supabase ainda não está configurado neste ambiente.",
    };
  }

  const analise = emailSchema.safeParse(dados);
  if (!analise.success) {
    return {
      ok: false,
      erro: analise.error.issues[0]?.message ?? "E-mail inválido",
    };
  }

  const supabase = await clienteDeServidor();
  const { error } = await supabase.auth.signInWithOtp({
    email: analise.data,
    options: {
      emailRedirectTo: `${await origem()}/auth/confirm?next=/today`,
    },
  });

  if (error) {
    return { ok: false, erro: `Não consegui enviar o link: ${error.message}` };
  }

  return { ok: true, email: analise.data };
}

export async function sair(): Promise<void> {
  if (temSupabase()) {
    const supabase = await clienteDeServidor();
    await supabase.auth.signOut();
  }

  redirect("/login");
}
