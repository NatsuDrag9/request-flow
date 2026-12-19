// @vitest-environment jsdom
import "@testing-library/jest-dom/vitest";
import { configureStore } from "@reduxjs/toolkit";
import { act, cleanup, fireEvent, render, screen, within } from "@testing-library/react";
import { Provider } from "react-redux";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import App from "@/App";
import { engineSelectScenario, getTrackRegistry } from "@store/engineBridge";
import pipelineReducer from "@store/pipelineSlice";

function renderApp() {
  const store = configureStore({
    reducer: { pipeline: pipelineReducer },
  });
  return {
    store,
    ...render(
      <Provider store={store}>
        <App />
      </Provider>
    ),
  };
}

describe("RequestFlow Full App E2E (Unified Scenario & Lab Studio Modal)", () => {
  afterEach(() => {
    cleanup();
  });

  beforeEach(() => {
    window.localStorage.clear();
    engineSelectScenario("order_create", null);
  });

  it("toggles theme, view mode, WORKS/BREAKS mode, lab controls in modal, and stage inspector copy", async () => {
    Object.assign(document, {
      execCommand: vi.fn().mockReturnValue(true),
    });

    renderApp();

    // 1. Theme toggle
    fireEvent.click(screen.getByRole("button", { name: /THEME: CRT_DARK/i }));
    expect(screen.getByRole("button", { name: /THEME: PAPER_LIGHT/i })).toBeInTheDocument();
    expect(document.documentElement.getAttribute("data-theme")).toBe("PAPER_LIGHT");

    // 2. View mode switcher
    fireEvent.click(screen.getByRole("tab", { name: /SEQUENCE/i }));
    expect(screen.getByText("CLIENT")).toBeInTheDocument();
    fireEvent.click(screen.getByRole("tab", { name: /NETWORK/i }));
    expect(screen.getByRole("img", { name: /isometric backend network map/i })).toBeInTheDocument();

    // 3. Open unified Scenario & Lab Studio Modal
    fireEvent.click(screen.getByTitle("Configure Scenario, Mode & Lab Parameters"));
    const studioDialog = screen.getByRole("dialog", { name: /SCENARIO & LAB STUDIO/i });

    // Toggle BREAKS on Happy Path (Standard Checkout) via ModeToggle switch
    const checkoutToggle = within(studioDialog).getByRole("switch", {
      name: /Happy Path \(Standard Checkout\) mode toggle/i,
    });
    fireEvent.click(checkoutToggle);
    expect(within(studioDialog).getAllByText("CUSTOM").length).toBeGreaterThanOrEqual(1);

    // Toggle back to WORKS
    fireEvent.click(checkoutToggle);
    expect(within(studioDialog).getAllByText("DEFAULT").length).toBeGreaterThanOrEqual(1);

    // Toggle Viewer (403) in Lab Config panel
    fireEvent.click(within(studioDialog).getByRole("button", { name: /Viewer \(403\)/i }));
    expect(within(studioDialog).getAllByText("CUSTOM").length).toBeGreaterThanOrEqual(1);
    fireEvent.click(within(studioDialog).getByRole("button", { name: /Close scenario picker/i }));

    // Scenario Info shows Active Lab Override banner
    fireEvent.click(screen.getByRole("button", { name: /SCENARIO INFO/i }));
    expect(screen.getByText(/ACTIVE LAB OVERRIDE/i)).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: /Close scenario info/i }));

    // Reset Lab config via Studio modal (click scenario first to reveal Lab Config)
    fireEvent.click(screen.getByTitle("Configure Scenario, Mode & Lab Parameters"));
    const resetDialog = screen.getByRole("dialog", { name: /SCENARIO & LAB STUDIO/i });
    const resetScenariosPanel = within(resetDialog).getByLabelText("Scenarios Panel");
    fireEvent.click(within(resetScenariosPanel).getByText("Happy Path (Standard Checkout)"));
    fireEvent.click(screen.getByRole("button", { name: /RESET CONFIG/i }));
    expect(screen.getByText("LAB: DEFAULT")).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: /Close scenario picker/i }));

    // 4. Stage Inspector & Copy
    fireEvent.click(screen.getByRole("button", { name: /INSPECT WIRE/i }));
    fireEvent.click(screen.getByRole("tab", { name: /WIRE TELEMETRY/i }));
    const copyBtn = screen.getByRole("button", { name: /Copy telemetry data/i });
    await act(async () => {
      fireEvent.click(copyBtn);
    });
    expect(screen.getByText(/COPIED ✓/i)).toBeInTheDocument();
  });

  it("runs through every available scenario in the Studio modal to its expected halt status", () => {
    renderApp();
    const scenarios = getTrackRegistry().getAll();
    expect(scenarios.length).toBeGreaterThanOrEqual(8);

    for (const sc of scenarios) {
      fireEvent.click(screen.getByTitle("Configure Scenario, Mode & Lab Parameters"));
      const dialog = screen.getByRole("dialog", { name: /SCENARIO & LAB STUDIO/i });
      const scenariosPanel = within(dialog).getByLabelText("Scenarios Panel");
      fireEvent.click(within(scenariosPanel).getByText(sc.name));
      fireEvent.click(within(dialog).getByRole("button", { name: /Close scenario picker/i }));

      const expected = sc.evaluate("works", sc.defaultParams);
      const stepFwdBtn = screen.getByRole("button", { name: /STEP FWD/i });
      const maxSteps = (expected.haltNode + 1) * 2 + 2;

      for (let i = 0; i < maxSteps; i++) {
        const statusText = document.querySelector(".rf-telemetry-status-pill")?.textContent;
        if (statusText === "HALTED_SUCCESS" || statusText === "HALTED_ERROR") {
          break;
        }
        fireEvent.click(stepFwdBtn);
      }

      const finalStatus = document.querySelector(".rf-telemetry-status-pill")?.textContent;
      expect(finalStatus).toBe(expected.resultStatus);

      fireEvent.click(screen.getByRole("button", { name: /SCENARIO INFO/i }));
      const infoDialog = screen.getByRole("dialog");
      expect(
        within(infoDialog).getAllByText(new RegExp(expected.outcomeBadge)).length
      ).toBeGreaterThanOrEqual(1);
      fireEvent.click(screen.getByRole("button", { name: /Close scenario info/i }));

      fireEvent.click(screen.getByRole("button", { name: /^\[ ↺ RESET \]$/i }));
      expect(document.querySelector(".rf-telemetry-status-pill")?.textContent).toBe("READY");
    }
  });
});
