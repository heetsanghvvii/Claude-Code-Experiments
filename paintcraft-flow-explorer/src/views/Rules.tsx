import { PageTitle, SectionTitle, StageLetter } from '../components/Bits';
import { TagList } from '../components/Tag';
import { data } from '../data/selectors';
import type { Layer } from '../data/types';

const LAYER: Record<Layer, { label: string; bg: string; fg: string }> = {
  SLA: { label: 'SLA', bg: '#E8F0FA', fg: '#1F4E86' },
  Ops: { label: 'Ops', bg: '#EAF5EE', fg: '#22673F' },
  Money: { label: 'Money', bg: '#FDF4E3', fg: '#7A4B00' },
  Exc: { label: 'Exception', bg: '#F4F0FA', fg: '#5A4180' },
};

export default function Rules() {
  const bars = [...data.journeyOrder.map((k) => ({ k, n: data.stages.find((s) => s.k === k)!.codes })), { k: 'W' as const, n: data.wcodes }];
  const total = bars.reduce((a, b) => a + b.n, 0);
  const max = Math.max(...bars.map((b) => b.n));
  const ruleCount = data.rules.reduce((n, r) => n + r.rows.length, 0);
  return (
    <div className="mx-auto max-w-page px-4 pt-8 md:px-8 md:pt-12">
      <PageTitle eyebrow="Process view" title={`${ruleCount} rules, in three states`}>
        What is decided, what people say today, and what is proposed. Each rule carries its layer: SLA, operations, money or exception.
      </PageTitle>
      <div className="grid gap-6 lg:grid-cols-3">
        {data.rules.map((g) => (
          <section key={g.name} className="rounded-xl border border-line bg-white">
            <header className="rounded-t-xl border-b border-line px-4 py-3" style={{ borderTop: `5px solid ${g.col}` }}>
              <h2 className="text-[18px] font-bold text-navy">{g.name}</h2>
              <div className="text-[14px] font-semibold" style={{ color: g.col }}>
                {g.rows.length} rules
              </div>
            </header>
            <ul className="divide-y divide-line">
              {g.rows.map((r) => {
                const l = LAYER[r.layer];
                const ids = r.t.match(/OD\d\d/g) ?? [];
                return (
                  <li key={r.t} className="flex items-start gap-3 px-4 py-3">
                    <span className="mt-0.5 inline-flex w-[84px] shrink-0 justify-center rounded-full px-2 py-0.5 text-[13px] font-semibold" style={{ background: l.bg, color: l.fg }}>
                      {l.label}
                    </span>
                    <span className="text-[15px] leading-snug text-ink">
                      {r.t}
                      {ids.length > 0 && (
                        <span className="ml-1.5 inline-flex align-middle">
                          <TagList ids={ids} />
                        </span>
                      )}
                    </span>
                  </li>
                );
              })}
            </ul>
          </section>
        ))}
      </div>

      <section className="mt-14">
        <SectionTitle>Exceptions = the {total} incident codes</SectionTitle>
        <p className="mb-6 max-w-3xl text-[16px] leading-snug text-muted">
          What is missing is the approval matrix and the SLA wherever the register says [X] (<TagList ids={['OD13', 'OD14']} />).
        </p>
        <ul className="space-y-2" aria-label="Incident codes per stage">
          {bars.map((b) => {
            const stage = data.stages.find((s) => s.k === b.k);
            const color = b.k === 'W' ? '#5A6473' : data.stageColors[b.k];
            return (
              <li key={b.k} className="grid grid-cols-[minmax(0,150px)_1fr] items-center gap-3 md:grid-cols-[240px_1fr]">
                <span className="flex min-w-0 items-center gap-2 text-[14px] font-medium text-ink">
                  {b.k === 'W' ? (
                    <span aria-hidden className="inline-flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-[#5A6473] text-[13px] font-bold text-white">W</span>
                  ) : (
                    <StageLetter k={b.k} size={24} />
                  )}
                  <span className="truncate">{stage ? stage.name : 'Cross-cutting'}</span>
                </span>
                <span className="flex items-center gap-2">
                  <span className="h-6 rounded" style={{ width: `${(b.n / max) * 80}%`, background: color, minWidth: 6 }} />
                  <span className="shrink-0 text-[14px] font-semibold tabular-nums text-ink">{b.n} codes</span>
                </span>
              </li>
            );
          })}
        </ul>
      </section>
    </div>
  );
}
