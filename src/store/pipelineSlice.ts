import { createSlice, type PayloadAction } from "@reduxjs/toolkit";
import type { InspectorTab } from "@services/inspector";
import type {
  CustomScenarioDefinition,
  RunnerPersistedState,
  RunnerSnapshot,
  SavedScenarioConfig,
  ScenarioMode,
  TrackParameterValue,
} from "@services/runner/types";
import { createDefaultTrackRegistry } from "@tracks/index";

export type ViewMode = "network" | "sequence";
export type ThemeMode = "CRT_DARK" | "PAPER_LIGHT";

const defaultRegistry = createDefaultTrackRegistry();
const initialScenario = defaultRegistry.getById("order_create");
const initialEvaluation = initialScenario.evaluate("works", initialScenario.defaultParams);

const initialSnapshot: RunnerSnapshot = {
  scenarioId: initialScenario.id,
  trackId: initialScenario.trackId,
  mode: "works",
  params: { ...initialScenario.defaultParams },
  status: "READY",
  currentNode: 0,
  direction: "DOWNSTREAM",
  haltNode: initialEvaluation.haltNode,
  isCompleted: false,
  isTransiting: false,
  transitionTarget: null,
  evaluation: initialEvaluation,
};

export interface PipelineUiState {
  scenarioId: string;
  mode: ScenarioMode;
  params: Record<string, TrackParameterValue>;
  snapshot: RunnerSnapshot;
  viewMode: ViewMode;
  theme: ThemeMode;
  labOpen: boolean;
  savedConfigs: Record<string, SavedScenarioConfig>;
  inspectorOpen: boolean;
  inspectedNodeIndex: number | null;
  inspectorTab: InspectorTab;
  pickerOpen: boolean;
  infoOpen: boolean;
  importExportOpen: boolean;
  builderOpen: boolean;
  customScenarios: CustomScenarioDefinition[];
  totalRuns: number;
  scenarioRuns: Record<string, number>;
  toastMessage: string | null;
}

export function hasCustomLabOverrides(
  defaultParams: Record<string, TrackParameterValue>,
  currentParams: Record<string, TrackParameterValue>,
  mode: ScenarioMode
): boolean {
  if (mode === "breaks") return true;
  for (const [k, v] of Object.entries(defaultParams)) {
    if (currentParams[k] !== v) return true;
  }
  return false;
}

const initialState: PipelineUiState = {
  scenarioId: initialScenario.id,
  mode: "works",
  params: { ...initialScenario.defaultParams },
  snapshot: initialSnapshot,
  viewMode: "network",
  theme: "CRT_DARK",
  labOpen: false,
  savedConfigs: {},
  inspectorOpen: false,
  inspectedNodeIndex: null,
  inspectorTab: "OVERVIEW",
  pickerOpen: false,
  infoOpen: false,
  importExportOpen: false,
  builderOpen: false,
  customScenarios: [],
  totalRuns: 0,
  scenarioRuns: {},
  toastMessage: null,
};

export const pipelineSlice = createSlice({
  name: "pipeline",
  initialState,
  reducers: {
    hydrateFromStorage(state, action: PayloadAction<RunnerPersistedState>) {
      state.theme = action.payload.themePreference;
      state.totalRuns = action.payload.totalRuns;
      state.scenarioRuns = { ...action.payload.scenarioRuns };
      state.savedConfigs = { ...action.payload.savedConfigs };
      state.customScenarios = action.payload.customScenarios ?? [];
      const saved = state.savedConfigs[state.scenarioId];
      if (saved) {
        state.mode = saved.mode;
        state.params = { ...state.params, ...saved.params };
      }
    },
    syncSnapshot(state, action: PayloadAction<RunnerSnapshot>) {
      state.snapshot = action.payload;
      state.scenarioId = action.payload.scenarioId;
      state.mode = action.payload.mode;
      state.params = { ...action.payload.params };
    },
    selectScenario(state, action: PayloadAction<string>) {
      state.scenarioId = action.payload;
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
    saveActiveScenarioConfig(state) {
      state.savedConfigs[state.scenarioId] = {
        mode: state.mode,
        params: { ...state.params },
      };
    },
    resetActiveScenarioConfig(state) {
      delete state.savedConfigs[state.scenarioId];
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
    setImportExportOpen(state, action: PayloadAction<boolean>) {
      state.importExportOpen = action.payload;
    },
    setBuilderOpen(state, action: PayloadAction<boolean>) {
      state.builderOpen = action.payload;
    },
    recordPipelineComplete(state, action: PayloadAction<{ scenarioId: string }>) {
      const id = action.payload.scenarioId;
      state.totalRuns += 1;
      state.scenarioRuns[id] = (state.scenarioRuns[id] ?? 0) + 1;
    },
    resetAllStorage(state, action: PayloadAction<RunnerPersistedState>) {
      state.totalRuns = action.payload.totalRuns;
      state.scenarioRuns = { ...action.payload.scenarioRuns };
      state.savedConfigs = { ...action.payload.savedConfigs };
      state.customScenarios = action.payload.customScenarios ?? [];
    },
    setToast(state, action: PayloadAction<string | null>) {
      state.toastMessage = action.payload;
    },
  },
});

export const {
  hydrateFromStorage,
  syncSnapshot,
  selectScenario,
  toggleTheme,
  setViewMode,
  toggleLabOpen,
  saveActiveScenarioConfig,
  resetActiveScenarioConfig,
  openInspector,
  closeInspector,
  setInspectorTab,
  setPickerOpen,
  setInfoOpen,
  setImportExportOpen,
  setBuilderOpen,
  recordPipelineComplete,
  resetAllStorage,
  setToast,
} = pipelineSlice.actions;

export default pipelineSlice.reducer;
