import { requireElement } from './dom';
import { formParams } from './formParams';
import { SavedFilters } from './savedFilters';

const form = requireElement('#session-filters', HTMLFormElement);
const saved = new SavedFilters(localStorage, location.pathname);

const wentBack = performance
  .getEntriesByType('navigation')
  .some((visit) => visit instanceof PerformanceNavigationTiming && visit.type === 'back_forward');

const restored = saved.restore(location.search).toString();
if (location.search === '' && restored !== '' && !wentBack) {
  location.replace(`?${restored}`);
}

form.addEventListener('submit', () => saved.save(formParams(form)));

requireElement('.clear', HTMLAnchorElement, form).addEventListener('click', () =>
  saved.save(new URLSearchParams())
);

for (const event of ['change', 'search']) {
  form.addEventListener(event, () => form.requestSubmit());
}

form.addEventListener('formdata', ({ formData }) => {
  for (const [name, value] of [...formData]) {
    if (value === '') {
      formData.delete(name);
    }
  }
});

addEventListener('pageshow', ({ persisted }) => {
  if (persisted) {
    form.reset();
  }
});
