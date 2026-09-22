import { useEffect, useState } from "react";
import { SyncManager, type SyncState } from "@/lib/offline/sync";

export function useSyncState(): SyncState {
  const [state, setState] = useState<SyncState>(SyncManager.getState());
  useEffect(() => {
    SyncManager.start();
    return SyncManager.subscribe(setState);
  }, []);
  return state;
}
