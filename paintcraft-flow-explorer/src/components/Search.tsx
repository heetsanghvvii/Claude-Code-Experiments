import { useEffect, useMemo, useRef, useState } from 'react';
import { data, orderedSteps, roleSlug, stageByKey } from '../data/selectors';
import { cx, go } from '../lib';
import { StageDot } from './Bits';

interface Result {
  key: string;
  kind: 'Step' | 'Gap' | 'Decision';
  title: string;
  sub: string;
  open: () => void;
}

export default function Search({ roleArea, issues }: { roleArea: boolean; issues: boolean }) {
  const [q, setQ] = useState('');
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState(0);
  const box = useRef<HTMLDivElement>(null);
  const stepsOnly = roleArea && !issues;

  const results = useMemo<Result[]>(() => {
    const term = q.trim().toLowerCase();
    if (term.length < 2) return [];
    const out: Result[] = [];
    for (const s of orderedSteps()) {
      if (!s.t.toLowerCase().includes(term) && !(s.sid ?? '').toLowerCase().startsWith(term)) continue;
      out.push({
        key: s.id,
        kind: 'Step',
        title: s.t,
        sub: `${s.p}, ${stageByKey(s.stage).name}`,
        open: () => {
          if (roleArea && s.p !== 'System') go(`role-${roleSlug(s.p)}`, { open: s.id });
          else go('journey', { stage: s.stage, step: s.id });
        },
      });
    }
    if (!stepsOnly) {
      for (const g of data.gaps) {
        if (!g.t.toLowerCase().includes(term) && g.id.toLowerCase() !== term) continue;
        out.push({ key: g.id, kind: 'Gap', title: g.t, sub: `${g.id}, ${stageByKey(g.stage).name}`, open: () => go('gaps', { focus: g.id }) });
      }
      for (const d of data.decisions) {
        if (!(d.t + ' ' + d.now).toLowerCase().includes(term) && d.id.toLowerCase() !== term) continue;
        out.push({ key: d.id, kind: 'Decision', title: d.t, sub: `${d.id}, ${d.who}`, open: () => go('decisions', { focus: d.id }) });
      }
    }
    return out.slice(0, 12);
  }, [q, roleArea, stepsOnly]);

  useEffect(() => setActive(0), [q]);
  useEffect(() => {
    const onDoc = (e: MouseEvent) => {
      if (!box.current?.contains(e.target as Node)) setOpen(false);
    };
    document.addEventListener('mousedown', onDoc);
    return () => document.removeEventListener('mousedown', onDoc);
  }, []);

  const pick = (r: Result) => {
    r.open();
    setOpen(false);
    setQ('');
  };

  return (
    <div ref={box} className="relative w-full">
      <label htmlFor="pc-search" className="sr-only">
        Search {stepsOnly ? 'steps' : 'steps, gaps and decisions'}
      </label>
      <input
        id="pc-search"
        type="search"
        value={q}
        autoComplete="off"
        placeholder={stepsOnly ? 'Search steps' : 'Search steps, gaps, decisions'}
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
        className="h-11 w-full rounded-lg border border-line bg-paper px-3.5 text-[15px] text-ink placeholder:text-muted focus:border-teal focus:bg-white"
        aria-expanded={open && results.length > 0}
        aria-controls="pc-search-results"
        role="combobox"
      />
      {open && q.trim().length >= 2 && (
        <ul id="pc-search-results" role="listbox" className="absolute left-0 right-0 top-12 z-[65] max-h-[60vh] overflow-y-auto rounded-xl border border-line bg-white p-1.5 shadow-[0_16px_40px_rgba(20,54,92,0.2)] md:left-auto md:w-[460px]">
          {results.length === 0 && <li className="px-3 py-3 text-[15px] text-muted">No matches</li>}
          {results.map((r, i) => {
            const step = r.kind === 'Step' ? data.steps.find((s) => s.id === r.key) : undefined;
            return (
              <li key={r.kind + r.key} role="option" aria-selected={i === active}>
                <button
                  type="button"
                  onMouseEnter={() => setActive(i)}
                  onClick={() => pick(r)}
                  className={cx('tap block w-full rounded-lg px-3 py-2 text-left', i === active && 'bg-paper')}
                >
                  <span className="flex items-center gap-2 text-[13px] font-semibold text-muted">
                    {step && <StageDot k={step.stage} />}
                    <span className={cx(r.kind === 'Gap' && 'text-[#9E2B20]', r.kind === 'Decision' && 'text-[#7A4B00]')}>{r.kind}</span>
                    <span className="truncate font-medium">{r.sub}</span>
                  </span>
                  <span className="mt-0.5 line-clamp-2 block text-[15px] leading-snug text-ink">{r.title}</span>
                </button>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}
