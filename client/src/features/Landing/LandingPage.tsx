import { ChatDrawerHost } from './chat/ChatDrawerHost';
import { LandingChatProvider } from './chat/LandingChatProvider';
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
    <LandingChatProvider>
      <div className="landing">
        <LandingNav />
        <main id="top" className="landing__main">
          <Hero />
          <ExperienceSection />
          <SkillsSection />
          <ContactSection />
        </main>
        <LandingFooter />
        <ChatDrawerHost />
      </div>
    </LandingChatProvider>
  );
};
