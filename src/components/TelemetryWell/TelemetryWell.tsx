import { PIPELINE_NODES } from "@services/nodes";
import { getScenario, resolveEffectiveScenario } from "@services/scenarios";
import { useAppSelector } from "@store/hooks";
import { getActiveScenarioOverrides } from "@store/pipelineSlice";
import "./TelemetryWell.scss";

export function TelemetryWell() {
  const scenarioId = useAppSelector((s) => s.pipeline.scenarioId);
  const labParams = useAppSelector((s) => s.pipeline.labParams);
  const engineState = useAppSelector((s) => s.pipeline.engineState);

  const overrides = getActiveScenarioOverrides(scenarioId, labParams);
  const scenario = resolveEffectiveScenario(getScenario(scenarioId), overrides);
  const activeStage = scenario.stages[engineState.currentNode];
  const nodeCfg = PIPELINE_NODES[engineState.currentNode];
  const targetCfg = PIPELINE_NODES[scenario.haltNode];

  const readoutTitle = engineState.isTransiting && engineState.transitionTarget !== null
    ? `${nodeCfg?.name ?? "NODE"} ➔ ${PIPELINE_NODES[engineState.transitionTarget]?.name ?? "NEXT"}`
    : `${nodeCfg?.name ?? "NODE"}: ${(activeStage?.title ?? "READY").toUpperCase()}`;

  return (
    <div className="rf-telemetry-well" aria-live="polite">
      <div className="rf-telemetry-row">
        <span className="rf-telemetry-title">HOP TELEMETRY</span>
        <span className="rf-telemetry-status-pill">{engineState.status}</span>
      </div>
      <div className="rf-telemetry-main-readout">{readoutTitle}</div>
      <div className="rf-telemetry-log">
        DIRECTION: <span>{engineState.direction}</span> • TARGET:{" "}
        <span>
          {targetCfg?.name ?? "DB"} (NODE 0{scenario.haltNode + 1})
        </span>
        <br />
        ACTION: <span>{activeStage?.description ?? "Ready to dispatch request."}</span>
      </div>
    </div>
  );
}
