import { useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, ChevronDown, MessageCircleQuestion } from 'lucide-react';
import { FAQ_ITEMS } from '../content';
import { Reveal } from './Reveal';
import { SectionHeading } from './SectionHeading';

export function FAQSection() {
  const [openIndex, setOpenIndex] = useState<number | null>(0);

  return (
    <section
      id="faq"
      aria-labelledby="faq-heading"
      className="scroll-mt-24 border-y border-[#E5EAF2] bg-[#F6F8FC] py-20 sm:py-24"
    >
      <div className="mx-auto grid w-full max-w-[1200px] gap-10 px-5 sm:px-8 lg:grid-cols-[0.72fr_1.28fr] lg:gap-14 lg:px-10">
        <Reveal className="lg:sticky lg:top-28 lg:self-start">
          <div>
            <SectionHeading
              id="faq-heading"
              eyebrow="FAQ"
              title="Straight answers before you begin."
              description="What AWORK.RE is, how it handles sources and AI, and what you should know about guest data, citations, and limits."
            />

            <div className="mt-7 rounded-2xl border border-[#D3DFF2] bg-white p-5">
              <div className="flex items-center gap-2.5">
                <span className="flex h-9 w-9 items-center justify-center rounded-lg bg-[#EDF3FF] text-[#3867F5]">
                  <MessageCircleQuestion className="h-4.5 w-4.5" aria-hidden="true" />
                </span>
                <p className="text-sm font-semibold text-[#172033]">A useful habit</p>
              </div>
              <p className="mt-3 text-[13px] leading-relaxed text-[#475467]">
                Take labels like <span className="font-medium text-[#172033]">unavailable</span>,{' '}
                <span className="font-medium text-[#172033]">insufficient evidence</span>, and{' '}
                <span className="font-medium text-[#172033]">metadata-derived</span> seriously. They
                tell you what still needs checking.
              </p>
              <Link
                to="/dashboard"
                className="mt-4 inline-flex min-h-10 items-center gap-1.5 text-[13px] font-semibold text-[#2F5AD9] transition-colors hover:text-[#1F44B6]"
              >
                Open Workspace
                <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
              </Link>
            </div>
          </div>
        </Reveal>

        <Reveal delay={60}>
          <div className="divide-y divide-[#E5EAF2] overflow-hidden rounded-2xl border border-[#DCE4F0] bg-white shadow-[0_18px_46px_-40px_rgba(16,27,53,0.42)]">
            {FAQ_ITEMS.map((item, index) => {
              const isOpen = openIndex === index;
              const questionId = `faq-question-${index}`;
              const answerId = `faq-answer-${index}`;

              return (
                <div key={item.question}>
                  <h3>
                    <button
                      id={questionId}
                      type="button"
                      aria-expanded={isOpen}
                      aria-controls={answerId}
                      onClick={() => setOpenIndex(isOpen ? null : index)}
                      className="flex min-h-[64px] w-full items-center justify-between gap-4 px-5 py-4 text-left transition-colors hover:bg-[#FAFBFE] sm:px-6"
                    >
                      <span className="text-[14.5px] font-semibold leading-snug tracking-[-0.005em] text-[#172033] sm:text-[15px]">
                        {item.question}
                      </span>
                      <span
                        className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-full border border-[#DCE4F0] bg-[#F8FAFD] text-[#475467] transition-transform duration-200 ${
                          isOpen ? 'rotate-180' : ''
                        }`}
                        aria-hidden="true"
                      >
                        <ChevronDown className="h-4 w-4" />
                      </span>
                    </button>
                  </h3>
                  <div
                    id={answerId}
                    role="region"
                    aria-labelledby={questionId}
                    hidden={!isOpen}
                    className="px-5 pb-5 text-[13.5px] leading-[1.72] text-[#566277] sm:px-6 sm:pr-14"
                  >
                    {item.answer}
                  </div>
                </div>
              );
            })}
          </div>
        </Reveal>
      </div>
    </section>
  );
}
