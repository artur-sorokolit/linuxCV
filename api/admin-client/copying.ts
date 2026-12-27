import { requireElement } from './dom';

const CONFIRMATION_MS = 2000;

export const enableCopying = (): void => {
  document.querySelectorAll<HTMLButtonElement>('button[data-copy]').forEach((button) => {
    const label = button.textContent;
    button.addEventListener('click', async () => {
      const source = requireElement(`#${button.dataset.copy}`, HTMLTextAreaElement);
      source.select();
      await navigator.clipboard.writeText(source.value);
      button.textContent = 'Copied';
      setTimeout(() => {
        button.textContent = label;
      }, CONFIRMATION_MS);
    });
  });
};
