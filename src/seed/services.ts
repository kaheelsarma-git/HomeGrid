import type { ServiceItem } from '../types/homegrid.ts';
import { buildService } from './serviceFactory.ts';
import { SERVICES_PART_1 } from './servicesPart1.ts';
import { SERVICES_PART_2 } from './servicesPart2.ts';
import { SERVICES_PART_3 } from './servicesPart3.ts';

const ALL_SPECS = [...SERVICES_PART_1, ...SERVICES_PART_2, ...SERVICES_PART_3];

const idsByCategory = new Map<string, string[]>();
for (const spec of ALL_SPECS) {
  const list = idsByCategory.get(spec.categoryId) ?? [];
  list.push(spec.id);
  idsByCategory.set(spec.categoryId, list);
}

export const SERVICES_SEED: ServiceItem[] = ALL_SPECS.map((spec) =>
  buildService(spec, idsByCategory.get(spec.categoryId) ?? [])
);
