import { useEffect } from 'react';
import { LandingNavbar } from './components/LandingNavbar';
import { HeroSection } from './components/HeroSection';
import { HowItWorksSection } from './components/HowItWorksSection';
import { IntelligenceSection } from './components/IntelligenceSection';
import { SourcesSection } from './components/SourcesSection';
import { AboutSection } from './components/AboutSection';
import { FAQSection } from './components/FAQSection';
import { FinalCTA } from './components/FinalCTA';
import { LandingFooter } from './components/LandingFooter';
import './landing.css';

export function LandingPage() {
  useEffect(() => {
    const hash = window.location.hash;
    if (!hash || hash === '#') return;
    const id = decodeURIComponent(hash.slice(1));
    // Wait one frame so the landing sections exist before scrolling to them.
    const frame = window.requestAnimationFrame(() => {
      document.getElementById(id)?.scrollIntoView({ block: 'start' });
    });
    return () => window.cancelAnimationFrame(frame);
  }, []);

  return (
    <div id="top" className="landing-page min-h-screen bg-white text-[#172033]">
      <a href="#main-content" className="landing-skip-link">
        Skip to main content
      </a>
      <LandingNavbar />
      <main id="main-content" tabIndex={-1} className="scroll-mt-[68px] outline-none">
        <HeroSection />
        <HowItWorksSection />
        <IntelligenceSection />
        <SourcesSection />
        <AboutSection />
        <FAQSection />
        <FinalCTA />
      </main>
      <LandingFooter />
    </div>
  );
}
