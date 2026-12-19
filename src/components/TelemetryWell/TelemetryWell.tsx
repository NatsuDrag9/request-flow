import { getTrackRegistry } from "@store/engineBridge";
import { useAppSelector } from "@store/hooks";
import "./TelemetryWell.scss";

export function TelemetryWell() {
  const snapshot = useAppSelector((s) => s.pipeline.snapshot);
  const scenario = getTrackRegistry().getById(snapshot.scenarioId);

  const activeStep = snapshot.evaluation.steps[snapshot.currentNode];
  const nodeCfg = scenario.nodes[snapshot.currentNode];
  const targetCfg = scenario.nodes[snapshot.haltNode];

  const readoutTitle =
    snapshot.isTransiting && snapshot.transitionTarget !== null
      ? `${nodeCfg?.name ?? "NODE"} ➔ ${scenario.nodes[snapshot.transitionTarget]?.name ?? "NEXT"}`
      : `${nodeCfg?.name ?? "NODE"}: ${(activeStep?.title ?? "READY").toUpperCase()}`;

  return (
    <div className="rf-telemetry-well" aria-live="polite">
      <div className="rf-telemetry-row">
        <span className="rf-telemetry-title">HOP TELEMETRY</span>
        <span className="rf-telemetry-status-pill">{snapshot.status}</span>
      </div>
      <div className="rf-telemetry-main-readout">{readoutTitle}</div>
      <div className="rf-telemetry-log">
        DIRECTION: <span>{snapshot.direction}</span> • TARGET:{" "}
        <span>
          {targetCfg?.name ?? "TARGET"} (NODE 0{snapshot.haltNode + 1})
        </span>
        <br />
        ACTION: <span>{activeStep?.summary ?? "Ready to dispatch request."}</span>
      </div>
    </div>
  );
}
