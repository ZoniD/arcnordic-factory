import { useState } from "react";
import { TJEKLISTE_PUNKTER, togglePunkt } from "../data/tjekliste";
import { gemTjekliste, indlaesTjekliste, rydTjekliste } from "../data/tjeklisteLager";

export function Tjekliste({ sagId }: { sagId: string }) {
  const [afkrydsede, setAfkrydsede] = useState<ReadonlySet<string>>(() => indlaesTjekliste(sagId));
  return (
    <div>
      <ul aria-label={`Tjekliste for sag ${sagId}`} className="tjekliste">
        {TJEKLISTE_PUNKTER.map((p) => (
          <li key={p}>
            <label>
              <input
                type="checkbox"
                checked={afkrydsede.has(p)}
                onChange={() => {
                  const next = togglePunkt(afkrydsede, p);
                  setAfkrydsede(next);
                  gemTjekliste(sagId, next);
                }}
              />{" "}
              {p}
            </label>
          </li>
        ))}
      </ul>
      <button
        type="button"
        className="knap"
        onClick={() => {
          rydTjekliste(sagId);
          setAfkrydsede(new Set());
        }}
      >
        Nulstil tjekliste
      </button>
    </div>
  );
}
