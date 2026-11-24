import { StageLetter } from '../components/Bits';
import Icon, { type IconName } from '../components/Icons';
import { goMySteps } from '../components/TopBar';
import glossary from '../data/glossary.json';
import { data, stageByKey } from '../data/selectors';
import { go } from '../lib';

const WAYS: { icon: IconName; title: string; text: string; action: string; run: () => void }[] = [
  { icon: 'roles', title: 'My steps', text: 'Only your steps, in the order a site moves. Tap one to see who hands work to you and who you hand it to.', action: 'Open my steps', run: goMySteps },
  { icon: 'walk', title: 'Walk through', text: 'On your role page, switch to Walk through to go one step at a time. Swipe or use the arrow keys.', action: 'Pick a role', run: () => go('start') },
  { icon: 'journey', title: 'Journey', text: 'All 12 stages on one line. Tap a stage to see everyone who acts in it, or press Play.', action: 'Open the journey', run: () => go('journey') },
];

export default function HowToRead() {
  return (
    <div>
      <section className="hero-band text-white">
        <div className="mx-auto max-w-[960px] px-4 pb-16 pt-8 md:px-8 md:pb-20 md:pt-12">
          <h1 className="text-balance text-[30px] font-semibold leading-[1.1] tracking-[-0.02em] md:text-[44px]">How to use this guide</h1>
          <p className="mt-2 max-w-[56ch] text-[17px] leading-relaxed text-white/80">One PaintCraft site, from lead to closure, seen from each role.</p>
        </div>
      </section>
      <div className="mx-auto -mt-10 max-w-[960px] px-4 md:px-8">
      <ul className="grid gap-3 md:grid-cols-3">
        {WAYS.map((w) => (
          <li key={w.title} className="flex flex-col rounded-2xl bg-white p-5 shadow-[0_8px_24px_rgba(46,33,72,0.10)] ring-1 ring-line">
            <span className="flex items-center gap-2.5 text-[18px] font-semibold text-plum">
              <span className="flex h-9 w-9 items-center justify-center rounded-lg bg-brand/10 text-brand">
                <Icon name={w.icon} size={20} />
              </span>
              {w.title}
            </span>
            <p className="mt-2 flex-1 text-[15px] leading-relaxed text-ink">{w.text}</p>
            <button type="button" onClick={w.run} className="tap mt-3 flex items-center gap-1 self-start rounded-lg text-[15px] font-semibold text-brand hover:underline">
              {w.action} <Icon name="chevron-right" size={16} />
            </button>
          </li>
        ))}
      </ul>

      <section className="mt-12" aria-labelledby="stages">
        <h2 id="stages" className="mb-1 text-[22px] font-semibold text-plum md:text-[26px]">
          The 12 stages
        </h2>
        <p className="mb-4 text-[15px] text-muted">Each stage ends when its finish line is met. Tap a stage to open it in the journey.</p>
        <ol className="divide-y divide-line overflow-hidden rounded-2xl border border-line">
          {data.journeyOrder.map((k) => {
            const st = stageByKey(k);
            return (
              <li key={k}>
                <button type="button" onClick={() => go('journey', { stage: k })} className="group flex min-h-[64px] w-full items-center gap-4 px-4 py-3 text-left transition-colors duration-150 hover:bg-paper">
                  <StageLetter k={k} size={32} />
                  <span className="min-w-0 flex-1">
                    <span className="block text-[16px] font-semibold text-plum group-hover:text-brand">{st.name}</span>
                    <span className="block text-[14px] leading-snug text-muted">Done when: {st.done}</span>
                  </span>
                  <Icon name="chevron-right" size={18} className="shrink-0 text-muted" />
                </button>
              </li>
            );
          })}
        </ol>
      </section>

      <section className="mt-12" aria-labelledby="words">
        <h2 id="words" className="mb-4 text-[22px] font-semibold text-plum md:text-[26px]">
          Words used
        </h2>
        <dl className="grid gap-x-8 sm:grid-cols-2">
          {glossary.terms.map((g) => (
            <div key={g.term} className="flex gap-4 border-b border-line py-3">
              <dt className="w-24 shrink-0 text-[15px] font-semibold text-plum">{g.term}</dt>
              <dd className="text-[15px] leading-snug text-ink">{g.def}</dd>
            </div>
          ))}
        </dl>
      </section>
      </div>
    </div>
  );
}
