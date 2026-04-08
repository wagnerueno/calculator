// Package handler exposes HTTP handlers for the calculator REST API.
package handler

import (
	"encoding/json"
	"net/http"

	"calculator/backend/internal/calculator"
)

// CalculateRequest is the expected JSON body for POST /api/calculate.
type CalculateRequest struct {
	Operation string  `json:"operation"`
	A         float64 `json:"a"`
	B         float64 `json:"b"`
}

// CalculateResponse is the JSON body returned by POST /api/calculate.
type CalculateResponse struct {
	Result float64 `json:"result"`
	Error  string  `json:"error,omitempty"`
}

// Calculate handles POST /api/calculate.
//
// Errors:
//   - 400 Bad Request  – malformed JSON body.
//   - 405 Method Not Allowed – request is not POST.
//   - 422 Unprocessable Entity – valid JSON but domain error
//     (e.g. division by zero, unknown operation).
func Calculate(w http.ResponseWriter, r *http.Request) {
	writeJSON := func(status int, v any) {
		w.Header().Set("Content-Type", "application/json")
		w.WriteHeader(status)
		_ = json.NewEncoder(w).Encode(v)
	}

	if r.Method != http.MethodPost {
		writeJSON(http.StatusMethodNotAllowed, CalculateResponse{Error: "method not allowed"})
		return
	}

	var req CalculateRequest
	if err := json.NewDecoder(r.Body).Decode(&req); err != nil {
		writeJSON(http.StatusBadRequest, CalculateResponse{Error: "invalid request body"})
		return
	}

	result, err := calculator.Calculate(calculator.Operation(req.Operation), req.A, req.B)
	if err != nil {
		writeJSON(http.StatusUnprocessableEntity, CalculateResponse{Error: err.Error()})
		return
	}

	writeJSON(http.StatusOK, CalculateResponse{Result: result})
}

// Health handles GET /health – a simple liveness probe.
func Health(w http.ResponseWriter, _ *http.Request) {
	w.Header().Set("Content-Type", "application/json")
	_, _ = w.Write([]byte(`{"status":"ok"}`))
}
