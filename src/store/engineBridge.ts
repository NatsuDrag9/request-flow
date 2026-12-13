import { PipelineEngine } from "@services/engine";
import type { EngineState } from "@services/types";
import type { LabParameterOverrides } from "@services/scenarios";
import type { AppDispatch } from "./index";
import { recordPipelineComplete, syncEngineState } from "./pipelineSlice";

let engineInstance: PipelineEngine | null = null;
let activeDispatch: AppDispatch | null = null;
let subscribed = false;

export function getEngine(): PipelineEngine {
  if (!engineInstance) {
    engineInstance = new PipelineEngine({
      scenarioId: "order_create",
      stayDurationMs: 1200,
      transitionDurationMs: 550,
    });
  }
  return engineInstance;
}

export function initEngineBridge(dispatch: AppDispatch): void {
  activeDispatch = dispatch;
  const engine = getEngine();
  if (!subscribed) {
    engine.on("stateChange", (nextState) => {
      activeDispatch?.(syncEngineState(nextState as EngineState));
    });
    engine.on("complete", (finalState) => {
      activeDispatch?.(
        recordPipelineComplete({ scenarioId: (finalState as EngineState).scenarioId })
      );
    });
    subscribed = true;
  }
  activeDispatch(syncEngineState(engine.getState()));
}

export function engineTogglePlayPause(): void {
  const engine = getEngine();
  const state = engine.getState();
  if (state.status === "IN_FLIGHT") {
    engine.pause();
  } else {
    engine.start();
  }
}

export function engineStepForward(): void {
  getEngine().stepForward();
}

export function engineStepBack(): void {
  getEngine().stepBackward();
}

export function engineReset(): void {
  getEngine().reset();
}

export function engineSelectScenario(
  scenarioId: string,
  overrides: LabParameterOverrides | null
): void {
  const engine = getEngine();
  engine.setLabOverrides(overrides);
  engine.setScenario(scenarioId);
}

export function engineSetLabOverrides(overrides: LabParameterOverrides | null): void {
  getEngine().setLabOverrides(overrides);
}
