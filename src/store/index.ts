import { configureStore } from "@reduxjs/toolkit";
import { StorageEngine } from "@services/storage";
import pipelineReducer from "./pipelineSlice";
import { createPersistenceMiddleware } from "./persistenceMiddleware";

function getSafeStorageEngine(): StorageEngine | null {
  try {
    if (typeof window !== "undefined" && window.localStorage) {
      return new StorageEngine(window.localStorage);
    }
  } catch {
    // Restricted storage environment
  }
  return null;
}

export const storageEngine = getSafeStorageEngine();

export const store = configureStore({
  reducer: {
    pipeline: pipelineReducer,
  },
  middleware: (getDefaultMiddleware) =>
    getDefaultMiddleware().concat(createPersistenceMiddleware(storageEngine)),
});

export type RootState = ReturnType<typeof store.getState>;
export type AppDispatch = typeof store.dispatch;
