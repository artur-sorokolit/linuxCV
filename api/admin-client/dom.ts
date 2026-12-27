export const requireElement = <Type extends Element>(
  selector: string,
  type: { new (): Type },
  root: ParentNode = document
): Type => {
  const element = root.querySelector(selector);
  if (!(element instanceof type)) {
    throw new Error(`${selector} is missing on the page`);
  }
  return element;
};
