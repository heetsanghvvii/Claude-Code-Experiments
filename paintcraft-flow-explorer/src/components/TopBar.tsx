import { useEffect, useState } from 'react';
import { personaFromSlug } from '../data/selectors';
import { cx, go, KEYS, readStore } from '../lib';
import Icon, { type IconName } from './Icons';
import Search from './Search';

export type Area = 'roles' | 'journey' | 'how';

export function areaOf(route: string): Area {
  if (route === 'journey') return 'journey';
  if (route === 'how') return 'how';
  return 'roles';
}

/** "My steps" goes to the remembered role, or to the role picker. */
export function goMySteps() {
  const r = readStore(KEYS.role);
  if (r && personaFromSlug(r)) go(`role-${r}`);
  else go('start');
}

const LINKS: { area: Area; label: string; icon: IconName; go: () => void }[] = [
  { area: 'roles', label: 'My steps', icon: 'roles', go: goMySteps },
  { area: 'journey', label: 'Journey', icon: 'journey', go: () => go('journey') },
  { area: 'how', label: 'Guide', icon: 'how', go: () => go('how') },
];

export default function TopBar({ route, onPresent }: { route: string; onPresent: () => void }) {
  const area = areaOf(route);
  return (
    <header className="sticky top-0 z-40 border-b border-line bg-white/95 backdrop-blur">
      <div className="mx-auto flex h-14 max-w-page items-center gap-3 px-4 md:h-16 md:gap-5 md:px-8">
        <a href="#start" onClick={(e) => { e.preventDefault(); go('start'); }} className="tap flex shrink-0 items-center gap-2.5 rounded-lg pr-1">
          <span aria-hidden className="flex h-9 w-9 items-center justify-center rounded-xl bg-brand text-[13px] font-semibold tracking-tight text-white">PC</span>
          <span className="leading-tight">
            <span className="block text-[16px] font-semibold text-plum">PaintCraft guide</span>
            <span className="hidden text-[12px] text-muted sm:block">Birla Opus</span>
          </span>
        </a>
        <nav aria-label="Main" className="hidden h-full items-stretch gap-1 md:flex">
          {LINKS.map((l) => (
            <button
              key={l.area}
              type="button"
              onClick={l.go}
              aria-current={area === l.area ? 'page' : undefined}
              className={cx('relative px-3 text-[15px] transition-colors duration-150', area === l.area ? 'font-semibold text-brand' : 'font-medium text-ink/70 hover:text-brand')}
            >
              {l.label}
              <span aria-hidden className={cx('absolute inset-x-3 bottom-0 h-[3px] rounded-t-full transition-colors duration-150', area === l.area ? 'bg-brand' : 'bg-transparent')} />
            </button>
          ))}
        </nav>
        <div className="ml-auto hidden max-w-[360px] flex-1 md:block">
          <Search />
        </div>
        <button type="button" onClick={() => go('start')} className="tap ml-auto shrink-0 rounded-lg border border-line px-3 text-[14px] font-semibold text-plum transition-colors duration-150 hover:border-brand hover:text-brand md:ml-0 md:text-[15px]">
          Change role
        </button>
        <button type="button" onClick={onPresent} className="tap hidden shrink-0 rounded-lg bg-gold px-4 text-[15px] font-semibold text-ink transition-colors duration-150 hover:bg-gold-dark lg:block">
          Present
        </button>
      </div>
    </header>
  );
}

/** Phone navigation: thumb-reach tabs fixed to the bottom, with search as a top sheet. */
export function BottomBar({ route }: { route: string }) {
  const area = areaOf(route);
  const [searching, setSearching] = useState(false);
  useEffect(() => setSearching(false), [route]);
  useEffect(() => {
    if (!searching) return;
    const t = window.setTimeout(() => document.getElementById('pc-search-m')?.focus(), 60);
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && setSearching(false);
    document.addEventListener('keydown', onKey);
    return () => {
      window.clearTimeout(t);
      document.removeEventListener('keydown', onKey);
    };
  }, [searching]);

  const tab = (key: string, icon: IconName, label: string, onClick: () => void, current: boolean) => (
    <button
      key={key}
      type="button"
      onClick={onClick}
      aria-current={current ? 'page' : undefined}
      className={cx('relative flex min-h-[58px] flex-1 flex-col items-center justify-center gap-1 text-[13px] font-semibold transition-colors duration-150', current ? 'text-brand' : 'text-muted')}
    >
      <span aria-hidden className={cx('absolute top-0 h-[3px] w-10 rounded-b-full transition-colors duration-150', current ? 'bg-brand' : 'bg-transparent')} />
      <Icon name={icon} />
      {label}
    </button>
  );

  return (
    <>
      {searching && (
        <div className="fixed inset-0 z-[55] bg-plum/30 md:hidden" onClick={() => setSearching(false)}>
          <div className="sheet-down absolute inset-x-0 top-0 rounded-b-2xl bg-white px-4 pb-4 pt-3 shadow-xl" onClick={(e) => e.stopPropagation()}>
            <div className="mb-2 flex items-center justify-between">
              <span className="text-[17px] font-semibold text-plum">Search steps</span>
              <button type="button" onClick={() => setSearching(false)} className="tap -mr-2 flex items-center justify-center rounded-lg text-muted" aria-label="Close search">
                <Icon name="close" />
              </button>
            </div>
            <Search inputId="pc-search-m" />
          </div>
        </div>
      )}
      <nav aria-label="Main" className="fixed inset-x-0 bottom-0 z-50 border-t border-line bg-white/95 backdrop-blur md:hidden" style={{ paddingBottom: 'env(safe-area-inset-bottom, 0px)' }}>
        <div className="flex">
          {tab('roles', 'roles', 'My steps', goMySteps, area === 'roles')}
          {tab('journey', 'journey', 'Journey', () => go('journey'), area === 'journey')}
          {tab('search', 'search', 'Search', () => setSearching(true), searching)}
          {tab('how', 'how', 'Guide', () => go('how'), area === 'how')}
        </div>
      </nav>
    </>
  );
}

export const FOOTER_TEXT = 'PaintCraft end-to-end flow | Birla Opus CX | Draft for discussion, 23 Nov 2026';

export function Footer() {
  return (
    <footer className="mt-16 border-t border-line">
      <div className="mx-auto max-w-page px-4 py-6 text-[13px] text-muted md:px-8">{FOOTER_TEXT}</div>
    </footer>
  );
}
