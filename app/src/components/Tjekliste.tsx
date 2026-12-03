import { useState } from "react";
import { TJEKLISTE_PUNKTER, togglePunkt } from "../data/tjekliste";

export function Tjekliste({ sagId }: { sagId: string }) {
  const [afkrydsede, setAfkrydsede] = useState<ReadonlySet<string>>(new Set());
  return (
    <ul aria-label={`Tjekliste for sag ${sagId}`} style={{ listStyle: "none", margin: 0, padding: 0 }}>
      {TJEKLISTE_PUNKTER.map((p) => (
        <li key={p}>
          <label>
            <input
              type="checkbox"
              checked={afkrydsede.has(p)}
              onChange={() => setAfkrydsede(togglePunkt(afkrydsede, p))}
            />{" "}
            {p}
          </label>
        </li>
      ))}
    </ul>
  );
}
