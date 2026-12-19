/**
 * @fileoverview Native `TrackScenario` definitions for all 8 Backend/DB scenarios.
 * Directly implements the generic runner contract with zero adapter wrapping.
 *
 * @example
 * ```ts
 * import { createBackendDbTrackScenarios } from "@tracks/backend-db";
 * import { TrackRegistry } from "@services/runner";
 *
 * const registry = new TrackRegistry(createBackendDbTrackScenarios());
 * const checkout = registry.getById("order_create");
 * ```
 */

import type { StepTrace, TrackScenario } from "@services/runner/types";
import { evaluateBackendDbScenario, type BackendDbScenarioSpec } from "./evaluator";
import { BACKEND_DB_EDGES, BACKEND_DB_NODES } from "./nodes";
import { BACKEND_DB_PARAMETERS, getDefaultBackendParams } from "./parameters";

function baseClientStep(summary: string, payload: Record<string, unknown>): StepTrace {
  return { nodeIndex: 0, title: "Client Application", summary, status: "OK", payload };
}

function baseDnsStep(): StepTrace {
  return {
    nodeIndex: 1,
    title: "DNS & TLS 1.3 Handshake",
    summary: "DNS resolves api.cloudcrane.ai; completes 1-RTT TLS 1.3 cryptographic session.",
    status: "OK",
    metrics: { queryMs: 4, handshakeMs: 38 },
    payload: {
      dns: { domain: "api.cloudcrane.ai", resolvedIp: "198.51.100.1", dnsSec: true },
      tls: { version: "TLS 1.3", cipher: "TLS_AES_256_GCM_SHA384" },
    },
  };
}

function baseLbStep(): StepTrace {
  return {
    nodeIndex: 2,
    title: "Load Balancer (Edge LB)",
    summary: "L4/L7 distributor performs round-robin routing and attaches X-Forwarded-For.",
    status: "OK",
    payload: { lb: { algorithm: "round-robin", healthCheck: "HTTP 200 OK" } },
  };
}

function buildScenario(spec: BackendDbScenarioSpec): TrackScenario {
  return {
    id: spec.id,
    trackId: "backend-db",
    level: 1,
    name: spec.rootCauseTitle,
    summary: spec.rootCauseSummary,
    roundtrip: true,
    nodes: BACKEND_DB_NODES,
    edges: BACKEND_DB_EDGES,
    parameters: BACKEND_DB_PARAMETERS,
    defaultParams: spec.defaultParams,
    evaluate: (mode, params) => evaluateBackendDbScenario(spec, mode, params),
  };
}

