import { describe, it, expect } from "vitest";
import { renderToString } from "react-dom/server";
// @ts-ignore: @types/node er ikke installeret (ingen nye afhængigheder)
import { readFileSync } from "node:fs";
import { Udskrift } from "./Udskrift";
import { Sagsoversigt } from "./Sagsoversigt";
import { TJEKLISTE_PUNKTER } from "../data/tjekliste";
import type { Byggesag } from "../data/sager";

const sag: Byggesag = { id: "A", adresse: "Vej A", type: "Nybyg", status: "Ny", deadline: "2026-11-15" };

describe("Udskrift", () => {
  it("viser id, adresse, type, status og alle fem punkter med status", () => {
    const html = renderToString(<Udskrift sag={sag} afkrydsede={new Set(["Tilsyn aftalt"])} />);
    for (const t of ["Vej A", "Nybyg", "Ny"]) expect(html).toContain(t);
    for (const p of TJEKLISTE_PUNKTER) expect(html).toContain(p);
    const tekst = html.replace(/<!-- -->/g, "");
    expect(tekst.match(/Ikke afkrydset/g)).toHaveLength(4);
    expect(tekst.match(/– Afkrydset/g)).toHaveLength(1);
  });
  it("oversigten har Udskriv-knap pr. sag, men viser ingen udskrift fra start", () => {
    const html = renderToString(<Sagsoversigt sager={[sag]} />);
    expect(html).toContain("Udskriv</button>");
    expect(html).not.toContain("print-visning");
  });
  it("print-CSS findes og skjuler visningen på skærmen", () => {
    const css = readFileSync(new URL("../styles.css", import.meta.url), "utf8");
    expect(css).toMatch(/\.print-visning\s*\{\s*display:\s*none/);
    expect(css).toContain("@media print");
  });
});
