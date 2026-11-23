import { PageTitle, SectionTitle } from '../components/Bits';
import { TagList } from '../components/Tag';
import { data, gapById } from '../data/selectors';

function firstNumber(v: string): number {
  const m = v.replace(/,/g, '').match(/\d+(\.\d+)?/);
  return m ? parseFloat(m[0]) : 0;
}

export default function Contractors() {
  const c = data.contractors;
  const maxF = Math.max(...c.funnel.map((f) => firstNumber(f.v)));
  const maxT = Math.max(...c.study.themes.map((t) => t[1]));
  const g26 = gapById('G26')!;
  return (
    <div className="mx-auto max-w-page px-4 pt-8 md:px-8 md:pt-12">
      <PageTitle eyebrow="Process view" title="Contractors">
        Who is in the pool, who actually works, and what contractors told us.
      </PageTitle>

      <div className="mb-10 rounded-xl border-2 border-gap bg-[#FDF5F4] p-4 text-[17px] font-semibold text-[#9E2B20]">Blocker: {c.blocker}</div>

      <div className="grid gap-10 lg:grid-cols-2">
        <section>
          <SectionTitle>Contractor funnel</SectionTitle>
          <ul className="space-y-3">
            {c.funnel.map((f) => (
              <li key={f.l}>
                <div className="mb-1 flex items-baseline justify-between gap-3">
                  <span className="text-[15px] text-muted">{f.l}</span>
                  <span className="text-[18px] font-bold tabular-nums text-navy">{f.v} contractors</span>
                </div>
                <div className="h-3 rounded bg-paper">
                  <div className="h-3 rounded bg-teal" style={{ width: `${Math.max(4, (firstNumber(f.v) / maxF) * 100)}%` }} />
                </div>
              </li>
            ))}
          </ul>
          <ul className="mt-6 space-y-2.5">
            {c.facts.map((f) => (
              <li key={f} className="flex gap-3 text-[16px] leading-snug text-ink">
                <span aria-hidden className="mt-[9px] h-2 w-2 shrink-0 rounded-full bg-navy" />
                {f}
              </li>
            ))}
          </ul>
        </section>

        <section>
          <SectionTitle>Contractor study</SectionTitle>
          <div className="overflow-x-auto rounded-xl border border-line">
            <table className="w-full text-left text-[15px]">
              <thead className="bg-paper text-[13px] uppercase tracking-[0.06em] text-muted">
                <tr>
                  <th className="px-4 py-2.5 font-semibold">Measure</th>
                  <th className="px-4 py-2.5 text-right font-semibold">Set A</th>
                  <th className="px-4 py-2.5 text-right font-semibold">Set B</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-line">
                {c.study.rows.map((r) => (
                  <tr key={r[0]}>
                    <td className="px-4 py-2.5 text-ink">{r[0]}</td>
                    <td className="px-4 py-2.5 text-right font-semibold tabular-nums text-navy">{r[1]}</td>
                    <td className="px-4 py-2.5 text-right font-semibold tabular-nums text-navy">{r[2]}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <h3 className="mb-3 mt-8 text-[17px] font-bold text-navy">Complaint themes</h3>
          <ul className="space-y-2">
            {c.study.themes.map(([name, n]) => (
              <li key={name} className="grid grid-cols-[130px_1fr] items-center gap-3">
                <span className="text-[15px] text-ink">{name}</span>
                <span className="flex items-center gap-2">
                  <span className="h-5 rounded bg-[#B7791F]" style={{ width: `${(n / maxT) * 75}%` }} />
                  <span className="text-[14px] font-semibold tabular-nums text-ink">{n} mentions</span>
                </span>
              </li>
            ))}
          </ul>
          <ul className="mt-6 space-y-2">
            {c.study.notes.map((n) => (
              <li key={n} className="text-[15px] leading-snug text-muted">
                {n}
              </li>
            ))}
          </ul>
        </section>
      </div>

      <div className="mt-12 grid gap-10 lg:grid-cols-3">
        <section>
          <SectionTitle>Decided</SectionTitle>
          <ul className="space-y-2.5">
            {c.decided.map((d) => (
              <li key={d} className="rounded-lg border-l-4 border-[#2E8B57] bg-[#EAF5EE] px-3 py-2.5 text-[15px] leading-snug text-ink">
                {d}
              </li>
            ))}
          </ul>
        </section>
        <section>
          <SectionTitle>Open decisions</SectionTitle>
          <ul className="space-y-3">
            {c.open.map((id) => {
              const d = data.decisions.find((x) => x.id === id)!;
              return (
                <li key={id} className="rounded-xl border border-[#EBD3A8] bg-[#FFFAF0] p-3.5">
                  <div className="flex flex-wrap items-center gap-2">
                    <TagList ids={[id]} />
                    <span className="font-semibold text-ink">{d.t}</span>
                  </div>
                  <p className="mt-1.5 text-[15px] leading-snug text-ink">{d.now}</p>
                  <p className="mt-1 text-[13px] text-muted">Who decides: {d.who}</p>
                </li>
              );
            })}
          </ul>
        </section>
        <section>
          <SectionTitle>Gap</SectionTitle>
          <div className="rounded-xl border border-[#F0C9C4] bg-[#FDF5F4] p-3.5">
            <TagList ids={['G26']} />
            <p className="mt-2 text-[15px] leading-snug text-ink">{g26.t}</p>
            <p className="mt-1.5 text-[13px] text-muted">{g26.ref ? `Ref: ${g26.ref}` : 'No code yet'}</p>
          </div>
        </section>
      </div>
    </div>
  );
}
