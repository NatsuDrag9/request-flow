/**
 * @fileoverview Main OOP orchestrator coordinating `PlaybackController`,
 * `EvaluationController`, `ITrackRegistry`, `IPersistenceStore`, and
 * `StateSerializer`. Exposes `getSnapshot()` so external features (UI, Phase 4
 * `PromptExporter`) stay decoupled from engine internals. Zero-DOM module.
 *
 * @example
 * ```ts
 * import {
 *   ScenarioRunnerOrchestrator,
 *   TrackRegistry,
 *   PlaybackController,
 *   EvaluationController,
 * } from "@services/runner";
 *
 * const orchestrator = new ScenarioRunnerOrchestrator({
 *   registry: new TrackRegistry(scenarios),
 *   initialScenarioId: "order_create",
 * });
 * orchestrator.setMode("breaks");
 * orchestrator.stepForward();
 * const snapshot = orchestrator.getSnapshot();
 * ```
 */

import { buildTrackScenarioFromCustom } from "./CustomScenarioFactory";
import { EvaluationController } from "./EvaluationController";
import { PlaybackController } from "./PlaybackController";
import { TypedEventEmitter } from "./TypedEventEmitter";
import type {
  CustomScenarioDefinition,
  IPersistenceStore,
  IRunnerEngine,
  ITrackRegistry,
  RunnerEvents,
  RunnerPersistedState,
  RunnerSnapshot,
  ScenarioMode,
  TrackParameterValue,
  TrackScenario,
  ValidationResult,
} from "./types";
import type { StateSerializer } from "./StateSerializer";

/** Collaborators injected into `ScenarioRunnerOrchestrator`. */
export interface ScenarioRunnerOrchestratorOptions {
  registry: ITrackRegistry;
  initialScenarioId: string;
  initialMode?: ScenarioMode;
  playback?: PlaybackController;
  evaluator?: EvaluationController;
  persistence?: IPersistenceStore;
  serializer?: StateSerializer;
}

/**
 * Orchestrates generic multi-track scenario execution, deterministic evaluation,
 * and optional persistence/serialization.
 */
