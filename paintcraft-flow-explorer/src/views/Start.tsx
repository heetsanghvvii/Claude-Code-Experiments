import { JourneyBar, RoleBadge } from '../components/Brand';
import Icon from '../components/Icons';
import { ROLE_PERSONAS, roleSlug, stagesForPersona, stepsForPersona } from '../data/selectors';
import { go, KEYS, readStore, writeStore } from '../lib';

const HOW = ['Pick your role', 'See who hands work to you', 'Walk through it step by step'];

export default function Start() {
  const remembered = readStore(KEYS.role);
  return (
    <div>
      <section className="hero-band text-white">
        <div className="mx-auto max-w-page px-4 pb-16 pt-9 md:px-8 md:pb-24 md:pt-14">
          <h1 className="max-w-[18ch] text-balance text-[34px] font-semibold leading-[1.08] tracking-[-0.02em] md:text-[52px]">What is your role?</h1>
          <p className="mt-3 max-w-[48ch] text-[17px] leading-relaxed text-white/80">Pick your role to see your part of a PaintCraft site, from lead to closure.</p>
          <ol className="mt-6 flex flex-wrap gap-2">
            {HOW.map((h, i) => (
              <li key={h} className="flex items-center gap-2 rounded-full bg-white/10 py-1.5 pl-1.5 pr-3.5 text-[14px] text-white">
                <span aria-hidden className="flex h-6 w-6 items-center justify-center rounded-full bg-gold text-[13px] font-semibold text-ink">
                  {i + 1}
                </span>
                {h}
              </li>
            ))}
          </ol>
        </div>
      </section>

      <div className="mx-auto -mt-10 max-w-page px-4 md:-mt-14 md:px-8">
        <ul className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {ROLE_PERSONAS.map((p) => {
            const steps = stepsForPersona(p.id);
            const stages = stagesForPersona(p.id);
            const slug = roleSlug(p.id);
            const mine = remembered === slug;
            return (
              <li key={p.id}>
                <button
                  type="button"
                  onClick={() => {
                    writeStore(KEYS.role, slug);
                    go(`role-${slug}`);
                  }}
                  className="group flex h-full w-full flex-col rounded-2xl border border-line bg-white p-4 text-left shadow-[0_2px_6px_rgba(46,33,72,0.06)] transition-[border-color,box-shadow,transform] duration-200 hover:-translate-y-0.5 hover:border-brand/40 hover:shadow-[0_14px_30px_rgba(46,33,72,0.12)] md:p-5"
                >
                  <span className="flex items-start gap-3">
                    <RoleBadge role={p.id} size={40} you={mine} />
                    <span className="min-w-0 flex-1">
                      <span className="flex flex-wrap items-center gap-x-2">
                        <span className="text-[18px] font-semibold text-plum group-hover:text-brand">{p.id}</span>
                        {mine && <span className="rounded-full bg-gold px-2 text-[12px] font-semibold text-ink">Your role</span>}
                      </span>
                      <span className="mt-0.5 block text-[14px] leading-snug text-muted">{p.desc}</span>
                    </span>
                    <Icon name="chevron-right" size={20} className="mt-2 shrink-0 text-muted transition-transform duration-200 group-hover:translate-x-0.5 group-hover:text-brand" />
                  </span>
                  <span className="mt-auto block pt-4">
                    <JourneyBar active={new Set(stages)} />
                    <span className="mt-2 block text-[13px] font-medium tabular-nums text-ink">
                      {steps.length} {steps.length === 1 ? 'step' : 'steps'} in {stages.length} {stages.length === 1 ? 'stage' : 'stages'}
                    </span>
                  </span>
                </button>
              </li>
            );
          })}
          <li className="sm:col-span-2 lg:col-span-2">
            <button type="button" onClick={() => go('journey')} className="group flex h-full w-full items-center gap-4 rounded-2xl bg-lilac p-4 text-left transition-colors duration-200 hover:bg-[#e6ddf3] md:p-5">
              <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-brand text-white">
                <Icon name="journey" size={22} />
              </span>
              <span className="min-w-0 flex-1">
                <span className="block text-[18px] font-semibold text-plum">Leadership or process owner</span>
                <span className="mt-0.5 block text-[14px] leading-snug text-muted">See all 12 stages and everyone who acts in them.</span>
                <span className="mt-3 block max-w-md">
                  <JourneyBar active={new Set(['L', 'S', 'C', 'E', 'A', 'P', 'B', 'M', 'X', 'Q', 'H', 'Z'])} />
                </span>
              </span>
              <Icon name="chevron-right" size={20} className="shrink-0 text-brand transition-transform duration-200 group-hover:translate-x-0.5" />
            </button>
          </li>
        </ul>
        <p className="mt-4 text-[13px] text-muted">Each colour bar shows the 12 stages from lead to closure. Coloured segments are where that role acts.</p>
      </div>
    </div>
  );
}
