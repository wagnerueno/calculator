import styles from './Display.module.css';

interface DisplayProps {
  expression: string;
  value: string;
  error: string | null;
  isLoading: boolean;
}

export function Display({ expression, value, error, isLoading }: DisplayProps) {
  return (
    <div className={styles.display}>
      <div className={styles.expression} data-testid="expression" aria-label="expression">
        {expression || '\u00A0'}
      </div>

      {error ? (
        <div className={styles.error} data-testid="error" role="alert">
          {error}
        </div>
      ) : (
        <div
          className={styles.value}
          data-testid="display"
          aria-label="display"
          aria-live="polite"
        >
          {isLoading ? '…' : value}
        </div>
      )}
    </div>
  );
}
