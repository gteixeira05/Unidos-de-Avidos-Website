"use client";

import { useEffect, useState, useSyncExternalStore } from "react";
import { Bell, BellOff, Share, SquarePlus } from "lucide-react";
import { chaveVapid, eApp, eIOS, eIOSForaDoSafari, pushSuportado, registoSW } from "@/lib/pwa";

type Ambiente = "sem-suporte" | "ios-instalar" | "bloqueadas" | "ok";

const semSubscricao = () => () => {};
function lerAmbiente(): Ambiente {
  if (eIOS() && !eApp()) return "ios-instalar"; // no iPhone só funciona na app instalada
  if (!pushSuportado() || !process.env.NEXT_PUBLIC_VAPID_PUBLIC_KEY) return "sem-suporte";
  if (Notification.permission === "denied") return "bloqueadas";
  return "ok";
}

/** Cartão do perfil: ativar/desativar notificações push neste dispositivo. */
export default function AtivarNotificacoes() {
  const ambiente = useSyncExternalStore(semSubscricao, lerAmbiente, () => null);
  const [ativas, setAtivas] = useState<boolean | null>(null);
  const [aTrabalhar, setATrabalhar] = useState(false);
  const [msg, setMsg] = useState<{ tipo: "ok" | "erro"; texto: string } | null>(null);

  useEffect(() => {
    if (ambiente !== "ok") return;
    registoSW()
      .then((reg) => reg?.pushManager.getSubscription())
      .then((s) => setAtivas(Boolean(s)))
      .catch(() => setAtivas(false));
  }, [ambiente]);

  async function ativar() {
    setMsg(null);
    setATrabalhar(true);
    try {
      const permissao = await Notification.requestPermission();
      if (permissao !== "granted") {
        setMsg({ tipo: "erro", texto: "Não autorizou as notificações. Pode mudar isso nas definições do browser." });
        return;
      }
      const reg = await registoSW();
      if (!reg) throw new Error("O browser não suporta notificações.");
      await navigator.serviceWorker.ready;
      const sub =
        (await reg.pushManager.getSubscription()) ??
        (await reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: chaveVapid() }));
      const res = await fetch("/api/push", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ subscription: sub.toJSON() }),
      });
      if (!res.ok) throw new Error((await res.json().catch(() => ({}))).error ?? "Não foi possível ativar.");
      setAtivas(true);
      setMsg({ tipo: "ok", texto: "Notificações ativadas neste dispositivo." });
    } catch (e) {
      setMsg({ tipo: "erro", texto: (e as Error).message });
    } finally {
      setATrabalhar(false);
    }
  }

  async function desativar() {
    setMsg(null);
    setATrabalhar(true);
    try {
      const sub = await (await registoSW())?.pushManager.getSubscription();
      if (sub) {
        await fetch("/api/push", {
          method: "DELETE",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ endpoint: sub.endpoint }),
        });
        await sub.unsubscribe();
      }
      setAtivas(false);
      setMsg({ tipo: "ok", texto: "Notificações desativadas neste dispositivo." });
    } finally {
      setATrabalhar(false);
    }
  }

  async function testar() {
    setMsg(null);
    const res = await fetch("/api/push/teste", { method: "POST" });
    const d = await res.json().catch(() => ({}));
    setMsg(
      res.ok && d.enviados > 0
        ? { tipo: "ok", texto: "Enviámos uma notificação de teste. Deve chegar em segundos." }
        : { tipo: "erro", texto: d.error ?? "Não foi possível enviar o teste." }
    );
  }

  if (ambiente === null) return null;

  return (
    <div id="sec-push" className="scroll-mt-28 space-y-3 rounded-xl border border-gray-200 bg-white p-6 shadow-sm">
      <h2 className="flex items-center gap-2 text-lg font-semibold text-[#00923f]">
        <Bell className="h-5 w-5" aria-hidden /> Notificações no telemóvel
      </h2>
      <p className="text-sm text-gray-600">
        Receba avisos como numa app: estado das suas reservas, pagamentos, lembretes e novidades da associação.
      </p>

      {ambiente === "ios-instalar" && (
        <div className="rounded-lg bg-gray-50 p-4 text-sm text-gray-700">
          <p className="font-medium text-gray-900">No iPhone, instale primeiro a app:</p>
          <ol className="mt-2 list-decimal space-y-1.5 pl-5">
            <li>
              Abra este site no <strong>Safari</strong>
              {eIOSForaDoSafari() && " (está noutro browser: copie o endereço e abra-o no Safari)"}.
            </li>
            <li>
              Toque em <Share className="inline h-4 w-4 align-[-2px]" aria-label="Partilhar" /> <strong>Partilhar</strong>.
            </li>
            <li>
              Escolha <SquarePlus className="inline h-4 w-4 align-[-2px]" aria-hidden />{" "}
              <strong>Adicionar ao ecrã principal</strong>.
            </li>
            <li>Abra a app &quot;Unidos Avidos&quot; no ecrã principal, entre na conta e volte aqui.</li>
          </ol>
          <p className="mt-2 text-xs text-gray-500">Requer iOS 16.4 ou mais recente.</p>
        </div>
      )}

      {ambiente === "sem-suporte" && (
        <p className="text-sm text-gray-500">Este browser não suporta notificações. Experimente o Chrome, o Edge ou o Safari.</p>
      )}

      {ambiente === "bloqueadas" && (
        <p className="flex items-start gap-2 text-sm text-gray-700">
          <BellOff className="mt-0.5 h-4 w-4 shrink-0 text-gray-400" aria-hidden />
          As notificações estão bloqueadas para este site. Ative-as nas definições do browser (ou do telemóvel) e recarregue a página.
        </p>
      )}

      {ambiente === "ok" && ativas !== null && (
        <div className="flex flex-wrap items-center gap-2">
          {ativas ? (
            <>
              <span className="rounded-full bg-green-50 px-2.5 py-1 text-xs font-semibold text-green-800">Ativas neste dispositivo</span>
              <button type="button" onClick={testar} className="rounded-lg border border-gray-300 px-3 py-1.5 text-sm font-medium text-gray-700 hover:bg-gray-50">
                Enviar teste
              </button>
              <button type="button" onClick={desativar} disabled={aTrabalhar} className="rounded-lg px-3 py-1.5 text-sm text-gray-600 hover:bg-gray-100 disabled:opacity-60">
                Desativar
              </button>
            </>
          ) : (
            <button
              type="button"
              onClick={ativar}
              disabled={aTrabalhar}
              className="rounded-lg bg-[#00923f] px-4 py-2 text-sm font-semibold text-white hover:bg-[#007a33] disabled:opacity-60"
            >
              {aTrabalhar ? "A ativar…" : "Ativar notificações"}
            </button>
          )}
        </div>
      )}

      {msg && (
        <p role="status" className={`text-sm ${msg.tipo === "ok" ? "text-green-700" : "text-red-600"}`}>
          {msg.texto}
        </p>
      )}
    </div>
  );
}
