import { describe, it, expect } from "vitest";
import { renderToString } from "react-dom/server";
import { TJEKLISTE_PUNKTER, togglePunkt } from "../data/tjekliste";
import { Tjekliste } from "./Tjekliste";
import { Sagsoversigt } from "./Sagsoversigt";
import type { Byggesag } from "../data/sager";

const sag: Byggesag = { id: "A", adresse: "Vej A", type: "Nybyg", status: "Ny", deadline: "2026-11-15" };

describe("tjekliste", () => {
  it("har præcis de fem faste punkter", () => {
    expect([...TJEKLISTE_PUNKTER]).toEqual([
      "Tilsyn aftalt", "Tegninger modtaget", "Myndighed kontaktet", "Mangelliste sendt", "Aflevering godkendt",
    ]);
  });
  it("toggler et punkt til og fra uden at mutere input", () => {
    const tom = new Set<string>();
    const en = togglePunkt(tom, "Tilsyn aftalt");
    expect(en.has("Tilsyn aftalt")).toBe(true);
    expect(tom.size).toBe(0);
    expect(togglePunkt(en, "Tilsyn aftalt").size).toBe(0);
  });
  it("renderer fem ukrydsede felter", () => {
    const html = renderToString(<Tjekliste sagId="A" />);
    expect(html.match(/type="checkbox"/g)).toHaveLength(5);
    expect(html).not.toContain('checked=""');
    for (const p of TJEKLISTE_PUNKTER) expect(html).toContain(p);
  });
  it("oversigten viser Tjekliste-knap og ingen åben liste fra start", () => {
    const html = renderToString(<Sagsoversigt sager={[sag]} />);
    expect(html).toContain("<button");
    expect(html).toContain('aria-expanded="false"');
    expect(html).not.toContain("Tilsyn aftalt");
  });
});
