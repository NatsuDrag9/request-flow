// @vitest-environment jsdom
import "@testing-library/jest-dom/vitest";
import { configureStore } from "@reduxjs/toolkit";
import { fireEvent, render, screen } from "@testing-library/react";
import { Provider } from "react-redux";
import { describe, expect, it } from "vitest";
import { PipelineExplorer } from "@features/pipeline-explorer/PipelineExplorer";
import pipelineReducer from "@store/pipelineSlice";

function renderWithStore() {
  const store = configureStore({
    reducer: { pipeline: pipelineReducer },
  });
  return {
    store,
    ...render(
      <Provider store={store}>
        <PipelineExplorer />
      </Provider>
    ),
  };
}

describe("PipelineExplorer", () => {
  it("renders NETWORK mode by default and switches to SEQUENCE mode", () => {
    renderWithStore();

    expect(screen.getByRole("img", { name: /isometric backend network map/i })).toBeInTheDocument();

    const seqTab = screen.getByRole("tab", { name: /sequence/i });
    fireEvent.click(seqTab);

    expect(screen.getByText("CLIENT")).toBeInTheDocument();
    expect(screen.getByText("DATABASE")).toBeInTheDocument();
  });

  it("opens StageInspector state when a node is clicked", () => {
    const { store } = renderWithStore();

    const gatewayNode = screen.getByRole("button", { name: /station 04: api gateway/i });
    fireEvent.click(gatewayNode);

    expect(store.getState().pipeline.inspectorOpen).toBe(true);
    expect(store.getState().pipeline.inspectedNodeIndex).toBe(3);
  });
});
