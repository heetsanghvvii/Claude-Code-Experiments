import { useMemo } from 'react';
import { data, neighbours, stageByKey } from '../data/selectors';
import type { StageKey, Step } from '../data/types';
import { cx } from '../lib';

const INITIALS: Record<string, string> = {
  Customer: 'CU',
  'Contact center': 'CC',
  Surveyor: 'SV',
  'TSM GBD': 'GB',
  Dealer: 'DL',
  Contractor: 'CT',
  CA: 'CA',
  TQC: 'TQ',
  Finance: 'FN',
  System: 'SY',
  Dispatcher: 'DP',
};

/** Initials badge for a role. "You" gets the brand purple; others a quiet lilac. */
export function RoleBadge({ role, you, size = 28, onDark }: { role: string; you?: boolean; size?: number; onDark?: boolean }) {
  return (
    <span
      aria-hidden
      className={cx(
        'inline-flex shrink-0 items-center justify-center rounded-full font-semibold tracking-tight',
        you ? 'bg-brand text-white' : onDark ? 'bg-white/15 text-white' : 'bg-lilac text-brand',
      )}
      style={{ width: size, height: size, fontSize: Math.max(11, size * 0.38) }}
    >
      {INITIALS[role] ?? role.slice(0, 2).toUpperCase()}
    </span>
  );
}

/**
 * The journey colour bar: one segment per stage in journey order. Stages in `active` show their colour;
 * the rest stay faint. Tells at a glance where a role sits in the journey.
 */
export function JourneyBar({
  active,
  current,
  onPick,
  size = 'sm',
  onDark,
}: {
  active: Set<StageKey>;
  current?: StageKey | null;
  onPick?: (k: StageKey) => void;
  size?: 'sm' | 'lg';
  onDark?: boolean;
}) {
  const faint = onDark ? 'rgba(255,255,255,0.14)' : '#ECE8F2';
  if (size === 'sm') {
    return (
      <span aria-hidden className="flex w-full gap-[3px]">
        {data.journeyOrder.map((k) => (
          <span key={k} className="h-1.5 flex-1 rounded-full" style={{ background: active.has(k) ? data.stageColors[k] : faint }} />
        ))}
      </span>
    );
  }
  return (
    <div className="flex w-full gap-1 md:gap-1.5" role="group" aria-label="Where you act in the journey">
      {data.journeyOrder.map((k) => {
        const on = active.has(k);
        const sel = current === k;
        const name = stageByKey(k).name;
        const inner = (
          <>
            <span
              className={cx('flex h-9 w-full items-center justify-center rounded-md text-[13px] font-semibold transition-transform duration-200 md:h-11 md:text-[15px]', sel && 'scale-y-[1.12]')}
              style={{
                background: on ? data.stageColors[k] : faint,
                color: on ? '#fff' : onDark ? 'rgba(255,255,255,0.45)' : '#9a90ab',
                boxShadow: sel ? `0 0 0 2px ${onDark ? '#F5C947' : '#624992'}` : undefined,
              }}
            >
              {k}
            </span>
          </>
        );
        return on && onPick ? (
          <button key={k} type="button" onClick={() => onPick(k)} className="min-w-0 flex-1" aria-label={`Go to ${name}`} title={name}>
            {inner}
          </button>
        ) : (
          <span key={k} className="min-w-0 flex-1" title={`${name}${on ? '' : ': you do not act here'}`}>
            {inner}
          </span>
        );
      })}
    </div>
  );
}

function uniqueRoles(steps: Step[]): string[] {
  return Array.from(new Set(steps.map((s) => s.p)));
}

const short = (r: string) => (r === 'System' ? 'System' : r);

/** "From X, to Y": the hand-off around a step, always visible on the card. */
export function Relay({ step }: { step: Step }) {
  const n = useMemo(() => neighbours(step.id), [step.id]);
  const from = uniqueRoles(n.before);
  const to = uniqueRoles(n.after);
  const pill = (label: string, roles: string[], empty: string) => (
    <span className="flex min-w-0 items-baseline gap-1.5">
      <span className="w-9 shrink-0 text-[13px] text-muted sm:w-auto">{label}</span>
      {roles.length === 0 ? (
        <span className="text-[13px] font-medium text-muted">{empty}</span>
      ) : (
        <span className="min-w-0 text-[13px] font-semibold text-plum">{roles.map(short).join(', ')}</span>
      )}
    </span>
  );
  return (
    <span className="flex flex-col gap-1 sm:flex-row sm:flex-wrap sm:items-center sm:gap-x-4">
      {pill('From', from, 'Start')}
      <span aria-hidden className="hidden h-4 w-px bg-line sm:block" />
      {pill('To', to, 'End')}
    </span>
  );
}
