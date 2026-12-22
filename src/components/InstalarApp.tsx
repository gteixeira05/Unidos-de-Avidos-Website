"use client";

import { useEffect, useState, useSyncExternalStore } from "react";
import { usePathname } from "next/navigation";
import { Share, SquarePlus, X } from "lucide-react";
import { eApp, eIOS, eIOSForaDoSafari } from "@/lib/pwa";

const CHAVE = "ua_instalar_app_fechado_ate";
const DIAS_ESCONDIDO = 30;

type EventoInstalar = Event & { prompt: () => Promise<void>; userChoice: Promise<{ outcome: string }> };

const semSubscricao = () => () => {};
function deveMostrar(): "ios" | "ios-outro" | "android" | null {
  if (eApp() || !window.matchMedia("(max-width: 900px)").matches) return null;
  try {
    if (Number(localStorage.getItem(CHAVE) ?? 0) > Date.now()) return null;
    if (!localStorage.getItem("ua_cookie_consent_v1")) return null; // não empilhar com o banner de cookies
  } catch {
    /* sem storage: mostra */
  }
  if (eIOS()) return eIOSForaDoSafari() ? "ios-outro" : "ios";
  return "android";
}

/** Convite discreto (só telemóvel) para instalar o site como app. Fecha por 30 dias. */
export default function InstalarApp() {
  const pathname = usePathname();
  const tipo = useSyncExternalStore(semSubscricao, deveMostrar, () => null);
  const [evento, setEvento] = useState<EventoInstalar | null>(null);
  const [fechado, setFechado] = useState(false);

  useEffect(() => {
    const guardar = (e: Event) => {
      e.preventDefault(); // mostramos o nosso botão em vez da barra do Chrome
      setEvento(e as EventoInstalar);
    };
    window.addEventListener("beforeinstallprompt", guardar);
    return () => window.removeEventListener("beforeinstallprompt", guardar);
  }, []);

  // No Android só faz sentido quando o Chrome diz que dá para instalar.
  if (fechado || !tipo || (tipo === "android" && !evento) || pathname.startsWith("/admin")) return null;

  function fechar() {
    try {
      localStorage.setItem(CHAVE, String(Date.now() + DIAS_ESCONDIDO * 864e5));
    } catch {
      /* ignora */
    }
    setFechado(true);
  }

  async function instalar() {
    if (!evento) return;
    await evento.prompt();
    await evento.userChoice.catch(() => null);
    setEvento(null);
    fechar();
  }

  return (
    <div
      role="dialog"
      aria-label="Instalar a app"
      className="fixed inset-x-3 bottom-3 z-[90] rounded-2xl border border-gray-200 bg-white p-4 shadow-xl sm:inset-x-auto sm:right-4 sm:w-96 [html[data-aviso-telefone]_&]:hidden"
    >
      <button type="button" onClick={fechar} aria-label="Fechar" className="absolute right-2 top-2 rounded p-1 text-gray-400 hover:bg-gray-100">
        <X className="h-4 w-4" />
      </button>
      <div className="flex gap-3 pr-5">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src="/icons/icon-192.png" alt="" className="h-12 w-12 shrink-0 rounded-xl border border-gray-100" />
        <div className="text-sm text-gray-700">
          <p className="font-semibold text-gray-900">Instale a app Unidos de Avidos</p>
          {tipo === "android" ? (
            <>
              <p className="mt-0.5">Acesso rápido no ecrã principal e notificações das suas reservas.</p>
              <button
                type="button"
                onClick={instalar}
                className="mt-2 rounded-lg bg-[#00923f] px-4 py-1.5 text-sm font-semibold text-white hover:bg-[#007a33]"
              >
                Instalar
              </button>
            </>
          ) : tipo === "ios-outro" ? (
            <p className="mt-0.5">
              No iPhone, abra este site no <strong>Safari</strong> e toque em{" "}
              <Share className="inline h-4 w-4 align-[-2px]" aria-label="Partilhar" /> →{" "}
              <strong>Adicionar ao ecrã principal</strong>. É no Safari que as notificações funcionam.
            </p>
          ) : (
            <p className="mt-0.5">
              Toque em <Share className="inline h-4 w-4 align-[-2px]" aria-label="Partilhar" /> e depois em{" "}
              <SquarePlus className="inline h-4 w-4 align-[-2px]" aria-hidden /> <strong>Adicionar ao ecrã principal</strong>. Depois
              ative as notificações no seu perfil.
            </p>
          )}
        </div>
      </div>
    </div>
  );
}
