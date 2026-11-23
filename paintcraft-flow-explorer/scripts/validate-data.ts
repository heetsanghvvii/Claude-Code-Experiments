import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, resolve } from 'node:path';

const here = dirname(fileURLToPath(import.meta.url));
const text = readFileSync(resolve(here, '../src/data/paintcraft.json'), 'utf8');
const d = JSON.parse(text);
const fails: string[] = [];
const check = (ok: boolean, msg: string) => {
  console.log(`${ok ? 'PASS' : 'FAIL'}  ${msg}`);
  if (!ok) fails.push(msg);
};

check(d.stages.length === 12, `12 stages (found ${d.stages.length})`);
check(d.steps.length === 62, `62 steps (found ${d.steps.length})`);
const prop = d.steps.filter((s: any) => s.s === 'PROP').length;
check(prop === 11, `11 PROP steps (found ${prop})`);
check(d.gaps.length === 26, `26 gaps (found ${d.gaps.length})`);
check(d.decisions.length === 17, `17 decisions (found ${d.decisions.length})`);
const lead = d.decisions.filter((x: any) => x.lead === true).length;
check(lead === 5, `5 leadership decisions (found ${lead})`);
const ruleRows = d.rules.reduce((n: number, r: any) => n + r.rows.length, 0);
check(ruleRows === 28, `28 rule rows (found ${ruleRows})`);

const gapIds = new Set(d.gaps.map((g: any) => g.id));
const decIds = new Set(d.decisions.map((x: any) => x.id));
const usedGaps = new Set<string>();
for (const s of d.steps) {
  for (const g of s.g) {
    usedGaps.add(g);
    check(gapIds.has(g), `step ${s.id}: gap ${g} exists`);
  }
  for (const o of s.o) check(decIds.has(o), `step ${s.id}: decision ${o} exists`);
  check(d.journeyOrder.includes(s.stage), `step ${s.id}: stage ${s.stage} is in journeyOrder`);
}
const sideText = JSON.stringify(d.contractors) + JSON.stringify(d.dispatcher);
for (const g of d.gaps) {
  check(usedGaps.has(g.id) || sideText.includes(g.id), `gap ${g.id} appears in a step or in contractors/dispatcher`);
}
for (const id of [...d.contractors.open, ...d.dispatcher.open]) check(decIds.has(id), `side decision ${id} exists`);
check(!/[\u2013\u2014]/.test(text), 'no em or en dash in the JSON');

if (fails.length) {
  console.error(`\n${fails.length} check(s) failed.`);
  process.exit(1);
}
console.log('\nAll data checks passed.');
