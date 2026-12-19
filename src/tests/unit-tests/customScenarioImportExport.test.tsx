// @vitest-environment jsdom
import "@testing-library/jest-dom/vitest";
import { configureStore } from "@reduxjs/toolkit";
import { act, cleanup, fireEvent, render, screen } from "@testing-library/react";
import { Provider } from "react-redux";
import { afterEach, describe, expect, it } from "vitest";
import App from "@/App";
import {
  EASY_SCENARIO_BOILERPLATE,
  IndexedDbPersistenceStore,
  SAMPLE_CUSTOM_SCENARIO,
  ScenarioJsonValidator,
  ScenarioRunnerOrchestrator,
  StateSerializer,
  createDefaultRunnerState,
  normalizeEasyScenario,
  validateCustomScenario,
  validateEasyScenario,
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

describe("Custom Scenario Validation, Easy Format & Import/Export", () => {
  afterEach(() => {
    cleanup();
  });

  it("validates SAMPLE_CUSTOM_SCENARIO and EASY_SCENARIO_BOILERPLATE cleanly", () => {
    expect(validateCustomScenario(SAMPLE_CUSTOM_SCENARIO, 0)).toEqual([]);
    expect(validateEasyScenario(EASY_SCENARIO_BOILERPLATE)).toEqual([]);

    const normalized = normalizeEasyScenario(EASY_SCENARIO_BOILERPLATE);
    expect(normalized.id).toBe("custom_my_custom_scenario");
    expect(normalized.nodes).toHaveLength(3);
    expect(normalized.edges).toHaveLength(2);
    expect(normalized.works.resultStatus).toBe("HALTED_SUCCESS");
    expect(normalized.breaks.resultStatus).toBe("HALTED_ERROR");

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

  it("imports Easy Scenario boilerplate JSON directly via ImportExportModal UI", async () => {
    const store = configureStore({
      reducer: { pipeline: pipelineReducer },
    });

    render(
      <Provider store={store}>
        <App />
      </Provider>
    );

    // Open Studio modal -> click [ ⇄ JSON I/O ]
    fireEvent.click(screen.getByTitle("Configure Scenario, Mode & Lab Parameters"));
    fireEvent.click(screen.getByRole("button", { name: /JSON I\/O/i }));

    expect(screen.getByRole("dialog", { name: /JSON IMPORT \/ EXPORT/i })).toBeInTheDocument();

    // Switch to IMPORT / CUSTOM tab
    fireEvent.click(screen.getByRole("tab", { name: /IMPORT \/ CUSTOM/i }));
    fireEvent.click(screen.getByRole("button", { name: /\[ 📄 BOILERPLATE \.JSON \]/i }));
    expect(screen.getByRole("button", { name: /DOWNLOAD BOILERPLATE \.JSON/i })).toBeInTheDocument();

    // Edit JSON and import
    const textarea = screen.getByLabelText("Import JSON payload");
    fireEvent.change(textarea, {
      target: {
        value: JSON.stringify({
          ...EASY_SCENARIO_BOILERPLATE,
          name: "My Auth Flow",
        }),
      },
    });

    await act(async () => {
      fireEvent.click(screen.getByRole("button", { name: /VALIDATE & IMPORT/i }));
    });

    // Modal closes and custom scenario becomes active
    expect(screen.queryByRole("dialog", { name: /JSON IMPORT \/ EXPORT/i })).not.toBeInTheDocument();
    expect(screen.getByText("My Auth Flow")).toBeInTheDocument();
  });
});
