export interface StoredAnswer {
  answer: string;
  modelUsed: string;
}

export interface AnswerEntry extends StoredAnswer {
  key: string;
  question: string;
}

export interface AnswerStore {
  find(key: string): Promise<StoredAnswer | undefined>;
  save(entry: AnswerEntry): Promise<void>;
}
