import { STORAGE_LIMIT_MB, type Workspace } from "./types";

const DATABASE_NAME = "jani-os-workbench";
const DATABASE_VERSION = 1;
const STORE_NAME = "state";
const WORKSPACE_KEY = "workspace";

function getIndexedDb(): IDBFactory {
  const indexedDb = (globalThis as typeof globalThis & { indexedDB?: IDBFactory }).indexedDB;
  if (!indexedDb) {
    throw new Error("JANI//OS needs IndexedDB to save this workspace, but this browser does not provide it.");
  }
  return indexedDb;
}

// A pending edit can start its transaction during pagehide without waiting for another database open.
let connection: Promise<IDBDatabase> | undefined;

function openDatabase(): Promise<IDBDatabase> {
  connection ??= connect().catch(error => {
    connection = undefined;
    throw error;
  });
  return connection;
}

function connect(): Promise<IDBDatabase> {
  let indexedDb: IDBFactory;
  try {
    indexedDb = getIndexedDb();
  } catch (error) {
    return Promise.reject(error);
  }

  return new Promise((resolve, reject) => {
    let settled = false;
    const request = indexedDb.open(DATABASE_NAME, DATABASE_VERSION);
    const fail = (message: string, cause?: unknown) => {
      if (settled) return;
      settled = true;
      reject(new Error(message, cause instanceof Error ? { cause } : undefined));
    };

    request.onupgradeneeded = () => {
      const database = request.result;
      if (!database.objectStoreNames.contains(STORE_NAME)) database.createObjectStore(STORE_NAME);
    };
    request.onblocked = () =>
      fail("JANI//OS could not open its workspace database because another tab is blocking the upgrade. Close other JANI//OS tabs and try again.");
    request.onerror = () => fail("JANI//OS could not open its workspace database.", request.error);
    request.onsuccess = () => {
      if (settled) {
        request.result.close();
        return;
      }
      settled = true;
      const database = request.result;
      const release = () => {
        database.onclose = null;
        database.onversionchange = null;
        connection = undefined;
        database.close();
      };
      database.onversionchange = release;
      database.onclose = release;
      resolve(database);
    };
  });
}

function isWorkspace(value: unknown): value is Workspace {
  if (!value || typeof value !== "object") return false;
  const workspace = value as Partial<Workspace>;
  return (workspace.files === undefined || (workspace.files !== null && typeof workspace.files === "object" && !Array.isArray(workspace.files) && Object.entries(workspace.files).every(([name, content]) => name.length > 4 && name.length <= 80 && name.endsWith(".txt") && typeof content === "string"))) && typeof workspace.note === "string" && (workspace.folderName === undefined || (typeof workspace.folderName === "string" && workspace.folderName.trim().length > 0 && workspace.folderName.length <= 80));
}

function serializedWorkspace(workspace: Workspace): string {
  if (!isWorkspace(workspace)) throw new Error("JANI//OS could not save the workspace because its contents are invalid.");
  // Build a fresh object so no unrelated data is persisted.
  const payload = JSON.stringify({ note: workspace.note, folderName: workspace.folderName, files: workspace.files });
  const bytes = new TextEncoder().encode(payload).byteLength;
  const budget = STORAGE_LIMIT_MB * 1_000_000;
  if (bytes > budget) {
    throw new Error(`This workspace is ${bytes.toLocaleString()} bytes, which exceeds its ${STORAGE_LIMIT_MB} MB local storage limit.`);
  }
  return payload;
}

/** Read the workspace, or replace it with the supplied text. Resolve only after the transaction commits. */
async function workspaceTransaction(payload?: string): Promise<unknown> {
  const database = await openDatabase();
  const reading = payload === undefined;
  const failure = reading ? "JANI//OS could not read the saved workspace" : "JANI//OS could not save the workspace";
  return new Promise((resolve, reject) => {
    let value: unknown;
    try {
      const transaction = database.transaction(STORE_NAME, reading ? "readonly" : "readwrite");
      transaction.onerror = () => reject(new Error(failure + ".", { cause: transaction.error }));
      transaction.onabort = () => reject(new Error(failure + " because the transaction was aborted.", { cause: transaction.error }));
      transaction.oncomplete = () => resolve(value);
      const store = transaction.objectStore(STORE_NAME);
      if (reading) {
        const request = store.get(WORKSPACE_KEY);
        request.onsuccess = () => { value = request.result; };
      } else {
        store.put(payload, WORKSPACE_KEY);
        transaction.commit?.();
      }
    } catch (error) {
      reject(new Error(failure + ".", { cause: error }));
    }
  });
}

export async function loadWorkspace(): Promise<Workspace | null> {
  const value = await workspaceTransaction();
  if (typeof value !== "string") return null;
  try {
    const parsed: unknown = JSON.parse(value);
    return isWorkspace(parsed) ? parsed : null;
  } catch {
    return null;
  }
}

export async function saveWorkspace(workspace: Workspace): Promise<void> {
  await workspaceTransaction(serializedWorkspace(workspace));
}
