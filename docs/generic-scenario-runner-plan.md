# Implementation Plan: Phase 1 — OOP Generic Scenario Runner (`feat/generic-scenario-runner`)

## Goal Description

Refactor **RequestFlow** (on branch **`feat/generic-scenario-runner`**, leaving `main` untouched) into a **generic, object-oriented, deterministic Scenario Runner** where the engine owns playback, evaluation orchestration, tracing, and IndexedDB/JSON persistence, and tracks plug in as pure data + rule modules.

### Scope Discipline
- **Active Milestone (Now)**: Implement **Phase 1 only**, write unit tests for Phase 1, and verify with `npm run validate` before moving to Phase 2.
- **New Scenarios Parked**: No new Frontend, RAG, Agentic AI, or extra Backend scenarios will be added in Phase 1. Only the **existing 8 Backend/DB scenarios** are wrapped via an adapter so the runner works end-to-end immediately.
- **Prompt Exporter Decoupled**: Not part of the engine class or `stage-inspector`. In Phase 4 it will be a standalone class/feature (`src/services/prompt-exporter/` + `src/features/prompt-exporter/`) consuming a read-only snapshot from `orchestrator.getSnapshot()`.
- **Custom Scenario JSON Deferred**: Phase 1 JSON Import/Export handles `{ schemaVersion, savedConfigs, runHistory, themePreference }` with an extensible optional `customScenarios?: unknown[]` slot and pluggable validator hook so declarative custom scenario import can be added cleanly in Phase 4 without breaking `schemaVersion`.

---

## OOP Class & Interface Architecture

```mermaid
classDiagram
    class IRunnerEngine {
        <<interface>>
        +start()
        +pause()
        +stepForward()
        +stepBackward()
        +reset()
        +getSnapshot() RunnerSnapshot
    }

    class IPersistenceStore {
        <<interface>>
        +load() Promise~RunnerPersistedState~
        +save(state) Promise~void~
        +reset() Promise~RunnerPersistedState~
    }

    class IScenarioValidator {
        <<interface>>
        +validate(raw) ValidationResult
    }

    class ITrackRegistry {
        <<interface>>
        +register(scenario)
        +getById(id) TrackScenario
        +getAll() TrackScenario[]
        +getByTrack(trackId) TrackScenario[]
    }

    class TypedEventEmitter~T~ {
        #on(event, listener)
        #off(event, listener)
        #emit(event, payload)
    }

    class ScenarioRunnerOrchestrator {
        -playback: PlaybackController
        -evaluator: EvaluationController
        -registry: ITrackRegistry
        -persistence: IPersistenceStore
        -serializer: StateSerializer
        +start()
        +pause()
        +stepForward()
        +stepBackward()
        +reset()
        +setMode(mode)
        +setParams(params)
        +selectScenario(id)
        +getSnapshot() RunnerSnapshot
    }

    class PlaybackController {
        -status: RunnerStatus
        -currentNode: number
        -direction: Direction
        -isTransiting: boolean
        -transitionTarget: number | null
        +play()
        +pause()
        +stepForward(haltNode, roundtrip, resultStatus)
        +stepBackward(haltNode)
        +reset()
    }

    class EvaluationController {
        -currentEvaluation: ScenarioEvaluation
        +evaluate(scenario, mode, params) ScenarioEvaluation
        +getEvaluation() ScenarioEvaluation
    }

    class IndexedDbPersistenceStore {
        -dbName: string
        -schemaVersion: number
        -fallbackStorage: StorageBackend
        +load() Promise~RunnerPersistedState~
        +save(state) Promise~void~
        +reset() Promise~RunnerPersistedState~
        -migrateFromLegacyLocalStorage()
    }

    class StateSerializer {
        -validator: IScenarioValidator
        +exportToJson(state) string
        +importFromJson(raw) ValidationResult
    }

    class ScenarioJsonValidator {
        +validate(raw) ValidationResult
    }

    class TrackRegistry {
        -scenarios: Map~string, TrackScenario~
        +register(scenario)
        +getById(id) TrackScenario
        +getAll() TrackScenario[]
        +getByTrack(trackId) TrackScenario[]
    }

    TypedEventEmitter <|-- ScenarioRunnerOrchestrator
    IRunnerEngine <|.. ScenarioRunnerOrchestrator
    IPersistenceStore <|.. IndexedDbPersistenceStore
    IScenarioValidator <|.. ScenarioJsonValidator
    ITrackRegistry <|.. TrackRegistry
    ScenarioRunnerOrchestrator *-- PlaybackController
    ScenarioRunnerOrchestrator *-- EvaluationController
    ScenarioRunnerOrchestrator o-- ITrackRegistry
    ScenarioRunnerOrchestrator o-- IPersistenceStore
    ScenarioRunnerOrchestrator o-- StateSerializer
    StateSerializer o-- IScenarioValidator
```

