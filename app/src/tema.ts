export type Tema = "light" | "dark";
export const TEMA_NOEGLE = "theme";

type Lager = Pick<Storage, "getItem" | "setItem">;
type MatchMedia = (q: string) => { matches: boolean };

export function laesGemtTema(lager?: Lager): Tema | null {
  try {
    const v = lager?.getItem(TEMA_NOEGLE);
    return v === "light" || v === "dark" ? v : null;
  } catch {
    return null;
  }
}

export function systemTema(matchMedia?: MatchMedia): Tema {
  return matchMedia?.("(prefers-color-scheme: dark)").matches ? "dark" : "light";
}

export function startTema(lager?: Lager, matchMedia?: MatchMedia): Tema {
  return laesGemtTema(lager) ?? systemTema(matchMedia);
}

export function skiftTema(t: Tema): Tema {
  return t === "dark" ? "light" : "dark";
}

export function gemTema(t: Tema, lager?: Lager): void {
  try {
    lager?.setItem(TEMA_NOEGLE, t);
  } catch {
    /* lager utilgængeligt */
  }
}

export function anvendTema(t: Tema, body: { classList: { add(c: string): void; remove(c: string): void } }): void {
  body.classList.remove(t === "dark" ? "light-theme" : "dark-theme");
  body.classList.add(t === "dark" ? "dark-theme" : "light-theme");
}
