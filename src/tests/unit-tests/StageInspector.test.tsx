// @vitest-environment jsdom
import "@testing-library/jest-dom/vitest";
import { configureStore } from "@reduxjs/toolkit";
import { fireEvent, render, screen } from "@testing-library/react";
import { Provider } from "react-redux";
import { describe, expect, it } from "vitest";
import { StageInspector } from "@features/stage-inspector/StageInspector";
import pipelineReducer, { openInspector } from "@store/pipelineSlice";

describe("StageInspector", () => {
  it("renders OVERVIEW tab by default and switches to WIRE TELEMETRY", () => {
    const store = configureStore({
      reducer: { pipeline: pipelineReducer },
    });
    store.dispatch(openInspector(0));

    render(
      <Provider store={store}>
        <StageInspector />
      </Provider>
    );

    expect(screen.getByText(/\[NODE 01: CLIENT\]/i)).toBeInTheDocument();
    expect(screen.getByText(/ROLE:/i)).toBeInTheDocument();

    fireEvent.click(screen.getByRole("tab", { name: /wire telemetry/i }));
    expect(screen.getByRole("button", { name: /copy telemetry data/i })).toBeInTheDocument();
    expect(screen.getByText(/PROTOCOL TELEMETRY: NODE 01/i)).toBeInTheDocument();
  });
});
