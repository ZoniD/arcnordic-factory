import { Fragment, useEffect, useState } from "react";
import { Tjekliste } from "./Tjekliste";
import { Udskrift } from "./Udskrift";
import { togglePunkt } from "../data/tjekliste";
import { indlaesTjekliste } from "../data/tjeklisteLager";
import { SAGSTYPER, STATUSSER, type Byggesag } from "../data/sager";
import { filtrerSager, formaterDeadline, sorterSager, TOMME_FILTRE, type FilterCriteria } from "../sagsoversigt";

export function Sagsoversigt({ sager }: { sager: readonly Byggesag[] }) {
  const [criteria, setCriteria] = useState<FilterCriteria>({ ...TOMME_FILTRE });
  const [aabne, setAabne] = useState<ReadonlySet<string>>(new Set());
  const [udskriftSag, setUdskriftSag] = useState<Byggesag | null>(null);
  const synlige = sorterSager(filtrerSager(sager, criteria));
  useEffect(() => {
    if (!udskriftSag) return;
    window.print();
    setUdskriftSag(null);
  }, [udskriftSag]);
  return (
    <div>
      {udskriftSag && <Udskrift sag={udskriftSag} afkrydsede={indlaesTjekliste(udskriftSag.id)} />}
      <div className="filtre">
        <label>
          Status{" "}
          <select
            className="felt"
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
            className="felt"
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
            className="felt"
            type="search"
            aria-label="Søg adresse"
            value={criteria.soeg ?? ""}
            onChange={(e) => setCriteria({ ...criteria, soeg: e.target.value })}
          />
        </label>{" "}
        <button className="knap" type="button" onClick={() => setCriteria({ ...TOMME_FILTRE })}>
          Nulstil filtre
        </button>
      </div>
      {synlige.length === 0 ? (
        <p>Ingen sager.</p>
      ) : (
        <div className="tabel-wrapper">
          <table className="tabel">
            <thead>
              <tr><th>Id</th><th>Adresse</th><th>Type</th><th>Status</th><th>Deadline</th><th>Tjekliste</th></tr>
            </thead>
            <tbody>
              {synlige.map((s) => (
                <Fragment key={s.id}>
                  <tr>
                    <td>{s.id}</td><td>{s.adresse}</td><td>{s.type}</td><td>{s.status}</td>
                    <td>{formaterDeadline(s.deadline)}</td>
                    <td>
                      <button
                        className="knap"
                        type="button"
                        aria-expanded={aabne.has(s.id)}
                        aria-controls={`tjekliste-${s.id}`}
                        onClick={() => setAabne(togglePunkt(aabne, s.id))}
                      >
                        Tjekliste
                      </button>{" "}
                      <button className="knap" type="button" onClick={() => setUdskriftSag(s)}>
                        Udskriv
                      </button>
                    </td>
                  </tr>
                  {aabne.has(s.id) && (
                    <tr id={`tjekliste-${s.id}`}>
                      <td colSpan={6}><Tjekliste sagId={s.id} /></td>
                    </tr>
                  )}
                </Fragment>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
