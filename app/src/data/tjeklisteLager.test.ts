import { describe, it, expect, beforeEach, afterEach, vi } from "vitest";
import { gemTjekliste, indlaesTjekliste, rydTjekliste, lagerNoegle } from "./tjeklisteLager";

function fakeStorage() {
  const m = new Map<string, string>();
  return {
    getItem: (k: string) => m.get(k) ?? null,
    setItem: (k: string, v: string) => void m.set(k, v),
    removeItem: (k: string) => void m.delete(k),
  };
}

describe("tjeklisteLager", () => {
  beforeEach(() => vi.stubGlobal("localStorage", fakeStorage()));
  afterEach(() => vi.unstubAllGlobals());

  it("gemmer under checklist-{id} som JSON med checked punkt", () => {
    gemTjekliste("123", new Set(["Tilsyn aftalt"]));
    expect(JSON.parse(localStorage.getItem(lagerNoegle("123"))!)).toEqual({ "Tilsyn aftalt": true });
    expect(lagerNoegle("123")).toBe("checklist-123");
  });
  it("indlæser gemt tilstand", () => {
    gemTjekliste("123", new Set(["Tilsyn aftalt", "Mangelliste sendt"]));
    expect(indlaesTjekliste("123")).toEqual(new Set(["Tilsyn aftalt", "Mangelliste sendt"]));
  });
  it("giver tom tilstand uden data", () => {
    expect(indlaesTjekliste("123").size).toBe(0);
  });
  it("ignorerer ugyldig JSON og forkert struktur", () => {
    for (const raw of ["{ikke json", "[1,2]", "null", '"x"', '{"Tilsyn aftalt":"ja"}']) {
      localStorage.setItem("checklist-123", raw);
      expect(indlaesTjekliste("123").size).toBe(0);
    }
  });
  it("ignorerer ukendte punkter", () => {
    localStorage.setItem("checklist-123", '{"Ukendt":true,"Tilsyn aftalt":true}');
    expect(indlaesTjekliste("123")).toEqual(new Set(["Tilsyn aftalt"]));
  });
  it("rydder kun den ene tjeklistes data", () => {
    gemTjekliste("123", new Set(["Tilsyn aftalt"]));
    gemTjekliste("456", new Set(["Tilsyn aftalt"]));
    rydTjekliste("123");
    expect(localStorage.getItem("checklist-123")).toBeNull();
    expect(localStorage.getItem("checklist-456")).not.toBeNull();
  });
  it("crasher ikke uden localStorage", () => {
    vi.unstubAllGlobals();
    vi.stubGlobal("localStorage", undefined);
    expect(() => gemTjekliste("1", new Set())).not.toThrow();
    expect(indlaesTjekliste("1").size).toBe(0);
    expect(() => rydTjekliste("1")).not.toThrow();
  });
});
