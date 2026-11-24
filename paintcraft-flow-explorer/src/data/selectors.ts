import raw from './paintcraft.json';
import guide from './guide.json';
import type { Decision, Gap, PaintcraftData, Persona, Stage, StageKey, StatusKey, Step } from './types';

export const data = raw as unknown as PaintcraftData;


export const ROLE_PERSONAS: Persona[] = data.personas.filter((p) => p.id !== 'System');

/** Personas whose role page carries the "What the customer is told" section. */
export const CUSTOMER_FACING = new Set(['Customer', 'Contact center', 'Surveyor', 'CA', 'Dispatcher']);

export function roleSlug(personaId: string): string {
  return personaId.toLowerCase().replace(/\s+/g, '-');
}

export function personaFromSlug(slug: string): Persona | undefined {
  return ROLE_PERSONAS.find((p) => roleSlug(p.id) === slug);
}

export function stageIndex(k: StageKey, d: PaintcraftData = data): number {
  return d.journeyOrder.indexOf(k);
}

export function stageByKey(k: StageKey, d: PaintcraftData = data): Stage {
  const s = d.stages.find((x) => x.k === k);
  if (!s) throw new Error(`Unknown stage ${k}`);
  return s;
}

const HIDDEN = new Set<string>(guide.hideSteps);

/**
 * All steps in journey order: stage order, then col, then position in the JSON.
 * For the app's own data, steps listed in guide.json are left out (they describe a fault, not an action).
 */
export function orderedSteps(d: PaintcraftData = data): Step[] {
  return d.steps
    .filter((s) => d !== data || !HIDDEN.has(s.id))
    .map((s, i) => ({ s, i }))
    .sort((a, b) => {
      const ds = stageIndex(a.s.stage, d) - stageIndex(b.s.stage, d);
      if (ds !== 0) return ds;
      if (a.s.col !== b.s.col) return a.s.col - b.s.col;
      return a.i - b.i;
    })
    .map((x) => x.s);
}

export function stepById(id: string, d: PaintcraftData = data): Step | undefined {
  return d.steps.find((s) => s.id === id);
}

export function gapById(id: string, d: PaintcraftData = data): Gap | undefined {
  return d.gaps.find((g) => g.id === id);
}

export function decisionById(id: string, d: PaintcraftData = data): Decision | undefined {
  return d.decisions.find((g) => g.id === id);
}

/** Number of gaps whose stage is k. */
export function gapsPerStage(k: StageKey, d: PaintcraftData = data): number {
  return d.gaps.filter((g) => g.stage === k).length;
}

export function gapsInStage(k: StageKey, d: PaintcraftData = data): Gap[] {
  return d.gaps.filter((g) => g.stage === k);
}

export function gapsByTheme(theme: string, d: PaintcraftData = data): Gap[] {
  return d.gaps.filter((g) => g.theme === theme);
}

export type StatusMix = Partial<Record<StatusKey, number>>;

/** Status counts for the steps in a stage, excluding PROP (proposed dispatcher calls). */
export function statusMix(k: StageKey, d: PaintcraftData = data): StatusMix {
  const mix: StatusMix = {};
  for (const s of d.steps) {
    if (s.stage !== k || s.s === 'PROP') continue;
    mix[s.s] = (mix[s.s] ?? 0) + 1;
  }
  return mix;
}

/** Unique decision IDs referenced by steps in stage k, in first-seen journey order. */
export function decisionsPerStage(k: StageKey, d: PaintcraftData = data): string[] {
  const out: string[] = [];
  for (const s of orderedSteps(d)) {
    if (s.stage !== k) continue;
    for (const o of s.o) if (!out.includes(o)) out.push(o);
  }
  return out;
}

/** Stages (journey order) where a decision is referenced by a step. */
export function stagesForDecision(id: string, d: PaintcraftData = data): StageKey[] {
  const out: StageKey[] = [];
  for (const s of orderedSteps(d)) if (s.o.includes(id) && !out.includes(s.stage)) out.push(s.stage);
  return out;
}

export function stepsForPersona(p: string, d: PaintcraftData = data): Step[] {
  return orderedSteps(d).filter((s) => s.p === p);
}

export function stepsInStage(k: StageKey, d: PaintcraftData = data): Step[] {
  return orderedSteps(d).filter((s) => s.stage === k);
}

/** Stages (journey order) in which a persona has at least one step. */
export function stagesForPersona(p: string, d: PaintcraftData = data): StageKey[] {
  const out: StageKey[] = [];
  for (const s of stepsForPersona(p, d)) if (!out.includes(s.stage)) out.push(s.stage);
  return out;
}

/** Gaps (unique, in journey order) attached to a persona's steps. */
export function gapsForPersona(p: string, d: PaintcraftData = data): Gap[] {
  const ids: string[] = [];
  for (const s of stepsForPersona(p, d)) for (const g of s.g) if (!ids.includes(g)) ids.push(g);
  return ids.map((id) => gapById(id, d)).filter((g): g is Gap => !!g);
}

/** Group key: steps sharing a sid are one step; a step with no sid stands alone. */
function groupKey(s: Step): string {
  return s.sid ?? `#${s.id}`;
}

export interface Neighbours {
  before: Step[];
  withYou: Step[];
  after: Step[];
}

/**
 * Before, with and after for a step, derived from journey order.
 * "With you" is every other card with the same sid.
 * "Before" and "after" are the nearest neighbouring step groups.
 * Proposed dispatcher calls (PROP) are skipped as neighbours unless the step itself is PROP,
 * so today's flow is not interrupted by calls that do not exist yet.
 */
export function neighbours(stepId: string, d: PaintcraftData = data): Neighbours {
  const all = orderedSteps(d);
  const step = all.find((s) => s.id === stepId);
  if (!step) return { before: [], withYou: [], after: [] };
  const includeProp = step.s === 'PROP';
  const list = all.filter((s) => includeProp || s.s !== 'PROP' || s.id === step.id);
  const keys: string[] = [];
  for (const s of list) if (!keys.includes(groupKey(s))) keys.push(groupKey(s));
  const myKey = groupKey(step);
  const idx = keys.indexOf(myKey);
  const groupOf = (k: string | undefined) => (k ? list.filter((s) => groupKey(s) === k) : []);
  return {
    before: groupOf(keys[idx - 1]),
    withYou: step.sid ? all.filter((s) => s.sid === step.sid && s.id !== step.id) : [],
    after: groupOf(keys[idx + 1]),
  };
}

export function statusMixText(mix: StatusMix, d: PaintcraftData = data): string {
  const order: StatusKey[] = ['LIVE', 'P2', 'MANUAL', 'GAP', 'NR'];
  return order
    .filter((k) => mix[k])
    .map((k) => `${mix[k]} ${d.status[k].label.startsWith('Pulse') ? d.status[k].label : d.status[k].label.toLowerCase()}`)
    .join(', ');
}

export function plural(n: number, one: string, many?: string): string {
  return `${n} ${n === 1 ? one : many ?? one + 's'}`;
}

/** "A, B and C" */
export function listText(items: string[]): string {
  if (items.length <= 1) return items.join('');
  return `${items.slice(0, -1).join(', ')} and ${items[items.length - 1]}`;
}

export function roleOneLiner(p: string, d: PaintcraftData = data): string {
  const steps = stepsForPersona(p, d);
  const names = stagesForPersona(p, d).map((k) => stageByKey(k, d).name);
  return `You act in ${plural(steps.length, 'step')} across ${listText(names)}.`;
}
