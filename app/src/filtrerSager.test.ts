import { describe, it, expect } from "vitest";
import { filtrerSager } from "./sagsoversigt";
import type { Byggesag } from "./data/sager";

const data: Byggesag[] = [
  { id: "A", adresse: "Nørregade 12", type: "Nybyg", status: "Ny", deadline: "2026-11-01" },
  { id: "B", adresse: "Søndergade 3", type: "Tag", status: "I gang", deadline: "2026-12-01" },
  { id: "C", adresse: "Nørrebrogade 5", type: "Nybyg", status: "I gang", deadline: "2027-01-01" },
];

const ids = (l: Byggesag[]) => l.map((s) => s.id);

describe("filtrerSager", () => {
  it("filtrerer på status", () => {
    expect(ids(filtrerSager(data, { status: "I gang" }))).toEqual(["B", "C"]);
  });
  it("filtrerer på type", () => {
    expect(ids(filtrerSager(data, { type: "Nybyg" }))).toEqual(["A", "C"]);
  });
  it("søger case-insensitivt som substring i adresse", () => {
    expect(ids(filtrerSager(data, { soeg: "NØRR" }))).toEqual(["A", "C"]);
    expect(ids(filtrerSager(data, { soeg: "gade 3" }))).toEqual(["B"]);
  });
  it("kræver at alle kriterier matcher", () => {
    expect(ids(filtrerSager(data, { status: "I gang", type: "Nybyg", soeg: "nørre" }))).toEqual(["C"]);
    expect(filtrerSager(data, { status: "Ny", type: "Tag" })).toEqual([]);
  });
  it("ignorerer udefinerede og tomme kriterier", () => {
    expect(filtrerSager(data, {})).toEqual(data);
    expect(filtrerSager(data, { status: "", type: "", soeg: "" })).toEqual(data);
    expect(filtrerSager(data, { status: undefined })).toEqual(data);
  });
  it("muterer ikke input", () => {
    const kopi = [...data];
    filtrerSager(data, { type: "Tag" });
    expect(data).toEqual(kopi);
  });
});
