import { ContactSection } from './components/ContactSection';
import { ExperienceSection } from './components/ExperienceSection';
import { Hero } from './components/Hero';
import { LandingFooter } from './components/LandingFooter';
import { LandingNav } from './components/LandingNav';
import { SkillsSection } from './components/SkillsSection';
import { useDesktopShortcut } from './hooks/useDesktopShortcut';
import './landing.css';

export const LandingPage = () => {
  useDesktopShortcut();

  return (
    <div id="top" className="landing">
      <LandingNav />
      <main>
        <Hero />
        <ExperienceSection />
        <SkillsSection />
        <ContactSection />
      </main>
      <LandingFooter />
    </div>
  );
};
