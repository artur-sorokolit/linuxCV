import { requireElement } from './dom';

const form = requireElement('#session-filters', HTMLFormElement);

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
