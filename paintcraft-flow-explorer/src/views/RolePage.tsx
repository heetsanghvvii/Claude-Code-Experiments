import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Collapsible, StageDot, personaName, plainText } from '../components/Bits';
import Icon from '../components/Icons';
import { useApp } from '../context';
import { CUSTOMER_FACING, data, neighbours, stageByKey, stagesForPersona, stepsForPersona } from '../data/selectors';
import type { Persona, StageKey, Step } from '../data/types';
import { buildHash, cx, useSwipe } from '../lib';

function Neighbour({ label, steps, empty, tone }: { label: string; steps: Step[]; empty: string; tone: 'before' | 'with' | 'after' }) {
  return (
    <div className="relative pl-6">
      <span aria-hidden className={cx('absolute left-0 top-[5px] h-3 w-3 rounded-full border-2', tone === 'with' ? 'border-teal bg-teal' : 'border-navy/40 bg-white')} />
      <div className="text-[13px] font-semibold text-muted">{label}</div>
      {steps.length === 0 ? (
        <p className="mt-0.5 text-[15px] text-muted">{empty}</p>
      ) : (
        <ul className="mt-0.5 space-y-1.5">
          {steps.map((s) => (
            <li key={s.id} className="text-[15px] leading-snug">
              <span className="font-semibold text-navy">{personaName(s.p)}</span>
              <span className="text-muted">: </span>
              <span className="text-ink">{plainText(s.t)}</span>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

/** Before, with and after, drawn as a short vertical hand-off line. */
function HandOff({ step }: { step: Step }) {
  const { openDeeper } = useApp();
  const n = useMemo(() => neighbours(step.id), [step.id]);
  const deeper = step.sid ? data.deeperLinks[step.sid] : undefined;
  return (
    <div className="space-y-4">
      <div className="relative space-y-4">
        <span aria-hidden className="absolute bottom-2 left-[5px] top-2 w-[2px] bg-line" />
        <Neighbour label="Before you" tone="before" steps={n.before} empty="This is where the journey starts." />
        <Neighbour label="With you" tone="with" steps={n.withYou} empty="No one else acts in this step." />
        <Neighbour label="After you" tone="after" steps={n.after} empty="This is the end of the journey." />
      </div>
      {deeper && step.sid && (
        <button type="button" onClick={() => openDeeper(step.sid!)} className="tap flex w-full items-center justify-between gap-3 rounded-lg border border-teal px-4 py-2 text-left text-[15px] font-semibold text-teal transition-colors duration-150 hover:bg-teal hover:text-white">
          Go deeper: {deeper}
          <Icon name="chevron-right" size={18} />
        </button>
      )}
    </div>
  );
}

function RoleStep({ step, open, onToggle }: { step: Step; open: boolean; onToggle: () => void }) {
  const panelId = `rs-${step.id}`;
  const c = data.stageColors[step.stage];
  return (
    <li id={`step-${step.id}`} className="relative scroll-mt-32 pl-8">
      <span aria-hidden className="absolute left-[7px] top-[21px] h-3 w-3 rounded-full border-2 border-white" style={{ background: c, boxShadow: `0 0 0 2px ${c}` }} />
      <div className={cx('rounded-xl border bg-white transition-[border-color,box-shadow] duration-200', open ? 'border-navy/25 shadow-[0_8px_24px_rgba(20,54,92,0.10)]' : 'border-line hover:border-navy/25')}>
        <button type="button" aria-expanded={open} aria-controls={panelId} onClick={onToggle} className="flex w-full items-start gap-3 rounded-xl px-4 py-3.5 text-left">
          <span className="flex-1 text-[17px] font-medium leading-snug text-ink">{plainText(step.t)}</span>
          <Icon name="chevron-down" size={20} className={cx('mt-0.5 shrink-0 text-teal transition-transform duration-200', open && 'rotate-180')} />
        </button>
        {open && (
          <div id={panelId} className="reveal border-t border-line px-4 py-4">
            <HandOff step={step} />
          </div>
        )}
      </div>
    </li>
  );
}

/** Sticky row of the role's stages. Tapping jumps; the current stage follows the scroll. */
function StageStrip({ stages, current, counts, onPick }: { stages: StageKey[]; current: StageKey | null; counts: Record<string, number>; onPick: (k: StageKey) => void }) {
  const row = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!current || !row.current) return;
    const el = row.current.querySelector<HTMLElement>(`[data-k="${current}"]`);
    if (!el) return;
    const r = row.current;
    r.scrollTo({ left: el.offsetLeft - r.clientWidth / 2 + el.clientWidth / 2, behavior: 'smooth' });
  }, [current]);
  return (
    <div className="sticky top-14 z-30 -mx-4 border-b border-line bg-white/95 backdrop-blur md:top-16 md:mx-0 md:rounded-b-xl">
      <div ref={row} className="no-scrollbar flex gap-1.5 overflow-x-auto px-4 py-2 md:px-2" role="group" aria-label="Jump to a stage">
        {stages.map((k) => {
          const on = current === k;
          return (
            <button
              key={k}
              data-k={k}
              type="button"
              onClick={() => onPick(k)}
              aria-current={on ? 'step' : undefined}
              className={cx('tap flex shrink-0 items-center gap-2 rounded-full border px-3 text-[14px] font-semibold transition-colors duration-150', on ? 'border-navy bg-navy text-white' : 'border-line bg-white text-navy hover:border-navy/40')}
            >
              <span className={cx('rounded-full', on && 'ring-2 ring-white')}>
                <StageDot k={k} size={9} />
              </span>
              {stageByKey(k).name}
              <span className={cx('tabular-nums', on ? 'text-white/75' : 'text-muted')}>{counts[k]}</span>
            </button>
          );
        })}
      </div>
    </div>
  );
}

/** One step at a time: big card, hand-off line, swipe or arrows to move. */
function WalkThrough({ steps, index, setIndex }: { steps: Step[]; index: number; setIndex: (i: number) => void }) {
  const step = steps[index];
  const card = useRef<HTMLDivElement>(null);
  const [dir, setDir] = useState<1 | -1>(1);
  const next = useCallback(() => {
    if (index < steps.length - 1) {
      setDir(1);
      setIndex(index + 1);
    }
  }, [index, steps.length, setIndex]);
  const prev = useCallback(() => {
    if (index > 0) {
      setDir(-1);
      setIndex(index - 1);
    }
  }, [index, setIndex]);
  useSwipe(card, next, prev);
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const t = e.target as HTMLElement;
      if (t && (t.tagName === 'INPUT' || t.isContentEditable)) return;
      if (document.querySelector('[aria-modal="true"]') || document.documentElement.classList.contains('present')) return;
      if (e.key === 'ArrowRight') next();
      else if (e.key === 'ArrowLeft') prev();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [next, prev]);

  const st = stageByKey(step.stage);
  const c = data.stageColors[step.stage];
  const last = index === steps.length - 1;
  return (
    <section aria-label="Walk through your steps" className="mt-5">
      <div className="mb-3 flex gap-1" aria-hidden>
        {steps.map((s, i) => (
          <button key={s.id} type="button" tabIndex={-1} onClick={() => { setDir(i > index ? 1 : -1); setIndex(i); }} className="h-2 flex-1 rounded-full transition-opacity duration-200" style={{ background: data.stageColors[s.stage], opacity: i === index ? 1 : i < index ? 0.55 : 0.18 }} />
        ))}
      </div>
      <p className="mb-3 text-[14px] font-semibold tabular-nums text-muted" aria-live="polite">
        Step {index + 1} of {steps.length}
      </p>
      <div ref={card} key={step.id} className={cx('overflow-hidden rounded-2xl border border-line bg-white shadow-[0_10px_30px_rgba(20,54,92,0.08)]', dir === 1 ? 'slide-from-right' : 'slide-from-left')}>
        <div className="px-5 pb-5 pt-4" style={{ background: `linear-gradient(180deg, ${c}1f 0%, #fff 100%)` }}>
          <div className="flex items-center gap-2 text-[15px] font-semibold text-navy">
            <StageDot k={step.stage} size={12} />
            {st.name}
          </div>
          <p className="mt-3 text-balance text-[22px] font-semibold leading-snug text-ink md:text-[26px]">{plainText(step.t)}</p>
          <p className="mt-3 text-[14px] text-muted">
            This stage is done when: <span className="font-medium text-ink">{st.done}</span>
          </p>
        </div>
        <div className="border-t border-line px-5 py-5">
          <HandOff step={step} />
        </div>
      </div>
      <div className="sticky bottom-[calc(58px+env(safe-area-inset-bottom,0px))] z-20 -mx-4 mt-4 flex gap-2 bg-gradient-to-t from-white via-white to-white/0 px-4 pb-3 pt-4 md:static md:mx-0 md:bg-none md:px-0">
        <button type="button" onClick={prev} disabled={index === 0} className="tap flex flex-1 items-center justify-center gap-1.5 rounded-xl border border-line bg-white text-[16px] font-semibold text-navy transition-colors duration-150 hover:border-navy disabled:opacity-40 md:flex-none md:px-5">
          <Icon name="chevron-left" size={18} /> Back
        </button>
        <button type="button" onClick={next} disabled={last} className="tap flex flex-[2] items-center justify-center gap-1.5 rounded-xl bg-teal text-[16px] font-semibold text-white transition-colors duration-150 hover:bg-[#0c7072] disabled:bg-navy disabled:opacity-100 md:flex-none md:px-6">
          {last ? 'You have reached your last step' : 'Next step'} {!last && <Icon name="chevron-right" size={18} />}
        </button>
      </div>
      <p className="mt-1 hidden text-[13px] text-muted md:block">Left and right arrow keys move between steps.</p>
      <p className="mt-1 text-[13px] text-muted md:hidden">Swipe the card left or right to move.</p>
    </section>
  );
}

export default function RolePage({ persona, openParam, modeParam }: { persona: Persona; openParam: string | null; modeParam: string | null }) {
  const { presenting } = useApp();
  const steps = stepsForPersona(persona.id);
  const stages = stagesForPersona(persona.id);
  const [open, setOpen] = useState<string | null>(openParam);
  const [walk, setWalk] = useState(modeParam === 'walk');
  const [walkIndex, setWalkIndex] = useState(() => Math.max(0, steps.findIndex((s) => s.id === openParam)));
  const [current, setCurrent] = useState<StageKey | null>(stages[0] ?? null);
  const counts = useMemo(() => {
    const c: Record<string, number> = {};
    for (const s of steps) c[s.stage] = (c[s.stage] ?? 0) + 1;
    return c;
  }, [steps]);

  useEffect(() => {
    setOpen(openParam);
    if (openParam && !walk) requestAnimationFrame(() => document.getElementById(`step-${openParam}`)?.scrollIntoView({ block: 'center' }));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [openParam, persona.id]);
  useEffect(() => setWalk(modeParam === 'walk'), [modeParam]);

  // keep the mode in the link without adding history entries
  useEffect(() => {
    if (presenting) return;
    const h = buildHash(`role-${location.hash.slice(1).split('?')[0].slice(5)}`, { mode: walk ? 'walk' : null, open });
    if (location.hash !== h) history.replaceState(null, '', h);
  }, [walk, open, presenting]);

  // list mode: the strip follows the stage heading nearest the top
  useEffect(() => {
    if (walk) return;
    const heads = stages.map((k) => document.getElementById(`stage-${k}`)).filter((x): x is HTMLElement => !!x);
    const io = new IntersectionObserver(
      (entries) => {
        const vis = entries.filter((e) => e.isIntersecting).sort((a, b) => a.boundingClientRect.top - b.boundingClientRect.top);
        if (vis[0]) setCurrent(vis[0].target.getAttribute('data-k') as StageKey);
      },
      { rootMargin: '-120px 0px -55% 0px' },
    );
    heads.forEach((h) => io.observe(h));
    return () => io.disconnect();
  }, [walk, stages]);
  useEffect(() => {
    if (walk && steps[walkIndex]) setCurrent(steps[walkIndex].stage);
  }, [walk, walkIndex, steps]);

  const pickStage = (k: StageKey) => {
    setCurrent(k);
    if (walk) setWalkIndex(steps.findIndex((s) => s.stage === k));
    else document.getElementById(`stage-${k}`)?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  const groups: { k: StageKey; steps: Step[] }[] = [];
  for (const s of steps) {
    const last = groups[groups.length - 1];
    if (last && last.k === s.stage) last.steps.push(s);
    else groups.push({ k: s.stage, steps: [s] });
  }

  return (
    <div className="mx-auto max-w-[760px] px-4 pt-6 md:px-8 md:pt-10">
      <header className="mb-5">
        <h1 className="text-[32px] font-bold leading-[1.1] tracking-[-0.02em] text-navy md:text-[42px]">{persona.id}</h1>
        <p className="mt-1.5 text-[17px] leading-snug text-muted">{persona.desc}</p>
        <p className="mt-3 text-[15px] font-semibold tabular-nums text-ink">
          You act in {steps.length} {steps.length === 1 ? 'step' : 'steps'} across {stages.length} {stages.length === 1 ? 'stage' : 'stages'}.
        </p>
      </header>

      <div role="tablist" aria-label="How to view your steps" className="mb-1 grid grid-cols-2 gap-1 rounded-xl bg-paper p-1">
        {[
          { id: false, label: 'All steps', icon: 'steps' as const },
          { id: true, label: 'Walk through', icon: 'walk' as const },
        ].map((t) => (
          <button
            key={t.label}
            type="button"
            role="tab"
            aria-selected={walk === t.id}
            onClick={() => setWalk(t.id)}
            className={cx('tap flex items-center justify-center gap-2 rounded-lg text-[15px] font-semibold transition-[background-color,color,box-shadow] duration-150', walk === t.id ? 'bg-white text-navy shadow-[0_1px_3px_rgba(20,54,92,0.15)]' : 'text-muted hover:text-navy')}
          >
            <Icon name={t.icon} size={18} />
            {t.label}
          </button>
        ))}
      </div>

      <StageStrip stages={stages} current={current} counts={counts} onPick={pickStage} />

      {walk ? (
        <WalkThrough steps={steps} index={Math.min(walkIndex, steps.length - 1)} setIndex={setWalkIndex} />
      ) : (
        <section aria-label="Your steps" className="mt-5">
          <p className="mb-4 text-[15px] text-muted">In the order a site moves. Tap a step to see who comes before and after you.</p>
          <div className="relative">
            <span aria-hidden className="absolute bottom-4 left-[12px] top-2 w-[2px] bg-line" />
            {groups.map((g, gi) => (
              <div key={`${g.k}-${gi}`} className="mb-6">
                <h2 id={gi === groups.findIndex((x) => x.k === g.k) ? `stage-${g.k}` : undefined} data-k={g.k} className="relative mb-2.5 flex scroll-mt-32 items-center gap-2.5 pl-8 text-[16px] font-bold text-navy">
                  <span className="absolute left-[3px] top-1/2 -translate-y-1/2 rounded-full bg-white p-[3px]">
                    <StageDot k={g.k} size={14} />
                  </span>
                  {stageByKey(g.k).name}
                </h2>
                <ol className="space-y-2.5">
                  {g.steps.map((s) => (
                    <RoleStep key={s.id} step={s} open={open === s.id} onToggle={() => setOpen((o) => (o === s.id ? null : s.id))} />
                  ))}
                </ol>
              </div>
            ))}
          </div>
          <button type="button" onClick={() => { setWalkIndex(0); setWalk(true); window.scrollTo({ top: 0, behavior: 'smooth' }); }} className="tap mt-2 flex w-full items-center justify-center gap-2 rounded-xl bg-teal text-[16px] font-semibold text-white transition-colors duration-150 hover:bg-[#0c7072]">
            <Icon name="walk" size={18} /> Walk through my steps one by one
          </button>
        </section>
      )}

      <div className="mt-10 space-y-3">
        {CUSTOMER_FACING.has(persona.id) && (
          <Collapsible title="What the customer is told at each stage">
            <ol className="space-y-5">
              {data.journeyOrder.map((k) => {
                const c = data.comms[k];
                if (!c) return null;
                return (
                  <li key={k}>
                    <div className="mb-1.5 flex items-center gap-2 text-[15px] font-bold text-navy">
                      <StageDot k={k} /> {stageByKey(k).name}
                    </div>
                    <dl className="space-y-1 text-[15px] leading-snug">
                      <div>
                        <dt className="inline font-semibold text-muted">Customer does: </dt>
                        <dd className="inline text-ink">{c.does}</dd>
                      </div>
                      <div>
                        <dt className="inline font-semibold text-muted">Message to the customer: </dt>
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
                <li key={r}>{plainText(r)}</li>
              ))}
            </ul>
          </Collapsible>
        )}
      </div>
    </div>
  );
}
