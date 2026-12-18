import { httpError } from '../httpError';
import { isCodeDump } from '../llm/replyFilter';
import { log } from '../log';
import type { ScopeGate } from '../llm/scopeGate';
import type { ChatRepository } from '../ports/chatRepository';
import type {
  ChatSession,
  LLMProvider,
  StoredMessage,
  TurnStatus,
  VisitorFootprint,
} from './chatTypes';
import { buildRefusal } from './refusal';

const EXCHANGES_IN_CONTEXT = 10;
export const HISTORY_MESSAGE_LIMIT = EXCHANGES_IN_CONTEXT * 2;
const TITLE_LENGTH = 27;
const SCOPE_GATE_MODEL = 'scope-gate';

export interface ChatRequest {
  visitor: VisitorFootprint;
  sessionId: string;
  message: string;
  model: string;
}

interface TurnOutcome {
  answer: string;
  status: TurnStatus;
  modelUsed: string;
  error: string | null;
  startedAt: number;
}

const toTitle = (message: string): string =>
  message.length > TITLE_LENGTH ? `${message.slice(0, TITLE_LENGTH)}...` : message;

export class ChatService {
  constructor(
    private readonly repository: ChatRepository,
    private readonly llmProvider: LLMProvider,
    private readonly scopeGate: ScopeGate
  ) {}

  async createSession(
    visitor: VisitorFootprint,
    model: string,
    title: string
  ): Promise<ChatSession> {
    await this.repository.rememberVisitor(visitor);
    return this.repository.createSession({
      id: crypto.randomUUID(),
      title,
      model,
      visitorToken: visitor.token,
      ipHash: visitor.ipHash,
    });
  }

  async listSessions(visitorToken: string): Promise<ChatSession[]> {
    return this.repository.listSessions(visitorToken);
  }

  async getHistory(visitorToken: string, sessionId: string): Promise<StoredMessage[]> {
    await this.requireOwnedSession(visitorToken, sessionId);
    return this.repository.getConversation(sessionId, HISTORY_MESSAGE_LIMIT);
  }

  async processMessage(request: ChatRequest): Promise<{ reply: string; modelUsed: string }> {
    const session = await this.requireOwnedSession(request.visitor.token, request.sessionId);
    const startedAt = Date.now();

    if (!(await this.scopeGate.isInScope(request.message))) {
      return this.answerWithRefusal(request, session, SCOPE_GATE_MODEL, startedAt);
    }

    const context = await this.repository.getModelContext(request.sessionId, HISTORY_MESSAGE_LIMIT);

    try {
      const { reply, modelUsed } = await this.llmProvider.chat(
        request.message,
        context,
        request.model
      );

      if (isCodeDump(reply)) {
        return this.answerWithRefusal(request, session, modelUsed, startedAt);
      }

      await this.recordWithoutFailingReply(request, session, {
        answer: reply,
        status: 'ok',
        modelUsed,
        error: null,
        startedAt,
      });
      return { reply, modelUsed };
    } catch (error: unknown) {
      const reason = error instanceof Error ? error.message : String(error);
      await this.recordWithoutFailingReply(request, session, {
        answer: reason,
        status: 'error',
        modelUsed: request.model,
        error: reason,
        startedAt,
      });
      throw error;
    }
  }

  private async answerWithRefusal(
    request: ChatRequest,
    session: ChatSession,
    usedModel: string,
    startedAt: number
  ): Promise<{ reply: string; modelUsed: string }> {
    const reply = buildRefusal(request.message);
    await this.recordWithoutFailingReply(request, session, {
      answer: reply,
      status: 'refused',
      modelUsed: usedModel,
      error: null,
      startedAt,
    });
    return { reply, modelUsed: usedModel };
  }

  private async requireOwnedSession(visitorToken: string, sessionId: string): Promise<ChatSession> {
    const session = await this.repository.findSession(sessionId, visitorToken);
    if (!session) {
      throw httpError(404, 'SESSION_NOT_FOUND', 'Chat session not found');
    }
    return session;
  }

  private async recordWithoutFailingReply(
    request: ChatRequest,
    session: ChatSession,
    outcome: TurnOutcome
  ): Promise<void> {
    try {
      await this.repository.rememberVisitor(request.visitor);
      await this.repository.recordTurn({
        sessionId: request.sessionId,
        question: request.message,
        answer: outcome.answer,
        status: outcome.status,
        model: request.model,
        modelUsed: outcome.modelUsed,
        error: outcome.error,
        latencyMs: Date.now() - outcome.startedAt,
      });

      const isFirstTurn = session.message_count === 0;
      if (isFirstTurn) {
        await this.repository.renameSession(request.sessionId, toTitle(request.message));
      }
    } catch (writeError) {
      log.error('chat.turn_not_recorded', writeError, { sessionId: request.sessionId });
    }
  }
}
