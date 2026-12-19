import type { Middleware } from "@reduxjs/toolkit";
import type { IPersistenceStore } from "@services/runner";
import {
  recordPipelineComplete,
  resetActiveScenarioConfig,
  saveActiveScenarioConfig,
  toggleTheme,
  type PipelineUiState,
} from "./pipelineSlice";

export function createPersistenceMiddleware(
  store: IPersistenceStore
): Middleware<unknown, { pipeline: PipelineUiState }> {
  return (storeApi) => (next) => (action) => {
    const result = next(action);

    if (
      toggleTheme.match(action) ||
      saveActiveScenarioConfig.match(action) ||
      resetActiveScenarioConfig.match(action) ||
      recordPipelineComplete.match(action)
    ) {
      const state = storeApi.getState().pipeline;
      void store.save({
        schemaVersion: 1,
        themePreference: state.theme,
        totalRuns: state.totalRuns,
        scenarioRuns: state.scenarioRuns,
        savedConfigs: state.savedConfigs,
        customScenarios: state.customScenarios,
      });
    }

    return result;
  };
}
