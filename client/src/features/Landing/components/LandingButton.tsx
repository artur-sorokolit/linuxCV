import type { ReactNode } from 'react';
import './LandingButton.css';

type LandingButtonProps = {
  variant: 'primary' | 'secondary';
  children: ReactNode;
} & ({ href: string; download?: string } | { onClick: () => void });

export const LandingButton = (props: LandingButtonProps) => {
  const className = `landing-button landing-button--${props.variant}`;
  return 'href' in props ? (
    <a className={className} href={props.href} download={props.download}>
      {props.children}
    </a>
  ) : (
    <button type="button" className={className} onClick={props.onClick}>
      {props.children}
    </button>
  );
};
