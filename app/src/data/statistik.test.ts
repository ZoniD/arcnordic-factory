import { describe, expect, it } from "vitest";
import { SAGSTYPER, STATUSSER, type Byggesag } from "./sager";
import { taelSager } from "./statistik";

const sag = (id: string, type: Byggesag["type"], status: Byggesag["status"]): Byggesag => ({
  id, adresse: "Testvej 1", type, status, deadline: "2026-01-01",
});

describe("taelSager", () => {
  it("returnerer alle værdier med 0 for tom liste, i rækkefølge", () => {
    const r = taelSager([]);
    expect(Object.keys(r.status)).toEqual([...STATUSSER]);
    expect(Object.keys(r.type)).toEqual([...SAGSTYPER]);
    expect(Object.values(r.status).every((n) => n === 0)).toBe(true);
    expect(Object.values(r.type).every((n) => n === 0)).toBe(true);
  });

  it("tæller efter status og type", () => {
    const r = taelSager([
      sag("1", "Nybyg", "Ny"),
      sag("2", "Nybyg", "I gang"),
      sag("3", "Tag", "Ny"),
    ]);
    expect(r.status).toEqual({ Ny: 2, "I gang": 1, Afventer: 0, Afsluttet: 0 });
    expect(r.type).toEqual({ Renovering: 0, Nybyg: 2, Tilbygning: 0, Tag: 1, Facade: 0 });
  });

  it("muterer ikke input", () => {
    const input = [sag("1", "Tag", "Ny")];
    const kopi = structuredClone(input);
    taelSager(input);
    expect(input).toEqual(kopi);
  });
});
