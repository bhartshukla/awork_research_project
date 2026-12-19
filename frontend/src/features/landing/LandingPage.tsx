import { AITransparency } from './components/AITransparency';
import { AudienceSection } from './components/AudienceSection';
import { FAQSection } from './components/FAQSection';
import { FinalCTA } from './components/FinalCTA';
import { HeroSection } from './components/HeroSection';
import { LandingFooter } from './components/LandingFooter';
import { LandingNavbar } from './components/LandingNavbar';
import { PlatformOverview } from './components/PlatformOverview';
import { PrivacySection } from './components/PrivacySection';
import { ProductPreview } from './components/ProductPreview';
import { ResearchWorkflow } from './components/ResearchWorkflow';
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
        <PlatformOverview />
        <ProductPreview />
        <ResearchWorkflow />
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
