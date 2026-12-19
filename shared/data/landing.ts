export interface LandingContent {
  nav: {
    brand: string;
    label: string;
    languages: string;
    experience: string;
    skills: string;
    contact: string;
    openDesktop: string;
  };
  hero: {
    promptUser: string;
    promptCommand: string;
    headline: string;
    intro: string;
    emailMe: string;
    downloadCv: string;
    photoAlt: string;
    photoCaption: string;
  };
  experience: {
    title: string;
    pickCompany: string;
    education: string;
    basedIn: string;
    workRights: string;
  };
  skills: {
    title: string;
    summaries: Record<string, string>;
  };
  contact: {
    heading: string;
    accent: string;
    github: string;
    linkedin: string;
    copy: string;
    copied: string;
    reply: string;
  };
  startx: {
    command: string;
    text: string;
    press: string;
  };
  footer: {
    online: string;
    branch: string;
    rights: string;
    desktopShortcut: string;
    top: string;
  };
  desktop: {
    title: string;
    description: string;
    backToLanding: string;
  };
}
