import { useState } from 'react';
import { ChevronDown } from 'lucide-react';
import { FAQ_ITEMS } from '../content';

export function FAQSection() {
  const [openIndex, setOpenIndex] = useState<number>(0);

  return (
    <section
      id="faq"
      aria-labelledby="faq-heading"
      className="border-b border-[#E5EAF2] bg-white py-16 sm:py-20"
    >
      <div className="mx-auto w-full max-w-[900px] px-5 sm:px-8 lg:px-10">
        <p className="text-[11px] font-semibold uppercase tracking-[0.18em] text-[#2F5AD9]">
          Frequently asked questions
        </p>
        <h2
          id="faq-heading"
          className="mt-3 text-[clamp(1.75rem,3.2vw,2.4rem)] font-semibold tracking-[-0.035em] text-[#101B35]"
        >
          What to know before you rely on a finding.
        </h2>

        <div className="mt-8 divide-y divide-[#E5EAF2] rounded-xl border border-[#E5EAF2] bg-[#FAFBFE]">
          {FAQ_ITEMS.map((item, index) => {
            const isOpen = openIndex === index;
            const panelId = `faq-panel-${index}`;
            const buttonId = `faq-button-${index}`;
            return (
              <div key={item.question} className="px-5">
                <h3>
                  <button
                    id={buttonId}
                    type="button"
                    aria-expanded={isOpen}
                    aria-controls={panelId}
                    onClick={() => setOpenIndex(isOpen ? -1 : index)}
                    className="flex w-full items-center justify-between gap-4 py-4 text-left text-[15px] font-semibold text-[#101B35]"
                  >
                    <span>{item.question}</span>
                    <ChevronDown
                      className={`h-4 w-4 shrink-0 text-[#566277] transition-transform ${
                        isOpen ? 'rotate-180' : ''
                      }`}
                      aria-hidden="true"
                    />
                  </button>
                </h3>
                {isOpen && (
                  <div
                    id={panelId}
                    role="region"
                    aria-labelledby={buttonId}
                    className="pb-4 text-sm leading-relaxed text-[#475467]"
                  >
                    {item.answer}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
}
