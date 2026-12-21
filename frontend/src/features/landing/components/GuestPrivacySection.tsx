import { GUEST_FACTS } from '../content';

export function GuestPrivacySection() {
  return (
    <section
      id="privacy"
      aria-labelledby="privacy-heading"
      className="scroll-mt-24 border-y border-[#E5EAF2] bg-[#F6F8FC] py-20 sm:py-24"
    >
      <div className="mx-auto w-full max-w-[1200px] px-5 sm:px-8 lg:px-10">
        <div className="max-w-3xl">
          <p className="text-[11px] font-semibold uppercase tracking-[0.18em] text-[#2F5AD9]">
            Guest access &amp; privacy
          </p>
          <h2
            id="privacy-heading"
            className="mt-4 text-balance text-3xl font-semibold leading-[1.1] tracking-[-0.035em] text-[#101B35] sm:text-4xl lg:text-[2.65rem]"
          >
            Start researching without mandatory registration.
          </h2>
          <p className="mt-4 max-w-2xl text-base leading-relaxed text-[#566277] sm:text-[17px]">
            Guest-first access keeps the workspace immediately usable. Here is where your data lives
            and what reset actually does.
          </p>
        </div>

        <div className="mt-12 grid gap-10 lg:grid-cols-[1.1fr_0.9fr] lg:gap-14">
          <ul className="divide-y divide-[#E5EAF2] border-y border-[#E5EAF2]">
            {GUEST_FACTS.map((fact) => (
              <li key={fact.label} className="grid gap-1.5 py-5 sm:grid-cols-[0.34fr_0.66fr] sm:gap-6">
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
              What reset clears, and when
            </h3>
            <p className="mt-3 text-[13.5px] leading-relaxed text-[#566277]">
              Reset Guest Workspace requires confirmation. When the backend is reachable, it deletes
              backend records for the active identity, clears local workspace data (IndexedDB stores
              and workspace localStorage keys, keeping your theme preference) and rotates the guest
              identity.
            </p>
            <p className="mt-3 text-[13.5px] leading-relaxed text-[#566277]">
              If the backend is unreachable, local reset still completes and the interface reports
              that backend records could not be cleared.
            </p>
            <p className="mt-4 border-t border-[#DCE4F0] pt-4 text-xs leading-relaxed text-[#566277]">
              Guest mode does not guarantee cross-device synchronization or absolute anonymity.
              Treat it as a convenient working space rather than secure or anonymous storage.
            </p>
          </div>
        </div>
      </div>
    </section>
  );
}
