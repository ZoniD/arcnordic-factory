import type { Byggesag } from "./data/sager";

/** Sorterer stigende efter deadline, ved lighed efter id. Muterer ikke input. */
export function sorterSager(sager: readonly Byggesag[]): Byggesag[] {
  return [...sager].sort((a, b) =>
    a.deadline < b.deadline ? -1 : a.deadline > b.deadline ? 1 : a.id < b.id ? -1 : a.id > b.id ? 1 : 0,
  );
}

/** Formaterer ISO-dato (YYYY-MM-DD) som dd.mm.åååå. */
export function formaterDeadline(iso: string): string {
  const [aar, md, dag] = iso.split("-");
  return `${dag}.${md}.${aar}`;
}
