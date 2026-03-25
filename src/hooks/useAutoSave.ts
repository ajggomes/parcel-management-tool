import { useEffect, useCallback, useRef } from 'react';

const STORAGE_PREFIX = 'parcel-splitting-tool-';
const DEBOUNCE_MS = 1000;

export interface AutoSaveData {
  originalLines: unknown;
  destParcels: unknown;
  nextParcelId: number;
  savedAt: string;
}

export function useAutoSave(
  fullParcelId: string,
  getData: () => { originalLines: unknown; destParcels: unknown; nextParcelId: number },
  isActive: boolean
) {
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const save = useCallback(() => {
    if (!isActive || !fullParcelId) return;
    const data = getData();
    const saveData: AutoSaveData = {
      ...data,
      savedAt: new Date().toISOString(),
    };
    try {
      localStorage.setItem(STORAGE_PREFIX + fullParcelId, JSON.stringify(saveData));
    } catch {
      // localStorage full or unavailable — silently fail
    }
  }, [fullParcelId, getData, isActive]);

  useEffect(() => {
    if (!isActive) return;
    if (timerRef.current) clearTimeout(timerRef.current);
    timerRef.current = setTimeout(save, DEBOUNCE_MS);
    return () => {
      if (timerRef.current) clearTimeout(timerRef.current);
    };
  }, [save, isActive]);

  return {
    save,
    clear: useCallback(() => {
      localStorage.removeItem(STORAGE_PREFIX + fullParcelId);
    }, [fullParcelId]),
  };
}

export function getSavedState(fullParcelId: string): AutoSaveData | null {
  try {
    const raw = localStorage.getItem(STORAGE_PREFIX + fullParcelId);
    if (!raw) return null;
    return JSON.parse(raw) as AutoSaveData;
  } catch {
    return null;
  }
}
