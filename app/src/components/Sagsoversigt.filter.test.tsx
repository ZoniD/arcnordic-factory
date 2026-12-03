import { describe, it, expect } from "vitest";
import { renderToString } from "react-dom/server";
import { SAGSTYPER, STATUSSER, type Byggesag } from "../data/sager";
import { Sagsoversigt } from "./Sagsoversigt";

const sag: Byggesag = { id: "A", adresse: "Vej A", type: "Nybyg", status: "Ny", deadline: "2026-11-15" };

describe("Sagsoversigt filtre", () => {
  it("viser dropdowns for status og type samt søgefelt", () => {
    const html = renderToString(<Sagsoversigt sager={[sag]} />);
    expect(html).toContain('aria-label="Status"');
    expect(html).toContain('aria-label="Type"');
    expect(html).toContain('aria-label="Søg adresse"');
    expect(html).toContain('<option value="" selected="">Alle</option>');
    for (const v of [...STATUSSER, ...SAGSTYPER]) expect(html).toContain(`<option value="${v}">${v}</option>`);
  });
  it("viser stadig alle sager uden aktive filtre", () => {
    expect(renderToString(<Sagsoversigt sager={[sag]} />)).toContain("Vej A");
  });
});
