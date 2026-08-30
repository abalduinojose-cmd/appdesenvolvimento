"use client";

import { useEffect } from "react";

/**
 * Registra o service worker só em produção: em desenvolvimento ele atrapalha o
 * hot reload e não traz nada.
 */
export function RegistrarServiceWorker() {
  useEffect(() => {
    if (process.env.NODE_ENV !== "production") return;
    if (!("serviceWorker" in navigator)) return;

    const registrar = () => {
      navigator.serviceWorker.register("/sw.js").catch(() => {
        // sem service worker o app continua funcionando, só não instala
      });
    };

    if (document.readyState === "complete") registrar();
    else window.addEventListener("load", registrar, { once: true });
  }, []);

  return null;
}
