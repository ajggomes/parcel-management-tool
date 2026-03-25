import { useState, useCallback } from 'react';

const MAX_HISTORY = 50;

export interface UseUndoRedoReturn<T> {
  pushSnapshot: (snapshot: T) => void;
  undo: (currentSnapshot: T) => T | null;
  redo: (currentSnapshot: T) => T | null;
  canUndo: boolean;
  canRedo: boolean;
}

export function useUndoRedo<T>(): UseUndoRedoReturn<T> {
  const [past, setPast] = useState<T[]>([]);
  const [future, setFuture] = useState<T[]>([]);

  const pushSnapshot = useCallback((snapshot: T) => {
    setPast((prev) => {
      const next = [...prev, snapshot];
      if (next.length > MAX_HISTORY) {
        next.shift();
      }
      return next;
    });
    setFuture([]);
  }, []);

  const undo = useCallback((currentSnapshot: T): T | null => {
    if (past.length === 0) return null;
    const previous = past[past.length - 1];
    setPast((prev) => prev.slice(0, -1));
    setFuture((prev) => [...prev, currentSnapshot]);
    return previous;
  }, [past]);

  const redo = useCallback((currentSnapshot: T): T | null => {
    if (future.length === 0) return null;
    const next = future[future.length - 1];
    setFuture((prev) => prev.slice(0, -1));
    setPast((prev) => [...prev, currentSnapshot]);
    return next;
  }, [future]);

  const canUndo = past.length > 0;
  const canRedo = future.length > 0;

  return { pushSnapshot, undo, redo, canUndo, canRedo };
}
