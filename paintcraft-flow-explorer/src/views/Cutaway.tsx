import { useMemo, useState } from 'react';
import { PageTitle, StageDot, StatusLabel } from '../components/Bits';
import { useApp } from '../context';
import { data, orderedSteps, stageByKey } from '../data/selectors';
import type { Step } from '../data/types';
import { cx, useReducedMotion } from '../lib';

const keyOf = (s: Step) => s.sid ?? s.id;
const isProblem = (s: Step) => s.g.length > 0 || s.s === 'GAP';

function Toggle({ on, set, label }: { on: boolean; set: (v: boolean) => void; label: string }) {
  return (
    <button type="button" role="switch" aria-checked={on} onClick={() => set(!on)} className="tap inline-flex items-center gap-2.5 rounded-lg px-2 text-[15px] font-semibold text-navy">
      <span className={cx('relative h-6 w-11 rounded-full transition-colors', on ? 'bg-teal' : 'bg-[#C5CCD6]')}>
        <span className={cx('absolute left-0.5 top-0.5 h-5 w-5 rounded-full bg-white shadow transition-transform', on && 'translate-x-5')} />
      </span>
      {label}
    </button>
  );
}

function MiniCard({ s, sel, onClick }: { s: Step; sel: string | null; onClick: () => void }) {
  const st = data.status[s.s];
  const hit = sel !== null && keyOf(s) === sel;
  const fade = sel !== null && !hit;
  return (
    <button
      type="button"
      onClick={onClick}
      title={`${s.sid ?? 'Proposed call'}: ${s.t} (${st.label})`}
      aria-pressed={hit}
      className={cx('block w-full rounded-md px-2 py-1.5 text-left transition-all duration-200', fade && 'opacity-25', hit && 'ring-2 ring-navy ring-offset-1')}
      style={{ background: st.tint, borderLeft: `4px ${s.s === 'PROP' ? 'dashed' : 'solid'} ${st.edge}` }}
    >
      <span className="block text-[13px] font-bold tabular-nums text-navy">{s.sid ?? 'Call'}</span>
      <span className="line-clamp-3 block text-[13px] leading-snug text-ink">{s.t}</span>
    </button>
  );
}

