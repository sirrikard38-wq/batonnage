// Fotografije etiketa: spremaju se odvojeno od recenzija (veće su), a recenzija pamti samo ID slike.
// Web: IndexedDB (veliki kapacitet), inače AsyncStorage. Ako trajno spremanje ne uspije, slika ostaje u memoriji do zatvaranja.
import AsyncStorage from '@react-native-async-storage/async-storage';
import { ImageManipulator, SaveFormat } from 'expo-image-manipulator';
import * as ImagePicker from 'expo-image-picker';
import { useEffect, useState } from 'react';
import { Platform } from 'react-native';
import { uid } from '../logic/types';

const PREFIX = 'batonnage-photo:';
const MAX_SIDE = 1000;
const cache = new Map<string, string>();
const listeners = new Set<() => void>();
const notify = () => listeners.forEach((f) => f());

// ---------- trajno spremište ----------
let dbPromise: Promise<IDBDatabase | null> | null = null;
function idb(): Promise<IDBDatabase | null> {
  if (Platform.OS !== 'web') return Promise.resolve(null);
  if (!dbPromise) {
    dbPromise = new Promise((resolve) => {
      try {
        if (typeof indexedDB === 'undefined') return resolve(null);
        const req = indexedDB.open('batonnage-photos', 1);
        req.onupgradeneeded = () => req.result.createObjectStore('photos');
        req.onsuccess = () => resolve(req.result);
        req.onerror = () => resolve(null);
        req.onblocked = () => resolve(null);
      } catch {
        resolve(null);
      }
    });
  }
  return dbPromise;
}

function tx<T>(db: IDBDatabase, mode: IDBTransactionMode, run: (s: IDBObjectStore) => IDBRequest<T>): Promise<T> {
  return new Promise((resolve, reject) => {
    try {
      const t = db.transaction('photos', mode);
      const req = run(t.objectStore('photos'));
      t.oncomplete = () => resolve(req.result);
      t.onerror = () => reject(t.error);
      t.onabort = () => reject(t.error);
    } catch (e) {
      reject(e);
    }
  });
}

async function put(id: string, data: string): Promise<boolean> {
  try {
    const db = await idb();
    if (db) {
      await tx(db, 'readwrite', (s) => s.put(data, id));
      return true;
    }
    await AsyncStorage.setItem(PREFIX + id, data);
    return true;
  } catch {
    return false;
  }
}

async function get(id: string): Promise<string | null> {
  try {
    const db = await idb();
    if (db) return ((await tx(db, 'readonly', (s) => s.get(id))) as string | undefined) ?? null;
    return await AsyncStorage.getItem(PREFIX + id);
  } catch {
    return null;
  }
}

// ---------- javno sučelje ----------

export type PickResult = { id: string; saved: boolean } | { error: 'permission' | 'failed' } | null;

/** Slikaj etiketu (kamera) ili je odaberi iz galerije; slika se smanji i spremi. */
export async function takeLabelPhoto(source: 'camera' | 'library'): Promise<PickResult> {
  try {
    let res: ImagePicker.ImagePickerResult;
    if (source === 'camera') {
      // na webu se izbornik mora otvoriti odmah u dodiru (bez čekanja), dopuštenje tamo nije potrebno
      if (Platform.OS !== 'web') {
        const perm = await ImagePicker.requestCameraPermissionsAsync();
        if (!perm.granted) return { error: 'permission' };
      }
      res = await ImagePicker.launchCameraAsync({ mediaTypes: ['images'], cameraType: ImagePicker.CameraType.back, quality: 1 });
    } else {
      res = await ImagePicker.launchImageLibraryAsync({ mediaTypes: ['images'], quality: 1 });
    }
    if (res.canceled || !res.assets?.length) return null;
    const a = res.assets[0];
    const ctx = ImageManipulator.manipulate(a.uri);
    if (a.width > MAX_SIDE || a.height > MAX_SIDE) ctx.resize(a.width >= a.height ? { width: MAX_SIDE } : { height: MAX_SIDE });
    const img = await ctx.renderAsync();
    const out = await img.saveAsync({ format: SaveFormat.JPEG, compress: 0.62, base64: true });
    if (!out.base64) return { error: 'failed' };
    const data = out.base64.startsWith('data:') ? out.base64 : 'data:image/jpeg;base64,' + out.base64;
    const id = 'ph-' + uid();
    cache.set(id, data);
    const saved = await put(id, data);
    notify();
    return { id, saved };
  } catch {
    return { error: 'failed' };
  }
}

/** Briše sliku (npr. kad se recenzija obriše ili slika zamijeni). */
export async function deletePhoto(id?: string | null): Promise<void> {
  if (!id) return;
  cache.delete(id);
  notify();
  try {
    const db = await idb();
    if (db) await tx(db, 'readwrite', (s) => s.delete(id));
    else await AsyncStorage.removeItem(PREFIX + id);
  } catch {
    /* ništa */
  }
}

/** Briše sve slike (Obriši sve moje podatke). */
export async function deleteAllPhotos(): Promise<void> {
  cache.clear();
  notify();
  try {
    const db = await idb();
    if (db) {
      await tx(db, 'readwrite', (s) => s.clear());
      return;
    }
    const keys = (await AsyncStorage.getAllKeys()).filter((k) => k.startsWith(PREFIX));
    if (keys.length) await AsyncStorage.multiRemove(keys);
  } catch {
    /* ništa */
  }
}

/** Podatak slike (data URI) za prikaz; null dok se učitava ili ako je nema. */
export function usePhoto(id?: string | null): string | null {
  const [, bump] = useState(0);
  useEffect(() => {
    const f = () => bump((x) => x + 1);
    listeners.add(f);
    let live = true;
    if (id && !cache.has(id)) {
      get(id).then((d) => {
        if (d && live) {
          cache.set(id, d);
          notify();
        }
      });
    }
    return () => {
      live = false;
      listeners.delete(f);
    };
  }, [id]);
  return id ? cache.get(id) ?? null : null;
}
