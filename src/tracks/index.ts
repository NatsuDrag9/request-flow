/**
 * @fileoverview Default TrackRegistry pre-populated with adapted Backend/DB scenarios.
 * Additional tracks (Frontend, RAG, Agentic AI) will register here in Phase 2.
 *
 * @example
 * ```ts
 * import { createDefaultTrackRegistry } from "@tracks/index";
 *
 * const registry = createDefaultTrackRegistry();
 * console.log(registry.getByTrack("backend-db").length); // 8
 * ```
 */

import { TrackRegistry } from "@services/runner";
import { createBackendDbTrackScenarios } from "./backend-db";

/** Creates a `TrackRegistry` containing all currently active track scenarios. */
export function createDefaultTrackRegistry(): TrackRegistry {
  return new TrackRegistry(createBackendDbTrackScenarios());
}
