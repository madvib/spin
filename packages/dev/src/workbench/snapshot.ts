import type { SpinPluginOptions } from "../plugin/project-sources.ts";
import { snapshotAssets } from "./assets.ts";

export type WorkbenchSnapshot = Parameters<
  NonNullable<SpinPluginOptions["inspection"]>["publish"]
>[0];

export interface WorkbenchSnapshotStore {
  publish(snapshot: WorkbenchSnapshot): void;
  get(name: string, query: URLSearchParams): { type: string; body: string } | undefined;
  empty(): boolean;
}

export function createWorkbenchSnapshotStore(): WorkbenchSnapshotStore & {
  inspection: { publish(snapshot: WorkbenchSnapshot): void };
} {
  let current:
    | ((name: string, query: URLSearchParams) => { type: string; body: string } | undefined)
    | undefined;
  const publish = (snapshot: WorkbenchSnapshot): void => {
    current = snapshotAssets(snapshot);
  };
  return {
    inspection: { publish },
    publish,
    get(name, query) {
      return current?.(name, query);
    },
    empty() {
      return current === undefined;
    },
  };
}
