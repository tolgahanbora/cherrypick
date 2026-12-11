"use strict";

const CherryStorage = (() => {
  const DB_NAME = "cherrypick";
  const DB_VERSION = 1;
  const META = "meta";
  const BLOBS = "blobs";
  const BOARD_KEY = "board";

  function open() {
    return new Promise((resolve, reject) => {
      const req = indexedDB.open(DB_NAME, DB_VERSION);
      req.onerror = () => reject(req.error || new Error("Storage unavailable."));
      req.onupgradeneeded = () => {
        const db = req.result;
        if (!db.objectStoreNames.contains(META))
          db.createObjectStore(META);
        if (!db.objectStoreNames.contains(BLOBS))
          db.createObjectStore(BLOBS);
      };
      req.onsuccess = () => resolve(req.result);
    });
  }

  function txDone(tx) {
    return new Promise((resolve, reject) => {
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error || new Error("Storage write failed."));
      tx.onabort = () => reject(tx.error || new Error("Storage write aborted."));
    });
  }

  async function load() {
    const db = await open();
    const meta = await new Promise((resolve, reject) => {
      const req = db.transaction(META, "readonly").objectStore(META).get(BOARD_KEY);
      req.onsuccess = () => resolve(req.result || null);
      req.onerror = () => reject(req.error);
    });
    db.close();
    if (!meta || meta.v !== 1) return null;
    return meta;
  }

  async function readBlob(db, key) {
    return new Promise((resolve, reject) => {
      const req = db.transaction(BLOBS, "readonly").objectStore(BLOBS).get(key);
      req.onsuccess = () => resolve(req.result || null);
      req.onerror = () => reject(req.error);
    });
  }

  async function loadWithBlobs(meta) {
    const db = await open();
    const blobs = new Map();
    for (const source of meta.sources) {
      const blob = await readBlob(db, source.key);
      if (!blob) {
        db.close();
        return null;
      }
      blobs.set(source.key, blob);
    }
    db.close();
    return blobs;
  }

  async function saveMeta(meta) {
    const db = await open();
    const tx = db.transaction(META, "readwrite");
    tx.objectStore(META).put(meta, BOARD_KEY);
    await txDone(tx);
    db.close();
  }

  async function save(meta, blobWrites = {}, blobDeletes = []) {
    const db = await open();
    const tx = db.transaction([META, BLOBS], "readwrite");
    const blobs = tx.objectStore(BLOBS);
    for (const key of blobDeletes) blobs.delete(key);
    for (const [key, blob] of Object.entries(blobWrites)) blobs.put(blob, key);
    tx.objectStore(META).put(meta, BOARD_KEY);
    await txDone(tx);
    db.close();
  }

  async function clear() {
    const db = await open();
    const tx = db.transaction([META, BLOBS], "readwrite");
    tx.objectStore(META).delete(BOARD_KEY);
    tx.objectStore(BLOBS).clear();
    await txDone(tx);
    db.close();
  }

  return { load, loadWithBlobs, saveMeta, save, clear };
})();