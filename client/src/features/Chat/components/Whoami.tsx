import { useOS } from '@/core/os/OSContext';
import type { RoutedWindowId } from '@/core/routing/windowRoutes';
import { useI18n } from '@/i18n/I18nContext';
import { AppLink } from '@/ui/AppLink/AppLink';
import { Prompt } from './Prompt';

const folders: { id: RoutedWindowId; name: string }[] = [
  { id: 'about', name: 'about/' },
  { id: 'experience', name: 'experience/' },
  { id: 'projects', name: 'projects/' },
  { id: 'education', name: 'education/' },
  { id: 'tech', name: 'skills/' },
  { id: 'contact', name: 'contact.sh' },
];

export const Whoami = () => {
  const { initialWindowId, isMobile } = useOS();
  const { content, t } = useI18n();
  const Heading = initialWindowId || isMobile ? 'p' : 'h1';

  return (
    <div className="terminal__whoami">
      <Prompt command="whoami" />
      <Heading className="terminal__heading">
        <span className="terminal__name">{content.profile.name}</span>{' '}
        <span className="terminal__role">{content.profile.role}</span>
      </Heading>
      <p className="terminal__stack">{content.desktop.terminal.stack}</p>
      <Prompt command="ls" />
      <div className="terminal__folders">
        {folders.map(({ id, name }) => (
          <AppLink
            key={id}
            id={id}
            className={`terminal__link${id === 'contact' ? ' terminal__link--script' : ''}`}
          >
            {name}
          </AppLink>
        ))}
      </div>
      <p className="terminal__note">{`// ${t.chat.note} ↓`}</p>
    </div>
  );
};
