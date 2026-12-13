import { useAppDispatch, useAppSelector } from "@store/hooks";
import { engineSetLabOverrides } from "@store/engineBridge";
import {
  getActiveScenarioOverrides,
  getDefaultLabParamsForScenario,
  resetActiveScenarioConfig,
  saveActiveScenarioConfig,
  setLabParam,
  setToast,
  type LabParams,
} from "@store/pipelineSlice";
import "./LabDrawer.scss";

export function LabDrawer() {
  const dispatch = useAppDispatch();
  const labOpen = useAppSelector((s) => s.pipeline.labOpen);
  const scenarioId = useAppSelector((s) => s.pipeline.scenarioId);
  const labParams = useAppSelector((s) => s.pipeline.labParams);

  if (!labOpen) return null;

  const updateParam = <K extends keyof LabParams>(param: K, value: LabParams[K]) => {
    dispatch(setLabParam({ param, value }));
    const nextParams = { ...labParams, [param]: value };
    engineSetLabOverrides(getActiveScenarioOverrides(scenarioId, nextParams));
  };

  const handleSave = () => {
    dispatch(saveActiveScenarioConfig());
    dispatch(setToast("Lab config saved"));
  };

  const handleReset = () => {
    dispatch(resetActiveScenarioConfig());
    const defaults = getDefaultLabParamsForScenario(scenarioId);
    engineSetLabOverrides(getActiveScenarioOverrides(scenarioId, defaults));
    dispatch(setToast("Lab config reset"));
  };

  return (
    <div className="rf-lab-panel" role="region" aria-label="Lab Controls">
      <div className="rf-lab-panel-row">
        <span className="rf-lab-panel-label">Token Bucket Rate Limiter</span>
        <div className="rf-lab-toggle-group">
          <button
            type="button"
            className={`rf-lab-toggle-btn ${labParams.rateLimiter ? "active" : ""}`}
            onClick={() => updateParam("rateLimiter", true)}
          >
            ON (Cap: 5)
          </button>
          <button
            type="button"
            className={`rf-lab-toggle-btn ${!labParams.rateLimiter ? "active" : ""}`}
            onClick={() => updateParam("rateLimiter", false)}
          >
            OFF (Burst 429)
          </button>
        </div>
      </div>

      <div className="rf-lab-panel-row">
        <span className="rf-lab-panel-label">User Role (RBAC Policy)</span>
        <div className="rf-lab-toggle-group">
          {(["viewer", "member", "admin"] as const).map((role) => (
            <button
              key={role}
              type="button"
              className={`rf-lab-toggle-btn ${labParams.userRole === role ? "active" : ""}`}
              onClick={() => updateParam("userRole", role)}
            >
              {role === "viewer" ? "Viewer (403)" : role.charAt(0).toUpperCase() + role.slice(1)}
            </button>
          ))}
        </div>
      </div>

      <div className="rf-lab-panel-row">
        <span className="rf-lab-panel-label">DB Query Latency</span>
        <div className="rf-lab-toggle-group">
          <button
            type="button"
            className={`rf-lab-toggle-btn ${labParams.latency === "normal" ? "active" : ""}`}
            onClick={() => updateParam("latency", "normal")}
          >
            Normal (15ms)
          </button>
          <button
            type="button"
            className={`rf-lab-toggle-btn ${labParams.latency === "lag" ? "active" : ""}`}
            onClick={() => updateParam("latency", "lag")}
          >
            1.5s Lag (504/Slow)
          </button>
        </div>
      </div>

      <div className="rf-lab-panel-row">
        <span className="rf-lab-panel-label">Concurrency Control</span>
        <div className="rf-lab-toggle-group">
          <button
            type="button"
            className={`rf-lab-toggle-btn ${labParams.concurrency === "idempotent" ? "active" : ""}`}
            onClick={() => updateParam("concurrency", "idempotent")}
          >
            Idempotent (UUID)
          </button>
          <button
            type="button"
            className={`rf-lab-toggle-btn ${labParams.concurrency === "cas" ? "active" : ""}`}
            onClick={() => updateParam("concurrency", "cas")}
          >
            CAS Lock (409)
          </button>
        </div>
      </div>

      <div className="rf-lab-actions-row">
        <button type="button" className="rf-btn-save-config" onClick={handleSave}>
          [ 💾 SAVE CONFIG ]
        </button>
        <button type="button" className="rf-btn-reset-config" onClick={handleReset}>
          [ ↺ RESET CONFIG ]
        </button>
      </div>
    </div>
  );
}
