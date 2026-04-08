// Package calculator implements pure arithmetic business logic for the
// calculator application. All functions are stateless and free of I/O
// concerns, making them straightforward to unit-test.
package calculator

import (
	"errors"
	"math"
)

// Operation represents a supported calculator operation.
type Operation string

const (
	Add      Operation = "add"
	Subtract Operation = "subtract"
	Multiply Operation = "multiply"
	Divide   Operation = "divide"
	Power    Operation = "power"
	Sqrt     Operation = "sqrt"
	Percent  Operation = "percent"
)

// Sentinel errors allow callers to use errors.Is for precise matching.
var (
	ErrDivisionByZero = errors.New("division by zero")
	ErrNegativeSqrt   = errors.New("cannot compute square root of a negative number")
	ErrUnknownOp      = errors.New("unknown operation")
)

// Calculate executes op on operands a and b and returns the result.
//
// For unary operations (Sqrt, Percent) only a is meaningful; b is ignored.
func Calculate(op Operation, a, b float64) (float64, error) {
	switch op {
	case Add:
		return a + b, nil
	case Subtract:
		return a - b, nil
	case Multiply:
		return a * b, nil
	case Divide:
		if b == 0 {
			return 0, ErrDivisionByZero
		}
		return a / b, nil
	case Power:
		return math.Pow(a, b), nil
	case Sqrt:
		if a < 0 {
			return 0, ErrNegativeSqrt
		}
		return math.Sqrt(a), nil
	case Percent:
		// Converts a number to its percentage equivalent (e.g. 50 → 0.5).
		return a / 100, nil
	default:
		return 0, ErrUnknownOp
	}
}
