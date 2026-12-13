import {
  ISO_NODE_POSITIONS,
  ISO_WIRES,
  NODE_ICONS,
  PIPELINE_NODES,
} from "@services/nodes";
import { getScenario, resolveEffectiveScenario } from "@services/scenarios";
import { useAppDispatch, useAppSelector } from "@store/hooks";
import {
  getActiveScenarioOverrides,
  openInspector,
  setViewMode,
} from "@store/pipelineSlice";
import "./PipelineExplorer.scss";

function computeNodeVisualState(
  nodeIndex: number,
  activeNodeIndex: number,
  direction: "DOWNSTREAM" | "UPSTREAM",
  haltNode: number,
  isTransiting: boolean,
  transitionTarget: number | null,
  isErrorScenario: boolean
): { state: "ACTIVE" | "PASSED" | "IDLE" | "TRANSIT" | "ERROR"; badgeText: string } {
  const isFailureNode =
    isErrorScenario &&
    nodeIndex === haltNode &&
    (activeNodeIndex >= haltNode || direction === "UPSTREAM");

  if (isFailureNode) {
    return { state: "ERROR", badgeText: "ERR" };
  }
  if (nodeIndex === activeNodeIndex) {
    if (isTransiting) {
      return { state: "TRANSIT", badgeText: "PROPAGATING..." };
    }
    return {
      state: "ACTIVE",
      badgeText: direction === "DOWNSTREAM" ? "▼ REQ" : "▲ RES",
    };
  }
  if (isTransiting && transitionTarget !== null && nodeIndex === transitionTarget) {
    return { state: "TRANSIT", badgeText: "INCOMING" };
  }
  if (
    (direction === "DOWNSTREAM" && nodeIndex < activeNodeIndex) ||
    (direction === "UPSTREAM" && nodeIndex > activeNodeIndex && nodeIndex <= haltNode)
  ) {
    return { state: "PASSED", badgeText: "PASS" };
  }
  return { state: "IDLE", badgeText: "IDLE" };
}

