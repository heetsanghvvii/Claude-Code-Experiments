import { useEffect, useState } from 'react';
import { PageTitle, StageLetter } from '../components/Bits';
import { data, gapsByTheme, stageByKey } from '../data/selectors';
import type { StageKey } from '../data/types';
import { cx, go } from '../lib';

function Chip({ on, onClick, children }: { on: boolean; onClick: () => void; children: React.ReactNode }) {
  return (
    <button type="button" aria-pressed={on} onClick={onClick} className={cx('tap rounded-full border px-3.5 text-[14px] font-semibold', on ? 'border-navy bg-navy text-white' : 'border-line bg-white text-navy hover:border-navy')}>
      {children}
    </button>
  );
}

export default function Gaps({ focus }: { focus: string | null }) {
  const [stage, setStage] = useState<StageKey | 'all'>('all');
  const [theme, setTheme] = useState<string>('all');
  useEffect(() => {
    if (!focus) return;
    setStage('all');
    setTheme('all');
    requestAnimationFrame(() => document.getElementById(`gap-${focus}`)?.scrollIntoView({ block: 'center' }));
  }, [focus]);
  const stagesWithGaps = data.journeyOrder.filter((k) => data.gaps.some((g) => g.stage === k));
  let shown = 0;
  return (
    <div className="mx-auto max-w-page px-4 pt-8 md:px-8 md:pt-12">
      <PageTitle eyebrow="Process view" title={`${data.gaps.length} gaps, by problem`}>
        Every gap is something that goes wrong today. Filter by stage or problem; each gap links to its stage in the journey.
      </PageTitle>
      <div className="mb-3">
        <div className="eyebrow mb-2">Stage</div>
        <div className="flex flex-wrap gap-2">
          <Chip on={stage === 'all'} onClick={() => setStage('all')}>All stages</Chip>
          {stagesWithGaps.map((k) => (
            <Chip key={k} on={stage === k} onClick={() => setStage(k)}>
              {k}: {stageByKey(k).name}
            </Chip>
          ))}
        </div>
      </div>
      <div className="mb-8">
        <div className="eyebrow mb-2">Problem</div>
        <div className="flex flex-wrap gap-2">
          <Chip on={theme === 'all'} onClick={() => setTheme('all')}>All problems</Chip>
          {data.themeOrder.map((t) => (
            <Chip key={t} on={theme === t} onClick={() => setTheme(t)}>
              {data.themes[t].name}
            </Chip>
          ))}
        </div>
      </div>
      <div className="space-y-10">
        {data.themeOrder
          .filter((t) => theme === 'all' || theme === t)
          .map((t) => {
            const gs = gapsByTheme(t).filter((g) => stage === 'all' || g.stage === stage);
            if (!gs.length) return null;
            shown += gs.length;
            return (
              <section key={t}>
                <h2 className="text-[22px] font-bold text-navy">
                  {data.themes[t].name} <span className="text-[15px] font-semibold text-gap">{gs.length} {gs.length === 1 ? 'gap' : 'gaps'}</span>
                </h2>
                <p className="mb-4 mt-1 text-[15px] text-muted">{data.themes[t].desc}</p>
                <ul className="grid gap-3 md:grid-cols-2">
                  {gs.map((g) => (
                    <li key={g.id} id={`gap-${g.id}`} className={cx('scroll-mt-24 rounded-xl border bg-white p-4', focus === g.id ? 'border-gap ring-2 ring-gap/30' : 'border-line')}>
                      <div className="mb-2 flex flex-wrap items-center gap-2">
                        <span className="inline-flex rounded border border-gap bg-[#FBEAE8] px-1.5 text-[13px] font-semibold text-[#9E2B20]">{g.id}</span>
                        <StageLetter k={g.stage} size={24} />
                        <span className="text-[14px] font-semibold text-muted">{stageByKey(g.stage).name}</span>
                      </div>
                      <p className="text-[16px] leading-snug text-ink">{g.t}</p>
                      <div className="mt-3 flex flex-wrap items-center justify-between gap-2">
                        <span className="text-[13px] text-muted">{g.ref ? `Ref: ${g.ref}` : 'No code yet'}</span>
                        <button type="button" onClick={() => go('journey', { stage: g.stage })} className="tap rounded-lg px-2 text-[14px] font-semibold text-teal hover:bg-paper">
                          See stage {g.stage} in the journey
                        </button>
                      </div>
                    </li>
                  ))}
                </ul>
              </section>
            );
          })}
        {shown === 0 && <p className="text-[16px] text-muted">No gaps match these filters.</p>}
      </div>
    </div>
  );
}
