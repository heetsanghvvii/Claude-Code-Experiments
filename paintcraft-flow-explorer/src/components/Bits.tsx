import type { ReactNode } from 'react';
import { data } from '../data/selectors';
import type { StageKey, StatusKey } from '../data/types';
import { cx } from '../lib';

export function StatusLabel({ s, className }: { s: StatusKey; className?: string }) {
  const st = data.status[s];
  return (
    <span className={cx('inline-flex items-center gap-1.5 text-[13px] font-semibold uppercase tracking-[0.04em]', className)} style={{ color: darken(st.edge) }}>
      <span aria-hidden className="inline-block h-2.5 w-2.5 rounded-sm" style={{ background: st.edge, border: s === 'PROP' ? '1.5px dashed #fff' : undefined, outline: s === 'PROP' ? `1px solid ${st.edge}` : undefined }} />
      {st.label}
    </span>
  );
}

/** Slightly darker variant of a colour so small text passes contrast. */
export function darken(hex: string, f = 0.78): string {
  const n = parseInt(hex.slice(1), 16);
  const r = Math.round(((n >> 16) & 255) * f);
  const g = Math.round(((n >> 8) & 255) * f);
  const b = Math.round((n & 255) * f);
  return `rgb(${r}, ${g}, ${b})`;
}

export function StageDot({ k, size = 10 }: { k: StageKey; size?: number }) {
  return <span aria-hidden className="inline-block shrink-0 rounded-full" style={{ width: size, height: size, background: data.stageColors[k] }} />;
}

export function StageLetter({ k, size = 28 }: { k: StageKey; size?: number }) {
  return (
    <span
      aria-hidden
      className="inline-flex shrink-0 items-center justify-center rounded-full font-bold text-white"
      style={{ width: size, height: size, background: data.stageColors[k], fontSize: Math.max(13, size * 0.45) }}
    >
      {k}
    </span>
  );
}

export function SidBadge({ sid }: { sid: string | null }) {
  return (
    <span className="inline-flex items-center rounded border border-navy/25 bg-white px-1.5 py-0.5 text-[13px] font-semibold tabular-nums text-navy">
      {sid ?? 'Call'}
    </span>
  );
}

export function PageTitle({ eyebrow, title, children }: { eyebrow?: string; title: string; children?: ReactNode }) {
  return (
    <header className="mb-8">
      {eyebrow && <div className="eyebrow mb-2">{eyebrow}</div>}
      <h1 className="text-[32px] font-bold leading-[1.1] tracking-[-0.02em] text-navy md:text-[44px]">{title}</h1>
      {children && <div className="mt-3 max-w-3xl text-[17px] leading-relaxed text-muted">{children}</div>}
    </header>
  );
}

export function SectionTitle({ children, count }: { children: ReactNode; count?: string }) {
  return (
    <h2 className="mb-4 flex flex-wrap items-baseline gap-x-3 text-[22px] font-bold tracking-[-0.01em] text-navy md:text-[26px]">
      {children}
      {count && <span className="text-[15px] font-semibold text-muted">{count}</span>}
    </h2>
  );
}

export function Collapsible({ title, children, defaultOpen = false, id }: { title: string; children: ReactNode; defaultOpen?: boolean; id?: string }) {
  return (
    <details id={id} open={defaultOpen} className="group rounded-xl border border-line bg-white">
      <summary className="tap flex cursor-pointer list-none items-center justify-between gap-3 px-4 py-3 text-[17px] font-semibold text-navy [&::-webkit-details-marker]:hidden">
        {title}
        <span aria-hidden className="text-[20px] leading-none text-teal transition-transform group-open:rotate-45">+</span>
      </summary>
      <div className="border-t border-line px-4 py-4">{children}</div>
    </details>
  );
}
