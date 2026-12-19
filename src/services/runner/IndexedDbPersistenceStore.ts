/**
 * @fileoverview IndexedDB persistence store implementing `IPersistenceStore` with
 * non-destructive migration from legacy `localStorage` (`requestflow_state_v3`)
 * and graceful fallback to an injected `StorageBackend` in headless/restricted environments.
 *
 * @example
 * ```ts
 * import { IndexedDbPersistenceStore } from "@services/runner/IndexedDbPersistenceStore";
 *
 * const store = new IndexedDbPersistenceStore({ fallbackBackend: myMemoryBackend });
 * const state = await store.load();
 * await store.save({ ...state, totalRuns: state.totalRuns + 1 });
 * ```
 */

import { StorageEngine, type StorageBackend } from "@services/storage";
import type { IPersistenceStore, RunnerPersistedState, SavedScenarioConfig } from "./types";

export const RUNNER_IDB_NAME = "requestflow_runner_db";
export const RUNNER_IDB_STORE = "runner_state";
export const RUNNER_IDB_KEY = "state_v1";
export const RUNNER_FALLBACK_KEY = "requestflow_runner_state_v1";

/** Creates a clean default `RunnerPersistedState` (`schemaVersion: 1`). */
export function createDefaultRunnerState(): RunnerPersistedState {
  return {
    schemaVersion: 1,
    themePreference: "CRT_DARK",
    totalRuns: 0,
    scenarioRuns: {},
    savedConfigs: {},
    customScenarios: [],
  };
}

/** Configuration options for `IndexedDbPersistenceStore`. */
export interface IndexedDbPersistenceOptions {
  dbName?: string;
  /** Optional injected StorageBackend used for fallback and legacy v3 migration. */
  fallbackBackend?: StorageBackend | null;
  /** Optional override for testing IndexedDB unavailability. */
  useIndexedDb?: boolean;
}

/**
 * Persists `RunnerPersistedState` in IndexedDB with automatic migration from
 * legacy `requestflow_state_v3` and graceful fallback to `StorageBackend`.
 */
export class IndexedDbPersistenceStore implements IPersistenceStore {
  private readonly dbName: string;
  private readonly fallbackBackend: StorageBackend | null;
  private readonly useIndexedDb: boolean;
  private inMemoryFallback: RunnerPersistedState | null = null;

  constructor(options: IndexedDbPersistenceOptions = {}) {
    this.dbName = options.dbName ?? RUNNER_IDB_NAME;
    this.fallbackBackend = options.fallbackBackend ?? null;
    this.useIndexedDb =
      options.useIndexedDb ??
      (typeof globalThis !== "undefined" && typeof globalThis.indexedDB !== "undefined");
  }

  /** Loads persisted state, migrating legacy v3 `localStorage` data if needed. */
  public async load(): Promise<RunnerPersistedState> {
    if (this.useIndexedDb) {
      try {
        const stored = await this.readFromIdb();
        if (stored) return stored;
      } catch {
        // Fall through to fallbackBackend / migration
      }
    }

    if (this.fallbackBackend) {
      try {
        const raw = this.fallbackBackend.getItem(RUNNER_FALLBACK_KEY);
        if (raw) {
          const parsed = JSON.parse(raw) as RunnerPersistedState;
          if (parsed && parsed.schemaVersion === 1) {
            return parsed;
          }
        }
      } catch {
        // Ignore corrupted fallback JSON
      }

      const migrated = this.migrateFromLegacyV3();
      if (migrated) {
        await this.save(migrated);
        return migrated;
      }
    }

    return this.inMemoryFallback ?? createDefaultRunnerState();
  }

  /** Saves state to IndexedDB and fallback backend when available. */
  public async save(state: RunnerPersistedState): Promise<void> {
    this.inMemoryFallback = { ...state };

    if (this.useIndexedDb) {
      try {
        await this.writeToIdb(state);
      } catch {
        // Graceful fallback
      }
    }

    if (this.fallbackBackend) {
      try {
        this.fallbackBackend.setItem(RUNNER_FALLBACK_KEY, JSON.stringify(state));
      } catch {
        // Storage quota or restricted access
      }
    }
  }

  /** Resets persisted runner state to defaults. */
  public async reset(): Promise<RunnerPersistedState> {
    const fresh = createDefaultRunnerState();
    await this.save(fresh);
    return fresh;
  }

  private migrateFromLegacyV3(): RunnerPersistedState | null {
    if (!this.fallbackBackend) return null;
    try {
      const hasLegacy =
        this.fallbackBackend.getItem("requestflow_state_v3") !== null ||
        this.fallbackBackend.getItem("requestflow_state_v2") !== null ||
        this.fallbackBackend.getItem("requestflow_state_v1") !== null;
      if (!hasLegacy) return null;

      const legacyEngine = new StorageEngine(this.fallbackBackend);
      const legacy = legacyEngine.load();
      const scenarioRuns: Record<string, number> = {};
      for (const [k, v] of Object.entries(legacy.scenarioRuns)) {
        if (typeof v === "number") scenarioRuns[k] = v;
      }

      const savedConfigs: Record<string, SavedScenarioConfig> = {};
      for (const [id, cfg] of Object.entries(legacy.savedScenarioConfigs ?? {})) {
        savedConfigs[id] = {
          mode: "works",
          params: {
            ...(cfg.rateLimiter !== undefined ? { rateLimiter: cfg.rateLimiter } : {}),
            ...(cfg.userRole !== undefined ? { userRole: cfg.userRole } : {}),
            ...(cfg.latency !== undefined ? { latency: cfg.latency } : {}),
            ...(cfg.concurrency !== undefined ? { concurrency: cfg.concurrency } : {}),
          },
        };
      }

      return {
        schemaVersion: 1,
        themePreference: legacy.themePreference,
        totalRuns: legacy.totalRuns,
        scenarioRuns,
        savedConfigs,
        customScenarios: [],
      };
    } catch {
      return null;
    }
  }

  private getDb(): Promise<IDBDatabase> {
    return new Promise((resolve, reject) => {
      const req = globalThis.indexedDB.open(this.dbName, 1);
      req.onupgradeneeded = () => {
        const db = req.result;
        if (!db.objectStoreNames.contains(RUNNER_IDB_STORE)) {
          db.createObjectStore(RUNNER_IDB_STORE);
        }
      };
      req.onsuccess = () => resolve(req.result);
      req.onerror = () => reject(req.error);
    });
  }

  private async readFromIdb(): Promise<RunnerPersistedState | null> {
    const db = await this.getDb();
    return new Promise((resolve, reject) => {
      const tx = db.transaction(RUNNER_IDB_STORE, "readonly");
      const store = tx.objectStore(RUNNER_IDB_STORE);
      const req = store.get(RUNNER_IDB_KEY);
      req.onsuccess = () => {
        const val = req.result as RunnerPersistedState | undefined;
        resolve(val && val.schemaVersion === 1 ? val : null);
      };
      req.onerror = () => reject(req.error);
    });
  }

  private async writeToIdb(state: RunnerPersistedState): Promise<void> {
    const db = await this.getDb();
    return new Promise((resolve, reject) => {
      const tx = db.transaction(RUNNER_IDB_STORE, "readwrite");
      const store = tx.objectStore(RUNNER_IDB_STORE);
      const req = store.put(state, RUNNER_IDB_KEY);
      req.onsuccess = () => resolve();
      req.onerror = () => reject(req.error);
    });
  }
}
