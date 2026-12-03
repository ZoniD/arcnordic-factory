import { useState } from "react";
import { SAGSTYPER, STATUSSER, type Byggesag } from "../data/sager";
import { filtrerSager, formaterDeadline, sorterSager, type FilterCriteria } from "../sagsoversigt";

export function Sagsoversigt({ sager }: { sager: readonly Byggesag[] }) {
  const [criteria, setCriteria] = useState<FilterCriteria>({ status: "", type: "", soeg: "" });
  const synlige = sorterSager(filtrerSager(sager, criteria));
  return (
    <div>
      <div>
        <label>
          Status{" "}
          <select
            aria-label="Status"
            value={criteria.status ?? ""}
            onChange={(e) => setCriteria({ ...criteria, status: e.target.value as FilterCriteria["status"] })}
          >
            <option value="">Alle</option>
            {STATUSSER.map((s) => <option key={s} value={s}>{s}</option>)}
          </select>
        </label>{" "}
        <label>
          Type{" "}
          <select
            aria-label="Type"
            value={criteria.type ?? ""}
            onChange={(e) => setCriteria({ ...criteria, type: e.target.value as FilterCriteria["type"] })}
          >
            <option value="">Alle</option>
            {SAGSTYPER.map((t) => <option key={t} value={t}>{t}</option>)}
          </select>
        </label>{" "}
        <label>
          Søg adresse{" "}
          <input
            type="search"
            aria-label="Søg adresse"
            value={criteria.soeg ?? ""}
            onChange={(e) => setCriteria({ ...criteria, soeg: e.target.value })}
          />
        </label>
      </div>
      {synlige.length === 0 ? (
        <p>Ingen sager.</p>
      ) : (
        <table>
          <thead>
            <tr><th>Id</th><th>Adresse</th><th>Type</th><th>Status</th><th>Deadline</th></tr>
          </thead>
          <tbody>
            {synlige.map((s) => (
              <tr key={s.id}>
                <td>{s.id}</td><td>{s.adresse}</td><td>{s.type}</td><td>{s.status}</td>
                <td>{formaterDeadline(s.deadline)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
    </div>
  );
}
