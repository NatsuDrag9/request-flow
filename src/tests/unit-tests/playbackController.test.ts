import { describe, expect, it } from "vitest";
import { PlaybackController } from "@services/runner/PlaybackController";

describe("PlaybackController", () => {
  it("traverses roundtrip DOWNSTREAM -> UPSTREAM back to node 0", () => {
    const playback = new PlaybackController();
    expect(playback.getState().status).toBe("READY");
    expect(playback.getState().currentNode).toBe(0);

    // Downstream to haltNode = 2
    expect(playback.stepForward(2, true, "HALTED_SUCCESS")).toBe(false);
    expect(playback.getState()).toMatchObject({ currentNode: 1, direction: "DOWNSTREAM" });

    expect(playback.stepForward(2, true, "HALTED_SUCCESS")).toBe(false);
    expect(playback.getState()).toMatchObject({ currentNode: 2, direction: "DOWNSTREAM" });

    // Reverses to UPSTREAM
    expect(playback.stepForward(2, true, "HALTED_SUCCESS")).toBe(false);
    expect(playback.getState()).toMatchObject({ currentNode: 1, direction: "UPSTREAM" });

    // Completes at node 0
    expect(playback.stepForward(2, true, "HALTED_SUCCESS")).toBe(true);
    expect(playback.getState()).toMatchObject({
      currentNode: 0,
      direction: "UPSTREAM",
      status: "HALTED_SUCCESS",
      isCompleted: true,
    });
  });

  it("halts at haltNode for linear (roundtrip: false) scenarios", () => {
    const playback = new PlaybackController();

    expect(playback.stepForward(2, false, "HALTED_ERROR")).toBe(false);
    expect(playback.getState().currentNode).toBe(1);

    expect(playback.stepForward(2, false, "HALTED_ERROR")).toBe(true);
    expect(playback.getState()).toMatchObject({
      currentNode: 2,
      direction: "DOWNSTREAM",
      status: "HALTED_ERROR",
      isCompleted: true,
    });
  });

  it("supports stepBackward and reset across roundtrip transition", () => {
    const playback = new PlaybackController();

    playback.stepForward(2, true, "HALTED_SUCCESS"); // node 1 DOWN
    playback.stepForward(2, true, "HALTED_SUCCESS"); // node 2 DOWN
    playback.stepForward(2, true, "HALTED_SUCCESS"); // node 1 UP

    playback.stepBackward(2, true); // back to node 2 DOWN
    expect(playback.getState()).toMatchObject({ currentNode: 2, direction: "DOWNSTREAM" });

    playback.reset();
    expect(playback.getState()).toMatchObject({
      currentNode: 0,
      direction: "DOWNSTREAM",
      status: "READY",
      isCompleted: false,
    });
  });
});
