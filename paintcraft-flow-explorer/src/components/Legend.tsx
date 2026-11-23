import { useEffect, useRef, useState } from 'react';
import { data } from '../data/selectors';
import type { StatusKey } from '../data/types';
import { StatusLabel } from './Bits';

const ORDER: StatusKey[] = ['LIVE', 'P2', 'MANUAL', 'GAP', 'NR', 'PROP'];

export function LegendContent({ large }: { large?: boolean }) {
  return (
    <div>
      <ul className={large ? 'grid gap-3 sm:grid-cols-2 lg:grid-cols-3' : 'space-y-2'}>
        {ORDER.map((k) => {
          const st = data.status[k];
          return (
            <li key={k} className="rounded-lg p-3" style={{ background: st.tint, borderLeft: `5px ${k === 'PROP' ? 'dashed' : 'solid'} ${st.edge}`, outline: k === 'PROP' ? `1.5px dashed ${st.edge}` : undefined, outlineOffset: '-1.5px' }}>
              <StatusLabel s={k} />
              <p className="mt-1 text-[14px] leading-snug text-ink">{st.long}</p>
            </li>
          );
        })}
      </ul>
      <p className="mt-3 rounded-lg border border-[#EBD3A8] bg-[#FFFAF0] p-3 text-[14px] leading-snug text-ink">
        <strong>Yellow is not a gap.</strong> It means the step happens, but by phone or WhatsApp, with no record.
      </p>
      <div className="mt-3 space-y-1.5 text-[14px] text-ink">
        <p>
          <span className="mr-1.5 inline-flex rounded border border-gap bg-[#FBEAE8] px-1.5 text-[13px] font-semibold text-[#9E2B20]">G01</span>A gap: something that goes wrong today. Tap it for the full sentence.
        </p>
        <p>
          <span className="mr-1.5 inline-flex rounded border border-[#B7791F] bg-[#FDF4E3] px-1.5 text-[13px] font-semibold text-[#7A4B00]">OD01</span>An open decision. Tap it for where it stands.
        </p>
      </div>
    </div>
  );
}

export default function LegendButton() {
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && setOpen(false);
    const onDoc = (e: MouseEvent) => {
      if (!ref.current?.contains(e.target as Node)) setOpen(false);
    };
    document.addEventListener('keydown', onKey);
    document.addEventListener('mousedown', onDoc);
    return () => {
      document.removeEventListener('keydown', onKey);
      document.removeEventListener('mousedown', onDoc);
    };
  }, [open]);
  return (
    <div ref={ref} className="fixed bottom-4 right-4 z-50 print:hidden">
      {open && (
        <div role="dialog" aria-label="Legend" className="drawer-in absolute bottom-14 right-0 max-h-[70vh] w-[min(360px,calc(100vw-32px))] overflow-y-auto rounded-xl border border-line bg-white p-4 shadow-[0_16px_40px_rgba(20,54,92,0.22)]">
          <div className="mb-3 text-[17px] font-bold text-navy">How to read the cards</div>
          <LegendContent />
        </div>
      )}
      <button
        type="button"
        aria-expanded={open}
        onClick={() => setOpen((o) => !o)}
        className="tap rounded-full bg-navy px-5 text-[15px] font-semibold text-white shadow-lg hover:bg-[#0f2946]"
      >
        {open ? 'Close legend' : 'Legend'}
      </button>
    </div>
  );
}