> **Note on Prompt Exporter (Phase 4)**: `PromptExporter` lives **outside** `ScenarioRunnerOrchestrator` as a standalone class that accepts `orchestrator.getSnapshot(): RunnerSnapshot`. It is also **not** inside `stage-inspector`.

---

## Proposed Changes (Phase 1 Only)

### 1. Unified Types & Interfaces (`src/services/runner/types.ts`)

Add named types (`ResultStatus`, `TrackParameterType`, `ScenarioLevel`, `RunnerStatus`) and explicit `roundtrip?: boolean` on `TrackScenario`.

```ts
export type ScenarioMode = "works" | "breaks";
export type TrackId = "backend-db" | "frontend" | "rag" | "agentic-ai" | "custom";
export type ResultStatus = "HALTED_SUCCESS" | "HALTED_ERROR";
export type RunnerStatus = "READY" | "IN_FLIGHT" | "STEPPING" | ResultStatus;
export type Direction = "DOWNSTREAM" | "UPSTREAM";
export type TrackParameterType =
  | "boolean"
  | "select"
  | "multi-select"
  | "number"
  | "range"
  | "text";
export type TrackParameterValue = string | number | boolean | string[];
export type ScenarioLevel = 1 | 2 | 3;

export interface TrackNode {
  id: string;
  index: number;
  name: string;
  subtext: string;
  badgeLabel?: string;
  /** Key mapped to inline SVG definitions in NODE_ICONS (supports self-contained hosting with no external CDN dependency). */
  iconKey: string;
  /** Optional 2.5D isometric coordinates for graph view. */
  coords?: { x: number; y: number };
}

export interface TrackEdge {
  from: number;
  to: number;
  label?: string;
}

export interface TrackParameterOption {
  /** Machine value passed to evaluate(). */
  value: string;
  /** Human-readable label shown in the Lab Controls UI. */
  label: string;
}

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

export interface StepTrace {
  nodeIndex: number;
  title: string;
  summary: string;
  status: "OK" | "WARN" | "ERROR";
  metrics?: Record<string, string | number>;
  payload: Record<string, unknown>;
}

export interface ScenarioEvaluation {
  mode: ScenarioMode;
  haltNode: number;
  resultStatus: ResultStatus;
  outcomeBadge: string;
  rootCauseTitle: string;
  rootCauseSummary: string;
  steps: Record<number, StepTrace>;
}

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

export interface RunnerPersistedState {
  schemaVersion: 1;
  themePreference: "CRT_DARK" | "PAPER_LIGHT";
  totalRuns: number;
  scenarioRuns: Record<string, number>;
  savedConfigs: Record<string, { mode: ScenarioMode; params: Record<string, TrackParameterValue> }>;
  /** Reserved extensible slot for declarative custom scenarios in Phase 4. */
  customScenarios?: unknown[];
}
```

---

### 2. OOP Runner Core Classes (`src/services/runner/`)

