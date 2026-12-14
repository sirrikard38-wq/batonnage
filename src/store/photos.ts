// Fotografije etiketa: spremaju se odvojeno od recenzija (veće su), a recenzija pamti samo ID slike.
// Web: IndexedDB (veliki kapacitet), inače AsyncStorage. Ako trajno spremanje ne uspije, slika ostaje u memoriji do zatvaranja.
import AsyncStorage from '@react-native-async-storage/async-storage';
import { ImageManipulator, SaveFormat } from 'expo-image-manipulator';
import * as ImagePicker from 'expo-image-picker';
import { useEffect, useState } from 'react';
import { Platform } from 'react-native';
import { checkPhotoContent, ContentProblem, prepareContentCheck } from '../logic/photoContent';
import { uid } from '../logic/types';

const PREFIX = 'batonnage-photo:';
const MAX_SIDE = 1000;
/** Za čitanje etikete: oštrija kopija (ne sprema se). */
const OCR_SIDE = 1600;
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

export type PhotoProblem = 'dark' | 'bright' | 'blurry';
export type PickResult = { id: string; saved: boolean; data: string; ocr?: string } | { error: 'permission' | 'failed' | PhotoProblem | ContentProblem } | null;

/**
 * Brza provjera kvalitete slike na samom uređaju (besplatno, bez slanja slike):
 * pretamna, presvijetla ili mutna slika se ne prihvaća. Na webu; drugdje se ne provjerava.
 * Mjeri se prosječna svjetlina i oštrina (varijanca Laplaceova operatora) na umanjenoj slici, širine 400 px.
 */
export async function checkPhotoQuality(dataUrl: string): Promise<PhotoProblem | null> {
  if (Platform.OS !== 'web' || typeof document === 'undefined') return null;
  try {
    const img = await new Promise<HTMLImageElement>((ok, bad) => {
      const i = new Image();
      i.onload = () => ok(i);
      i.onerror = bad;
      i.src = dataUrl;
    });
    // mala slika se ne povećava (povećana bi izgledala mutno)
    const W = Math.max(1, Math.min(400, img.width));
    const H = Math.max(1, Math.round((img.height / img.width) * W));
    const c = document.createElement('canvas');
    c.width = W;
    c.height = H;
    const g = c.getContext('2d');
    if (!g) return null;
    g.drawImage(img, 0, 0, W, H);
    const d = g.getImageData(0, 0, W, H).data;
    const y = new Float32Array(W * H);
    let sum = 0;
    for (let i = 0; i < W * H; i++) {
      y[i] = 0.299 * d[i * 4] + 0.587 * d[i * 4 + 1] + 0.114 * d[i * 4 + 2];
      sum += y[i];
    }
    const bright = sum / (W * H);
    if (process.env.EXPO_PUBLIC_STRESS === '1') (window as unknown as Record<string, unknown>).__btQ = { bright };
    if (bright < 28) return 'dark';
    if (bright > 225) return 'bright';
    let m = 0;
    let m2 = 0;
    let n = 0;
    for (let r = 1; r < H - 1; r++) {
      for (let x = 1; x < W - 1; x++) {
        const i = r * W + x;
        const l = 4 * y[i] - y[i - 1] - y[i + 1] - y[i - W] - y[i + W];
        m += l;
        m2 += l * l;
        n++;
      }
    }
    const mean = m / n;
    if (process.env.EXPO_PUBLIC_STRESS === '1') (window as unknown as Record<string, unknown>).__btQ = { bright, lap: m2 / n - mean * mean, src: img.width + 'x' + img.height };
    // oštrina se mjeri samo kad slika ima dovoljno detalja (uska sitna slika nema ih dovoljno za pouzdanu ocjenu)
    if (W >= 200 && m2 / n - mean * mean < 25) return 'blurry';
    return null;
  } catch {
    return null;
  }
}

/** Slikaj etiketu (kamera) ili je odaberi iz galerije; slika se smanji i spremi. */
export async function takeLabelPhoto(source: 'camera' | 'library', onChecking?: () => void): Promise<PickResult> {
  // modeli za provjeru sadržaja kreću se učitavati odmah, dok korisnik bira ili slika
  void prepareContentCheck();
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
    // pretamna, presvijetla ili mutna slika se ne sprema – korisnik dobije razlog i slika ponovno
    const problem = await checkPhotoQuality(data);
    if (problem) return { error: problem };
    // na slici mora biti boca vina; neprimjeren sadržaj se odbija
    onChecking?.();
    const content = await checkPhotoContent(data);
    if (content) return { error: content };
    const id = 'ph-' + uid();
    cache.set(id, data);
    const saved = await put(id, data);
    notify();
    // oštrija kopija samo za čitanje etikete (sitna slova na etiketi trebaju više piksela i manje sažimanja)
    let ocr: string | undefined;
    try {
      const big = ImageManipulator.manipulate(a.uri);
      if (a.width > OCR_SIDE || a.height > OCR_SIDE) big.resize(a.width >= a.height ? { width: OCR_SIDE } : { height: OCR_SIDE });
      const o = await (await big.renderAsync()).saveAsync({ format: SaveFormat.JPEG, compress: 0.9, base64: true });
      if (o.base64) ocr = o.base64.startsWith('data:') ? o.base64 : 'data:image/jpeg;base64,' + o.base64;
    } catch {
      ocr = undefined;
    }
    return { id, saved, data, ocr };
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
