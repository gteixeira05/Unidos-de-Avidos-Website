"use client";

import { useEffect } from "react";
import { registoSW } from "@/lib/pwa";

/** Regista o service worker (notificações push e app instalável). Não mostra nada. */
export default function RegistarServiceWorker() {
  useEffect(() => {
    registoSW().catch(() => {});
  }, []);
  return null;
}
