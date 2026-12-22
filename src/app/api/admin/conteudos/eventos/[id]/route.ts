import { NextRequest } from "next/server";
import { prisma } from "@/lib/prisma";
import { logAdminAction } from "@/lib/admin-audit";
import { diaValido, exigirAdmin, revalidarConteudos, texto } from "@/lib/conteudos-admin";

export async function PATCH(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const s = await exigirAdmin(req);
  if (s instanceof Response) return s;
  const { id } = await params;
  const body = await req.json().catch(() => ({}));
  const titulo = texto(body?.titulo, 120);
  const data = diaValido(body?.data);
  if (!titulo || !data) return Response.json({ error: "Indique o título e a data." }, { status: 400 });
  const dataFim = body?.dataFim ? diaValido(body.dataFim) : null;
  if (body?.dataFim && !dataFim) return Response.json({ error: "Data de fim inválida." }, { status: 400 });
  if (dataFim && dataFim < data) {
    return Response.json({ error: "A data de fim tem de ser igual ou depois da data de início." }, { status: 400 });
  }

  const evento = await prisma.evento
    .update({
      where: { id },
      data: { titulo, data, dataFim: dataFim && +dataFim !== +data ? dataFim : null, descricao: texto(body?.descricao, 1000), imagemUrl: texto(body?.imagemUrl, 1000) },
    })
    .catch(() => null);
  if (!evento) return Response.json({ error: "Evento não encontrado." }, { status: 404 });
  await logAdminAction(s, { action: "EVENTO_UPDATE", entityType: "EVENTO", entityId: id, description: `Editou o evento ${titulo}.` });
  revalidarConteudos();
  return Response.json({ evento });
}

export async function DELETE(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const s = await exigirAdmin(req);
  if (s instanceof Response) return s;
  const { id } = await params;
  const evento = await prisma.evento.delete({ where: { id } }).catch(() => null);
  if (!evento) return Response.json({ error: "Evento não encontrado." }, { status: 404 });
  await logAdminAction(s, { action: "EVENTO_DELETE", entityType: "EVENTO", entityId: id, description: `Apagou o evento ${evento.titulo}.` });
  revalidarConteudos();
  return Response.json({ success: true });
}
