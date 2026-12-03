import { describe, it, expect } from "vitest";
import { renderToString } from "react-dom/server";
import { App } from "./App";
describe("App", () => {
  it("viser firmanavnet i overskriften", () => {
    const html = renderToString(<App />);
    expect(html).toContain("<h1>Fiktiv Rådgivning A/S – Byggeværktøjer</h1>");
  });
});
