import { describe, it, expect } from "vitest";
import { beregnAreal, formaterAreal } from "./areal";

describe("beregnAreal", () => {
  it("beregner areal pr. rum og samlet", () => {
    const r = beregnAreal([
      { navn: "Stue", laengde: 5, bredde: 2.5 },
      { navn: "Køkken", laengde: "4", bredde: "3" },
    ]);
    expect(r).toEqual({ rum: [{ navn: "Stue", areal: 12.5 }, { navn: "Køkken", areal: 12 }], samlet: 24.5 });
  });
  it("accepterer decimalkomma", () => {
    expect(beregnAreal([{ navn: "A", laengde: "2,5", bredde: "2" }]).samlet).toBe(5);
  });
  it("afrunder til 2 decimaler", () => {
    const r = beregnAreal([{ navn: "A", laengde: 3.333, bredde: 3.333 }]);
    expect(r.rum[0].areal).toBe(11.11);
    expect(r.samlet).toBe(11.11);
  });
  it("kaster ved tomt navn", () => {
    expect(() => beregnAreal([{ navn: " ", laengde: 1, bredde: 1 }])).toThrow("navn");
  });
  it("kaster ved tomme mål", () => {
    expect(() => beregnAreal([{ navn: "A", laengde: "", bredde: 1 }])).toThrow("mangler");
    expect(() => beregnAreal([{ navn: "A", laengde: 1, bredde: "  " }])).toThrow("mangler");
  });
  it("kaster ved negative mål", () => {
    expect(() => beregnAreal([{ navn: "A", laengde: -1, bredde: 1 }])).toThrow("negativ");
  });
  it("kaster ved ikke-numeriske mål", () => {
    expect(() => beregnAreal([{ navn: "A", laengde: "abc", bredde: 1 }])).toThrow("ikke et tal");
  });
  it("kaster ved 0 m", () => {
    expect(() => beregnAreal([{ navn: "A", laengde: 1, bredde: 0 }])).toThrow("større end 0");
  });
});

describe("formaterAreal", () => {
  it("bruger dansk format", () => {
    expect(formaterAreal(12.5)).toBe("12,50 m²");
  });
});