export class ScenarioRunnerOrchestrator
  extends TypedEventEmitter<RunnerEvents>
  implements IRunnerEngine
{
  private readonly registry: ITrackRegistry;
  private readonly playback: PlaybackController;
  private readonly evaluator: EvaluationController;
  private readonly persistence?: IPersistenceStore;
  private readonly serializer?: StateSerializer;

  private activeScenario: TrackScenario;
  private mode: ScenarioMode;
  private params: Record<string, TrackParameterValue>;

  constructor(options: ScenarioRunnerOrchestratorOptions) {
    super();
    this.registry = options.registry;
    this.playback = options.playback ?? new PlaybackController();
    this.evaluator = options.evaluator ?? new EvaluationController();
    this.persistence = options.persistence;
    this.serializer = options.serializer;

    this.activeScenario = this.registry.getById(options.initialScenarioId);
    this.mode = options.initialMode ?? "works";
    this.params = { ...this.activeScenario.defaultParams };
    this.evaluator.evaluate(this.activeScenario, this.mode, this.params);
  }

  /** Returns the currently active `TrackScenario`. */
  public getActiveScenario(): TrackScenario {
    return this.activeScenario;
  }

  /** Returns an immutable snapshot of live runner state and evaluation trace. */
  public getSnapshot(): RunnerSnapshot {
    const playbackState = this.playback.getState();
    const evaluation = this.evaluator.getEvaluation();

    return {
      scenarioId: this.activeScenario.id,
      trackId: this.activeScenario.trackId,
      mode: this.mode,
      params: { ...this.params },
      status: playbackState.status,
      currentNode: playbackState.currentNode,
      direction: playbackState.direction,
      haltNode: evaluation.haltNode,
      isCompleted: playbackState.isCompleted,
      isTransiting: playbackState.isTransiting,
      transitionTarget: playbackState.transitionTarget,
      evaluation,
    };
  }

  /** Starts timer-driven auto-playback. */
  public start(): void {
    const evaluation = this.evaluator.getEvaluation();
    const roundtrip = this.activeScenario.roundtrip ?? true;

    this.playback.play(
      evaluation.haltNode,
      roundtrip,
      evaluation.resultStatus,
      () => this.emit("snapshot", this.getSnapshot()),
      () => this.emit("complete", this.getSnapshot())
    );
  }

  /** Pauses timer-driven playback at the current node. */
  public pause(): void {
    this.playback.pause();
    this.emit("snapshot", this.getSnapshot());
  }

  /** Advances execution by one step. */
  public stepForward(): void {
    const evaluation = this.evaluator.getEvaluation();
    const roundtrip = this.activeScenario.roundtrip ?? true;
    const completed = this.playback.stepForward(
      evaluation.haltNode,
      roundtrip,
      evaluation.resultStatus
    );
    const snap = this.getSnapshot();
    this.emit("snapshot", snap);
    if (completed) {
      this.emit("complete", snap);
    }
  }

  /** Moves execution backward by one step. */
  public stepBackward(): void {
    const evaluation = this.evaluator.getEvaluation();
    const roundtrip = this.activeScenario.roundtrip ?? true;
    this.playback.stepBackward(evaluation.haltNode, roundtrip);
    this.emit("snapshot", this.getSnapshot());
  }

  /** Resets playback position to node 0 while preserving mode and params. */
  public reset(): void {
    this.playback.reset();
    this.emit("snapshot", this.getSnapshot());
  }

  /** Switches between `"works"` and `"breaks"` mode and re-evaluates deterministically. */
  public setMode(mode: ScenarioMode): void {
    this.mode = mode;
    this.evaluator.evaluate(this.activeScenario, this.mode, this.params);
    this.playback.reset();
    this.emit("snapshot", this.getSnapshot());
  }

  /** Merges updated parameter values and re-evaluates deterministically. */
  public setParams(params: Record<string, TrackParameterValue>): void {
    this.params = { ...this.params, ...params };
    this.evaluator.evaluate(this.activeScenario, this.mode, this.params);
    this.playback.reset();
    this.emit("snapshot", this.getSnapshot());
  }

  /** Switches to another registered scenario and resets playback. */
  public selectScenario(id: string): void {
    this.activeScenario = this.registry.getById(id);
    this.params = { ...this.activeScenario.defaultParams };
    this.evaluator.evaluate(this.activeScenario, this.mode, this.params);
    this.playback.reset();
    const snap = this.getSnapshot();
    this.emit("scenarioChange", snap);
    this.emit("snapshot", snap);
  }

  /** Registers declarative custom scenarios into the active `ITrackRegistry`. */
  public registerCustomScenarios(definitions: CustomScenarioDefinition[]): void {
    for (const def of definitions) {
      this.registry.register(buildTrackScenarioFromCustom(def));
    }
  }

  /** Exports persisted runner state as JSON using the injected `StateSerializer`. */
  public async exportStateJson(): Promise<string> {
    if (!this.persistence || !this.serializer) {
      throw new Error("ScenarioRunnerOrchestrator: persistence and serializer are required for export.");
    }
    const state = await this.persistence.load();
    return this.serializer.exportToJson(state);
  }

  /** Validates and imports a JSON state bundle into the injected `IPersistenceStore`. */
  public async importStateJson(rawJson: string): Promise<ValidationResult<RunnerPersistedState>> {
    if (!this.persistence || !this.serializer) {
      throw new Error("ScenarioRunnerOrchestrator: persistence and serializer are required for import.");
    }
    const result = this.serializer.importFromJson(rawJson);
    if (result.ok) {
      if (result.data.customScenarios && result.data.customScenarios.length > 0) {
        this.registerCustomScenarios(result.data.customScenarios);
      }
      await this.persistence.save(result.data);
    }
    return result;
  }
}
