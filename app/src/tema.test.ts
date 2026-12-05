import { describe, it, expect } from "vitest";
import { startTema, skiftTema, gemTema, anvendTema, TEMA_NOEGLE } from "./tema";

const lager = (v: string | null) => {
  const d = new Map<string, string>(v ? [[TEMA_NOEGLE, v]] : []);
  return { getItem: (k: string) => d.get(k) ?? null, setItem: (k: string, x: string) => void d.set(k, x), d };
};
const mm = (dark: boolean) => () => ({ matches: dark });

describe("tema", () => {
  it("følger systemet uden gemt valg", () => {
    expect(startTema(lager(null), mm(true))).toBe("dark");
    expect(startTema(lager(null), mm(false))).toBe("light");
  });
  it("gemt valg vinder over systemet", () => {
    expect(startTema(lager("light"), mm(true))).toBe("light");
    expect(startTema(lager("dark"), mm(false))).toBe("dark");
  });
  it("ignorerer ugyldig gemt værdi", () => {
    expect(startTema(lager("pink"), mm(true))).toBe("dark");
  });
  it("skifter og gemmer", () => {
    const l = lager(null);
    const nyt = skiftTema("dark");
    gemTema(nyt, l);
    expect(nyt).toBe("light");
    expect(l.d.get(TEMA_NOEGLE)).toBe("light");
  });
  it("sætter klasse på body", () => {
    const s = new Set(["light-theme"]);
    anvendTema("dark", { classList: { add: (c) => void s.add(c), remove: (c) => void s.delete(c) } });
    expect([...s]).toEqual(["dark-theme"]);
  });
});
