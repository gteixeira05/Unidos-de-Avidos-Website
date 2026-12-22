import { NextRequest } from "next/server";
import { prisma } from "@/lib/prisma";
import { getSessionFromRequest } from "@/lib/auth";

/** Guarda a subscrição push deste dispositivo para o utilizador com sessão. */
export async function POST(req: NextRequest) {
  const session = await getSessionFromRequest(req);
  if (!session) return Response.json({ error: "Inicie sessão para ativar notificações." }, { status: 401 });

  const body = await req.json().catch(() => ({}));
  const sub = body?.subscription;
  const endpoint = typeof sub?.endpoint === "string" ? sub.endpoint : "";
  const p256dh = typeof sub?.keys?.p256dh === "string" ? sub.keys.p256dh : "";
  const auth = typeof sub?.keys?.auth === "string" ? sub.keys.auth : "";
  if (!endpoint.startsWith("https://") || endpoint.length > 1000 || !p256dh || !auth) {
    return Response.json({ error: "Subscrição inválida." }, { status: 400 });
  }

  // O mesmo dispositivo pode mudar de conta: o endpoint passa a ser deste utilizador.
  await prisma.pushSubscricao.upsert({
    where: { endpoint },
    create: { endpoint, p256dh, auth, userId: session.id },
    update: { p256dh, auth, userId: session.id },
  });
  return Response.json({ success: true });
}

/** Desativa as notificações neste dispositivo. */
export async function DELETE(req: NextRequest) {
  const session = await getSessionFromRequest(req);
  if (!session) return Response.json({ error: "Não autenticado." }, { status: 401 });
  const body = await req.json().catch(() => ({}));
  const endpoint = typeof body?.endpoint === "string" ? body.endpoint : "";
  await prisma.pushSubscricao.deleteMany({ where: { endpoint, userId: session.id } });
  return Response.json({ success: true });
}
