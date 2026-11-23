import { data } from '../data/selectors';
import type { Step } from '../data/types';
import { cx } from '../lib';
import { SidBadge, StatusLabel } from './Bits';
import { TagList } from './Tag';

/** Process-area step card: tinted by status, left border in the status colour, dashed for PROP. */
export default function StepCard({ step, onOpen, dim, compact }: { step: Step; onOpen?: (id: string) => void; dim?: boolean; compact?: boolean }) {
  const st = data.status[step.s];
  const isProp = step.s === 'PROP';
  return (
    <div
      className={cx('group relative rounded-lg transition-opacity', dim && 'opacity-30')}
      style={{
        background: st.tint,
        borderLeft: `5px ${isProp ? 'dashed' : 'solid'} ${st.edge}`,
        outline: isProp ? `1.5px dashed ${st.edge}` : undefined,
        outlineOffset: isProp ? '-1.5px' : undefined,
      }}
    >
      <button
        type="button"
        onClick={() => onOpen?.(step.id)}
        className={cx('block w-full rounded-lg text-left', compact ? 'px-3 pb-2 pt-2.5' : 'px-3.5 pb-2 pt-3')}
        aria-label={`${step.sid ?? 'Proposed call'}: ${step.t}. ${st.label}. Open details`}
      >
        <div className="mb-1.5 flex items-center gap-2">
          <SidBadge sid={step.sid} />
          <span className="text-[13px] font-medium text-muted">{step.p}</span>
        </div>
        <p className={cx('leading-snug text-ink', compact ? 'text-[14px]' : 'text-[15px]')}>{step.t}</p>
      </button>
      {(step.g.length > 0 || step.o.length > 0) && (
        <div className="px-3.5 pb-1">
          <TagList ids={[...step.g, ...step.o]} />
        </div>
      )}
      <div className="px-3.5 pb-3 pt-1.5">
        <StatusLabel s={step.s} />
      </div>
    </div>
  );
}
