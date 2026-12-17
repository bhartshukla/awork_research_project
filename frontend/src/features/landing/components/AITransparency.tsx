import { AlertTriangle, Bot, CheckCircle2, ShieldCheck } from 'lucide-react';
import { EvidencePreview, GeneralAiPreview } from './WorkspacePreviews';
import { Reveal } from './Reveal';
import { SectionHeading } from './SectionHeading';

const evidencePoints = [
  'Retrieves sources from configured academic providers for the question.',
  'Shows source cards, metadata, and evidence excerpts when those are available.',
  'Maps claims to evidence when it can — and returns an explicit insufficient-evidence response when support is thin.',
  'If local AI is unavailable, it says so and may still show retrieved sources. That is a local AI limitation, not a failed source retrieval.',
];

const generalPoints = [
  'Useful for optional brainstorming, explanations, and outline ideas.',
  'Replies are AI-generated suggestions — not verified evidence and not a citable source.',
  'Output can be incomplete, out of date, or wrong; check it against retrieved or original material.',
  'If local AI is not running, the assistant reports that local AI is unavailable while the rest of the workspace continues to work.',
];

export function AITransparency() {
  return (
    <section
      id="ai"
      aria-labelledby="ai-heading"
      className="scroll-mt-24 border-y border-[#E5EAF2] bg-[#F6F8FC] py-20 sm:py-24"
    >
      <div className="mx-auto w-full max-w-[1200px] px-5 sm:px-8 lg:px-10">
        <Reveal>
          <SectionHeading
            id="ai-heading"
            eyebrow="AI transparency"
            title="AI is optional. Transparency is not."
            description="AWORK.RE can use an Ollama runtime running on your own machine for AI-assisted features. It is not bundled, not required for the rest of the workspace, and may be unavailable depending on your local setup. No paid AI API is required."
            align="center"
            className="mx-auto"
          />
        </Reveal>

        <div className="mt-12 grid gap-5 lg:grid-cols-2">
          <Reveal>
            <article className="flex h-full flex-col rounded-2xl border border-[#D3DFF2] bg-white p-5 shadow-[0_18px_46px_-38px_rgba(16,27,53,0.42)] sm:p-6">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div className="flex items-start gap-3">
                  <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#101B35] text-[#9BB5FF]">
                    <ShieldCheck className="h-5 w-5" aria-hidden="true" />
                  </span>
                  <div>
                    <p className="text-[10px] font-semibold uppercase tracking-[0.16em] text-[#2F5AD9]">
                      Source-first assistant
                    </p>
                    <h3 className="mt-1 text-xl font-semibold tracking-[-0.02em] text-[#172033]">
                      Evidence Mode
                    </h3>
                  </div>
                </div>
                <span className="rounded-full border border-[#C9D8FF] bg-[#EDF3FF] px-2.5 py-1 text-[10px] font-semibold text-[#2447B8]">
                  Optional local AI
                </span>
              </div>

              <p className="mt-4 text-sm leading-relaxed text-[#475467]">
                Choose Evidence Mode when you want the assistant to work outward from retrieved
                sources. It is designed to show what was found, what can be supported, and where
                support stops.
              </p>

              <ul className="mt-4 space-y-2.5">
                {evidencePoints.map((point) => (
                  <li key={point} className="flex items-start gap-2.5 text-[13px] leading-relaxed text-[#475467]">
                    <CheckCircle2 className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#2F6B4F]" aria-hidden="true" />
                    <span>{point}</span>
                  </li>
                ))}
              </ul>

              <div className="mt-4 rounded-xl border border-[#E5EAF2] bg-[#FAFBFE] p-3.5 text-xs leading-relaxed text-[#566277]">
                <span className="font-semibold text-[#344054]">Without local AI:</span> Evidence
                Mode can still show retrieved source cards and an insufficient-evidence response.
                Producing an evidence-backed narrative answer requires optional local AI; when it is
                unavailable, the interface reports that limit rather than treating source retrieval
                as failed.
              </div>

              <div className="mt-5">
                <EvidencePreview />
              </div>
            </article>
          </Reveal>

          <Reveal delay={70}>
            <article className="flex h-full flex-col rounded-2xl border border-[#E5EAF2] bg-white p-5 shadow-[0_18px_46px_-38px_rgba(16,27,53,0.42)] sm:p-6">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div className="flex items-start gap-3">
                  <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#EDF3FF] text-[#3867F5]">
                    <Bot className="h-5 w-5" aria-hidden="true" />
                  </span>
                  <div>
                    <p className="text-[10px] font-semibold uppercase tracking-[0.16em] text-[#566277]">
                      Thinking aid, not a source
                    </p>
                    <h3 className="mt-1 text-xl font-semibold tracking-[-0.02em] text-[#172033]">
                      General Mode
                    </h3>
                  </div>
                </div>
                <span className="rounded-full border border-[#F0DFB8] bg-[#FFF8E9] px-2.5 py-1 text-[10px] font-semibold text-[#765212]">
                  AI-generated suggestions
                </span>
              </div>

              <p className="mt-4 text-sm leading-relaxed text-[#475467]">
                General Mode is the optional free-form assistant for explanations, brainstorming, and
                draft ideas. It can use attached context, but its reply is not an evidence-backed
                research answer.
              </p>

              <ul className="mt-4 space-y-2.5">
                {generalPoints.map((point) => (
                  <li key={point} className="flex items-start gap-2.5 text-[13px] leading-relaxed text-[#475467]">
                    <AlertTriangle className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#8A651C]" aria-hidden="true" />
                    <span>{point}</span>
                  </li>
                ))}
              </ul>

              <div className="mt-4 rounded-xl border border-[#E5EAF2] bg-[#FAFBFE] p-3.5 text-xs leading-relaxed text-[#566277]">
                <span className="font-semibold text-[#344054]">How replies are labelled:</span>{' '}
                General Mode replies are AI-generated suggestions, not verified evidence. When local
                AI is unavailable, the interface shows a Local AI Unavailable message instead of a
                generated reply.
              </div>

              <div className="mt-5">
                <GeneralAiPreview />
              </div>
            </article>
          </Reveal>
        </div>

        <Reveal>
          <div className="mt-6 grid gap-5 rounded-2xl border border-[#DCE4F0] bg-white p-6 lg:grid-cols-[1.05fr_0.95fr] sm:p-7">
            <div>
              <p className="text-[10px] font-semibold uppercase tracking-[0.16em] text-[#2F5AD9]">
                How to read AI output
              </p>
              <h3 className="mt-2 text-2xl font-semibold tracking-[-0.025em] text-[#172033]">
                What still works without local AI — and what needs it.
              </h3>
              <p className="mt-3 text-sm leading-relaxed text-[#566277]">
                The interface separates three different situations: local AI is unavailable,
                evidence is insufficient, or a reply is an AI-generated suggestion. Knowing which one
                you are looking at tells you what to check next.
              </p>
            </div>

            <div className="grid gap-3 sm:grid-cols-2">
              <div className="rounded-xl border border-[#CDE8D8] bg-[#F3FAF6] p-4">
                <p className="text-[10px] font-semibold uppercase tracking-[0.13em] text-[#1F6B43]">
                  Shown clearly in the interface
                </p>
                <ul className="mt-2.5 space-y-1.5 text-xs leading-relaxed text-[#2F5543]">
                  <li>Local AI Unavailable message</li>
                  <li>Evidence Mode source cards and source actions</li>
                  <li>Insufficient-evidence response with retrieved sources</li>
                  <li>AI suggestion labelling for General Mode</li>
                </ul>
              </div>
              <div className="rounded-xl border border-[#F0DFB8] bg-[#FFFBF3] p-4">
                <p className="text-[10px] font-semibold uppercase tracking-[0.13em] text-[#765212]">
                  Requires local AI
                </p>
                <ul className="mt-2.5 space-y-1.5 text-xs leading-relaxed text-[#66501E]">
                  <li>General Mode generated replies</li>
                  <li>Evidence-backed narrative synthesis</li>
                  <li>AI-assisted paper comparison output</li>
                </ul>
                <p className="mt-2 text-[11px] leading-relaxed text-[#765212]">
                  Without a running local AI runtime, these outputs are not generated.
                </p>
              </div>
            </div>
          </div>
        </Reveal>
      </div>
    </section>
  );
}
