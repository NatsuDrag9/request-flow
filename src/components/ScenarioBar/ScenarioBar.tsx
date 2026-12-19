import { engineSetMode, getTrackRegistry } from "@store/engineBridge";
import { useAppDispatch, useAppSelector } from "@store/hooks";
import {
  hasCustomLabOverrides,
  setPickerOpen,
  toggleLabOpen,
} from "@store/pipelineSlice";
import "./ScenarioBar.scss";

export function ScenarioBar() {
  const dispatch = useAppDispatch();
  const scenarioId = useAppSelector((s) => s.pipeline.scenarioId);
  const mode = useAppSelector((s) => s.pipeline.mode);
  const params = useAppSelector((s) => s.pipeline.params);
  const labOpen = useAppSelector((s) => s.pipeline.labOpen);
  const pickerOpen = useAppSelector((s) => s.pipeline.pickerOpen);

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
        title="Select Simulation Scenario"
      >
        <span className="rf-dropdown-label">SCENARIO:</span>
        <span className="rf-dropdown-value">{scenario.name}</span>
        <span className="rf-dropdown-caret">▾</span>
      </button>

      <div className="rf-mode-toggle" role="group" aria-label="Execution Mode">
        <button
          type="button"
          className={`rf-mode-btn ${mode === "works" ? "active works" : ""}`}
          onClick={() => engineSetMode("works")}
          aria-pressed={mode === "works"}
        >
          WORKS
        </button>
        <button
          type="button"
          className={`rf-mode-btn ${mode === "breaks" ? "active breaks" : ""}`}
          onClick={() => engineSetMode("breaks")}
          aria-pressed={mode === "breaks"}
        >
          BREAKS
        </button>
      </div>

      <button
        type="button"
        className="rf-btn-lab-toggle"
        onClick={() => dispatch(toggleLabOpen())}
        aria-label="Toggle Lab Controls Drawer"
        aria-expanded={labOpen}
        title="Open Lab Controls Drawer"
      >
        <span>⚙ LAB</span>
        <span className={`rf-lab-config-badge ${hasCustom ? "is-custom" : ""}`}>
          {hasCustom ? "CUSTOM" : "DEFAULT"}
        </span>
        <span>{labOpen ? "▴" : "▾"}</span>
      </button>
    </div>
  );
}
