import { useEffect, useId, useLayoutEffect, useRef, useState } from 'react';
import { decisionById, gapById } from '../data/selectors';
import { cx } from '../lib';

const fine = () => typeof window !== 'undefined' && !!window.matchMedia && window.matchMedia('(hover: hover) and (pointer: fine)').matches;

/**
 * A gap (red) or decision (amber) tag. The bare ID is never the only thing shown:
 * hovering (mouse) or clicking/tapping opens the full sentence.
 */
export default function Tag({ id, size = 'md' }: { id: string; size?: 'md' | 'lg' }) {
  const isGap = id.startsWith('G');
  const gap = isGap ? gapById(id) : undefined;
  const dec = !isGap ? decisionById(id) : undefined;
  const [open, setOpen] = useState(false);
  const [pinned, setPinned] = useState(false);
  const [pos, setPos] = useState<{ left: number; top: number; above: boolean } | null>(null);
  const btn = useRef<HTMLButtonElement>(null);
  const pop = useRef<HTMLDivElement>(null);
  const popId = useId();

  useLayoutEffect(() => {
    if (!open || !btn.current) return;
    const place = () => {
      const r = btn.current!.getBoundingClientRect();
      const w = Math.min(320, window.innerWidth - 24);
      const left = Math.max(12, Math.min(r.left, window.innerWidth - w - 12));
      const h = pop.current?.offsetHeight ?? 120;
      const above = r.bottom + h + 12 > window.innerHeight && r.top - h - 12 > 0;
      setPos({ left, top: above ? r.top - h - 8 : r.bottom + 8, above });
    };
    place();
    window.addEventListener('scroll', place, true);
    window.addEventListener('resize', place);
    return () => {
      window.removeEventListener('scroll', place, true);
      window.removeEventListener('resize', place);
    };
  }, [open]);

  useEffect(() => {
    if (!open) return;
    const onDoc = (e: MouseEvent | TouchEvent) => {
      const t = e.target as Node;
      if (btn.current?.contains(t) || pop.current?.contains(t)) return;
      setOpen(false);
      setPinned(false);
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.stopPropagation();
        setOpen(false);
        setPinned(false);
        btn.current?.focus();
      }
    };
    document.addEventListener('mousedown', onDoc);
    document.addEventListener('touchstart', onDoc);
    document.addEventListener('keydown', onKey, true);
    return () => {
      document.removeEventListener('mousedown', onDoc);
      document.removeEventListener('touchstart', onDoc);
      document.removeEventListener('keydown', onKey, true);
    };
  }, [open]);

  if (!gap && !dec) return null;
  const label = isGap ? `Gap ${id}` : `Open decision ${id}`;

  return (
    <>
      <button
        ref={btn}
        type="button"
        aria-expanded={open}
        aria-controls={popId}
        aria-label={`${label}: ${gap ? gap.t : dec!.t}`}
        onClick={(e) => {
          e.stopPropagation();
          if (pinned) {
            setPinned(false);
            setOpen(false);
          } else {
            setPinned(true);
            setOpen(true);
          }
        }}
        onMouseEnter={() => fine() && setOpen(true)}
        onMouseLeave={() => fine() && !pinned && setOpen(false)}
        className={cx(
          'inline-flex items-center justify-center rounded-md border font-semibold tabular-nums leading-none',
          size === 'lg' ? 'min-h-[36px] px-2.5 text-[14px]' : 'min-h-[28px] px-2 text-[13px]',
          'relative after:absolute after:-inset-2 after:content-[""]',
          isGap ? 'border-[#C0392B] bg-[#FBEAE8] text-[#9E2B20] hover:bg-[#F6D5D1]' : 'border-[#B7791F] bg-[#FDF4E3] text-[#7A4B00] hover:bg-[#F8E6C4]',
        )}
      >
        {id}
      </button>
      {open && (
        <div
          ref={pop}
          id={popId}
          role="dialog"
          aria-label={label}
          className="fixed z-[70] w-[min(320px,calc(100vw-24px))] rounded-lg border border-line bg-white p-3.5 text-left shadow-[0_12px_32px_rgba(20,54,92,0.18)]"
          style={{ left: pos?.left ?? -9999, top: pos?.top ?? -9999 }}
          onClick={(e) => e.stopPropagation()}
        >
          <div className={cx('mb-1 text-[13px] font-semibold', isGap ? 'text-[#9E2B20]' : 'text-[#7A4B00]')}>
            {isGap ? `Gap ${id}` : `Open decision ${id}${dec!.lead ? ', leadership only' : ''}`}
          </div>
          {gap && (
            <>
              <p className="text-[15px] leading-snug text-ink">{gap.t}</p>
              <p className="mt-2 text-[13px] text-muted">{gap.ref ? `Ref: ${gap.ref}` : 'No code yet'}</p>
            </>
          )}
          {dec && (
            <>
              <p className="text-[15px] font-semibold leading-snug text-ink">{dec.t}</p>
              <p className="mt-1 text-[14px] leading-snug text-ink">{dec.now}</p>
              <p className="mt-2 text-[13px] text-muted">Who decides: {dec.who}</p>
            </>
          )}
        </div>
      )}
    </>
  );
}

export function TagList({ ids, size }: { ids: string[]; size?: 'md' | 'lg' }) {
  if (!ids.length) return null;
  return (
    <span className="inline-flex flex-wrap gap-1.5">
      {ids.map((id) => (
        <Tag key={id} id={id} size={size} />
      ))}
    </span>
  );
}
