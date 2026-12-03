import { describe, it, expect } from "vitest";
import { renderToString } from "react-dom/server";
import type { Byggesag } from "./data/sager";
import { formaterDeadline, sorterSager } from "./sagsoversigt";
import { Sagsoversigt } from "./components/Sagsoversigt";

const mk = (id: string, deadline: string): Byggesag => ({
  id, adresse: `Vej ${id}`, type: "Nybyg", status: "Ny", deadline,
});

describe("sorterSager", () => {
  it("sorterer stigende efter deadline og derefter id", () => {
    const input = [mk("C", "2026-12-01"), mk("B", "2026-11-15"), mk("A", "2026-12-01")];
    expect(sorterSager(input).map((s) => s.id)).toEqual(["B", "A", "C"]);
  });
  it("muterer ikke input", () => {
    const input = [mk("B", "2026-12-01"), mk("A", "2026-01-01")];
    sorterSager(input);
    expect(input[0].id).toBe("B");
  });
});

describe("formaterDeadline", () => {
  it("formaterer som dd.mm.åååå", () => {
    expect(formaterDeadline("2026-11-15")).toBe("15.11.2026");
  });
});

describe("Sagsoversigt", () => {
  it("viser kolonner og sorterede rækker", () => {
    const html = renderToString(<Sagsoversigt sager={[mk("B", "2026-12-01"), mk("A", "2026-11-15")]} />);
    for (const h of ["Id", "Adresse", "Type", "Status", "Deadline"]) expect(html).toContain(`<th>${h}</th>`);
    expect(html).toContain("15.11.2026");
    expect(html.indexOf("Vej A")).toBeLessThan(html.indexOf("Vej B"));
  });
  it("viser besked uden sager", () => {
    expect(renderToString(<Sagsoversigt sager={[]} />)).toContain("Ingen sager");
  });
});
