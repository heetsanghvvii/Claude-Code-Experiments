import { PageTitle, SectionTitle } from '../components/Bits';
import { LegendContent } from '../components/Legend';
import { data } from '../data/selectors';

/**
 * Glossary entries describe each term only as the data uses it.
 * Where the data does not say what a term means, the entry says so (see HANDOFF.md, Open questions).
 */
const GLOSSARY: [string, string][] = [
  ['GBD', 'Field sales role (TSM GBD) who owns the dealer and the conversion. Full form to confirm.'],
  ['SOM', 'Field role named with the TSM (TSM SOM); the dispatcher confirms the TSM SOM owns the site. Full form to confirm.'],
  ['TSM', 'Field sales manager tier; TSM GBDs and TSM SOMs sit here. Full form to confirm.'],
  ['ASM', 'Manager above the TSM who is copied on estimates and payment confirmations. Full form to confirm.'],
  ['FA', 'One of three surveyor types; enters local leads on SAS and joins the pre-site visit. Full form to confirm.'],
  ['CA', 'Customer associate who runs the site after the contractor starts.'],
  ['DS', 'Dedicated surveyor, one of the three surveyor types.'],
  ['TQC', 'Team that does the quality check on site.'],
  ['Pulse 2.0', 'The site app now rolling out; contractors and CAs use it from assignment to closure.'],
  ['SAS', 'App where surveyors get surveys, check in and enter local leads.'],
  ['CRM', 'Customer system that holds surveys, estimates and site records.'],
  ['Opus ID+', "The contractor's Opus ID; when a site reaches it, assurance and scans can link to the site."],
  ['BOM', 'Bill of materials for the site, handed over before work starts.'],
  ['PEP', 'Not defined in the current data. Owner to supply.'],
  ['Incident code', `A coded exception in Srikanth's register; there are ${data.stages.reduce((n, s) => n + s.codes, 0) + data.wcodes} in total, by stage plus cross-cutting.`],
  ['Dispatcher', 'Proposed: a contact center person who calls the field every day, acting in Salesforce.'],
];

export default function HowToRead() {
  return (
    <div className="mx-auto max-w-page px-4 pt-8 md:px-8 md:pt-12">
      <PageTitle eyebrow="Process view" title="How to read this">
        Every card prints its status in words. Colour is only a second signal.
      </PageTitle>

      <div className="mb-12 rounded-2xl border-2 border-[#B7791F] bg-[#FDF4E3] p-6 md:p-8">
        <div className="text-[30px] font-bold leading-tight tracking-[-0.02em] text-[#7A4B00] md:text-[40px]">Yellow is not a gap.</div>
        <p className="mt-2 max-w-3xl text-[17px] leading-snug text-ink">
          Yellow means the step happens, but by phone or WhatsApp, with no record. A gap is always a red tag with its ID, G01 to G26.
        </p>
      </div>

      <section className="mb-12">
        <SectionTitle>The six statuses</SectionTitle>
        <LegendContent large />
      </section>

      <section className="mb-12 grid gap-4 md:grid-cols-3">
        <div className="rounded-xl border border-line p-4">
          <span className="inline-flex rounded border border-gap bg-[#FBEAE8] px-1.5 text-[13px] font-semibold text-[#9E2B20]">G01 to G26</span>
          <p className="mt-2 text-[15px] leading-snug text-ink">A gap: something that goes wrong today. Tap or hover any tag to read the full sentence and its incident code.</p>
        </div>
        <div className="rounded-xl border border-line p-4">
          <span className="inline-flex rounded border border-[#B7791F] bg-[#FDF4E3] px-1.5 text-[13px] font-semibold text-[#7A4B00]">OD01 to OD17</span>
          <p className="mt-2 text-[15px] leading-snug text-ink">An open decision. Tap or hover to see where it stands and who decides.</p>
        </div>
        <div className="rounded-xl border border-line p-4">
          <span className="inline-flex rounded border border-navy/25 px-1.5 text-[13px] font-semibold text-navy">S3</span>
          <p className="mt-2 text-[15px] leading-snug text-ink">
            A step ID: stage letter plus number. Two cards with the same ID are two people in the same step. A dashed purple card is a call the proposed dispatcher would make.
          </p>
        </div>
      </section>

      <section className="mb-12">
        <SectionTitle>Glossary</SectionTitle>
        <dl className="grid gap-x-8 gap-y-3 md:grid-cols-2">
          {GLOSSARY.map(([t, d]) => (
            <div key={t} className="flex gap-3 border-b border-line pb-3">
              <dt className="w-28 shrink-0 text-[15px] font-bold text-navy">{t}</dt>
              <dd className="text-[15px] leading-snug text-ink">{d}</dd>
            </div>
          ))}
        </dl>
      </section>

      <div className="grid gap-10 md:grid-cols-2">
        <section>
          <SectionTitle>Still to confirm</SectionTitle>
          <ul className="space-y-2">
            {data.toConfirm.map((t) => (
              <li key={t} className="flex gap-3 text-[16px] text-ink">
                <span aria-hidden className="mt-[9px] h-2 w-2 shrink-0 rounded-full bg-[#B7791F]" />
                {t}
              </li>
            ))}
          </ul>
        </section>
        <section>
          <SectionTitle>Sources</SectionTitle>
          <ul className="space-y-2">
            {data.meta.source.split('; ').map((s) => (
              <li key={s} className="text-[16px] text-ink">
                {s}
              </li>
            ))}
          </ul>
        </section>
      </div>
    </div>
  );
}
