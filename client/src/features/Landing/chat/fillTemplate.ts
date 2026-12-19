const placeholder = /\{(\w+)\}/g;

export const fillTemplate = (template: string, values: Record<string, string>): string =>
  template.replace(placeholder, (_match, name: string) => {
    const value = values[name];
    if (value === undefined) {
      throw new Error(`The template "${template}" needs a value for {${name}}`);
    }
    return value;
  });

export const shortCompanyName = (company: string): string => company.replace(/\s*\(.*\)$/, '');
