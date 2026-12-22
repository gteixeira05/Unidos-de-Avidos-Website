import { NextRequest } from "next/server";
import { prisma } from "@/lib/prisma";
import { logAdminAction } from "@/lib/admin-audit";
import { exigirAdmin, texto } from "@/lib/conteudos-admin";
import { notificar } from "@/lib/notificacoes";

// Só quem aceitou "comunicações da associação" (consentimento RGPD já existente no registo/perfil).
const destinatarios = { emailComunicacoesConsent: true } as const;

/** Quantas pessoas recebem um aviso, e quantas têm notificações no telemóvel. */
export async function GET(req: NextRequest) {
  const s = await exigirAdmin(req);
  if (s instanceof Response) return s;
  const [pessoas, comPush] = await Promise.all([
    prisma.user.count({ where: destinatarios }),
    prisma.user.count({ where: { ...destinatarios, pushSubscricoes: { some: {} } } }),
  ]);
  return Response.json({ pessoas, comPush });
}

export async function POST(req: NextRequest) {
  const s = await exigirAdmin(req);
  if (s instanceof Response) return s;
  const body = await req.json().catch(() => ({}));
  const titulo = texto(body?.titulo, 80);
  const mensagem = texto(body?.mensagem, 300);
  const link = texto(body?.link, 300);
  if (!titulo || !mensagem) return Response.json({ error: "Escreva o título e a mensagem." }, { status: 400 });
  if (link && !link.startsWith("/")) {
    return Response.json({ error: "O link tem de ser uma página do site (ex.: /agenda)." }, { status: 400 });
  }

  const ids = (await prisma.user.findMany({ where: destinatarios, select: { id: true } })).map((u) => u.id);
  await notificar(ids, { type: "AVISO", title: titulo, body: mensagem, href: link ?? "/" });
  await logAdminAction(s, {
    action: "AVISO_ENVIADO",
    entityType: "AVISO",
    description: `Enviou o aviso "${titulo}" a ${ids.length} pessoa(s).`,
  });
  return Response.json({ enviados: ids.length });
}
