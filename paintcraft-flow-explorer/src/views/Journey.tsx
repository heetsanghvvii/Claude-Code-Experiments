import { useCallback, useEffect, useRef, useState } from 'react';
import { personaName } from '../components/Bits';
import Icon from '../components/Icons';
import StageRail from '../components/StageRail';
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
    <div>
      {!presenting && (
        <section className="hero-band text-white">
          <div className="mx-auto max-w-page px-4 pb-6 pt-7 md:px-8 md:pb-8 md:pt-10">
            <h1 className="text-balance text-[30px] font-semibold leading-[1.1] tracking-[-0.02em] md:text-[44px]">The journey, lead to closure</h1>
            <p className="mt-2 max-w-[56ch] text-[16px] leading-relaxed text-white/80 md:text-[17px]">Twelve stages. Tap a stage, or play the journey. Milestone payments run alongside Execution.</p>
            <div className="mt-5 flex flex-wrap items-center gap-2">
              <button type="button" onClick={play} className="tap inline-flex items-center gap-2 rounded-xl bg-gold px-5 text-[16px] font-semibold text-ink transition-colors duration-150 hover:bg-gold-dark">
                <Icon name={playing ? 'pause' : 'play'} size={16} />
                {playing ? 'Pause' : idx > 0 && idx < order.length - 1 ? 'Resume journey' : 'Play journey'}
              </button>
              <button type="button" onClick={() => { setPlaying(false); move(-1); }} disabled={idx === 0} className="tap flex items-center justify-center rounded-xl bg-white/10 px-3 text-white transition-colors duration-150 hover:bg-white/20 disabled:opacity-40" aria-label="Previous stage">
                <Icon name="chevron-left" size={20} />
              </button>
              <button type="button" onClick={() => { setPlaying(false); move(1); }} disabled={idx === order.length - 1} className="tap flex items-center justify-center rounded-xl bg-white/10 px-3 text-white transition-colors duration-150 hover:bg-white/20 disabled:opacity-40" aria-label="Next stage">
                <Icon name="chevron-right" size={20} />
              </button>
              <span className="ml-1 text-[14px] font-medium tabular-nums text-white/85" aria-live="polite">
                Stage {idx + 1} of {order.length}
              </span>
            </div>
          </div>
        </section>
      )}

      <div className="mx-auto max-w-page px-4 md:px-8">
        <div className="pt-4">
          <StageRail selected={stage} onSelect={(k) => { setPlaying(false); select(k); }} activeStages={active} playing={playing} />
          <div className="h-1 overflow-hidden rounded-full bg-lilac" aria-hidden>
            <div className="h-1 rounded-full bg-brand transition-[width] duration-700" style={{ width: `${((idx + 1) / order.length) * 100}%` }} />
          </div>
          {presenting && (
            <p className="mt-2 text-[14px] tabular-nums text-muted">
              Stage {idx + 1} of {order.length}
            </p>
          )}
        </div>

        <div className={cx('mb-6 mt-5', presenting && 'hidden')}>
          <h2 className="mb-2 text-[14px] font-semibold text-plum">Show one role</h2>
          <div className="no-scrollbar -mx-4 flex gap-2 overflow-x-auto px-4 pb-1 md:mx-0 md:flex-wrap md:px-0">
            {[null, ...data.personas.map((p) => p.id)].map((p) => (
              <button
                key={p ?? 'all'}
                type="button"
                aria-pressed={persona === p}
                onClick={() => setPersona(p)}
                className={cx('tap shrink-0 rounded-full border px-3.5 text-[14px] font-medium transition-colors duration-150', persona === p ? 'border-brand bg-brand text-white' : 'border-line bg-white text-plum hover:border-brand/50')}
              >
                {p ? personaName(p) : 'All'}
              </button>
            ))}
          </div>
        </div>

        <p className="mb-2 text-[13px] text-muted md:hidden">Swipe the stage card left or right to move.</p>
        <div key={stage} className="drawer-in">
          <StagePanel k={stage} persona={persona} onOpen={openStep} onNext={() => { setPlaying(false); move(1); }} onPrev={() => { setPlaying(false); move(-1); }} />
        </div>
      </div>
    </div>
  );
}