const SPECS: BackendDbScenarioSpec[] = [
  {
    id: "order_create",
    httpCode: "201",
    haltNode: 5,
    resultStatus: "HALTED_SUCCESS",
    rootCauseTitle: "Happy Path (Standard Checkout)",
    rootCauseSummary: "Full end-to-end checkout flow committing an ACID order transaction to PostgreSQL.",
    defaultParams: getDefaultBackendParams("order_create"),
    baseSteps: {
      0: baseClientStep("Browser constructs POST /api/v1/checkout with Bearer JWT and Idempotency-Key.", {
        method: "POST",
        url: "/api/v1/checkout",
      }),
      1: baseDnsStep(),
      2: baseLbStep(),
      3: {
        nodeIndex: 3,
        title: "API Gateway (Nginx / Envoy)",
        summary: "Enforces Token Bucket rate limiting, checks Idempotency cache, forwards downstream.",
        status: "OK",
        metrics: { rateLimitRemaining: 98, rateLimitCapacity: 100 },
        payload: { gateway: { corsAllowed: true, rateLimitRemaining: 98 } },
      },
      4: {
        nodeIndex: 4,
        title: "Backend / Auth Controller",
        summary: "Validates JWT signature, confirms role 'member', and dispatches SQL transaction.",
        status: "OK",
        payload: { backend: { authStatus: "AUTHENTICATED", userRole: "member" } },
      },
      5: {
        nodeIndex: 5,
        title: "Database (PostgreSQL 16)",
        summary: "Acquires connection pool lease, commits ACID INSERT, returns HTTP 201 Created.",
        status: "OK",
        metrics: { executionMs: 8, rowsAffected: 1 },
        payload: { response: { statusCode: 201, statusText: "Created" } },
      },
    },
  },
  {
    id: "auth_token_expired",
    httpCode: "401",
    haltNode: 4,
    resultStatus: "HALTED_ERROR",
    rootCauseTitle: "Expired Bearer Token",
    rootCauseSummary: "Authentication failure: JWT verification expires at Node 05 Backend Controller.",
    defaultParams: getDefaultBackendParams("auth_token_expired"),
    baseSteps: {
      0: baseClientStep("Client sends POST /checkout with an expired Bearer JWT token.", {
        method: "POST",
        url: "/api/v1/checkout",
      }),
      1: baseDnsStep(),
      2: baseLbStep(),
      3: {
        nodeIndex: 3,
        title: "API Gateway (Nginx)",
        summary: "Validates SSL and rate limits, forwards request to backend.",
        status: "OK",
        payload: { gateway: { rateLimitRemaining: 94 } },
      },
      4: {
        nodeIndex: 4,
        title: "Backend / Auth Controller",
        summary: "JWT expired (TokenExpiredError). Request rejected with HTTP 401 before DB.",
        status: "ERROR",
        payload: { response: { statusCode: 401, statusText: "Unauthorized" } },
      },
      5: {
        nodeIndex: 5,
        title: "Database (PostgreSQL)",
        summary: "UNREACHED: Pipeline halted at Backend Controller; zero SQL executed.",
        status: "WARN",
        payload: {},
      },
    },
  },
  {
    id: "rbac_restriction",
    httpCode: "403",
    haltNode: 4,
    resultStatus: "HALTED_ERROR",
    rootCauseTitle: "RBAC Role Restriction (Viewer)",
    rootCauseSummary: "Authorization failure: authenticated user with 'viewer' role denied mutating POST.",
    defaultParams: getDefaultBackendParams("rbac_restriction"),
    baseSteps: {
      0: baseClientStep("Client sends checkout request with valid JWT for read-only role 'viewer'.", {
        method: "POST",
        url: "/api/v1/checkout",
      }),
      1: baseDnsStep(),
      2: baseLbStep(),
      3: {
        nodeIndex: 3,
        title: "API Gateway",
        summary: "Passes perimeter checks and forwards request to backend.",
        status: "OK",
        payload: { gateway: { rateLimitRemaining: 92 } },
      },
      4: {
        nodeIndex: 4,
        title: "Backend / Auth Controller",
        summary: "RBAC guard rejects 'viewer' role (mutation requires 'member' or 'admin').",
        status: "ERROR",
        payload: { response: { statusCode: 403, statusText: "Forbidden" } },
      },
      5: {
        nodeIndex: 5,
        title: "Database (PostgreSQL)",
        summary: "UNREACHED: Mutation rejected at RBAC security layer.",
        status: "WARN",
        payload: {},
      },
    },
  },
  {
    id: "token_bucket_empty",
    httpCode: "429",
    haltNode: 3,
    resultStatus: "HALTED_ERROR",
    rootCauseTitle: "Token Bucket Rate Limiting",
    rootCauseSummary: "Perimeter defense: burst traffic depletes Token Bucket at Node 04 API Gateway.",
    defaultParams: getDefaultBackendParams("token_bucket_empty"),
    baseSteps: {
      0: baseClientStep("Client dispatches rapid successive requests exceeding rate limits.", {
        method: "POST",
        url: "/api/v1/checkout",
      }),
      1: baseDnsStep(),
      2: baseLbStep(),
      3: {
        nodeIndex: 3,
        title: "API Gateway (Token Bucket Filter)",
        summary: "Token Bucket empty (0/5). Request dropped with HTTP 429 and Retry-After: 1.",
        status: "ERROR",
        metrics: { rateLimitRemaining: 0, rateLimitCapacity: 5 },
        payload: { response: { statusCode: 429, statusText: "Too Many Requests" } },
      },
      4: {
        nodeIndex: 4,
        title: "Backend / Auth Controller",
        summary: "UNREACHED: Protected from burst traffic spike.",
        status: "WARN",
        payload: {},
      },
      5: {
        nodeIndex: 5,
        title: "Database (PostgreSQL)",
        summary: "UNREACHED: Protected from downstream overload.",
        status: "WARN",
        payload: {},
      },
    },
  },
  {
    id: "db_pool_timeout",
    httpCode: "504",
    haltNode: 5,
    resultStatus: "HALTED_ERROR",
    rootCauseTitle: "DB Connection Pool Timeout",
    rootCauseSummary: "Connection starvation exceeds 5000ms SLA at Node 06 Database.",
    defaultParams: getDefaultBackendParams("db_pool_timeout"),
    baseSteps: {
      0: baseClientStep("Client sends checkout request during high database load.", {
        method: "POST",
        url: "/api/v1/checkout",
      }),
      1: baseDnsStep(),
      2: baseLbStep(),
      3: {
        nodeIndex: 3,
        title: "API Gateway",
        summary: "Routes request downstream with 5000ms upstream SLA timeout.",
        status: "OK",
        payload: { gateway: { timeoutMs: 5000 } },
      },
      4: {
        nodeIndex: 4,
        title: "Backend / Auth Controller",
        summary: "Authenticates request and awaits free PostgreSQL pool connection.",
        status: "OK",
        payload: { backend: { poolWaitMs: 5000 } },
      },
      5: {
        nodeIndex: 5,
        title: "Database (PostgreSQL Pool)",
        summary: "Connection pool exhausted after 5000ms SLA. Returns HTTP 504 Gateway Timeout.",
        status: "ERROR",
        metrics: { executionMs: 5000 },
        payload: { response: { statusCode: 504, statusText: "Gateway Timeout" } },
      },
    },
  },
  {
    id: "query_degraded",
    httpCode: "200",
    haltNode: 5,
    resultStatus: "HALTED_SUCCESS",
    rootCauseTitle: "Slow Query Latency (Degraded)",
    rootCauseSummary: "Unindexed full table scan completes with X-Query-Time: 1200ms warning.",
    defaultParams: getDefaultBackendParams("query_degraded"),
    baseSteps: {
      0: baseClientStep("Client queries order history endpoint.", {
        method: "GET",
        url: "/api/v1/orders",
      }),
      1: baseDnsStep(),
      2: baseLbStep(),
      3: {
        nodeIndex: 3,
        title: "API Gateway",
        summary: "Passes GET request to backend.",
        status: "OK",
        payload: {},
      },
      4: {
        nodeIndex: 4,
        title: "Backend / Auth Controller",
        summary: "Executes unindexed lookup against orders table.",
        status: "OK",
        payload: {},
      },
      5: {
        nodeIndex: 5,
        title: "Database (Full Table Scan)",
        summary: "Query completes in 1200ms with X-Performance-Warning header (HTTP 200).",
        status: "WARN",
        metrics: { executionMs: 1200 },
        payload: { response: { statusCode: 200, statusText: "OK" } },
      },
    },
  },
  {
    id: "idempotency_cache",
    httpCode: "200",
    haltNode: 3,
    resultStatus: "HALTED_SUCCESS",
    rootCauseTitle: "Idempotency Replay (UUID Cache Hit)",
    rootCauseSummary: "Duplicate UUID request served from Gateway cache without touching Backend or DB.",
    defaultParams: getDefaultBackendParams("idempotency_cache"),
    baseSteps: {
      0: baseClientStep("Client retries POST /checkout with the same Idempotency-Key UUID.", {
        method: "POST",
        url: "/api/v1/checkout",
      }),
      1: baseDnsStep(),
      2: baseLbStep(),
      3: {
        nodeIndex: 3,
        title: "API Gateway (Idempotency Cache)",
        summary: "Cache HIT on Idempotency-Key. Returns cached HTTP 200 replay immediately.",
        status: "OK",
        metrics: { cacheHit: "true" },
        payload: { response: { statusCode: 200, statusText: "OK (Replay)" } },
      },
      4: {
        nodeIndex: 4,
        title: "Backend / Auth Controller",
        summary: "UNREACHED: Duplicate request short-circuited at gateway.",
        status: "WARN",
        payload: {},
      },
      5: {
        nodeIndex: 5,
        title: "Database (PostgreSQL)",
        summary: "UNREACHED: Double-charge prevented via Idempotency-Key.",
        status: "WARN",
        payload: {},
      },
    },
  },
  {
    id: "optimistic_lock_cas",
    httpCode: "409",
    haltNode: 5,
    resultStatus: "HALTED_ERROR",
    rootCauseTitle: "CAS Optimistic Concurrency Conflict",
    rootCauseSummary: "Version mismatch on concurrent inventory update returns HTTP 409 Conflict.",
    defaultParams: getDefaultBackendParams("optimistic_lock_cas"),
    baseSteps: {
      0: baseClientStep("Client submits inventory update with stale row version=1.", {
        method: "POST",
        url: "/api/v1/inventory",
      }),
      1: baseDnsStep(),
      2: baseLbStep(),
      3: {
        nodeIndex: 3,
        title: "API Gateway",
        summary: "Routes request downstream to backend.",
        status: "OK",
        payload: {},
      },
      4: {
        nodeIndex: 4,
        title: "Backend / Auth Controller",
        summary: "Executes conditional UPDATE ... WHERE version = 1.",
        status: "OK",
        payload: {},
      },
      5: {
        nodeIndex: 5,
        title: "Database (CAS Conflict)",
        summary: "CAS mismatch (current version=2, 0 rows affected). Returns HTTP 409 Conflict.",
        status: "ERROR",
        metrics: { casVersion: 2, rowsAffected: 0 },
        payload: { response: { statusCode: 409, statusText: "Conflict" } },
      },
    },
  },
];

/** All 8 native Backend/DB `TrackScenario` definitions. */
export const BACKEND_DB_SCENARIOS: TrackScenario[] = SPECS.map(buildScenario);

/** Returns a fresh array of all native Backend/DB `TrackScenario` modules. */
export function createBackendDbTrackScenarios(): TrackScenario[] {
  return [...BACKEND_DB_SCENARIOS];
}
