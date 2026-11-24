import { useCallback, useEffect, useRef, useState } from 'react';
import { PageTitle, personaName } from '../components/Bits';
import Icon from '../components/Icons';
import JourneyLine from '../components/JourneyLine';
import StagePanel from '../components/StagePanel';
import { useApp } from '../context';
import { data, stagesForPersona } from '../data/selectors';
import type { StageKey } from '../data/types';
import { buildHash, cx } from '../lib';

const STEP_MS = 2500;

export default function Journey({ stageParam, stepParam, autoplay }: { stageParam: string | null; stepParam: string | null; autoplay?: boolean }) {
  const { openStep, presenting } = useApp();
  const order = data.journeyOrder;
  const valid = (s: string | null): s is StageKey => !!s && (order as string[]).includes(s);
  const [stage, setStage] = useState<StageKey>(valid(stageParam) ? stageParam : 'L');
  const [persona, setPersona] = useState<string | null>(null);
  const [playing, setPlaying] = useState(false);
  const timer = useRef<number | null>(null);

  useEffect(() => {
    if (valid(stageParam)) setStage(stageParam);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [stageParam]);

  useEffect(() => {
    if (stepParam) openStep(stepParam);
  }, [stepParam, openStep]);

  // reflect the selected stage in the URL without adding history entries
  useEffect(() => {
    if (presenting) return;
    const h = buildHash('journey', { stage });
    if (window.location.hash !== h) history.replaceState(null, '', h);
  }, [stage, presenting]);

  const select = useCallback((k: StageKey) => {
    setStage(k);
  }, []);

  const move = useCallback(
    (d: number) => {
      setStage((s) => order[Math.max(0, Math.min(order.length - 1, order.indexOf(s) + d))]);
    },
    [order],
  );

  // play-through
  useEffect(() => {
    if (!playing) return;
    timer.current = window.setInterval(() => {
      setStage((s) => {
        const i = order.indexOf(s);
        if (i >= order.length - 1) {
          setPlaying(false);
          return s;
        }
        return order[i + 1];
      });
    }, STEP_MS);
    return () => {
      if (timer.current) window.clearInterval(timer.current);
    };
  }, [playing, order]);

  useEffect(() => {
    if (autoplay) {
      setStage('L');
      setPlaying(true);
    }
  }, [autoplay]);

  const play = () => {
    if (playing) {
      setPlaying(false);
      return;
    }
    if (stage === order[order.length - 1]) setStage(order[0]);
    setPlaying(true);
  };

  // arrow keys step through stations (not while presenting: presentation owns the arrows)
  useEffect(() => {
    if (presenting) return;
    const onKey = (e: KeyboardEvent) => {
      const t = e.target as HTMLElement;
      if (t && (t.tagName === 'INPUT' || t.tagName === 'TEXTAREA' || t.isContentEditable)) return;
      if (document.querySelector('[aria-modal="true"]')) return;
      if (e.key === 'ArrowRight') {
        e.preventDefault();
        setPlaying(false);
        move(1);
      } else if (e.key === 'ArrowLeft') {
        e.preventDefault();
        setPlaying(false);
        move(-1);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [move, presenting]);

  const active = persona ? new Set(stagesForPersona(persona)) : null;
  const idx = order.indexOf(stage);

  return (
    <div className="mx-auto max-w-page px-4 pt-8 md:px-8 md:pt-12">
      {!presenting && (
        <PageTitle title="The journey, lead to closure">
          Twelve stages. Tap a stage, or play the journey. Milestone payments run alongside Execution.
        </PageTitle>
      )}

      <div className={cx('mb-4 flex-wrap items-center gap-2', presenting ? 'hidden' : 'flex')}>
        <button type="button" onClick={play} className="tap inline-flex items-center gap-2 rounded-lg bg-teal px-5 text-[16px] font-semibold text-white hover:bg-[#0c7072]">
          <Icon name={playing ? 'pause' : 'play'} size={16} />
          {playing ? 'Pause' : idx > 0 && idx < order.length - 1 ? 'Resume journey' : 'Play journey'}
        </button>
        <button type="button" onClick={() => { setPlaying(false); move(-1); }} disabled={idx === 0} className="tap rounded-lg border border-line px-3 text-[15px] font-semibold text-navy disabled:opacity-40" aria-label="Previous stage">
          <span className="flex items-center gap-1"><Icon name="chevron-left" size={18} />Prev</span>
        </button>
        <button type="button" onClick={() => { setPlaying(false); move(1); }} disabled={idx === order.length - 1} className="tap rounded-lg border border-line px-3 text-[15px] font-semibold text-navy disabled:opacity-40" aria-label="Next stage">
          <span className="flex items-center gap-1">Next<Icon name="chevron-right" size={18} /></span>
        </button>
        <span className="ml-1 text-[14px] text-muted tabular-nums" aria-live="polite">
          Stage {idx + 1} of {order.length}
        </span>
        <span className="ml-auto hidden text-[13px] text-muted md:inline">Left and right arrow keys move between stages</span>
        <span className="w-full text-[13px] text-muted md:hidden">Swipe the stage card left or right to move.</span>
      </div>

      <div className="mb-3 rounded-2xl border border-line bg-white px-2 pt-2">
        <JourneyLine selected={stage} onSelect={(k) => { setPlaying(false); select(k); }} activeStages={active} playing={playing} />
        <div className="h-1 overflow-hidden rounded-b-2xl bg-paper" aria-hidden>
          <div className="h-1 bg-teal transition-[width] duration-700" style={{ width: `${((idx + 1) / order.length) * 100}%` }} />
        </div>
      </div>

      <div className={cx('mb-8', presenting && 'hidden')}>
        <h2 className="mb-2 text-[15px] font-semibold text-navy">Show one role</h2>
        <div className="no-scrollbar -mx-4 flex gap-2 overflow-x-auto px-4 pb-1 md:mx-0 md:flex-wrap md:px-0">
          {[null, ...data.personas.map((p) => p.id)].map((p) => (
            <button
              key={p ?? 'all'}
              type="button"
              aria-pressed={persona === p}
              onClick={() => setPersona(p)}
              className={cx('tap shrink-0 rounded-full border px-3.5 text-[14px] font-semibold', persona === p ? 'border-navy bg-navy text-white' : 'border-line bg-white text-navy hover:border-navy')}
            >
              {p ? personaName(p) : 'All'}
            </button>
          ))}
        </div>
      </div>

      <div key={stage} className="drawer-in">
        <StagePanel k={stage} persona={persona} onOpen={openStep} onNext={() => { setPlaying(false); move(1); }} onPrev={() => { setPlaying(false); move(-1); }} />
      </div>
    </div>
  );
}
