import type { ReactNode } from 'react';
import { data } from '../data/selectors';
import type { StageKey } from '../data/types';
import Icon from './Icons';

/** Hides process IDs that the data embeds in step text, e.g. "(scope: see OD11)". */
export function plainText(t: string): string {
  return t.replace(/\s*\((?:[^()]*?)\b(?:OD|G)\d\d\)/g, '').trim();
}

export function personaName(p: string) {
  return p === 'System' ? 'System (automatic)' : p;
}

export function StageDot({ k, size = 10 }: { k: StageKey; size?: number }) {
  return <span aria-hidden className="inline-block shrink-0 rounded-full" style={{ width: size, height: size, background: data.stageColors[k] }} />;
}

export function StageLetter({ k, size = 28 }: { k: StageKey; size?: number }) {
  return (
    <span
      aria-hidden
      className="inline-flex shrink-0 items-center justify-center rounded-full font-semibold text-white"
      style={{ width: size, height: size, background: data.stageColors[k], fontSize: Math.max(13, size * 0.45) }}
    >
      {k}
    </span>
  );
}

export function PageTitle({ title, children }: { title: string; children?: ReactNode }) {
  return (
    <header className="mb-6 md:mb-8">
      <h1 className="text-balance text-[30px] font-semibold leading-[1.1] tracking-[-0.02em] text-plum md:text-[42px]">{title}</h1>
      {children && <div className="mt-2.5 max-w-[62ch] text-[17px] leading-relaxed text-muted">{children}</div>}
    </header>
  );
}

export function Collapsible({ title, children, defaultOpen = false, id }: { title: string; children: ReactNode; defaultOpen?: boolean; id?: string }) {
  return (
    <details id={id} open={defaultOpen} className="group rounded-xl border border-line bg-white">
      <summary className="tap flex cursor-pointer list-none items-center justify-between gap-3 px-4 py-3 text-[17px] font-semibold text-plum [&::-webkit-details-marker]:hidden">
        {title}
        <Icon name="chevron-down" size={20} className="shrink-0 text-brand transition-transform duration-200 group-open:rotate-180" />
      </summary>
      <div className="border-t border-line px-4 py-4">{children}</div>
    </details>
  );
}
