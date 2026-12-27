import { requireElement } from './dom';

const VISIBLE_MS = 8000;

interface ToastAction {
  label: string;
  run: () => void;
}

export class Toast {
  private readonly element = requireElement('#toast', HTMLElement);
  private timer: number | undefined;

  show(message: string, action?: ToastAction): void {
    this.reveal(message, action, false);
  }

  fail(message: string, action?: ToastAction): void {
    this.reveal(message, action, true);
  }

  private button({ label, run }: ToastAction): HTMLButtonElement {
    const button = document.createElement('button');
    button.type = 'button';
    button.textContent = label;
    button.addEventListener('click', () => {
      this.element.hidden = true;
      run();
    });
    return button;
  }

  private reveal(message: string, action: ToastAction | undefined, failed: boolean): void {
    this.element.classList.toggle('failed', failed);
    this.element.replaceChildren(message, ...(action ? [this.button(action)] : []));
    this.element.hidden = false;
    clearTimeout(this.timer);
    this.timer = setTimeout(() => {
      this.element.hidden = true;
    }, VISIBLE_MS);
  }
}
