import { useEffect, useState } from "react";
import { ModeToggle } from "@components/ModeToggle/ModeToggle";
import type { ScenarioMode, TrackId, TrackParameter } from "@services/runner/types";
import {
  engineResetScenarioDefaults,
  engineSelectScenario,
  engineSetMode,
  engineSetParam,
  getTrackRegistry,
} from "@store/engineBridge";
import { useAppDispatch, useAppSelector } from "@store/hooks";
import {
  hasCustomLabOverrides,
  resetActiveScenarioConfig,
  saveActiveScenarioConfig,
  setImportExportOpen,
  setPickerOpen,
  setToast,
} from "@store/pipelineSlice";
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
  const activeMode = useAppSelector((s) => s.pipeline.mode);
  const activeParams = useAppSelector((s) => s.pipeline.params);
  const savedConfigs = useAppSelector((s) => s.pipeline.savedConfigs);
  const [mobilePanel, setMobilePanel] = useState<"scenarios" | "lab">("scenarios");
  const [labRevealed, setLabRevealed] = useState(false);

  useEffect(() => {
    if (!pickerOpen) return;
    setMobilePanel("scenarios");
    setLabRevealed(false);
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") dispatch(setPickerOpen(false));
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [pickerOpen, dispatch]);

  if (!pickerOpen) return null;

  const registry = getTrackRegistry();
  const scenarios = registry.getAll();
  const trackIds = Array.from(new Set(scenarios.map((sc) => sc.trackId)));
  const activeScenario = registry.getById(activeScenarioId);
  const hasCustom = hasCustomLabOverrides(activeScenario.defaultParams, activeParams, activeMode);

  const handleSelectScenario = (id: string, explicitMode?: ScenarioMode) => {
    if (id !== activeScenarioId) {
      const saved = savedConfigs[id] ?? null;
      engineSelectScenario(id, saved);
    }
    if (explicitMode) {
      engineSetMode(explicitMode);
    }
    setLabRevealed(true);
    if (!explicitMode) {
      setMobilePanel("lab");
    }
  };

  const handleSaveConfig = () => {
    dispatch(saveActiveScenarioConfig());
    dispatch(setToast("Lab config saved"));
  };

  const handleResetConfig = () => {
    dispatch(resetActiveScenarioConfig());
    engineResetScenarioDefaults();
    dispatch(setToast("Lab config reset"));
  };

  const renderParamControl = (param: TrackParameter) => {
    const currentValue = activeParams[param.id] ?? param.defaultValue;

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
    <>
      <div
        className="rf-modal-backdrop"
        onClick={() => dispatch(setPickerOpen(false))}
        aria-hidden="true"
      />
      <div
        className="rf-modal-dialog rf-studio-modal"
        role="dialog"
        aria-modal="true"
        aria-labelledby="rfPickerTitle"
      >
        <div className="rf-modal-header">
          <div className="rf-modal-title" id="rfPickerTitle">
            SCENARIO &amp; LAB STUDIO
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

        <div className="rf-studio-mobile-tabs" role="tablist">
          <button
            type="button"
            role="tab"
            aria-selected={mobilePanel === "scenarios"}
            className={`rf-studio-mobile-tab ${mobilePanel === "scenarios" ? "active" : ""}`}
            onClick={() => setMobilePanel("scenarios")}
          >
            📋 SCENARIOS ({scenarios.length})
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={mobilePanel === "lab"}
            className={`rf-studio-mobile-tab ${mobilePanel === "lab" ? "active" : ""}`}
            onClick={() => setMobilePanel("lab")}
          >
            ⚙ LAB ({hasCustom ? "CUSTOM" : "DEFAULT"})
          </button>
        </div>

        <div className={`rf-studio-panels ${labRevealed ? "has-lab" : ""}`}>
          {/* Panel 1: All Scenarios with per-item ModeToggle */}
          <div
            className={`rf-studio-panel rf-studio-panel--scenarios ${
              mobilePanel === "scenarios" ? "mobile-visible" : ""
            }`}
            aria-label="Scenarios Panel"
          >
            {trackIds.map((trackId) => {
              const list = scenarios.filter((sc) => sc.trackId === trackId);
              if (list.length === 0) return null;
              return (
                <div key={trackId} className="rf-scenario-group">
                  <div className="rf-scenario-category-header">
                    {TRACK_LABELS[trackId] ?? trackId.toUpperCase()}
                  </div>
                  {list.map((sc) => {
                    const isActive = sc.id === activeScenarioId;
                    const itemMode: ScenarioMode = isActive
                      ? activeMode
                      : savedConfigs[sc.id]?.mode ?? "works";
                    const previewEval = sc.evaluate(
                      itemMode,
                      isActive ? activeParams : savedConfigs[sc.id]?.params ?? sc.defaultParams
                    );

                    return (
                      <div
                        key={sc.id}
                        className={`rf-scenario-item-row ${isActive ? "active" : ""}`}
                        role="button"
                        tabIndex={0}
                        onClick={() => handleSelectScenario(sc.id)}
                        onKeyDown={(e) => {
                          if (e.target !== e.currentTarget) return;
                          if (e.key === "Enter" || e.key === " ") {
                            e.preventDefault();
                            handleSelectScenario(sc.id);
                          }
                        }}
                      >
                        <div className="rf-scenario-item-select">
                          <div className="rf-scenario-option-info">
                            <span className="rf-scenario-option-name">{sc.name}</span>
                            <span className="rf-scenario-option-summary">{sc.summary}</span>
                          </div>
                          <span className="rf-scenario-option-badge">
                            {previewEval.outcomeBadge}
                          </span>
                        </div>

                        <div className="rf-scenario-item-footer">
                          <ModeToggle
                            mode={isActive ? activeMode : savedConfigs[sc.id]?.mode ?? "works"}
                            onChange={(nextMode) => handleSelectScenario(sc.id, nextMode)}
                            ariaLabel={`${sc.name} mode toggle`}
                          />
                        </div>
                      </div>
                    );
                  })}
                </div>
              );
            })}
          </div>

          {/* Panel 2: Lab Config Settings (hidden until a scenario is clicked) */}
          {labRevealed && (
            <div
              className={`rf-studio-panel rf-studio-panel--lab ${
                mobilePanel === "lab" ? "mobile-visible" : ""
              }`}
              role="region"
              aria-label="Lab Controls"
            >
              <div className="rf-lab-panel-header">
                <span className="rf-lab-panel-heading">⚙ LAB CONFIG</span>
                <span className={`rf-lab-status-pill ${hasCustom ? "is-custom" : ""}`}>
                  {hasCustom ? "CUSTOM" : "DEFAULT"}
                </span>
              </div>

              <div className="rf-lab-scenario-subtitle">
                Active: <strong>{activeScenario.name}</strong> ({activeMode.toUpperCase()})
              </div>

              {activeScenario.parameters.length === 0 ? (
                <div className="rf-lab-empty">
                  No configurable parameters for this scenario. Use WORKS / BREAKS to compare
                  paths.
                </div>
              ) : (
                <div className="rf-lab-params-list">
                  {activeScenario.parameters.map((param) => (
                    <div key={param.id} className="rf-lab-panel-row">
                      <span className="rf-lab-panel-label">{param.label}</span>
                      {renderParamControl(param)}
                    </div>
                  ))}
                </div>
              )}

              <div className="rf-lab-actions-row">
                <button type="button" className="rf-btn-save-config" onClick={handleSaveConfig}>
                  [ 💾 SAVE CONFIG ]
                </button>
                <button type="button" className="rf-btn-reset-config" onClick={handleResetConfig}>
                  [ ↺ RESET CONFIG ]
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </>
  );
}
