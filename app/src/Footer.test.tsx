import { describe, it, expect } from "vitest";
import { renderToString } from "react-dom/server";
import { App } from "./App";

describe("fodnote", () => {
  it("indeholder teksten om fabrikken", () => {
    const html = renderToString(<App />);
    expect(html).toContain("Bygget af ARCnordic-fabrikken");
  });
});
