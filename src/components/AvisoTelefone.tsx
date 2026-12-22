"use client";

import { useEffect, useState } from "react";
import { usePathname } from "next/navigation";
import { Phone, X } from "lucide-react";
import { notifyAuthSessionChanged } from "@/lib/auth-session-events";

const CHAVE_FECHADO = "ua_aviso_telefone_fechado";

/**
 * Contas sem telefone (criadas antes de ser obrigatório): aviso no topo com campo rápido.
 * "Agora não" esconde-o até à próxima sessão do browser.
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
        let fechado = false;
        try {
          fechado = sessionStorage.getItem(CHAVE_FECHADO) === "1";
        } catch {
          /* sem storage: mostra */
        }
        const u = d?.user as { name?: string; phone?: string | null } | null;
        setNome(u && !u.phone && !fechado ? (u.name ?? "") : null);
      })
      .catch(() => {});
    return () => {
      cancelado = true;
    };
  }, [pathname]);

  if (nome === null || pathname.startsWith("/auth")) return null;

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
    <div role="region" aria-label="Adicionar telefone" className="border-b border-amber-200 bg-amber-50">
      <div className="mx-auto flex max-w-7xl flex-col gap-3 px-4 py-3 sm:flex-row sm:items-center sm:px-6 lg:px-8">
        <p className="flex items-start gap-2 text-sm text-amber-900 sm:flex-1">
          <Phone className="mt-0.5 h-4 w-4 shrink-0" aria-hidden />
          {feito ? (
            <span className="font-medium">Obrigado! O seu telefone ficou guardado.</span>
          ) : (
            <span>
              <strong>Adicione o seu telemóvel</strong> para o podermos contactar sobre as suas reservas.
            </span>
          )}
        </p>
        {!feito && (
          <form onSubmit={guardar} className="flex flex-wrap items-center gap-2">
            <input
              type="tel"
              required
              autoComplete="tel"
              inputMode="tel"
              aria-label="Telemóvel"
              placeholder="912 345 678"
              value={telefone}
              onChange={(e) => setTelefone(e.target.value)}
              className="w-40 rounded-lg border border-amber-300 bg-white px-3 py-1.5 text-sm focus:border-[#00923f] focus:outline-none focus:ring-1 focus:ring-[#00923f]"
            />
            <button
              type="submit"
              disabled={aGuardar}
              className="rounded-lg bg-[#00923f] px-3 py-1.5 text-sm font-semibold text-white hover:bg-[#007a33] disabled:opacity-60"
            >
              {aGuardar ? "A guardar…" : "Guardar"}
            </button>
            <button type="button" onClick={fechar} className="rounded-lg px-2 py-1.5 text-sm text-amber-900 hover:bg-amber-100">
              Agora não
            </button>
            {erro && <p role="alert" className="w-full text-xs text-red-700">{erro}</p>}
          </form>
        )}
        {feito && (
          <button type="button" onClick={() => setNome(null)} aria-label="Fechar" className="self-end rounded p-1 text-amber-900 hover:bg-amber-100 sm:self-auto">
            <X className="h-4 w-4" />
          </button>
        )}
      </div>
    </div>
  );
}
