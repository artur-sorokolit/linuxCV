import type { ContactEntry } from '../../ports/contactRepository';
import { formatTime } from './formatTime';
import { Layout } from './Layout';

const Delivery = ({ contact }: { contact: ContactEntry }) => (
  <>
    <span class={`tag ${contact.deliveryStatus}`}>{contact.deliveryStatus}</span>
    {contact.deliveryError && <div class="error">{contact.deliveryError}</div>}
    {contact.deliveryStatus !== 'sent' && (
      <form method="post" action={`/contacts/${contact.id}/resend`}>
        <button type="submit">Resend</button>
      </form>
    )}
  </>
);

const replyLink = ({ email, name }: ContactEntry) =>
  `mailto:${email}?subject=${encodeURIComponent(`Re: your message to Artur, ${name}`)}`;

export const ContactsPage = ({ contacts }: { contacts: ContactEntry[] }) => (
  <Layout title="Emails" section="contacts">
    <h1>Contact form emails</h1>
    {contacts.length === 0 ? (
      <p class="muted">Nobody has written yet.</p>
    ) : (
      <table>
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
              <td class="muted">{formatTime(contact.createdAt)}</td>
              <td>
                {contact.name}
                <div>
                  <a href={replyLink(contact)}>{contact.email}</a>
                </div>
              </td>
              <td class="message">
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
    )}
  </Layout>
);
