/**
 * @fileoverview Deterministic evaluation controller that executes a scenario's
 * pure rule evaluator and caches the latest ScenarioEvaluation. Zero-DOM module.
 *
 * @example
 * ```ts
 * import { EvaluationController } from "@services/runner/EvaluationController";
 *
 * const evaluator = new EvaluationController();
 * const evaluation = evaluator.evaluate(scenario, "works", scenario.defaultParams);
 * console.log(evaluation.outcomeBadge);
 * ```
 */

import type {
  ScenarioEvaluation,
  ScenarioMode,
  TrackParameterValue,
  TrackScenario,
} from "./types";

/**
 * Evaluates a `TrackScenario` deterministically for a given mode and parameter set.
 */
export class EvaluationController {
  private currentEvaluation: ScenarioEvaluation | null = null;

  /**
   * Computes and caches a deterministic `ScenarioEvaluation`.
   */
  public evaluate(
    scenario: TrackScenario,
    mode: ScenarioMode,
    params: Record<string, TrackParameterValue>
  ): ScenarioEvaluation {
    const mergedParams = { ...scenario.defaultParams, ...params };
    this.currentEvaluation = scenario.evaluate(mode, mergedParams);
    return this.currentEvaluation;
  }

  /**
   * Returns the most recently computed `ScenarioEvaluation`.
   * Throws if `evaluate()` has not been called yet.
   */
  public getEvaluation(): ScenarioEvaluation {
    if (!this.currentEvaluation) {
      throw new Error("EvaluationController: no scenario has been evaluated yet.");
    }
    return this.currentEvaluation;
  }
}
