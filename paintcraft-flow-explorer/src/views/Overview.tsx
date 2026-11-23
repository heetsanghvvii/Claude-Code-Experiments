import { useEffect } from 'react';
import { PageTitle, SectionTitle } from '../components/Bits';
import { TagList } from '../components/Tag';
import { data, gapsByTheme } from '../data/selectors';
import { go } from '../lib';

export default function Overview({ focus }: { focus: string | null }) {
  const leadDecisions = data.decisions.filter((d) => d.lead);
  useEffect(() => {
    if (focus) requestAnimationFrame(() => document.getElementById(focus)?.scrollIntoView({ block: 'start' }));
  }, [focus]);
  return (
    <div className="mx-auto max-w-page px-4 pt-8 md:px-8 md:pt-12">
      <PageTitle eyebrow="Overview" title={data.meta.headline}>
        <p>{data.meta.subtitle}</p>
        <p className="mt-2 text-[15px]">{data.meta.status}</p>
      </PageTitle>
      <div className="mb-12 flex flex-wrap gap-3">
        <button type="button" onClick={() => go('journey')} className="tap rounded-lg bg-navy px-5 text-[16px] font-semibold text-white hover:bg-[#0f2946]">
          Walk the journey
        </button>
        <button type="button" onClick={() => go('start')} className="tap rounded-lg border-2 border-navy px-5 text-[16px] font-semibold text-navy hover:bg-paper">
          See it by role
        </button>
      </div>

      <section className="mb-14" aria-label="Key numbers">
        <ul className="grid grid-cols-1 gap-px overflow-hidden rounded-xl border border-line bg-line sm:grid-cols-2 lg:grid-cols-3">
          {data.kpis.map((k) => (
            <li key={k.l} className="bg-white p-5">
              <div className="text-[30px] font-bold leading-tight tracking-[-0.02em] text-navy tabular-nums md:text-[34px]">{k.v}</div>
              <div className="mt-1 text-[15px] leading-snug text-muted">{k.l}</div>
            </li>
          ))}
        </ul>
      </section>

      <section id="problems" className="mb-14 scroll-mt-24">
        <SectionTitle>{data.gaps.length} gaps, grouped into {data.themeOrder.length} problems</SectionTitle>
        <ol className="divide-y divide-line rounded-xl border border-line">
          {data.themeOrder.map((t) => {
            const th = data.themes[t];
            const gs = gapsByTheme(t);
            return (
              <li key={t} className="flex gap-4 p-4 md:gap-6 md:p-5">
                <div className="w-14 shrink-0 text-center md:w-16">
                  <div className="text-[36px] font-bold leading-none text-gap tabular-nums md:text-[42px]">{gs.length}</div>
                  <div className="mt-1 text-[13px] font-semibold text-[#9E2B20]">{gs.length === 1 ? 'gap' : 'gaps'}</div>
                </div>
                <div className="min-w-0 flex-1">
                  <h3 className="text-[18px] font-bold leading-snug text-navy md:text-[20px]">{th.name}</h3>
                  <p className="mt-1 text-[15px] leading-snug text-muted">{th.desc}</p>
                  <div className="mt-2.5">
                    <TagList ids={gs.map((g) => g.id)} />
                  </div>
                </div>
              </li>
            );
          })}
        </ol>
      </section>

      <div className="grid gap-10 lg:grid-cols-2">
        <section id="starts-now" className="scroll-mt-24">
          <SectionTitle>What starts now</SectionTitle>
          <ul className="space-y-3">
            {data.startsNow.map((s) => (
              <li key={s} className="flex gap-3 text-[16px] leading-snug text-ink">
                <span aria-hidden className="mt-[9px] h-2 w-2 shrink-0 rounded-full bg-teal" />
                <span>{s}</span>
              </li>
            ))}
          </ul>
        </section>
        <section id="lead-decisions" className="scroll-mt-24">
          <SectionTitle count={`${leadDecisions.length} decisions`}>Decisions only leadership can make</SectionTitle>
          <ul className="space-y-3">
            {leadDecisions.map((d) => (
              <li key={d.id} className="rounded-xl border border-[#EBD3A8] bg-[#FFFAF0] p-4">
                <div className="flex flex-wrap items-center gap-2">
                  <TagList ids={[d.id]} />
                  <span className="text-[16px] font-bold text-ink">{d.t}</span>
                </div>
                <p className="mt-1.5 text-[15px] leading-snug text-ink">{d.now}</p>
                <p className="mt-1 text-[13px] text-muted">Who decides: {d.who}</p>
              </li>
            ))}
          </ul>
        </section>
      </div>
    </div>
  );
}
