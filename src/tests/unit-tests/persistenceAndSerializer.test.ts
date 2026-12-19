import { describe, expect, it } from "vitest";
import type { StorageBackend } from "@services/storage";
import {
  IndexedDbPersistenceStore,
  ScenarioJsonValidator,
  StateSerializer,
  createDefaultRunnerState,
} from "@services/runner";

class MemoryStorageBackend implements StorageBackend {
  private readonly map = new Map<string, string>();
  getItem(key: string): string | null {
    return this.map.get(key) ?? null;
  }
  setItem(key: string, value: string): void {
    this.map.set(key, value);
  }
  removeItem(key: string): void {
    this.map.delete(key);
  }
}

describe("ScenarioJsonValidator & StateSerializer", () => {
  it("round-trips valid RunnerPersistedState JSON", () => {
    const serializer = new StateSerializer(new ScenarioJsonValidator());
    const state = {
      ...createDefaultRunnerState(),
      themePreference: "PAPER_LIGHT" as const,
      totalRuns: 4,
      scenarioRuns: { order_create: 3, rbac_restriction: 1 },
      savedConfigs: {
        order_create: { mode: "breaks" as const, params: { rateLimiter: false } },
      },
      customScenarios: [],
    };

    const json = serializer.exportToJson(state);
    const result = serializer.importFromJson(json);

    expect(result.ok).toBe(true);
    if (result.ok) {
      expect(result.data).toEqual(state);
    }
  });

  it("rejects unsupported schemaVersion and malformed fields", () => {
    const serializer = new StateSerializer(new ScenarioJsonValidator());
    const res = serializer.importFromJson(
      JSON.stringify({
        schemaVersion: 99,
        themePreference: "NEON",
        totalRuns: -5,
        scenarioRuns: { a: "nope" },
        savedConfigs: { a: { mode: "unknown", params: {} } },
      })
    );

    expect(res.ok).toBe(false);
    if (!res.ok) {
      expect(res.errors.length).toBeGreaterThanOrEqual(4);
    }
  });

  it("invokes customScenarioValidator hook for Phase 4 extensibility", () => {
    const validator = new ScenarioJsonValidator((entry, idx) =>
      typeof entry === "object" && entry !== null && "id" in entry
        ? []
        : [`customScenarios[${idx}] must be an object with an id.`]
    );
    const serializer = new StateSerializer(validator);

    const invalid = serializer.importFromJson(
      JSON.stringify({
        ...createDefaultRunnerState(),
        customScenarios: ["bad-entry"],
      })
    );
    expect(invalid.ok).toBe(false);
    if (!invalid.ok) {
      expect(invalid.errors[0]).toContain("customScenarios[0]");
    }
  });
});

describe("IndexedDbPersistenceStore", () => {
  it("migrates legacy requestflow_state_v3 from fallbackBackend non-destructively", async () => {
    const backend = new MemoryStorageBackend();
    backend.setItem(
      "requestflow_state_v3",
      JSON.stringify({
        version: 3,
        totalRuns: 7,
        scenarioRuns: { order_create: 5, rbac_restriction: 2 },
        lastRunTime: "2026-11-16T00:00:00Z",
        inspectedNodeHistory: [0, 3],
        themePreference: "PAPER_LIGHT",
        latencyStats: { avgDnsMs: 12, avgTlsMs: 38, avgDbMs: 15 },
        savedScenarioConfigs: {
          order_create: { userRole: "admin", rateLimiter: true },
        },
      })
    );

    const store = new IndexedDbPersistenceStore({
      fallbackBackend: backend,
      useIndexedDb: false,
    });

    const loaded = await store.load();
    expect(loaded.schemaVersion).toBe(1);
    expect(loaded.totalRuns).toBe(7);
    expect(loaded.themePreference).toBe("PAPER_LIGHT");
    expect(loaded.scenarioRuns.order_create).toBe(5);
    expect(loaded.savedConfigs.order_create).toEqual({
      mode: "works",
      params: { userRole: "admin", rateLimiter: true },
    });
  });

  it("saves and resets state cleanly via fallbackBackend", async () => {
    const backend = new MemoryStorageBackend();
    const store = new IndexedDbPersistenceStore({
      fallbackBackend: backend,
      useIndexedDb: false,
    });

    const initial = await store.load();
    expect(initial.totalRuns).toBe(0);

    await store.save({ ...initial, totalRuns: 3 });
    expect((await store.load()).totalRuns).toBe(3);

    const afterReset = await store.reset();
    expect(afterReset.totalRuns).toBe(0);
    expect((await store.load()).totalRuns).toBe(0);
  });
});
