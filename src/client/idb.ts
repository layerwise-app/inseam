/** A small promise wrapper over the browser's own database. */
let opening: Promise<IDBDatabase> | null = null;
export function openDb(): Promise<IDBDatabase> {
  opening ??= new Promise<IDBDatabase>((resolve, reject) => {
    const request = indexedDB.open('inseam', 1);
    request.onupgradeneeded = () => {
      request.result.createObjectStore('records');
      request.result.createObjectStore('outbox', { autoIncrement: true });
      request.result.createObjectStore('files');
    };
    request.onsuccess = () => {
      request.result.onversionchange = () => { request.result.close(); opening = null; };
      resolve(request.result);
    };
    request.onerror = () => reject(request.error);
  }).catch((e) => { opening = null; throw e; });
  return opening;
}

export const done = (tx: IDBTransaction) => new Promise<void>((resolve, reject) => {
  tx.oncomplete = () => resolve();
  tx.onerror = tx.onabort = () => reject(tx.error ?? new Error('Not saved'));
});
export const ask = <T>(r: IDBRequest<T>) => new Promise<T>((resolve, reject) => {
  r.onsuccess = () => resolve(r.result);
  r.onerror = () => reject(r.error);
});
/** All keys that start with `prefix`. */
export const under = (prefix: string) => IDBKeyRange.bound(prefix, `${prefix}\uffff`);
