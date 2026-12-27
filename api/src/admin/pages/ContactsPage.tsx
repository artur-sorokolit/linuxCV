import type { ContactEntry } from '../../ports/contactRepository';
import { formatTime } from '../formatDate';
import { Layout } from './Layout';
import { PageHead } from './PageHead';
import { Pill, type PillTone } from './Pill';

const DELIVERY_TONES: Record<ContactEntry['deliveryStatus'], PillTone> = {
  sent: 'good',
  pending: 'warning',
  failed: 'bad',
};

const Delivery = ({ contact }: { contact: ContactEntry }) => (
  <>
    <Pill tone={DELIVERY_TONES[contact.deliveryStatus]}>{contact.deliveryStatus}</Pill>
    {contact.deliveryError && <div class="trouble">{contact.deliveryError}</div>}
    {contact.deliveryStatus !== 'sent' && (
      <form method="post" action={`/contacts/${contact.id}/resend`}>
        <button type="submit" class="button small">
          Resend
        </button>
      </form>
    )}
  </>
);

const replyLink = ({ email, name }: ContactEntry) =>
  `mailto:${email}?subject=${encodeURIComponent(`Re: your message to Artur, ${name}`)}`;

export const ContactsPage = ({ contacts }: { contacts: ContactEntry[] }) => (
  <Layout title="Emails" section="contacts">
    <PageHead title="Contact form emails" />
    {contacts.length === 0 ? (
      <p class="card empty">Nobody has written yet.</p>
    ) : (
      <div class="card table-card">
        <table class="stacking">
          <thead>
            <tr>
              <th>Received</th>
              <th>From</th>
              <th>Message</th>
              <th>Email to you</th>
            </tr>
          </thead>
          <tbody>
            {contacts.map((contact) => (
              <tr>
                <td class="date">{formatTime(contact.createdAt)}</td>
                <td>
                  <span class="lead">{contact.name}</span>
                  <div>
                    <a href={replyLink(contact)}>{contact.email}</a>
                  </div>
                </td>
                <td class="message wrap">
                  {contact.subject && <strong>{contact.subject}</strong>}
                  {contact.subject && <br />}
                  {contact.message}
                </td>
                <td>
                  <Delivery contact={contact} />
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    )}
  </Layout>
);
