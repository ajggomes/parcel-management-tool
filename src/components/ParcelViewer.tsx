import { useState, useCallback, useEffect, useRef } from 'react';
import {
  DndContext,
  DragOverlay,
  PointerSensor,
  TouchSensor,
  useSensor,
  useSensors,
  type DragEndEvent,
  type DragStartEvent,
} from '@dnd-kit/core';
import type { OriginalLine, ParcelMetadata } from '../utils/types';
import { useParcelSplit, type SplitSnapshot } from '../hooks/useParcelSplit';
import { useUndoRedo } from '../hooks/useUndoRedo';
import { useAutoSave } from '../hooks/useAutoSave';
import { useMultiSelect } from '../hooks/useMultiSelect';
import { buildOutputJson, submitSplitRequest } from '../utils/jsonSaver';
import OriginalParcelTable from './OriginalParcelTable';
import DestinationParcelCard from './DestinationParcelCard';
import NewParcelDropZone from './NewParcelDropZone';
import SplitModal from './SplitModal';
import SuccessModal from './SuccessModal';
import SummaryBar from './SummaryBar';
import styles from './ParcelViewer.module.css';

interface Props {
  initialLines: OriginalLine[];
  metadata: ParcelMetadata;
  fullParcelId: string;
  year: number;
  parcelNumber: number;
  onSplitFinished: () => void;
}

interface SplitModalState {
  lineId: number;
  ean: string;
  description: string;
  maxQty: number;
  destParcelId: number | 'new';
}

