import { useEffect } from "react";
import { getTrackRegistry } from "@store/engineBridge";
import { useAppDispatch, useAppSelector } from "@store/hooks";
import { hasCustomLabOverrides, setInfoOpen } from "@store/pipelineSlice";
import "./ScenarioInfoModal.scss";

export function ScenarioInfoModal() {
  const dispatch = useAppDispatch();
  const infoOpen = useAppSelector((s) => s.pipeline.infoOpen);
  const snapshot = useAppSelector((s) => s.pipeline.snapshot);

  useEffect(() => {
    if (!infoOpen) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") dispatch(setInfoOpen(false));
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [infoOpen, dispatch]);

  if (!infoOpen) return null;

  const scenario = getTrackRegistry().getById(snapshot.scenarioId);
  const { evaluation } = snapshot;
  const haltNodeCfg = scenario.nodes[evaluation.haltNode];
  const isSuccess = evaluation.resultStatus === "HALTED_SUCCESS";
  const hasOverrides = hasCustomLabOverrides(
    scenario.defaultParams,
    snapshot.params,
    snapshot.mode
  );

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
            {scenario.name} ({evaluation.outcomeBadge})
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
          {hasOverrides && (
            <div className="rf-info-lab-banner">
              <div className="rf-info-lab-banner-header">
                <span className="rf-info-lab-badge">⚡ ACTIVE LAB OVERRIDE</span>
                <span className="rf-info-lab-tag">
                  {snapshot.mode.toUpperCase()} • {evaluation.outcomeBadge}
                </span>
              </div>
              <div className="rf-info-lab-banner-desc">
                Parameters in ⚙ LAB or mode toggle altered the normal execution path of this scenario.
              </div>
            </div>
          )}

          <div>
            <div className="rf-info-section-title">WHAT HAPPENS IN THIS SCENARIO:</div>
            <div className="rf-info-callout">{evaluation.rootCauseSummary}</div>
          </div>

          <div>
            <div className="rf-info-section-title">EXPECTED TRAVERSAL & OUTCOME:</div>
            <div className="rf-info-callout">
              {isSuccess
                ? `Traverses all stages cleanly through ${haltNodeCfg?.name ?? "Target"} (Node 0${evaluation.haltNode + 1}) and returns ${evaluation.outcomeBadge}.`
                : `Halts at ${haltNodeCfg?.name ?? "Node"} (Node 0${evaluation.haltNode + 1}) with ${evaluation.outcomeBadge} and returns the error upstream.`}
            </div>
          </div>

          <div>
            <div className="rf-info-section-title">OBSERVATION & TELEMETRY TARGETS:</div>
            <div className="rf-info-callout">
              Tap any station node or press [ 🔍 INSPECT WIRE ] at Node 0{evaluation.haltNode + 1} to
              inspect headers, parameters, and deterministic trace payloads.
            </div>
          </div>
        </div>
      </div>
    </>
  );
}
