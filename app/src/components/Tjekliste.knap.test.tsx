import { describe, it, expect } from "vitest";
import { renderToString } from "react-dom/server";
import { Tjekliste } from "./Tjekliste";

describe("nulstil-knap", () => {
  it("har teksten 'Nulstil tjekliste' og den fælles knap-klasse", () => {
    const html = renderToString(<Tjekliste sagId="A" />);
    expect(html).toMatch(/<button[^>]*class="knap"[^>]*>Nulstil tjekliste<\/button>/);
  });
});
