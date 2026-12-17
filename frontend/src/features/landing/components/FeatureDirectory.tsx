import { Link } from 'react-router-dom';
import { ArrowUpRight } from 'lucide-react';
import {
  FEATURE_CATEGORIES,
  FEATURES,
  type FeatureCategoryId,
  type FeatureItem,
  type FeatureStatus,
} from '../content';
import { FeatureMiniPreview } from './FeatureMiniPreview';
import { Reveal } from './Reveal';
import { SectionHeading } from './SectionHeading';

const STATUS_STYLES: Record<FeatureStatus, { badge: string; dot: string }> = {
  available: {
    badge: 'border-[#CDE8D8] bg-[#EFF8F3] text-[#1F6B43]',
    dot: 'bg-[#2F7A55]',
  },
  limited: {
    badge: 'border-[#F0DFB8] bg-[#FFF8E9] text-[#765212]',
    dot: 'bg-[#B47B18]',
  },
  'optional-ai': {
    badge: 'border-[#C9D8FF] bg-[#EDF3FF] text-[#2447B8]',
    dot: 'bg-[#3867F5]',
  },
  metadata: {
    badge: 'border-[#D7E0EC] bg-[#F4F7FB] text-[#3E4C61]',
    dot: 'bg-[#66758B]',
  },
};

const CATEGORY_LABELS: Record<FeatureCategoryId, string> = {
  discover: 'DISCOVER',
  analyze: 'ANALYZE',
  organize: 'ORGANIZE',
  create: 'CREATE',
  intelligence: 'RESEARCH INTELLIGENCE',
};

