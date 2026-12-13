import { describe, expect, it } from "vitest";
import reducer, {
  getActiveScenarioOverrides,
  openInspector,
  selectScenario,
  setLabParam,
  setViewMode,
  toggleTheme,
} from "@store/pipelineSlice";

describe("pipelineSlice", () => {
  it("toggles between CRT_DARK and PAPER_LIGHT themes", () => {
    const initial = reducer(undefined, { type: "@@INIT" });
    expect(initial.theme).toBe("CRT_DARK");

    const light = reducer(initial, toggleTheme());
    expect(light.theme).toBe("PAPER_LIGHT");

    const dark = reducer(light, toggleTheme());
    expect(dark.theme).toBe("CRT_DARK");
  });

  it("switches view mode and opens inspector for clicked node", () => {
    const initial = reducer(undefined, { type: "@@INIT" });
    const seq = reducer(initial, setViewMode("sequence"));
    expect(seq.viewMode).toBe("sequence");

    const inspected = reducer(seq, openInspector(3));
    expect(inspected.inspectorOpen).toBe(true);
    expect(inspected.inspectedNodeIndex).toBe(3);
  });

  it("tracks lab parameter overrides relative to scenario defaults", () => {
    const initial = reducer(undefined, { type: "@@INIT" });
    expect(getActiveScenarioOverrides("order_create", initial.labParams)).toBeNull();

    const withViewer = reducer(
      initial,
      setLabParam({ param: "userRole", value: "viewer" })
    );
    expect(getActiveScenarioOverrides("order_create", withViewer.labParams)).toEqual({
      userRole: "viewer",
    });

    const switched = reducer(withViewer, selectScenario("rbac_restriction"));
    expect(switched.labParams.userRole).toBe("viewer");
    expect(getActiveScenarioOverrides("rbac_restriction", switched.labParams)).toBeNull();
  });
});
