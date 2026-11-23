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
  { hash: 'role-surveyor?issues=0', label: 'Surveyor: your steps' },
  { hash: 'role-surveyor?issues=0&open=s3', label: 'Surveyor: tap a step' },
  { hash: 'role-surveyor?issues=1&open=s3', label: 'Surveyor: process issues on' },
  { hash: 'role-contractor?issues=0', label: 'Contractor: your steps' },
  { hash: 'overview', label: 'Overview' },
  ...STAGE_FRAMES,
  { hash: 'gaps', label: 'Gaps by problem' },
  { hash: 'decisions', label: 'Leadership decisions' },
  { hash: 'overview?focus=starts-now', label: 'What starts now' },
];

export function PresentationBar({ index, onPrev, onNext, onExit }: { index: number; onPrev: () => void; onNext: () => void; onExit: () => void }) {
  const f = FRAMES[index];
  return (
    <>
      <div className="fixed inset-x-0 top-0 z-[90] h-1.5 bg-line" aria-hidden>
        <div className="h-full bg-teal transition-[width] duration-500" style={{ width: `${((index + 1) / FRAMES.length) * 100}%` }} />
      </div>
      <div className="fixed bottom-4 left-1/2 z-[90] flex -translate-x-1/2 items-center gap-1 rounded-full bg-navy/95 p-1 pl-4 text-white shadow-2xl" role="toolbar" aria-label="Presentation controls">
        <span className="mr-2 whitespace-nowrap text-[14px] font-semibold tabular-nums" aria-live="polite">
          {index + 1} of {FRAMES.length}
          <span className="ml-2 hidden font-normal text-white/75 sm:inline">{f.label}</span>
        </span>
        <button type="button" onClick={onPrev} disabled={index === 0} className="tap rounded-full px-3 text-[15px] font-semibold hover:bg-white/10 disabled:opacity-40" aria-label="Previous">
          ‹
        </button>
        <button type="button" onClick={onNext} disabled={index === FRAMES.length - 1} className="tap rounded-full px-3 text-[15px] font-semibold hover:bg-white/10 disabled:opacity-40" aria-label="Next">
          ›
        </button>
        <button type="button" onClick={onExit} className="tap rounded-full px-4 text-[14px] font-semibold hover:bg-white/10">
          Exit (Esc)
        </button>
      </div>
    </>
  );
}
