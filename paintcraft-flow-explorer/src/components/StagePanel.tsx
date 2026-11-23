import { data, decisionById, decisionsPerStage, gapsInStage, stageByKey, statusMix, statusMixText, stepsInStage } from '../data/selectors';
import type { StageKey, StatusKey, Step } from '../data/types';
import { cx } from '../lib';
import StepCard from './StepCard';
import { TagList } from './Tag';

const MIX_ORDER: StatusKey[] = ['LIVE', 'P2', 'MANUAL', 'GAP', 'NR'];

export default function StagePanel({ k, persona, onOpen }: { k: StageKey; persona: string | null; onOpen: (id: string) => void }) {
  const st = stageByKey(k);
  const color = data.stageColors[k];
  const mix = statusMix(k);
  const total = MIX_ORDER.reduce((n, s) => n + (mix[s] ?? 0), 0);
  const steps = stepsInStage(k).filter((s) => !persona || s.p === persona);
  const groups: { p: string; steps: Step[] }[] = [];
  for (const s of steps) {
    const g = groups.find((x) => x.p === s.p);
    if (g) g.steps.push(s);
    else groups.push({ p: s.p, steps: [s] });
  }
  for (const g of groups) g.steps.sort((a, b) => a.col - b.col);
  const comms = data.comms[k];
  const toldNothing = comms?.told.startsWith('Nothing');
  const gaps = gapsInStage(k);
  const decs = decisionsPerStage(k);
  const props = stepsInStage(k).filter((s) => s.s === 'PROP').length;

  return (
    <section aria-label={`${st.name} stage`} className="overflow-hidden rounded-2xl border border-line bg-white">
      <header className="px-5 py-5 md:px-7" style={{ background: `linear-gradient(0deg, #fff 0%, ${color}14 100%)`, borderTop: `6px solid ${color}` }}>
        <div className="flex flex-wrap items-center gap-4">
          <span className="flex h-14 w-14 shrink-0 items-center justify-center rounded-full text-[24px] font-bold text-white" style={{ background: color }}>
            {k}
          </span>
          <div className="min-w-0 flex-1">
            <h2 className="text-[26px] font-bold leading-tight tracking-[-0.01em] text-navy md:text-[32px]">{st.name}</h2>
            <div className="mt-0.5 text-[15px] text-muted">
              Owner: <span className={cx('font-semibold', st.owner === 'TBC' ? 'text-gap' : 'text-ink')}>{st.owner === 'TBC' ? 'TBC (no owner named)' : st.owner}</span>
            </div>
          </div>
        </div>
        <dl className="mt-4 grid gap-3 sm:grid-cols-[1fr_auto]">
          <div>
            <dt className="eyebrow">Stage is done when</dt>
            <dd className="mt-0.5 text-[16px] font-medium text-ink">{st.done}</dd>
          </div>
          <div className="sm:text-right">
            <dt className="eyebrow">Exceptions</dt>
            <dd className="mt-0.5 text-[16px] font-semibold tabular-nums text-ink">{st.codes} incident codes</dd>
          </div>
        </dl>
        <div className="mt-4">
          <div className="flex h-3 overflow-hidden rounded-full bg-paper" aria-hidden>
            {MIX_ORDER.filter((s) => mix[s]).map((s) => (
              <span key={s} style={{ width: `${((mix[s] ?? 0) / total) * 100}%`, background: data.status[s].edge }} />
            ))}
          </div>
          <p className="mt-2 text-[15px] text-ink">
            <span className="font-semibold">{statusMixText(mix)}</span>
            {props > 0 && <span className="text-muted">. Plus {props} proposed dispatcher {props === 1 ? 'call' : 'calls'}, not counted.</span>}
          </p>
        </div>
      </header>

      <div className="grid gap-8 px-5 py-6 md:px-7 lg:grid-cols-[1.6fr_1fr]">
        <div className="space-y-6">
          {groups.length === 0 && <p className="text-[16px] text-muted">This role has no steps in this stage.</p>}
          {groups.map((g) => (
            <div key={g.p}>
              <h3 className="eyebrow mb-2">{g.p === 'System' ? 'System (automatic)' : g.p}</h3>
              <div className="grid gap-3 sm:grid-cols-2">
                {g.steps.map((s) => (
                  <StepCard key={s.id} step={s} onOpen={onOpen} />
                ))}
              </div>
            </div>
          ))}
        </div>

        <aside className="space-y-6">
          {comms && (
            <div className="rounded-xl border border-line bg-paper p-4">
              <h3 className="mb-3 text-[17px] font-bold text-navy">Customer view</h3>
              <dl className="space-y-3 text-[15px] leading-snug">
                <div>
                  <dt className="eyebrow">Customer does</dt>
                  <dd className="mt-0.5 text-ink">{comms.does}</dd>
                </div>
                <div>
                  <dt className="eyebrow">Told today</dt>
                  <dd className={cx('mt-0.5', toldNothing ? 'font-semibold text-[#9E2B20]' : 'text-ink')}>{comms.told}</dd>
                  {toldNothing && <dd className="mt-1 text-[13px] font-semibold text-[#9E2B20]">Customer is told nothing here today</dd>}
                </div>
                <div>
                  <dt className="eyebrow">Designed message</dt>
                  <dd className="mt-0.5 text-ink">{comms.designed}</dd>
                </div>
                <div>
                  <dt className="eyebrow">Field and partner</dt>
                  <dd className="mt-0.5 text-ink">{comms.field}</dd>
                </div>
              </dl>
            </div>
          )}
          <div>
            <h3 className="mb-2 text-[17px] font-bold text-navy">
              Gaps in this stage <span className="text-[14px] font-semibold text-gap">{gaps.length} {gaps.length === 1 ? 'gap' : 'gaps'}</span>
            </h3>
            {gaps.length === 0 ? (
              <p className="text-[15px] text-muted">No gaps recorded.</p>
            ) : (
              <ul className="space-y-2.5">
                {gaps.map((g) => (
                  <li key={g.id} className="text-[15px] leading-snug text-ink">
                    <TagList ids={[g.id]} /> <span className="ml-1">{g.t}</span>
                    <span className="mt-0.5 block text-[13px] text-muted">{g.ref ? `Ref: ${g.ref}` : 'No code yet'}</span>
                  </li>
                ))}
              </ul>
            )}
          </div>
          <div>
            <h3 className="mb-2 text-[17px] font-bold text-navy">
              Open decisions in this stage <span className="text-[14px] font-semibold text-[#7A4B00]">{decs.length} {decs.length === 1 ? 'decision' : 'decisions'}</span>
            </h3>
            {decs.length === 0 ? (
              <p className="text-[15px] text-muted">No open decisions.</p>
            ) : (
              <ul className="space-y-2.5">
                {decs.map((id) => {
                  const d = decisionById(id)!;
                  return (
                    <li key={id} className="text-[15px] leading-snug text-ink">
                      <TagList ids={[id]} /> <span className="ml-1 font-semibold">{d.t}.</span> {d.now}
                      <span className="mt-0.5 block text-[13px] text-muted">
                        Who decides: {d.who}
                        {d.lead ? ' (leadership only)' : ''}
                      </span>
                    </li>
                  );
                })}
              </ul>
            )}
          </div>
        </aside>
      </div>
    </section>
  );
}
