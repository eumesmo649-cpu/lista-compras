// Armazenamento local (IndexedDB). Tudo é gravado no próprio aparelho, na hora.

export type SavedItem = { name: string; qty: string };
export type Item = SavedItem & { id: number };
export type Purchase = { id: number; date: number; items: SavedItem[] };

const DB_NAME = 'lista-compras';
const ITEMS = 'items'; // lista atual
const HISTORY = 'history'; // compras anteriores

let dbPromise: Promise<IDBDatabase> | null = null;

function openDb(): Promise<IDBDatabase> {
  if (!dbPromise) {
    dbPromise = new Promise((resolve, reject) => {
      const req = indexedDB.open(DB_NAME, 1);
      req.onupgradeneeded = () => {
        const db = req.result;
        if (!db.objectStoreNames.contains(ITEMS)) {
          db.createObjectStore(ITEMS, { keyPath: 'id', autoIncrement: true });
        }
        if (!db.objectStoreNames.contains(HISTORY)) {
          db.createObjectStore(HISTORY, { keyPath: 'id', autoIncrement: true });
        }
      };
      req.onsuccess = () => resolve(req.result);
      req.onerror = () => {
        dbPromise = null;
        reject(req.error);
      };
    });
  }
  return dbPromise;
}

function finished(tx: IDBTransaction): Promise<void> {
  return new Promise((resolve, reject) => {
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error);
    tx.onabort = () => reject(tx.error);
  });
}

function result<T>(req: IDBRequest<T>): Promise<T> {
  return new Promise((resolve, reject) => {
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
}

/** Produtos da lista atual, na ordem em que foram digitados. */
export async function loadItems(): Promise<Item[]> {
  const db = await openDb();
  const tx = db.transaction(ITEMS, 'readonly');
  return result(tx.objectStore(ITEMS).getAll() as IDBRequest<Item[]>);
}

export async function addItem(name: string, qty: string): Promise<Item> {
  const db = await openDb();
  const tx = db.transaction(ITEMS, 'readwrite');
  const key = await result(tx.objectStore(ITEMS).add({ name, qty }));
  await finished(tx);
  return { id: key as number, name, qty };
}

export async function updateItem(item: Item): Promise<void> {
  const db = await openDb();
  const tx = db.transaction(ITEMS, 'readwrite');
  tx.objectStore(ITEMS).put(item);
  await finished(tx);
}

export async function deleteItem(id: number): Promise<void> {
  const db = await openDb();
  const tx = db.transaction(ITEMS, 'readwrite');
  tx.objectStore(ITEMS).delete(id);
  await finished(tx);
}

/**
 * Guarda a lista atual no histórico e limpa a lista, tudo numa única operação
 * (ou faz tudo, ou não faz nada — nunca perde a lista pela metade).
 */
export async function startNewPurchase(): Promise<void> {
  const db = await openDb();
  const tx = db.transaction([ITEMS, HISTORY], 'readwrite');
  const items = tx.objectStore(ITEMS);
  const history = tx.objectStore(HISTORY);
  const all = items.getAll() as IDBRequest<Item[]>;
  all.onsuccess = () => {
    if (all.result.length > 0) {
      history.add({
        date: Date.now(),
        items: all.result.map(({ name, qty }) => ({ name, qty })),
      });
    }
    items.clear();
  };
  await finished(tx);
}

/** Compras anteriores, da mais recente para a mais antiga. */
export async function loadHistory(): Promise<Purchase[]> {
  const db = await openDb();
  const tx = db.transaction(HISTORY, 'readonly');
  const all = await result(tx.objectStore(HISTORY).getAll() as IDBRequest<Purchase[]>);
  return all.sort((a, b) => b.id - a.id);
}

export async function deletePurchase(id: number): Promise<void> {
  const db = await openDb();
  const tx = db.transaction(HISTORY, 'readwrite');
  tx.objectStore(HISTORY).delete(id);
  await finished(tx);
}
