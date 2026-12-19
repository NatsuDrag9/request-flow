import { ISO_NODE_POSITIONS, ISO_WIRES, NODE_ICONS } from "@services/nodes";
import { getTrackRegistry } from "@store/engineBridge";
import { useAppDispatch, useAppSelector } from "@store/hooks";
import { openInspector, setViewMode } from "@store/pipelineSlice";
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
  const snapshot = useAppSelector((s) => s.pipeline.snapshot);

  const scenario = getTrackRegistry().getById(snapshot.scenarioId);
  const isErrorScenario = snapshot.evaluation.resultStatus === "HALTED_ERROR";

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
              {scenario.edges.map((edge, idx) => {
                const fromNode = scenario.nodes[edge.from];
                const toNode = scenario.nodes[edge.to];
                const fallbackWire = ISO_WIRES[idx];
                const pathD =
                  fromNode?.coords && toNode?.coords
                    ? `M ${fromNode.coords.x} ${fromNode.coords.y} L ${toNode.coords.x} ${toNode.coords.y}`
                    : fallbackWire?.d;
                if (!pathD) return null;

                const isInTransit =
                  snapshot.isTransiting &&
                  ((snapshot.currentNode === edge.from && snapshot.transitionTarget === edge.to) ||
                    (snapshot.currentNode === edge.to && snapshot.transitionTarget === edge.from));

                const isWireActive =
                  isInTransit ||
                  (snapshot.direction === "DOWNSTREAM" && snapshot.currentNode > idx) ||
                  (snapshot.direction === "UPSTREAM" &&
                    snapshot.currentNode <= idx &&
                    idx < snapshot.haltNode);

                const isErrorReturnWire =
                  isErrorScenario &&
                  snapshot.direction === "UPSTREAM" &&
                  idx < snapshot.haltNode;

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
                    key={`${edge.from}-${edge.to}`}
                    d={pathD}
                    className={wireClass}
                    strokeDasharray="4 4"
                    fill="none"
                  />
                );
              })}
            </g>

            <g>
              {scenario.nodes.map((node) => {
                const fallbackPos = ISO_NODE_POSITIONS[node.index];
                const x = node.coords?.x ?? fallbackPos?.x ?? 45 + node.index * 65;
                const y = node.coords?.y ?? fallbackPos?.y ?? 110;
                const displayName = node.name || fallbackPos?.name || `NODE ${node.index + 1}`;
                const displayIp = node.badgeLabel ?? fallbackPos?.ip ?? "";

                const { state } = computeNodeVisualState(
                  node.index,
                  snapshot.currentNode,
                  snapshot.direction,
                  snapshot.haltNode,
                  snapshot.isTransiting,
                  snapshot.transitionTarget,
                  isErrorScenario
                );
                const pillWidth = Math.max(52, Math.round(displayName.length * 5.6 + 20));
                const pillX = Math.round(x - pillWidth / 2);

                return (
                  <g
                    key={node.id}
                    className={`rf-iso-node ${state.toLowerCase()}`}
                    onClick={() => handleInspect(node.index)}
                    onKeyDown={(e) => {
                      if (e.key === "Enter" || e.key === " ") {
                        e.preventDefault();
                        handleInspect(node.index);
                      }
                    }}
                    cursor="pointer"
                    role="button"
                    tabIndex={0}
                    aria-label={`Station 0${node.index + 1}: ${displayName} (${state})`}
                  >
                    <rect
                      x={x - 32}
                      y={y - 28}
                      width="64"
                      height="64"
                      fill="transparent"
                      pointerEvents="all"
                    />
                    <ellipse cx={x} cy={y + 8} rx="24" ry="12" className="rf-iso-node-halo" />
                    <g
                      className="rf-iso-node-icon"
                      transform={`translate(${x - 16}, ${y - 12})`}
                      dangerouslySetInnerHTML={{ __html: NODE_ICONS[node.iconKey] ?? "" }}
                    />
                    <rect
                      x={pillX}
                      y={y + 19}
                      width={pillWidth}
                      height="17"
                      rx="3"
                      className="rf-iso-label-bg"
                    />
                    <text x={x} y={y + 31} className="rf-iso-node-label" textAnchor="middle">
                      {displayName}
                    </text>
                    <text x={x} y={y + 42} className="rf-iso-node-ip" textAnchor="middle">
                      {displayIp}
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
            {scenario.nodes.map((node) => {
              const { state, badgeText } = computeNodeVisualState(
                node.index,
                snapshot.currentNode,
                snapshot.direction,
                snapshot.haltNode,
                snapshot.isTransiting,
                snapshot.transitionTarget,
                isErrorScenario
              );
              const stateClass = state === "TRANSIT" ? "in-transit" : state.toLowerCase();

              return (
                <div
                  key={node.id}
                  className={`rf-node-row ${stateClass}`}
                  role="button"
                  tabIndex={0}
                  onClick={() => handleInspect(node.index)}
                  onKeyDown={(e) => {
                    if (e.key === "Enter" || e.key === " ") {
                      e.preventDefault();
                      handleInspect(node.index);
                    }
                  }}
                  aria-label={`Inspect ${node.name}`}
                >
                  <div
                    className="rf-node-station-dot"
                    dangerouslySetInnerHTML={{ __html: NODE_ICONS[node.iconKey] ?? "" }}
                  />
                  <div className="rf-node-card">
                    <div className="rf-node-info-col">
                      <div className="rf-node-header-line">
                        <span className="rf-node-name">{node.name}</span>
                        <div className="rf-node-meta-group">
                          {node.badgeLabel && <span className="rf-node-ip">{node.badgeLabel}</span>}
                          <span className="rf-node-badge">{badgeText}</span>
                        </div>
                      </div>
                      <span className="rf-node-role">{node.subtext}</span>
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
