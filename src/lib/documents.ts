import type { DocumentItem } from "./api";

/** Today's date as YYYY-MM-DD (local). */
export function todayISO(): string {
  const now = new Date();
  const offset = now.getTimezoneOffset();
  const local = new Date(now.getTime() - offset * 60_000);
  return local.toISOString().slice(0, 10);
}

/** Adds `dias` days to an ISO date (YYYY-MM-DD) and returns ISO. */
export function addDaysISO(fecha: string, dias: number): string {
  const date = new Date(`${fecha}T00:00:00`);
  if (Number.isNaN(date.getTime())) return fecha;
  date.setDate(date.getDate() + dias);
  const offset = date.getTimezoneOffset();
  const local = new Date(date.getTime() - offset * 60_000);
  return local.toISOString().slice(0, 10);
}

export function emptyItem(): DocumentItem {
  return { descripcion: "", cantidad: 1, valorUnitario: 0 };
}

export function computeTotal(items: DocumentItem[]): number {
  return items.reduce(
    (sum, item) => sum + item.cantidad * item.valorUnitario,
    0
  );
}
