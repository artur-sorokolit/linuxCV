import type { VisitorFootprint } from '../../chat/chatTypes';
import type { ChatRepository, ChatTurn, NewSession } from '../../ports/chatRepository';
import * as messages from './chatMessageQueries';
import * as sessions from './chatSessionQueries';
import type { Database } from './createDb';
import * as visitors from './visitorQueries';

export class D1ChatRepository implements ChatRepository {
  constructor(private readonly db: Database) {}

  rememberVisitor = (footprint: VisitorFootprint) => visitors.rememberVisitor(this.db, footprint);
  createSession = (session: NewSession) => sessions.createSession(this.db, session);
  listSessions = (visitorToken: string) => sessions.listSessions(this.db, visitorToken);
  findSession = (sessionId: string, visitorToken: string) =>
    sessions.findSession(this.db, sessionId, visitorToken);
  renameSession = (sessionId: string, title: string) =>
    sessions.renameSession(this.db, sessionId, title);
  purgeConversationsOlderThan = (days: number) =>
    sessions.purgeConversationsOlderThan(this.db, days);

  getConversation = (sessionId: string, limit: number) =>
    messages.getConversation(this.db, sessionId, limit);
  getModelContext = (sessionId: string, limit: number) =>
    messages.getModelContext(this.db, sessionId, limit);
  recordTurn = (turn: ChatTurn) => messages.recordTurn(this.db, turn);
}
