// Migration of saved progress (pure, testable). Progress stores stage NUMBERS; when a
// stage is inserted in the middle, the following numbers change and the save has to follow.
//
// Numbering versions (STAGE_SCHEMA):
//   1: Calling, Path, Staircase... (without the Fog). Also what those who never had a saved version have.
//   2: Calling, Path, Fog, Staircase... (the Fog is stage 3; the ones before it do not change).
//   3: Calling, Path, Fog, Well (Chimera boss), Staircase... (the Well is stage 4).
//   4: ... Duel, Library (4 stages, 9 to 12), Bridge... (the Return moves up 4 numbers).
//   5: ... Library, Observatory (4 stages, 13 to 16), Return (17 to 20) (the Return moves up 4 more numbers).
// When inserting a stage, increase STAGE_SCHEMA and add the step to `STEPS`.
export const STAGE_SCHEMA = 5;

type Step = (completed: number[]) => number[];

// STEPS[v] takes the numbering of version v to v + 1.
const STEPS: Record<number, Step> = {
  1: completed => completed.map(s => (s >= 3 ? s + 1 : s)), // The Fog came in as stage 3
  2: completed => completed.map(s => (s >= 4 ? s + 1 : s)), // The Well (Valley boss) came in as stage 4
  3: completed => completed.map(s => (s >= 9 ? s + 4 : s)), // A Biblioteca (4 fases) entrou entre a Torre e o Retorno
  4: completed => completed.map(s => (s >= 13 ? s + 4 : s)), // The Observatory (4 stages) came in between the Library and the Return
};

export function migrateCompleted(completed: readonly number[], fromSchema: number): number[] {
  let list = [...completed];
  for (let v = Math.max(1, fromSchema); v < STAGE_SCHEMA; v++) list = STEPS[v](list);
  return [...new Set(list)].sort((a, b) => a - b);
}
