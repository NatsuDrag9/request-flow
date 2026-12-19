import { configureStore } from "@reduxjs/toolkit";
import { persistenceStore } from "./engineBridge";
import { createPersistenceMiddleware } from "./persistenceMiddleware";
import pipelineReducer from "./pipelineSlice";

export const store = configureStore({
  reducer: {
    pipeline: pipelineReducer,
  },
  middleware: (getDefaultMiddleware) =>
    getDefaultMiddleware().concat(createPersistenceMiddleware(persistenceStore)),
});

export type RootState = ReturnType<typeof store.getState>;
export type AppDispatch = typeof store.dispatch;
