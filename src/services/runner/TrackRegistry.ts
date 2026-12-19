/**
 * @fileoverview Registry for pluggable TrackScenario modules.
 * Implements `ITrackRegistry` with zero DOM dependencies.
 *
 * @example
 * ```ts
 * import { TrackRegistry } from "@services/runner/TrackRegistry";
 *
 * const registry = new TrackRegistry();
 * registry.register(myScenario);
 * const backendScenarios = registry.getByTrack("backend-db");
 * ```
 */

import type { ITrackRegistry, TrackId, TrackScenario } from "./types";

/**
 * In-memory catalog of registered track scenarios.
 */
export class TrackRegistry implements ITrackRegistry {
  private readonly scenarios = new Map<string, TrackScenario>();

  constructor(initialScenarios: TrackScenario[] = []) {
    for (const scenario of initialScenarios) {
      this.register(scenario);
    }
  }

  /** Registers (or replaces) a scenario by its unique `id`. */
  public register(scenario: TrackScenario): void {
    this.scenarios.set(scenario.id, scenario);
  }

  /** Retrieves a scenario by id, throwing a clear error if unknown. */
  public getById(id: string): TrackScenario {
    const found = this.scenarios.get(id);
    if (!found) {
      throw new Error(`TrackRegistry: scenario "${id}" is not registered.`);
    }
    return found;
  }

  /** Returns all registered scenarios in registration order. */
  public getAll(): TrackScenario[] {
    return Array.from(this.scenarios.values());
  }

  /** Returns all scenarios belonging to the given track id. */
  public getByTrack(trackId: TrackId): TrackScenario[] {
    return this.getAll().filter((scenario) => scenario.trackId === trackId);
  }
}
