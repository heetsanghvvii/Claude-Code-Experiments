import { useEffect, useRef, useState } from 'react';
import { data } from '../data/selectors';
import { cx, go } from '../lib';
import Search from './Search';

export const PROCESS_VIEWS: { id: string; label: string }[] = [
  { id: 'overview', label: 'Overview' },
  { id: 'journey', label: 'Journey' },
  { id: 'cutaway', label: 'Engine cutaway' },
  { id: 'gaps', label: 'Gaps' },
  { id: 'decisions', label: 'Decisions' },
  { id: 'rules', label: 'Rules' },
  { id: 'contractors', label: 'Contractors' },
  { id: 'dispatcher', label: 'Dispatcher' },
  { id: 'how', label: 'How to read' },
];

export default function TopBar({ route, roleArea, issues, onPresent }: { route: string; roleArea: boolean; issues: boolean; onPresent: () => void }) {
  const [menu, setMenu] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!menu) return;
    const onDoc = (e: MouseEvent) => {
      if (!ref.current?.contains(e.target as Node)) setMenu(false);
    };
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && setMenu(false);
    document.addEventListener('mousedown', onDoc);
    document.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('mousedown', onDoc);
      document.removeEventListener('keydown', onKey);
    };
  }, [menu]);
  useEffect(() => setMenu(false), [route]);

  const current = PROCESS_VIEWS.find((v) => v.id === route);

  return (
    <header className="sticky top-0 z-40 border-b border-line bg-white/95 backdrop-blur">
      <div className="mx-auto flex max-w-page items-center gap-2 px-4 py-2 md:gap-4 md:px-8">
        <a href="#start" onClick={(e) => { e.preventDefault(); go('start'); }} className="tap flex shrink-0 items-center gap-2.5 rounded-lg pr-1">
          <span aria-hidden className="flex h-8 w-8 items-center justify-center rounded-md bg-navy text-[13px] font-bold tracking-tight text-white">PC</span>
          <span className="hidden text-[16px] font-bold leading-tight text-navy sm:block">
            {data.meta.title}
          </span>
        </a>
        <div className="ml-auto hidden max-w-[420px] flex-1 md:block">
          <Search roleArea={roleArea} issues={issues} />
        </div>
        <div className="ml-auto flex items-center gap-1 md:ml-0 md:gap-2">
          <button type="button" onClick={() => setSearchOpen((s) => !s)} className="tap rounded-lg px-3 text-[15px] font-semibold text-navy hover:bg-paper md:hidden" aria-expanded={searchOpen}>
            Search
          </button>
          <button type="button" onClick={() => go('start')} className="tap rounded-lg border border-line px-3 text-[15px] font-semibold text-navy hover:border-navy">
            Change role
          </button>
          <div ref={ref} className="relative">
            <button
              type="button"
              aria-expanded={menu}
              aria-haspopup="true"
              onClick={() => setMenu((m) => !m)}
              className={cx('tap rounded-lg px-3 text-[15px] font-semibold hover:bg-paper', current ? 'text-teal' : 'text-navy')}
            >
              <span className="hidden sm:inline">Process view</span>
              <span className="sm:hidden">Process</span>
              <span aria-hidden className="ml-1 text-[12px]">▾</span>
            </button>
            {menu && (
              <div className="drawer-in absolute right-0 top-12 z-50 w-64 rounded-xl border border-line bg-white p-1.5 shadow-[0_16px_40px_rgba(20,54,92,0.2)]">
                <div className="eyebrow px-3 pb-1 pt-2">For leadership and process owners</div>
                {PROCESS_VIEWS.map((v) => (
                  <button
                    key={v.id}
                    type="button"
                    onClick={() => go(v.id)}
                    className={cx('tap block w-full rounded-lg px-3 text-left text-[15px] hover:bg-paper', route === v.id ? 'font-semibold text-teal' : 'text-ink')}
                  >
                    {v.label}
                  </button>
                ))}
                <div className="my-1 border-t border-line" />
                <button type="button" onClick={() => { setMenu(false); onPresent(); }} className="tap block w-full rounded-lg px-3 text-left text-[15px] font-semibold text-navy hover:bg-paper">
                  Presentation mode (P)
                </button>
              </div>
            )}
          </div>
          <button type="button" onClick={onPresent} className="tap hidden rounded-lg bg-navy px-3.5 text-[15px] font-semibold text-white hover:bg-[#0f2946] lg:block">
            Present
          </button>
        </div>
      </div>
      {searchOpen && (
        <div className="border-t border-line px-4 py-2 md:hidden">
          <Search roleArea={roleArea} issues={issues} />
        </div>
      )}
    </header>
  );
}

export function Footer() {
  return (
    <footer className="mt-16 border-t border-line">
      <div className="mx-auto max-w-page px-4 py-6 text-[13px] text-muted md:px-8">PaintCraft end-to-end flow | Birla Opus CX | Draft for discussion, 23 Nov 2026</div>
    </footer>
  );
}
