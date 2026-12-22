import { NextRequest } from "next/server";
import { getSessionFromRequest } from "@/lib/auth";
import { enviarPush } from "@/lib/notificacoes";
import { consumeRateLimitDb } from "@/lib/security";

/** Envia uma notificação de teste para os dispositivos do próprio utilizador. */
export async function POST(req: NextRequest) {
  const session = await getSessionFromRequest(req);
  if (!session) return Response.json({ error: "Não autenticado." }, { status: 401 });
  const limite = await consumeRateLimitDb({ key: `push:teste:${session.id}`, limit: 5, windowMs: 10 * 60 * 1000 });
  if (!limite.ok) return Response.json({ error: "Já enviou vários testes. Tente daqui a pouco." }, { status: 429 });
  const enviados = await enviarPush([session.id], {
    type: "TESTE",
    title: "Notificações ativas",
    body: "Vai receber aqui os avisos da Unidos de Avidos.",
    href: "/perfil",
  });
  if (enviados === 0) return Response.json({ error: "Não há notificações ativas neste dispositivo." }, { status: 400 });
  return Response.json({ enviados });
}
