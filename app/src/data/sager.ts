import sagerJson from "../../data/sager.json";

export const SAGSTYPER = ["Renovering", "Nybyg", "Tilbygning", "Tag", "Facade"] as const;
export const STATUSSER = ["Ny", "I gang", "Afventer", "Afsluttet"] as const;

export type Sagstype = (typeof SAGSTYPER)[number];
export type Sagsstatus = (typeof STATUSSER)[number];

export interface Byggesag {
  id: string;
  adresse: string;
  type: Sagstype;
  status: Sagsstatus;
  /** ISO-dato, YYYY-MM-DD */
  deadline: string;
}

export const sager: Byggesag[] = sagerJson as Byggesag[];
