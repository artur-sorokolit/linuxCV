import type { Application, ApplicationFields } from '../applications/application';

export type ChangeChannel = 'web' | 'claude';

export interface ChangeAuthor {
  email: string;
  channel: ChangeChannel;
}

export type TrackedState = ApplicationFields & Pick<Application, 'archivedAt'>;
export type TrackedPatch = Partial<TrackedState>;

export interface ApplicationEdit {
  id: number;
  before: TrackedPatch;
  after: TrackedPatch;
}

export interface ApplicationChange {
  id: number;
  applicationId: number;
  company: string;
  role: string;
  createdAt: string;
  author: ChangeAuthor;
  before: TrackedPatch | null;
  after: TrackedPatch;
}

export interface ChangeFilter {
  applicationId?: number;
  limit: number;
}

export interface ApplicationRepository {
  list(): Promise<Application[]>;
  create(drafts: ApplicationFields[], author: ChangeAuthor): Promise<Application[]>;
  update(edits: ApplicationEdit[], author: ChangeAuthor): Promise<Application[]>;
  changes(filter: ChangeFilter): Promise<ApplicationChange[]>;
  findChange(id: number): Promise<ApplicationChange | undefined>;
}
