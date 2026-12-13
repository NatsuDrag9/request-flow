import { createSlice, type PayloadAction } from "@reduxjs/toolkit";
import type { EngineState } from "@services/types";
import type { LabParameterOverrides } from "@services/scenarios";
import type { InspectorTab } from "@services/inspector";
import type { AppStateV3, ScenarioConfigSnapshot, ScenarioRunCounts } from "@services/storage";

export type ViewMode = "network" | "sequence";
export type ThemeMode = "CRT_DARK" | "PAPER_LIGHT";

export interface LabParams {
  rateLimiter: boolean;
  userRole: "viewer" | "member" | "admin";
  latency: "normal" | "lag";
  concurrency: "idempotent" | "cas";
}

export interface PipelineUiState {
  scenarioId: string;
  engineState: EngineState;
  viewMode: ViewMode;
  theme: ThemeMode;
  labOpen: boolean;
  labParams: LabParams;
  savedScenarioConfigs: Record<string, ScenarioConfigSnapshot>;
  inspectorOpen: boolean;
  inspectedNodeIndex: number | null;
  inspectorTab: InspectorTab;
  pickerOpen: boolean;
  infoOpen: boolean;
  totalRuns: number;
  scenarioRuns: ScenarioRunCounts;
  toastMessage: string | null;
}

export function getDefaultLabParamsForScenario(scenarioId: string): LabParams {
  const defaults: LabParams = {
    rateLimiter: true,
    userRole: "member",
    latency: "normal",
    concurrency: "idempotent",
  };
  if (scenarioId === "token_bucket_empty") defaults.rateLimiter = false;
  if (scenarioId === "rbac_restriction") defaults.userRole = "viewer";
  if (scenarioId === "db_pool_timeout" || scenarioId === "query_degraded") defaults.latency = "lag";
  if (scenarioId === "optimistic_lock_cas") defaults.concurrency = "cas";
  return defaults;
}

export function getActiveScenarioOverrides(
  scenarioId: string,
  currentParams: LabParams
): LabParameterOverrides | null {
  const defaults = getDefaultLabParamsForScenario(scenarioId);
  const overrides: LabParameterOverrides = {};
  if (currentParams.rateLimiter !== defaults.rateLimiter) overrides.rateLimiter = currentParams.rateLimiter;
  if (currentParams.userRole !== defaults.userRole) overrides.userRole = currentParams.userRole;
  if (currentParams.latency !== defaults.latency) overrides.latency = currentParams.latency;
  if (currentParams.concurrency !== defaults.concurrency) overrides.concurrency = currentParams.concurrency;
  return Object.keys(overrides).length > 0 ? overrides : null;
}

const initialState: PipelineUiState = {
  scenarioId: "order_create",
  engineState: {
    status: "READY",
    currentNode: 0,
    direction: "DOWNSTREAM",
    scenarioId: "order_create",
    haltNode: 5,
    isCompleted: false,
    isTransiting: false,
    transitionTarget: null,
  },
  viewMode: "network",
  theme: "CRT_DARK",
  labOpen: false,
  labParams: getDefaultLabParamsForScenario("order_create"),
  savedScenarioConfigs: {},
  inspectorOpen: false,
  inspectedNodeIndex: null,
  inspectorTab: "OVERVIEW",
  pickerOpen: false,
  infoOpen: false,
  totalRuns: 0,
  scenarioRuns: {},
  toastMessage: null,
};

export const pipelineSlice = createSlice({
  name: "pipeline",
  initialState,
  reducers: {
    hydrateFromStorage(state, action: PayloadAction<AppStateV3>) {
      state.theme = action.payload.themePreference;
      state.totalRuns = action.payload.totalRuns;
      state.scenarioRuns = action.payload.scenarioRuns;
      state.savedScenarioConfigs = action.payload.savedScenarioConfigs || {};
      const savedForCurrent = state.savedScenarioConfigs[state.scenarioId];
      state.labParams = {
        ...getDefaultLabParamsForScenario(state.scenarioId),
        ...savedForCurrent,
      };
    },
    syncEngineState(state, action: PayloadAction<EngineState>) {
      state.engineState = action.payload;
    },
    selectScenario(state, action: PayloadAction<string>) {
      const scenarioId = action.payload;
      state.scenarioId = scenarioId;
      const saved = state.savedScenarioConfigs[scenarioId];
      state.labParams = {
        ...getDefaultLabParamsForScenario(scenarioId),
        ...saved,
      };
      state.pickerOpen = false;
    },
    toggleTheme(state) {
      state.theme = state.theme === "CRT_DARK" ? "PAPER_LIGHT" : "CRT_DARK";
    },
    setViewMode(state, action: PayloadAction<ViewMode>) {
      state.viewMode = action.payload;
    },
    toggleLabOpen(state) {
      state.labOpen = !state.labOpen;
    },
    setLabParam<K extends keyof LabParams>(
      state: PipelineUiState,
      action: PayloadAction<{ param: K; value: LabParams[K] }>
    ) {
      state.labParams[action.payload.param] = action.payload.value;
    },
    saveActiveScenarioConfig(state) {
      state.savedScenarioConfigs[state.scenarioId] = { ...state.labParams };
    },
    resetActiveScenarioConfig(state) {
      delete state.savedScenarioConfigs[state.scenarioId];
      state.labParams = getDefaultLabParamsForScenario(state.scenarioId);
    },
    openInspector(state, action: PayloadAction<number>) {
      state.inspectedNodeIndex = action.payload;
      state.inspectorOpen = true;
    },
    closeInspector(state) {
      state.inspectorOpen = false;
    },
    setInspectorTab(state, action: PayloadAction<InspectorTab>) {
      state.inspectorTab = action.payload;
    },
    setPickerOpen(state, action: PayloadAction<boolean>) {
      state.pickerOpen = action.payload;
    },
    setInfoOpen(state, action: PayloadAction<boolean>) {
      state.infoOpen = action.payload;
    },
    recordPipelineComplete(state, action: PayloadAction<{ scenarioId: string }>) {
      const id = action.payload.scenarioId;
      state.totalRuns += 1;
      state.scenarioRuns[id] = (state.scenarioRuns[id] ?? 0) + 1;
    },
    resetAllStorage(state, action: PayloadAction<AppStateV3>) {
      state.totalRuns = action.payload.totalRuns;
      state.scenarioRuns = action.payload.scenarioRuns;
      state.savedScenarioConfigs = action.payload.savedScenarioConfigs;
      state.labParams = getDefaultLabParamsForScenario(state.scenarioId);
    },
    setToast(state, action: PayloadAction<string | null>) {
      state.toastMessage = action.payload;
    },
  },
});

export const {
  hydrateFromStorage,
  syncEngineState,
  selectScenario,
  toggleTheme,
  setViewMode,
  toggleLabOpen,
  setLabParam,
  saveActiveScenarioConfig,
  resetActiveScenarioConfig,
  openInspector,
  closeInspector,
  setInspectorTab,
  setPickerOpen,
  setInfoOpen,
  recordPipelineComplete,
  resetAllStorage,
  setToast,
} = pipelineSlice.actions;

export default pipelineSlice.reducer;
