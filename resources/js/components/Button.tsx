import type { ButtonHTMLAttributes } from 'react';

const VARIANTS = {
  primary: 'bg-primary text-primary-foreground hover:brightness-110',
  secondary: 'bg-secondary text-secondary-foreground hover:brightness-110',
  outline: 'border border-input text-foreground hover:bg-muted',
  danger: 'border border-danger text-danger hover:bg-danger hover:text-card',
};

export type ButtonVariant = keyof typeof VARIANTS;

/** Dipakai juga oleh <Link> supaya bentuknya sama */
export const buttonClass = (variant: ButtonVariant = 'primary') =>
  `feather-sm inline-flex min-h-11 items-center justify-center px-5 py-2 text-sm font-semibold transition active:translate-y-px disabled:cursor-not-allowed disabled:opacity-60 ${VARIANTS[variant]}`;

export default function Button({
  variant,
  className = '',
  type = 'button',
  ...props
}: ButtonHTMLAttributes<HTMLButtonElement> & { variant?: ButtonVariant }) {
  return (
    <button
      type={type}
      className={`${buttonClass(variant)} ${className}`}
      {...props}
    />
  );
}
