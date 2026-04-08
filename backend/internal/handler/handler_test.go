package handler_test

import (
	"bytes"
	"encoding/json"
	"net/http"
	"net/http/httptest"
	"testing"

	"calculator/backend/internal/handler"
)

func TestCalculate(t *testing.T) {
	t.Parallel()

	tests := []struct {
		name           string
		method         string
		body           any
		wantStatus     int
		wantResult     *float64
		wantErrContain string
	}{
		// ── Happy-path operations ──────────────────────────────────────────────
		{
			name:       "add",
			method:     http.MethodPost,
			body:       map[string]any{"operation": "add", "a": 3, "b": 5},
			wantStatus: http.StatusOK,
			wantResult: fp(8),
		},
		{
			name:       "subtract",
			method:     http.MethodPost,
			body:       map[string]any{"operation": "subtract", "a": 10, "b": 3},
			wantStatus: http.StatusOK,
			wantResult: fp(7),
		},
		{
			name:       "multiply",
			method:     http.MethodPost,
			body:       map[string]any{"operation": "multiply", "a": 4, "b": 5},
			wantStatus: http.StatusOK,
			wantResult: fp(20),
		},
		{
			name:       "divide",
			method:     http.MethodPost,
			body:       map[string]any{"operation": "divide", "a": 10, "b": 2},
			wantStatus: http.StatusOK,
			wantResult: fp(5),
		},
		{
			name:       "power",
			method:     http.MethodPost,
			body:       map[string]any{"operation": "power", "a": 2, "b": 10},
			wantStatus: http.StatusOK,
			wantResult: fp(1024),
		},
		{
			name:       "sqrt",
			method:     http.MethodPost,
			body:       map[string]any{"operation": "sqrt", "a": 9, "b": 0},
			wantStatus: http.StatusOK,
			wantResult: fp(3),
		},
		{
			name:       "percent",
			method:     http.MethodPost,
			body:       map[string]any{"operation": "percent", "a": 50, "b": 0},
			wantStatus: http.StatusOK,
			wantResult: fp(0.5),
		},

		// ── Domain errors → 422 ───────────────────────────────────────────────
		{
			name:           "divide by zero",
			method:         http.MethodPost,
			body:           map[string]any{"operation": "divide", "a": 5, "b": 0},
			wantStatus:     http.StatusUnprocessableEntity,
			wantErrContain: "division by zero",
		},
		{
			name:           "sqrt of negative",
			method:         http.MethodPost,
			body:           map[string]any{"operation": "sqrt", "a": -4, "b": 0},
			wantStatus:     http.StatusUnprocessableEntity,
			wantErrContain: "negative",
		},
		{
			name:           "unknown operation",
			method:         http.MethodPost,
			body:           map[string]any{"operation": "foobar", "a": 1, "b": 2},
			wantStatus:     http.StatusUnprocessableEntity,
			wantErrContain: "unknown",
		},

		// ── Input errors → 400 / 405 ──────────────────────────────────────────
		{
			name:           "invalid JSON body",
			method:         http.MethodPost,
			body:           "not json at all",
			wantStatus:     http.StatusBadRequest,
			wantErrContain: "invalid",
		},
		{
			name:           "wrong HTTP method",
			method:         http.MethodGet,
			wantStatus:     http.StatusMethodNotAllowed,
			wantErrContain: "method not allowed",
		},
	}

	for _, tt := range tests {
		tt := tt
		t.Run(tt.name, func(t *testing.T) {
			t.Parallel()

			bodyBytes := marshalBody(t, tt.body)
			req := httptest.NewRequest(tt.method, "/api/calculate", bytes.NewReader(bodyBytes))
			req.Header.Set("Content-Type", "application/json")
			rec := httptest.NewRecorder()

			handler.Calculate(rec, req)

			if rec.Code != tt.wantStatus {
				t.Errorf("status = %d, want %d (body: %s)", rec.Code, tt.wantStatus, rec.Body.String())
			}

			var resp handler.CalculateResponse
			if err := json.NewDecoder(rec.Body).Decode(&resp); err != nil {
				t.Fatalf("could not decode response: %v", err)
			}

			if tt.wantResult != nil && resp.Result != *tt.wantResult {
				t.Errorf("result = %v, want %v", resp.Result, *tt.wantResult)
			}

			if tt.wantErrContain != "" && resp.Error == "" {
				t.Errorf("expected error containing %q but got empty error field", tt.wantErrContain)
			}
		})
	}
}

// ── helpers ───────────────────────────────────────────────────────────────────

func fp(f float64) *float64 { return &f }

func marshalBody(t *testing.T, body any) []byte {
	t.Helper()
	if body == nil {
		return []byte{}
	}
	if s, ok := body.(string); ok {
		// Pass raw strings through so we can test invalid JSON payloads.
		return []byte(s)
	}
	b, err := json.Marshal(body)
	if err != nil {
		t.Fatalf("marshalBody: %v", err)
	}
	return b
}
