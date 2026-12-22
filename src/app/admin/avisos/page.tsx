"use client";

import { useEffect, useState } from "react";
import AdminTitulo from "@/components/admin/AdminTitulo";
import { btnPrimario, Campo, cartao, inputClass, Mensagem, pedido } from "@/components/admin/Form";

export default function AdminAvisosPage() {
  const [contagem, setContagem] = useState<{ pessoas: number; comPush: number } | null>(null);
  const [titulo, setTitulo] = useState("");
  const [mensagem, setMensagem] = useState("");
  const [link, setLink] = useState("");
  const [erro, setErro] = useState<string | null>(null);
  const [ok, setOk] = useState<string | null>(null);
  const [aEnviar, setAEnviar] = useState(false);

  useEffect(() => {
    pedido<{ pessoas: number; comPush: number }>("/api/admin/avisos").then(setContagem).catch((e) => setErro(e.message));
  }, []);

  async function enviar(e: React.FormEvent) {
    e.preventDefault();
    if (!confirm(`Enviar este aviso a ${contagem?.pessoas ?? "todas as"} pessoa(s)? Não é possível anular.`)) return;
    setErro(null);
    setOk(null);
    setAEnviar(true);
    try {
      const r = await pedido<{ enviados: number }>("/api/admin/avisos", {
        method: "POST",
        body: JSON.stringify({ titulo, mensagem, link }),
      });
      setOk(`Aviso enviado a ${r.enviados} pessoa(s).`);
      setTitulo("");
      setMensagem("");
      setLink("");
    } catch (err) {
      setErro((err as Error).message);
    } finally {
      setAEnviar(false);
    }
  }

  return (
    <div className="min-w-0 max-w-2xl">
      <AdminTitulo
        titulo="Enviar aviso"
        descricao="Aparece nas notificações do site e chega ao telemóvel de quem ativou as notificações. Só vai para quem aceitou receber comunicações da associação."
      />
      {contagem && (
        <p className="mb-4 rounded-lg bg-gray-50 px-3 py-2 text-sm text-gray-700">
          <strong>{contagem.pessoas}</strong> pessoa(s) recebem avisos · <strong>{contagem.comPush}</strong> com notificações no telemóvel
        </p>
      )}
      <form onSubmit={enviar} className={`${cartao} space-y-4`}>
        <Mensagem erro={erro} ok={ok} />
        <Campo id="aviso-titulo" label="Título" ajuda={`${titulo.length}/80`}>
          <input id="aviso-titulo" required maxLength={80} value={titulo} onChange={(e) => setTitulo(e.target.value)} placeholder="Ex.: Novas datas na Agenda" className={inputClass} />
        </Campo>
        <Campo id="aviso-msg" label="Mensagem" ajuda={`${mensagem.length}/300 — curta, como uma notificação de telemóvel.`}>
          <textarea id="aviso-msg" required maxLength={300} rows={3} value={mensagem} onChange={(e) => setMensagem(e.target.value)} className={inputClass} />
        </Campo>
        <Campo id="aviso-link" label="Abrir ao tocar (opcional)" ajuda="Uma página do site, ex.: /agenda ou /aluguer-roupas.">
          <input id="aviso-link" value={link} onChange={(e) => setLink(e.target.value)} placeholder="/agenda" className={inputClass} />
        </Campo>
        <button type="submit" disabled={aEnviar || !contagem?.pessoas} className={btnPrimario}>
          {aEnviar ? "A enviar…" : "Enviar aviso"}
        </button>
      </form>
    </div>
  );
}
