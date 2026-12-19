import { describe, expect, it, vi } from "vitest";
import { ScenarioRunnerOrchestrator } from "@services/runner";
import { createDefaultTrackRegistry } from "@tracks/index";

describe("ScenarioRunnerOrchestrator", () => {
  it("loads all 8 existing Backend/DB scenarios into TrackRegistry", () => {
    const registry = createDefaultTrackRegistry();
    expect(registry.getByTrack("backend-db")).toHaveLength(8);
  });

  it("emits snapshots and toggles between works and breaks modes deterministically", () => {
    const registry = createDefaultTrackRegistry();
    const orchestrator = new ScenarioRunnerOrchestrator({
      registry,
      initialScenarioId: "order_create",
      initialMode: "works",
    });

    const onSnapshot = vi.fn();
    orchestrator.on("snapshot", onSnapshot);

    const worksSnap = orchestrator.getSnapshot();
    expect(worksSnap.mode).toBe("works");
    expect(worksSnap.evaluation.resultStatus).toBe("HALTED_SUCCESS");
    expect(worksSnap.evaluation.outcomeBadge).toBe("HTTP 201");

    orchestrator.setMode("breaks");
    const breaksSnap = orchestrator.getSnapshot();
    expect(breaksSnap.mode).toBe("breaks");
    expect(breaksSnap.evaluation.resultStatus).toBe("HALTED_ERROR");
    expect(breaksSnap.evaluation.outcomeBadge).toBe("HTTP 429");
    expect(onSnapshot).toHaveBeenCalled();
  });

  it("re-evaluates deterministically when params change and emits complete at end of run", () => {
    const registry = createDefaultTrackRegistry();
    const orchestrator = new ScenarioRunnerOrchestrator({
      registry,
      initialScenarioId: "order_create",
      initialMode: "works",
    });

    const onComplete = vi.fn();
    orchestrator.on("complete", onComplete);

    orchestrator.setParams({ userRole: "viewer" });
    const snap = orchestrator.getSnapshot();
    expect(snap.evaluation.outcomeBadge).toBe("HTTP 403");
    expect(snap.evaluation.resultStatus).toBe("HALTED_ERROR");
    expect(snap.haltNode).toBe(4);

    // Roundtrip to node 4 and back to 0 => 8 steps
    for (let i = 0; i < 8; i++) {
      orchestrator.stepForward();
    }

    expect(onComplete).toHaveBeenCalledTimes(1);
    expect(orchestrator.getSnapshot().isCompleted).toBe(true);
    expect(orchestrator.getSnapshot().status).toBe("HALTED_ERROR");
  });

  it("resets playback and params cleanly on selectScenario", () => {
    const registry = createDefaultTrackRegistry();
    const orchestrator = new ScenarioRunnerOrchestrator({
      registry,
      initialScenarioId: "order_create",
    });

    orchestrator.stepForward();
    orchestrator.selectScenario("rbac_restriction");

    const snap = orchestrator.getSnapshot();
    expect(snap.scenarioId).toBe("rbac_restriction");
    expect(snap.currentNode).toBe(0);
    expect(snap.status).toBe("READY");
    expect(snap.params.userRole).toBe("viewer");
  });
});
