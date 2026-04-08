import { renderHook, act } from '@testing-library/react';
import { describe, it, expect, vi, beforeEach } from 'vitest';
import { useCalculator } from './useCalculator';
import * as api from '../services/api';

vi.mock('../services/api');

const mockCalculate = vi.mocked(api.calculate);

describe('useCalculator', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  // ── Initial state ────────────────────────────────────────────────────────────
  it('starts with display "0"', () => {
    const { result } = renderHook(() => useCalculator());
    expect(result.current.state.display).toBe('0');
  });

  // ── Digit input ──────────────────────────────────────────────────────────────
  it('appends digits to display', () => {
    const { result } = renderHook(() => useCalculator());

    act(() => result.current.handleDigit('4'));
    act(() => result.current.handleDigit('2'));

    expect(result.current.state.display).toBe('42');
  });

  it('replaces "0" when first digit is not "."', () => {
    const { result } = renderHook(() => useCalculator());

    act(() => result.current.handleDigit('5'));

    expect(result.current.state.display).toBe('5');
  });

  it('handles decimal input', () => {
    const { result } = renderHook(() => useCalculator());

    act(() => result.current.handleDigit('3'));
    act(() => result.current.handleDecimal());
    act(() => result.current.handleDigit('1'));
    act(() => result.current.handleDigit('4'));

    expect(result.current.state.display).toBe('3.14');
  });

  it('does not add a second decimal point', () => {
    const { result } = renderHook(() => useCalculator());

    act(() => result.current.handleDigit('1'));
    act(() => result.current.handleDecimal());
    act(() => result.current.handleDecimal()); // duplicate

    expect(result.current.state.display).toBe('1.');
  });

  // ── Operator ─────────────────────────────────────────────────────────────────
  it('saves first operand and operator on operator press', () => {
    const { result } = renderHook(() => useCalculator());

    act(() => result.current.handleDigit('5'));
    act(() => result.current.handleOperator('+'));

    expect(result.current.state.firstOperand).toBe(5);
    expect(result.current.state.operator).toBe('+');
    expect(result.current.state.waitingForOperand).toBe(true);
  });

  it('swaps operator when pressed again before entering second operand', () => {
    const { result } = renderHook(() => useCalculator());

    act(() => result.current.handleDigit('5'));
    act(() => result.current.handleOperator('+'));
    act(() => result.current.handleOperator('×'));

    expect(result.current.state.operator).toBe('×');
  });

  // ── Equals / API call ─────────────────────────────────────────────────────────
  it('calls API with correct payload and updates display', async () => {
    mockCalculate.mockResolvedValue({ result: 8 });
    const { result } = renderHook(() => useCalculator());

    act(() => result.current.handleDigit('3'));
    act(() => result.current.handleOperator('+'));
    act(() => result.current.handleDigit('5'));

    await act(() => result.current.handleEquals());

    expect(mockCalculate).toHaveBeenCalledWith({ operation: 'add', a: 3, b: 5 });
    expect(result.current.state.display).toBe('8');
    expect(result.current.state.error).toBeNull();
  });

  it('does nothing when equals is pressed without an operator', async () => {
    const { result } = renderHook(() => useCalculator());

    act(() => result.current.handleDigit('9'));
    await act(() => result.current.handleEquals());

    expect(mockCalculate).not.toHaveBeenCalled();
    expect(result.current.state.display).toBe('9');
  });

  it('sets error on domain error (e.g. division by zero)', async () => {
    mockCalculate.mockResolvedValue({ result: 0, error: 'division by zero' });
    const { result } = renderHook(() => useCalculator());

    act(() => result.current.handleDigit('5'));
    act(() => result.current.handleOperator('÷'));
    act(() => result.current.handleDigit('0'));
    await act(() => result.current.handleEquals());

    expect(result.current.state.error).toBe('division by zero');
  });

  it('sets "Network error" on fetch failure', async () => {
    mockCalculate.mockRejectedValue(new Error('Network error'));
    const { result } = renderHook(() => useCalculator());

    act(() => result.current.handleDigit('1'));
    act(() => result.current.handleOperator('+'));
    act(() => result.current.handleDigit('1'));
    await act(() => result.current.handleEquals());

    expect(result.current.state.error).toBe('Network error');
  });

  // ── Sqrt ─────────────────────────────────────────────────────────────────────
  it('calls sqrt API and updates display', async () => {
    mockCalculate.mockResolvedValue({ result: 3 });
    const { result } = renderHook(() => useCalculator());

    act(() => result.current.handleDigit('9'));
    await act(() => result.current.handleSqrt());

    expect(mockCalculate).toHaveBeenCalledWith({ operation: 'sqrt', a: 9, b: 0 });
    expect(result.current.state.display).toBe('3');
  });

  // ── Clear ────────────────────────────────────────────────────────────────────
  it('resets all state on clear', () => {
    const { result } = renderHook(() => useCalculator());

    act(() => result.current.handleDigit('9'));
    act(() => result.current.handleOperator('+'));
    act(() => result.current.handleClear());

    expect(result.current.state.display).toBe('0');
    expect(result.current.state.firstOperand).toBeNull();
    expect(result.current.state.operator).toBeNull();
  });

  // ── Backspace ─────────────────────────────────────────────────────────────────
  it('removes last digit on backspace', () => {
    const { result } = renderHook(() => useCalculator());

    act(() => result.current.handleDigit('1'));
    act(() => result.current.handleDigit('2'));
    act(() => result.current.handleDigit('3'));
    act(() => result.current.handleBackspace());

    expect(result.current.state.display).toBe('12');
  });

  it('resets to "0" when backspace removes last character', () => {
    const { result } = renderHook(() => useCalculator());

    act(() => result.current.handleDigit('7'));
    act(() => result.current.handleBackspace());

    expect(result.current.state.display).toBe('0');
  });

  // ── Percent ───────────────────────────────────────────────────────────────────
  it('converts display value to percent', () => {
    const { result } = renderHook(() => useCalculator());

    act(() => result.current.handleDigit('5'));
    act(() => result.current.handleDigit('0'));
    act(() => result.current.handlePercent());

    expect(result.current.state.display).toBe('0.5');
  });
});
