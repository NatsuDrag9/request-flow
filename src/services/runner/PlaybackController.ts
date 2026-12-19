/**
 * @fileoverview Playback state machine controller owned by ScenarioRunnerOrchestrator.
 * Supports both roundtrip (DOWNSTREAM -> UPSTREAM -> 0) and linear (DOWNSTREAM -> haltNode)
 * track traversals with configurable stay/transit pacing. Zero-DOM module.
 *
 * @example
 * ```ts
 * import { PlaybackController } from "@services/runner/PlaybackController";
 *
 * const playback = new PlaybackController({ stayDurationMs: 1000, transitionDurationMs: 400 });
 * playback.stepForward(5, true, "HALTED_SUCCESS");
 * console.log(playback.getState()); // { status: "STEPPING", currentNode: 1, ... }
 * ```
 */

import type { Direction, ResultStatus, RunnerStatus } from "./types";

/** Options for tuning automated playback pacing. */
export interface PlaybackOptions {
  stayDurationMs?: number;
  transitionDurationMs?: number;
}

/** Immutable snapshot of the playback controller state. */
export interface PlaybackState {
  status: RunnerStatus;
  currentNode: number;
  direction: Direction;
  isCompleted: boolean;
  isTransiting: boolean;
  transitionTarget: number | null;
}

/**
 * Controls step-by-step and timer-driven traversal across arbitrary node counts.
 */
export class PlaybackController {
  private status: RunnerStatus = "READY";
  private currentNode = 0;
  private direction: Direction = "DOWNSTREAM";
  private isTransiting = false;
  private transitionTarget: number | null = null;
  private timer: ReturnType<typeof setTimeout> | null = null;
  private stayDurationMs: number;
  private transitionDurationMs: number;

  constructor(options: PlaybackOptions = {}) {
    this.stayDurationMs = options.stayDurationMs ?? 1200;
    this.transitionDurationMs = options.transitionDurationMs ?? 550;
  }

  /** Returns an immutable snapshot of current playback state. */
  public getState(): PlaybackState {
    return {
      status: this.status,
      currentNode: this.currentNode,
      direction: this.direction,
      isCompleted: this.status === "HALTED_SUCCESS" || this.status === "HALTED_ERROR",
      isTransiting: this.isTransiting,
      transitionTarget: this.transitionTarget,
    };
  }

  /** Updates stay and transit durations for auto-playback. */
  public setPacing(stayDurationMs: number, transitionDurationMs: number): void {
    this.stayDurationMs = stayDurationMs;
    this.transitionDurationMs = transitionDurationMs;
  }

  /** Starts automated stepping with callbacks for state ticks and completion. */
  public play(
    haltNode: number,
    roundtrip: boolean,
    resultStatus: ResultStatus,
    onChange: () => void,
    onComplete: () => void
  ): void {
    if (this.status === "HALTED_SUCCESS" || this.status === "HALTED_ERROR") {
      this.reset();
    }
    this.stopTimer();
    this.status = "IN_FLIGHT";
    onChange();
    this.scheduleNextTick(haltNode, roundtrip, resultStatus, onChange, onComplete);
  }

  /** Pauses automated playback without resetting position. */
  public pause(): void {
    this.stopTimer();
    this.isTransiting = false;
    this.transitionTarget = null;
    if (this.status === "IN_FLIGHT") {
      this.status = "STEPPING";
    }
  }

  /** Resets playback position to node 0 in READY state. */
  public reset(): void {
    this.stopTimer();
    this.status = "READY";
    this.currentNode = 0;
    this.direction = "DOWNSTREAM";
    this.isTransiting = false;
    this.transitionTarget = null;
  }

  /**
   * Advances playback by one discrete step.
   * Returns `true` if this step reached terminal completion.
   */
  public stepForward(haltNode: number, roundtrip: boolean, resultStatus: ResultStatus): boolean {
    this.stopTimer();
    this.isTransiting = false;
    this.transitionTarget = null;

    if (this.status === "HALTED_SUCCESS" || this.status === "HALTED_ERROR") {
      return true;
    }

    this.status = "STEPPING";

    if (this.direction === "DOWNSTREAM") {
      if (this.currentNode < haltNode) {
        this.currentNode += 1;
        if (!roundtrip && this.currentNode === haltNode) {
          this.status = resultStatus;
          return true;
        }
        return false;
      }

      if (!roundtrip) {
        this.status = resultStatus;
        return true;
      }

      this.direction = "UPSTREAM";
      if (haltNode === 0) {
        this.status = resultStatus;
        return true;
      }
      this.currentNode = Math.max(0, this.currentNode - 1);
      if (this.currentNode === 0) {
        this.status = resultStatus;
        return true;
      }
      return false;
    }

    if (this.currentNode > 0) {
      this.currentNode -= 1;
    }
    if (this.currentNode === 0) {
      this.status = resultStatus;
      return true;
    }
    return false;
  }

  /** Moves playback backward by one discrete step. */
  public stepBackward(haltNode: number, roundtrip: boolean): void {
    this.stopTimer();
    this.isTransiting = false;
    this.transitionTarget = null;

    if (this.status === "READY") {
      return;
    }

    this.status = "STEPPING";

    if (this.direction === "DOWNSTREAM" || !roundtrip) {
      if (this.currentNode > 0) {
        this.currentNode -= 1;
      }
      if (this.currentNode === 0) {
        this.status = "READY";
      }
      return;
    }

    if (this.currentNode < haltNode) {
      this.currentNode += 1;
      if (this.currentNode === haltNode) {
        this.direction = "DOWNSTREAM";
      }
    }
  }

  /** Stops any pending timer cleanly. */
  public stopTimer(): void {
    if (this.timer !== null) {
      clearTimeout(this.timer);
      this.timer = null;
    }
  }

  private scheduleNextTick(
    haltNode: number,
    roundtrip: boolean,
    resultStatus: ResultStatus,
    onChange: () => void,
    onComplete: () => void
  ): void {
    this.timer = setTimeout(() => {
      if (this.status !== "IN_FLIGHT") return;

      const atEndOfDownstream = this.direction === "DOWNSTREAM" && this.currentNode >= haltNode;
      if (atEndOfDownstream && !roundtrip) {
        this.status = resultStatus;
        this.isTransiting = false;
        this.transitionTarget = null;
        onChange();
        onComplete();
        return;
      }

      if (atEndOfDownstream && roundtrip) {
        this.direction = "UPSTREAM";
      }

      const nextNode =
        this.direction === "DOWNSTREAM"
          ? Math.min(haltNode, this.currentNode + 1)
          : Math.max(0, this.currentNode - 1);

      this.isTransiting = true;
      this.transitionTarget = nextNode;
      onChange();

      this.timer = setTimeout(() => {
        if (this.status !== "IN_FLIGHT") return;
        this.isTransiting = false;
        this.transitionTarget = null;
        this.currentNode = nextNode;

        const completed =
          (!roundtrip && this.currentNode === haltNode) ||
          (roundtrip && this.direction === "UPSTREAM" && this.currentNode === 0);

        if (completed) {
          this.status = resultStatus;
          onChange();
          onComplete();
          return;
        }

        onChange();
        this.scheduleNextTick(haltNode, roundtrip, resultStatus, onChange, onComplete);
      }, this.transitionDurationMs);
    }, this.stayDurationMs);
  }
}
