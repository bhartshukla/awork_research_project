import { AIAssistanceSection } from './components/AIAssistanceSection';
import { AcademicSourcesSection } from './components/AcademicSourcesSection';
import { AudienceSection } from './components/AudienceSection';
import { FAQSection } from './components/FAQSection';
import { FinalCTA } from './components/FinalCTA';
import { GapExplorerShowcase } from './components/GapExplorerShowcase';
import { GuestPrivacySection } from './components/GuestPrivacySection';
import { HeroSection } from './components/HeroSection';
import { HowItWorksSection } from './components/HowItWorksSection';
import { LandingFooter } from './components/LandingFooter';
import { LandingNavbar } from './components/LandingNavbar';
import { ResearchProblemSection } from './components/ResearchProblemSection';
import { SupportingWorkspaceSection } from './components/SupportingWorkspaceSection';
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
        <SupportingWorkspaceSection />
        <AcademicSourcesSection />
        <AIAssistanceSection />
        <AudienceSection />
        <GuestPrivacySection />
        <FAQSection />
        <FinalCTA />
      </main>
      <LandingFooter />
    </div>
  );
}
