import { useEffect, useRef } from 'react';
import { data, stageByKey, stepsInStage } from '../data/selectors';
import type { StageKey } from '../data/types';
import { cx } from '../lib';

/** The 12 stages as a row of paint chips. Scrolls sideways on phones and keeps the selected chip centred. */
export default function StageRail({ selected, onSelect, activeStages, playing }: { selected: StageKey; onSelect: (k: StageKey) => void; activeStages: Set<StageKey> | null; playing: boolean }) {
  const row = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const r = row.current;
    const el = r?.querySelector<HTMLElement>(`[data-k="${selected}"]`);
    if (!r || !el || r.scrollWidth <= r.clientWidth) return;
    r.scrollTo({ left: el.offsetLeft - r.clientWidth / 2 + el.clientWidth / 2, behavior: window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' });
  }, [selected]);
  return (
    <div ref={row} className="no-scrollbar snap-x-line -mx-4 overflow-x-auto px-4 pb-3 pt-2 md:mx-0 md:px-0" role="group" aria-label="Journey, 12 stages">
      <div className="flex min-w-max gap-2 md:min-w-0">
        {data.journeyOrder.map((k) => {
          const st = stageByKey(k);
          const on = selected === k;
          const dim = activeStages && !activeStages.has(k);
          const n = stepsInStage(k).length;
          return (
            <button
              key={k}
              data-k={k}
              type="button"
              onClick={() => onSelect(k)}
              aria-pressed={on}
              aria-label={`${st.name}, ${n} ${n === 1 ? 'step' : 'steps'}${dim ? ', no steps for this role' : ''}`}
              className={cx(
                'snap-stop flex w-[88px] shrink-0 flex-col overflow-hidden rounded-xl bg-white text-left transition-[transform,box-shadow,opacity] duration-300 md:w-auto md:flex-1',
                on ? '-translate-y-1 shadow-[0_12px_26px_rgba(46,33,72,0.22)] ring-2 ring-brand' : 'shadow-[0_1px_3px_rgba(46,33,72,0.08)] ring-1 ring-line hover:-translate-y-0.5',
                dim && 'opacity-30',
              )}
            >
              <span className={cx('flex h-12 items-center justify-center text-[22px] font-semibold text-white md:h-14', on && playing && 'chip-pulse')} style={{ background: data.stageColors[k] }}>
                {k}
              </span>
              <span className="flex min-h-[64px] flex-col px-2 py-2">
                <span className={cx('text-[12px] leading-tight md:text-[13px]', on ? 'font-semibold text-plum' : 'font-medium text-ink')}>{st.name}</span>
                <span className="mt-auto pt-1 text-[12px] tabular-nums text-muted">{k === 'M' ? 'Alongside X' : `${n} ${n === 1 ? 'step' : 'steps'}`}</span>
              </span>
            </button>
          );
        })}
      </div>
    </div>
  );
}
