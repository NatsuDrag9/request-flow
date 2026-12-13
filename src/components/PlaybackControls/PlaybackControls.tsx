import {
  engineReset,
  engineStepBack,
  engineStepForward,
  engineTogglePlayPause,
} from "@store/engineBridge";
import { useAppDispatch, useAppSelector } from "@store/hooks";
import {
  getActiveScenarioOverrides,
  openInspector,
  setInfoOpen,
} from "@store/pipelineSlice";
import "./PlaybackControls.scss";

export function PlaybackControls() {
  const dispatch = useAppDispatch();
  const scenarioId = useAppSelector((s) => s.pipeline.scenarioId);
  const labParams = useAppSelector((s) => s.pipeline.labParams);
  const engineState = useAppSelector((s) => s.pipeline.engineState);

  const isPlaying = engineState.status === "IN_FLIGHT";
  const hasLabOverrides = Boolean(getActiveScenarioOverrides(scenarioId, labParams));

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
        onClick={() => dispatch(openInspector(engineState.currentNode))}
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
