import webpush from "web-push";
import { prisma } from "@/lib/prisma";

/**
 * Notificações: ficam no "sininho" do site e, para quem ativou, chegam ao telemóvel como push.
 * Usar sempre `notificar()` em vez de criar `prisma.notification` à mão.
 */
export type NovaNotificacao = { type: string; title: string; body?: string; href?: string };

let vapidPronto: boolean | null = null;
function pushConfigurado(): boolean {
  if (vapidPronto === null) {
    const pub = process.env.NEXT_PUBLIC_VAPID_PUBLIC_KEY;
    const priv = process.env.VAPID_PRIVATE_KEY;
    vapidPronto = Boolean(pub && priv);
    if (vapidPronto) webpush.setVapidDetails(process.env.VAPID_SUBJECT || "mailto:unidosdeavidos@gmail.com", pub!, priv!);
  }
  return vapidPronto;
}

export async function notificar(userIds: (string | null | undefined)[], n: NovaNotificacao): Promise<void> {
  const ids = [...new Set(userIds.filter((x): x is string => !!x))];
  if (ids.length === 0) return;
  await prisma.notification.createMany({ data: ids.map((userId) => ({ userId, ...n })) });
  await enviarPush(ids, n).catch((e) => console.error("Erro ao enviar push:", e));
}

/** Só push (sem criar notificação no site). Subscrições que já não existem são apagadas. */
export async function enviarPush(userIds: string[], n: NovaNotificacao): Promise<number> {
  if (!pushConfigurado() || userIds.length === 0) return 0;
  const subs = await prisma.pushSubscricao.findMany({ where: { userId: { in: userIds } } });
  const payload = JSON.stringify({ title: n.title, body: n.body ?? "", url: n.href ?? "/" });
  let enviados = 0;
  await Promise.all(
    subs.map(async (s) => {
      try {
        await webpush.sendNotification({ endpoint: s.endpoint, keys: { p256dh: s.p256dh, auth: s.auth } }, payload, {
          TTL: 60 * 60 * 24,
          urgency: "normal",
        });
        enviados++;
      } catch (e) {
        const status = (e as { statusCode?: number }).statusCode;
        // 404/410: o utilizador desinstalou ou retirou a permissão.
        if (status === 404 || status === 410) await prisma.pushSubscricao.delete({ where: { id: s.id } }).catch(() => {});
        else console.error("Push falhou:", status, (e as Error).message);
      }
    })
  );
  return enviados;
}

export function tituloEstadoReserva(estado: string): string {
  if (estado === "APROVADA") return "Reserva aprovada";
  if (estado === "REJEITADA") return "Pedido de reserva recusado";
  if (estado === "CANCELADA") return "Reserva cancelada";
  return "Atualização do seu pedido de reserva";
}
