import { contactLinks } from '@shared/data/contacts';

export const LINKS = {
  email: contactLinks.email,
  emailAddress: contactLinks.email.replace(/^mailto:/, ''),
  github: contactLinks.github,
  linkedin: contactLinks.linkedin,
  website: contactLinks.website,
  cv: '/Artur_Sorokolit_CV.pdf',
  cvFileName: 'Artur_Sorokolit_CV.pdf',
  cvLabel: 'Artur_CV.pdf',
};
