import { useEffect, useMemo, useRef, useState } from 'react';
import { orderedSteps, roleSlug, stageByKey } from '../data/selectors';
import type { Step } from '../data/types';
import { cx, go } from '../lib';
import { StageDot, plainText } from './Bits';
import Icon from './Icons';

/** Searches step text. Opens the step on its role page, or in the journey for automatic steps. */
export default function Search({ inputId = 'pc-search' }: { inputId?: string }) {
  const [q, setQ] = useState('');
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState(0);
  const box = useRef<HTMLDivElement>(null);
  const listId = `${inputId}-results`;

  const results = useMemo<Step[]>(() => {
    const term = q.trim().toLowerCase();
    if (term.length < 2) return [];
    return orderedSteps()
      .filter((s) => plainText(s.t).toLowerCase().includes(term) || s.p.toLowerCase().includes(term))
      .slice(0, 12);
  }, [q]);

  useEffect(() => setActive(0), [q]);
  useEffect(() => {
    const onDoc = (e: MouseEvent) => {
      if (!box.current?.contains(e.target as Node)) setOpen(false);
    };
    document.addEventListener('mousedown', onDoc);
    return () => document.removeEventListener('mousedown', onDoc);
  }, []);

  const pick = (s: Step) => {
    if (s.p !== 'System') go(`role-${roleSlug(s.p)}`, { open: s.id });
    else go('journey', { stage: s.stage, step: s.id });
    setOpen(false);
    setQ('');
  };

  return (
    <div ref={box} className="relative w-full">
      <label htmlFor={inputId} className="sr-only">
        Search steps
      </label>
      <span aria-hidden className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-muted">
        <Icon name="search" size={18} />
      </span>
      <input
        id={inputId}
        type="search"
        value={q}
        autoComplete="off"
        placeholder="Search steps, for example OTP"
        onChange={(e) => {
          setQ(e.target.value);
          setOpen(true);
        }}
        onFocus={() => setOpen(true)}
        onKeyDown={(e) => {
          if (e.key === 'ArrowDown') {
            e.preventDefault();
            setActive((a) => Math.min(a + 1, results.length - 1));
          } else if (e.key === 'ArrowUp') {
            e.preventDefault();
            setActive((a) => Math.max(a - 1, 0));
          } else if (e.key === 'Enter' && results[active]) {
            pick(results[active]);
          } else if (e.key === 'Escape') {
            setOpen(false);
          }
        }}
        className="h-11 w-full rounded-lg border border-line bg-paper pl-10 pr-3.5 text-[16px] text-ink transition-colors duration-150 placeholder:text-muted focus:border-brand focus:bg-white md:text-[15px]"
        aria-expanded={open && results.length > 0}
        aria-controls={listId}
        role="combobox"
      />
      {open && q.trim().length >= 2 && (
        <ul id={listId} role="listbox" className="absolute left-0 right-0 top-12 z-[65] max-h-[60vh] overflow-y-auto rounded-xl border border-line bg-white p-1.5 shadow-[0_16px_40px_rgba(46,33,72,0.2)] md:left-auto md:w-[440px]">
          {results.length === 0 && <li className="px-3 py-3 text-[15px] text-muted">No steps match "{q.trim()}". Try a shorter word.</li>}
          {results.map((s, i) => (
            <li key={s.id} role="option" aria-selected={i === active}>
              <button type="button" onMouseEnter={() => setActive(i)} onClick={() => pick(s)} className={cx('tap block w-full rounded-lg px-3 py-2 text-left', i === active && 'bg-paper')}>
                <span className="flex items-center gap-2 text-[13px] font-semibold text-muted">
                  <StageDot k={s.stage} />
                  <span className="truncate">
                    {s.p === 'System' ? 'System (automatic)' : s.p}, {stageByKey(s.stage).name}
                  </span>
                </span>
                <span className="mt-0.5 line-clamp-2 text-[15px] leading-snug text-ink">{plainText(s.t)}</span>
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
