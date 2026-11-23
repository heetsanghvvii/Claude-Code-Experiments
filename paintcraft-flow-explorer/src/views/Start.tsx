import { ROLE_PERSONAS, roleSlug, stepsForPersona } from '../data/selectors';
import { go, KEYS, writeStore } from '../lib';

export default function Start() {
  return (
    <div className="mx-auto max-w-page px-4 pt-8 md:px-8 md:pt-14">
      <h1 className="text-[32px] font-bold leading-[1.1] tracking-[-0.02em] text-navy md:text-[44px]">What is your role?</h1>
      <p className="mt-3 max-w-2xl text-[17px] leading-relaxed text-muted">Pick your role to see your part of a PaintCraft site, from lead to closure.</p>
      <ul className="mt-8 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
        {ROLE_PERSONAS.map((p) => {
          const n = stepsForPersona(p.id).length;
          return (
            <li key={p.id}>
              <button
                type="button"
                onClick={() => {
                  writeStore(KEYS.role, roleSlug(p.id));
                  go(`role-${roleSlug(p.id)}`);
                }}
                className="group flex h-full min-h-[96px] w-full flex-col justify-between rounded-xl border border-line bg-white p-4 text-left transition-colors hover:border-teal hover:shadow-[0_6px_20px_rgba(15,139,141,0.12)]"
              >
                <span>
                  <span className="block text-[19px] font-bold text-navy group-hover:text-teal">{p.id}</span>
                  <span className="mt-1 block text-[15px] leading-snug text-muted">{p.desc}</span>
                </span>
                <span className="mt-3 text-[13px] font-semibold text-teal">
                  {n} {n === 1 ? 'step' : 'steps'}
                </span>
              </button>
            </li>
          );
        })}
        <li>
          <button
            type="button"
            onClick={() => go('overview')}
            className="flex h-full min-h-[96px] w-full flex-col justify-between rounded-xl border border-navy bg-navy p-4 text-left text-white transition-colors hover:bg-[#0f2946]"
          >
            <span>
              <span className="block text-[19px] font-bold">Leadership or process owner</span>
              <span className="mt-1 block text-[15px] leading-snug text-white/80">The whole journey, gaps, decisions and rules.</span>
            </span>
            <span className="mt-3 text-[13px] font-semibold text-[#8FD6D7]">Open the process view</span>
          </button>
        </li>
      </ul>
    </div>
  );
}
