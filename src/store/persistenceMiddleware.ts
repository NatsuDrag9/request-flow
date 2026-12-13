import type { Middleware } from "@reduxjs/toolkit";
import { StorageEngine } from "@services/storage";
import {
  recordPipelineComplete,
  resetActiveScenarioConfig,
  saveActiveScenarioConfig,
  toggleTheme,
  type PipelineUiState,
} from "./pipelineSlice";

export function createPersistenceMiddleware(
  storage: StorageEngine | null
): Middleware<unknown, { pipeline: PipelineUiState }> {
  return (storeApi) => (next) => (action) => {
    const result = next(action);
    if (!storage) return result;

    const state = storeApi.getState().pipeline;
    if (
      toggleTheme.match(action) ||
      saveActiveScenarioConfig.match(action) ||
      resetActiveScenarioConfig.match(action)
    ) {
      const current = storage.load();
      storage.save({
        ...current,
        themePreference: state.theme,
        savedScenarioConfigs: state.savedScenarioConfigs,
      });
    } else if (recordPipelineComplete.match(action)) {
      storage.recordRun(action.payload.scenarioId);
    }

    return result;
  };
}
