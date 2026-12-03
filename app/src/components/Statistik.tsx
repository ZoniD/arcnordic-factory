import type { Byggesag } from "../data/sager";
import { taelSager } from "../data/statistik";

export function Statistik({ sager }: { sager: readonly Byggesag[] }) {
  const { status, type } = taelSager(sager);
  return (
    <div>
      <div className="tabel-wrapper">
        <table className="tabel" aria-label="Antal pr. status">
          <thead>
            <tr><th>Status</th><th>Antal</th></tr>
          </thead>
          <tbody>
            {Object.entries(status).map(([navn, antal]) => (
              <tr key={navn}><td>{navn}</td><td>{antal}</td></tr>
            ))}
          </tbody>
        </table>
      </div>
      <div className="tabel-wrapper">
        <table className="tabel" aria-label="Antal pr. type">
          <thead>
            <tr><th>Type</th><th>Antal</th></tr>
          </thead>
          <tbody>
            {Object.entries(type).map(([navn, antal]) => (
              <tr key={navn}><td>{navn}</td><td>{antal}</td></tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
