import type { TrackParameter } from "@services/runner/types";
import {
  engineResetScenarioDefaults,
  engineSetParam,
  getTrackRegistry,
} from "@store/engineBridge";
import { useAppDispatch, useAppSelector } from "@store/hooks";
import {
  resetActiveScenarioConfig,
  saveActiveScenarioConfig,
  setImportExportOpen,
  setToast,
} from "@store/pipelineSlice";
import "./LabDrawer.scss";

export function LabDrawer() {
  const dispatch = useAppDispatch();
  const labOpen = useAppSelector((s) => s.pipeline.labOpen);
  const scenarioId = useAppSelector((s) => s.pipeline.scenarioId);
  const params = useAppSelector((s) => s.pipeline.params);

  if (!labOpen) return null;

  const scenario = getTrackRegistry().getById(scenarioId);

  const handleSave = () => {
    dispatch(saveActiveScenarioConfig());
    dispatch(setToast("Lab config saved"));
  };

  const handleReset = () => {
    dispatch(resetActiveScenarioConfig());
    engineResetScenarioDefaults();
    dispatch(setToast("Lab config reset"));
  };

  const renderParamControl = (param: TrackParameter) => {
    const currentValue = params[param.id] ?? param.defaultValue;

    if (param.type === "boolean") {
      const boolVal = Boolean(currentValue);
      return (
        <div className="rf-lab-toggle-group">
          <button
            type="button"
            className={`rf-lab-toggle-btn ${boolVal ? "active" : ""}`}
            onClick={() => engineSetParam(param.id, true)}
          >
            ON (Cap: 5)
          </button>
          <button
            type="button"
            className={`rf-lab-toggle-btn ${!boolVal ? "active" : ""}`}
            onClick={() => engineSetParam(param.id, false)}
          >
            OFF (Burst 429)
          </button>
        </div>
      );
    }

    if (param.type === "select" && param.options) {
      return (
        <div className="rf-lab-toggle-group">
          {param.options.map((opt) => (
            <button
              key={opt.value}
              type="button"
              className={`rf-lab-toggle-btn ${currentValue === opt.value ? "active" : ""}`}
              onClick={() => engineSetParam(param.id, opt.value)}
            >
              {opt.label}
            </button>
          ))}
        </div>
      );
    }

    return null;
  };

  return (
    <div className="rf-lab-panel" role="region" aria-label="Lab Controls">
      {scenario.parameters.map((param) => (
        <div key={param.id} className="rf-lab-panel-row">
          <span className="rf-lab-panel-label">{param.label}</span>
          {renderParamControl(param)}
        </div>
      ))}

      <div className="rf-lab-actions-row">
        <button type="button" className="rf-btn-save-config" onClick={handleSave}>
          [ 💾 SAVE CONFIG ]
        </button>
        <button type="button" className="rf-btn-reset-config" onClick={handleReset}>
          [ ↺ RESET CONFIG ]
        </button>
        <button
          type="button"
          className="rf-btn-reset-config"
          onClick={() => dispatch(setImportExportOpen(true))}
        >
          [ ⇄ JSON I/O ]
        </button>
      </div>
    </div>
  );
}