export function PipelineExplorer() {
  const dispatch = useAppDispatch();
  const viewMode = useAppSelector((s) => s.pipeline.viewMode);
  const scenarioId = useAppSelector((s) => s.pipeline.scenarioId);
  const labParams = useAppSelector((s) => s.pipeline.labParams);
  const engineState = useAppSelector((s) => s.pipeline.engineState);

  const overrides = getActiveScenarioOverrides(scenarioId, labParams);
  const scenario = resolveEffectiveScenario(getScenario(scenarioId), overrides);
  const isErrorScenario = scenario.resultStatus === "HALTED_ERROR";

  const handleInspect = (nodeIndex: number) => {
    dispatch(openInspector(nodeIndex));
  };

  return (
    <section className="rf-pipeline-explorer" aria-label="Pipeline Visualization">
      <div className="rf-view-mode-bar" role="tablist" aria-label="Pipeline Display Mode">
        <button
          type="button"
          className={`rf-view-mode-pill ${viewMode === "network" ? "active" : ""}`}
          onClick={() => dispatch(setViewMode("network"))}
          role="tab"
          aria-selected={viewMode === "network"}
        >
          NETWORK
        </button>
        <button
          type="button"
          className={`rf-view-mode-pill ${viewMode === "sequence" ? "active" : ""}`}
          onClick={() => dispatch(setViewMode("sequence"))}
          role="tab"
          aria-selected={viewMode === "sequence"}
        >
          SEQUENCE
        </button>
      </div>

      {viewMode === "network" ? (
        <div className="rf-iso-map-container">
          <svg
            viewBox="0 0 420 220"
            className="rf-iso-network-svg"
            preserveAspectRatio="xMidYMid meet"
            role="img"
            aria-label="Isometric backend network map"
          >
            <defs>
              <pattern id="rfIsoGrid" width="40" height="20" patternUnits="userSpaceOnUse">
                <path
                  d="M 0 10 L 20 0 L 40 10 L 20 20 Z"
                  fill="none"
                  className="rf-iso-grid-line"
                  strokeWidth="0.5"
                />
              </pattern>
            </defs>
            <rect width="100%" height="100%" fill="url(#rfIsoGrid)" opacity="0.65" />

            <g>
              {ISO_WIRES.map((wire, idx) => {
                const isInTransit =
                  engineState.isTransiting &&
                  ((engineState.currentNode === wire.from &&
                    engineState.transitionTarget === wire.to) ||
                    (engineState.currentNode === wire.to &&
                      engineState.transitionTarget === wire.from));

                const isWireActive =
                  isInTransit ||
                  (engineState.direction === "DOWNSTREAM" && engineState.currentNode > idx) ||
                  (engineState.direction === "UPSTREAM" &&
                    engineState.currentNode <= idx &&
                    idx < scenario.haltNode);

                const isErrorReturnWire =
                  isErrorScenario &&
                  engineState.direction === "UPSTREAM" &&
                  idx < scenario.haltNode;

                const wireClass = isInTransit
                  ? isErrorReturnWire
                    ? "rf-iso-wire-path active in-transit error"
                    : "rf-iso-wire-path active in-transit"
                  : isErrorReturnWire
                  ? "rf-iso-wire-path active error"
                  : isWireActive
                  ? "rf-iso-wire-path active"
                  : "rf-iso-wire-path idle";

                return (
                  <path
                    key={wire.from}
                    d={wire.d}
                    className={wireClass}
                    strokeDasharray="4 4"
                    fill="none"
                  />
                );
              })}
            </g>

            <g>
              {ISO_NODE_POSITIONS.map((pos) => {
                const { state } = computeNodeVisualState(
                  pos.index,
                  engineState.currentNode,
                  engineState.direction,
                  scenario.haltNode,
                  engineState.isTransiting,
                  engineState.transitionTarget,
                  isErrorScenario
                );
                const pillWidth = Math.max(52, Math.round(pos.name.length * 5.6 + 20));
                const pillX = Math.round(pos.x - pillWidth / 2);

                return (
                  <g
                    key={pos.id}
                    className={`rf-iso-node ${state.toLowerCase()}`}
                    onClick={() => handleInspect(pos.index)}
                    onKeyDown={(e) => {
                      if (e.key === "Enter" || e.key === " ") {
                        e.preventDefault();
                        handleInspect(pos.index);
                      }
                    }}
                    cursor="pointer"
                    role="button"
                    tabIndex={0}
                    aria-label={`Station 0${pos.index + 1}: ${pos.name} (${state})`}
                  >
                    <rect
                      x={pos.x - 32}
                      y={pos.y - 28}
                      width="64"
                      height="64"
                      fill="transparent"
                      pointerEvents="all"
                    />
                    <ellipse cx={pos.x} cy={pos.y + 8} rx="24" ry="12" className="rf-iso-node-halo" />
                    <g
                      className="rf-iso-node-icon"
                      transform={`translate(${pos.x - 16}, ${pos.y - 12})`}
                      dangerouslySetInnerHTML={{ __html: NODE_ICONS[pos.id] ?? "" }}
                    />
                    <rect
                      x={pillX}
                      y={pos.y + 19}
                      width={pillWidth}
                      height="17"
                      rx="3"
                      className="rf-iso-label-bg"
                    />
                    <text x={pos.x} y={pos.y + 31} className="rf-iso-node-label" textAnchor="middle">
                      {pos.name}
                    </text>
                    <text x={pos.x} y={pos.y + 42} className="rf-iso-node-ip" textAnchor="middle">
                      {pos.ip}
                    </text>
                  </g>
                );
              })}
            </g>
          </svg>
        </div>
      ) : (
        <div className="rf-pipeline-track">
          <div className="rf-track-rail" aria-hidden="true" />
          <div className="rf-subway-track-nodes">
            {PIPELINE_NODES.map((cfg) => {
              const { state, badgeText } = computeNodeVisualState(
                cfg.index,
                engineState.currentNode,
                engineState.direction,
                scenario.haltNode,
                engineState.isTransiting,
                engineState.transitionTarget,
                isErrorScenario
              );
              const stateClass =
                state === "TRANSIT" ? "in-transit" : state.toLowerCase();

              return (
                <div
                  key={cfg.id}
                  className={`rf-node-row ${stateClass}`}
                  role="button"
                  tabIndex={0}
                  onClick={() => handleInspect(cfg.index)}
                  onKeyDown={(e) => {
                    if (e.key === "Enter" || e.key === " ") {
                      e.preventDefault();
                      handleInspect(cfg.index);
                    }
                  }}
                  aria-label={`Inspect ${cfg.name}`}
                >
                  <div
                    className="rf-node-station-dot"
                    dangerouslySetInnerHTML={{ __html: cfg.iconSvg }}
                  />
                  <div className="rf-node-card">
                    <div className="rf-node-info-col">
                      <div className="rf-node-header-line">
                        <span className="rf-node-name">{cfg.name}</span>
                        <div className="rf-node-meta-group">
                          <span className="rf-node-ip">{cfg.ipAddress}</span>
                          <span className="rf-node-badge">{badgeText}</span>
                        </div>
                      </div>
                      <span className="rf-node-role">{cfg.subtext}</span>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}
    </section>
  );
}
