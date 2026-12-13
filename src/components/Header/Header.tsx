import { useAppDispatch, useAppSelector } from "@store/hooks";
import { toggleTheme } from "@store/pipelineSlice";
import "./Header.scss";

const STATUS_BADGE_MAP: Record<string, { label: string; tone: "idle" | "active" | "success" | "error" }> = {
  READY: { label: "RDY", tone: "idle" },
  IN_FLIGHT: { label: "RUN", tone: "active" },
  STEPPING: { label: "STP", tone: "active" },
  HALTED_SUCCESS: { label: "200", tone: "success" },
  HALTED_ERROR: { label: "ERR", tone: "error" },
};

export function Header() {
  const dispatch = useAppDispatch();
  const theme = useAppSelector((s) => s.pipeline.theme);
  const status = useAppSelector((s) => s.pipeline.engineState.status);
  const badge = STATUS_BADGE_MAP[status] ?? { label: "RDY", tone: "idle" };

  return (
    <header className="rf-header">
      <div className="rf-brand">
        <span className="rf-brand-tag">CC-88</span>
        <h1 className="rf-brand-title">RequestFlow</h1>
      </div>
      <div className="rf-header-actions">
        <button
          type="button"
          className="rf-theme-toggle-btn"
          onClick={() => dispatch(toggleTheme())}
          title="Switch between CRT_DARK and PAPER_LIGHT"
        >
          THEME: {theme}
        </button>
        <div className={`rf-sys-badge rf-sys-badge--${badge.tone}`} aria-live="polite">
          {badge.label}
        </div>
      </div>
    </header>
  );
}
