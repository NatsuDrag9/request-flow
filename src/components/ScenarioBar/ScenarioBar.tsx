import { getScenario } from "@services/scenarios";
import { useAppDispatch, useAppSelector } from "@store/hooks";
import { getActiveScenarioOverrides, setPickerOpen, toggleLabOpen } from "@store/pipelineSlice";
import "./ScenarioBar.scss";

export function ScenarioBar() {
  const dispatch = useAppDispatch();
  const scenarioId = useAppSelector((s) => s.pipeline.scenarioId);
  const labParams = useAppSelector((s) => s.pipeline.labParams);
  const labOpen = useAppSelector((s) => s.pipeline.labOpen);
  const pickerOpen = useAppSelector((s) => s.pipeline.pickerOpen);

  const scenario = getScenario(scenarioId);
  const overrides = getActiveScenarioOverrides(scenarioId, labParams);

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

      <button
        type="button"
        className="rf-btn-lab-toggle"
        onClick={() => dispatch(toggleLabOpen())}
        aria-label="Toggle Lab Controls Drawer"
        aria-expanded={labOpen}
        title="Open Lab Controls Drawer"
      >
        <span>⚙ LAB</span>
        <span className={`rf-lab-config-badge ${overrides ? "is-custom" : ""}`}>
          {overrides ? "CUSTOM" : "DEFAULT"}
        </span>
        <span>{labOpen ? "▴" : "▾"}</span>
      </button>
    </div>
  );
}
