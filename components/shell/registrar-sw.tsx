"use client";

import { useEffect } from "react";

import { BASE } from "@/lib/supabase/config";

/**
 * Registra o service worker só em produção: em desenvolvimento ele atrapalha o
 * hot reload e não traz nada. O caminho carrega o basePath porque em subpasta o
 * escopo do worker é a subpasta, não a raiz do domínio.
 */
export function RegistrarServiceWorker() {
  useEffect(() => {
    if (process.env.NODE_ENV !== "production") return;
    if (!("serviceWorker" in navigator)) return;

    const registrar = () => {
      navigator.serviceWorker
        .register(`${BASE}/sw.js`, { scope: `${BASE}/` })
        .catch(() => {
          // sem service worker o app continua funcionando, só não instala
        });
    };

    if (document.readyState === "complete") registrar();
    else window.addEventListener("load", registrar, { once: true });
  }, []);

  return null;
}
