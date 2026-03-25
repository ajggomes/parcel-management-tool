import { useState, useCallback } from 'react';

export interface UseMultiSelectReturn {
  selectedIds: Set<number>;
  lastSelectedId: number | null;
  selectMode: boolean;
  handleClick: (id: number, event: React.MouseEvent, sortedIds: number[]) => void;
  selectAll: (ids: number[]) => void;
  clearSelection: () => void;
  toggleSelectMode: () => void;
  isSelected: (id: number) => boolean;
}

export function useMultiSelect(): UseMultiSelectReturn {
  const [selectedIds, setSelectedIds] = useState<Set<number>>(new Set());
  const [lastSelectedId, setLastSelectedId] = useState<number | null>(null);
  const [selectMode, setSelectMode] = useState(false);

  const handleClick = useCallback(
    (id: number, event: React.MouseEvent, sortedIds: number[]) => {
      if (selectMode || event.ctrlKey || event.metaKey) {
        // Toggle selection
        setSelectedIds((prev) => {
          const next = new Set(prev);
          if (next.has(id)) {
            next.delete(id);
          } else {
            next.add(id);
          }
          return next;
        });
        setLastSelectedId(id);
      } else if (event.shiftKey && lastSelectedId !== null) {
        // Range selection
        const startIdx = sortedIds.indexOf(lastSelectedId);
        const endIdx = sortedIds.indexOf(id);
        if (startIdx !== -1 && endIdx !== -1) {
          const [from, to] = [Math.min(startIdx, endIdx), Math.max(startIdx, endIdx)];
          const rangeIds = sortedIds.slice(from, to + 1);
          setSelectedIds(new Set(rangeIds));
        }
      } else {
        // Single select
        setSelectedIds(new Set([id]));
        setLastSelectedId(id);
      }
    },
    [lastSelectedId, selectMode]
  );

  const selectAll = useCallback((ids: number[]) => {
    setSelectedIds(new Set(ids));
  }, []);

  const clearSelection = useCallback(() => {
    setSelectedIds(new Set());
    setLastSelectedId(null);
  }, []);

  const toggleSelectMode = useCallback(() => {
    setSelectMode((prev) => !prev);
  }, []);

  const isSelected = useCallback(
    (id: number) => selectedIds.has(id),
    [selectedIds]
  );

  return {
    selectedIds,
    lastSelectedId,
    selectMode,
    handleClick,
    selectAll,
    clearSelection,
    toggleSelectMode,
    isSelected,
  };
}
