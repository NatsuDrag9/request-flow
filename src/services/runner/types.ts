/**
 * @fileoverview Unified TypeScript contracts and OOP interfaces for the generic
 * multi-track Scenario Runner. Zero-DOM module shared across services, tracks,
 * Redux store, and future standalone features (e.g. PromptExporter).
 *
 * @example
 * ```ts
 * import type { TrackScenario, ScenarioMode, RunnerSnapshot } from "@services/runner/types";
 *
 * const mode: ScenarioMode = "works";
 * ```
 */

import type { Direction } from "@services/types";

export type { Direction };

/** Execution mode toggle supported by every scenario. */
export type ScenarioMode = "works" | "breaks";

/** Top-level engineering domain track identifier. */
export type TrackId = "backend-db" | "frontend" | "rag" | "agentic-ai" | "custom";

/** Terminal outcome status when a scenario finishes executing. */
export type ResultStatus = "HALTED_SUCCESS" | "HALTED_ERROR";

/** Runtime playback state machine status. */
export type RunnerStatus = "READY" | "IN_FLIGHT" | "STEPPING" | ResultStatus;

/** UI control type used to render a configurable track parameter. */
export type TrackParameterType =
  | "boolean"
  | "select"
  | "multi-select"
  | "number"
  | "range"
  | "text";

/** Serializable value stored for any TrackParameter. */
export type TrackParameterValue = string | number | boolean | string[];

/** Optional progression tier for Phase 3 filtering (1 = anchor, 2/3 = variants). */
export type ScenarioLevel = 1 | 2 | 3;

/** Step-level status badge shown in the trace inspector. */
export type StepTraceStatus = "OK" | "WARN" | "ERROR";

/**
 * Node definition rendered inside the generic runner graph/sequence views.
 *
 * @example
 * ```ts
 * const node: TrackNode = {
 *   id: "gateway",
 *   index: 3,
 *   name: "API GATEWAY",
 *   subtext: "Rate Limiter & Proxy",
 *   iconKey: "gateway",
 *   coords: { x: 240, y: 125 },
 * };
 * ```
 */
export interface TrackNode {
  id: string;
  index: number;
  name: string;
  subtext: string;
  badgeLabel?: string;
  /** Key mapped to inline SVG definitions in NODE_ICONS (not an external imgSrc URL). */
  iconKey: string;
  /** Optional 2.5D isometric coordinates for graph view. */
  coords?: { x: number; y: number };
}

/**
 * Directed edge connecting two nodes in a track graph.
 *
 * @example
 * ```ts
 * const edge: TrackEdge = { from: 0, to: 1, label: "HTTPS" };
 * ```
 */
export interface TrackEdge {
  from: number;
  to: number;
  label?: string;
}

/**
 * Selectable option pair for `"select"` and `"multi-select"` parameters.
 *
 * @example
 * ```ts
 * const option: TrackParameterOption = { value: "viewer", label: "Viewer (403)" };
 * ```
 */
export interface TrackParameterOption {
  /** Machine value passed to evaluate(). */
  value: string;
  /** Human-readable label shown in the Lab Controls UI. */
  label: string;
}

/**
 * Configurable parameter exposed by a track scenario.
 *
 * @example
 * ```ts
 * const param: TrackParameter = {
 *   id: "userRole",
 *   label: "User Role",
 *   type: "select",
 *   options: [{ value: "viewer", label: "Viewer" }, { value: "member", label: "Member" }],
 *   defaultValue: "member",
 * };
 * ```
 */
export interface TrackParameter {
  id: string;
  label: string;
  /** Controls which UI input renders in the Lab Controls panel. */
  type: TrackParameterType;
  /** Required when type is "select" or "multi-select". */
  options?: TrackParameterOption[];
  /** Optional bounds/unit for "number" and "range" inputs. */
  min?: number;
  max?: number;
  step?: number;
  unit?: string;
  /** Optional placeholder for "text" inputs. */
  placeholder?: string;
  defaultValue: TrackParameterValue;
}

/**
 * Deterministic per-node trace produced by evaluating a scenario.
 *
 * @example
 * ```ts
 * const trace: StepTrace = {
 *   nodeIndex: 0,
 *   title: "Client Application",
 *   summary: "Constructs checkout request.",
 *   status: "OK",
 *   payload: { method: "POST" },
 * };
 * ```
 */
export interface StepTrace {
  nodeIndex: number;
  title: string;
  summary: string;
  status: StepTraceStatus;
  metrics?: Record<string, string | number>;
  payload: Record<string, unknown>;
}

/**
 * Full deterministic evaluation output for a given mode + parameter set.
 *
 * @example
 * ```ts
 * const result = scenario.evaluate("works", scenario.defaultParams);
 * console.log(result.resultStatus, result.outcomeBadge);
 * ```
 */
