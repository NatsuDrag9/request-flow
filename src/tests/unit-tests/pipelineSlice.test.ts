import { describe, expect, it } from "vitest";
import reducer, {
  hasCustomLabOverrides,
  openInspector,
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

  it("detects custom lab overrides relative to scenario defaults and mode", () => {
    const defaults = { rateLimiter: true, userRole: "member" };
    expect(hasCustomLabOverrides(defaults, { rateLimiter: true, userRole: "member" }, "works")).toBe(
      false
    );
    expect(hasCustomLabOverrides(defaults, { rateLimiter: true, userRole: "viewer" }, "works")).toBe(
      true
    );
    expect(hasCustomLabOverrides(defaults, { rateLimiter: true, userRole: "member" }, "breaks")).toBe(
      true
    );
  });
});
