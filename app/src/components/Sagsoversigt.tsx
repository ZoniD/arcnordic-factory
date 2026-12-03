import type { Byggesag } from "../data/sager";
import { formaterDeadline, sorterSager } from "../sagsoversigt";

export function Sagsoversigt({ sager }: { sager: readonly Byggesag[] }) {
  if (sager.length === 0) return <p>Ingen sager.</p>;
  return (
    <table>
      <thead>
        <tr><th>Id</th><th>Adresse</th><th>Type</th><th>Status</th><th>Deadline</th></tr>
      </thead>
      <tbody>
        {sorterSager(sager).map((s) => (
          <tr key={s.id}>
            <td>{s.id}</td><td>{s.adresse}</td><td>{s.type}</td><td>{s.status}</td>
            <td>{formaterDeadline(s.deadline)}</td>
          </tr>
        ))}
      </tbody>
    </table>
  );
}
