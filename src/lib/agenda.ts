// Eventos da Agenda (geridos no admin; ver lib/conteudos.ts → getEventos).
export type Evento = {
  /** Identificador (id na BD). */
  slug: string;
  titulo: string;
  /** Dia (ou primeiro dia) do evento, AAAA-MM-DD. */
  data: string;
  /** Último dia, AAAA-MM-DD, nos eventos de vários dias; null se for só um dia. */
  dataFim?: string | null;
  imagem: string;
  descricao: string;
};

function hojeLisboa(agora: Date): string {
  return new Intl.DateTimeFormat("en-CA", { timeZone: "Europe/Lisbon" }).format(agora); // AAAA-MM-DD
}

const ultimoDia = (e: Evento) => e.dataFim || e.data;

/** Eventos que ainda não acabaram (hora de Lisboa): os de vários dias aparecem até ao último dia. */
export function proximosEventos(eventos: Evento[], agora = new Date()): Evento[] {
  const hoje = hojeLisboa(agora);
  return eventos.filter((e) => ultimoDia(e) >= hoje).sort((a, b) => a.data.localeCompare(b.data));
}

/** O evento já começou e ainda não acabou (só nos de vários dias). */
export function eventoADecorrer(e: Evento, agora = new Date()): boolean {
  const hoje = hojeLisboa(agora);
  return !!e.dataFim && e.data <= hoje && hoje <= e.dataFim;
}

const fmt = (data: string, o: Intl.DateTimeFormatOptions) =>
  new Intl.DateTimeFormat("pt-PT", { ...o, timeZone: "UTC" }).format(new Date(`${data}T00:00:00Z`));

/** "10 de maio de 2026" */
export function formatarDataEvento(data: string): string {
  return fmt(data, { day: "numeric", month: "long", year: "numeric" });
}

/** "10 de maio de 2026", "10 a 12 de maio de 2026", "28 de junho a 2 de julho de 2026"… */
export function formatarPeriodoEvento(data: string, dataFim?: string | null): string {
  if (!dataFim || dataFim === data) return formatarDataEvento(data);
  const [a1, m1] = data.split("-");
  const [a2, m2] = dataFim.split("-");
  if (a1 === a2 && m1 === m2) return `${fmt(data, { day: "numeric" })} a ${formatarDataEvento(dataFim)}`;
  if (a1 === a2) return `${fmt(data, { day: "numeric", month: "long" })} a ${formatarDataEvento(dataFim)}`;
  return `${formatarDataEvento(data)} a ${formatarDataEvento(dataFim)}`;
}
