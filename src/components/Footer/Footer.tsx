import { useState } from "react";
import { getAllScenarios } from "@services/scenarios";
import { useAppDispatch, useAppSelector } from "@store/hooks";
import { storageEngine } from "@store/index";
import { resetAllStorage, setToast } from "@store/pipelineSlice";
import { createDefaultStateV3 } from "@services/storage";
import "./Footer.scss";

export function Footer() {
  const dispatch = useAppDispatch();
  const totalRuns = useAppSelector((s) => s.pipeline.totalRuns);
  const toastMessage = useAppSelector((s) => s.pipeline.toastMessage);
  const [confirmingReset, setConfirmingReset] = useState(false);

  const scenarioCount = getAllScenarios().length;

  const handleReset = () => {
    if (!confirmingReset) {
      setConfirmingReset(true);
      setTimeout(() => setConfirmingReset(false), 4000);
      return;
    }
    const fresh = storageEngine ? storageEngine.reset() : createDefaultStateV3();
    dispatch(resetAllStorage(fresh));
    setConfirmingReset(false);
    dispatch(setToast("Stats & configs reset"));
  };

  return (
    <footer className="rf-footer">
      <span className="rf-footer-stats">
        {toastMessage
          ? toastMessage
          : `RUNS: ${totalRuns} • ${scenarioCount} SCENARIOS • v3 PERSISTED`}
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
