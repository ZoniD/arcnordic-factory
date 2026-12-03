import { SAGSTYPER, STATUSSER, type Byggesag, type Sagsstatus, type Sagstype } from "./sager";

export interface Sagsstatistik {
  status: Record<Sagsstatus, number>;
  type: Record<Sagstype, number>;
}

export function taelSager(sager: readonly Byggesag[]): Sagsstatistik {
  const status = Object.fromEntries(STATUSSER.map((s) => [s, 0])) as Record<Sagsstatus, number>;
  const type = Object.fromEntries(SAGSTYPER.map((t) => [t, 0])) as Record<Sagstype, number>;
  for (const sag of sager) {
    status[sag.status] += 1;
    type[sag.type] += 1;
  }
  return { status, type };
}
