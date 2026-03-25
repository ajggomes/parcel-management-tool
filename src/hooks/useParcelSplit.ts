import { useState, useMemo, useCallback, useRef } from 'react';
import type { OriginalLine, DestinationLine, DestinationParcel } from '../utils/types';
import { validateSplit, type ValidationResult } from '../utils/validation';

export interface UseParcelSplitReturn {
  originalLines: OriginalLine[];
  destParcels: DestinationParcel[];
  nextParcelId: number;
  canConclude: boolean;
  validationResult: ValidationResult;
  totalRemaining: number;
  distributionProgress: number;
  createParcelWithLine: (lineId: number, qty: number) => number;
  moveLinesToParcel: (lineId: number, destParcelId: number, qty: number) => void;
  moveLinesBetweenParcels: (lineId: number, sourceParcelId: number, destParcelId: number) => void;
  moveDestLineToNewParcel: (lineId: number, sourceParcelId: number, qty: number) => void;
  removeLineFromDestination: (parcelId: number, lineId: number) => void;
  setOriginalLines: React.Dispatch<React.SetStateAction<OriginalLine[]>>;
  setDestParcels: React.Dispatch<React.SetStateAction<DestinationParcel[]>>;
  getSnapshot: () => SplitSnapshot;
  restoreSnapshot: (snapshot: SplitSnapshot) => void;
}

export interface SplitSnapshot {
  originalLines: OriginalLine[];
  destParcels: DestinationParcel[];
  nextParcelId: number;
}

