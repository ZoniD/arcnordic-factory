import { describe, it, expect } from "vitest";
import { renderToString } from "react-dom/server";
import type { Byggesag } from "../data/sager";
import { filtrerSager, TOMME_FILTRE } from "../sagsoversigt";
import { Sagsoversigt } from "./Sagsoversigt";

const a: Byggesag = { id: "A", adresse: "Vej A", type: "Nybyg", status: "Ny", deadline: "2026-11-15" };
const b: Byggesag = { id: "B", adresse: "Vej B", type: "Tilbygning", status: "Afsluttet", deadline: "2026-12-01" };

describe("Nulstil filtre", () => {
  it("viser knappen med klassen knap i filtre-området efter søgefeltet", () => {
    const html = renderToString(<Sagsoversigt sager={[a]} />);
    const knap = '<button class="knap" type="button">Nulstil filtre</button>';
    expect(html).toContain(knap);
    expect(html.indexOf('aria-label="Søg adresse"')).toBeLessThan(html.indexOf(knap));
    expect(html.indexOf(knap)).toBeLessThan(html.indexOf("</div>"));
  });
  it("nulstillede filtre er tomme strenge for alle tre felter", () => {
    expect(TOMME_FILTRE).toEqual({ status: "", type: "", soeg: "" });
  });
  it("tomme filtre viser alle sager igen", () => {
    expect(filtrerSager([a, b], { status: "Ny", soeg: "A" })).toEqual([a]);
    expect(filtrerSager([a, b], TOMME_FILTRE)).toEqual([a, b]);
  });
  it("starter uden aktive filtre og viser alle sager", () => {
    const html = renderToString(<Sagsoversigt sager={[a, b]} />);
    expect(html).toContain("Vej A");
    expect(html).toContain("Vej B");
  });
});