export default function Cutaway() {
  const { openStep } = useApp();
  const reduced = useReducedMotion();
  const [sel, setSel] = useState<string | null>(null);
  const [layer, setLayer] = useState<string | null>(null);
  const [problems, setProblems] = useState(false);
  const [dispatcher, setDispatcher] = useState(true);
  const [mobileLayer, setMobileLayer] = useState<string>('Surveyor');

  const steps = useMemo(() => orderedSteps().filter((s) => (!problems || isProblem(s)) && (dispatcher || s.p !== 'Dispatcher')), [problems, dispatcher]);
  const layers = data.personas.filter((p) => dispatcher || p.id !== 'Dispatcher');
  const sids = Array.from(new Set(orderedSteps().map((s) => s.sid).filter((x): x is string => !!x)));

  const clickCard = (s: Step) => {
    if (sel === keyOf(s)) openStep(s.id);
    else setSel(keyOf(s));
  };

  return (
    <div className="mx-auto max-w-page px-4 pt-8 md:px-8 md:pt-12">
      <PageTitle eyebrow="Process view" title="Engine cutaway">
        Every role as a layer, every stage as a column. Pick a step to light it up across all layers; tap a lit card again for its details.
      </PageTitle>

      <div className="mb-6 flex flex-wrap items-center gap-x-4 gap-y-2">
        <label className="flex items-center gap-2 text-[15px] font-semibold text-navy">
          Step
          <select value={sel ?? ''} onChange={(e) => setSel(e.target.value || null)} className="tap rounded-lg border border-line bg-white px-2 text-[15px]">
            <option value="">None selected</option>
            {sids.map((s) => (
              <option key={s} value={s}>
                {s}
              </option>
            ))}
          </select>
        </label>
        {sel && (
          <button type="button" onClick={() => setSel(null)} className="tap rounded-lg px-2 text-[15px] font-semibold text-teal">
            Clear
          </button>
        )}
        <Toggle on={problems} set={setProblems} label="Show only problems" />
        <Toggle on={dispatcher} set={setDispatcher} label="Show proposed dispatcher" />
      </div>

      {/* phone and small tablet: one layer at a time */}
      <div className="lg:hidden">
        <label className="mb-4 flex flex-col gap-1.5 text-[15px] font-semibold text-navy">
          Layer
          <select value={mobileLayer} onChange={(e) => setMobileLayer(e.target.value)} className="tap rounded-lg border border-line bg-white px-3 text-[16px]">
            {layers.map((p) => (
              <option key={p.id} value={p.id}>
                {p.id}
              </option>
            ))}
          </select>
        </label>
        <ol className="space-y-4">
          {data.journeyOrder.map((k) => {
            const cell = steps.filter((s) => s.stage === k && s.p === mobileLayer);
            if (!cell.length) return null;
            return (
              <li key={k}>
                <div className="mb-1.5 flex items-center gap-2 text-[14px] font-semibold uppercase tracking-[0.06em] text-muted">
                  <StageDot k={k} /> {stageByKey(k).name}
                </div>
                <div className="space-y-2">
                  {cell.map((s) => (
                    <div key={s.id}>
                      <MiniCard s={s} sel={sel} onClick={() => clickCard(s)} />
                      <div className="mt-1 pl-1">
                        <StatusLabel s={s.s} />
                      </div>
                    </div>
                  ))}
                </div>
              </li>
            );
          })}
          {!steps.some((s) => s.p === mobileLayer) && <li className="text-[15px] text-muted">No steps in this layer with the current filters.</li>}
        </ol>
      </div>

      {/* desktop: stacked layers */}
      <div className="hidden overflow-x-auto lg:block">
        <div className="min-w-[1120px]">
          <div className="sticky top-0 grid grid-cols-[132px_repeat(12,minmax(0,1fr))] gap-1.5 pb-2">
            <span />
            {data.journeyOrder.map((k) => (
              <div key={k} className="flex flex-col items-center gap-1 border-b-4 pb-1.5 text-center" style={{ borderColor: data.stageColors[k] }}>
                <span className="text-[15px] font-bold" style={{ color: data.stageColors[k] }}>
                  {k}
                </span>
                <span className="text-[13px] font-medium leading-tight text-muted">{stageByKey(k).name}</span>
              </div>
            ))}
          </div>
          <div className="space-y-2">
            {layers.map((p, i) => {
              const row = steps.filter((s) => s.p === p.id);
              const faded = layer !== null && layer !== p.id;
              return (
                <div
                  key={p.id}
                  className={cx('grid grid-cols-[132px_repeat(12,minmax(0,1fr))] gap-1.5 rounded-xl border p-1.5 transition-all duration-300', !reduced && 'layer-in', faded ? 'border-transparent opacity-30 blur-[0.5px]' : 'border-line bg-white shadow-[0_2px_8px_rgba(20,54,92,0.06)]', layer === p.id && 'border-navy')}
                  style={{ ['--from' as string]: `${-i * 14}px`, animationDelay: `${i * 40}ms` }}
                >
                  <button type="button" aria-pressed={layer === p.id} onClick={() => setLayer((l) => (l === p.id ? null : p.id))} className="flex flex-col items-start justify-center rounded-lg px-2 py-1 text-left hover:bg-paper">
                    <span className="text-[14px] font-bold leading-tight text-navy">{p.id}</span>
                    <span className="text-[13px] text-muted">
                      {row.length} {row.length === 1 ? 'step' : 'steps'}
                    </span>
                  </button>
                  {data.journeyOrder.map((k) => (
                    <div key={k} className="min-h-[44px] space-y-1 rounded-md bg-paper/60 p-0.5">
                      {row
                        .filter((s) => s.stage === k)
                        .map((s) => (
                          <MiniCard key={s.id} s={s} sel={sel} onClick={() => clickCard(s)} />
                        ))}
                    </div>
                  ))}
                </div>
              );
            })}
          </div>
          <p className="mt-3 text-[13px] text-muted">Click a layer name to bring it forward; click again to release it.</p>
        </div>
      </div>
    </div>
  );
}
