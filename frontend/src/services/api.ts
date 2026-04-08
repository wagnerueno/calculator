/**
 * Supported calculator operations, matching the backend's Operation type.
 */
export type Operation =
  | 'add'
  | 'subtract'
  | 'multiply'
  | 'divide'
  | 'power'
  | 'sqrt'
  | 'percent';

export interface CalculateRequest {
  operation: Operation;
  /** First operand (the only operand for unary operations). */
  a: number;
  /** Second operand (ignored for unary operations). */
  b: number;
}

export interface CalculateResponse {
  result: number;
  /** Present when the backend returns a domain error (HTTP 422). */
  error?: string;
}

/**
 * Base URL for API calls.
 *
 * In development the Vite dev-server proxy forwards /api/* to localhost:8080,
 * so an empty base works.  Override with VITE_API_URL for other deployments.
 */
const API_BASE = (import.meta.env.VITE_API_URL ?? '').replace(/\/$/, '');

/**
 * Sends a calculate request to the backend and returns the parsed response.
 *
 * @throws {Error} on network or unexpected server errors (non-422 statuses).
 */
export async function calculate(req: CalculateRequest): Promise<CalculateResponse> {
  const response = await fetch(`${API_BASE}/api/calculate`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(req),
  });

  // 422 is a domain error (e.g. division by zero) — still valid JSON.
  if (!response.ok && response.status !== 422) {
    throw new Error(`Server error: ${response.status}`);
  }

  return response.json() as Promise<CalculateResponse>;
}
