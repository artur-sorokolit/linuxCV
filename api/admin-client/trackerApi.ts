import type { ApplicationRow } from '../src/applications/applicationRow';
import { elementsFromHtml } from './dom';

const CONNECTION_PROBLEM = 'No connection, or the sign-in has expired. Reload the page.';

const request = async (path: string, init?: RequestInit): Promise<Response> => {
  const response = await fetch(path, init).catch(() => {
    throw new Error(CONNECTION_PROBLEM);
  });
  if (response.status === 400) {
    throw new Error(await response.text());
  }
  if (!response.ok || response.redirected) {
    throw new Error(CONNECTION_PROBLEM);
  }
  return response;
};

export const loadRows = async (): Promise<ApplicationRow[]> =>
  (await request('/applications/rows')).json();

export const saveCell = async (
  id: number,
  field: string,
  value: string
): Promise<ApplicationRow> => {
  const response = await request(`/applications/${id}`, {
    method: 'PATCH',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ [field]: value }),
  });
  return response.json();
};

export const setArchived = async (id: number, archived: boolean): Promise<void> => {
  await request(`/applications/${id}/archive`, { method: archived ? 'PUT' : 'DELETE' });
};

export const loadSummary = async (): Promise<Element> =>
  elementsFromHtml(await (await request('/applications/summary')).text())[0];
