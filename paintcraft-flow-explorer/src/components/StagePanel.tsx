import { useRef } from 'react';
import { data, stageByKey, stepsInStage } from '../data/selectors';
import type { StageKey, Step } from '../data/types';
import { useSwipe } from '../lib';
import { personaName } from './Bits';
import { RoleBadge } from './Brand';
import StepCard from './StepCard';

export default function StagePanel({ k, persona, onOpen, onNext, onPrev }: { k: StageKey; persona: string | null; onOpen: (id: string) => void; onNext: () => void; onPrev: () => void }) {
  const ref = useRef<HTMLElement>(null);
  useSwipe(ref, onNext, onPrev);
  const st = stageByKey(k);
  const color = data.stageColors[k];
  const steps = stepsInStage(k).filter((s) => !persona || s.p === persona);
  const groups: { p: string; steps: Step[] }[] = [];
  for (const s of steps) {
    const g = groups.find((x) => x.p === s.p);
    if (g) g.steps.push(s);
    else groups.push({ p: s.p, steps: [s] });
  }
  for (const g of groups) g.steps.sort((a, b) => a.col - b.col);
  const comms = data.comms[k];
  const people = Array.from(new Set(stepsInStage(k).map((s) => s.p)));

  return (
    <section ref={ref} aria-label={`${st.name} stage`} className="overflow-hidden rounded-3xl bg-white shadow-[0_10px_30px_rgba(46,33,72,0.10)] ring-1 ring-line">
      <header className="px-5 pb-5 pt-5 text-white md:px-8 md:pb-7 md:pt-7" style={{ background: `linear-gradient(0deg, rgba(0,0,0,0.16), rgba(0,0,0,0.16)), ${color}` }}>
        <div className="flex items-center gap-4">
          <span className="flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl bg-white/20 text-[28px] font-semibold md:h-16 md:w-16 md:text-[32px]">{k}</span>
          <div className="min-w-0 flex-1">
            <h2 className="text-balance text-[24px] font-semibold leading-tight tracking-[-0.01em] md:text-[32px]">{st.name}</h2>
            {st.owner !== 'TBC' && <div className="mt-0.5 text-[14px] text-white/85">Owner: {st.owner}</div>}
          </div>
        </div>
        <div className="mt-5 grid gap-4 md:grid-cols-[1.3fr_1fr]">
          <div>
            <div className="text-[13px] font-medium text-white/75">Stage is done when</div>
            <div className="mt-0.5 text-[17px] font-medium leading-snug">{st.done}</div>
          </div>
          <div>
            <div className="text-[13px] font-medium text-white/75">Who acts here</div>
            <div className="mt-1.5 flex flex-wrap gap-1.5">
              {people.map((p) => (
                <span key={p} className="flex items-center gap-1.5 rounded-full bg-white/15 py-0.5 pl-0.5 pr-2.5 text-[13px] font-medium">
                  <RoleBadge role={p} size={22} onDark />
                  {personaName(p)}
                </span>
              ))}
            </div>
          </div>
        </div>
      </header>

      <div className="grid gap-8 px-5 py-6 md:px-8 md:py-7 lg:grid-cols-[1.6fr_1fr]">
        <div className="space-y-6">
          {groups.length === 0 && <p className="text-[16px] text-muted">This role has no steps in this stage. Pick All above to see everyone.</p>}
          {groups.map((g) => (
            <div key={g.p}>
              <h3 className="mb-2.5 flex items-center gap-2.5 text-[16px] font-semibold text-plum">
                <RoleBadge role={g.p} size={30} />
                {personaName(g.p)}
              </h3>
              <div className="grid gap-2.5 sm:grid-cols-2">
                {g.steps.map((s) => (
                  <StepCard key={s.id} step={s} onOpen={onOpen} />
                ))}
              </div>
            </div>
          ))}
        </div>

        {comms && (
          <aside>
            <div className="rounded-2xl bg-lilac p-5">
              <h3 className="mb-3 flex items-center gap-2.5 text-[17px] font-semibold text-plum">
                <RoleBadge role="Customer" size={30} you />
                The customer at this stage
              </h3>
              <dl className="space-y-3 text-[15px] leading-snug">
                <div>
                  <dt className="text-[13px] font-medium text-brand">Customer does</dt>
                  <dd className="mt-0.5 text-ink">{comms.does}</dd>
                </div>
                <div>
                  <dt className="text-[13px] font-medium text-brand">Message to the customer</dt>
                  <dd className="mt-0.5 font-medium text-ink">{comms.designed}</dd>
                </div>
              </dl>
            </div>
          </aside>
        )}
      </div>
    </section>
  );
}
