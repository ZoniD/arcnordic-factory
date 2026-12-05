import { TJEKLISTE_PUNKTER } from "./tjekliste";

export function lagerNoegle(sagId: string): string {
  return `checklist-${sagId}`;
}

function lager(): Storage | null {
  try {
    return typeof localStorage === "undefined" ? null : localStorage;
  } catch {
    return null;
  }
}

/** Gemmer som JSON: { "<punkt>": true } for hvert afkrydset punkt. */
export function gemTjekliste(sagId: string, afkrydsede: ReadonlySet<string>): void {
  const data: Record<string, boolean> = {};
  for (const p of afkrydsede) data[p] = true;
  try {
    lager()?.setItem(lagerNoegle(sagId), JSON.stringify(data));
  } catch {
    // Lager fuldt eller blokeret: ignorer
  }
}

/** Indlæser afkrydsninger. Ugyldig JSON eller forkert struktur giver tom standardtilstand. */
export function indlaesTjekliste(sagId: string): Set<string> {
  try {
    const raw = lager()?.getItem(lagerNoegle(sagId));
    if (!raw) return new Set();
    const data: unknown = JSON.parse(raw);
    if (typeof data !== "object" || data === null || Array.isArray(data)) return new Set();
    const gyldige: readonly string[] = TJEKLISTE_PUNKTER;
    const resultat = new Set<string>();
    for (const [punkt, vaerdi] of Object.entries(data)) {
      if (typeof vaerdi !== "boolean") return new Set();
      if (vaerdi && gyldige.includes(punkt)) resultat.add(punkt);
    }
    return resultat;
  } catch {
    return new Set();
  }
}

export function rydTjekliste(sagId: string): void {
  try {
    lager()?.removeItem(lagerNoegle(sagId));
  } catch {
    // ignorer
  }
}
