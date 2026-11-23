import { useEffect, useMemo, useState } from 'react';
import { Collapsible, SidBadge, StageDot, StatusLabel } from '../components/Bits';
import { TagList } from '../components/Tag';
import { useApp } from '../context';
import {
  CUSTOMER_FACING,
  data,
  gapsForPersona,
  neighbours,
  roleOneLiner,
  stageByKey,
  stagesForPersona,
  stepsForPersona,
} from '../data/selectors';
import type { Persona, StageKey, Step } from '../data/types';
import { cx } from '../lib';

/** Level 1 hides process IDs that the data embeds in step text, e.g. "(scope: see OD11)". */
export function plainText(t: string): string {
  return t.replace(/\s*\((?:[^()]*?)\b(?:OD|G)\d\d\)/g, '').trim();
}

function personaName(p: string) {
  return p === 'System' ? 'System (automatic)' : p;
}

function Neighbour({ label, steps, empty, issues }: { label: string; steps: Step[]; empty: string; issues: boolean }) {
  return (
    <div>
      <div className="eyebrow mb-1.5">{label}</div>
      {steps.length === 0 ? (
        <p className="text-[15px] text-muted">{empty}</p>
      ) : (
        <ul className="space-y-2">
          {steps.map((s) => (
            <li key={s.id} className="text-[15px] leading-snug">
              <span className="font-semibold text-navy">{personaName(s.p)}</span>
              <span className="text-muted">: </span>
              <span className="text-ink">{issues ? s.t : plainText(s.t)}</span>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

function RoleStep({ step, open, onToggle, issues }: { step: Step; open: boolean; onToggle: () => void; issues: boolean }) {
  const { openDeeper } = useApp();
  const n = useMemo(() => neighbours(step.id), [step.id]);
  const deeper = step.sid ? data.deeperLinks[step.sid] : undefined;
  const st = data.status[step.s];
  const panelId = `rs-${step.id}`;
  return (
    <li id={`step-${step.id}`} className="relative scroll-mt-24 pl-8">
      <span aria-hidden className="absolute left-[7px] top-[22px] h-3 w-3 rounded-full border-2 border-white" style={{ background: data.stageColors[step.stage], boxShadow: `0 0 0 2px ${data.stageColors[step.stage]}` }} />
      <div className={cx('rounded-xl border bg-white transition-shadow', open ? 'border-navy/30 shadow-[0_8px_24px_rgba(20,54,92,0.10)]' : 'border-line')}>
        <button type="button" aria-expanded={open} aria-controls={panelId} onClick={onToggle} className="flex w-full items-start gap-3 rounded-xl px-4 py-3.5 text-left">
          <span className="flex-1">
            {issues && (
              <span className="mb-1.5 flex flex-wrap items-center gap-2">
                <SidBadge sid={step.sid} />
              </span>
            )}
            <span className="block text-[17px] font-medium leading-snug text-ink">{issues ? step.t : plainText(step.t)}</span>
          </span>
          <span aria-hidden className={cx('mt-1 text-[18px] leading-none text-teal transition-transform', open && 'rotate-90')}>
            ›
          </span>
        </button>
        {issues && (
          <div className="-mt-1 space-y-2 px-4 pb-3.5">
            {(step.g.length > 0 || step.o.length > 0) && <TagList ids={[...step.g, ...step.o]} />}
            <div>
              <StatusLabel s={step.s} />
              <span className="sr-only">: {st.long}</span>
            </div>
          </div>
        )}
        {open && (
          <div id={panelId} className="space-y-4 border-t border-line px-4 py-4">
            <Neighbour label="Before you" issues={issues} steps={n.before} empty="This is where the journey starts." />
            <Neighbour label="With you" issues={issues} steps={n.withYou} empty="No one else acts in this step." />
            <Neighbour label="After you" issues={issues} steps={n.after} empty="This is the end of the journey." />
            {deeper && step.sid && (
              <button type="button" onClick={() => openDeeper(step.sid!)} className="tap w-full rounded-lg border-2 border-teal px-4 py-2 text-left text-[15px] font-semibold text-teal hover:bg-teal hover:text-white">
                Go deeper: {deeper}
              </button>
            )}
          </div>
        )}
      </div>
    </li>
  );
}

export default function RolePage({ persona, openParam, issuesParam }: { persona: Persona; openParam: string | null; issuesParam: string | null }) {
  const app = useApp();
  const issues = issuesParam === '1' ? true : issuesParam === '0' ? false : app.issues;
  const steps = stepsForPersona(persona.id);
  const stages = stagesForPersona(persona.id);
  const [open, setOpen] = useState<string | null>(openParam);

  useEffect(() => {
    setOpen(openParam);
    if (openParam) {
      requestAnimationFrame(() => document.getElementById(`step-${openParam}`)?.scrollIntoView({ block: 'center' }));
    }
  }, [openParam, persona.id]);

  const groups: { k: StageKey; steps: Step[] }[] = [];
  for (const s of steps) {
    const last = groups[groups.length - 1];
    if (last && last.k === s.stage) last.steps.push(s);
    else groups.push({ k: s.stage, steps: [s] });
  }
  const myGaps = gapsForPersona(persona.id);
  const myDecisions = Array.from(new Set(steps.flatMap((s) => s.o)));

  return (
    <div className="mx-auto max-w-[760px] px-4 pt-6 md:px-8 md:pt-12">
      <header className="mb-8">
        <div className="eyebrow mb-2">Your role</div>
        <h1 className="text-[32px] font-bold leading-[1.1] tracking-[-0.02em] text-navy md:text-[44px]">{persona.id}</h1>
        <p className="mt-2 text-[17px] leading-snug text-muted">{persona.desc}</p>
        <p className="mt-4 rounded-lg bg-paper px-4 py-3 text-[17px] font-medium leading-snug text-ink">{roleOneLiner(persona.id)}</p>
      </header>

      <section aria-labelledby="your-steps">
        <h2 id="your-steps" className="mb-1 text-[22px] font-bold text-navy">
          Your steps
        </h2>
        <p className="mb-5 text-[15px] text-muted">In the order a site moves. Tap a step to see who comes before and after you.</p>
        <div className="relative">
          <span aria-hidden className="absolute bottom-4 left-[12px] top-2 w-[2px] bg-line" />
          {groups.map((g, gi) => (
            <div key={`${g.k}-${gi}`} className="mb-5">
              <h3 className="relative mb-2.5 flex items-center gap-2.5 pl-8 text-[14px] font-semibold uppercase tracking-[0.06em] text-muted">
                <span className="absolute left-[3px] top-1/2 -translate-y-1/2 rounded-full bg-white p-[3px]">
                  <StageDot k={g.k} size={14} />
                </span>
                {stageByKey(g.k).name}
              </h3>
              <ol className="space-y-2.5">
                {g.steps.map((s) => (
                  <RoleStep key={s.id} step={s} issues={issues} open={open === s.id} onToggle={() => setOpen((o) => (o === s.id ? null : s.id))} />
                ))}
              </ol>
            </div>
          ))}
        </div>
      </section>

      <div className="mt-10 space-y-3">
        {CUSTOMER_FACING.has(persona.id) && (
          <Collapsible title="What the customer is told at each stage">
            <ol className="space-y-5">
              {data.journeyOrder.map((k) => {
                const c = data.comms[k];
                if (!c) return null;
                const nothing = c.told.startsWith('Nothing');
                return (
                  <li key={k} className={cx(stages.includes(k) ? '' : '')}>
                    <div className="mb-1.5 flex items-center gap-2 text-[15px] font-bold text-navy">
                      <StageDot k={k} /> {stageByKey(k).name}
                    </div>
                    <dl className="space-y-1 text-[15px] leading-snug">
                      <div>
                        <dt className="inline font-semibold text-muted">Customer does: </dt>
                        <dd className="inline text-ink">{c.does}</dd>
                      </div>
                      <div>
                        <dt className="inline font-semibold text-muted">Told today: </dt>
                        <dd className={cx('inline', nothing ? 'font-semibold text-[#9E2B20]' : 'text-ink')}>{c.told}</dd>
                      </div>
                      <div>
                        <dt className="inline font-semibold text-muted">Designed message: </dt>
                        <dd className="inline text-ink">{c.designed}</dd>
                      </div>
                    </dl>
                  </li>
                );
              })}
            </ol>
          </Collapsible>
        )}
        {persona.id === 'Dispatcher' && (
          <Collapsible title="Your ground rules">
            <ul className="list-disc space-y-2 pl-5 text-[16px] leading-snug text-ink">
              {data.dispatcher.rules.map((r) => (
                <li key={r}>{r}</li>
              ))}
            </ul>
          </Collapsible>
        )}
      </div>

      <section className="mt-10 rounded-xl border border-line bg-paper p-4">
        <label className="flex cursor-pointer items-center justify-between gap-4">
          <span>
            <span className="block text-[17px] font-semibold text-navy">Show process issues</span>
            <span className="block text-[14px] text-muted">Status, step IDs, gaps and open decisions for your steps.</span>
          </span>
          <span className="relative inline-flex shrink-0 items-center">
            <input
              type="checkbox"
              role="switch"
              checked={issues}
              onChange={(e) => app.setIssues(e.target.checked)}
              className="peer h-8 w-14 cursor-pointer appearance-none rounded-full bg-[#C5CCD6] transition-colors checked:bg-teal"
            />
            <span aria-hidden className="pointer-events-none absolute left-1 h-6 w-6 rounded-full bg-white shadow transition-transform peer-checked:translate-x-6" />
          </span>
        </label>
      </section>

      {issues && (
        <section className="mt-8" aria-labelledby="known-issues">
          <h2 id="known-issues" className="mb-1 text-[22px] font-bold text-navy">
            Known issues in your steps
          </h2>
          <p className="mb-4 text-[15px] text-muted">
            {myGaps.length === 0 ? 'No gaps are recorded against your steps.' : `${myGaps.length} ${myGaps.length === 1 ? 'gap' : 'gaps'}${myDecisions.length ? ` and ${myDecisions.length} open ${myDecisions.length === 1 ? 'decision' : 'decisions'}` : ''} touch your steps.`}
          </p>
          <ul className="space-y-3">
            {myGaps.map((g) => (
              <li key={g.id} className="rounded-xl border border-[#F0C9C4] bg-[#FDF5F4] p-4">
                <div className="mb-1.5 flex flex-wrap items-center gap-2">
                  <span className="inline-flex rounded border border-gap bg-[#FBEAE8] px-1.5 text-[13px] font-semibold text-[#9E2B20]">{g.id}</span>
                  <span className="flex items-center gap-1.5 text-[13px] font-semibold text-muted">
                    <StageDot k={g.stage} /> {stageByKey(g.stage).name}
                  </span>
                </div>
                <p className="text-[16px] leading-snug text-ink">{g.t}</p>
                <p className="mt-1.5 text-[13px] text-muted">{g.ref ? `Ref: ${g.ref}` : 'No code yet'}</p>
              </li>
            ))}
          </ul>
          {myDecisions.length > 0 && (
            <div className="mt-5">
              <div className="eyebrow mb-2">Open decisions in your steps</div>
              <TagList ids={myDecisions} size="lg" />
            </div>
          )}
        </section>
      )}
    </div>
  );
}
