import { AITransparency } from './components/AITransparency';
import { AudienceSection } from './components/AudienceSection';
import { FAQSection } from './components/FAQSection';
import { FinalCTA } from './components/FinalCTA';
import { GapExplorerShowcase } from './components/GapExplorerShowcase';
import { HeroSection } from './components/HeroSection';
import { HowItWorksSection } from './components/HowItWorksSection';
import { LandingFooter } from './components/LandingFooter';
import { LandingNavbar } from './components/LandingNavbar';
import { PrivacySection } from './components/PrivacySection';
import { ProductPreview } from './components/ProductPreview';
import { ResearchProblemSection } from './components/ResearchProblemSection';
import { SourceTransparency } from './components/SourceTransparency';
import './landing.css';

export function LandingPage() {
  return (
    <div id="top" className="landing-page min-h-screen bg-white text-[#172033]">
      <a href="#main-content" className="landing-skip-link">
        Skip to main content
      </a>
      <LandingNavbar />
      <main id="main-content" tabIndex={-1} className="scroll-mt-[72px] outline-none">
        <HeroSection />
        <ResearchProblemSection />
        <GapExplorerShowcase />
        <HowItWorksSection />
        <ProductPreview />
        <SourceTransparency />
        <AITransparency />
        <AudienceSection />
        <PrivacySection />
        <FAQSection />
        <FinalCTA />
      </main>
      <LandingFooter />
    </div>
  );
}
