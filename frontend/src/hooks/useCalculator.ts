import { useCallback, useReducer, useRef } from 'react';
import { calculate, type Operation } from '../services/api';

// ─── Types ────────────────────────────────────────────────────────────────────

/** Unicode operator symbols used internally and in the expression display. */
export type Operator = '+' | '−' | '×' | '÷' | '^';

interface State {
  /** Number currently shown on the large display. */
  display: string;
  /** Full expression shown above the display, e.g. "5 + 3 =". */
  expression: string;
  /** First operand saved when an operator is pressed. */
  firstOperand: number | null;
  /** Operator selected by the user. */
  operator: Operator | null;
  /** True after an operator or the result was just committed. */
  waitingForOperand: boolean;
  error: string | null;
  isLoading: boolean;
}

type Action =
  | { type: 'DIGIT'; digit: string }
  | { type: 'DECIMAL' }
  | { type: 'OPERATOR'; operator: Operator }
  | { type: 'CLEAR' }
  | { type: 'BACKSPACE' }
  | { type: 'PERCENT' }
  | { type: 'LOADING' }
  | { type: 'SET_RESULT'; result: number; expression: string }
  | { type: 'SET_ERROR'; error: string };

// ─── Operator → API operation map ────────────────────────────────────────────

const operatorToApiOp: Record<Operator, Operation> = {
  '+': 'add',
  '−': 'subtract',
  '×': 'multiply',
  '÷': 'divide',
  '^': 'power',
};

// ─── Initial state ────────────────────────────────────────────────────────────

const initialState: State = {
  display: '0',
  expression: '',
  firstOperand: null,
  operator: null,
  waitingForOperand: false,
  error: null,
  isLoading: false,
};

// ─── Reducer ──────────────────────────────────────────────────────────────────

function reducer(state: State, action: Action): State {
  switch (action.type) {
    case 'DIGIT': {
      const { digit } = action;
      if (state.waitingForOperand) {
        return { ...state, display: digit, waitingForOperand: false, error: null };
      }
      // Prevent leading zeroes; cap display at 16 characters.
      const newDisplay =
        state.display === '0' && digit !== '.'
          ? digit
          : state.display.length < 16
            ? state.display + digit
            : state.display;
      return { ...state, display: newDisplay, error: null };
    }

    case 'DECIMAL': {
      if (state.waitingForOperand) {
        return { ...state, display: '0.', waitingForOperand: false, error: null };
      }
      if (state.display.includes('.')) return state;
      return { ...state, display: state.display + '.', error: null };
    }

    case 'OPERATOR': {
      const currentValue = parseFloat(state.display);
      // If already waiting AND a new operator is pressed, just swap the operator.
      if (state.waitingForOperand && state.firstOperand !== null) {
        return {
          ...state,
          operator: action.operator,
          expression: `${state.firstOperand} ${action.operator}`,
        };
      }
      return {
        ...state,
        firstOperand: currentValue,
        operator: action.operator,
        expression: `${currentValue} ${action.operator}`,
        waitingForOperand: true,
        error: null,
      };
    }

    case 'CLEAR':
      return { ...initialState };

    case 'BACKSPACE': {
      if (state.waitingForOperand || state.display.length === 1) {
        return { ...state, display: '0', waitingForOperand: false, error: null };
      }
      return { ...state, display: state.display.slice(0, -1), error: null };
    }

    case 'PERCENT': {
      const value = parseFloat(state.display);
      return { ...state, display: String(value / 100), error: null };
    }

    case 'LOADING':
      return { ...state, isLoading: true, error: null };

    case 'SET_RESULT':
      return {
        ...state,
        display: formatResult(action.result),
        expression: action.expression,
        firstOperand: null,
        operator: null,
        waitingForOperand: true,
        isLoading: false,
        error: null,
      };

    case 'SET_ERROR':
      return { ...state, error: action.error, isLoading: false, waitingForOperand: true };

    default:
      return state;
  }
}

// ─── Helpers ──────────────────────────────────────────────────────────────────

function formatResult(value: number): string {
  if (!isFinite(value)) return 'Error';
  const str = String(value);
  // Trim overly-long floating-point representations.
  return str.length > 16 ? parseFloat(value.toPrecision(12)).toString() : str;
}

// ─── Hook ─────────────────────────────────────────────────────────────────────

export function useCalculator() {
  const [state, dispatch] = useReducer(reducer, initialState);

  // Keep a ref so that stable callbacks can always read the latest state
  // without being listed as effect/memo dependencies.
  const stateRef = useRef(state);
  stateRef.current = state;

  const handleDigit = useCallback((digit: string) => dispatch({ type: 'DIGIT', digit }), []);
  const handleDecimal = useCallback(() => dispatch({ type: 'DECIMAL' }), []);
  const handleOperator = useCallback(
    (operator: Operator) => dispatch({ type: 'OPERATOR', operator }),
    [],
  );
  const handleClear = useCallback(() => dispatch({ type: 'CLEAR' }), []);
  const handleBackspace = useCallback(() => dispatch({ type: 'BACKSPACE' }), []);
  const handlePercent = useCallback(() => dispatch({ type: 'PERCENT' }), []);

  const handleEquals = useCallback(async () => {
    const { firstOperand, operator, display } = stateRef.current;
    if (firstOperand === null || operator === null) return;

    const secondOperand = parseFloat(display);
    const operation = operatorToApiOp[operator];
    const expression = `${firstOperand} ${operator} ${display} =`;

    dispatch({ type: 'LOADING' });
    try {
      const res = await calculate({ operation, a: firstOperand, b: secondOperand });
      if (res.error) {
        dispatch({ type: 'SET_ERROR', error: res.error });
      } else {
        dispatch({ type: 'SET_RESULT', result: res.result, expression });
      }
    } catch {
      dispatch({ type: 'SET_ERROR', error: 'Network error' });
    }
  }, []);

  const handleSqrt = useCallback(async () => {
    const { display } = stateRef.current;
    const value = parseFloat(display);
    const expression = `√(${display}) =`;

    dispatch({ type: 'LOADING' });
    try {
      const res = await calculate({ operation: 'sqrt', a: value, b: 0 });
      if (res.error) {
        dispatch({ type: 'SET_ERROR', error: res.error });
      } else {
        dispatch({ type: 'SET_RESULT', result: res.result, expression });
      }
    } catch {
      dispatch({ type: 'SET_ERROR', error: 'Network error' });
    }
  }, []);

  return {
    state,
    handleDigit,
    handleDecimal,
    handleOperator,
    handleClear,
    handleBackspace,
    handlePercent,
    handleEquals,
    handleSqrt,
  };
}
