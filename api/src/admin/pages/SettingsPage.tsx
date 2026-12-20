import type { SiteSettings } from '../../settings/siteSettings';
import { Layout } from './Layout';

type NumberSetting = Exclude<keyof SiteSettings, 'chatEnabled'>;

const NUMBER_FIELDS: readonly { name: NumberSetting; label: string; min: number }[] = [
  { name: 'chatBurstLimit', label: 'Messages per visitor in 5 minutes', min: 1 },
  { name: 'chatDailyLimit', label: 'Messages per visitor per day', min: 1 },
  { name: 'chatRetentionDays', label: 'Keep conversations for N days (0 = forever)', min: 0 },
];

interface SettingsPageProps {
  settings: SiteSettings;
  saved?: boolean;
  problems?: string[];
}

export const SettingsPage = ({ settings, saved = false, problems = [] }: SettingsPageProps) => (
  <Layout title="Settings" section="settings">
    <h1>Settings</h1>
    {saved && <p class="notice">Saved. The public site picks this up within a minute.</p>}
    {problems.length > 0 && (
      <ul class="problems">
        {problems.map((problem) => (
          <li>{problem}</li>
        ))}
      </ul>
    )}
    <form class="stack" method="post" action="/settings">
      <label class="inline">
        <input type="checkbox" name="chatEnabled" checked={settings.chatEnabled} />
        Chat is on
      </label>
      {NUMBER_FIELDS.map(({ name, label, min }) => (
        <label>
          {label}
          <input type="number" name={name} value={String(settings[name])} min={min} required />
        </label>
      ))}
      <button type="submit">Save</button>
    </form>
  </Layout>
);
