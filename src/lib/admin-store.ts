import { useSyncExternalStore } from "react";
import type { Draft } from "./routine-build";

/**
 * Small in-memory store so an extraction draft survives navigation between
 * the admin tab routes (each tab is its own page).
 */
interface DraftState {
  draft: Draft | null;
  documentId: string | null;
}

let state: DraftState = { draft: null, documentId: null };
const listeners = new Set<() => void>();

function emit() {
  for (const listener of listeners) listener();
}

export const draftStore = {
  set(draft: Draft | null, documentId: string | null) {
    state = { draft, documentId };
    emit();
  },
  clear() {
    draftStore.set(null, null);
  },
  subscribe(listener: () => void) {
    listeners.add(listener);
    return () => listeners.delete(listener);
  },
  get: () => state,
};

const serverState: DraftState = { draft: null, documentId: null };

export function useDraft(): DraftState {
  return useSyncExternalStore(
    draftStore.subscribe,
    draftStore.get,
    () => serverState,
  );
}
