/**
 * @fileoverview Configurable parameter definitions for the `backend-db` track.
 *
 * @example
 * ```ts
 * import { BACKEND_DB_PARAMETERS, getDefaultBackendParams } from "@tracks/backend-db/parameters";
 * const defaults = getDefaultBackendParams("rbac_restriction");
 * // defaults.userRole === "viewer"
 * ```
 */

import type { TrackParameter, TrackParameterValue } from "@services/runner/types";

/** Shared Lab parameter controls exposed by every Backend/DB scenario. */
export const BACKEND_DB_PARAMETERS: TrackParameter[] = [
  {
    id: "rateLimiter",
    label: "Token Bucket Rate Limiter",
    type: "boolean",
    defaultValue: true,
  },
  {
    id: "userRole",
    label: "User Role (RBAC Policy)",
    type: "select",
    options: [
      { value: "viewer", label: "Viewer (403)" },
      { value: "member", label: "Member" },
      { value: "admin", label: "Admin" },
    ],
    defaultValue: "member",
  },
  {
    id: "latency",
    label: "DB Query Latency",
    type: "select",
    options: [
      { value: "normal", label: "Normal (15ms)" },
      { value: "lag", label: "1.5s Lag (504/Slow)" },
    ],
    defaultValue: "normal",
  },
  {
    id: "concurrency",
    label: "Concurrency Control",
    type: "select",
    options: [
      { value: "idempotent", label: "Idempotent (UUID)" },
      { value: "cas", label: "CAS Lock (409)" },
    ],
    defaultValue: "idempotent",
  },
];

/** Returns the default parameter values for a given Backend/DB scenario id. */
export function getDefaultBackendParams(scenarioId: string): Record<string, TrackParameterValue> {
  return {
    rateLimiter: scenarioId !== "token_bucket_empty",
    userRole: scenarioId === "rbac_restriction" ? "viewer" : "member",
    latency:
      scenarioId === "db_pool_timeout" || scenarioId === "query_degraded" ? "lag" : "normal",
    concurrency: scenarioId === "optimistic_lock_cas" ? "cas" : "idempotent",
  };
}
