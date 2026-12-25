import { useState } from 'react';
import { ChevronDown } from 'lucide-react';
import { FAQ_ITEMS } from '../content';
import { SectionHeading } from './SectionHeading';

export function FAQSection() {
  const [openIndex, setOpenIndex] = useState<number>(0);

  return (
    <section
      id="faq"
      aria-labelledby="faq-heading"
      className="border-b border-[#E5EAF2] bg-[#F6F8FC] py-16 sm:py-20 lg:py-24"
    >
      <div className="mx-auto w-full max-w-[900px] px-5 sm:px-8 lg:px-10">
        <SectionHeading
          id="faq-heading"
          eyebrow="Frequently asked questions"
          title="What to know before you rely on a finding."
          description="Answers below reflect how this public implementation actually behaves. Expand a question to read the full response."
        />

        <div className="mt-8 divide-y divide-[#E5EAF2] rounded-2xl border border-[#DCE4F0] bg-white">
          {FAQ_ITEMS.map((item, index) => {
            const isOpen = openIndex === index;
            const panelId = `faq-panel-${index}`;
            const buttonId = `faq-button-${index}`;
            return (
              <div key={item.question} className="px-5 sm:px-6">
                <h3>
                  <button
                    id={buttonId}
                    type="button"
                    aria-expanded={isOpen}
                    aria-controls={panelId}
                    onClick={() => setOpenIndex(isOpen ? -1 : index)}
                    className="flex min-h-14 w-full items-center justify-between gap-4 py-4 text-left text-[15px] font-semibold text-[#101B35] transition-colors hover:text-[#2F5AD9]"
                  >
                    <span>{item.question}</span>
                    <ChevronDown
                      className={`h-4 w-4 shrink-0 text-[#566277] transition-transform duration-200 ${
                        isOpen ? 'rotate-180' : ''
                      }`}
                      aria-hidden="true"
                    />
                  </button>
                </h3>
                <div
                  id={panelId}
                  role="region"
                  aria-labelledby={buttonId}
                  hidden={!isOpen}
                  className="pb-5 pr-6 text-[14px] leading-relaxed text-[#475467]"
                >
                  {item.answer}
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
}
