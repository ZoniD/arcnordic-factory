import { describe, it, expect } from "vitest";
import { deadlineAdvarsel } from "./advarsler";

const iDag = "2026-03-10";
const sag = (deadline: string, status: "Ny" | "I gang" | "Afventer" | "Afsluttet" = "Ny") => ({
  deadline,
  status,
});

describe("deadlineAdvarsel", () => {
  it("deadline i går er overskredet", () => {
    expect(deadlineAdvarsel(sag("2026-03-09"), iDag)).toBe("overskredet");
  });
  it("deadline langt tilbage er overskredet", () => {
    expect(deadlineAdvarsel(sag("2025-12-31"), iDag)).toBe("overskredet");
  });
  it("0 dage (i dag) er snart", () => {
    expect(deadlineAdvarsel(sag("2026-03-10"), iDag)).toBe("snart");
  });
  it("3 dage er snart", () => {
    expect(deadlineAdvarsel(sag("2026-03-13"), iDag)).toBe("snart");
  });
  it("7 dage er snart", () => {
    expect(deadlineAdvarsel(sag("2026-03-17"), iDag)).toBe("snart");
  });
  it("8 dage er null", () => {
    expect(deadlineAdvarsel(sag("2026-03-18"), iDag)).toBeNull();
  });
  it("10 dage er null", () => {
    expect(deadlineAdvarsel(sag("2026-03-20"), iDag)).toBeNull();
  });
  it("afsluttede sager advares ikke, uanset deadline", () => {
    expect(deadlineAdvarsel(sag("2026-03-01", "Afsluttet"), iDag)).toBeNull();
    expect(deadlineAdvarsel(sag("2026-03-12", "Afsluttet"), iDag)).toBeNull();
  });
  it("andre statusser advares", () => {
    for (const s of ["Ny", "I gang", "Afventer"] as const) {
      expect(deadlineAdvarsel(sag("2026-03-09", s), iDag)).toBe("overskredet");
    }
  });
  it("virker henover måneds- og årsskifte", () => {
    expect(deadlineAdvarsel(sag("2027-01-03"), "2026-12-27")).toBe("snart");
    expect(deadlineAdvarsel(sag("2027-01-04"), "2026-12-27")).toBeNull();
  });
});
