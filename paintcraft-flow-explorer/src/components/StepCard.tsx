import type { Step } from '../data/types';
import { cx } from '../lib';
import { plainText } from './Bits';
import Icon from './Icons';

/** Journey step card: what happens, in plain words. Tap opens the step sheet. */
export default function StepCard({ step, onOpen }: { step: Step; onOpen?: (id: string) => void }) {
  const text = plainText(step.t);
  return (
    <button
      type="button"
      onClick={() => onOpen?.(step.id)}
      className={cx('group flex w-full items-start gap-3 rounded-xl border border-line bg-white px-4 py-3 text-left transition-[border-color,box-shadow] duration-150 hover:border-plum/30 hover:shadow-[0_6px_18px_rgba(46,33,72,0.08)]')}
      aria-label={`${text}. Open details`}
    >
      <span className="flex-1 text-[15px] leading-snug text-ink">{text}</span>
      <Icon name="chevron-right" size={18} className="mt-0.5 shrink-0 text-muted transition-transform duration-150 group-hover:translate-x-0.5 group-hover:text-brand" />
    </button>
  );
}
