import { useEffect } from "react";
import { Header } from "@components/Header/Header";
import { Footer } from "@components/Footer/Footer";
import { ScenarioBar } from "@components/ScenarioBar/ScenarioBar";
import { LabDrawer } from "@components/LabDrawer/LabDrawer";
import { TelemetryWell } from "@components/TelemetryWell/TelemetryWell";
import { PlaybackControls } from "@components/PlaybackControls/PlaybackControls";
import { ScenarioPickerModal } from "@components/ScenarioPickerModal/ScenarioPickerModal";
import { ScenarioInfoModal } from "@components/ScenarioInfoModal/ScenarioInfoModal";
import { PipelineExplorer } from "@features/pipeline-explorer/PipelineExplorer";
import { StageInspector } from "@features/stage-inspector/StageInspector";
import { initEngineBridge } from "@store/engineBridge";
import { useAppDispatch, useAppSelector } from "@store/hooks";
import { storageEngine } from "@store/index";
import { hydrateFromStorage, setToast } from "@store/pipelineSlice";

export function App() {
  const dispatch = useAppDispatch();
  const theme = useAppSelector((s) => s.pipeline.theme);
  const toastMessage = useAppSelector((s) => s.pipeline.toastMessage);

  useEffect(() => {
    if (storageEngine) {
      dispatch(hydrateFromStorage(storageEngine.load()));
    }
    initEngineBridge(dispatch);
  }, [dispatch]);

  useEffect(() => {
    document.documentElement.setAttribute("data-theme", theme);
  }, [theme]);

  useEffect(() => {
    if (!toastMessage) return;
    const timer = setTimeout(() => {
      dispatch(setToast(null));
    }, 2500);
    return () => clearTimeout(timer);
  }, [toastMessage, dispatch]);

  return (
    <div className="app-shell">
      <Header />
      <main className="app-main">
        <div className="workstation-chassis">
          <ScenarioBar />
          <LabDrawer />
          <PipelineExplorer />
          <TelemetryWell />
        </div>
        <div className="rf-right-panel">
          <div className="rf-controls-chassis">
            <PlaybackControls />
          </div>
          <StageInspector />
        </div>
      </main>
      <ScenarioPickerModal />
      <ScenarioInfoModal />
      <Footer />
    </div>
  );
}

export default App;
