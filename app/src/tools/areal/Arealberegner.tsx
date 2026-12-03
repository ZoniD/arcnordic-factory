import { useState } from "react";
import { beregnAreal, formaterAreal, type ArealResultat, type RumInput } from "./areal";

const tomtRum = (): RumInput => ({ navn: "", laengde: "", bredde: "" });

export function Arealberegner() {
  const [rum, setRum] = useState<RumInput[]>([tomtRum()]);
  const [resultat, setResultat] = useState<ArealResultat | null>(null);
  const [fejl, setFejl] = useState<string | null>(null);

  const opdater = (i: number, felt: keyof RumInput, v: string) =>
    setRum(rum.map((r, j) => (j === i ? { ...r, [felt]: v } : r)));

  const beregn = () => {
    try {
      setResultat(beregnAreal(rum));
      setFejl(null);
    } catch (e) {
      setResultat(null);
      setFejl(e instanceof Error ? e.message : String(e));
    }
  };

  return (
    <section className="kort">
      <h2>Arealberegner</h2>
      {rum.map((r, i) => (
        <div className="rum" key={i}>
          <input className="felt" aria-label="Navn" placeholder="Navn" value={r.navn} onChange={(e) => opdater(i, "navn", e.target.value)} />{" "}
          <input className="felt" aria-label="Længde (m)" placeholder="Længde (m)" value={r.laengde} onChange={(e) => opdater(i, "laengde", e.target.value)} />{" "}
          <input className="felt" aria-label="Bredde (m)" placeholder="Bredde (m)" value={r.bredde} onChange={(e) => opdater(i, "bredde", e.target.value)} />{" "}
          <button className="knap" type="button" onClick={() => setRum(rum.filter((_, j) => j !== i))}>Fjern</button>
        </div>
      ))}
      <button className="knap" type="button" onClick={() => setRum([...rum, tomtRum()])}>Tilføj rum</button>{" "}
      <button className="knap" type="button" onClick={beregn}>Beregn</button>
      {fejl && <p className="fejl" role="alert">{fejl}</p>}
      {resultat && (
        <ul>
          {resultat.rum.map((r, i) => <li key={i}>{r.navn}: {formaterAreal(r.areal)}</li>)}
          <li><b>Samlet: {formaterAreal(resultat.samlet)}</b></li>
        </ul>
      )}
    </section>
  );
}
