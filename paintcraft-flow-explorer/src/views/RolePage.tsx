import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Collapsible, StageDot, personaName, plainText } from '../components/Bits';
import { JourneyBar, Relay, RoleBadge } from '../components/Brand';
import Icon from '../components/Icons';
import { useApp } from '../context';
import { CUSTOMER_FACING, data, neighbours, stageByKey, stagesForPersona, stepsForPersona } from '../data/selectors';
import type { Persona, StageKey, Step } from '../data/types';
import { buildHash, cx, go, useSwipe } from '../lib';

function Neighbour({ label, steps, empty, highlight }: { label: string; steps: Step[]; empty: string; highlight?: boolean }) {
  return (
    <div className={cx('rounded-xl px-3.5 py-3', highlight ? 'bg-lilac' : 'bg-paper')}>
      <div className={cx('text-[13px] font-semibold', highlight ? 'text-brand' : 'text-muted')}>{label}</div>
      {steps.length === 0 ? (
        <p className="mt-1 text-[15px] text-muted">{empty}</p>
      ) : (
        <ul className="mt-1.5 space-y-2">
          {steps.map((s) => (
            <li key={s.id} className="flex items-start gap-2.5 text-[15px] leading-snug">
              <RoleBadge role={s.p} size={26} />
              <span className="min-w-0">
                <span className="block text-[13px] font-semibold text-plum">{personaName(s.p)}</span>
                <span className="text-ink">{plainText(s.t)}</span>
              </span>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

/** Before, with and after: who hands work to you, who works with you, who you hand it to. */
function HandOff({ step }: { step: Step }) {
  const { openDeeper } = useApp();
  const n = useMemo(() => neighbours(step.id), [step.id]);
  const deeper = step.sid ? data.deeperLinks[step.sid] : undefined;
  return (
    <div className="space-y-2.5">
      <Neighbour label="Before you" steps={n.before} empty="This is where the journey starts." />
      <Neighbour label="With you" highlight steps={n.withYou} empty="No one else acts in this step." />
      <Neighbour label="After you" steps={n.after} empty="This is the end of the journey." />
      {deeper && step.sid && (
        <button type="button" onClick={() => openDeeper(step.sid!)} className="tap mt-1 flex w-full items-center justify-between gap-3 rounded-xl border border-brand px-4 py-2 text-left text-[15px] font-semibold text-brand transition-colors duration-150 hover:bg-brand hover:text-white">
          Go deeper: {deeper}
          <Icon name="chevron-right" size={18} />
        </button>
      )}
    </div>
  );
}

function RoleStep({ step, open, onToggle }: { step: Step; open: boolean; onToggle: () => void }) {
  const panelId = `rs-${step.id}`;
  return (
    <li id={`step-${step.id}`} className="scroll-mt-36">
      <div className={cx('rounded-2xl border bg-white transition-[border-color,box-shadow] duration-200', open ? 'border-brand/40 shadow-[0_12px_28px_rgba(46,33,72,0.12)]' : 'border-line shadow-[0_1px_3px_rgba(46,33,72,0.05)] hover:border-brand/30')}>
        <button type="button" aria-expanded={open} aria-controls={panelId} onClick={onToggle} className="flex w-full items-start gap-3 rounded-2xl px-4 py-3.5 text-left">
          <span className="min-w-0 flex-1">
            <span className="block text-[16px] font-medium leading-snug text-ink md:text-[17px]">{plainText(step.t)}</span>
            <span className="mt-2.5 block">
              <Relay step={step} />
            </span>
          </span>
          <span className={cx('mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-full transition-colors duration-200', open ? 'bg-brand text-white' : 'bg-lilac text-brand')}>
            <Icon name="chevron-down" size={18} className={cx('transition-transform duration-200', open && 'rotate-180')} />
          </span>
        </button>
        {open && (
          <div id={panelId} className="reveal border-t border-line px-4 pb-4 pt-3">
            <HandOff step={step} />
          </div>
        )}
      </div>
    </li>
  );
}

/** Stage header as a paint chip: the stage colour, its letter, name and finish line. */
function StageChip({ k, id }: { k: StageKey; id?: string }) {
  const st = stageByKey(k);
  return (
    <h2 id={id} data-k={k} className="mb-3 flex scroll-mt-36 items-stretch overflow-hidden rounded-2xl text-white" style={{ background: `linear-gradient(0deg, rgba(0,0,0,0.16), rgba(0,0,0,0.16)), ${data.stageColors[k]}` }}>
      <span className="flex w-14 shrink-0 items-center justify-center bg-black/10 text-[26px] font-semibold md:w-16 md:text-[30px]">{k}</span>
      <span className="min-w-0 flex-1 px-4 py-3">
        <span className="block text-[17px] font-semibold leading-tight md:text-[19px]">{st.name}</span>
        <span className="mt-0.5 block text-[13px] font-normal leading-snug text-white/85">Done when: {st.done}</span>
      </span>
    </h2>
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
    <div className="sticky top-14 z-30 border-b border-line bg-white/95 backdrop-blur md:top-16">
      <div ref={row} className="no-scrollbar mx-auto flex max-w-[800px] gap-1.5 overflow-x-auto px-4 py-2.5 md:px-8" role="group" aria-label="Jump to a stage">
        {stages.map((k) => {
          const on = current === k;
          return (
            <button
              key={k}
              data-k={k}
              type="button"
              onClick={() => onPick(k)}
              aria-current={on ? 'step' : undefined}
              className={cx('tap flex shrink-0 items-center gap-2 rounded-full border px-3 text-[14px] font-medium transition-colors duration-150', on ? 'border-brand bg-brand text-white' : 'border-line bg-white text-plum hover:border-brand/40')}
            >
              <span className={cx('flex rounded-full', on && 'ring-2 ring-white')}>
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

/** One step at a time: big card, hand-off, swipe or arrows to move. */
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
    <section aria-label="Walk through your steps" className="pt-5">
      <div className="mb-2 flex gap-1" aria-hidden>
        {steps.map((s, i) => (
          <button key={s.id} type="button" tabIndex={-1} onClick={() => { setDir(i > index ? 1 : -1); setIndex(i); }} className="h-2 flex-1 rounded-full transition-opacity duration-200" style={{ background: data.stageColors[s.stage], opacity: i === index ? 1 : i < index ? 0.5 : 0.16 }} />
        ))}
      </div>
      <p className="mb-3 text-[14px] font-medium tabular-nums text-muted" aria-live="polite">
        Step {index + 1} of {steps.length}
      </p>
      <div ref={card} key={step.id} className={cx('overflow-hidden rounded-2xl bg-white shadow-[0_16px_40px_rgba(46,33,72,0.14)] ring-1 ring-line', dir === 1 ? 'slide-from-right' : 'slide-from-left')}>
        <div className="relative px-5 pb-6 pt-5 text-white md:px-7" style={{ background: `linear-gradient(0deg, rgba(0,0,0,0.16), rgba(0,0,0,0.16)), ${c}` }}>
          <div className="flex items-center gap-2.5 text-[14px] font-medium text-white/90">
            <span className="flex h-7 w-7 items-center justify-center rounded-full bg-white/20 text-[14px] font-semibold">{step.stage}</span>
            {st.name}
          </div>
          <p className="mt-4 text-balance text-[22px] font-semibold leading-snug md:text-[28px]">{plainText(step.t)}</p>
          <p className="mt-3 text-[14px] text-white/85">Stage done when: {st.done}</p>
        </div>
        <div className="px-4 py-4 md:px-6 md:py-5">
          <HandOff step={step} />
        </div>
      </div>
      <div className="sticky bottom-[calc(58px+env(safe-area-inset-bottom,0px))] z-20 -mx-4 mt-4 flex gap-2 bg-gradient-to-t from-white via-white to-white/0 px-4 pb-3 pt-5 md:static md:mx-0 md:bg-none md:px-0">
        <button type="button" onClick={prev} disabled={index === 0} className="tap flex flex-1 items-center justify-center gap-1.5 rounded-xl border border-line bg-white text-[16px] font-semibold text-plum transition-colors duration-150 hover:border-brand hover:text-brand disabled:opacity-40 md:flex-none md:px-5">
          <Icon name="chevron-left" size={18} /> Back
        </button>
        <button type="button" onClick={next} disabled={last} className="tap flex flex-[2] items-center justify-center gap-1.5 rounded-xl bg-gold text-[16px] font-semibold text-ink transition-colors duration-150 hover:bg-gold-dark disabled:bg-lilac disabled:text-brand md:flex-none md:px-6">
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
  const active = useMemo(() => new Set(stages), [stages]);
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

  // list mode: the strip follows the stage header nearest the top
  useEffect(() => {
    if (walk) return;
    const heads = stages.map((k) => document.getElementById(`stage-${k}`)).filter((x): x is HTMLElement => !!x);
    const io = new IntersectionObserver(
      (entries) => {
        const vis = entries.filter((e) => e.isIntersecting).sort((a, b) => a.boundingClientRect.top - b.boundingClientRect.top);
        if (vis[0]) setCurrent(vis[0].target.getAttribute('data-k') as StageKey);
      },
      { rootMargin: '-130px 0px -55% 0px' },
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
    <div>
      <section className="hero-band text-white">
        <div className="mx-auto max-w-[800px] px-4 pb-6 pt-5 md:px-8 md:pb-8 md:pt-8">
          <button type="button" onClick={() => go('start')} className="tap -ml-2 inline-flex items-center gap-1 rounded-lg px-2 text-[14px] font-medium text-white/80 hover:text-white">
            <Icon name="chevron-left" size={18} /> All roles
          </button>
          <div className="mt-2 flex items-center gap-3.5">
            <span className="rounded-full ring-4 ring-white/15">
              <RoleBadge role={persona.id} size={52} onDark />
            </span>
            <div className="min-w-0">
              <h1 className="text-[30px] font-semibold leading-[1.1] tracking-[-0.02em] md:text-[44px]">{persona.id}</h1>
              <p className="mt-1 text-[15px] leading-snug text-white/80 md:text-[17px]">{persona.desc}</p>
            </div>
          </div>
          <div className="mt-6">
            <div className="mb-2 flex items-baseline justify-between gap-3 text-[14px]">
              <span className="font-medium text-white">
                You act in <span className="text-gold">{steps.length} {steps.length === 1 ? 'step' : 'steps'}</span> across {stages.length} of 12 stages
              </span>
            </div>
            <JourneyBar active={active} current={current} onPick={pickStage} size="lg" onDark />
          </div>
          <div role="tablist" aria-label="How to view your steps" className="mt-6 grid grid-cols-2 gap-1 rounded-xl bg-white/10 p-1">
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
                className={cx('tap flex items-center justify-center gap-2 rounded-lg text-[15px] font-semibold transition-[background-color,color] duration-150', walk === t.id ? 'bg-white text-brand' : 'text-white/80 hover:text-white')}
              >
                <Icon name={t.icon} size={18} />
                {t.label}
              </button>
            ))}
          </div>
        </div>
      </section>

      <StageStrip stages={stages} current={current} counts={counts} onPick={pickStage} />

      <div className="mx-auto max-w-[800px] px-4 md:px-8">
        {walk ? (
          <WalkThrough steps={steps} index={Math.min(walkIndex, steps.length - 1)} setIndex={setWalkIndex} />
        ) : (
          <section aria-label="Your steps" className="pt-5">
            <p className="mb-5 text-[15px] text-muted">In the order a site moves. Each step shows who hands work to you and who you pass it to. Tap for the detail.</p>
            {groups.map((g, gi) => (
              <div key={`${g.k}-${gi}`} className="mb-7">
                <StageChip k={g.k} id={gi === groups.findIndex((x) => x.k === g.k) ? `stage-${g.k}` : undefined} />
                <ol className="space-y-2.5">
                  {g.steps.map((s) => (
                    <RoleStep key={s.id} step={s} open={open === s.id} onToggle={() => setOpen((o) => (o === s.id ? null : s.id))} />
                  ))}
                </ol>
              </div>
            ))}
            <button type="button" onClick={() => { setWalkIndex(0); setWalk(true); window.scrollTo({ top: 0, behavior: 'smooth' }); }} className="tap flex w-full items-center justify-center gap-2 rounded-xl bg-gold text-[16px] font-semibold text-ink transition-colors duration-150 hover:bg-gold-dark">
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
                      <div className="mb-1.5 flex items-center gap-2 text-[15px] font-semibold text-plum">
                        <StageDot k={k} /> {stageByKey(k).name}
                      </div>
                      <dl className="space-y-1 text-[15px] leading-snug">
                        <div>
                          <dt className="inline font-medium text-muted">Customer does: </dt>
                          <dd className="inline text-ink">{c.does}</dd>
                        </div>
                        <div>
                          <dt className="inline font-medium text-muted">Message to the customer: </dt>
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
    </div>
  );
}