function FeatureCard({ feature }: { feature: FeatureItem }) {
  const status = STATUS_STYLES[feature.status];

  return (
    <article
      id={feature.id}
      className="flex h-full scroll-mt-28 flex-col rounded-2xl border border-[#E5EAF2] bg-white p-4 shadow-[0_16px_42px_-38px_rgba(16,27,53,0.45)] sm:p-5"
    >
      <div className="mb-4 overflow-hidden rounded-xl">
        <FeatureMiniPreview kind={feature.preview} featureName={feature.name} />
      </div>

      <div className="flex flex-wrap items-center justify-between gap-2">
        <span className="text-[10px] font-semibold uppercase tracking-[0.15em] text-[#566277]">
          {CATEGORY_LABELS[feature.category]}
        </span>
        <span
          className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-[10px] font-semibold leading-snug ${status.badge}`}
        >
          <span className={`h-1.5 w-1.5 shrink-0 rounded-full ${status.dot}`} aria-hidden="true" />
          {feature.statusLabel}
        </span>
      </div>

      <h4 className="mt-3 text-[21px] font-semibold leading-tight tracking-[-0.02em] text-[#172033]">
        {feature.name}
      </h4>
      <p className="mt-2.5 text-[13.5px] leading-relaxed text-[#475467]">{feature.purpose}</p>

      <div className="mt-4 rounded-xl border border-[#E5EAF2] bg-[#F6F8FC] p-3.5">
        <p className="text-[10px] font-semibold uppercase tracking-[0.14em] text-[#566277]">
          Why it helps
        </p>
        <p className="mt-1.5 text-[13px] leading-relaxed text-[#344054]">{feature.value}</p>
      </div>

      <div className="mt-4">
        <p className="text-[10px] font-semibold uppercase tracking-[0.14em] text-[#566277]">
          How you use it
        </p>
        <ol className="mt-2.5 space-y-2">
          {feature.interaction.map((step, index) => (
            <li key={step} className="flex items-start gap-2.5 text-[13px] leading-relaxed text-[#475467]">
              <span className="mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full border border-[#D3DEED] bg-[#F8FAFD] text-[10px] font-semibold text-[#2F5AD9]">
                {index + 1}
              </span>
              <span>{step}</span>
            </li>
          ))}
        </ol>
      </div>

      <div className="mt-4 rounded-xl border border-[#DCE4F0] bg-white p-3.5">
        <p className="text-[10px] font-semibold uppercase tracking-[0.14em] text-[#566277]">
          Realistic example
        </p>
        <p className="mt-1.5 text-[13px] leading-relaxed text-[#475467]">{feature.example}</p>
      </div>

      <div
        className={`mt-3 rounded-xl border p-3.5 ${
          feature.status === 'limited'
            ? 'border-[#EFDFC0] bg-[#FFFBF3]'
            : 'border-[#DCE4F0] bg-[#FAFBFE]'
        }`}
      >
        <p className="text-[10px] font-semibold uppercase tracking-[0.14em] text-[#566277]">
          Availability &amp; limits
        </p>
        <p className="mt-1.5 text-[13px] leading-relaxed text-[#475467]">{feature.availability}</p>
      </div>

      <div className="mt-auto pt-4">
        <Link
          to={feature.route}
          className="inline-flex min-h-10 items-center gap-1.5 rounded-lg text-[13px] font-semibold text-[#2F5AD9] transition-colors hover:text-[#1F44B6]"
          aria-label={`${feature.routeLabel} — ${feature.name}`}
        >
          {feature.routeLabel}
          <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
        </Link>
      </div>
    </article>
  );
}

export function FeatureDirectory() {
  return (
    <section
      id="features"
      aria-labelledby="features-heading"
      className="scroll-mt-24 border-y border-[#E5EAF2] bg-[#F6F8FC] py-20 sm:py-24"
    >
      <div className="mx-auto w-full max-w-[1200px] px-5 sm:px-8 lg:px-10">
        <Reveal>
          <SectionHeading
            id="features-heading"
            eyebrow="Feature directory"
            title="Every core capability, with its limits stated."
            description="This directory lists only features that exist in the workspace today. Each entry explains what it is for, how you use it, a realistic example, and where its limits lie."
          />
          <div className="mt-7 flex flex-wrap gap-2" aria-label="Feature status legend">
            {[
              ['Available', STATUS_STYLES.available],
              ['Available with limits', STATUS_STYLES.limited],
              ['Metadata-based', STATUS_STYLES.metadata],
              ['Optional local AI', STATUS_STYLES['optional-ai']],
            ].map(([label, style]) => (
              <span
                key={label as string}
                className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-[10px] font-semibold ${
                  (style as { badge: string }).badge
                }`}
              >
                <span
                  className={`h-1.5 w-1.5 rounded-full ${(style as { dot: string }).dot}`}
                  aria-hidden="true"
                />
                {label as string}
              </span>
            ))}
          </div>
          <p className="mt-3 text-xs leading-relaxed text-[#566277]">
            Planned or unimplemented modules are not included as available features.
          </p>
        </Reveal>

        <div className="mt-14 space-y-16">
          {FEATURE_CATEGORIES.map((category, categoryIndex) => {
            const features = FEATURES.filter((feature) => feature.category === category.id);
            return (
              <div key={category.id}>
                <Reveal>
                  <div className="mb-6 grid gap-3 lg:grid-cols-[0.7fr_1.3fr] lg:items-end lg:gap-10">
                    <div>
                      <p className="text-[10px] font-semibold uppercase tracking-[0.16em] text-[#2F5AD9]">
                        0{categoryIndex + 1} / {category.label}
                      </p>
                      <h3 className="mt-2 text-balance text-2xl font-semibold leading-tight tracking-[-0.03em] text-[#172033]">
                        {category.title}
                      </h3>
                    </div>
                    <p className="max-w-2xl text-sm leading-relaxed text-[#566277]">
                      {category.description}
                    </p>
                  </div>
                </Reveal>

                <div className="grid gap-5 lg:grid-cols-2">
                  {features.map((feature, index) => (
                    <Reveal key={feature.id} delay={(index % 2) * 50}>
                      <FeatureCard feature={feature} />
                    </Reveal>
                  ))}
                </div>
              </div>
            );
          })}
        </div>

        <Reveal>
          <div className="mt-16 rounded-2xl border border-[#D3DFF2] bg-white p-6 sm:p-8">
            <p className="text-[10px] font-semibold uppercase tracking-[0.16em] text-[#2F5AD9]">
              Also in the workspace
            </p>
            <h3 className="mt-2 text-2xl font-semibold tracking-[-0.025em] text-[#172033]">
              Supporting tools that hold the workflow together
            </h3>
            <ul className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
              {[
                {
                  title: 'Dashboard overview',
                  text: 'See project, saved-paper, and analysis counts alongside progress and recent activity.',
                },
                {
                  title: 'Profile preferences',
                  text: 'Save a display name, research interests, and preferred domains for your workspace.',
                },
                {
                  title: 'Appearance & settings',
                  text: 'Switch light or dark theme and export your workspace data as JSON.',
                },
                {
                  title: 'Guest workspace reset',
                  text: 'Clear locally stored workspace data and rotate the guest identity after confirmation.',
                },
              ].map((item) => (
                <li key={item.title} className="rounded-xl border border-[#E5EAF2] bg-[#F8FAFD] p-4">
                  <h4 className="text-sm font-semibold text-[#172033]">{item.title}</h4>
                  <p className="mt-1.5 text-xs leading-relaxed text-[#566277]">{item.text}</p>
                </li>
              ))}
            </ul>
            <p className="mt-5 text-xs leading-relaxed text-[#566277]">
              Reset behavior and storage limits are explained in full in{' '}
              <a
                href="#privacy"
                className="font-semibold text-[#2F5AD9] underline decoration-[#AFC2EC] underline-offset-2 hover:text-[#1F44B6]"
              >
                Guest workspace &amp; data transparency
              </a>
              .
            </p>
          </div>
        </Reveal>
      </div>
    </section>
  );
}
