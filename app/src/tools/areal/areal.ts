export type RumInput = { navn: string; laengde: string | number; bredde: string | number };
export type RumAreal = { navn: string; areal: number };
export type ArealResultat = { rum: RumAreal[]; samlet: number };

const afrund = (x: number) => Math.round((x + Number.EPSILON) * 100) / 100;

function parseMaal(vaerdi: string | number, navn: string, felt: "længde" | "bredde"): number {
  const tekst = typeof vaerdi === "number" ? String(vaerdi) : vaerdi.trim().replace(",", ".");
  if (tekst === "") throw new Error(`${felt} mangler for rummet "${navn}".`);
  const tal = Number(tekst);
  if (!Number.isFinite(tal)) throw new Error(`${felt} for rummet "${navn}" er ikke et tal.`);
  if (tal < 0) throw new Error(`${felt} for rummet "${navn}" må ikke være negativ.`);
  if (tal === 0) throw new Error(`${felt} for rummet "${navn}" skal være større end 0 m.`);
  return tal;
}

export function beregnAreal(rum: RumInput[]): ArealResultat {
  const raekker = rum.map((r) => {
    const navn = r.navn.trim();
    if (navn === "") throw new Error("Rummet mangler et navn.");
    const areal = parseMaal(r.laengde, navn, "længde") * parseMaal(r.bredde, navn, "bredde");
    return { navn, areal: afrund(areal) };
  });
  const samlet = afrund(raekker.reduce((sum, r) => sum + r.areal, 0));
  return { rum: raekker, samlet };
}

export const formaterAreal = (x: number) =>
  `${x.toLocaleString("da-DK", { minimumFractionDigits: 2, maximumFractionDigits: 2 })} m²`;
