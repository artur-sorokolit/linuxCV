type TerminalPromptProps = { path: string };

export const TerminalPrompt = ({ path }: TerminalPromptProps) => (
  <>
    <span className="education__user">artur@dev</span>
    <span className="education__sign">:</span>
    <span className="education__path">{path}</span>
    <span className="education__sign">$</span>
  </>
);
