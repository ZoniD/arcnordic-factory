import { vaerktoejer } from "./tools";
import { Arealberegner } from "./tools/areal/Arealberegner";
import { sager } from "./data/sager";
import { Sagsoversigt } from "./components/Sagsoversigt";
import { Statistik } from "./components/Statistik";
import { Temaknap } from "./components/Temaknap";
export function App() {
  return (
    <>
      <header className="topbar">
        <h1>Fiktiv Rådgivning A/S – Byggeværktøjer</h1>
        <Temaknap />
      </header>
      <main className="app">
        <p>Fiktiv demo. Alle data og regler er opdigtede og må ikke bruges fagligt.</p>
        {vaerktoejer.length === 0 ? <p>Ingen værktøjer endnu.</p> :
          <ul>{vaerktoejer.map((v) => <li key={v.id}><b>{v.navn}</b>: {v.beskrivelse}</li>)}</ul>}
        <section className="kort">
          <h2>Sager</h2>
          <Sagsoversigt sager={sager} />
        </section>
        <section className="kort">
          <h2>Statistik</h2>
          <Statistik sager={sager} />
        </section>
        <Arealberegner />
        <footer>Bygget af ARCnordic-fabrikken</footer>
      </main>
    </>
  );
}
