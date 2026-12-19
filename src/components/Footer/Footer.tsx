import { useState } from "react";
import { engineResetAllStorage, getTrackRegistry } from "@store/engineBridge";
import { useAppDispatch, useAppSelector } from "@store/hooks";
import { setToast } from "@store/pipelineSlice";
import "./Footer.scss";

export function Footer() {
  const dispatch = useAppDispatch();
  const totalRuns = useAppSelector((s) => s.pipeline.totalRuns);
  const toastMessage = useAppSelector((s) => s.pipeline.toastMessage);
  const [confirmingReset, setConfirmingReset] = useState(false);

  const scenarioCount = getTrackRegistry().getAll().length;

  const handleReset = () => {
    if (!confirmingReset) {
      setConfirmingReset(true);
      setTimeout(() => setConfirmingReset(false), 4000);
      return;
    }
    void engineResetAllStorage();
    setConfirmingReset(false);
    dispatch(setToast("Stats & configs reset"));
  };

  return (
    <footer className="rf-footer">
      <span className="rf-footer-stats">
        {toastMessage
          ? toastMessage
          : `RUNS: ${totalRuns} • ${scenarioCount} SCENARIOS • IDB PERSISTED`}
      </span>
      <button
        type="button"
        className={`rf-btn-reset-storage ${confirmingReset ? "confirming" : ""}`}
        onClick={handleReset}
      >
        {confirmingReset ? "[ CONFIRM RESET? ]" : "[ ↺ RESET STATS ]"}
      </button>
    </footer>
  );
}
