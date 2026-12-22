import { NextRequest } from "next/server";
import { prisma } from "@/lib/prisma";
import { notificar } from "@/lib/notificacoes";
import { getAdminTeamForReservaNotify } from "@/lib/admin-notify-recipients";

/** "AAAA-MM-DD" em Lisboa, deslocado `dias`. */
function diaLisboa(dias = 0): string {
  const hoje = new Intl.DateTimeFormat("en-CA", { timeZone: "Europe/Lisbon" }).format(new Date());
  const d = new Date(`${hoje}T00:00:00Z`);
  d.setUTCDate(d.getUTCDate() + dias);
  return d.toISOString().slice(0, 10);
}
const intervalo = (dia: string) => ({ gte: new Date(`${dia}T00:00:00Z`), lt: new Date(new Date(`${dia}T00:00:00Z`).getTime() + 864e5) });

/**
 * Corre todos os dias (vercel.json). Clientes: lembrete na véspera do levantamento e no último dia.
 * Equipa: resumo dos levantamentos e devoluções do dia.
 */
export async function GET(req: NextRequest) {
  const secret = process.env.CRON_SECRET ?? "";
  if (!secret) return Response.json({ error: "CRON_SECRET não configurado." }, { status: 500 });
  if ((req.headers.get("authorization") ?? "") !== `Bearer ${secret}`) {
    return Response.json({ error: "Sem permissões." }, { status: 403 });
  }

  const hoje = diaLisboa(0);
  const amanha = diaLisboa(1);
  const base = { estado: "APROVADA", arquivada: false };
  const select = { userId: true, roupa: { select: { tema: true, ano: true } } } as const;

  const [comecamAmanha, comecamHoje, acabamHoje] = await Promise.all([
    prisma.reserva.findMany({ where: { ...base, dataInicio: intervalo(amanha) }, select }),
    prisma.reserva.count({ where: { ...base, dataInicio: intervalo(hoje) } }),
    prisma.reserva.findMany({ where: { ...base, dataFim: intervalo(hoje) }, select }),
  ]);

  for (const r of comecamAmanha) {
    await notificar([r.userId], {
      type: "LEMBRETE_LEVANTAMENTO",
      title: "A sua reserva começa amanhã",
      body: `Roupa ${r.roupa.tema} (${r.roupa.ano}). Se ainda não combinou o levantamento, fale connosco.`,
      href: "/perfil#sec-reservas",
    });
  }
  for (const r of acabamHoje) {
    await notificar([r.userId], {
      type: "LEMBRETE_DEVOLUCAO",
      title: "A sua reserva termina hoje",
      body: `Devolva a roupa ${r.roupa.tema} (${r.roupa.ano}) até 2 dias depois para receber a caução de 100 €.`,
      href: "/perfil#sec-reservas",
    });
  }

  if (comecamHoje + acabamHoje.length > 0) {
    const partes = [
      comecamHoje && `${comecamHoje} levantamento${comecamHoje > 1 ? "s" : ""}`,
      acabamHoje.length && `${acabamHoje.length} devoluç${acabamHoje.length > 1 ? "ões" : "ão"}`,
    ].filter(Boolean);
    await notificar(
      (await getAdminTeamForReservaNotify()).map((a) => a.id),
      { type: "RESUMO_DIA", title: "Reservas de hoje", body: `Hoje: ${partes.join(" e ")}.`, href: "/admin/reservas/alugadas" }
    );
  }

  return Response.json({ hoje, lembretesLevantamento: comecamAmanha.length, lembretesDevolucao: acabamHoje.length, levantamentosHoje: comecamHoje });
}
