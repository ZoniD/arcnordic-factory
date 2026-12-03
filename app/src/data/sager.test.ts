import { describe, it, expect } from "vitest";
import { sager, SAGSTYPER, STATUSSER } from "./sager";

describe("byggesager", () => {
  it("har 10 sager med alle felter som strings", () => {
    expect(sager).toHaveLength(10);
    for (const s of sager) {
      for (const k of ["id", "adresse", "type", "status", "deadline"] as const) {
        expect(typeof s[k]).toBe("string");
      }
    }
  });

  it("har unikke id'er S-001 til S-010", () => {
    const ids = sager.map((s) => s.id);
    expect(new Set(ids).size).toBe(10);
    expect(ids).toEqual(Array.from({ length: 10 }, (_, i) => "S-" + String(i + 1).padStart(3, "0")));
  });

  it("har gyldige typer og statusser, og alle bruges mindst én gang", () => {
    for (const s of sager) {
      expect(SAGSTYPER).toContain(s.type);
      expect(STATUSSER).toContain(s.status);
    }
    expect(new Set(sager.map((s) => s.type))).toEqual(new Set(SAGSTYPER));
    expect(new Set(sager.map((s) => s.status))).toEqual(new Set(STATUSSER));
  });

  it("har gyldige ISO-datoer i intervallet 2026-11-01 til 2027-06-30", () => {
    for (const s of sager) {
      expect(s.deadline).toMatch(/^\d{4}-\d{2}-\d{2}$/);
      const d = new Date(s.deadline + "T00:00:00Z");
      expect(d.toISOString().slice(0, 10)).toBe(s.deadline);
      expect(s.deadline >= "2026-11-01" && s.deadline <= "2027-06-30").toBe(true);
    }
  });
});
