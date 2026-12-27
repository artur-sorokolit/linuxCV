import type { ChangeAuthor } from './applicationRepository';

export interface TrackerNote {
  content: string;
  createdAt: string;
  author: ChangeAuthor;
}

export interface TrackerNotes {
  current(): Promise<TrackerNote | undefined>;
  replace(content: string, author: ChangeAuthor): Promise<void>;
}
