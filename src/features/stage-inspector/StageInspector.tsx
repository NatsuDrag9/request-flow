import { useEffect, useState } from "react";
import type { StepTrace } from "@services/runner/types";
import { getTrackRegistry } from "@store/engineBridge";
import { useAppDispatch, useAppSelector } from "@store/hooks";
import { closeInspector, setInspectorTab } from "@store/pipelineSlice";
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

function formatStepTraceText(
  nodeIndex: number,
  step: StepTrace | undefined,
  direction: string,
  nodeId: string
): string {
  const lines: string[] = [
    `// --- PROTOCOL TELEMETRY: NODE 0${nodeIndex + 1} (${(step?.title ?? "STAGE").toUpperCase()}) ---`,
    `// DIRECTION: ${direction}`,
    `// NODE ID:   ${nodeId}`,
    `// STATUS:    ${step?.status ?? "OK"}`,
    "",
  ];
  if (step?.metrics && Object.keys(step.metrics).length > 0) {
    lines.push("// METRICS:");
    for (const [k, v] of Object.entries(step.metrics)) {
      lines.push(`${k}: ${String(v)}`);
    }
    lines.push("");
  }
  if (step?.payload && Object.keys(step.payload).length > 0) {
    lines.push(JSON.stringify(step.payload, null, 2));
  } else {
    lines.push("// No wire payload dispatched at this stage.");
  }
  return lines.join("\n");
}

export function StageInspector() {
  const dispatch = useAppDispatch();
  const inspectorOpen = useAppSelector((s) => s.pipeline.inspectorOpen);
  const inspectedNodeIndex = useAppSelector((s) => s.pipeline.inspectedNodeIndex);
  const inspectorTab = useAppSelector((s) => s.pipeline.inspectorTab);
  const snapshot = useAppSelector((s) => s.pipeline.snapshot);
  const [copied, setCopied] = useState(false);

  const scenario = getTrackRegistry().getById(snapshot.scenarioId);
  const targetIndex = inspectedNodeIndex ?? snapshot.currentNode;
  const nodeCfg = scenario.nodes[targetIndex];
  const stepTrace = snapshot.evaluation.steps[targetIndex];
  const formattedTraceText = formatStepTraceText(
    targetIndex,
    stepTrace,
    snapshot.direction,
    nodeCfg?.id ?? `node-${targetIndex}`
  );

  useEffect(() => {
    setCopied(false);
  }, [targetIndex, snapshot.scenarioId, inspectorTab]);

  useEffect(() => {
    if (!inspectorOpen) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") dispatch(closeInspector());
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [inspectorOpen, dispatch]);

  const handleCopy = async () => {
    const ok = await copyToClipboard(formattedTraceText);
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
            [NODE 0{targetIndex + 1}: {nodeCfg?.name ?? stepTrace?.title.toUpperCase() ?? "NODE"}]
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
                <strong>ROLE:</strong> <span>{nodeCfg?.subtext ?? stepTrace?.title}</span>
              </div>
              <div>
                <strong>DESCRIPTION:</strong> <span>{stepTrace?.summary ?? scenario.summary}</span>
              </div>
              <div className="rf-overview-meta">
                <strong>DIRECTION:</strong> <span>{snapshot.direction}</span> •{" "}
                <strong>OUTCOME:</strong>{" "}
                <span>
                  {snapshot.evaluation.outcomeBadge} ({scenario.name})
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
              <pre className="rf-wire-code-box">{formattedTraceText}</pre>
            </div>
          )}
        </div>
      </aside>
    </>
  );
}
