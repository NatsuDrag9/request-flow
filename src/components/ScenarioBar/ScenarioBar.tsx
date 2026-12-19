import { getTrackRegistry } from "@store/engineBridge";
import { useAppDispatch, useAppSelector } from "@store/hooks";
import { hasCustomLabOverrides, setBuilderOpen, setPickerOpen } from "@store/pipelineSlice";
import "./ScenarioBar.scss";

export function ScenarioBar() {
  const dispatch = useAppDispatch();
  const scenarioId = useAppSelector((s) => s.pipeline.scenarioId);
  const mode = useAppSelector((s) => s.pipeline.mode);
  const params = useAppSelector((s) => s.pipeline.params);
  const pickerOpen = useAppSelector((s) => s.pipeline.pickerOpen);
  const builderOpen = useAppSelector((s) => s.pipeline.builderOpen);

  const scenario = getTrackRegistry().getById(scenarioId);
  const hasCustom = hasCustomLabOverrides(scenario.defaultParams, params, mode);

  return (
    <div className="rf-top-controls-row">
      <button
        type="button"
        className="rf-btn-scenario-dropdown"
        onClick={() => dispatch(setPickerOpen(!pickerOpen))}
        aria-haspopup="dialog"
        aria-expanded={pickerOpen}
        title="Configure Scenario, Mode & Lab Parameters"
      >
        <span className="rf-dropdown-label">SCENARIO:</span>
        <span className="rf-dropdown-value">{scenario.name}</span>
        <span className="rf-bar-badges">
          <span className={`rf-bar-mode-pill ${mode}`}>
            {mode.toUpperCase()}
          </span>
          <span className={`rf-lab-config-badge ${hasCustom ? "is-custom" : ""}`}>
            {hasCustom ? "LAB: CUSTOM" : "LAB: DEFAULT"}
          </span>
        </span>
        <span className="rf-dropdown-caret">▾</span>
      </button>

      <button
        type="button"
        className={`rf-btn-builder-tab ${builderOpen ? "active" : ""}`}
        onClick={() => dispatch(setBuilderOpen(true))}
        aria-haspopup="dialog"
        aria-expanded={builderOpen}
        title="Open Custom Scenario Builder"
      >
        [ ✦ BUILDER ]
      </button>
    </div>
  );
}
