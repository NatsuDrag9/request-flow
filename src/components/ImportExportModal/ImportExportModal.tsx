import { useEffect, useState, type ChangeEvent } from "react";
import { EASY_SCENARIO_BOILERPLATE } from "@services/runner";
import { engineExportStateJson, engineImportStateJson } from "@store/engineBridge";
import { useAppDispatch, useAppSelector } from "@store/hooks";
import { setImportExportOpen, setToast } from "@store/pipelineSlice";
import "./ImportExportModal.scss";

async function copyText(text: string): Promise<boolean> {
  try {
    if (navigator.clipboard && window.isSecureContext) {
      await navigator.clipboard.writeText(text);
      return true;
    }
  } catch {
    // Fallback below
  }
  const ta = document.createElement("textarea");
  ta.value = text;
  ta.style.position = "fixed";
  ta.style.opacity = "0";
  document.body.appendChild(ta);
  ta.focus();
  ta.select();
  const ok = document.execCommand("copy");
  document.body.removeChild(ta);
  return ok;
}

export function ImportExportModal() {
  const dispatch = useAppDispatch();
  const openModal = useAppSelector((s) => s.pipeline.importExportOpen);
  const [activeTab, setActiveTab] = useState<"export" | "import">("export");
  const [exportJson, setExportJson] = useState("");
  const [importJson, setImportJson] = useState("");
  const [isBoilerplateLoaded, setIsBoilerplateLoaded] = useState(false);
  const [errors, setErrors] = useState<string[]>([]);
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    if (!openModal) return;
    setErrors([]);
    setCopied(false);
    setIsBoilerplateLoaded(false);
    void engineExportStateJson().then((json) => setExportJson(json));

    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") dispatch(setImportExportOpen(false));
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [openModal, dispatch]);

  if (!openModal) return null;

  const handleCopy = async () => {
    const ok = await copyText(exportJson);
    if (ok) {
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    }
  };

  const handleDownload = () => {
    const blob = new Blob([exportJson], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "requestflow-runner-state.json";
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
    dispatch(setToast("Exported requestflow-runner-state.json"));
  };

  const handleShowBoilerplate = () => {
    setImportJson(JSON.stringify(EASY_SCENARIO_BOILERPLATE, null, 2));
    setIsBoilerplateLoaded(true);
    setErrors([]);
  };

  const handleDownloadBoilerplate = () => {
    const boilerplateJson = importJson || JSON.stringify(EASY_SCENARIO_BOILERPLATE, null, 2);
    const blob = new Blob([boilerplateJson], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "custom-scenario-boilerplate.json";
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
    dispatch(setToast("Downloaded custom-scenario-boilerplate.json"));
  };

  const handleFileUpload = (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === "string") {
        setImportJson(reader.result);
        setIsBoilerplateLoaded(false);
        setErrors([]);
      }
    };
    reader.readAsText(file);
  };

  const handleImport = async () => {
    const res = await engineImportStateJson(importJson);
    if (!res.ok) {
      setErrors(res.errors);
      return;
    }
    setErrors([]);
    const customCount = res.data.customScenarios?.length ?? 0;
    dispatch(
      setToast(
        customCount > 0
          ? `Imported ${customCount} custom scenario(s)`
          : "Imported runner state JSON"
      )
    );
    dispatch(setImportExportOpen(false));
  };

  return (
    <>
      <div
        className="rf-modal-backdrop"
        onClick={() => dispatch(setImportExportOpen(false))}
        aria-hidden="true"
      />
      <div
        className="rf-modal-dialog rf-io-modal"
        role="dialog"
        aria-modal="true"
        aria-labelledby="rfIoModalTitle"
      >
        <div className="rf-modal-header">
          <div className="rf-modal-title" id="rfIoModalTitle">
            JSON IMPORT / EXPORT (CUSTOM SCENARIOS)
          </div>
          <button
            type="button"
            className="rf-modal-close-btn"
            onClick={() => dispatch(setImportExportOpen(false))}
            aria-label="Close JSON Import Export"
          >
            [ ✕ ]
          </button>
        </div>

        <div className="rf-io-tabs" role="tablist">
          <button
            type="button"
            role="tab"
            aria-selected={activeTab === "export"}
            className={`rf-io-tab-btn ${activeTab === "export" ? "active" : ""}`}
            onClick={() => setActiveTab("export")}
          >
            📤 EXPORT JSON
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={activeTab === "import"}
            className={`rf-io-tab-btn ${activeTab === "import" ? "active" : ""}`}
            onClick={() => setActiveTab("import")}
          >
            📥 IMPORT / CUSTOM
          </button>
        </div>

        <div className="rf-modal-body">
          {activeTab === "export" ? (
            <div className="rf-io-pane">
              <pre className="rf-io-code-preview">{exportJson}</pre>
              <div className="rf-io-actions">
                <button
                  type="button"
                  className={`rf-io-btn rf-io-btn--primary ${copied ? "copied" : ""}`}
                  onClick={handleCopy}
                >
                  {copied ? "[ ✓ COPIED JSON ]" : "[ 📋 COPY JSON ]"}
                </button>
                <button type="button" className="rf-io-btn" onClick={handleDownload}>
                  [ ⬇ DOWNLOAD .JSON ]
                </button>
              </div>
            </div>
          ) : (
            <div className="rf-io-pane">
              <div className="rf-io-toolbar">
                <button type="button" className="rf-io-btn" onClick={handleShowBoilerplate}>
                  [ 📄 BOILERPLATE .JSON ]
                </button>
                <label className="rf-io-file-label">
                  [ 📂 UPLOAD .JSON ]
                  <input
                    type="file"
                    accept=".json,application/json"
                    onChange={handleFileUpload}
                    className="rf-io-file-input"
                  />
                </label>
              </div>

              <textarea
                className="rf-io-textarea"
                value={importJson}
                onChange={(e) => {
                  setImportJson(e.target.value);
                  setIsBoilerplateLoaded(false);
                }}
                placeholder='Click "BOILERPLATE .JSON" to preview/download, or paste/upload your JSON here...'
                aria-label="Import JSON payload"
                rows={10}
              />

              {errors.length > 0 && (
                <div className="rf-io-errors" role="alert">
                  <strong>Validation Errors:</strong>
                  <ul>
                    {errors.map((err, i) => (
                      <li key={i}>{err}</li>
                    ))}
                  </ul>
                </div>
              )}

              {isBoilerplateLoaded ? (
                <button
                  type="button"
                  className="rf-io-btn rf-io-btn--primary"
                  onClick={handleDownloadBoilerplate}
                >
                  [ ⬇ DOWNLOAD BOILERPLATE .JSON ]
                </button>
              ) : (
                <button
                  type="button"
                  className="rf-io-btn rf-io-btn--primary"
                  onClick={handleImport}
                >
                  [ 📥 VALIDATE &amp; IMPORT ]
                </button>
              )}
            </div>
          )}
        </div>
      </div>
    </>
  );
}
