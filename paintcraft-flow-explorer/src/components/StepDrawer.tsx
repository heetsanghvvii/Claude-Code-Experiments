import { useEffect, useRef } from 'react';
import { data, decisionById, gapById, stageByKey } from '../data/selectors';
import { useApp } from '../context';
import { SidBadge, StageLetter, StatusLabel } from './Bits';

export default function StepDrawer({ stepId, onClose, onOpen }: { stepId: string; onClose: () => void; onOpen: (id: string) => void }) {
  const step = data.steps.find((s) => s.id === stepId);
  const { openDeeper } = useApp();
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const prev = document.activeElement as HTMLElement | null;
    ref.current?.focus();
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    document.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('keydown', onKey);
      prev?.focus?.();
    };
  }, [onClose]);

  if (!step) return null;
  const st = data.status[step.s];
  const stage = stageByKey(step.stage);
  const also = step.sid ? data.steps.filter((s) => s.sid === step.sid && s.id !== step.id) : [];
  const deeper = step.sid ? data.deeperLinks[step.sid] : undefined;

  return (
    <div className="fixed inset-0 z-[60]" role="presentation">
      <div className="absolute inset-0 bg-navy/30" onClick={onClose} />
      <aside
        ref={ref}
        tabIndex={-1}
        role="dialog"
        aria-modal="true"
        aria-label="Step details"
        className="drawer-in absolute inset-x-0 bottom-0 max-h-[85vh] overflow-y-auto rounded-t-2xl bg-white shadow-2xl outline-none md:inset-y-0 md:left-auto md:right-0 md:max-h-none md:w-[440px] md:rounded-none"
      >
        <div className="sticky top-0 z-10 flex items-center justify-between gap-3 border-b border-line bg-white px-5 py-3">
          <div className="flex items-center gap-2.5">
            <StageLetter k={step.stage} size={30} />
            <span className="text-[15px] font-semibold text-navy">{stage.name}</span>
          </div>
          <button type="button" onClick={onClose} className="tap rounded-lg px-3 text-[15px] font-semibold text-teal hover:bg-paper">
            Close
          </button>
        </div>
        <div className="space-y-6 px-5 py-5">
          <div className="rounded-lg p-4" style={{ background: st.tint, borderLeft: `5px ${step.s === 'PROP' ? 'dashed' : 'solid'} ${st.edge}` }}>
            <div className="mb-2 flex items-center gap-2">
              <SidBadge sid={step.sid} />
              <span className="text-[14px] font-medium text-muted">{step.p}</span>
            </div>
            <p className="text-[18px] font-semibold leading-snug text-ink">{step.t}</p>
            <div className="mt-3">
              <StatusLabel s={step.s} />
              <p className="mt-1 text-[15px] text-ink">{st.long}</p>
            </div>
          </div>

          <div>
            <div className="eyebrow mb-1">Who does it</div>
            <p className="text-[16px] text-ink">{step.p}</p>
          </div>

          {step.g.length > 0 && (
            <div>
              <div className="eyebrow mb-2">Gaps in this step</div>
              <ul className="space-y-3">
                {step.g.map((id) => {
                  const g = gapById(id)!;
                  return (
                    <li key={id} className="rounded-lg border border-[#F0C9C4] bg-[#FDF5F4] p-3">
                      <span className="mr-2 inline-flex rounded border border-gap bg-[#FBEAE8] px-1.5 text-[13px] font-semibold text-[#9E2B20]">{id}</span>
                      <span className="text-[15px] leading-snug text-ink">{g.t}</span>
                      <div className="mt-1.5 text-[13px] text-muted">{g.ref ? `Ref: ${g.ref}` : 'No code yet'}</div>
                    </li>
                  );
                })}
              </ul>
            </div>
          )}

          {step.o.length > 0 && (
            <div>
              <div className="eyebrow mb-2">Open decisions in this step</div>
              <ul className="space-y-3">
                {step.o.map((id) => {
                  const d = decisionById(id)!;
                  return (
                    <li key={id} className="rounded-lg border border-[#EBD3A8] bg-[#FFFAF0] p-3">
                      <div className="mb-1 flex flex-wrap items-center gap-2">
                        <span className="inline-flex rounded border border-[#B7791F] bg-[#FDF4E3] px-1.5 text-[13px] font-semibold text-[#7A4B00]">{id}</span>
                        <span className="text-[15px] font-semibold text-ink">{d.t}</span>
                      </div>
                      <p className="text-[15px] leading-snug text-ink">{d.now}</p>
                      <div className="mt-1.5 text-[13px] text-muted">
                        Who decides: {d.who}
                        {d.lead ? ' (leadership only)' : ''}
                      </div>
                    </li>
                  );
                })}
              </ul>
            </div>
          )}

          {also.length > 0 && (
            <div>
              <div className="eyebrow mb-2">Also in this step</div>
              <ul className="space-y-2">
                {also.map((s) => (
                  <li key={s.id}>
                    <button type="button" onClick={() => onOpen(s.id)} className="tap w-full rounded-lg border border-line px-3 py-2 text-left hover:border-teal">
                      <span className="block text-[13px] font-semibold text-muted">{s.p}</span>
                      <span className="block text-[15px] text-ink">{s.t}</span>
                    </button>
                  </li>
                ))}
              </ul>
            </div>
          )}

          {deeper && step.sid && (
            <button type="button" onClick={() => openDeeper(step.sid!)} className="tap w-full rounded-lg border-2 border-teal px-4 py-2.5 text-left text-[15px] font-semibold text-teal hover:bg-teal hover:text-white">
              Go deeper: {deeper}
            </button>
          )}
        </div>
      </aside>
    </div>
  );
}
