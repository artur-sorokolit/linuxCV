import {
  chatMessages,
  chatSessions,
  contacts,
  visitors,
  webVitals,
} from '../../src/infrastructure/db/schema';
import { insertStatement } from './insertStatement';
import type { LegacyData } from './legacyRows';
import { toChatMessage, toChatSession, toContact, toVisitor, toWebVital } from './toD1Rows';

export const toImportStatements = (data: LegacyData): string[] => [
  ...data.visitors.map((row) => insertStatement(visitors, toVisitor(row))),
  ...data.chatSessions.map((row) => insertStatement(chatSessions, toChatSession(row))),
  ...data.chatMessages.map((row) => insertStatement(chatMessages, toChatMessage(row))),
  ...data.contacts.map((row) => insertStatement(contacts, toContact(row))),
  ...data.webVitals.map((row) => insertStatement(webVitals, toWebVital(row))),
];
