import { useEffect } from "react";
import type { TrackId } from "@services/runner/types";
import { engineSelectScenario, getTrackRegistry } from "@store/engineBridge";
import { useAppDispatch, useAppSelector } from "@store/hooks";
import { setImportExportOpen, setPickerOpen } from "@store/pipelineSlice";
import "./ScenarioPickerModal.scss";

const TRACK_LABELS: Record<TrackId, string> = {
  "backend-db": "API / BACKEND & DATABASE",
  frontend: "FRONTEND PERFORMANCE",
  rag: "RAG RETRIEVAL",
  "agentic-ai": "AGENTIC AI",
  custom: "CUSTOM SCENARIOS",
};

export function ScenarioPickerModal() {
  const dispatch = useAppDispatch();
  const pickerOpen = useAppSelector((s) => s.pipeline.pickerOpen);
  const activeScenarioId = useAppSelector((s) => s.pipeline.scenarioId);
  const savedConfigs = useAppSelector((s) => s.pipeline.savedConfigs);

  useEffect(() => {
    if (!pickerOpen) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") dispatch(setPickerOpen(false));
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [pickerOpen, dispatch]);

  if (!pickerOpen) return null;

  const scenarios = getTrackRegistry().getAll();
  const trackIds = Array.from(new Set(scenarios.map((sc) => sc.trackId)));

  const handleSelect = (id: string) => {
    const saved = savedConfigs[id] ?? null;
    engineSelectScenario(id, saved);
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
          <div className="rf-modal-header-actions">
            <button
              type="button"
              className="rf-btn-json-io"
              onClick={() => {
                dispatch(setPickerOpen(false));
                dispatch(setImportExportOpen(true));
              }}
            >
              [ ⇄ JSON I/O ]
            </button>
            <button
              type="button"
              className="rf-modal-close-btn"
              onClick={() => dispatch(setPickerOpen(false))}
              aria-label="Close scenario picker"
            >
              [ ✕ ]
            </button>
          </div>
        </div>
        <div className="rf-modal-body">
          {trackIds.map((trackId) => {
            const list = scenarios.filter((sc) => sc.trackId === trackId);
            if (list.length === 0) return null;
            return (
              <div key={trackId} className="rf-scenario-group">
                <div className="rf-scenario-category-header">
                  {TRACK_LABELS[trackId] ?? trackId.toUpperCase()}
                </div>
                {list.map((sc) => {
                  const previewEval = sc.evaluate("works", sc.defaultParams);
                  return (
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
                      <span className="rf-scenario-option-badge">
                        {previewEval.outcomeBadge}
                      </span>
                    </button>
                  );
                })}
              </div>
            );
          })}
        </div>
      </div>
    </>
  );
}
