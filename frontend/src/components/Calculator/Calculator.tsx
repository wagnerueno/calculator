import { useEffect } from 'react';
import { useCalculator, type Operator } from '../../hooks/useCalculator';
import { Display } from '../Display/Display';
import { Button } from '../Button/Button';
import styles from './Calculator.module.css';

type ButtonDef = {
  label: string;
  ariaLabel?: string;
  variant?: 'digit' | 'operator' | 'utility' | 'function' | 'equals';
  span?: number;
  action: 'digit' | 'decimal' | 'operator' | 'clear' | 'backspace' | 'percent' | 'equals' | 'sqrt';
  value?: string;
};

const BUTTONS: ButtonDef[] = [
  // Row 1 – utility / advanced
  { label: 'C', ariaLabel: 'clear', variant: 'utility', action: 'clear' },
  { label: '⌫', ariaLabel: 'backspace', variant: 'utility', action: 'backspace' },
  { label: '√', ariaLabel: 'square root', variant: 'function', action: 'sqrt' },
  { label: '^', ariaLabel: 'power', variant: 'operator', action: 'operator', value: '^' },

  // Row 2
  { label: '7', variant: 'digit', action: 'digit', value: '7' },
  { label: '8', variant: 'digit', action: 'digit', value: '8' },
  { label: '9', variant: 'digit', action: 'digit', value: '9' },
  { label: '÷', ariaLabel: 'divide', variant: 'operator', action: 'operator', value: '÷' },

  // Row 3
  { label: '4', variant: 'digit', action: 'digit', value: '4' },
  { label: '5', variant: 'digit', action: 'digit', value: '5' },
  { label: '6', variant: 'digit', action: 'digit', value: '6' },
  { label: '×', ariaLabel: 'multiply', variant: 'operator', action: 'operator', value: '×' },

  // Row 4
  { label: '1', variant: 'digit', action: 'digit', value: '1' },
  { label: '2', variant: 'digit', action: 'digit', value: '2' },
  { label: '3', variant: 'digit', action: 'digit', value: '3' },
  { label: '−', ariaLabel: 'subtract', variant: 'operator', action: 'operator', value: '−' },

  // Row 5
  { label: '%', ariaLabel: 'percent', variant: 'utility', action: 'percent' },
  { label: '0', variant: 'digit', action: 'digit', value: '0' },
  { label: '.', ariaLabel: 'decimal', variant: 'digit', action: 'decimal' },
  { label: '+', ariaLabel: 'add', variant: 'operator', action: 'operator', value: '+' },

  // Row 6 – equals, full width
  { label: '=', ariaLabel: 'equals', variant: 'equals', span: 4, action: 'equals' },
];

export function Calculator() {
  const {
    state,
    handleDigit,
    handleDecimal,
    handleOperator,
    handleClear,
    handleBackspace,
    handlePercent,
    handleEquals,
    handleSqrt,
  } = useCalculator();

  // ── Keyboard support ────────────────────────────────────────────────────────
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (/^[0-9]$/.test(e.key)) return handleDigit(e.key);
      if (e.key === '.') return handleDecimal();
      if (e.key === '+') return handleOperator('+');
      if (e.key === '-') return handleOperator('−');
      if (e.key === '*') return handleOperator('×');
      if (e.key === '/') {
        e.preventDefault(); // prevent browser quick-find
        return handleOperator('÷');
      }
      if (e.key === '^') return handleOperator('^');
      if (e.key === 'Enter' || e.key === '=') return void handleEquals();
      if (e.key === 'Backspace') return handleBackspace();
      if (e.key === 'Escape' || e.key.toLowerCase() === 'c') return handleClear();
      if (e.key === '%') return handlePercent();
    };

    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [handleDigit, handleDecimal, handleOperator, handleEquals, handleBackspace, handleClear, handlePercent]);

  // ── Event dispatcher ────────────────────────────────────────────────────────
  const dispatch = (btn: ButtonDef) => {
    switch (btn.action) {
      case 'digit':       return handleDigit(btn.value!);
      case 'decimal':     return handleDecimal();
      case 'operator':    return handleOperator(btn.value as Operator);
      case 'clear':       return handleClear();
      case 'backspace':   return handleBackspace();
      case 'percent':     return handlePercent();
      case 'equals':      return void handleEquals();
      case 'sqrt':        return void handleSqrt();
    }
  };

  return (
    <div className={styles.calculator} role="application" aria-label="calculator">
      <Display
        expression={state.expression}
        value={state.display}
        error={state.error}
        isLoading={state.isLoading}
      />

      <div className={styles.grid}>
        {BUTTONS.map((btn) => (
          <Button
            key={btn.label}
            label={btn.label}
            ariaLabel={btn.ariaLabel}
            variant={btn.variant}
            span={btn.span}
            isActive={btn.action === 'operator' && state.operator === btn.value}
            disabled={state.isLoading}
            onClick={() => dispatch(btn)}
          />
        ))}
      </div>
    </div>
  );
}
