import type { Byggesag } from "./sager";

export type Deadlineadvarsel = "overskredet" | "snart" | null;

const DAGE_FREM = 7;
const MS_PR_DAG = 24 * 60 * 60 * 1000;

function dagtal(iso: string): number {
  const [aar, maaned, dag] = iso.split("-").map(Number);
  return Date.UTC(aar, maaned - 1, dag) / MS_PR_DAG;
}

/**
 * Ren funktion. `iDag` er en ISO-dato (YYYY-MM-DD).
 * overskredet: deadline før i dag. snart: i dag til og med 7 dage frem.
 * Afsluttede sager advares ikke.
 */
export function deadlineAdvarsel(
  sag: Pick<Byggesag, "deadline" | "status">,
  iDag: string,
): Deadlineadvarsel {
  if (sag.status === "Afsluttet") return null;
  const diff = dagtal(sag.deadline) - dagtal(iDag);
  if (diff < 0) return "overskredet";
  if (diff <= DAGE_FREM) return "snart";
  return null;
}
