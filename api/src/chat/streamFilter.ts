export const MAX_CODE_LINES = 12;

const FENCE = /^\s*```/;
const FENCE_PREFIX = /^\s*`{0,2}$/;

const isFence = (line: string): boolean => FENCE.test(line);
const mayBecomeFence = (line: string): boolean => {
  const content = line.replace(/\n$/, '');
  return FENCE_PREFIX.test(content) || isFence(content);
};

export interface FilterResult {
  text: string;
  refused: boolean;
}

export class CodeFenceFilter {
  private atLineStart = true;
  private insideFence = false;
  private fencedLines = 0;
  private held = '';
  private heldTail = '';
  private linePrefix = '';

  feed(chunk: string): FilterResult {
    let text = '';
    let index = 0;

    while (index < chunk.length) {
      if (this.insideFence) {
        const newline = chunk.indexOf('\n', index);
        if (newline === -1) {
          this.heldTail += chunk.slice(index);
          break;
        }

        const line = this.heldTail + chunk.slice(index, newline + 1);
        this.heldTail = '';
        index = newline + 1;

        if (isFence(line)) {
          this.held += line;
          if (this.fencedLines > MAX_CODE_LINES) {
            return { text, refused: true };
          }
          text += this.releaseHeld();
          continue;
        }

        this.held += line;
        this.fencedLines += 1;
        if (this.fencedLines > MAX_CODE_LINES) {
          return { text, refused: true };
        }
        continue;
      }

      if (!this.atLineStart) {
        const newline = chunk.indexOf('\n', index);
        if (newline === -1) {
          text += chunk.slice(index);
          break;
        }
        text += chunk.slice(index, newline + 1);
        index = newline + 1;
        this.atLineStart = true;
        continue;
      }

      const newline = chunk.indexOf('\n', index);
      const segment = chunk.slice(index, newline === -1 ? chunk.length : newline + 1);
      const line = this.linePrefix + segment;

      if (mayBecomeFence(line)) {
        if (newline === -1) {
          this.linePrefix = line;
          break;
        }
        this.linePrefix = '';
        index = newline + 1;
        if (isFence(line)) {
          this.insideFence = true;
          this.held = line;
        } else {
          text += line;
        }
        continue;
      }

      this.linePrefix = '';
      text += segment;
      index = newline === -1 ? chunk.length : newline + 1;
      this.atLineStart = newline !== -1;
    }

    return { text, refused: false };
  }

  finish(): FilterResult {
    let text = this.linePrefix;
    this.linePrefix = '';

    if (!this.insideFence) {
      return { text, refused: false };
    }

    if (this.heldTail !== '') {
      this.fencedLines += 1;
    }
    this.insideFence = false;

    if (this.fencedLines > MAX_CODE_LINES) {
      return { text, refused: true };
    }

    text += this.held + this.heldTail;
    this.held = '';
    this.heldTail = '';
    return { text, refused: false };
  }

  private releaseHeld(): string {
    const text = this.held;
    this.held = '';
    this.insideFence = false;
    return text;
  }
}
