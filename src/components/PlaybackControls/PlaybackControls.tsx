import {
  engineReset,
  engineStepBack,
  engineStepForward,
  engineTogglePlayPause,
  getTrackRegistry,
} from "@store/engineBridge";
import { useAppDispatch, useAppSelector } from "@store/hooks";
import {
  hasCustomLabOverrides,
  openInspector,
  setInfoOpen,
} from "@store/pipelineSlice";
import "./PlaybackControls.scss";

export function PlaybackControls() {
  const dispatch = useAppDispatch();
  const snapshot = useAppSelector((s) => s.pipeline.snapshot);
  const scenario = getTrackRegistry().getById(snapshot.scenarioId);

  const isPlaying = snapshot.status === "IN_FLIGHT";
  const hasLabOverrides = hasCustomLabOverrides(
    scenario.defaultParams,
    snapshot.params,
    snapshot.mode
  );

  return (
    <div className="rf-controls-grid">
      <button
        type="button"
        className="rf-btn-retro rf-btn-retro--primary"
        onClick={() => engineTogglePlayPause()}
      >
        {isPlaying ? "[ ⏸ PAUSE ]" : "[ ▶ PLAY AUTO ]"}
      </button>

      <button
        type="button"
        className="rf-btn-retro rf-btn-retro--secondary"
        onClick={() => engineStepBack()}
      >
        [ ⏮ STEP BACK ]
      </button>

      <button
        type="button"
        className="rf-btn-retro rf-btn-retro--secondary"
        onClick={() => engineStepForward()}
      >
        [ ⏭ STEP FWD ]
      </button>

      <button
        type="button"
        className="rf-btn-retro rf-btn-retro--secondary"
        onClick={() => dispatch(openInspector(snapshot.currentNode))}
      >
        [ 🔍 INSPECT WIRE ]
      </button>

      <button
        type="button"
        className="rf-btn-retro rf-btn-retro--secondary"
        onClick={() => dispatch(setInfoOpen(true))}
      >
        [ ℹ SCENARIO INFO ]
        {hasLabOverrides && (
          <span
            className="rf-btn-notification-dot"
            title="Lab configuration modified scenario guidance"
          />
        )}
      </button>

      <button
        type="button"
        className="rf-btn-retro rf-btn-retro--secondary"
        onClick={() => engineReset()}
      >
        [ ↺ RESET ]
      </button>
    </div>
  );
}
