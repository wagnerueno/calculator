import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, it, expect, vi, beforeEach } from 'vitest';
import { Calculator } from './Calculator';
import * as api from '../../services/api';

vi.mock('../../services/api');
const mockCalculate = vi.mocked(api.calculate);

describe('Calculator', () => {
  beforeEach(() => vi.clearAllMocks());

  it('renders initial display as "0"', () => {
    render(<Calculator />);
    expect(screen.getByTestId('display')).toHaveTextContent('0');
  });

  it('shows digits as they are pressed', async () => {
    const user = userEvent.setup();
    render(<Calculator />);

    await user.click(screen.getByRole('button', { name: '4' }));
    await user.click(screen.getByRole('button', { name: '2' }));

    expect(screen.getByTestId('display')).toHaveTextContent('42');
  });

  it('clears display on C', async () => {
    const user = userEvent.setup();
    render(<Calculator />);

    await user.click(screen.getByRole('button', { name: '9' }));
    await user.click(screen.getByRole('button', { name: 'clear' }));

    expect(screen.getByTestId('display')).toHaveTextContent('0');
  });

  it('removes last digit on backspace', async () => {
    const user = userEvent.setup();
    render(<Calculator />);

    await user.click(screen.getByRole('button', { name: '1' }));
    await user.click(screen.getByRole('button', { name: '2' }));
    await user.click(screen.getByRole('button', { name: 'backspace' }));

    expect(screen.getByTestId('display')).toHaveTextContent('1');
  });

  it('computes 5 + 3 = 8 via API', async () => {
    mockCalculate.mockResolvedValue({ result: 8 });
    const user = userEvent.setup();
    render(<Calculator />);

    await user.click(screen.getByRole('button', { name: '5' }));
    await user.click(screen.getByRole('button', { name: 'add' }));
    await user.click(screen.getByRole('button', { name: '3' }));
    await user.click(screen.getByRole('button', { name: 'equals' }));

    await waitFor(() => expect(screen.getByTestId('display')).toHaveTextContent('8'));
    expect(mockCalculate).toHaveBeenCalledWith({ operation: 'add', a: 5, b: 3 });
  });

  it('shows error message on domain error', async () => {
    mockCalculate.mockResolvedValue({ result: 0, error: 'division by zero' });
    const user = userEvent.setup();
    render(<Calculator />);

    await user.click(screen.getByRole('button', { name: '5' }));
    await user.click(screen.getByRole('button', { name: 'divide' }));
    await user.click(screen.getByRole('button', { name: '0' }));
    await user.click(screen.getByRole('button', { name: 'equals' }));

    await waitFor(() => expect(screen.getByTestId('error')).toBeInTheDocument());
    expect(screen.getByTestId('error')).toHaveTextContent('division by zero');
  });

  it('computes sqrt via API', async () => {
    mockCalculate.mockResolvedValue({ result: 3 });
    const user = userEvent.setup();
    render(<Calculator />);

    await user.click(screen.getByRole('button', { name: '9' }));
    await user.click(screen.getByRole('button', { name: 'square root' }));

    await waitFor(() => expect(screen.getByTestId('display')).toHaveTextContent('3'));
    expect(mockCalculate).toHaveBeenCalledWith({ operation: 'sqrt', a: 9, b: 0 });
  });

  it('highlights the active operator button', async () => {
    const user = userEvent.setup();
    render(<Calculator />);

    await user.click(screen.getByRole('button', { name: '5' }));
    await user.click(screen.getByRole('button', { name: 'add' }));

    expect(screen.getByRole('button', { name: 'add' })).toHaveAttribute('aria-pressed', 'true');
  });
});
