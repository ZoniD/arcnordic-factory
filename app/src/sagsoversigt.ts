import type { Byggesag, Sagsstatus, Sagstype } from "./data/sager";

/** Sorterer stigende efter deadline, ved lighed efter id. Muterer ikke input. */
export function sorterSager(sager: readonly Byggesag[]): Byggesag[] {
  return [...sager].sort((a, b) =>
    a.deadline < b.deadline ? -1 : a.deadline > b.deadline ? 1 : a.id < b.id ? -1 : a.id > b.id ? 1 : 0,
  );
}

export interface FilterCriteria {
  status?: Sagsstatus | "";
  type?: Sagstype | "";
  soeg?: string;
}

/** Tomme filtre: ingen filter er aktivt. */
export const TOMME_FILTRE: FilterCriteria = { status: "", type: "", soeg: "" };

/** Returnerer sager, der matcher alle angivne kriterier. Tomme/udefinerede kriterier ignoreres. Muterer ikke input. */
export function filtrerSager(sager: readonly Byggesag[], criteria: FilterCriteria): Byggesag[] {
  const { status, type, soeg } = criteria;
  const noegle = soeg ? soeg.toLowerCase() : "";
  return sager.filter(
    (s) =>
      (!status || s.status === status) &&
      (!type || s.type === type) &&
      (!noegle || s.adresse.toLowerCase().includes(noegle)),
  );
}

/** Formaterer ISO-dato (YYYY-MM-DD) som dd.mm.åååå. */
export function formaterDeadline(iso: string): string {
  const [aar, md, dag] = iso.split("-");
  return `${dag}.${md}.${aar}`;
}
