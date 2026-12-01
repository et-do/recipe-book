/**
 * Splits a recipe's steps into two phases, derived from the steps alone:
 *
 * - "Bring it together": every step up to and including the last one that
 *   adds something (an ingredient or a named sub-assembly). This is what the
 *   chart draws.
 * - "Then": the steps after it, which all act on the finished mixture
 *   (proof, shape, bake, cool). The timeline draws these.
 *
 * Pure, so it can be unit tested.
 */

export interface PhaseStep {
  do: string;
  use?: readonly string[];
  detail?: string | undefined;
  minutes?: number | undefined;
}

export interface Phases {
  /** Number of steps in the first phase; steps.slice(0, together) is it. */
  together: number;
}

export function splitPhases(steps: readonly PhaseStep[]): Phases {
  let last = -1;
  steps.forEach((s, i) => {
    if ((s.use ?? []).length > 0) last = i;
  });
  // A recipe with no `use` at all (not valid, but be safe): all one phase.
  return { together: last < 0 ? steps.length : last + 1 };
}

export interface TimelineEntry {
  /** Index into the recipe's steps. */
  step: number;
  label: string;
  detail: string | undefined;
  minutes: number | undefined;
  /** Minutes from the start of the recipe to the start of this step. */
  startsAt: number | undefined;
}

/**
 * The "Then" phase as a timeline. Start times count back from the recipe's
 * total time, so they are only given when every step in the phase has
 * `minutes`.
 */
export function timeline(steps: readonly PhaseStep[], totalMinutes: number): TimelineEntry[] {
  const { together } = splitPhases(steps);
  const rest = steps.slice(together);
  const restMinutes = rest.reduce((sum, s) => sum + (s.minutes ?? 0), 0);
  // Clock times only when every step is timed and they fit in the total.
  const timed = rest.every((s) => s.minutes !== undefined) && restMinutes <= totalMinutes;
  let clock = totalMinutes - restMinutes;
  return rest.map((s, i) => {
    const entry: TimelineEntry = {
      step: together + i,
      label: s.do,
      detail: s.detail,
      minutes: s.minutes,
      startsAt: timed ? clock : undefined,
    };
    clock += s.minutes ?? 0;
    return entry;
  });
}
