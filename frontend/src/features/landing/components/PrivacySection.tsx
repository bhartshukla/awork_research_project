import {
  AlertTriangle,
  CheckCircle2,
  Database,
  Download,
  Fingerprint,
  Globe2,
  Info,
  RotateCcw,
} from 'lucide-react';
import { Reveal } from './Reveal';
import { SectionHeading } from './SectionHeading';

const dataCards = [
  {
    title: 'Browser identity & local mirror',
    icon: Fingerprint,
    text: 'On first use, a guest identity is created and stored in localStorage. Structured workspace data is mirrored in IndexedDB in this browser, helping your records remain available if the backend is temporarily unavailable.',
  },
  {
    title: 'Backend & local-dev storage',
    icon: Database,
    text: 'When the backend is available, workspace data is saved through it as well. In local or development setups, a backend development store mirrors records on the server machine. Guest data is therefore not device-only.',
  },
  {
    title: 'What leaves your browser',
    icon: Globe2,
    text: 'Search queries are sent to the configured external academic providers needed to return results. AI features use your configured local AI runtime when enabled. External providers receive the queries you choose to run.',
  },
  {
    title: 'Export when you need a copy',
    icon: Download,
    text: 'Settings supports a JSON workspace export for supported data. Paper Analysis and Research Reports can be exported as Markdown, and generated citations can be exported as .txt.',
  },
];

export function PrivacySection() {
  return (
    <section
      id="privacy"
      aria-labelledby="privacy-heading"
      className="scroll-mt-24 border-y border-[#E5EAF2] bg-[#F6F8FC] py-20 sm:py-24"
    >
      <div className="mx-auto w-full max-w-[1200px] px-5 sm:px-8 lg:px-10">
        <Reveal>
          <SectionHeading
            id="privacy-heading"
            eyebrow="Guest workspace & data transparency"
            title="Your guest workspace, explained plainly."
            description="You can explore AWORK.RE without creating an account. That convenience comes with clear storage rules — including what reset does and does not remove."
            align="center"
            className="mx-auto"
          />
        </Reveal>

        <div className="mt-12 grid gap-5 lg:grid-cols-[1.15fr_0.85fr]">
          <div className="grid gap-4 sm:grid-cols-2">
            {dataCards.map((card, index) => (
              <Reveal key={card.title} delay={index * 45}>
                <article className="h-full rounded-2xl border border-[#DCE4F0] bg-white p-5">
                  <span className="flex h-9 w-9 items-center justify-center rounded-lg bg-[#EDF3FF] text-[#3867F5]">
                    <card.icon className="h-4.5 w-4.5" aria-hidden="true" />
                  </span>
                  <h3 className="mt-4 text-[16px] font-semibold tracking-[-0.01em] text-[#172033]">
                    {card.title}
                  </h3>
                  <p className="mt-2 text-[13px] leading-relaxed text-[#475467]">{card.text}</p>
                </article>
              </Reveal>
            ))}
          </div>

          <Reveal delay={70}>
            <div className="flex h-full flex-col rounded-2xl bg-[#101B35] p-6 text-white sm:p-7">
              <div className="flex items-start justify-between gap-4">
                <div>
                  <p className="text-[10px] font-semibold uppercase tracking-[0.16em] text-[#9BB5FF]">
                    Know before you reset
                  </p>
                  <h3 className="mt-2 text-2xl font-semibold tracking-[-0.025em] text-white">
                    Reset Guest Workspace
                  </h3>
                </div>
                <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-white/10 text-[#9BB5FF]">
                  <RotateCcw className="h-5 w-5" aria-hidden="true" />
                </span>
              </div>

              <p className="mt-3 text-sm leading-relaxed text-[#C9D4E8]">
                Reset lives in Settings and always asks for confirmation first. Canceling leaves your
                current guest identity and workspace untouched.
              </p>

              <div className="mt-5 space-y-3">
                <div className="rounded-xl border border-white/12 bg-white/[0.055] p-4">
                  <div className="flex items-center gap-2">
                    <CheckCircle2 className="h-4 w-4 text-[#8FD3AD]" aria-hidden="true" />
                    <p className="text-xs font-semibold text-white">What it does</p>
                  </div>
                  <p className="mt-1.5 text-xs leading-relaxed text-[#C9D4E8]">
                    Clears locally stored workspace data and local guest session state, then rotates
                    the guest identity. Cleared local data does not reappear after refresh.
                  </p>
                </div>

                <div className="rounded-xl border border-[#6B5A2D] bg-[#2A271C] p-4">
                  <div className="flex items-center gap-2">
                    <AlertTriangle className="h-4 w-4 text-[#F0CE82]" aria-hidden="true" />
                    <p className="text-xs font-semibold text-white">What it does not do</p>
                  </div>
                  <p className="mt-1.5 text-xs leading-relaxed text-[#E7D9B2]">
                    It does not automatically purge backend development-store records associated
                    with the old guest UID. Those records remain on the backend machine under that
                    previous identifier.
                  </p>
                </div>
              </div>

              <div className="mt-auto pt-5">
                <p className="flex items-start gap-2 border-t border-white/12 pt-4 text-[11px] leading-relaxed text-[#B9C6DC]">
                  <Info className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#9BB5FF]" aria-hidden="true" />
                  <span>
                    Guest mode does not provide cross-device sync, absolute anonymity, zero data
                    collection, or fully device-only storage. Treat it as a convenient working space,
                    not a secure anonymous vault.
                  </span>
                </p>
              </div>
            </div>
          </Reveal>
        </div>
      </div>
    </section>
  );
}
