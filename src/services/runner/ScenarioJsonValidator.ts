/**
 * @fileoverview Structural validator for versioned JSON import/export bundles.
 * Includes an extensible optional `customScenarios` hook for Phase 4 declarative
 * custom scenario imports without breaking `schemaVersion: 1`. Zero-DOM module.
 *
 * @example
 * ```ts
 * import { ScenarioJsonValidator } from "@services/runner/ScenarioJsonValidator";
 *
 * const validator = new ScenarioJsonValidator();
 * const res = validator.validate(JSON.parse(rawJson));
 * if (!res.ok) console.error(res.errors);
 * ```
 */

import type {
  CustomScenarioDefinition,
  IScenarioValidator,
  RunnerPersistedState,
  SavedScenarioConfig,
  ScenarioMode,
  TrackParameterValue,
  ValidationResult,
} from "./types";

function isPlainObject(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function isTrackParameterValue(value: unknown): value is TrackParameterValue {
  if (typeof value === "string" || typeof value === "number" || typeof value === "boolean") {
    return true;
  }
  return Array.isArray(value) && value.every((item) => typeof item === "string");
}

function isScenarioMode(value: unknown): value is ScenarioMode {
  return value === "works" || value === "breaks";
}

/** Optional hook allowing Phase 4 to plug in custom scenario JSON validation. */
export type CustomScenarioValidatorFn = (entry: unknown, index: number) => string[];

/**
 * Validates imported `RunnerPersistedState` JSON payloads against `schemaVersion: 1`.
 */
export class ScenarioJsonValidator implements IScenarioValidator {
  private readonly customScenarioValidator?: CustomScenarioValidatorFn;

  constructor(customScenarioValidator?: CustomScenarioValidatorFn) {
    this.customScenarioValidator = customScenarioValidator;
  }

  /**
   * Validates an unknown parsed JSON value and returns either normalized state or errors.
   */
  public validate(raw: unknown): ValidationResult<RunnerPersistedState> {
    const errors: string[] = [];

    if (!isPlainObject(raw)) {
      return { ok: false, errors: ["Root JSON value must be an object."] };
    }

    if (raw.schemaVersion !== 1) {
      errors.push(`Unsupported schemaVersion: expected 1, received ${String(raw.schemaVersion)}.`);
    }

    if (raw.themePreference !== "CRT_DARK" && raw.themePreference !== "PAPER_LIGHT") {
      errors.push('themePreference must be "CRT_DARK" or "PAPER_LIGHT".');
    }

    if (typeof raw.totalRuns !== "number" || !Number.isFinite(raw.totalRuns) || raw.totalRuns < 0) {
      errors.push("totalRuns must be a non-negative number.");
    }

    const scenarioRuns: Record<string, number> = {};
    if (!isPlainObject(raw.scenarioRuns)) {
      errors.push("scenarioRuns must be an object mapping scenarioId to run count.");
    } else {
      for (const [key, val] of Object.entries(raw.scenarioRuns)) {
        if (typeof val !== "number" || !Number.isFinite(val) || val < 0) {
          errors.push(`scenarioRuns["${key}"] must be a non-negative number.`);
        } else {
          scenarioRuns[key] = val;
        }
      }
    }

    const savedConfigs: Record<string, SavedScenarioConfig> = {};
    if (!isPlainObject(raw.savedConfigs)) {
      errors.push("savedConfigs must be an object.");
    } else {
      for (const [id, cfg] of Object.entries(raw.savedConfigs)) {
        if (!isPlainObject(cfg)) {
          errors.push(`savedConfigs["${id}"] must be an object.`);
          continue;
        }
        if (!isScenarioMode(cfg.mode)) {
          errors.push(`savedConfigs["${id}"].mode must be "works" or "breaks".`);
          continue;
        }
        if (!isPlainObject(cfg.params)) {
          errors.push(`savedConfigs["${id}"].params must be an object.`);
          continue;
        }
        const params: Record<string, TrackParameterValue> = {};
        let paramsValid = true;
        for (const [pKey, pVal] of Object.entries(cfg.params)) {
          if (!isTrackParameterValue(pVal)) {
            errors.push(`savedConfigs["${id}"].params["${pKey}"] has invalid value type.`);
            paramsValid = false;
          } else {
            params[pKey] = pVal;
          }
        }
        if (paramsValid) {
          savedConfigs[id] = { mode: cfg.mode, params };
        }
      }
    }

    let customScenarios: CustomScenarioDefinition[] | undefined;
    if (raw.customScenarios !== undefined) {
      if (!Array.isArray(raw.customScenarios)) {
        errors.push("customScenarios must be an array when provided.");
      } else {
        if (this.customScenarioValidator) {
          raw.customScenarios.forEach((entry, idx) => {
            errors.push(...this.customScenarioValidator!(entry, idx));
          });
        }
        customScenarios = raw.customScenarios as CustomScenarioDefinition[];
      }
    }

    if (errors.length > 0) {
      return { ok: false, errors };
    }

    return {
      ok: true,
      data: {
        schemaVersion: 1,
        themePreference: raw.themePreference as "CRT_DARK" | "PAPER_LIGHT",
        totalRuns: raw.totalRuns as number,
        scenarioRuns,
        savedConfigs,
        ...(customScenarios !== undefined ? { customScenarios } : {}),
      },
    };
  }
}
