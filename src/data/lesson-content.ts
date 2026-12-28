import type { UnitPedagogyPack } from '../contracts/models.ts';
import { PEDAGOGY_A0_B1 } from './lesson-content-a0-b1.ts';
import { PEDAGOGY_B2_C2 } from './lesson-content-b2-c2.ts';

export const UNIT_PEDAGOGY: Record<string, UnitPedagogyPack> = {
  ...PEDAGOGY_A0_B1,
  ...PEDAGOGY_B2_C2,
};
