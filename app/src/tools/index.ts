// Register over værktøjer. Fabrikken tilføjer nye værktøjer her.
export type Vaerktoej = { id: string; navn: string; beskrivelse: string };
export const vaerktoejer: Vaerktoej[] = [
  { id: "areal", navn: "Arealberegner", beskrivelse: "Areal pr. rum og samlet i m²" },
];
