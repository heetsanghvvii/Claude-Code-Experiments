import { useEffect, useMemo, useRef } from 'react';
import { data, neighbours, roleSlug, stageByKey } from '../data/selectors';
import { useApp } from '../context';
import { go } from '../lib';
import { StageLetter, personaName, plainText } from './Bits';
import Icon from './Icons';

export default function StepDrawer({ stepId, onClose, onOpen }: { stepId: string; onClose: () => void; onOpen: (id: string) => void }) {
  const step = data.steps.find((s) => s.id === stepId);
  const { openDeeper } = useApp();
  const ref = useRef<HTMLDivElement>(null);
  const n = useMemo(() => neighbours(stepId), [stepId]);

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
  const stage = stageByKey(step.stage);
  const deeper = step.sid ? data.deeperLinks[step.sid] : undefined;

  const list = (label: string, steps: typeof n.before, empty: string) => (
    <div>
      <div className="mb-1.5 text-[14px] font-semibold text-muted">{label}</div>
      {steps.length === 0 ? (
        <p className="text-[15px] text-muted">{empty}</p>
      ) : (
        <ul className="space-y-2">
          {steps.map((s) => (
            <li key={s.id}>
              <button type="button" onClick={() => onOpen(s.id)} className="tap flex w-full items-center gap-3 rounded-lg border border-line px-3 py-2 text-left transition-colors duration-150 hover:border-brand">
                <span className="flex-1">
                  <span className="block text-[13px] font-semibold text-muted">{personaName(s.p)}</span>
                  <span className="block text-[15px] text-ink">{plainText(s.t)}</span>
                </span>
                <Icon name="chevron-right" size={18} className="shrink-0 text-muted" />
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );

  return (
    <div className="fixed inset-0 z-[60]" role="presentation">
      <div className="fade-in absolute inset-0 bg-plum/30" onClick={onClose} />
      <aside
        ref={ref}
        tabIndex={-1}
        role="dialog"
        aria-modal="true"
        aria-label="Step details"
        className="drawer-in absolute inset-x-0 bottom-0 max-h-[85vh] overflow-y-auto rounded-t-2xl bg-white shadow-2xl outline-none md:inset-y-0 md:left-auto md:right-0 md:max-h-none md:w-[440px] md:rounded-none"
        style={{ paddingBottom: 'env(safe-area-inset-bottom, 0px)' }}
      >
        <div className="sticky top-0 z-10 border-b border-line bg-white px-5 pb-3 pt-2">
          <div aria-hidden className="mx-auto mb-2 h-1.5 w-10 rounded-full bg-line md:hidden" />
          <div className="flex items-center justify-between gap-3">
            <div className="flex items-center gap-2.5">
              <StageLetter k={step.stage} size={30} />
              <span className="text-[15px] font-semibold text-plum">{stage.name}</span>
            </div>
            <button type="button" onClick={onClose} className="tap -mr-2 flex items-center justify-center rounded-lg text-muted hover:bg-paper" aria-label="Close">
              <Icon name="close" />
            </button>
          </div>
        </div>
        <div className="space-y-6 px-5 py-5">
          <div>
            <div className="text-[14px] font-semibold text-brand">{personaName(step.p)}</div>
            <p className="mt-1 text-[20px] font-semibold leading-snug text-ink">{plainText(step.t)}</p>
          </div>
          {list('With them in this step', n.withYou, 'No one else acts in this step.')}
          {list('Before', n.before, 'This is where the journey starts.')}
          {list('After', n.after, 'This is the end of the journey.')}
          {deeper && step.sid && (
            <button type="button" onClick={() => openDeeper(step.sid!)} className="tap flex w-full items-center justify-between rounded-lg border border-brand px-4 py-2.5 text-left text-[15px] font-semibold text-brand transition-colors duration-150 hover:bg-brand hover:text-white">
              Go deeper: {deeper}
              <Icon name="chevron-right" size={18} />
            </button>
          )}
          {step.p !== 'System' && (
            <button type="button" onClick={() => go(`role-${roleSlug(step.p)}`, { open: step.id })} className="tap flex w-full items-center justify-between rounded-lg bg-paper px-4 text-left text-[15px] font-semibold text-plum transition-colors duration-150 hover:bg-line">
              See all {step.p} steps
              <Icon name="chevron-right" size={18} />
            </button>
          )}
        </div>
      </aside>
    </div>
  );
}
