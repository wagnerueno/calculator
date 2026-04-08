import styles from './Button.module.css';

export type ButtonVariant = 'digit' | 'operator' | 'utility' | 'function' | 'equals';

interface ButtonProps {
  label: string;
  ariaLabel?: string;
  variant?: ButtonVariant;
  /** When true, draws the button in its "active" (selected) state. */
  isActive?: boolean;
  /** Column span in the CSS grid. */
  span?: number;
  onClick: () => void;
  disabled?: boolean;
}

export function Button({
  label,
  ariaLabel,
  variant = 'digit',
  isActive = false,
  span,
  onClick,
  disabled,
}: ButtonProps) {
  return (
    <button
      className={[styles.btn, styles[variant], isActive ? styles.active : ''].join(' ')}
      aria-label={ariaLabel ?? label}
      aria-pressed={variant === 'operator' ? isActive : undefined}
      onClick={onClick}
      disabled={disabled}
      style={span ? { gridColumn: `span ${span}` } : undefined}
    >
      {label}
    </button>
  );
}
