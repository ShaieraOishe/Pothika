// Loads the pilot street network once per page and builds the routing graph.
import { buildGraph } from "./graph.ts";
import type { AreaData, Graph } from "./types.ts";
import { PILOT_AREAS } from "../areas.ts";

let graphPromise: Promise<Graph> | null = null;

export function loadPilotGraph(): Promise<Graph> {
  graphPromise ??= fetch(PILOT_AREAS[0].dataUrl)
    .then((r) => {
      if (!r.ok) throw new Error(`Street data failed to load (${r.status})`);
      return r.json() as Promise<AreaData>;
    })
    .then(buildGraph)
    .catch((err) => {
      graphPromise = null; // allow a retry
      throw err;
    });
  return graphPromise;
}
