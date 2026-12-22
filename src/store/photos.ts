// Fotografije etiketa: spremaju se odvojeno od recenzija (veće su), a recenzija pamti samo ID slike.
// Web: IndexedDB (veliki kapacitet), inače AsyncStorage. Ako trajno spremanje ne uspije, slika ostaje u memoriji do zatvaranja.
import AsyncStorage from '@react-native-async-storage/async-storage';
import { ImageManipulator, SaveFormat } from 'expo-image-manipulator';
import * as ImagePicker from 'expo-image-picker';
import { useEffect, useState } from 'react';
import { Platform } from 'react-native';
import { isWineLabel, LabelInfo, readLabel } from '../logic/labelRead';
import { checkPhotoContent, ContentProblem } from '../logic/photoContent';
import { uid } from '../logic/types';
import { closeScan, openScan, scanShown, setScanBusy, useScan } from './scan';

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
type PickError = { error: 'permission' | 'failed' | PhotoProblem | ContentProblem };
export type ScanResult = { id: string; saved: boolean; info: LabelInfo } | PickError | null;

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

type Shrunk = { data: string; ocr?: string; pixels?: ImageData };

/**
 * Smanji fotografiju u pregledniku: jednim crtanjem odmah na malo platno. Fotografija iz mobitela ima 12–48 milijuna
 * točaka, pa bi svaka kopija u punoj veličini uzela 50–190 MB – zato se puna veličina nikad ne kopira.
 */
async function shrinkWeb(uri: string): Promise<Shrunk> {
  const img = new Image();
  const big = document.createElement('canvas');
  const small = document.createElement('canvas');
  try {
    await new Promise((ok, bad) => {
      img.onload = ok;
      img.onerror = bad;
      img.src = uri;
    });
    const draw = (c: HTMLCanvasElement, from: HTMLImageElement | HTMLCanvasElement, fw: number, fh: number, side: number) => {
      const k = Math.min(1, side / Math.max(fw, fh));
      c.width = Math.max(1, Math.round(fw * k));
      c.height = Math.max(1, Math.round(fh * k));
      const g = c.getContext('2d', { willReadFrequently: true });
      if (!g) throw new Error('canvas');
      g.imageSmoothingQuality = 'high';
      g.drawImage(from, 0, 0, c.width, c.height);
      return g;
    };
    draw(big, img, img.naturalWidth, img.naturalHeight, OCR_SIDE);
    const g = draw(small, big, big.width, big.height, MAX_SIDE);
    return { data: small.toDataURL('image/jpeg', 0.62), ocr: big.toDataURL('image/jpeg', 0.9), pixels: g.getImageData(0, 0, small.width, small.height) };
  } finally {
    // memorija se vraća odmah, ne tek kad je preglednik počisti
    img.removeAttribute('src');
    big.width = big.height = small.width = small.height = 0;
    URL.revokeObjectURL(uri);
  }
}

async function shrinkNative(a: ImagePicker.ImagePickerAsset): Promise<Shrunk | null> {
  const make = async (side: number, compress: number) => {
    const ctx = ImageManipulator.manipulate(a.uri);
    if (a.width > side || a.height > side) ctx.resize(a.width >= a.height ? { width: side } : { height: side });
    const out = await (await ctx.renderAsync()).saveAsync({ format: SaveFormat.JPEG, compress, base64: true });
    return out.base64 ? 'data:image/jpeg;base64,' + out.base64 : undefined;
  };
  const data = await make(MAX_SIDE, 0.62);
  if (!data) return null;
  // oštrija kopija samo za čitanje etikete (sitna slova na etiketi trebaju više piksela i manje sažimanja)
  return { data, ocr: await make(OCR_SIDE, 0.9).catch(() => undefined) };
}

// što je pročitano s koje fotografije (analiza koja se otvori nakon skeniranja ne čita istu etiketu ponovno)
const labels = new Map<string, LabelInfo>();
/** Podaci s etikete na spremljenoj fotografiji: već pročitani ili se pročitaju sada. */
export async function labelOf(id: string, data: string): Promise<LabelInfo> {
  return labels.get(id) || readLabel(data);
}

/**
 * Slikaj etiketu (kamera) ili je odaberi iz galerije; slika se smanji, provjeri, pročita i spremi. Dok traje obrada,
 * preko zaslona je prozor s animacijom (ScanPopup); ugasi se nakon što pozivatelj otvori ono što slijedi.
 */
export async function scanLabel(source: 'camera' | 'library'): Promise<ScanResult> {
  setScanBusy(true);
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
    openScan();
    const s = Platform.OS === 'web' ? await shrinkWeb(res.assets[0].uri) : await shrinkNative(res.assets[0]);
    if (!s) return { error: 'failed' };
    useScan.setState({ photo: s.data });
    // pretamna, presvijetla ili mutna slika se ne sprema – korisnik dobije razlog i slika ponovno
    const problem = await checkPhotoQuality(s.data);
    if (problem) return { error: problem };
    // na slici mora biti boca vina; neprimjeren sadržaj se odbija
    const content = s.pixels ? await checkPhotoContent(s.pixels) : null;
    if (content === 'nsfw') return { error: content };
    useScan.setState({ step: 'read' });
    const info = await readLabel(s.ocr || s.data);
    // krupni plan etikete: boca se ne vidi, ali tekst govori da je to vino
    if (content && !isWineLabel(info)) return { error: content };
    const id = 'ph-' + uid();
    cache.set(id, s.data);
    labels.set(id, info);
    const saved = await put(id, s.data);
    notify();
    return { id, saved, info };
  } catch {
    return { error: 'failed' };
  } finally {
    await scanShown();
    setScanBusy(false);
    closeScan();
  }
}

/** Briše sliku (npr. kad se recenzija obriše ili slika zamijeni). */
export async function deletePhoto(id?: string | null): Promise<void> {
  if (!id) return;
  cache.delete(id);
  labels.delete(id);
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
