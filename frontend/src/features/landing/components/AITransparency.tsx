import { SectionHeading } from './SectionHeading';

const aiNotes = [
  {
    id: 'evidence-mode',
    label: 'Evidence Mode',
    text: 'Retrieves academic sources and displays source cards and available evidence. Evidence-backed narrative generation requires optional local AI.',
  },
  {
    id: 'general-mode',
    label: 'General Mode',
    text: 'Provides optional AI-generated suggestions for brainstorming and explanations. These are not verified academic evidence.',
  },
  {
    id: 'ai-availability',
    label: 'AI availability',
    text: 'AI-dependent responses require a locally configured and running Ollama runtime. The rest of the workspace continues to work without it.',
  },
];

export function AITransparency() {
  return (
    <section
      id="ai"
      aria-labelledby="ai-heading"
      className="scroll-mt-24 bg-white py-20 sm:py-24"
    >
      <div className="mx-auto w-full max-w-[1200px] px-5 sm:px-8 lg:px-10">
        <SectionHeading
          id="ai-heading"
          eyebrow="AI assistance"
          title="AI assistance with clear boundaries."
          description="Use AI as an optional aid for research questions, explanations and ideas, while keeping retrieved sources separate from generated suggestions."
        />

        <div className="mt-12 grid gap-8 md:grid-cols-3">
          {aiNotes.map((note) => (
            <article key={note.id} className="border-t border-[#DCE4F0] pt-5">
              <h3 className="text-lg font-semibold tracking-[-0.015em] text-[#172033]">
                {note.label}
              </h3>
              <p className="mt-2.5 text-[14px] leading-relaxed text-[#566277]">{note.text}</p>
            </article>
          ))}
        </div>
      </div>
    </section>
  );
}
