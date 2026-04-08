import { describe, it, expect, vi, beforeEach } from 'vitest';
import { calculate } from './api';

describe('calculate', () => {
  beforeEach(() => {
    vi.restoreAllMocks();
  });

  it('returns result on success', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn().mockResolvedValue({
        ok: true,
        status: 200,
        json: () => Promise.resolve({ result: 8 }),
      }),
    );

    const res = await calculate({ operation: 'add', a: 3, b: 5 });
    expect(res.result).toBe(8);
    expect(fetch).toHaveBeenCalledOnce();
  });

  it('sends correct JSON body', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn().mockResolvedValue({
        ok: true,
        status: 200,
        json: () => Promise.resolve({ result: 0 }),
      }),
    );

    await calculate({ operation: 'divide', a: 10, b: 2 });

    const [, init] = (fetch as ReturnType<typeof vi.fn>).mock.calls[0] as [string, RequestInit];
    expect(JSON.parse(init.body as string)).toEqual({ operation: 'divide', a: 10, b: 2 });
  });

  it('returns error field on HTTP 422 (domain error)', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn().mockResolvedValue({
        ok: false,
        status: 422,
        json: () => Promise.resolve({ result: 0, error: 'division by zero' }),
      }),
    );

    const res = await calculate({ operation: 'divide', a: 5, b: 0 });
    expect(res.error).toBe('division by zero');
  });

  it('throws on unexpected server error', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn().mockResolvedValue({
        ok: false,
        status: 500,
        json: () => Promise.resolve({}),
      }),
    );

    await expect(calculate({ operation: 'add', a: 1, b: 2 })).rejects.toThrow('Server error: 500');
  });

  it('throws on network failure', async () => {
    vi.stubGlobal('fetch', vi.fn().mockRejectedValue(new TypeError('Failed to fetch')));

    await expect(calculate({ operation: 'add', a: 1, b: 2 })).rejects.toThrow('Failed to fetch');
  });
});
