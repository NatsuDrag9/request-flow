import {
  IndexedDbPersistenceStore,
  PlaybackController,
  ScenarioJsonValidator,
  ScenarioRunnerOrchestrator,
  StateSerializer,
  type RunnerSnapshot,
  type ScenarioMode,
  type TrackParameterValue,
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
      serializer: new StateSerializer(new ScenarioJsonValidator()),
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
