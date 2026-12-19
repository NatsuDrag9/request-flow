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

/** Minimal, human-friendly scenario format for boilerplate download & import. */
export interface EasyScenarioBranch {
  outcome: string;
  reason: string;
  haltAt?: number;
  steps: string[];
}

export interface EasyScenarioInput {
  name: string;
  summary: string;
  roundtrip?: boolean;
  nodes: string[];
  works: EasyScenarioBranch;
  breaks: EasyScenarioBranch;
}

/** Clean ~18-line boilerplate users can download, fill in, and import. */
export const EASY_SCENARIO_BOILERPLATE: EasyScenarioInput = {
  name: "My Custom Scenario",
  summary: "Short description of what this scenario demonstrates.",
  roundtrip: false,
  nodes: ["Client", "API Gateway", "Database"],
  works: {
    outcome: "HTTP 200",
    reason: "Why the happy path succeeds.",
    steps: [
      "Client sends valid request",
      "Gateway validates and forwards request",
      "Database commits cleanly",
    ],
  },
  breaks: {
    outcome: "HTTP 503",
    reason: "Why the failure path breaks.",
    haltAt: 2,
    steps: [
      "Client sends request under load",
      "Gateway forwards without rate limiting",
      "Database pool exhausted",
    ],
  },
};

function inferIconKey(nodeName: string, index: number): string {
  const lower = nodeName.toLowerCase();
  if (lower.includes("client") || lower.includes("browser") || lower.includes("user")) {
    return "client";
  }
  if (lower.includes("dns") || lower.includes("tls") || lower.includes("cdn")) {
    return "dns_tls";
  }
  if (lower.includes("lb") || lower.includes("balancer")) {
    return "lb";
  }
  if (lower.includes("gateway") || lower.includes("cache") || lower.includes("proxy")) {
    return "gateway";
  }
  if (lower.includes("db") || lower.includes("database") || lower.includes("postgres") || lower.includes("sql")) {
    return "database";
  }
  if (lower.includes("backend") || lower.includes("api") || lower.includes("worker") || lower.includes("service")) {
    return "backend";
  }
  const fallbackKeys = ["client", "dns_tls", "lb", "gateway", "backend", "database"];
  return fallbackKeys[index % fallbackKeys.length] ?? "backend";
}

function slugifyScenarioId(name: string): string {
  const slug = name
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "_")
    .replace(/^_+|_+$/g, "");
  return `custom_${slug || "scenario"}`;
}

/** Returns true when a parsed JSON object matches the Easy Scenario shape (no schemaVersion). */
export function isEasyScenarioInput(raw: unknown): raw is Record<string, unknown> {
  return (
    isPlainObject(raw) &&
    !("schemaVersion" in raw) &&
    ("nodes" in raw || "works" in raw || "breaks" in raw)
  );
}

/** Validates an Easy Scenario boilerplate object before normalization. */
export function validateEasyScenario(raw: unknown): string[] {
  const errors: string[] = [];
  if (!isPlainObject(raw)) {
    return ["Easy scenario JSON must be an object."];
  }
  if (typeof raw.name !== "string" || raw.name.trim() === "") {
    errors.push("name must be a non-empty string.");
  }
  if (typeof raw.summary !== "string") {
    errors.push("summary must be a string.");
  }
  if (!Array.isArray(raw.nodes) || raw.nodes.length === 0 || !raw.nodes.every((n) => typeof n === "string" && n.trim() !== "")) {
    errors.push("nodes must be a non-empty array of node name strings.");
  }

  const nodeCount = Array.isArray(raw.nodes) ? raw.nodes.length : 0;
  for (const branchKey of ["works", "breaks"] as const) {
    const branch = raw[branchKey];
    if (!isPlainObject(branch)) {
      errors.push(`${branchKey} must be an object.`);
      continue;
    }
    if (typeof branch.outcome !== "string" || branch.outcome.trim() === "") {
      errors.push(`${branchKey}.outcome must be a non-empty string.`);
    }
    if (typeof branch.reason !== "string" || branch.reason.trim() === "") {
      errors.push(`${branchKey}.reason must be a non-empty string.`);
    }
    if (!Array.isArray(branch.steps) || branch.steps.length === 0 || !branch.steps.every((s) => typeof s === "string")) {
      errors.push(`${branchKey}.steps must be a non-empty array of step strings.`);
    }
    if (
      branch.haltAt !== undefined &&
      (typeof branch.haltAt !== "number" || !Number.isInteger(branch.haltAt) || branch.haltAt < 0 || branch.haltAt >= nodeCount)
    ) {
      errors.push(`${branchKey}.haltAt must be an integer between 0 and ${Math.max(0, nodeCount - 1)}.`);
    }
  }

  return errors;
}

/** Converts a validated `EasyScenarioInput` into a full `CustomScenarioDefinition`. */
export function normalizeEasyScenario(input: EasyScenarioInput): CustomScenarioDefinition {
  const count = input.nodes.length;
  const nodes = input.nodes.map((nodeName, idx) => {
    const x = count === 1 ? 200 : Math.round(45 + (idx * 320) / (count - 1));
    const y = idx % 2 === 0 ? 145 : 85;
    return {
      id: `node_${idx}`,
      index: idx,
      name: nodeName.toUpperCase(),
      subtext: nodeName,
      iconKey: inferIconKey(nodeName, idx),
      coords: { x, y },
    };
  });

  const edges = nodes.slice(0, -1).map((_, idx) => ({ from: idx, to: idx + 1 }));

  const buildBranch = (
    branch: EasyScenarioBranch,
    mode: "works" | "breaks"
  ): ScenarioEvaluation => {
    const haltNode = branch.haltAt ?? Math.min(count - 1, branch.steps.length - 1);
    const steps: ScenarioEvaluation["steps"] = {};
    nodes.forEach((node, idx) => {
      const stepText = branch.steps[idx];
      const isUnreached = idx > haltNode || !stepText;
      const isErrorHalt = mode === "breaks" && idx === haltNode;
      steps[idx] = {
        nodeIndex: idx,
        title: node.subtext,
        summary: stepText ?? "UNREACHED: Execution halted before this stage.",
        status: isErrorHalt ? "ERROR" : isUnreached ? "WARN" : "OK",
        payload: stepText ? { stage: node.subtext, mode, detail: stepText } : {},
      };
    });

    return {
      mode,
      haltNode,
      resultStatus: mode === "works" ? "HALTED_SUCCESS" : "HALTED_ERROR",
      outcomeBadge: branch.outcome,
      rootCauseTitle: `${input.name} (${mode.toUpperCase()})`,
      rootCauseSummary: branch.reason,
      steps,
    };
  };

  return {
    id: slugifyScenarioId(input.name),
    name: input.name,
    summary: input.summary,
    roundtrip: input.roundtrip ?? false,
    nodes,
    edges,
    works: buildBranch(input.works, "works"),
    breaks: buildBranch(input.breaks, "breaks"),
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
