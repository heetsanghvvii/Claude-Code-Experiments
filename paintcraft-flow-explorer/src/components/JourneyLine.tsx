import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { data, gapsPerStage, stageByKey } from '../data/selectors';
import type { StageKey } from '../data/types';
import { cx } from '../lib';

const MAIN_Y = 150;
const BRANCH_Y = 74;
const HEIGHT = 262;
const R = 26;

interface Props {
  selected: StageKey | null;
  onSelect: (k: StageKey) => void;
  activeStages: Set<StageKey> | null;
  playing: boolean;
}

export default function JourneyLine({ selected, onSelect, activeStages, playing }: Props) {
  const wrap = useRef<HTMLDivElement>(null);
  const [w, setW] = useState(1100);
  const main = data.journeyOrder.filter((k) => k !== 'M');
  const n = main.length;

  useLayoutEffect(() => {
    const el = wrap.current;
    if (!el) return;
    const ro = new ResizeObserver(() => setW(el.clientWidth));
    ro.observe(el);
    setW(el.clientWidth);
    return () => ro.disconnect();
  }, []);

  const colW = Math.max(96, w / n);
  const width = colW * n;
  const pos = (k: StageKey) => {
    if (k === 'M') return { x: colW * (main.indexOf('X') + 0.5), y: BRANCH_Y };
    return { x: colW * (main.indexOf(k) + 0.5), y: MAIN_Y };
  };

  // keep the selected station in view on narrow screens
  useEffect(() => {
    if (!selected || !wrap.current) return;
    const el = wrap.current;
    if (el.scrollWidth <= el.clientWidth) return;
    const { x } = pos(selected);
    el.scrollTo({ left: Math.max(0, x - el.clientWidth / 2), behavior: window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [selected, colW]);

  const bx = pos('B').x;
  const xx = pos('X').x;
  const qx = pos('Q').x;
  const half = colW * 0.42;
  const branch = `M ${bx} ${MAIN_Y} C ${bx + colW * 0.45} ${MAIN_Y}, ${xx - half - colW * 0.2} ${BRANCH_Y}, ${xx - half} ${BRANCH_Y} L ${xx + half} ${BRANCH_Y} C ${xx + half + colW * 0.2} ${BRANCH_Y}, ${qx - colW * 0.45} ${MAIN_Y}, ${qx} ${MAIN_Y}`;
  const m = selected ? pos(selected) : null;

  return (
    <div ref={wrap} className="snap-x-line overflow-x-auto overflow-y-hidden pb-2" role="group" aria-label="Journey line, 12 stages">
      <div className="relative" style={{ width, height: HEIGHT }}>
        <svg aria-hidden width={width} height={HEIGHT} className="absolute inset-0">
          <path d={`M ${colW * 0.5} ${MAIN_Y} L ${width - colW * 0.5} ${MAIN_Y}`} stroke="#14365C" strokeWidth={8} strokeLinecap="round" fill="none" />
          <path d={branch} stroke="#7D4E8F" strokeWidth={6} strokeLinecap="round" fill="none" />
        </svg>

        {m && (
          <span
            aria-hidden
            className="pointer-events-none absolute z-0 transition-[left,top] duration-700 ease-[cubic-bezier(0.4,0,0.2,1)]"
            style={{ left: m.x, top: m.y }}
          >
            <span className={cx('absolute left-0 top-0 h-[68px] w-[68px] -translate-x-1/2 -translate-y-1/2 rounded-full border-[3px] border-teal', playing && 'marker-pulse')} />
            <span className="absolute left-0 top-0 h-[68px] w-[68px] -translate-x-1/2 -translate-y-1/2 rounded-full border-[3px] border-teal" />
          </span>
        )}

        {data.journeyOrder.map((k) => {
          const st = stageByKey(k);
          const p = pos(k);
          const c = data.stageColors[k];
          const on = selected === k;
          const dim = activeStages && !activeStages.has(k);
          const gaps = gapsPerStage(k);
          const isM = k === 'M';
          return (
            <div
              key={k}
              className={cx('snap-stop absolute flex flex-col items-center transition-opacity duration-300', dim && 'opacity-25')}
              style={{ left: p.x - colW / 2, width: colW, top: isM ? p.y - R - 40 : p.y - R }}
            >
              {isM && (
                <div className="mb-1 flex h-[36px] flex-col items-center justify-end">
                  <span className={cx('rounded-full px-1.5 text-[13px] font-semibold leading-5', gaps ? 'bg-gap text-white' : 'text-muted')}>{gaps} {gaps === 1 ? 'gap' : 'gaps'}</span>
                </div>
              )}
              <button
                type="button"
                onClick={() => onSelect(k)}
                aria-pressed={on}
                aria-label={`${st.name}, ${gaps} ${gaps === 1 ? 'gap' : 'gaps'}${dim ? ', no steps for this role' : ''}`}
                className="relative z-10 flex items-center justify-center rounded-full font-bold transition-transform duration-200 hover:scale-105"
                style={{
                  width: R * 2,
                  height: R * 2,
                  background: on ? c : '#fff',
                  color: on ? '#fff' : c,
                  border: `6px solid ${c}`,
                  fontSize: 20,
                  boxShadow: on ? `0 6px 18px ${c}55` : '0 1px 2px rgba(0,0,0,0.06)',
                }}
              >
                {k}
              </button>
              {isM ? (
                <div className="absolute left-1/2 top-[44px] w-[140px] -translate-x-[calc(100%+36px)] text-right leading-tight">
                  <span className={cx('block text-[13px]', on ? 'font-bold text-navy' : 'font-semibold text-ink')}>{st.name}</span>
                  <span className="block text-[13px] text-muted">runs alongside Execution</span>
                </div>
              ) : (
                <>
                  <div className={cx('mt-2 px-1 text-center text-[13px] leading-tight', on ? 'font-bold text-navy' : 'font-semibold text-ink')}>{st.name}</div>
                  <span className={cx('mt-1.5 rounded-full px-1.5 text-[13px] font-semibold leading-5', gaps ? 'bg-gap text-white' : 'text-muted')}>{gaps} {gaps === 1 ? 'gap' : 'gaps'}</span>
                </>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}
