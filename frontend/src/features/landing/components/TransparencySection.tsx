import {
  AlertTriangle,
  ArrowDown,
  CheckCircle2,
  Eye,
  FileSearch,
  Layers,
  Link2,
  Scale,
  ShieldCheck,
} from 'lucide-react';
import { EVIDENCE_FLOW, TRANSPARENCY_PRINCIPLES } from '../content';
import { SectionHeading } from './SectionHeading';

const PRINCIPLE_ICONS = [
  ShieldCheck,
  Link2,
  Layers,
  Scale,
  FileSearch,
  Eye,
  CheckCircle2,
];

export function TransparencySection() {
  return (
    <section
      id="approach"
      aria-labelledby="approach-heading"
      className="relative overflow-hidden border-b border-white/10 bg-[#0F1B33] py-16 sm:py-20 lg:py-24"
    >
      <div
        className="pointer-events-none absolute inset-x-0 top-0 h-[340px] bg-[radial-gradient(ellipse_at_50%_0%,rgba(92,131,255,0.2),transparent_70%)]"
        aria-hidden="true"
      />
      <div className="relative mx-auto w-full max-w-[1240px] px-5 sm:px-8 lg:px-10">
        <SectionHeading
          id="approach-heading"
          eyebrow="Transparency and evidence integrity"
          tone="dark"
          title="Research intelligence you can inspect, not just accept."
          description="AWORK.RE is designed so that every claim can be traced back to a retrieved record. It separates what authors wrote, what the system observed and what is only a candidate direction."
        />

        <div className="mt-10 grid gap-8 lg:grid-cols-[1.1fr_0.9fr] lg:items-start">
          <ul className="grid gap-3 sm:grid-cols-2">
            {TRANSPARENCY_PRINCIPLES.map((principle, index) => {
              const Icon = PRINCIPLE_ICONS[index];
              const spanWide = index === TRANSPARENCY_PRINCIPLES.length - 1;
              return (
                <li
                  key={principle.title}
                  className={`rounded-2xl border border-white/10 bg-white/[0.045] p-4 sm:p-5 ${
                    spanWide ? 'sm:col-span-2' : ''
                  }`}
                >
                  <div className="flex items-start gap-3">
                    <span className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-white/10 bg-white/[0.06] text-[#9DB7FF]">
                      <Icon className="h-4 w-4" aria-hidden="true" />
                    </span>
                    <div className="min-w-0">
                      <h3 className="text-[14px] font-semibold leading-snug text-white">
                        {principle.title}
                      </h3>
                      <p className="mt-1.5 text-[13px] leading-relaxed text-[#C7D2E4]">
                        {principle.description}
                      </p>
                    </div>
                  </div>
                </li>
              );
            })}
          </ul>

          <div className="space-y-4">
            <div className="rounded-2xl border border-white/10 bg-[#0B1427] p-5 sm:p-6">
              <div className="flex items-center justify-between gap-3">
                <h3 className="text-sm font-semibold text-white">Evidence provenance flow</h3>
                <span className="rounded-md border border-white/10 bg-white/[0.06] px-2 py-0.5 text-[10px] font-medium uppercase tracking-[0.12em] text-[#9DB7FF]">
                  Illustrative structure
                </span>
              </div>
              <ol className="mt-4 space-y-2">
                {EVIDENCE_FLOW.map((item, index) => (
                  <li key={item.step}>
                    <div className="flex items-start gap-3 rounded-xl border border-white/10 bg-white/[0.035] px-3.5 py-3">
                      <span className="mt-0.5 inline-flex h-6 w-6 shrink-0 items-center justify-center rounded-md bg-[#3867F5] text-[10px] font-bold tabular-nums text-white">
                        {item.step}
                      </span>
                      <div className="min-w-0">
                        <p className="text-[13px] font-semibold leading-snug text-white">
                          {item.title}
                        </p>
                        <p className="mt-0.5 text-[12px] leading-relaxed text-[#B9C6DB]">
                          {item.description}
                        </p>
                      </div>
                    </div>
                    {index < EVIDENCE_FLOW.length - 1 && (
                      <div className="flex justify-center py-0.5" aria-hidden="true">
                        <ArrowDown className="h-3.5 w-3.5 text-[#6F8BD6]" />
                      </div>
                    )}
                  </li>
                ))}
              </ol>
              <p className="mt-3 text-[11px] leading-relaxed text-[#9FB0C9]">
                Illustrative provenance structure only. It shows how evidence is carried through an
                analysis; it is not a finding or a reference from a real paper.
              </p>
            </div>

            <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-1">
              <div className="rounded-2xl border border-[#F5C26B]/25 bg-[#F5C26B]/10 p-4">
                <p className="flex items-center gap-2 text-[12px] font-semibold uppercase tracking-[0.12em] text-[#FFD58F]">
                  <AlertTriangle className="h-3.5 w-3.5" aria-hidden="true" />
                  Corpus scope
                </p>
                <p className="mt-1.5 text-[13px] leading-relaxed text-[#F4E3C5]">
                  A missing topic in retrieved results does not prove that research does not exist
                  globally. Absence from a bounded corpus is never treated as proof of absence.
                </p>
              </div>
              <div className="rounded-2xl border border-white/10 bg-white/[0.045] p-4">
                <p className="flex items-center gap-2 text-[12px] font-semibold uppercase tracking-[0.12em] text-[#9DB7FF]">
                  <FileSearch className="h-3.5 w-3.5" aria-hidden="true" />
                  Access honesty
                </p>
                <p className="mt-1.5 text-[13px] leading-relaxed text-[#C7D2E4]">
                  AWORK.RE never claims full-text analysis when only metadata or an abstract was
                  available. Paywalled content is not bypassed, and metadata-only papers do not
                  produce excerpt-based findings.
                </p>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
