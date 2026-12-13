import { useEffect, useState } from "react";
import { buildInspectorDetails } from "@services/inspector";
import { PIPELINE_NODES } from "@services/nodes";
import { getScenario, resolveEffectiveScenario } from "@services/scenarios";
import { useAppDispatch, useAppSelector } from "@store/hooks";
import {
  closeInspector,
  getActiveScenarioOverrides,
  setInspectorTab,
} from "@store/pipelineSlice";
import "./StageInspector.scss";

async function copyToClipboard(text: string): Promise<boolean> {
  try {
    if (navigator.clipboard && window.isSecureContext) {
      await navigator.clipboard.writeText(text);
      return true;
    }
  } catch {
    // Fallback below for restricted mobile webviews
  }
  const ta = document.createElement("textarea");
  ta.value = text;
  ta.style.position = "fixed";
  ta.style.opacity = "0";
  document.body.appendChild(ta);
  ta.focus();
  ta.select();
  const ok = document.execCommand("copy");
  document.body.removeChild(ta);
  return ok;
}

export function StageInspector() {
  const dispatch = useAppDispatch();
  const inspectorOpen = useAppSelector((s) => s.pipeline.inspectorOpen);
  const inspectedNodeIndex = useAppSelector((s) => s.pipeline.inspectedNodeIndex);
  const inspectorTab = useAppSelector((s) => s.pipeline.inspectorTab);
  const scenarioId = useAppSelector((s) => s.pipeline.scenarioId);
  const labParams = useAppSelector((s) => s.pipeline.labParams);
  const engineState = useAppSelector((s) => s.pipeline.engineState);
  const [copied, setCopied] = useState(false);

  const targetIndex = inspectedNodeIndex ?? engineState.currentNode;
  const overrides = getActiveScenarioOverrides(scenarioId, labParams);
  const scenario = resolveEffectiveScenario(getScenario(scenarioId), overrides);
  const details = buildInspectorDetails(scenario, targetIndex, engineState.direction);
  const nodeCfg = PIPELINE_NODES[targetIndex];

  useEffect(() => {
    setCopied(false);
  }, [targetIndex, scenarioId, inspectorTab]);

  useEffect(() => {
    if (!inspectorOpen) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") dispatch(closeInspector());
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [inspectorOpen, dispatch]);

  const handleCopy = async () => {
    const ok = await copyToClipboard(details.formattedWireText);
    if (ok) {
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    }
  };

  return (
    <>
      {inspectorOpen && (
        <div
          className="rf-sheet-backdrop"
          onClick={() => dispatch(closeInspector())}
          aria-hidden="true"
        />
      )}

      <aside
        className={`rf-stage-inspector ${inspectorOpen ? "sheet-active" : ""}`}
        aria-label="Stage Inspector"
      >
        <div className="rf-sheet-grab-bar" aria-hidden="true" />
        <div className="rf-sheet-header">
          <div className="rf-sheet-title">
            [NODE 0{targetIndex + 1}: {nodeCfg?.name ?? details.title.toUpperCase()}]
          </div>
          <button
            type="button"
            className="rf-sheet-close-btn"
            onClick={() => dispatch(closeInspector())}
            aria-label="Close Inspector"
          >
            [ ✕ ]
          </button>
        </div>

        <div className="rf-sheet-tabs" role="tablist">
          <button
            type="button"
            role="tab"
            aria-selected={inspectorTab === "OVERVIEW"}
            className={`rf-sheet-tab-btn ${inspectorTab === "OVERVIEW" ? "active" : ""}`}
            onClick={() => dispatch(setInspectorTab("OVERVIEW"))}
          >
            📖 OVERVIEW
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={inspectorTab === "WIRE"}
            className={`rf-sheet-tab-btn ${inspectorTab === "WIRE" ? "active" : ""}`}
            onClick={() => dispatch(setInspectorTab("WIRE"))}
          >
            ⚡ WIRE TELEMETRY
          </button>
        </div>

        <div className="rf-sheet-content">
          {inspectorTab === "OVERVIEW" ? (
            <div className="rf-overview-card">
              <div>
                <strong>ROLE:</strong> <span>{nodeCfg?.subtext ?? details.title}</span>
              </div>
              <div>
                <strong>DESCRIPTION:</strong> <span>{details.description}</span>
              </div>
              <div className="rf-overview-meta">
                <strong>DIRECTION:</strong> <span>{details.direction}</span> •{" "}
                <strong>SCENARIO:</strong>{" "}
                <span>
                  HTTP {details.scenarioCode} ({scenario.name})
                </span>
              </div>
            </div>
          ) : (
            <div className="rf-wire-code-container">
              <button
                type="button"
                className={`rf-btn-copy-wire ${copied ? "copied" : ""}`}
                onClick={handleCopy}
                aria-label="Copy telemetry data"
                title="Copy telemetry to clipboard"
              >
                <span className="rf-copy-label">{copied ? "COPIED ✓" : "COPY"}</span>
              </button>
              <pre className="rf-wire-code-box">{details.formattedWireText}</pre>
            </div>
          )}
        </div>
      </aside>
    </>
  );
}
