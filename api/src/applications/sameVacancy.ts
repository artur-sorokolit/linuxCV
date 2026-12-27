import type { Application, ApplicationFields } from './application';

type Vacancy = Pick<ApplicationFields, 'company' | 'role'>;
type Identity = Vacancy & Pick<ApplicationFields, 'threadIds'>;

const normalized = (text: string) => text.trim().replace(/\s+/g, ' ').toLowerCase();

const vacancyKey = ({ company, role }: Vacancy): string =>
  JSON.stringify([normalized(company), normalized(role)]);

export const isSameApplication = (a: Identity, b: Identity): boolean =>
  a.threadIds.some((threadId) => b.threadIds.includes(threadId)) || vacancyKey(a) === vacancyKey(b);

export const repeatedVacancyIds = (applications: Application[]): Set<number> =>
  new Set(
    [...Map.groupBy(applications, vacancyKey).values()]
      .filter((group) => group.length > 1)
      .flatMap((group) => group.map(({ id }) => id))
  );
