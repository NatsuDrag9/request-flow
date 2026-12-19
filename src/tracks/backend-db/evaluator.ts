/**
 * @fileoverview Native deterministic step evaluator for the `backend-db` track.
 * Computes `ScenarioEvaluation` directly from scenario specs, `mode`, and `params`
 * with zero dependency on legacy adapter helpers.
 *
 * @example
 * ```ts
 * import { evaluateBackendDbScenario } from "@tracks/backend-db/evaluator";
 * const evaluation = evaluateBackendDbScenario(spec, "breaks", spec.defaultParams);
 * ```
 */

import type {
  ResultStatus,
  ScenarioEvaluation,
  ScenarioMode,
  StepTrace,
  TrackParameterValue,
} from "@services/runner/types";

/** Base specification for a native Backend/DB scenario. */
export interface BackendDbScenarioSpec {
  id: string;
  httpCode: string;
  haltNode: number;
  resultStatus: ResultStatus;
  rootCauseTitle: string;
  rootCauseSummary: string;
  defaultParams: Record<string, TrackParameterValue>;
  baseSteps: Record<number, StepTrace>;
}

/**
 * Deterministically evaluates a Backend/DB scenario given execution `mode` and `params`.
 */
export function evaluateBackendDbScenario(
  spec: BackendDbScenarioSpec,
  mode: ScenarioMode,
  params: Record<string, TrackParameterValue>
): ScenarioEvaluation {
  const steps: Record<number, StepTrace> = {};
  for (const [k, step] of Object.entries(spec.baseSteps)) {
    steps[Number(k)] = { ...step };
  }

  let haltNode = spec.haltNode;
  let resultStatus: ResultStatus = spec.resultStatus;
  let httpCode = spec.httpCode;

  const rateLimiter = params.rateLimiter;
  const userRole = params.userRole;
  const latency = params.latency;
  const concurrency = params.concurrency;

  const rateLimitDisabled =
    rateLimiter === false ||
    (mode === "breaks" &&
      spec.id === "order_create" &&
      rateLimiter === spec.defaultParams.rateLimiter &&
      userRole === spec.defaultParams.userRole &&
      latency === spec.defaultParams.latency &&
      concurrency === spec.defaultParams.concurrency);

  if (rateLimitDisabled && (spec.id !== "token_bucket_empty" || rateLimiter === false)) {
    haltNode = 3;
    resultStatus = "HALTED_ERROR";
    httpCode = "429";
    steps[3] = {
      nodeIndex: 3,
      title: "API Gateway (Token Bucket Filter)",
      summary:
        "Token Bucket empty (0/5 tokens). Burst traffic dropped immediately with HTTP 429 and Retry-After: 1.",
      status: "ERROR",
      metrics: { rateLimitRemaining: 0, rateLimitCapacity: 5, retryAfterSec: 1 },
      payload: {
        gateway: {
          routingRule: "DROP_RATE_LIMIT_EXCEEDED",
          rateLimitRemaining: 0,
          rateLimitCapacity: 5,
          retryAfter: 1,
        },
        response: { statusCode: 429, statusText: "Too Many Requests" },
      },
    };
    steps[4] = {
      nodeIndex: 4,
      title: "Backend / Auth Controller",
      summary: "UNREACHED: Dropped at perimeter gateway to protect backend compute.",
      status: "WARN",
      payload: {},
    };
    steps[5] = {
      nodeIndex: 5,
      title: "Database (PostgreSQL)",
      summary: "UNREACHED: Protected from downstream connection overload.",
      status: "WARN",
      payload: {},
    };
  } else if (userRole === "viewer" && spec.defaultParams.userRole !== "viewer") {
    haltNode = 4;
    resultStatus = "HALTED_ERROR";
    httpCode = "403";
    steps[4] = {
      nodeIndex: 4,
      title: "Backend / Auth Controller (RBAC)",
      summary:
        "User is authenticated, but RBAC guard rejects 'viewer' (mutation requires 'member' or 'admin').",
      status: "ERROR",
      metrics: { userRole: "viewer", requiredRoles: "member, admin" },
      payload: {
        backend: { authStatus: "AUTHENTICATED", userRole: "viewer" },
        response: { statusCode: 403, statusText: "Forbidden" },
      },
    };
    steps[5] = {
      nodeIndex: 5,
      title: "Database (PostgreSQL)",
      summary: "UNREACHED: Mutation rejected at RBAC layer before executing SQL.",
      status: "WARN",
      payload: {},
    };
  } else if (latency === "lag" && spec.defaultParams.latency !== "lag") {
    haltNode = 5;
    resultStatus = "HALTED_ERROR";
    httpCode = "504";
    steps[5] = {
      nodeIndex: 5,
      title: "Database (PostgreSQL Pool Timeout)",
      summary: "Query latency spike (1.5s+) exhausted connection pool leases, causing HTTP 504.",
      status: "ERROR",
      metrics: { executionMs: 5002, poolStatus: "EXHAUSTED" },
      payload: {
        database: { engine: "PostgreSQL 16", executionMs: 5002, lockStatus: "WAIT_TIMEOUT" },
        response: { statusCode: 504, statusText: "Gateway Timeout" },
      },
    };
  } else if (concurrency === "cas" && spec.defaultParams.concurrency !== "cas") {
    haltNode = 5;
    resultStatus = "HALTED_ERROR";
    httpCode = "409";
    steps[5] = {
      nodeIndex: 5,
      title: "Database (CAS Optimistic Lock Conflict)",
      summary:
        "Concurrent write detected (version mismatch). Atomic UPDATE affected 0 rows; client receives HTTP 409.",
      status: "ERROR",
      metrics: { rowsAffected: 0, casVersion: 2 },
      payload: {
        database: { engine: "PostgreSQL 16", rowsAffected: 0, casVersion: 2 },
        response: { statusCode: 409, statusText: "Conflict" },
      },
    };
  }

  const haltStep = steps[haltNode];
  return {
    mode,
    haltNode,
    resultStatus,
    outcomeBadge: `HTTP ${httpCode}`,
    rootCauseTitle: haltStep?.title ?? spec.rootCauseTitle,
    rootCauseSummary: haltStep?.summary ?? spec.rootCauseSummary,
    steps,
  };
}
