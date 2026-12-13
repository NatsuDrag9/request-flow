import { useEffect } from "react";
import { PIPELINE_NODES } from "@services/nodes";
import { getScenario, resolveEffectiveScenario } from "@services/scenarios";
import { useAppDispatch, useAppSelector } from "@store/hooks";
import { getActiveScenarioOverrides, setInfoOpen } from "@store/pipelineSlice";
import "./ScenarioInfoModal.scss";

export function ScenarioInfoModal() {
  const dispatch = useAppDispatch();
  const infoOpen = useAppSelector((s) => s.pipeline.infoOpen);
  const scenarioId = useAppSelector((s) => s.pipeline.scenarioId);
  const labParams = useAppSelector((s) => s.pipeline.labParams);

  useEffect(() => {
    if (!infoOpen) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") dispatch(setInfoOpen(false));
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [infoOpen, dispatch]);

  if (!infoOpen) return null;

  const overrides = getActiveScenarioOverrides(scenarioId, labParams);
  const scenario = resolveEffectiveScenario(getScenario(scenarioId), overrides);
  const haltNodeCfg = PIPELINE_NODES[scenario.haltNode];
  const isSuccess = scenario.resultStatus === "HALTED_SUCCESS";

  return (
    <>
      <div
        className="rf-modal-backdrop"
        onClick={() => dispatch(setInfoOpen(false))}
        aria-hidden="true"
      />
      <div
        className="rf-modal-dialog"
        role="dialog"
        aria-modal="true"
        aria-labelledby="rfInfoModalTitle"
      >
        <div className="rf-modal-header">
          <div className="rf-modal-title" id="rfInfoModalTitle">
            {scenario.name} (HTTP {scenario.code})
          </div>
          <button
            type="button"
            className="rf-modal-close-btn"
            onClick={() => dispatch(setInfoOpen(false))}
            aria-label="Close scenario info"
          >
            [ ✕ ]
          </button>
        </div>

        <div className="rf-modal-body">
          {overrides && (
            <div className="rf-info-lab-banner">
              <div className="rf-info-lab-banner-header">
                <span className="rf-info-lab-badge">⚡ ACTIVE LAB OVERRIDE</span>
                <span className="rf-info-lab-tag">HTTP {scenario.code}</span>
              </div>
              <div className="rf-info-lab-banner-desc">
                Parameters in ⚙ LAB have altered the normal execution path of this scenario.
              </div>
            </div>
          )}

          <div>
            <div className="rf-info-section-title">WHAT HAPPENS IN THIS SCENARIO:</div>
            <div className="rf-info-callout">{scenario.description}</div>
          </div>

          <div>
            <div className="rf-info-section-title">EXPECTED TRAVERSAL & OUTCOME:</div>
            <div className="rf-info-callout">
              {isSuccess
                ? `Traverses all stages cleanly through ${haltNodeCfg?.name ?? "Database"} (Node 0${scenario.haltNode + 1}) and returns HTTP ${scenario.code} upstream.`
                : `Halts at ${haltNodeCfg?.name ?? "Node"} (Node 0${scenario.haltNode + 1}) with HTTP ${scenario.code} and returns the error upstream to the Client.`}
            </div>
          </div>

          <div>
            <div className="rf-info-section-title">OBSERVATION & TELEMETRY TARGETS:</div>
            <div className="rf-info-callout">
              Tap any station node or press [ 🔍 INSPECT WIRE ] at Node 0{scenario.haltNode + 1} to
              inspect headers, RBAC/rate-limit decisions, and SQL/wire payloads.
            </div>
          </div>
        </div>
      </div>
    </>
  );
}
