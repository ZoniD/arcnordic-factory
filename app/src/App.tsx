import { vaerktoejer } from "./tools";
import { Arealberegner } from "./tools/areal/Arealberegner";
import { sager } from "./data/sager";
import { Sagsoversigt } from "./components/Sagsoversigt";
import { Statistik } from "./components/Statistik";
export function App() {
  return (
    <main style={{ fontFamily: "system-ui", maxWidth: 800, margin: "2rem auto", padding: "0 1rem" }}>
      <h1>Fiktiv Rådgivning A/S – Byggeværktøjer</h1>
      <p>Fiktiv demo. Alle data og regler er opdigtede og må ikke bruges fagligt.</p>
      {vaerktoejer.length === 0 ? <p>Ingen værktøjer endnu.</p> :
        <ul>{vaerktoejer.map((v) => <li key={v.id}><b>{v.navn}</b>: {v.beskrivelse}</li>)}</ul>}
      <h2>Sager</h2>
      <Sagsoversigt sager={sager} />
      <h2>Statistik</h2>
      <Statistik sager={sager} />
      <Arealberegner />
      <footer>Bygget af ARCnordic-fabrikken</footer>
    </main>
  );
}
