import type { Entry } from './outbox';
import type { ConsentRecord, SosContact } from './endpoints';

export function localContacts(saved: SosContact[], entries: Entry[]) {
  let contacts = saved;
  for (const entry of entries) {
    if (entry.url === '/me/sos/contacts' && entry.method === 'post') {
      const contact = entry.body as Pick<SosContact, 'name' | 'phone' | 'relation'>;
      if (!contacts.some((x) => x.phone === contact.phone)) {
        contacts = [...contacts, { ...contact, id: entry.id, pending: true }];
      }
    } else if (entry.method === 'delete' && entry.url.startsWith('/me/sos/contacts/')) {
      contacts = contacts.filter((x) => entry.url !== '/me/sos/contacts/' + x.id);
    }
  }
  return contacts;
}

export function pendingConsents(entries: Entry[]) {
  const changes: Record<string, ConsentRecord> = {};
  for (const entry of entries) {
    if (entry.url !== '/me/consents') continue;
    const body = entry.body as ConsentRecord;
    changes[body.purpose] = { ...body, at: new Date(entry.at).toISOString() };
  }
  return changes;
}
