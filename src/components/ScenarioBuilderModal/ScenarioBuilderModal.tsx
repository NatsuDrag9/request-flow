import { useEffect, useState } from "react";
import type { ScenarioMode } from "@services/runner/types";
import { engineSaveEasyScenario, engineSetMode, getTrackRegistry } from "@store/engineBridge";
import { useAppDispatch, useAppSelector } from "@store/hooks";
import { setBuilderOpen, setToast } from "@store/pipelineSlice";
import "./ScenarioBuilderModal.scss";

const PRESET_NODES = [
  "Client",
  "DNS & TLS",
  "Load Balancer",
  "API Gateway",
  "Redis Cache",
  "Backend App",
  "Database",
  "Vector DB",
  "LLM",
];

export function ScenarioBuilderModal() {
  const dispatch = useAppDispatch();
  const builderOpen = useAppSelector((s) => s.pipeline.builderOpen);
  const activeScenarioId = useAppSelector((s) => s.pipeline.scenarioId);

  const [name, setName] = useState("");
  const [summary, setSummary] = useState("");
  const [nodes, setNodes] = useState<string[]>(["Client", "API Gateway", "Database"]);
  const [customNodeInput, setCustomNodeInput] = useState("");

  const [worksOutcome, setWorksOutcome] = useState("HTTP 200");
  const [worksReason, setWorksReason] = useState("");
  const [worksSteps, setWorksSteps] = useState<string[]>([
    "Client sends valid request",
    "Gateway routes request cleanly",
    "Database commits transaction",
  ]);

  const [breaksOutcome, setBreaksOutcome] = useState("HTTP 503");
  const [breaksReason, setBreaksReason] = useState("");
  const [breaksHaltAt, setBreaksHaltAt] = useState(2);
  const [breaksSteps, setBreaksSteps] = useState<string[]>([
    "Client sends burst request",
    "Gateway forwards unthrottled spike",
    "Database pool exhausted",
  ]);

  const [errors, setErrors] = useState<string[]>([]);

  useEffect(() => {
    if (!builderOpen) return;
    setErrors([]);
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") dispatch(setBuilderOpen(false));
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [builderOpen, dispatch]);

  if (!builderOpen) return null;

  const activeScenario = getTrackRegistry().getById(activeScenarioId);
  const isCustomActive = activeScenario.trackId === "custom";

  const handleLoadActiveScenario = () => {
    const loadedNodes = activeScenario.nodes.map((n) => n.subtext || n.name);
    const worksEval = activeScenario.evaluate("works", activeScenario.defaultParams);
    const breaksEval = activeScenario.evaluate("breaks", activeScenario.defaultParams);

    setName(isCustomActive ? activeScenario.name : `${activeScenario.name} (Custom)`);
    setSummary(activeScenario.summary);
    setNodes(loadedNodes);
    setCustomNodeInput("");

    setWorksOutcome(worksEval.outcomeBadge);
    setWorksReason(worksEval.rootCauseSummary);
    setWorksSteps(loadedNodes.map((n, i) => worksEval.steps[i]?.summary ?? `${n} succeeds`));

    const safeHalt = Math.min(
      Math.max(0, breaksEval.haltNode),
      Math.max(0, loadedNodes.length - 1)
    );
    setBreaksOutcome(breaksEval.outcomeBadge);
    setBreaksReason(breaksEval.rootCauseSummary);
    setBreaksHaltAt(safeHalt);
    setBreaksSteps(
      loadedNodes.map((n, i) => breaksEval.steps[i]?.summary ?? `${n} step`)
    );
    setErrors([]);
    dispatch(
      setToast(
        isCustomActive
          ? `Loaded "${activeScenario.name}" for editing`
          : `Cloned "${activeScenario.name}" into builder`
      )
    );
  };

  const handleResetForm = () => {
    setName("");
    setSummary("");
    setNodes(["Client", "API Gateway", "Database"]);
    setCustomNodeInput("");
    setWorksOutcome("HTTP 200");
    setWorksReason("");
    setWorksSteps([
      "Client sends valid request",
      "Gateway routes request cleanly",
      "Database commits transaction",
    ]);
    setBreaksOutcome("HTTP 503");
    setBreaksReason("");
    setBreaksHaltAt(2);
    setBreaksSteps([
      "Client sends burst request",
      "Gateway forwards unthrottled spike",
      "Database pool exhausted",
    ]);
    setErrors([]);
  };

  const syncStepArrays = (nextNodes: string[]) => {
    setWorksSteps((prev) => nextNodes.map((n, i) => prev[i] ?? `${n} succeeds`));
    setBreaksSteps((prev) => nextNodes.map((n, i) => prev[i] ?? `${n} step`));
    setBreaksHaltAt((prev) => Math.min(prev, Math.max(0, nextNodes.length - 1)));
  };

  const handleAddNode = (nodeName: string) => {
    const trimmed = nodeName.trim();
    if (!trimmed) return;
    const next = [...nodes, trimmed];
    setNodes(next);
    syncStepArrays(next);
  };

  const handleRemoveNode = (index: number) => {
    if (nodes.length <= 1) return;
    const next = nodes.filter((_, i) => i !== index);
    setNodes(next);
    setWorksSteps((prev) => prev.filter((_, i) => i !== index));
    setBreaksSteps((prev) => prev.filter((_, i) => i !== index));
    setBreaksHaltAt((prev) => Math.min(prev, Math.max(0, next.length - 1)));
  };

  const handleCreateAndRun = async (targetMode: ScenarioMode) => {
    const res = await engineSaveEasyScenario({
      name: name.trim(),
      summary: summary.trim() || `Custom scenario: ${name.trim()}`,
      roundtrip: false,
      nodes,
      works: {
        outcome: worksOutcome.trim(),
        reason: worksReason.trim() || "All stages succeeded.",
        steps: worksSteps.map((s) => s.trim() || "Stage completed"),
      },
      breaks: {
        outcome: breaksOutcome.trim(),
        reason: breaksReason.trim() || "Pipeline halted with error.",
        haltAt: breaksHaltAt,
        steps: breaksSteps.map((s) => s.trim() || "Stage failed"),
      },
    });

    if (!res.ok) {
      setErrors(res.errors);
      return;
    }

    engineSetMode(targetMode);
    setErrors([]);
    dispatch(setToast(`Created "${name.trim()}" (${targetMode.toUpperCase()} mode)`));
    dispatch(setBuilderOpen(false));
  };

  return (
    <>
      <div
        className="rf-modal-backdrop"
        onClick={() => dispatch(setBuilderOpen(false))}
        aria-hidden="true"
      />
      <div
        className="rf-modal-dialog rf-builder-modal"
        role="dialog"
        aria-modal="true"
        aria-labelledby="rfBuilderTitle"
      >
        <div className="rf-modal-header">
          <div className="rf-modal-title" id="rfBuilderTitle">
            ✦ CUSTOM SCENARIO BUILDER
          </div>
          <button
            type="button"
            className="rf-modal-close-btn"
            onClick={() => dispatch(setBuilderOpen(false))}
            aria-label="Close Custom Scenario Builder"
          >
            [ ✕ ]
          </button>
        </div>

        <div className="rf-modal-body">
          <div className="rf-builder-toolbar">
            <button
              type="button"
              className="rf-builder-tool-btn"
              onClick={handleLoadActiveScenario}
            >
              {isCustomActive
                ? `[ ✎ EDIT ACTIVE: ${activeScenario.name} ]`
                : `[ ⎘ CLONE ACTIVE: ${activeScenario.name} ]`}
            </button>
            <button
              type="button"
              className="rf-builder-tool-btn"
              onClick={handleResetForm}
            >
              [ ↺ NEW BLANK ]
            </button>
          </div>

          <div className="rf-builder-grid">
            <label className="rf-builder-field">
              <span className="rf-builder-label">SCENARIO NAME *</span>
              <input
                type="text"
                className="rf-builder-input"
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="e.g. Cache Stampede Guard"
              />
            </label>

            <label className="rf-builder-field">
              <span className="rf-builder-label">SUMMARY</span>
              <input
                type="text"
                className="rf-builder-input"
                value={summary}
                onChange={(e) => setSummary(e.target.value)}
                placeholder="Short description of what this scenario shows"
              />
            </label>
          </div>

          <div className="rf-builder-section">
            <span className="rf-builder-label">1. PICK OR ADD NODES ({nodes.length})</span>
            <div className="rf-builder-presets">
              {PRESET_NODES.map((preset) => (
                <button
                  key={preset}
                  type="button"
                  className="rf-builder-chip"
                  onClick={() => handleAddNode(preset)}
                >
                  + {preset}
                </button>
              ))}
            </div>

            <div className="rf-builder-add-row">
              <input
                type="text"
                className="rf-builder-input"
                value={customNodeInput}
                onChange={(e) => setCustomNodeInput(e.target.value)}
                placeholder="Custom node name (e.g. Kafka Queue)"
                aria-label="Custom node name"
              />
              <button
                type="button"
                className="rf-builder-add-btn"
                onClick={() => {
                  handleAddNode(customNodeInput);
                  setCustomNodeInput("");
                }}
              >
                [ + ADD ]
              </button>
            </div>

            <div className="rf-builder-selected-nodes">
              {nodes.map((node, idx) => (
                <span key={`${node}-${idx}`} className="rf-builder-selected-pill">
                  <span>
                    0{idx + 1}. {node}
                  </span>
                  {nodes.length > 1 && (
                    <button
                      type="button"
                      className="rf-builder-remove-node"
                      onClick={() => handleRemoveNode(idx)}
                      aria-label={`Remove ${node}`}
                    >
                      ✕
                    </button>
                  )}
                </span>
              ))}
            </div>
          </div>

          <div className="rf-builder-branches">
            <div className="rf-builder-branch rf-builder-branch--works">
              <div className="rf-builder-branch-title">✓ WORKS PATH</div>
              <div className="rf-builder-grid">
                <label className="rf-builder-field">
                  <span className="rf-builder-label">OUTCOME BADGE</span>
                  <input
                    type="text"
                    className="rf-builder-input"
                    value={worksOutcome}
                    onChange={(e) => setWorksOutcome(e.target.value)}
                  />
                </label>
                <label className="rf-builder-field">
                  <span className="rf-builder-label">ROOT CAUSE / REASON</span>
                  <input
                    type="text"
                    className="rf-builder-input"
                    value={worksReason}
                    onChange={(e) => setWorksReason(e.target.value)}
                    placeholder="Why the happy path succeeds"
                  />
                </label>
              </div>
              {nodes.map((node, idx) => (
                <label key={`works-${idx}`} className="rf-builder-field">
                  <span className="rf-builder-label">
                    STEP 0{idx + 1} ({node})
                  </span>
                  <input
                    type="text"
                    className="rf-builder-input"
                    value={worksSteps[idx] ?? ""}
                    onChange={(e) => {
                      const next = [...worksSteps];
                      next[idx] = e.target.value;
                      setWorksSteps(next);
                    }}
                  />
                </label>
              ))}
            </div>

            <div className="rf-builder-branch rf-builder-branch--breaks">
              <div className="rf-builder-branch-title">✕ BREAKS PATH</div>
              <div className="rf-builder-grid">
                <label className="rf-builder-field">
                  <span className="rf-builder-label">OUTCOME BADGE</span>
                  <input
                    type="text"
                    className="rf-builder-input"
                    value={breaksOutcome}
                    onChange={(e) => setBreaksOutcome(e.target.value)}
                  />
                </label>
                <label className="rf-builder-field">
                  <span className="rf-builder-label">HALTS AT NODE</span>
                  <select
                    className="rf-builder-input"
                    value={breaksHaltAt}
                    onChange={(e) => setBreaksHaltAt(Number(e.target.value))}
                  >
                    {nodes.map((n, idx) => (
                      <option key={`halt-${idx}`} value={idx}>
                        0{idx + 1}. {n}
                      </option>
                    ))}
                  </select>
                </label>
              </div>
              <label className="rf-builder-field">
                <span className="rf-builder-label">ROOT CAUSE / REASON</span>
                <input
                  type="text"
                  className="rf-builder-input"
                  value={breaksReason}
                  onChange={(e) => setBreaksReason(e.target.value)}
                  placeholder="Why the failure path breaks"
                />
              </label>
              {nodes.slice(0, breaksHaltAt + 1).map((node, idx) => (
                <label key={`breaks-${idx}`} className="rf-builder-field">
                  <span className="rf-builder-label">
                    STEP 0{idx + 1} ({node}){idx === breaksHaltAt ? " — HALTS HERE" : ""}
                  </span>
                  <input
                    type="text"
                    className="rf-builder-input"
                    value={breaksSteps[idx] ?? ""}
                    onChange={(e) => {
                      const next = [...breaksSteps];
                      next[idx] = e.target.value;
                      setBreaksSteps(next);
                    }}
                  />
                </label>
              ))}
            </div>
          </div>

          {errors.length > 0 && (
            <div className="rf-io-errors" role="alert">
              <strong>Please fix:</strong>
              <ul>
                {errors.map((err, i) => (
                  <li key={i}>{err}</li>
                ))}
              </ul>
            </div>
          )}

          <div className="rf-builder-actions">
            <button
              type="button"
              className="rf-builder-submit-btn rf-builder-submit-btn--works"
              onClick={() => handleCreateAndRun("works")}
            >
              [ ✓ CREATE &amp; RUN WORKS ]
            </button>
            <button
              type="button"
              className="rf-builder-submit-btn rf-builder-submit-btn--breaks"
              onClick={() => handleCreateAndRun("breaks")}
            >
              [ ✕ CREATE &amp; RUN BREAKS ]
            </button>
          </div>
        </div>
      </div>
    </>
  );
}
