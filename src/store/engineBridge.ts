import {
  IndexedDbPersistenceStore,
  PlaybackController,
  ScenarioJsonValidator,
  ScenarioRunnerOrchestrator,
  StateSerializer,
  isEasyScenarioInput,
  normalizeEasyScenario,
  validateCustomScenario,
  validateEasyScenario,
  type EasyScenarioInput,
  type RunnerPersistedState,
  type RunnerSnapshot,
  type ScenarioMode,
  type TrackParameterValue,
  type ValidationResult,
} from "@services/runner";
import { createDefaultTrackRegistry } from "@tracks/index";
import type { AppDispatch } from "./index";
import {
  hydrateFromStorage,
  recordPipelineComplete,
  resetAllStorage,
  selectScenario,
  syncSnapshot,
} from "./pipelineSlice";

const registry = createDefaultTrackRegistry();

function getFallbackStorageBackend() {
  try {
    if (typeof window !== "undefined" && window.localStorage) {
      return window.localStorage;
    }
  } catch {
    // Restricted storage environment
  }
  return null;
}

export const persistenceStore = new IndexedDbPersistenceStore({
  fallbackBackend: getFallbackStorageBackend(),
});

let orchestratorInstance: ScenarioRunnerOrchestrator | null = null;
let activeDispatch: AppDispatch | null = null;
let subscribed = false;

export function getTrackRegistry() {
  return registry;
}

export function getOrchestrator(): ScenarioRunnerOrchestrator {
  if (!orchestratorInstance) {
    orchestratorInstance = new ScenarioRunnerOrchestrator({
      registry,
      initialScenarioId: "order_create",
      initialMode: "works",
      playback: new PlaybackController({
        stayDurationMs: 1200,
        transitionDurationMs: 550,
      }),
      persistence: persistenceStore,
      serializer: new StateSerializer(new ScenarioJsonValidator(validateCustomScenario)),
    });
  }
  return orchestratorInstance;
}

export function initEngineBridge(dispatch: AppDispatch): void {
  activeDispatch = dispatch;
  const orchestrator = getOrchestrator();
  if (!subscribed) {
    orchestrator.on("snapshot", (snap: RunnerSnapshot) => {
      activeDispatch?.(syncSnapshot(snap));
    });
    orchestrator.on("complete", (snap: RunnerSnapshot) => {
      activeDispatch?.(recordPipelineComplete({ scenarioId: snap.scenarioId }));
    });
    subscribed = true;
  }

  activeDispatch(syncSnapshot(orchestrator.getSnapshot()));

  void persistenceStore.load().then((persisted) => {
    if (persisted.customScenarios && persisted.customScenarios.length > 0) {
      orchestrator.registerCustomScenarios(persisted.customScenarios);
    }
    activeDispatch?.(hydrateFromStorage(persisted));
    const currentId = orchestrator.getSnapshot().scenarioId;
    const saved = persisted.savedConfigs[currentId];
    if (saved) {
      orchestrator.setMode(saved.mode);
      orchestrator.setParams(saved.params);
    }
  });
}

export function engineTogglePlayPause(): void {
  const orchestrator = getOrchestrator();
  if (orchestrator.getSnapshot().status === "IN_FLIGHT") {
    orchestrator.pause();
  } else {
    orchestrator.start();
  }
}

export function engineStepForward(): void {
  getOrchestrator().stepForward();
}

export function engineStepBack(): void {
  getOrchestrator().stepBackward();
}

export function engineReset(): void {
  getOrchestrator().reset();
}

export function engineSelectScenario(
  scenarioId: string,
  savedConfig?: { mode: ScenarioMode; params: Record<string, TrackParameterValue> } | null
): void {
  const orchestrator = getOrchestrator();
  orchestrator.selectScenario(scenarioId);
  if (savedConfig) {
    orchestrator.setMode(savedConfig.mode);
    orchestrator.setParams(savedConfig.params);
  } else {
    orchestrator.setMode("works");
  }
  activeDispatch?.(selectScenario(scenarioId));
}