export interface ScenarioEvaluation {
  mode: ScenarioMode;
  haltNode: number;
  resultStatus: ResultStatus;
  outcomeBadge: string;
  rootCauseTitle: string;
  rootCauseSummary: string;
  steps: Record<number, StepTrace>;
}

/**
 * Self-contained data + deterministic rule module plugged into the Scenario Runner.
 *
 * @example
 * ```ts
 * const scenario: TrackScenario = {
 *   id: "order_create",
 *   trackId: "backend-db",
 *   level: 1,
 *   name: "Happy Path",
 *   summary: "Standard checkout flow.",
 *   roundtrip: true,
 *   nodes: [],
 *   edges: [],
 *   parameters: [],
 *   defaultParams: {},
 *   evaluate: (mode, params) => ({ ... }),
 * };
 * ```
 */
export interface TrackScenario {
  id: string;
  trackId: TrackId;
  /** Optional progression tier (1 = anchor, 2/3 = deeper variants) for Phase 3 filtering. */
  level?: ScenarioLevel;
  name: string;
  summary: string;
  /** If true (default), traverses DOWNSTREAM to haltNode then UPSTREAM back to 0. If false, halts at haltNode. */
  roundtrip?: boolean;
  nodes: TrackNode[];
  edges: TrackEdge[];
  parameters: TrackParameter[];
  defaultParams: Record<string, TrackParameterValue>;
  evaluate: (mode: ScenarioMode, params: Record<string, TrackParameterValue>) => ScenarioEvaluation;
}

/**
 * Read-only state snapshot returned by `ScenarioRunnerOrchestrator.getSnapshot()`.
 * Consumed by UI layers and decoupled future tools (e.g. PromptExporter).
 */
export interface RunnerSnapshot {
  scenarioId: string;
  trackId: TrackId;
  mode: ScenarioMode;
  params: Record<string, TrackParameterValue>;
  status: RunnerStatus;
  currentNode: number;
  direction: Direction;
  haltNode: number;
  isCompleted: boolean;
  isTransiting: boolean;
  transitionTarget: number | null;
  evaluation: ScenarioEvaluation;
}

/** Saved per-scenario user configuration persisted in IndexedDB / JSON exports. */
export interface SavedScenarioConfig {
  mode: ScenarioMode;
  params: Record<string, TrackParameterValue>;
}

/** Declarative custom scenario JSON structure authored by users. */
export interface CustomScenarioDefinition {
  id: string;
  name: string;
  summary: string;
  roundtrip?: boolean;
  nodes: TrackNode[];
  edges: TrackEdge[];
  works: ScenarioEvaluation;
  breaks: ScenarioEvaluation;
}

/** Versioned persisted state shape for IndexedDB and JSON import/export. */
export interface RunnerPersistedState {
  schemaVersion: 1;
  themePreference: "CRT_DARK" | "PAPER_LIGHT";
  totalRuns: number;
  scenarioRuns: Record<string, number>;
  savedConfigs: Record<string, SavedScenarioConfig>;
  /** Declarative custom scenarios imported/authored by the user. */
  customScenarios?: CustomScenarioDefinition[];
}

/** Result returned by JSON validation and import operations. */
export type ValidationResult<T = RunnerPersistedState> =
  | { ok: true; data: T }
  | { ok: false; errors: string[] };

/** Typed event map emitted by `ScenarioRunnerOrchestrator`. */
export interface RunnerEvents {
  snapshot: RunnerSnapshot;
  complete: RunnerSnapshot;
  scenarioChange: RunnerSnapshot;
}

/** Interface for the main Scenario Runner orchestrator. */
export interface IRunnerEngine {
  start(): void;
  pause(): void;
  stepForward(): void;
  stepBackward(): void;
  reset(): void;
  setMode(mode: ScenarioMode): void;
  setParams(params: Record<string, TrackParameterValue>): void;
  selectScenario(id: string): void;
  getSnapshot(): RunnerSnapshot;
}

/** Interface for track scenario registration and lookup. */
export interface ITrackRegistry {
  register(scenario: TrackScenario): void;
  getById(id: string): TrackScenario;
  getAll(): TrackScenario[];
  getByTrack(trackId: TrackId): TrackScenario[];
}

/** Interface for pluggable persistence stores (IndexedDB, localStorage, in-memory). */
export interface IPersistenceStore {
  load(): Promise<RunnerPersistedState>;
  save(state: RunnerPersistedState): Promise<void>;
  reset(): Promise<RunnerPersistedState>;
}

/** Interface for validating imported JSON state payloads. */
export interface IScenarioValidator {
  validate(raw: unknown): ValidationResult<RunnerPersistedState>;
}
