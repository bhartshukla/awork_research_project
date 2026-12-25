import { useEffect } from 'react';
import { usePageMeta } from '../../hooks/usePageMeta';
import { LandingNavbar } from './components/LandingNavbar';
import { HeroSection } from './components/HeroSection';
import { WhySection } from './components/WhySection';
import { HowItWorksSection } from './components/HowItWorksSection';
import { CapabilitiesSection } from './components/CapabilitiesSection';
import { TransparencySection } from './components/TransparencySection';
import { SourcesSection } from './components/SourcesSection';
import { AudiencesSection } from './components/AudiencesSection';
import { ComparisonSection } from './components/ComparisonSection';
import { IntegritySection } from './components/IntegritySection';
import { FAQSection } from './components/FAQSection';
import { FinalCTA } from './components/FinalCTA';
import { LandingFooter } from './components/LandingFooter';
import './landing.css';

export function LandingPage() {
  usePageMeta({
    title: 'AWORK.RE — Academic Research Intelligence & Research Gap Discovery',
    description:
      'Explore academic literature, inspect author-reported limitations and discover potential research gaps through evidence-backed academic research intelligence.',
    path: '/',
  });

  useEffect(() => {
    const scrollToHash = () => {
      const hash = window.location.hash;
      if (!hash || hash === '#') return;
      const id = decodeURIComponent(hash.slice(1));
      // Wait one frame so the landing sections exist before scrolling to them.
      const frame = window.requestAnimationFrame(() => {
        document.getElementById(id)?.scrollIntoView({ block: 'start' });
      });
      return () => window.cancelAnimationFrame(frame);
    };

    const cleanupInitialScroll = scrollToHash();
    window.addEventListener('hashchange', scrollToHash);
    return () => {
      cleanupInitialScroll?.();
      window.removeEventListener('hashchange', scrollToHash);
    };
  }, []);

  return (
    <div id="top" className="landing-page min-h-screen bg-white text-[#172033]">
      <a href="#main-content" className="landing-skip-link">
        Skip to main content
      </a>
      <LandingNavbar />
      <main id="main-content" tabIndex={-1} className="scroll-mt-[68px] outline-none">
        <HeroSection />
        <WhySection />
        <HowItWorksSection />
        <CapabilitiesSection />
        <TransparencySection />
        <SourcesSection />
        <AudiencesSection />
        <ComparisonSection />
        <IntegritySection />
        <FAQSection />
        <FinalCTA />
      </main>
      <LandingFooter />
    </div>
  );
}
