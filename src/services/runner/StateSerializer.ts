/**
 * @fileoverview JSON import/export serializer collaborating with `IScenarioValidator`.
 * Zero-DOM module.
 *
 * @example
 * ```ts
 * import { StateSerializer } from "@services/runner/StateSerializer";
 * import { ScenarioJsonValidator } from "@services/runner/ScenarioJsonValidator";
 *
 * const serializer = new StateSerializer(new ScenarioJsonValidator());
 * const json = serializer.exportToJson(state);
 * const imported = serializer.importFromJson(json);
 * ```
 */

import type { IScenarioValidator, RunnerPersistedState, ValidationResult } from "./types";

/**
 * Serializes `RunnerPersistedState` to formatted JSON and validates JSON imports.
 */
export class StateSerializer {
  private readonly validator: IScenarioValidator;

  constructor(validator: IScenarioValidator) {
    this.validator = validator;
  }

  /** Serializes runner state to a pretty-printed JSON string. */
  public exportToJson(state: RunnerPersistedState): string {
    return JSON.stringify(state, null, 2);
  }

  /** Parses and validates a raw JSON string into `RunnerPersistedState`. */
  public importFromJson(rawJson: string): ValidationResult<RunnerPersistedState> {
    let parsed: unknown;
    try {
      parsed = JSON.parse(rawJson);
    } catch (error) {
      const message = error instanceof Error ? error.message : "Invalid JSON syntax.";
      return { ok: false, errors: [`Failed to parse JSON: ${message}`] };
    }
    return this.validator.validate(parsed);
  }
}
