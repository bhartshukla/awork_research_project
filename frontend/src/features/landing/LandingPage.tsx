import { AITransparency } from './components/AITransparency';
import { AudienceSection } from './components/AudienceSection';
import { FAQSection } from './components/FAQSection';
import { FeatureDirectory } from './components/FeatureDirectory';
import { FeatureShowcase } from './components/FeatureShowcase';
import { FinalCTA } from './components/FinalCTA';
import { HeroSection } from './components/HeroSection';
import { LandingFooter } from './components/LandingFooter';
import { LandingNavbar } from './components/LandingNavbar';
import { LimitationsSection } from './components/LimitationsSection';
import { PlatformOverview } from './components/PlatformOverview';
import { PrivacySection } from './components/PrivacySection';
import { ProblemSolutionSection } from './components/ProblemSolutionSection';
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
      <main id="main-content">
        <HeroSection />
        <PlatformOverview />
        <ProblemSolutionSection />
        <ProductPreview />
        <FeatureDirectory />
        <FeatureShowcase />
        <ResearchWorkflow />
        <SourceTransparency />
        <AITransparency />
        <AudienceSection />
        <PrivacySection />
        <LimitationsSection />
        <FAQSection />
        <FinalCTA />
      </main>
      <LandingFooter />
    </div>
  );
}