All files include Doxygen-style JSDoc (`/** ... @example ... */`) and remain **zero-DOM**:
- **[NEW]** `src/services/runner/TypedEventEmitter.ts` — Generic typed pub/sub base class.
- **[NEW]** `src/services/runner/PlaybackController.ts` — Owns timer, `currentNode`, `direction`, `status`, `isTransiting`, `transitionTarget`, `stepForward`/`stepBackward`/`reset`, and `roundtrip` logic.
- **[NEW]** `src/services/runner/EvaluationController.ts` — Runs `scenario.evaluate(mode, params)` deterministically and caches the latest `ScenarioEvaluation`.
- **[NEW]** `src/services/runner/TrackRegistry.ts` — Implements `ITrackRegistry` for registering and querying `TrackScenario` modules.
- **[NEW]** `src/services/runner/ScenarioJsonValidator.ts` — Implements `IScenarioValidator` (`schemaVersion === 1`, validates required fields, types, and preserves optional `customScenarios` hook for Phase 4).
- **[NEW]** `src/services/runner/StateSerializer.ts` — `exportToJson()` / `importFromJson()` using `IScenarioValidator`.
- **[NEW]** `src/services/runner/IndexedDbPersistenceStore.ts` — Implements `IPersistenceStore` using IndexedDB with automatic non-destructive migration from `localStorage` (`requestflow_state_v3`) and injected fallback `StorageBackend` for headless Vitest/restricted webviews.
- **[NEW]** `src/services/runner/ScenarioRunnerOrchestrator.ts` — Main orchestrator extending `TypedEventEmitter<RunnerEvents>` and implementing `IRunnerEngine`. Exposes `getSnapshot(): RunnerSnapshot` so external consumers (UI, `PromptExporter` in Phase 4) read state cleanly without coupling into the engine.
- **[NEW]** `src/services/runner/index.ts` — Barrel export.

---

### 3. Backend/DB Track Adapter (`src/tracks/backend-db/`)

- **[NEW]** `src/tracks/backend-db/backendDbAdapter.ts` — Adapts the **existing 8 scenarios** in `@services/scenarios` (zero new scenarios invented) into `TrackScenario[]` with `roundtrip: true`, `iconKey` mapped to existing `NODE_ICONS`, and deterministic `"works"` / `"breaks"` evaluation output.
- **[NEW]** `src/tracks/index.ts` — Registers `backendDbAdapter` scenarios in `TrackRegistry`.
- **[MODIFY]** `tsconfig.json`, `vite.config.ts`, `vitest.config.ts` — Add `@tracks/*` alias.

---

### 4. Phase 1 Unit Tests (`src/tests/unit-tests/`)

- **[NEW]** `src/tests/unit-tests/playbackController.test.ts` — Tests both `roundtrip: true` and linear (`roundtrip: false`) traversal, step forward/backward, pause, and reset.
- **[NEW]** `src/tests/unit-tests/scenarioRunnerOrchestrator.test.ts` — Tests orchestrator lifecycle, `works` vs `breaks` mode switching, `getSnapshot()`, event emission, and `TrackRegistry` integration with the adapted 8 Backend/DB scenarios.
- **[NEW]** `src/tests/unit-tests/persistenceAndSerializer.test.ts` — Tests `ScenarioJsonValidator` (valid payloads, wrong `schemaVersion`, malformed fields, extensible `customScenarios` slot), `StateSerializer` round-trip, and `IndexedDbPersistenceStore` fallback + `requestflow_state_v3` migration.

---

## Verification Plan

### Automated Tests
1. **Typecheck**: `npm run typecheck` (`tsc --noEmit` — 0 errors).
2. **Full Test Suite**: `npm test` (all 64 existing tests + all new Phase 1 OOP runner & persistence tests pass 100%).
3. **Build Verification**: `npm run build` (`vite build && node scripts/verify-bundle.js` verifying clean static output for Vercel / standard cloud hosting, with optional CloudCrane compatibility).

### Phase Gate
After Phase 1 passes verification, we pause to agree on the exact real-world / system-design / interview scenarios for **Phase 2** (Frontend, Backend/DB, RAG, Agentic AI) before implementing them.
