export const TJEKLISTE_PUNKTER = [
  "Tilsyn aftalt",
  "Tegninger modtaget",
  "Myndighed kontaktet",
  "Mangelliste sendt",
  "Aflevering godkendt",
] as const;

export type TjeklistePunkt = (typeof TJEKLISTE_PUNKTER)[number];

export function togglePunkt(afkrydsede: ReadonlySet<string>, punkt: string): Set<string> {
  const next = new Set(afkrydsede);
  if (next.has(punkt)) next.delete(punkt);
  else next.add(punkt);
  return next;
}
