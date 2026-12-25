import { BookOpenCheck, Eye, Layers, Link2, Scale, ShieldCheck } from 'lucide-react';
import { INTEGRITY_PRINCIPLES } from '../content';
import { SectionHeading } from './SectionHeading';

const INTEGRITY_ICONS = [Link2, Eye, Layers, ShieldCheck, Scale, BookOpenCheck];

export function IntegritySection() {
  return (
    <section
      id="integrity"
      aria-labelledby="integrity-heading"
      className="border-b border-[#E5EAF2] bg-white py-16 sm:py-20 lg:py-24"
    >
      <div className="mx-auto w-full max-w-[1240px] px-5 sm:px-8 lg:px-10">
        <div className="grid gap-10 lg:grid-cols-[0.82fr_1.18fr] lg:items-start">
          <div>
            <SectionHeading
              id="integrity-heading"
              eyebrow="Research integrity"
              title="Responsible research intelligence."
              description="Evidence traceability and transparent limitations are part of the product, not a footnote. AWORK.RE is an early-stage aid that expects human verification."
            />
            <div className="mt-6 rounded-2xl border border-[#DCE4F0] bg-[#F6F8FC] p-5">
              <p className="text-[13px] leading-relaxed text-[#475467]">
                No fabricated references. No guaranteed novelty. No claim that a missing topic means
                research does not exist. Read every candidate gap against its supporting excerpts
                and the wider literature before relying on it.
              </p>
            </div>
          </div>

          <div className="grid gap-3 sm:grid-cols-2">
            {INTEGRITY_PRINCIPLES.map((principle, index) => {
              const Icon = INTEGRITY_ICONS[index];
              return (
                <article
                  key={principle.title}
                  className="rounded-2xl border border-[#E5EAF2] bg-[#FAFBFE] p-5"
                >
                  <span className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-[#DCE4F0] bg-white text-[#2F5AD9]">
                    <Icon className="h-[17px] w-[17px]" aria-hidden="true" />
                  </span>
                  <h3 className="mt-3 text-[14.5px] font-semibold leading-snug text-[#101B35]">
                    {principle.title}
                  </h3>
                  <p className="mt-1.5 text-[13px] leading-relaxed text-[#566277]">
                    {principle.description}
                  </p>
                </article>
              );
            })}
          </div>
        </div>
      </div>
    </section>
  );
}
