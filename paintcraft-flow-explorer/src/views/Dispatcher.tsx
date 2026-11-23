import { PageTitle, SectionTitle, StageDot } from '../components/Bits';
import { TagList } from '../components/Tag';
import { useApp } from '../context';
import { data, stageByKey, stepsForPersona } from '../data/selectors';

export default function Dispatcher() {
  const d = data.dispatcher;
  const { openStep } = useApp();
  const calls = stepsForPersona('Dispatcher');
  return (
    <div className="mx-auto max-w-page px-4 pt-8 md:px-8 md:pt-12">
      <PageTitle eyebrow="Process view" title="The dispatcher">
        <p>
          <span className="font-semibold text-ink">Starts {d.start}.</span> {d.note}
        </p>
      </PageTitle>
      <ul className="mb-12 grid grid-cols-1 gap-px overflow-hidden rounded-xl border border-line bg-line sm:grid-cols-2 lg:grid-cols-4">
        {d.capacity.map((c) => (
          <li key={c.l} className="bg-white p-5">
            <div className="text-[28px] font-bold leading-tight tracking-[-0.02em] text-navy tabular-nums">{c.v}</div>
            <div className="mt-1 text-[15px] text-muted">{c.l}</div>
          </li>
        ))}
      </ul>

      <div className="grid gap-10 lg:grid-cols-[1.4fr_1fr]">
        <section>
          <SectionTitle count={`${calls.length} calls`}>Which call, at which stage</SectionTitle>
          <ol className="space-y-2.5">
            {calls.map((s) => (
              <li key={s.id}>
                <button
                  type="button"
                  onClick={() => openStep(s.id)}
                  className="flex w-full items-start gap-3 rounded-xl border border-dashed border-[#7B5EA7] bg-[#F4F0FA] px-4 py-3 text-left hover:border-solid"
                >
                  <span className="flex w-[150px] shrink-0 items-center gap-2 text-[14px] font-semibold text-muted">
                    <StageDot k={s.stage} /> {stageByKey(s.stage).name}
                  </span>
                  <span className="text-[15px] leading-snug text-ink">{s.t}</span>
                </button>
              </li>
            ))}
          </ol>
        </section>
        <div className="space-y-10">
          <section>
            <SectionTitle>Ground rules</SectionTitle>
            <ul className="space-y-2.5">
              {d.rules.map((r) => (
                <li key={r} className="flex gap-3 text-[16px] leading-snug text-ink">
                  <span aria-hidden className="mt-[9px] h-2 w-2 shrink-0 rounded-full bg-[#7B5EA7]" />
                  {r}
                </li>
              ))}
            </ul>
          </section>
          <section>
            <SectionTitle>Open decisions</SectionTitle>
            <ul className="space-y-3">
              {d.open.map((id) => {
                const x = data.decisions.find((y) => y.id === id)!;
                return (
                  <li key={id} className="rounded-xl border border-[#EBD3A8] bg-[#FFFAF0] p-3.5">
                    <div className="flex flex-wrap items-center gap-2">
                      <TagList ids={[id]} />
                      <span className="font-semibold text-ink">{x.t}</span>
                    </div>
                    <p className="mt-1.5 text-[15px] leading-snug text-ink">{x.now}</p>
                    <p className="mt-1 text-[13px] text-muted">Who decides: {x.who}</p>
                  </li>
                );
              })}
            </ul>
          </section>
        </div>
      </div>
    </div>
  );
}
