import Icon from './Icons';

export interface Frame {
  hash: string;
  label: string;
}

const STAGE_FRAMES: Frame[] = ['L', 'S', 'C', 'E', 'A', 'P', 'B', 'M', 'X', 'Q', 'H', 'Z'].map((k) => ({
  hash: `journey?stage=${k}`,
  label: `Journey: stage ${k}`,
}));

export const FRAMES: Frame[] = [
  { hash: 'start', label: 'Start: pick your role' },
  { hash: 'role-surveyor', label: 'Surveyor: your steps' },
  { hash: 'role-surveyor?open=s3', label: 'Surveyor: tap a step' },
  { hash: 'role-surveyor?mode=walk', label: 'Surveyor: walk through' },
  { hash: 'role-contractor', label: 'Contractor: your steps' },
  ...STAGE_FRAMES,
  { hash: 'how', label: 'Guide' },
];

export function PresentationBar({ index, onPrev, onNext, onExit }: { index: number; onPrev: () => void; onNext: () => void; onExit: () => void }) {
  const f = FRAMES[index];
  return (
    <>
      <div className="fixed inset-x-0 top-0 z-[90] h-1.5 bg-line" aria-hidden>
        <div className="h-full bg-brand transition-[width] duration-300" style={{ width: `${((index + 1) / FRAMES.length) * 100}%` }} />
      </div>
      <div className="fixed bottom-4 left-1/2 z-[90] flex -translate-x-1/2 items-center gap-1 rounded-full bg-plum/95 p-1 pl-4 text-white shadow-2xl" role="toolbar" aria-label="Presentation controls">
        <span className="mr-2 whitespace-nowrap text-[14px] tabular-nums">
          {index + 1} of {FRAMES.length}: {f.label}
        </span>
        <button type="button" onClick={onPrev} disabled={index === 0} className="tap flex items-center justify-center rounded-full hover:bg-white/10 disabled:opacity-40" aria-label="Previous frame">
          <Icon name="chevron-left" size={20} />
        </button>
        <button type="button" onClick={onNext} disabled={index === FRAMES.length - 1} className="tap flex items-center justify-center rounded-full hover:bg-white/10 disabled:opacity-40" aria-label="Next frame">
          <Icon name="chevron-right" size={20} />
        </button>
        <button type="button" onClick={onExit} className="tap rounded-full px-3 text-[14px] font-semibold hover:bg-white/10">
          Exit (Esc)
        </button>
      </div>
    </>
  );
}
