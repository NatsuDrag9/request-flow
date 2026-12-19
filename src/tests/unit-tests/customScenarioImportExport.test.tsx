// @vitest-environment jsdom
import "@testing-library/jest-dom/vitest";
import { configureStore } from "@reduxjs/toolkit";
import { act, cleanup, fireEvent, render, screen } from "@testing-library/react";
import { Provider } from "react-redux";
import { afterEach, describe, expect, it } from "vitest";
import App from "@/App";
import {
  IndexedDbPersistenceStore,
  SAMPLE_CUSTOM_SCENARIO,
  ScenarioJsonValidator,
  ScenarioRunnerOrchestrator,
  StateSerializer,
  createDefaultRunnerState,
  validateCustomScenario,
} from "@services/runner";
import type { StorageBackend } from "@services/storage";
import pipelineReducer from "@store/pipelineSlice";
import { createDefaultTrackRegistry } from "@tracks/index";

class MemoryBackend implements StorageBackend {
  private readonly store = new Map<string, string>();
  getItem(k: string): string | null {
    return this.store.get(k) ?? null;
  }
  setItem(k: string, v: string): void {
    this.store.set(k, v);
  }
  removeItem(k: string): void {
    this.store.delete(k);
  }
}

describe("Custom Scenario Validation & Orchestrator Import/Export", () => {
  afterEach(() => {
    cleanup();
  });

  it("validates SAMPLE_CUSTOM_SCENARIO cleanly and rejects malformed custom scenarios", () => {
    expect(validateCustomScenario(SAMPLE_CUSTOM_SCENARIO, 0)).toEqual([]);
    const errs = validateCustomScenario({ id: "", nodes: [] }, 0);
    expect(errs.length).toBeGreaterThanOrEqual(4);
  });

  it("imports customScenarios into TrackRegistry and executes works vs breaks", async () => {
    const registry = createDefaultTrackRegistry();
    const persistence = new IndexedDbPersistenceStore({
      fallbackBackend: new MemoryBackend(),
      useIndexedDb: false,
    });
    const serializer = new StateSerializer(new ScenarioJsonValidator(validateCustomScenario));

    const orchestrator = new ScenarioRunnerOrchestrator({
      registry,
      initialScenarioId: "order_create",
      persistence,
      serializer,
    });

    const bundle = {
      ...createDefaultRunnerState(),
      customScenarios: [SAMPLE_CUSTOM_SCENARIO],
    };

    const res = await orchestrator.importStateJson(JSON.stringify(bundle));
    expect(res.ok).toBe(true);

    orchestrator.selectScenario(SAMPLE_CUSTOM_SCENARIO.id);
    expect(orchestrator.getSnapshot().evaluation.outcomeBadge).toBe("HTTP 200");
    expect(orchestrator.getSnapshot().evaluation.resultStatus).toBe("HALTED_SUCCESS");

    orchestrator.setMode("breaks");
    expect(orchestrator.getSnapshot().evaluation.outcomeBadge).toBe("HTTP 503");
    expect(orchestrator.getSnapshot().evaluation.resultStatus).toBe("HALTED_ERROR");
  });

  it("supports loading sample custom scenario and importing via ImportExportModal UI", async () => {
    const store = configureStore({
      reducer: { pipeline: pipelineReducer },
    });

    render(
      <Provider store={store}>
        <App />
      </Provider>
    );

    // Open Lab drawer -> click [ ⇄ JSON I/O ]
    fireEvent.click(screen.getByRole("button", { name: /Toggle Lab Controls Drawer/i }));
    fireEvent.click(screen.getByRole("button", { name: /JSON I\/O/i }));

    expect(screen.getByRole("dialog", { name: /JSON IMPORT \/ EXPORT/i })).toBeInTheDocument();

    // Switch to IMPORT / CUSTOM tab
    fireEvent.click(screen.getByRole("tab", { name: /IMPORT \/ CUSTOM/i }));

    // Load sample custom scenario and import
    fireEvent.click(screen.getByRole("button", { name: /LOAD SAMPLE CUSTOM SCENARIO/i }));
    await act(async () => {
      fireEvent.click(screen.getByRole("button", { name: /VALIDATE & IMPORT/i }));
    });

    // Modal closes and custom scenario becomes active
    expect(screen.queryByRole("dialog", { name: /JSON IMPORT \/ EXPORT/i })).not.toBeInTheDocument();
    expect(screen.getByText(SAMPLE_CUSTOM_SCENARIO.name)).toBeInTheDocument();
  });
});
