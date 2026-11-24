import { useRef } from 'react';
import { data, stageByKey, stepsInStage } from '../data/selectors';
import type { StageKey, Step } from '../data/types';
import { useSwipe } from '../lib';
import { personaName } from './Bits';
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
    <section ref={ref} aria-label={`${st.name} stage`} className="overflow-hidden rounded-2xl border border-line bg-white">
      <header className="px-5 pb-5 pt-5 md:px-7" style={{ background: `linear-gradient(180deg, ${color}1c 0%, #fff 100%)` }}>
        <div className="flex items-center gap-4">
          <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full text-[22px] font-bold text-white md:h-14 md:w-14 md:text-[24px]" style={{ background: color }}>
            {k}
          </span>
          <div className="min-w-0 flex-1">
            <h2 className="text-balance text-[24px] font-bold leading-tight tracking-[-0.01em] text-navy md:text-[30px]">{st.name}</h2>
            {st.owner !== 'TBC' && <div className="mt-0.5 text-[15px] text-muted">Owner: <span className="font-semibold text-ink">{st.owner}</span></div>}
          </div>
        </div>
        <dl className="mt-4 grid gap-3 sm:grid-cols-2">
          <div className="rounded-xl bg-white/80 px-4 py-3 ring-1 ring-line">
            <dt className="text-[13px] font-semibold text-muted">Stage is done when</dt>
            <dd className="mt-0.5 text-[16px] font-medium text-ink">{st.done}</dd>
          </div>
          <div className="rounded-xl bg-white/80 px-4 py-3 ring-1 ring-line">
            <dt className="text-[13px] font-semibold text-muted">Who acts here</dt>
            <dd className="mt-0.5 text-[16px] font-medium text-ink">{people.map(personaName).join(', ')}</dd>
          </div>
        </dl>
      </header>

      <div className="grid gap-8 px-5 py-6 md:px-7 lg:grid-cols-[1.6fr_1fr]">
        <div className="space-y-6">
          {groups.length === 0 && <p className="text-[16px] text-muted">This role has no steps in this stage. Pick All above to see everyone.</p>}
          {groups.map((g) => (
            <div key={g.p}>
              <h3 className="mb-2 text-[16px] font-bold text-navy">{personaName(g.p)}</h3>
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
            <div className="rounded-xl bg-paper p-4">
              <h3 className="mb-3 text-[17px] font-bold text-navy">The customer at this stage</h3>
              <dl className="space-y-3 text-[15px] leading-snug">
                <div>
                  <dt className="text-[13px] font-semibold text-muted">Customer does</dt>
                  <dd className="mt-0.5 text-ink">{comms.does}</dd>
                </div>
                <div>
                  <dt className="text-[13px] font-semibold text-muted">Message to the customer</dt>
                  <dd className="mt-0.5 text-ink">{comms.designed}</dd>
                </div>
              </dl>
            </div>
          </aside>
        )}
      </div>
    </section>
  );
}
