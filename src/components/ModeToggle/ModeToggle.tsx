import type { MouseEvent } from "react";
import type { ScenarioMode } from "@services/runner/types";
import "./ModeToggle.scss";

export interface ModeToggleProps {
  mode: ScenarioMode;
  onChange: (nextMode: ScenarioMode) => void;
  ariaLabel: string;
}

export function ModeToggle({ mode, onChange, ariaLabel }: ModeToggleProps) {
  const isBreaks = mode === "breaks";

  const handleToggle = (e: MouseEvent<HTMLButtonElement>) => {
    e.stopPropagation();
    onChange(isBreaks ? "works" : "breaks");
  };

  return (
    <button
      type="button"
      role="switch"
      aria-checked={isBreaks}
      aria-label={ariaLabel}
      className={`rf-mode-switch ${isBreaks ? "is-breaks" : "is-works"}`}
      onClick={handleToggle}
      title={`Switch mode (currently ${mode.toUpperCase()})`}
    >
      <span className={`rf-mode-switch-label ${!isBreaks ? "active" : ""}`}>WORKS</span>
      <span className="rf-mode-switch-track" aria-hidden="true">
        <span className="rf-mode-switch-thumb" />
      </span>
      <span className={`rf-mode-switch-label ${isBreaks ? "active" : ""}`}>BREAKS</span>
    </button>
  );
}