export function useParcelSplit(initialLines: OriginalLine[]): UseParcelSplitReturn {
  const [originalLines, setOriginalLines] = useState<OriginalLine[]>(initialLines);
  const [destParcels, setDestParcels] = useState<DestinationParcel[]>([]);
  const [nextParcelId, setNextParcelId] = useState(1);

  // Refs so callbacks can read latest state without being in their dep arrays
  const originalLinesRef = useRef(originalLines);
  originalLinesRef.current = originalLines;
  const destParcelsRef = useRef(destParcels);
  destParcelsRef.current = destParcels;
  const nextParcelIdRef = useRef(nextParcelId);
  nextParcelIdRef.current = nextParcelId;

  const validationResult = useMemo(
    () => validateSplit(originalLines, destParcels),
    [originalLines, destParcels]
  );

  const canConclude = validationResult.isValid;

  const totalRemaining = useMemo(
    () => originalLines.reduce((sum, l) => sum + l.qtyRemaining, 0),
    [originalLines]
  );

  const totalQuantity = useMemo(
    () => originalLines.reduce((sum, l) => sum + l.qtyTotal, 0),
    [originalLines]
  );

  const distributionProgress = useMemo(
    () => (totalQuantity === 0 ? 0 : ((totalQuantity - totalRemaining) / totalQuantity) * 100),
    [totalQuantity, totalRemaining]
  );

  const getSnapshot = useCallback((): SplitSnapshot => ({
    originalLines: originalLines.map((l) => ({ ...l })),
    destParcels: destParcels.map((p) => ({ ...p, lines: p.lines.map((l) => ({ ...l })) })),
    nextParcelId,
  }), [originalLines, destParcels, nextParcelId]);

  const restoreSnapshot = useCallback((snapshot: SplitSnapshot) => {
    setOriginalLines(snapshot.originalLines);
    setDestParcels(snapshot.destParcels);
    setNextParcelId(snapshot.nextParcelId);
  }, []);

  const createParcelWithLine = useCallback(
    (lineId: number, qty: number): number => {
      const newId = nextParcelIdRef.current;
      setNextParcelId((prev) => prev + 1);

      const line = originalLinesRef.current.find((l) => l.id === lineId);
      if (!line || line.qtyRemaining < qty) return newId;

      const newDestLine: DestinationLine = {
        id: line.id,
        ean: line.ean,
        description: line.description,
        quantity: qty,
        orderLineIdentifier: line.orderLineIdentifier,
        orderPreparationLineIdentifier: line.orderPreparationLineIdentifier,
        storageAreaType: line.storageAreaType,
        originCountryIso2Code: line.originCountryIso2Code,
        packageID: line.packageID,
      };

      setOriginalLines((prev) =>
        prev.map((l) =>
          l.id === lineId ? { ...l, qtyRemaining: l.qtyRemaining - qty } : l
        )
      );

      setDestParcels((prevParcels) => [
        ...prevParcels,
        { id: newId, lines: [newDestLine] },
      ]);

      return newId;
    },
    []
  );

  const moveLinesToParcel = useCallback(
    (lineId: number, destParcelId: number, qty: number) => {
      const line = originalLinesRef.current.find((l) => l.id === lineId);
      if (!line || line.qtyRemaining < qty) return;

      setOriginalLines((prev) =>
        prev.map((l) =>
          l.id === lineId ? { ...l, qtyRemaining: l.qtyRemaining - qty } : l
        )
      );

      setDestParcels((prevParcels) =>
        prevParcels.map((p) => {
          if (p.id !== destParcelId) return p;
          const existingLine = p.lines.find((l) => l.id === lineId);
          if (existingLine) {
            return {
              ...p,
              lines: p.lines.map((l) =>
                l.id === lineId ? { ...l, quantity: l.quantity + qty } : l
              ),
            };
          }
          return {
            ...p,
            lines: [
              ...p.lines,
              {
                id: line.id,
                ean: line.ean,
                description: line.description,
                quantity: qty,
                orderLineIdentifier: line.orderLineIdentifier,
                orderPreparationLineIdentifier: line.orderPreparationLineIdentifier,
                storageAreaType: line.storageAreaType,
                originCountryIso2Code: line.originCountryIso2Code,
                packageID: line.packageID,
              },
            ],
          };
        })
      );
    },
    []
  );

  const moveLinesBetweenParcels = useCallback(
    (lineId: number, sourceParcelId: number, destParcelId: number) => {
      setDestParcels((prev) => {
        const sourceParcel = prev.find((p) => p.id === sourceParcelId);
        if (!sourceParcel) return prev;

        const lineToMove = sourceParcel.lines.find((l) => l.id === lineId);
        if (!lineToMove) return prev;

        let updated = prev.map((p) => {
          if (p.id === sourceParcelId) {
            return { ...p, lines: p.lines.filter((l) => l.id !== lineId) };
          }
          if (p.id === destParcelId) {
            const existing = p.lines.find((l) => l.id === lineId);
            if (existing) {
              return {
                ...p,
                lines: p.lines.map((l) =>
                  l.id === lineId
                    ? { ...l, quantity: l.quantity + lineToMove.quantity }
                    : l
                ),
              };
            }
            return { ...p, lines: [...p.lines, { ...lineToMove }] };
          }
          return p;
        });

        // Auto-destroy empty parcels
        updated = updated.filter((p) => p.lines.length > 0);
        return updated;
      });
    },
    []
  );

  const moveDestLineToNewParcel = useCallback(
    (lineId: number, sourceParcelId: number, qty: number) => {
      const newId = nextParcelIdRef.current;
      setNextParcelId((prev) => prev + 1);

      setDestParcels((prev) => {
        const sourceParcel = prev.find((p) => p.id === sourceParcelId);
        if (!sourceParcel) return prev;
        const lineToMove = sourceParcel.lines.find((l) => l.id === lineId);
        if (!lineToMove) return prev;

        const newDestLine: DestinationLine = { ...lineToMove, quantity: qty };

        let updated = prev.map((p) =>
          p.id === sourceParcelId
            ? { ...p, lines: p.lines.filter((l) => l.id !== lineId) }
            : p
        );
        updated = updated.filter((p) => p.lines.length > 0);
        return [...updated, { id: newId, lines: [newDestLine] }];
      });
    },
    []
  );

  const removeLineFromDestination = useCallback(
    (parcelId: number, lineId: number) => {
      const parcel = destParcelsRef.current.find((p) => p.id === parcelId);
      if (!parcel) return;

      const lineToRemove = parcel.lines.find((l) => l.id === lineId);
      if (!lineToRemove) return;

      const qtyToReturn = lineToRemove.quantity;

      setOriginalLines((prevLines) =>
        prevLines.map((l) =>
          l.id === lineId
            ? { ...l, qtyRemaining: l.qtyRemaining + qtyToReturn }
            : l
        )
      );

      setDestParcels((prev) => {
        const updated = prev.map((p) =>
          p.id === parcelId
            ? { ...p, lines: p.lines.filter((l) => l.id !== lineId) }
            : p
        );
        // Auto-destroy empty parcels
        return updated.filter((p) => p.lines.length > 0);
      });
    },
    []
  );

  return {
    originalLines,
    destParcels,
    nextParcelId,
    canConclude,
    validationResult,
    totalRemaining,
    distributionProgress,
    createParcelWithLine,
    moveLinesToParcel,
    moveLinesBetweenParcels,
    moveDestLineToNewParcel,
    removeLineFromDestination,
    setOriginalLines,
    setDestParcels,
    getSnapshot,
    restoreSnapshot,
  };
}