export function engineSetMode(mode: ScenarioMode): void {
  getOrchestrator().setMode(mode);
}

export function engineSetParam(id: string, value: TrackParameterValue): void {
  getOrchestrator().setParams({ [id]: value });
}

export function engineResetScenarioDefaults(): void {
  const orchestrator = getOrchestrator();
  const active = orchestrator.getActiveScenario();
  orchestrator.setMode("works");
  orchestrator.setParams({ ...active.defaultParams });
}

export async function engineResetAllStorage(): Promise<void> {
  const fresh = await persistenceStore.reset();
  activeDispatch?.(resetAllStorage(fresh));
  engineResetScenarioDefaults();
}

export async function engineExportStateJson(): Promise<string> {
  return getOrchestrator().exportStateJson();
}

export async function engineSaveEasyScenario(
  input: EasyScenarioInput
): Promise<ValidationResult<RunnerPersistedState>> {
  const easyErrors = validateEasyScenario(input);
  if (easyErrors.length > 0) {
    return { ok: false, errors: easyErrors };
  }
  const existing = await persistenceStore.load();
  const orchestrator = getOrchestrator();
  const customDef = normalizeEasyScenario(input);
  const merged: RunnerPersistedState = {
    ...existing,
    customScenarios: [
      ...(existing.customScenarios ?? []).filter((c) => c.id !== customDef.id),
      customDef,
    ],
  };
  orchestrator.registerCustomScenarios([customDef]);
  await persistenceStore.save(merged);
  activeDispatch?.(hydrateFromStorage(merged));
  orchestrator.selectScenario(customDef.id);
  return { ok: true, data: merged };
}

export async function engineImportStateJson(
  rawJson: string
): Promise<ValidationResult<RunnerPersistedState>> {
  const existing = await persistenceStore.load();
  const orchestrator = getOrchestrator();

  let parsed: unknown;
  try {
    parsed = JSON.parse(rawJson);
  } catch (error) {
    const message = error instanceof Error ? error.message : "Invalid JSON syntax.";
    return { ok: false, errors: [`Failed to parse JSON: ${message}`] };
  }

  // Auto-detect Easy Scenario boilerplate format
  if (isEasyScenarioInput(parsed)) {
    const easyErrors = validateEasyScenario(parsed);
    if (easyErrors.length > 0) {
      return { ok: false, errors: easyErrors };
    }
    const customDef = normalizeEasyScenario(parsed as unknown as EasyScenarioInput);
    const merged: RunnerPersistedState = {
      ...existing,
      customScenarios: [
        ...(existing.customScenarios ?? []).filter((c) => c.id !== customDef.id),
        customDef,
      ],
    };
    orchestrator.registerCustomScenarios([customDef]);
    await persistenceStore.save(merged);
    activeDispatch?.(hydrateFromStorage(merged));
    orchestrator.selectScenario(customDef.id);
    return { ok: true, data: merged };
  }

  const result = await orchestrator.importStateJson(rawJson);
  if (result.ok) {
    const isFreshTemplate =
      result.data.totalRuns === 0 &&
      Object.keys(result.data.scenarioRuns).length === 0 &&
      (result.data.customScenarios?.length ?? 0) > 0;

    const merged: RunnerPersistedState = isFreshTemplate
      ? {
          ...existing,
          customScenarios: [
            ...(existing.customScenarios ?? []).filter(
              (c) => !result.data.customScenarios?.some((n) => n.id === c.id)
            ),
            ...(result.data.customScenarios ?? []),
          ],
        }
      : result.data;

    if (isFreshTemplate) {
      await persistenceStore.save(merged);
    }

    activeDispatch?.(hydrateFromStorage(merged));
    if (result.data.customScenarios && result.data.customScenarios.length > 0) {
      const firstCustom = result.data.customScenarios[0];
      orchestrator.selectScenario(firstCustom.id);
    }
  }
  return result;
}
