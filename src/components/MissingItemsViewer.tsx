import { useState } from 'react';
import type { MissingLine, ParcelMetadata } from '../utils/types';
import {
  buildMissingItemsJson,
  buildRemainingItemsJson,
  submitMissingRequest,
  submitSplitRequest,
} from '../utils/jsonSaver';
import MissingQtyModal from './MissingQtyModal';
import SuccessModal from './SuccessModal';
import styles from './MissingItemsViewer.module.css';

interface Props {
  lines: MissingLine[];
  metadata: ParcelMetadata;
  commercialEntity: string;
  year: number;
  parcelNumber: number;
  onFinished: () => void;
}

interface QtyModalState {
  lineId: number;
  ean: string;
  description: string;
  maxQty: number;
}

export default function MissingItemsViewer({
  lines: initialLines,
  metadata,
  commercialEntity,
  year,
  parcelNumber,
  onFinished,
}: Props) {
  const [lines, setLines] = useState<MissingLine[]>(initialLines);
  const [qtyModal, setQtyModal] = useState<QtyModalState | null>(null);
  const [error, setError] = useState('');
  const [showSuccess, setShowSuccess] = useState(false);
  const [isSaving, setIsSaving] = useState(false);

  const canConclude = lines.some((l) => l.checked);
  const allChecked = lines.length > 0 && lines.every((l) => l.checked);
  const someChecked = lines.some((l) => l.checked);
  const missingUnits = lines.reduce((sum, l) => sum + (l.checked ? l.missingQty : 0), 0);
  const totalUnits = lines.reduce((sum, l) => sum + l.quantity, 0);
  const remainingUnits = totalUnits - missingUnits;

  const handleCheckboxChange = (id: number, checked: boolean) => {
    const line = lines.find((l) => l.id === id);
    if (!line) return;

    if (checked) {
      setLines((prev) =>
        prev.map((l) => (l.id === id ? { ...l, checked: true, missingQty: l.quantity } : l))
      );
      if (line.quantity > 1) {
        setQtyModal({ lineId: id, ean: line.ean, description: line.description, maxQty: line.quantity });
      }
    } else {
      setLines((prev) =>
        prev.map((l) => (l.id === id ? { ...l, checked: false, missingQty: 0 } : l))
      );
    }
  };

  const handleQtyConfirm = (qty: number) => {
    if (!qtyModal) return;
    setLines((prev) =>
      prev.map((l) => (l.id === qtyModal.lineId ? { ...l, missingQty: qty } : l))
    );
    setQtyModal(null);
  };

  const handleQtyCancel = () => {
    if (!qtyModal) return;
    setLines((prev) =>
      prev.map((l) => (l.id === qtyModal.lineId ? { ...l, checked: false, missingQty: 0 } : l))
    );
    setQtyModal(null);
  };

  const handleSelectAll = (checked: boolean) => {
    if (checked) {
      setLines((prev) => prev.map((l) => ({ ...l, checked: true, missingQty: l.quantity })));
    } else {
      setLines((prev) => prev.map((l) => ({ ...l, checked: false, missingQty: 0 })));
    }
  };

  const handleConclude = async () => {
    setError('');
    if (!canConclude) {
      setError('Please flag at least one item as missing.');
      return;
    }

    setIsSaving(true);
    try {
      const missingJson = buildMissingItemsJson(lines, metadata);
      await submitMissingRequest(missingJson, commercialEntity);
      const hasRemaining = lines.some((l) => l.quantity - l.missingQty > 0);
      if (hasRemaining) {
        const remainingJson = buildRemainingItemsJson(lines, metadata);
        await submitSplitRequest(remainingJson);
      }
      setShowSuccess(true);
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : 'Failed to save files.';
      setError(message);
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <div className={styles.container}>
      <div className={styles.header}>
        <h2 className={styles.title}>Missing Items</h2>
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
            <button className={styles.backBtn} onClick={onFinished}>
              Cancel
            </button>
          </div>
        </div>
        {error && <div className={styles.errorBar} role="alert">{error}</div>}
      </div>

      <div className={styles.tableWrapper}>
        <div className={styles.tableCard}>
          <div className={styles.tableScroll}>
            <table className={styles.table}>
              <thead>
                <tr>
                  <th>Line #</th>
                  <th>EAN</th>
                  <th>Description</th>
                  <th>Storage</th>
                  <th>Quantity</th>
                  <th>Missing Qty</th>
                  <th className={styles.cellCheck}>
                    <input
                      type="checkbox"
                      className={styles.checkbox}
                      checked={allChecked}
                      ref={(el) => { if (el) el.indeterminate = someChecked && !allChecked; }}
                      onChange={(e) => handleSelectAll(e.target.checked)}
                      aria-label="Select all as missing"
                      title="Total Miss"
                    />
                  </th>
                </tr>
              </thead>
              <tbody>
                {lines.map((line) => (
                  <tr key={line.id} className={line.checked ? styles.rowMissing : ''}>
                    <td className={styles.cellId}>{line.id}</td>
                    <td className={styles.cellEan}>{line.ean}</td>
                    <td className={styles.cellDesc}>{line.description}</td>
                    <td className={styles.cellStorage}>{line.storageAreaType}</td>
                    <td className={styles.cellQty}>{line.quantity}</td>
                    <td className={styles.cellMissingQty}>
                      {line.checked ? (
                        <span className={styles.missingQtyBadge}>{line.missingQty}</span>
                      ) : (
                        <span className={styles.missingQtyZero}>0</span>
                      )}
                    </td>
                    <td className={styles.cellCheck}>
                      <input
                        type="checkbox"
                        className={styles.checkbox}
                        checked={line.checked}
                        onChange={(e) => handleCheckboxChange(line.id, e.target.checked)}
                        aria-label={`Flag line ${line.id} as missing`}
                      />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </div>

      <div className={styles.bottomBar}>
        <div className={styles.stats}>
          <span className={styles.stat}>
            <strong>{missingUnits}</strong> missing units
          </span>
          <span className={styles.divider}>|</span>
          <span className={styles.stat}>
            <strong>{remainingUnits}</strong> units remaining
          </span>
        </div>
        <button
          className={styles.concludeBarBtn}
          onClick={handleConclude}
          disabled={!canConclude || isSaving}
        >
          {isSaving ? (
            <>
              <span className="btn-spinner" aria-hidden="true" />
              Saving…
            </>
          ) : 'Conclude'}
        </button>
      </div>

      {qtyModal && (
        <MissingQtyModal
          lineId={qtyModal.lineId}
          ean={qtyModal.ean}
          description={qtyModal.description}
          maxQty={qtyModal.maxQty}
          onConfirm={handleQtyConfirm}
          onCancel={handleQtyCancel}
        />
      )}

      {showSuccess && (
        <SuccessModal
          onClose={() => { setShowSuccess(false); onFinished(); }}
          title="Missing Items Completed!"
          message="The Missing Items treatment was submitted successfully."
        />
      )}
    </div>
  );
}
