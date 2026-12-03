import { describe, it, expect } from "vitest";
// @ts-ignore: @types/node er ikke installeret (ingen nye afhængigheder)
import { readFileSync } from "node:fs";

const css = readFileSync(new URL("./styles.css", import.meta.url), "utf8");
const root = /:root\s*\{([^}]*)\}/.exec(css)?.[1] ?? "";

describe("styles.css", () => {
  it.each(["--roed", "--hvid", "--roed-lys"])("definerer %s i :root", (navn) => {
    expect(root).toMatch(new RegExp(`${navn}\\s*:`));
  });
});
