type PromptProps = { command: string };

export const Prompt = ({ command }: PromptProps) => (
  <p className="terminal__prompt">
    <span className="terminal__user">artur@dev:~$</span> {command}
  </p>
);
