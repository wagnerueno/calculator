# Calculator — Full-Stack Application

A full-stack calculator built with a **React + TypeScript** frontend and a **Go** REST API backend.

---

## Contents

- [Architecture overview](#architecture-overview)
- [Setup — manual](#setup--manual)
- [Prompts used (AI tooling)](#prompts-used-ai-tooling)
- [Setup — Docker](#setup--docker)
- [Running tests](#running-tests)
- [API reference](#api-reference)
- [Design decisions](#design-decisions)

---

## Architecture overview

```
calculator/
├── backend/          # Go REST API (standard library only)
│   ├── main.go
│   ├── internal/
│   │   ├── calculator/   # Pure arithmetic logic + tests
│   │   └── handler/      # HTTP handlers + tests
│   └── Dockerfile
├── frontend/         # Vite + React + TypeScript SPA
│   ├── src/
│   │   ├── services/api.ts          # fetch wrapper
│   │   ├── hooks/useCalculator.ts   # useReducer-based state machine
│   │   └── components/
│   │       ├── Calculator/
│   │       ├── Display/
│   │       └── Button/
│   ├── nginx.conf
│   └── Dockerfile
└── docker-compose.yml
```

---

## Setup — manual

### Prerequisites

| Tool | Minimum version |
|------|----------------|
| Go   | 1.22           |
| Node | 20             |
| npm  | 10             |

### 1 · Backend

```bash
cd backend
go run ./...
# API listens on http://localhost:8080
```

### 2 · Frontend

```bash
cd frontend
npm install
npm run dev
# Dev server on http://localhost:5173
# /api/* is proxied to http://localhost:8080 by the Vite dev-server
```

> Open **http://localhost:5173** in your browser.

---

## Setup — Docker

```bash
docker-compose up --build
```

| Service  | URL                        |
|----------|---------------------------|
| Frontend | http://localhost:3000      |
| Backend  | http://localhost:8080      |

The nginx reverse-proxy inside the frontend container forwards `/api/*` requests to the backend container, so no CORS configuration is needed in production.

---

## Running tests

### Backend

```bash
cd backend
go test ./... -v -cover
```

### Frontend

```bash
cd frontend
npm test              # single run
npm run test:watch    # watch mode
npm run test:coverage # with HTML coverage report (coverage/)
```

---

## API reference

### `POST /api/calculate`

Performs a single arithmetic operation.

#### Request body

```json
{
  "operation": "add",
  "a": 10,
  "b": 3
}
```

| Field | Type | Description |
|-------|------|-------------|
| `operation` | string | One of: `add`, `subtract`, `multiply`, `divide`, `power`, `sqrt`, `percent` |
| `a` | number | First operand (only operand for unary ops) |
| `b` | number | Second operand (ignored for `sqrt` and `percent`) |

#### Successful response — HTTP 200

```json
{ "result": 13 }
```

#### Domain error — HTTP 422

```json
{ "error": "division by zero" }
```

#### Input error — HTTP 400

```json
{ "error": "invalid request body" }
```

#### Examples

```bash
# Addition
curl -s -X POST http://localhost:8080/api/calculate \
  -H 'Content-Type: application/json' \
  -d '{"operation":"add","a":5,"b":3}'
# {"result":8}

# Division by zero
curl -s -X POST http://localhost:8080/api/calculate \
  -H 'Content-Type: application/json' \
  -d '{"operation":"divide","a":5,"b":0}'
# {"error":"division by zero"}

# Square root
curl -s -X POST http://localhost:8080/api/calculate \
  -H 'Content-Type: application/json' \
  -d '{"operation":"sqrt","a":144,"b":0}'
# {"result":12}

# Power
curl -s -X POST http://localhost:8080/api/calculate \
  -H 'Content-Type: application/json' \
  -d '{"operation":"power","a":2,"b":10}'
# {"result":1024}
```

### `GET /health`

Liveness probe.

```bash
curl http://localhost:8080/health
# {"status":"ok"}
```

---

## Design decisions

### Single endpoint over resource-per-operation

A single `POST /api/calculate` endpoint with an `operation` discriminator is simpler to consume from the frontend and easier to extend than a separate URL for every operation. The tradeoff (less REST-purity) is acceptable for a calculator domain.

### Go standard library only

No external HTTP framework was introduced. The problem space fits cleanly into `net/http`, which keeps the dependency graph minimal and the build fast.

### `useReducer` state machine on the frontend

Calculator state (current display, pending operand, selected operator) transitions follow clear rules that map naturally to a reducer. This makes the logic easy to test in isolation with `renderHook` without needing a real browser.

### Vite dev-proxy instead of CORS in development

Rather than opening the backend to all origins permanently, the Vite dev-server proxy forwards `/api/*` to `localhost:8080`. In Docker the same is achieved with an nginx `proxy_pass`. The backend CORS middleware uses `*` only as a development convenience; a production deployment should restrict it to the actual frontend origin.

### Operator display symbols as internal representation

The hook stores operators as Unicode symbols (`+`, `−`, `×`, `÷`, `^`) rather than ASCII equivalents, so no mapping is needed when building the expression string for the display. A separate `operatorToApiOp` map translates to the backend's string enum when making API calls.

### Keyboard support

The `Calculator` component attaches a single `keydown` listener that maps physical keys to the same handler functions used by the buttons, so the calculator is fully usable without a mouse.

### Responsive design

The layout is driven by two CSS custom properties (`--btn-size: 72px`, `--gap: 12px`).
A single `@media (max-width: 400px)` breakpoint redefines them so that the four-column button grid
always fills the available viewport width on small phones, with no horizontal overflow:

```css
--btn-size: calc((100vw - 16px - 5 * var(--gap)) / 4);
--gap: 8px;
```

`Calculator.module.css` also sets `max-width: calc(100vw - 2rem)` as a safety clamp on
intermediate screen sizes.

### Limitations / assumptions

- **No calculation history panel** – deferred to keep scope tight.
- **Pressing `=` without a pending operation is a no-op** – no "repeat last operation" behaviour.
- **`percent` is a unary converter** (`50 → 0.5`); it does not implement the "X% of Y" pattern.
- **CORS `Allow-Origin: *`** is fine for a take-home exercise; tighten it before any real deployment.

---

## Prompts used (AI tooling)

All prompts were sent to **GitHub Copilot (Claude Sonnet 4.6)** inside VS Code.

### Prompt 1 — Generate the full project

> In this project, starting from scratch, we have the following guidelines:
>
> Objective  
> Build a full-stack calculator application with a React frontend and a backend microservice. The frontend should consume the backend API to perform basic and advanced arithmetic operations. Focus on clean design, maintainable code, and testable architecture.
>
> Requirements  
> Functional  
> Operations: Addition, Subtraction, Multiplication, Division  
> Optional: Exponentiation, Square Root, Percentage  
> Frontend (React): Intuitive UI for entering input and displaying results. Input validation and error handling. Responsive design (basic mobile support).  
> Backend (REST API): Expose endpoints for calculator operations. Validate input and handle edge cases (division by zero, invalid data). Return results in JSON format.  
> Non-Functional: Clean, readable, and idiomatic code (frontend and backend). Unit tests covering key functionality for both layers. Documentation: setup instructions, API usage, and design rationale. Optional: Dockerfile for full-stack deployment.  
> Constraints: Frontend: React (TypeScript preferred). Backend: Go is preferred.  
> Deliverables: Git repository with frontend and backend code. README with setup instructions, API examples, and design decisions. Unit tests and coverage report. Optional: Dockerfile to run frontend + backend together.  
> Instructions: Use any AI tooling you would like. Spend ~2–4 hours on this assignment. Prioritize correctness, clarity, and maintainability over extra features. Push your solution to GitHub, GitLab, or another Git repository. Share the repository link with us for evaluation. Share any prompts that you used in your work. Make sure your README includes: Setup instructions. How to run the frontend and backend. Examples of API calls. Design decisions or assumptions.

### Prompt 2 — Self-evaluation against the spec

> Check exercise_instructions.txt and verify that everything was addressed. Do this as if you were evaluating a candidate's test.

### Prompt 3 — Fix responsive design gap

> Correct the gap 1

### Prompt 4 — Document prompts in README

> Share in readme file all the prompts I used here




