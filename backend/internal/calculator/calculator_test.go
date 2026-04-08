package calculator_test

import (
	"errors"
	"math"
	"testing"

	"calculator/backend/internal/calculator"
)

func TestCalculate(t *testing.T) {
	t.Parallel()

	tests := []struct {
		name    string
		op      calculator.Operation
		a, b    float64
		want    float64
		wantErr error
	}{
		// ── Addition ──────────────────────────────────────────────────
		{name: "add positive integers", op: calculator.Add, a: 3, b: 5, want: 8},
		{name: "add negative integers", op: calculator.Add, a: -2, b: -3, want: -5},
		{name: "add mixed signs", op: calculator.Add, a: -10, b: 4, want: -6},
		{name: "add floats", op: calculator.Add, a: 1.5, b: 2.5, want: 4.0},
		{name: "add zero", op: calculator.Add, a: 0, b: 0, want: 0},

		// ── Subtraction ───────────────────────────────────────────────
		{name: "subtract positive", op: calculator.Subtract, a: 10, b: 3, want: 7},
		{name: "subtract negative result", op: calculator.Subtract, a: 3, b: 10, want: -7},
		{name: "subtract zero", op: calculator.Subtract, a: 5, b: 0, want: 5},

		// ── Multiplication ────────────────────────────────────────────
		{name: "multiply positive", op: calculator.Multiply, a: 4, b: 5, want: 20},
		{name: "multiply by zero", op: calculator.Multiply, a: 5, b: 0, want: 0},
		{name: "multiply negative", op: calculator.Multiply, a: -3, b: 4, want: -12},
		{name: "multiply floats", op: calculator.Multiply, a: 2.5, b: 4, want: 10},

		// ── Division ──────────────────────────────────────────────────
		{name: "divide integers", op: calculator.Divide, a: 10, b: 2, want: 5},
		{name: "divide with float result", op: calculator.Divide, a: 5, b: 2, want: 2.5},
		{name: "divide by zero", op: calculator.Divide, a: 5, b: 0, wantErr: calculator.ErrDivisionByZero},
		{name: "divide zero dividend", op: calculator.Divide, a: 0, b: 5, want: 0},

		// ── Exponentiation ────────────────────────────────────────────
		{name: "power positive exponent", op: calculator.Power, a: 2, b: 10, want: 1024},
		{name: "power zero exponent", op: calculator.Power, a: 5, b: 0, want: 1},
		{name: "power fractional exponent", op: calculator.Power, a: 4, b: 0.5, want: 2},
		{name: "power negative base", op: calculator.Power, a: -2, b: 3, want: -8},

		// ── Square Root ───────────────────────────────────────────────
		{name: "sqrt perfect square", op: calculator.Sqrt, a: 9, b: 0, want: 3},
		{name: "sqrt zero", op: calculator.Sqrt, a: 0, b: 0, want: 0},
		{name: "sqrt irrational", op: calculator.Sqrt, a: 2, b: 0, want: math.Sqrt(2)},
		{name: "sqrt negative", op: calculator.Sqrt, a: -1, b: 0, wantErr: calculator.ErrNegativeSqrt},

		// ── Percent ───────────────────────────────────────────────────
		{name: "percent 50", op: calculator.Percent, a: 50, b: 0, want: 0.5},
		{name: "percent 100", op: calculator.Percent, a: 100, b: 0, want: 1},
		{name: "percent zero", op: calculator.Percent, a: 0, b: 0, want: 0},

		// ── Unknown operation ─────────────────────────────────────────
		{name: "unknown op", op: calculator.Operation("modulo"), a: 1, b: 2, wantErr: calculator.ErrUnknownOp},
	}

	for _, tt := range tests {
		tt := tt
		t.Run(tt.name, func(t *testing.T) {
			t.Parallel()

			got, err := calculator.Calculate(tt.op, tt.a, tt.b)

			if tt.wantErr != nil {
				if !errors.Is(err, tt.wantErr) {
					t.Errorf("Calculate(%q, %v, %v) error = %v, wantErr %v",
						tt.op, tt.a, tt.b, err, tt.wantErr)
				}
				return
			}

			if err != nil {
				t.Fatalf("Calculate(%q, %v, %v) unexpected error: %v", tt.op, tt.a, tt.b, err)
			}

			if math.Abs(got-tt.want) > 1e-9 {
				t.Errorf("Calculate(%q, %v, %v) = %v, want %v", tt.op, tt.a, tt.b, got, tt.want)
			}
		})
	}
}
