/**
 * @fileoverview Validates declarative `CustomScenarioDefinition` JSON entries
 * and converts them into executable `TrackScenario` modules for `TrackRegistry`.
 * Zero-DOM module.
 *
 * @example
 * ```ts
 * import {
 *   validateCustomScenario,
 *   buildTrackScenarioFromCustom,
 *   SAMPLE_CUSTOM_SCENARIO,
 * } from "@services/runner/CustomScenarioFactory";
 *
 * const errors = validateCustomScenario(SAMPLE_CUSTOM_SCENARIO, 0);
 * if (errors.length === 0) {
 *   const scenario = buildTrackScenarioFromCustom(SAMPLE_CUSTOM_SCENARIO);
 * }
 * ```
 */

import type {
  CustomScenarioDefinition,
  ScenarioEvaluation,
  TrackScenario,
} from "./types";

function isPlainObject(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function validateEvaluation(
  evalObj: unknown,
  label: string,
  nodeCount: number,
  errors: string[]
): void {
  if (!isPlainObject(evalObj)) {
    errors.push(`${label} must be an object.`);
    return;
  }
  if (
    typeof evalObj.haltNode !== "number" ||
    !Number.isInteger(evalObj.haltNode) ||
    evalObj.haltNode < 0 ||
    evalObj.haltNode >= nodeCount
  ) {
    errors.push(`${label}.haltNode must be an integer between 0 and ${Math.max(0, nodeCount - 1)}.`);
  }
  if (evalObj.resultStatus !== "HALTED_SUCCESS" && evalObj.resultStatus !== "HALTED_ERROR") {
    errors.push(`${label}.resultStatus must be "HALTED_SUCCESS" or "HALTED_ERROR".`);
  }
  if (typeof evalObj.outcomeBadge !== "string" || evalObj.outcomeBadge.trim() === "") {
    errors.push(`${label}.outcomeBadge must be a non-empty string.`);
  }
  if (typeof evalObj.rootCauseTitle !== "string" || evalObj.rootCauseTitle.trim() === "") {
    errors.push(`${label}.rootCauseTitle must be a non-empty string.`);
  }
  if (typeof evalObj.rootCauseSummary !== "string" || evalObj.rootCauseSummary.trim() === "") {
    errors.push(`${label}.rootCauseSummary must be a non-empty string.`);
  }
  if (!isPlainObject(evalObj.steps)) {
    errors.push(`${label}.steps must be an object keyed by nodeIndex.`);
  }
}

/**
 * Validates an unknown `customScenarios[index]` JSON object.
 */
export function validateCustomScenario(entry: unknown, index: number): string[] {
  const prefix = `customScenarios[${index}]`;
  const errors: string[] = [];

  if (!isPlainObject(entry)) {
    return [`${prefix} must be an object.`];
  }

  if (typeof entry.id !== "string" || entry.id.trim() === "") {
    errors.push(`${prefix}.id must be a non-empty string.`);
  }
  if (typeof entry.name !== "string" || entry.name.trim() === "") {
    errors.push(`${prefix}.name must be a non-empty string.`);
  }
  if (typeof entry.summary !== "string") {
    errors.push(`${prefix}.summary must be a string.`);
  }

  if (!Array.isArray(entry.nodes) || entry.nodes.length === 0) {
    errors.push(`${prefix}.nodes must be a non-empty array.`);
  } else {
    entry.nodes.forEach((n, i) => {
      if (!isPlainObject(n) || typeof n.id !== "string" || typeof n.name !== "string") {
        errors.push(`${prefix}.nodes[${i}] must have string id and name.`);
      }
    });
  }

  if (!Array.isArray(entry.edges)) {
    errors.push(`${prefix}.edges must be an array.`);
  }

  const nodeCount = Array.isArray(entry.nodes) ? entry.nodes.length : 0;
  validateEvaluation(entry.works, `${prefix}.works`, nodeCount, errors);
  validateEvaluation(entry.breaks, `${prefix}.breaks`, nodeCount, errors);

  return errors;
}

/**
 * Converts a validated `CustomScenarioDefinition` into an executable `TrackScenario`.
 */
export function buildTrackScenarioFromCustom(def: CustomScenarioDefinition): TrackScenario {
  return {
    id: def.id,
    trackId: "custom",
    level: 1,
    name: def.name,
    summary: def.summary,
    roundtrip: def.roundtrip ?? false,
    nodes: def.nodes,
    edges: def.edges,
    parameters: [],
    defaultParams: {},
    evaluate(mode): ScenarioEvaluation {
      return mode === "breaks"
        ? { ...def.breaks, mode: "breaks" }
        : { ...def.works, mode: "works" };
    },
  };
}

/** Ready-to-edit 3-node sample custom scenario for quick experimentation. */
export const SAMPLE_CUSTOM_SCENARIO: CustomScenarioDefinition = {
  id: "custom_cache_stampede",
  name: "Custom: Cache Stampede Guard",
  summary: "Demonstrates single-flight request coalescing (WORKS) vs DB stampede (BREAKS).",
  roundtrip: true,
  nodes: [
    {
      id: "client",
      index: 0,
      name: "CLIENT",
      subtext: "100 Concurrent Readers",
      badgeLabel: "100 req/s",
      iconKey: "client",
      coords: { x: 45, y: 155 },
    },
    {
      id: "gateway",
      index: 1,
      name: "CACHE LAYER",
      subtext: "Redis + SingleFlight",
      badgeLabel: "TTL Expired",
      iconKey: "gateway",
      coords: { x: 175, y: 85 },
    },
    {
      id: "database",
      index: 2,
      name: "DATABASE",
      subtext: "PostgreSQL Primary",
      badgeLabel: "CPU Load",
      iconKey: "database",
      coords: { x: 305, y: 85 },
    },
  ],
  edges: [
    { from: 0, to: 1, label: "GET /feed" },
    { from: 1, to: 2, label: "Cache Miss" },
  ],
  works: {
    mode: "works",
    haltNode: 2,
    resultStatus: "HALTED_SUCCESS",
    outcomeBadge: "HTTP 200",
    rootCauseTitle: "SingleFlight Coalesced 100 -> 1 Query",
    rootCauseSummary:
      "Only 1 leader request hits PostgreSQL while 99 concurrent readers await the shared promise.",
    steps: {
      0: {
        nodeIndex: 0,
        title: "100 Concurrent Readers",
        summary: "100 clients request /feed simultaneously right after cache TTL expiry.",
        status: "OK",
        metrics: { concurrentRequests: 100 },
        payload: { path: "/api/v1/feed", concurrency: 100 },
      },
      1: {
        nodeIndex: 1,
        title: "SingleFlight Coalescing",
        summary: "Cache layer deduplicates 100 misses into 1 in-flight DB query.",
        status: "OK",
        metrics: { coalescedWaiters: 99, dbQueriesDispatched: 1 },
        payload: { singleFlightLock: "ACQUIRED", waiters: 99 },
      },
      2: {
        nodeIndex: 2,
        title: "Database (1 Query Served)",
        summary: "PostgreSQL executes 1 query (12ms) and repopulates cache for all 100 callers.",
        status: "OK",
        metrics: { dbCpuPct: 18, executionMs: 12 },
        payload: { response: { statusCode: 200, cachedForSec: 60 } },
      },
    },
  },
  breaks: {
    mode: "breaks",
    haltNode: 2,
    resultStatus: "HALTED_ERROR",
    outcomeBadge: "HTTP 503",
    rootCauseTitle: "Cache Stampede Overloaded DB",
    rootCauseSummary:
      "Without request coalescing, all 100 cache misses hit PostgreSQL at once and exhaust connections.",
    steps: {
      0: {
        nodeIndex: 0,
        title: "100 Concurrent Readers",
        summary: "100 clients request /feed simultaneously right after cache TTL expiry.",
        status: "OK",
        metrics: { concurrentRequests: 100 },
        payload: { path: "/api/v1/feed", concurrency: 100 },
      },
      1: {
        nodeIndex: 1,
        title: "Uncoordinated Cache Misses",
        summary: "All 100 requests miss Redis and forward directly to PostgreSQL.",
        status: "WARN",
        metrics: { cacheHits: 0, forwardedQueries: 100 },
        payload: { singleFlightLock: "NONE", forwarded: 100 },
      },
      2: {
        nodeIndex: 2,
        title: "Database Connection Exhaustion",
        summary: "100 simultaneous heavy queries saturate pool (max 20) -> HTTP 503.",
        status: "ERROR",
        metrics: { dbCpuPct: 100, queuedQueries: 80 },
        payload: { response: { statusCode: 503, error: "pool_saturated" } },
      },
    },
  },
};
