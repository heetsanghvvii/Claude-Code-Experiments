import Icon from '../components/Icons';
import { ROLE_PERSONAS, roleSlug, stagesForPersona, stepsForPersona } from '../data/selectors';
import { go, KEYS, readStore, writeStore } from '../lib';

const HOW = ['Pick your role', 'Tap a step to see who hands work to you', 'Or walk through your steps one at a time'];

export default function Start() {
  const remembered = readStore(KEYS.role);
  return (
    <div className="mx-auto max-w-[960px] px-4 pt-7 md:px-8 md:pt-12">
      <h1 className="text-balance text-[30px] font-bold leading-[1.1] tracking-[-0.02em] text-navy md:text-[42px]">What is your role?</h1>
      <p className="mt-2.5 max-w-[56ch] text-[17px] leading-relaxed text-muted">Pick your role to see your part of a PaintCraft site, from lead to closure.</p>

      <ol className="mt-5 flex flex-col gap-2 text-[15px] text-ink sm:flex-row sm:gap-6">
        {HOW.map((h, i) => (
          <li key={h} className="flex items-center gap-2.5">
            <span aria-hidden className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-teal/10 text-[13px] font-bold text-teal">
              {i + 1}
            </span>
            {h}
          </li>
        ))}
      </ol>

      <ul className="mt-7 grid overflow-hidden rounded-2xl border border-line md:grid-cols-2">
        {ROLE_PERSONAS.map((p) => {
          const n = stepsForPersona(p.id).length;
          const st = stagesForPersona(p.id).length;
          const slug = roleSlug(p.id);
          const mine = remembered === slug;
          return (
            <li key={p.id} className="border-b border-line md:odd:border-r">
              <button
                type="button"
                onClick={() => {
                  writeStore(KEYS.role, slug);
                  go(`role-${slug}`);
                }}
                className="group flex min-h-[76px] w-full items-center gap-4 bg-white px-4 py-3.5 text-left transition-colors duration-150 hover:bg-paper active:bg-paper md:px-5"
              >
                <span className="min-w-0 flex-1">
                  <span className="flex flex-wrap items-baseline gap-x-2">
                    <span className="text-[18px] font-bold text-navy group-hover:text-teal">{p.id}</span>
                    {mine && <span className="rounded-full bg-teal/10 px-2 text-[13px] font-semibold text-teal">Your role</span>}
                  </span>
                  <span className="mt-0.5 block text-[15px] leading-snug text-muted">{p.desc}</span>
                  <span className="mt-1 block text-[13px] font-semibold tabular-nums text-ink">
                    {n} {n === 1 ? 'step' : 'steps'} in {st} {st === 1 ? 'stage' : 'stages'}
                  </span>
                </span>
                <Icon name="chevron-right" size={20} className="shrink-0 text-muted transition-transform duration-150 group-hover:translate-x-0.5 group-hover:text-teal" />
              </button>
            </li>
          );
        })}
        <li className="bg-navy md:col-span-2">
          <button type="button" onClick={() => go('journey')} className="group flex min-h-[76px] w-full items-center gap-4 px-4 py-3.5 text-left text-white transition-colors duration-150 hover:bg-[#0f2946] md:px-5">
            <span className="min-w-0 flex-1">
              <span className="block text-[18px] font-bold">Leadership or process owner</span>
              <span className="mt-0.5 block text-[15px] leading-snug text-white/80">See all 12 stages and everyone who acts in them.</span>
            </span>
            <Icon name="chevron-right" size={20} className="shrink-0 text-white/80 transition-transform duration-150 group-hover:translate-x-0.5" />
          </button>
        </li>
      </ul>
    </div>
  );
}
