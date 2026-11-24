import { describe, expect, it } from 'vitest';
import {
  data,
  decisionsPerStage,
  gapsPerStage,
  neighbours,
  orderedSteps,
  roleOneLiner,
  stagesForDecision,
  statusMix,
  statusMixText,
} from '../src/data/selectors';

describe('gap counts per stage', () => {
  it('sums to 26 across all stages', () => {
    const total = data.journeyOrder.reduce((n, k) => n + gapsPerStage(k), 0);
    expect(total).toBe(26);
  });
  it('counts known stages', () => {
    expect(gapsPerStage('L')).toBe(2);
    expect(gapsPerStage('S')).toBe(4);
    expect(gapsPerStage('E')).toBe(4);
    expect(gapsPerStage('A')).toBe(5);
    expect(gapsPerStage('X')).toBe(4);
    expect(gapsPerStage('C')).toBe(0);
  });
});

describe('status mix', () => {
  it('excludes PROP steps', () => {
    const mix = statusMix('S');
    expect(mix.PROP).toBeUndefined();
    expect(mix.LIVE).toBe(8);
  });
  it('counts mixed stages', () => {
    expect(statusMix('E')).toEqual({ LIVE: 6, MANUAL: 2 });
    expect(statusMix('Z')).toEqual({ LIVE: 4, GAP: 1, MANUAL: 1 });
  });
  it('writes counts in words', () => {
    expect(statusMixText(statusMix('E'))).toBe('6 in system today, 2 by phone, not recorded');
  });
});

describe('decisions per stage', () => {
  it('lists unique decisions in a stage', () => {
    expect(decisionsPerStage('S')).toEqual(['OD01', 'OD02', 'OD03']);
    expect(decisionsPerStage('E')).toEqual(['OD05', 'OD11', 'OD06']);
    expect(decisionsPerStage('C')).toEqual([]);
  });
  it('finds stages for a decision', () => {
    expect(stagesForDecision('OD06')).toEqual(['E']);
    expect(stagesForDecision('OD14')).toEqual([]);
  });
});

describe('journey order', () => {
  it('orders by stage, then col', () => {
    const ids = orderedSteps().map((s) => s.id);
    expect(ids[0]).toBe('l1');
    expect(ids[ids.length - 1]).toBe('z5');
    expect(ids.indexOf('m1')).toBeLessThan(ids.indexOf('x1'));
  });
});

describe('before, with and after', () => {
  it('surveyor check-in', () => {
    const n = neighbours('s3');
    expect(n.withYou.map((s) => s.id)).toEqual(['s3b']);
    expect(n.before.map((s) => s.id)).toEqual(['s2', 's2b']);
    expect(n.after.map((s) => s.id)).toEqual(['s4']);
  });
  it('skips proposed calls for non dispatcher steps', () => {
    const n = neighbours('s1b');
    expect(n.after.map((s) => s.id)).toEqual(['s2', 's2b']);
  });
  it('includes proposed calls when the step is a dispatcher call', () => {
    const n = neighbours('d2');
    expect(n.withYou).toEqual([]);
    expect(n.before.map((s) => s.id)).toEqual(['s2', 's2b']);
    expect(n.after.map((s) => s.id)).toEqual(['s3', 's3b']);
  });
  it('first and last steps', () => {
    expect(neighbours('l1').before).toEqual([]);
    expect(neighbours('z5').after).toEqual([]);
  });
});

describe('role one liner', () => {
  it('names stages in journey order', () => {
    expect(roleOneLiner('TQC')).toBe('You act in 1 step across Quality check.');
    expect(roleOneLiner('Finance')).toBe('You act in 1 step across Closure and settlement.');
  });
});

describe('guide', () => {
  it('leaves out steps listed in guide.json', () => {
    const ids = orderedSteps().map((s) => s.id);
    expect(ids).not.toContain('p1b');
    expect(ids).not.toContain('e2b');
    expect(ids).toContain('p1');
  });
});