export default function ParcelViewer({
  initialLines,
  metadata,
  fullParcelId,
  year,
  parcelNumber,
  onSplitFinished,
}: Props) {
  const split = useParcelSplit(initialLines);
  const undoRedo = useUndoRedo<SplitSnapshot>();
  const multiSelect = useMultiSelect();

  const [splitModal, setSplitModal] = useState<SplitModalState | null>(null);
  const [showSuccess, setShowSuccess] = useState(false);
  const [error, setError] = useState('');
  const [activeDragId, setActiveDragId] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  // Auto-save
  useAutoSave(
    fullParcelId,
    useCallback(
      () => ({
        originalLines: split.originalLines,
        destParcels: split.destParcels,
        nextParcelId: split.nextParcelId,
      }),
      [split.originalLines, split.destParcels, split.nextParcelId]
    ),
    true
  );

  // DnD sensors
  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 8 } }),
    useSensor(TouchSensor, { activationConstraint: { delay: 200, tolerance: 5 } })
  );

  // Keyboard shortcuts
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (splitModal || showSuccess) return;

      if ((e.ctrlKey || e.metaKey) && e.key === 'z' && !e.shiftKey) {
        e.preventDefault();
        const snapshot = undoRedo.undo(getSnapshotRef.current());
        if (snapshot) split.restoreSnapshot(snapshot);
      }
      if ((e.ctrlKey || e.metaKey) && (e.key === 'y' || (e.key === 'z' && e.shiftKey))) {
        e.preventDefault();
        const snapshot = undoRedo.redo(getSnapshotRef.current());
        if (snapshot) split.restoreSnapshot(snapshot);
      }
      if ((e.ctrlKey || e.metaKey) && e.key === 'a') {
        e.preventDefault();
        const undistributed = split.originalLines
          .filter((l) => l.qtyRemaining > 0)
          .map((l) => l.id);
        multiSelect.selectAll(undistributed);
      }
      if (e.key === 'Escape') {
        multiSelect.clearSelection();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [splitModal, showSuccess, undoRedo, split, multiSelect]);

  // Keep a ref to getSnapshot so saveSnapshotAndExecute stays stable
  const getSnapshotRef = useRef(split.getSnapshot);
  getSnapshotRef.current = split.getSnapshot;

  const saveSnapshotAndExecute = useCallback(
    (fn: () => void) => {
      undoRedo.pushSnapshot(getSnapshotRef.current());
      fn();
    },
    [undoRedo]
  );

  // Drag handlers
  const handleDragStart = (event: DragStartEvent) => {
    setActiveDragId(String(event.active.id));
  };

  const handleDragEnd = (event: DragEndEvent) => {
    setActiveDragId(null);
    const { active, over } = event;
    if (!over) return;

    const dragData = active.data.current as {
      lineId: number;
      sourceType: 'original' | 'destination';
      sourceParcelId?: number;
    };
    const dropData = over.data.current as {
      parcelId?: number;
      type?: string;
    };

    if (!dragData) return;

    const isNewParcel = dropData?.type === 'new-parcel';
    const destParcelId = isNewParcel ? ('new' as const) : dropData?.parcelId;

    if (destParcelId === undefined) return;

    if (dragData.sourceType === 'original') {
      // Get all selected line IDs, or just the dragged one
      const lineIds =
        multiSelect.selectedIds.size > 0 && multiSelect.selectedIds.has(dragData.lineId)
          ? Array.from(multiSelect.selectedIds)
          : [dragData.lineId];

      if (lineIds.length === 1) {
        const line = split.originalLines.find((l) => l.id === lineIds[0]);
        if (!line || line.qtyRemaining <= 0) return;

        if (line.qtyRemaining > 1) {
          setSplitModal({
            lineId: line.id,
            ean: line.ean,
            description: line.description,
            maxQty: line.qtyRemaining,
            destParcelId,
          });
          return;
        }

        // qty === 1, move directly
        saveSnapshotAndExecute(() => {
          if (destParcelId === 'new') {
            split.createParcelWithLine(line.id, 1);
          } else {
            split.moveLinesToParcel(line.id, destParcelId, 1);
          }
        });
      } else {
        // Multi-select: move all full quantities
        saveSnapshotAndExecute(() => {
          let targetParcelId: number | undefined;

          for (const id of lineIds) {
            const line = split.originalLines.find((l) => l.id === id);
            if (!line || line.qtyRemaining <= 0) continue;

            if (destParcelId === 'new' && targetParcelId === undefined) {
              targetParcelId = split.createParcelWithLine(id, line.qtyRemaining);
            } else if (destParcelId === 'new' && targetParcelId !== undefined) {
              split.moveLinesToParcel(id, targetParcelId, line.qtyRemaining);
            } else {
              split.moveLinesToParcel(id, destParcelId as number, line.qtyRemaining);
            }
          }
        });
      }
      multiSelect.clearSelection();
    } else if (dragData.sourceType === 'destination' && dragData.sourceParcelId !== undefined) {
      if (isNewParcel) {
        // Move from destination to new parcel
        const sourceParcel = split.destParcels.find((p) => p.id === dragData.sourceParcelId);
        const line = sourceParcel?.lines.find((l) => l.id === dragData.lineId);
        if (!line) return;

        saveSnapshotAndExecute(() => {
          split.moveDestLineToNewParcel(dragData.lineId, dragData.sourceParcelId!, line.quantity);
        });
      } else if (dropData?.type === 'destination' && destParcelId !== dragData.sourceParcelId) {
        saveSnapshotAndExecute(() => {
          split.moveLinesBetweenParcels(
            dragData.lineId,
            dragData.sourceParcelId!,
            destParcelId as number
          );
        });
      }
    }
  };

  // Split modal handlers
  const handleSplitConfirm = (qty: number) => {
    if (!splitModal) return;
    saveSnapshotAndExecute(() => {
      if (splitModal.destParcelId === 'new') {
        split.createParcelWithLine(splitModal.lineId, qty);
      } else {
        split.moveLinesToParcel(splitModal.lineId, splitModal.destParcelId, qty);
      }
    });
    setSplitModal(null);
    multiSelect.clearSelection();
  };

  const handleSplitMoveAll = () => {
    if (!splitModal) return;
    saveSnapshotAndExecute(() => {
      if (splitModal.destParcelId === 'new') {
        split.createParcelWithLine(splitModal.lineId, splitModal.maxQty);
      } else {
        split.moveLinesToParcel(splitModal.lineId, splitModal.destParcelId, splitModal.maxQty);
      }
    });
    setSplitModal(null);
    multiSelect.clearSelection();
  };

  // Remove line from destination
  const handleRemoveLine = useCallback(
    (parcelId: number, lineId: number) => {
      saveSnapshotAndExecute(() => {
        split.removeLineFromDestination(parcelId, lineId);
      });
    },
    [saveSnapshotAndExecute, split]
  );

  // Inline quantity change
  const handleQuantityChange = useCallback(
    (parcelId: number, lineId: number, newQty: number, oldQty: number) => {
      const diff = newQty - oldQty;
      const origLine = split.originalLines.find((l) => l.id === lineId);
      if (!origLine) return;

      if (diff > 0 && diff > origLine.qtyRemaining) return;
      if (newQty <= 0) return;

      saveSnapshotAndExecute(() => {
        split.setOriginalLines((prev) =>
          prev.map((l) =>
            l.id === lineId ? { ...l, qtyRemaining: l.qtyRemaining - diff } : l
          )
        );
        split.setDestParcels((prev) =>
          prev.map((p) =>
            p.id === parcelId
              ? {
                  ...p,
                  lines: p.lines.map((l) =>
                    l.id === lineId ? { ...l, quantity: newQty } : l
                  ),
                }
              : p
          )
        );
      });
    },
    [saveSnapshotAndExecute, split]
  );

  // Conclude split
  const handleConclude = async () => {
    setError('');
    if (!split.canConclude) {
      setError('Split is not valid. Please distribute all quantities.');
      return;
    }

    setIsSubmitting(true);
    try {
      const outputData = buildOutputJson(split.destParcels, metadata);
      await submitSplitRequest(outputData);
      setShowSuccess(true);
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : 'Failed to submit split request.';
      setError(message);
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleSuccessClose = () => {
    setShowSuccess(false);
    onSplitFinished();
  };

  // Line click for selection
  const handleLineClick = useCallback(
    (id: number, event: React.MouseEvent) => {
      const sortedIds = split.originalLines
        .filter((l) => l.qtyRemaining > 0)
        .map((l) => l.id);
      multiSelect.handleClick(id, event, sortedIds);
    },
    [split.originalLines, multiSelect]
  );

  // Get active drag info for overlay
  const activeDragLine = activeDragId
    ? split.originalLines.find((l) => `original-${l.id}` === activeDragId)
    : null;

  const activeDragDestLine = (() => {
    if (!activeDragId || activeDragLine) return null;
    for (const parcel of split.destParcels) {
      const line = parcel.lines.find((l) => `dest-${parcel.id}-${l.id}` === activeDragId);
      if (line) return line;
    }
    return null;
  })();

  return (
    <DndContext
      sensors={sensors}
      onDragStart={handleDragStart}
      onDragEnd={handleDragEnd}
    >
      <div className={styles.container}>
        <div className={styles.header}>
          <h2 className={styles.title}>Parcel split</h2>
          <div className={styles.headerTop}>
            <div className={styles.headerLeft}>
              <div className={styles.lockedFields}>
                <div className={styles.lockedField}>
                  <span className={styles.lockedLabel}>Year</span>
                  <span className={`${styles.lockedValue} ${styles.lockedValueYear}`}>{year}</span>
                </div>
                <div className={styles.lockedField}>
                  <span className={styles.lockedLabel}>Parcel number</span>
                  <span className={`${styles.lockedValue} ${styles.lockedValueParcel}`}>{parcelNumber}</span>
                </div>
                <div className={styles.lockedField}>
                  <span className={styles.lockedLabel}>Order number</span>
                  <span className={`${styles.lockedValue} ${styles.lockedValueOrder}`}>{metadata.orderNumber}</span>
                </div>
                <div className={styles.lockedField}>
                  <span className={styles.lockedLabel}>Warehouse</span>
                  <span className={`${styles.lockedValue} ${styles.lockedValueWarehouse}`}>{metadata.senderWarehouseCode}</span>
                </div>
              </div>
            </div>
            <div className={styles.headerActions}>
              <button
                className={styles.resetBtn}
                onClick={() => {
                  saveSnapshotAndExecute(() => {
                    split.restoreSnapshot({
                      originalLines: initialLines.map((l) => ({ ...l })),
                      destParcels: [],
                      nextParcelId: 1,
                    });
                  });
                  multiSelect.clearSelection();
                }}
                disabled={split.destParcels.length === 0}
              >
                Reset
              </button>
              <button className={styles.backBtn} onClick={onSplitFinished}>
                Cancel
              </button>
            </div>
          </div>
        </div>

        {error && <div className={styles.error} role="alert">{error}</div>}

        <div className={styles.layout}>
          <div className={styles.originalCol}>
            <OriginalParcelTable
              lines={split.originalLines}
              selectedIds={multiSelect.selectedIds}
              onLineClick={handleLineClick}
            />
          </div>

          <div className={styles.destCol}>
            <h3 className={styles.destHeading}>Destination Parcels</h3>
            {split.destParcels.map((parcel, index) => (
              <DestinationParcelCard
                key={parcel.id}
                parcel={parcel}
                displayIndex={index + 1}
                onRemoveLine={handleRemoveLine}
                onQuantityChange={handleQuantityChange}
              />
            ))}
            <NewParcelDropZone />
          </div>
        </div>

        <SummaryBar
          originalLines={split.originalLines}
          destParcels={split.destParcels}
          totalRemaining={split.totalRemaining}
          distributionProgress={split.distributionProgress}
          canConclude={split.canConclude}
          isSubmitting={isSubmitting}
          onConclude={handleConclude}
        />
      </div>

      <DragOverlay>
        {activeDragLine ? (
          <div className={styles.dragOverlay}>
            {multiSelect.selectedIds.size > 1
              ? `Moving ${multiSelect.selectedIds.size} lines`
              : `Line ${activeDragLine.id} | ${activeDragLine.ean || '(no EAN)'} | ${activeDragLine.description} — qty: ${activeDragLine.qtyRemaining}`}
          </div>
        ) : activeDragDestLine ? (
          <div className={styles.dragOverlay}>
            {`Line ${activeDragDestLine.id} | ${activeDragDestLine.ean || '(no EAN)'} | ${activeDragDestLine.description} — qty: ${activeDragDestLine.quantity}`}
          </div>
        ) : null}
      </DragOverlay>

      {splitModal && (
        <SplitModal
          lineId={splitModal.lineId}
          ean={splitModal.ean}
          description={splitModal.description}
          maxQty={splitModal.maxQty}
          onConfirm={handleSplitConfirm}
          onMoveAll={handleSplitMoveAll}
          onCancel={() => setSplitModal(null)}
        />
      )}

      {showSuccess && (
        <SuccessModal onClose={handleSuccessClose} />
      )}
    </DndContext>
  );
}
