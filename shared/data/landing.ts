export interface ChatSectionCopy {
  label: string;
  welcome: string;
  placeholder: string;
  suggestions: string[];
}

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
    aiNote: string;
  };
  experience: {
    title: string;
    pickCompany: string;
    education: string;
    basedIn: string;
    workRights: string;
    askAi: string;
  };
  skills: {
    title: string;
    askAi: string;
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
    askAi: string;
    top: string;
  };
  chat: {
    title: string;
    clear: string;
    clearLabel: string;
    close: string;
    closeLabel: string;
    askLabel: string;
    assistantName: string;
    from: string;
    fromPanel: string;
    followUp: string;
    note: string;
    sendLabel: string;
    retry: string;
    errorContact: string;
    panel: {
      welcome: string;
      placeholder: string;
      suggestions: string[];
    };
    sections: {
      experience: ChatSectionCopy;
      skills: ChatSectionCopy;
    };
  };
  desktop: {
    title: string;
    description: string;
    backToLanding: string;
  };
}
