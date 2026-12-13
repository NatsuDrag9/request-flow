import { useEffect } from "react";
import { getAllScenarios } from "@services/scenarios";
import { engineSelectScenario } from "@store/engineBridge";
import { useAppDispatch, useAppSelector } from "@store/hooks";
import {
  getDefaultLabParamsForScenario,
  selectScenario,
  setPickerOpen,
} from "@store/pipelineSlice";
import "./ScenarioPickerModal.scss";

const CATEGORY_LABELS: Record<"auth" | "perimeter" | "database", string> = {
  auth: "AUTH & ACCESS CONTROL",
  perimeter: "PERIMETER & RATE LIMITING",
  database: "DATABASE & CONCURRENCY",
};

export function ScenarioPickerModal() {
  const dispatch = useAppDispatch();
  const pickerOpen = useAppSelector((s) => s.pipeline.pickerOpen);
  const activeScenarioId = useAppSelector((s) => s.pipeline.scenarioId);
  const savedConfigs = useAppSelector((s) => s.pipeline.savedScenarioConfigs);

  useEffect(() => {
    if (!pickerOpen) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") dispatch(setPickerOpen(false));
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [pickerOpen, dispatch]);

  if (!pickerOpen) return null;

  const scenarios = getAllScenarios();
  const categories = ["auth", "perimeter", "database"] as const;

  const handleSelect = (id: string) => {
    const saved = savedConfigs[id];
    const nextParams = { ...getDefaultLabParamsForScenario(id), ...saved };
    dispatch(selectScenario(id));
    engineSelectScenario(id, saved ? nextParams : null);
  };

  return (
    <>
      <div
        className="rf-modal-backdrop"
        onClick={() => dispatch(setPickerOpen(false))}
        aria-hidden="true"
      />
      <div
        className="rf-modal-dialog"
        role="dialog"
        aria-modal="true"
        aria-labelledby="rfPickerTitle"
      >
        <div className="rf-modal-header">
          <div className="rf-modal-title" id="rfPickerTitle">
            SELECT OPERATIONAL SCENARIO
          </div>
          <button
            type="button"
            className="rf-modal-close-btn"
            onClick={() => dispatch(setPickerOpen(false))}
            aria-label="Close scenario picker"
          >
            [ ✕ ]
          </button>
        </div>
        <div className="rf-modal-body">
          {categories.map((cat) => {
            const list = scenarios.filter((sc) => sc.category === cat);
            if (list.length === 0) return null;
            return (
              <div key={cat} className="rf-scenario-group">
                <div className="rf-scenario-category-header">{CATEGORY_LABELS[cat]}</div>
                {list.map((sc) => (
                  <button
                    key={sc.id}
                    type="button"
                    className={`rf-scenario-option-card ${sc.id === activeScenarioId ? "active" : ""}`}
                    onClick={() => handleSelect(sc.id)}
                  >
                    <div className="rf-scenario-option-info">
                      <span className="rf-scenario-option-name">{sc.name}</span>
                      <span className="rf-scenario-option-summary">{sc.summary}</span>
                    </div>
                    <span className="rf-scenario-option-badge">HTTP {sc.code}</span>
                  </button>
                ))}
              </div>
            );
          })}
        </div>
      </div>
    </>
  );
}
