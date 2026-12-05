import { useEffect, useState } from "react";
import { anvendTema, gemTema, skiftTema, startTema, type Tema } from "../tema";

export function Temaknap() {
  const [tema, setTema] = useState<Tema>(() =>
    typeof window === "undefined" ? "light" : startTema(window.localStorage, window.matchMedia?.bind(window)));
  useEffect(() => { anvendTema(tema, document.body); }, [tema]);
  const skift = () => {
    const nyt = skiftTema(tema);
    gemTema(nyt, window.localStorage);
    setTema(nyt);
  };
  return (
    <button type="button" className="knap" onClick={skift} aria-pressed={tema === "dark"}>
      {tema === "dark" ? "Lyst tema" : "Mørkt tema"}
    </button>
  );
}
