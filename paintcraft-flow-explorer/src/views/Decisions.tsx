import { useEffect, useState } from 'react';
import { PageTitle, StageLetter } from '../components/Bits';
import { data, stageByKey, stagesForDecision } from '../data/selectors';
import { cx, go } from '../lib';

export default function Decisions({ focus }: { focus: string | null }) {
  const [leadOnly, setLeadOnly] = useState(true);
  useEffect(() => {
    if (!focus) return;
    const d = data.decisions.find((x) => x.id === focus);
    if (d && !d.lead) setLeadOnly(false);
    requestAnimationFrame(() => document.getElementById(`dec-${focus}`)?.scrollIntoView({ block: 'center' }));
  }, [focus]);
  const rows = data.decisions.filter((d) => !leadOnly || d.lead);
  return (
    <div className="mx-auto max-w-page px-4 pt-8 md:px-8 md:pt-12">
      <PageTitle eyebrow="Process view" title={`${data.decisions.length} open decisions`}>
        What still needs an answer, where it stands, and who decides.
      </PageTitle>
      <div className="mb-6 flex flex-wrap items-center gap-2" role="group" aria-label="Filter decisions">
        <button type="button" aria-pressed={leadOnly} onClick={() => setLeadOnly(true)} className={cx('tap rounded-full border px-4 text-[14px] font-semibold', leadOnly ? 'border-[#B7791F] bg-[#B7791F] text-white' : 'border-line text-navy')}>
          Leadership only ({data.decisions.filter((d) => d.lead).length} decisions)
        </button>
        <button type="button" aria-pressed={!leadOnly} onClick={() => setLeadOnly(false)} className={cx('tap rounded-full border px-4 text-[14px] font-semibold', !leadOnly ? 'border-navy bg-navy text-white' : 'border-line text-navy')}>
          All ({data.decisions.length} decisions)
        </button>
      </div>
      <div className="overflow-hidden rounded-xl border border-line">
        <div className="hidden grid-cols-[84px_1.1fr_2fr_1fr_120px_120px] gap-4 border-b border-line bg-paper px-4 py-2.5 text-[13px] font-semibold uppercase tracking-[0.06em] text-muted lg:grid">
          <span>ID</span>
          <span>Decision</span>
          <span>Where it stands</span>
          <span>Who decides</span>
          <span>Level</span>
          <span>Where</span>
        </div>
        <ul className="divide-y divide-line">
          {rows.map((d) => {
            const where = stagesForDecision(d.id);
            return (
              <li key={d.id} id={`dec-${d.id}`} className={cx('scroll-mt-24 grid gap-x-4 gap-y-1.5 px-4 py-4 lg:grid-cols-[84px_1.1fr_2fr_1fr_120px_120px]', focus === d.id && 'bg-[#FFFAF0]')}>
                <span>
                  <span className="inline-flex rounded border border-[#B7791F] bg-[#FDF4E3] px-1.5 text-[13px] font-semibold text-[#7A4B00]">{d.id}</span>
                </span>
                <span className="text-[16px] font-semibold leading-snug text-ink">{d.t}</span>
                <span className="text-[15px] leading-snug text-ink">{d.now}</span>
                <span className="text-[15px] text-muted">
                  <span className="font-semibold lg:hidden">Who decides: </span>
                  {d.who}
                </span>
                <span>
                  {d.lead ? (
                    <span className="inline-flex rounded-full bg-[#B7791F] px-2.5 py-0.5 text-[13px] font-semibold text-white">Leadership</span>
                  ) : (
                    <span className="inline-flex rounded-full border border-line px-2.5 py-0.5 text-[13px] font-semibold text-muted">Owner</span>
                  )}
                </span>
                <span className="flex flex-wrap items-center gap-1.5">
                  {where.length === 0 ? (
                    <span className="text-[13px] text-muted">{data.contractors.open.includes(d.id) ? 'Contractors' : data.dispatcher.open.includes(d.id) ? 'Dispatcher' : 'Not tied to a step'}</span>
                  ) : (
                    where.map((k) => (
                      <button key={k} type="button" onClick={() => go('journey', { stage: k })} title={stageByKey(k).name} aria-label={`Open ${stageByKey(k).name} in the journey`} className="-my-2 rounded-full py-2">
                        <StageLetter k={k} size={28} />
                      </button>
                    ))
                  )}
                </span>
              </li>
            );
          })}
        </ul>
      </div>
    </div>
  );
}
