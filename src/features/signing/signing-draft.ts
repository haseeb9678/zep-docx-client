import { createStore } from "zustand/vanilla";
import { GraphQLRequestError } from "@/lib/graphql-client";
import type { SigningField } from "./signing-service";
import { canFill, fieldError, initialDraft, toUpdate, type FieldDraft, type FieldUpdate, type SignatureAppearance } from "./signing-values";
import { saveRetryDelay, shouldRetrySave } from "@/lib/save-retry";

const DEBOUNCE_MS = 800;
const MAX_WAIT_MS = 3000;
type SaveStatus = "saved" | "unsaved" | "saving" | "retrying" | "error" | "offline" | "checking";

interface DraftState {
  values: Record<string, FieldDraft>;
  status: SaveStatus;
}

type Entry = { field: SigningField; draft: FieldDraft };
type Batch = { updates: FieldUpdate[]; entries: Entry[]; key: string };

export function createSigningDraft(fields: SigningField[], persist: (updates: FieldUpdate[], key: string) => Promise<void>) {
  const acknowledged = Object.fromEntries(fields.map((field) => [field.fieldId, initialDraft(field)]));
  const store = createStore<DraftState>(() => ({ values: { ...acknowledged }, status: "checking" }));
  const pending = new Map<string, Entry>();
  const objectUrls = new Set<string>();
  let batch: Batch | null = null;
  let request: Promise<void> | null = null;
  let timer: ReturnType<typeof setTimeout> | undefined;
  let firstEditAt = 0;
  let ready = false;
  let failure = false;

  const updateStatus = () => {
    if (!ready) return;
    const dirty = fields.some((field) => store.getState().values[field.fieldId] !== acknowledged[field.fieldId]);
    store.setState({ status: failure ? "error" : request ? "saving" : dirty ? "unsaved" : "saved" });
  };

  function schedule() {
    clearTimeout(timer);
    if (!ready || failure || !pending.size) return;
    firstEditAt ||= Date.now();
    timer = setTimeout(() => { void flush().catch(() => undefined); }, Math.min(DEBOUNCE_MS, Math.max(0, MAX_WAIT_MS - (Date.now() - firstEditAt))));
  }

  async function persistBatch(activeBatch: Batch): Promise<void> {
    let failureCount = 0;
    while (true) {
      try {
        await persist(activeBatch.updates, activeBatch.key);
        return;
      } catch (error) {
        const requestError = error instanceof GraphQLRequestError ? error : null;
        if (!requestError || !shouldRetrySave(
          failureCount,
          ready,
          requestError.statusCode,
          requestError.errors.length > 0,
        )) throw error;
        store.setState({ status: "retrying" });
        await new Promise<void>((resolve) => setTimeout(resolve, saveRetryDelay(failureCount)));
        if (!ready) throw error;
        failureCount += 1;
      }
    }
  }

  function flush(retry = false): Promise<void> {
    clearTimeout(timer);
    if (request) return request;
    if (!ready) return Promise.reject(new Error("The signing session is reconnecting."));
    if (failure && !retry) return Promise.reject(new Error("Retry the saved batch before continuing."));
    if (!batch && !pending.size) return Promise.resolve();
    if (retry) store.setState({ status: "retrying" });
    else store.setState({ status: "saving" });

    request = (async () => {
      while (ready && (batch || pending.size)) {
        if (!batch) {
          const entries = [...pending.values()].slice(0, 500);
          entries.forEach(({ field }) => pending.delete(field.fieldId));
          firstEditAt = pending.size ? Date.now() : 0;
          batch = { entries, updates: entries.map(({ field, draft }) => toUpdate(field, draft)), key: crypto.randomUUID() };
        }
        await persistBatch(batch);
        for (const { field, draft } of batch.entries) acknowledged[field.fieldId] = draft;
        batch = null;
        failure = false;
      }
      if (!ready) throw new Error("The signing session is reconnecting.");
    })().catch((error: unknown) => {
      failure = true;
      throw error;
    }).finally(() => {
      request = null;
      updateStatus();
    });
    return request;
  }

  function change(field: SigningField, draft: FieldDraft, radioFields: SigningField[] = []) {
    if ((!ready && !draft.signature) || !canFill(field)) return;
    const current = store.getState().values;
    const candidates = [{ field, draft }];
    if (field.type === "RADIO") {
      for (const option of radioFields) {
        if (option.fieldId !== field.fieldId && canFill(option) && current[option.fieldId].input !== null) {
          candidates.push({ field: option, draft: { input: null } });
        }
      }
    }
    const next = { ...current };
    for (const entry of candidates) {
      const id = entry.field.fieldId;
      if (JSON.stringify(current[id]) === JSON.stringify(entry.draft)) continue;
      const onServer = batch?.entries.find((item) => item.field.fieldId === id)?.draft ?? acknowledged[id];
      const matchesServer = JSON.stringify(entry.draft) === JSON.stringify(onServer);
      next[id] = matchesServer ? onServer : entry.draft;
      pending.delete(id);
      if (!matchesServer && !fieldError(entry.field, entry.draft)) pending.set(id, entry);
    }
    store.setState({ values: next });
    updateStatus();
    schedule();
  }

  function setAvailability(available: boolean, offline = false, retry = false) {
    ready = available;
    clearTimeout(timer);
    if (!ready) store.setState({ status: offline ? "offline" : "checking" });
    else {
      if (!batch && !pending.size) failure = false;
      updateStatus();
      if (retry && (batch || pending.size)) void flush(true).catch(() => undefined);
      else schedule();
    }
  }

  function reconcile(nextFields: SigningField[]) {
    const current = store.getState().values;
    const next = { ...current };
    const uncertain = new Set(batch?.entries.map(({ field }) => field.fieldId));
    for (const field of nextFields) {
      const id = field.fieldId;
      if (!uncertain.has(id) && current[id] === acknowledged[id]) {
        const draft = initialDraft(field);
        acknowledged[id] = draft;
        next[id] = draft;
      }
    }
    store.setState({ values: next });
  }

  return {
    store, change, flush, setAvailability, reconcile,
    hasChanges: () => fields.some(({ fieldId }) => store.getState().values[fieldId] !== acknowledged[fieldId]),
    keepAppearance(artifactId: string, image: Blob, text?: string): SignatureAppearance {
      const previewUrl = URL.createObjectURL(image);
      objectUrls.add(previewUrl);
      return { artifactId, previewUrl, text };
    },
    dispose() {
      ready = false;
      clearTimeout(timer);
      objectUrls.forEach((url) => URL.revokeObjectURL(url));
      objectUrls.clear();
    },
  };
}

export type SigningDraft = ReturnType<typeof createSigningDraft>;
