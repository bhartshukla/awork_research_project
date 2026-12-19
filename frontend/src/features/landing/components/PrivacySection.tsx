import { SectionHeading } from './SectionHeading';

const storageFacts = [
  {
    id: 'guest-identity',
    label: 'Guest identity',
    text: 'Current guest access does not require mandatory registration. A guest identity is stored in browser localStorage.',
  },
  {
    id: 'workspace-data',
    label: 'Workspace data',
    text: 'Structured workspace data is stored in IndexedDB in this browser.',
  },
  {
    id: 'backend-mirror',
    label: 'Backend mirror',
    text: 'Successful backend operations can also be mirrored to a backend development store.',
  },
  {
    id: 'export',
    label: 'Workspace export',
    text: 'JSON workspace export is available from Settings. Paper analyses and reports can also be exported as Markdown, and citations as .txt.',
  },
];

export function PrivacySection() {
  return (
    <section
      id="privacy"
      aria-labelledby="privacy-heading"
      className="scroll-mt-24 bg-white py-20 sm:py-24"
    >
      <div className="mx-auto w-full max-w-[1200px] px-5 sm:px-8 lg:px-10">
        <SectionHeading
          id="privacy-heading"
          eyebrow="Guest access & privacy"
          title="Start exploring without creating an account."
          description="Guest mode lets you use the workspace directly. Here is a concise summary of where your data lives and what reset does."
        />

        <div className="mt-12 grid gap-10 lg:grid-cols-[1.1fr_0.9fr] lg:gap-14">
          <ul className="divide-y divide-[#E5EAF2] border-y border-[#E5EAF2]">
            {storageFacts.map((fact) => (
              <li
                key={fact.id}
                className="grid gap-1.5 py-5 sm:grid-cols-[0.32fr_0.68fr] sm:gap-6"
              >
                <h3 className="text-sm font-semibold text-[#172033]">{fact.label}</h3>
                <p className="text-[13.5px] leading-relaxed text-[#566277]">{fact.text}</p>
              </li>
            ))}
          </ul>

          <div className="border-l-2 border-[#101B35] pl-5 sm:pl-6">
            <p className="text-[10px] font-semibold uppercase tracking-[0.16em] text-[#2F5AD9]">
              Reset behaviour
            </p>
            <h3 className="mt-3 text-lg font-semibold tracking-[-0.015em] text-[#172033]">
              What reset clears, and what it does not
            </h3>
            <p className="mt-3 text-[13.5px] leading-relaxed text-[#566277]">
              Reset clears locally stored workspace data and rotates the guest identity. It does
              not purge backend development-store records associated with the previous guest
              identity.
            </p>
            <p className="mt-4 border-t border-[#E5EAF2] pt-4 text-xs leading-relaxed text-[#566277]">
              Guest data is not device-only and does not provide cross-device sync or absolute
              anonymity. Treat guest mode as a convenient working space.
            </p>
          </div>
        </div>
      </div>
    </section>
  );
}
