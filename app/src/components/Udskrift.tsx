import { TJEKLISTE_PUNKTER } from "../data/tjekliste";
import type { Byggesag } from "../data/sager";
import { formaterDeadline } from "../sagsoversigt";

/** Udskriftsvenlig visning af én sag. Skjules på skærmen og er den eneste synlige del ved udskrivning. */
export function Udskrift({ sag, afkrydsede }: { sag: Byggesag; afkrydsede: ReadonlySet<string> }) {
  return (
    <section className="print-visning" aria-label={`Udskrift af sag ${sag.id}`}>
      <h2>{sag.id} – {sag.adresse}</h2>
      <p>Type: {sag.type} · Status: {sag.status} · Deadline: {formaterDeadline(sag.deadline)}</p>
      <h3>Tjekliste</h3>
      <ul className="print-tjekliste">
        {TJEKLISTE_PUNKTER.map((p) => (
          <li key={p}>{afkrydsede.has(p) ? "☑" : "☐"} {p} – {afkrydsede.has(p) ? "Afkrydset" : "Ikke afkrydset"}</li>
        ))}
      </ul>
    </section>
  );
}
