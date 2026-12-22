"use client";

import { useEffect, useState } from "react";
import { usePathname } from "next/navigation";
import { Phone, X } from "lucide-react";
import { notifyAuthSessionChanged } from "@/lib/auth-session-events";

const CHAVE_FECHADO = "ua_aviso_telefone_fechado";

/**
 * Contas sem telefone (criadas antes de ser obrigatório): cartão em baixo com campo rápido.
 * "Agora não" esconde-o até à próxima sessão do browser. Fica em baixo (não no topo) para não
 * chocar com o cabeçalho fixo nem com a foto da página inicial. Enquanto está visível marca
 * <html data-aviso-telefone>, para o convite "Instale a app" não aparecer por cima.
 */
export default function AvisoTelefone() {
  const pathname = usePathname();
  const [nome, setNome] = useState<string | null>(null);
  const [telefone, setTelefone] = useState("");
  const [erro, setErro] = useState<string | null>(null);
  const [aGuardar, setAGuardar] = useState(false);
  const [feito, setFeito] = useState(false);

  useEffect(() => {
    let cancelado = false;
    fetch("/api/auth/me", { cache: "no-store" })
      .then((r) => r.json())
      .then((d) => {
        if (cancelado) return;
        let esconder = false;
        try {
          esconder =
            sessionStorage.getItem(CHAVE_FECHADO) === "1" ||
            !localStorage.getItem("ua_cookie_consent_v1"); // não empilhar com o banner de cookies
        } catch {
          /* sem storage: mostra */
        }
        const u = d?.user as { name?: string; phone?: string | null } | null;
        setNome(u && !u.phone && !esconder ? (u.name ?? "") : null);
      })
      .catch(() => {});
    return () => {
      cancelado = true;
    };
  }, [pathname]);

  const visivel = nome !== null && !pathname.startsWith("/auth");

  useEffect(() => {
    const html = document.documentElement;
    if (visivel) html.dataset.avisoTelefone = "1";
    else delete html.dataset.avisoTelefone;
    return () => {
      delete html.dataset.avisoTelefone;
    };
  }, [visivel]);

  if (!visivel) return null;

  function fechar() {
    try {
      sessionStorage.setItem(CHAVE_FECHADO, "1");
    } catch {
      /* ignora */
    }
    setNome(null);
  }

  async function guardar(e: React.FormEvent) {
    e.preventDefault();
    setErro(null);
    setAGuardar(true);
    try {
      const res = await fetch("/api/auth/me/perfil", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name: nome, phone: telefone }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data.error ?? "Não foi possível guardar.");
      setFeito(true);
      notifyAuthSessionChanged();
      setTimeout(() => setNome(null), 2500);
    } catch (err) {
      setErro((err as Error).message);
    } finally {
      setAGuardar(false);
    }
  }

  return (
    <div
      role="dialog"
      aria-label="Adicionar telemóvel"
      className="fixed inset-x-3 bottom-3 z-[90] rounded-2xl border border-amber-200 bg-amber-50 p-4 shadow-xl sm:inset-x-auto sm:right-4 sm:w-[26rem]"
    >
      <button
        type="button"
        onClick={fechar}
        aria-label="Fechar"
        className="absolute right-2 top-2 rounded p-1 text-amber-900/60 hover:bg-amber-100"
      >
        <X className="h-4 w-4" />
      </button>
      <p className="flex items-start gap-2 pr-6 text-sm text-amber-900">
        <Phone className="mt-0.5 h-4 w-4 shrink-0" aria-hidden />
        {feito ? (
          <span className="font-medium">Obrigado! O seu telemóvel ficou guardado.</span>
        ) : (
          <span>
            <strong>Adicione o seu telemóvel</strong> para o podermos contactar sobre as suas reservas.
          </span>
        )}
      </p>
      {!feito && (
        <form onSubmit={guardar} className="mt-3 flex flex-wrap items-center gap-2">
          <input
            type="tel"
            required
            autoComplete="tel"
            inputMode="tel"
            aria-label="Telemóvel"
            placeholder="912 345 678"
            value={telefone}
            onChange={(e) => setTelefone(e.target.value)}
            className="min-w-0 flex-1 rounded-lg border border-amber-300 bg-white px-3 py-2 text-base focus:border-[#00923f] focus:outline-none focus:ring-1 focus:ring-[#00923f] sm:text-sm"
          />
          <button
            type="submit"
            disabled={aGuardar}
            className="rounded-lg bg-[#00923f] px-4 py-2 text-sm font-semibold text-white hover:bg-[#007a33] disabled:opacity-60"
          >
            {aGuardar ? "A guardar…" : "Guardar"}
          </button>
          <button type="button" onClick={fechar} className="w-full text-left text-sm text-amber-900 underline-offset-2 hover:underline sm:w-auto">
            Agora não
          </button>
          {erro && (
            <p role="alert" className="w-full text-xs text-red-700">
              {erro}
            </p>
          )}
        </form>
      )}
    </div>
  );
}
