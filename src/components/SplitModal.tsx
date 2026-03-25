import { useState } from 'react';
import styles from './SplitModal.module.css';

interface Props {
  lineId: number;
  ean: string;
  description: string;
  maxQty: number;
  onConfirm: (qty: number) => void;
  onMoveAll: () => void;
  onCancel: () => void;
}

export default function SplitModal({
  lineId,
  ean,
  description,
  maxQty,
  onConfirm,
  onMoveAll,
  onCancel,
}: Props) {
  const [qty, setQty] = useState(maxQty);

  const handleConfirm = () => {
    if (qty >= 1 && qty <= maxQty) {
      onConfirm(qty);
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter') handleConfirm();
    if (e.key === 'Escape') onCancel();
  };

  return (
    <div className={styles.overlay} onClick={onCancel}>
      <div className={styles.modal} onClick={(e) => e.stopPropagation()}>
        <h3 className={styles.title}>Split Quantity</h3>

        <div className={styles.info}>
          <div>
            <span className={styles.label}>Line:</span> {lineId}
          </div>
          <div>
            <span className={styles.label}>EAN:</span> {ean || '(no EAN)'}
          </div>
          <div>
            <span className={styles.label}>Description:</span> {description}
          </div>
          <div>
            <span className={styles.label}>Available quantity:</span> {maxQty}
          </div>
        </div>

        <div className={styles.inputRow}>
          <label className={styles.label}>Quantity to move:</label>
          <div className={styles.stepper}>
            <button
              className={styles.stepBtn}
              onClick={() => setQty((q) => Math.max(1, q - 1))}
              disabled={qty <= 1}
            >
              -
            </button>
            <input
              type="number"
              className={styles.qtyInput}
              value={qty}
              onChange={(e) => {
                const val = parseInt(e.target.value, 10);
                if (!isNaN(val)) setQty(Math.max(1, Math.min(maxQty, val)));
              }}
              onKeyDown={handleKeyDown}
              min={1}
              max={maxQty}
              inputMode="numeric"
              autoFocus
            />
            <button
              className={styles.stepBtn}
              onClick={() => setQty((q) => Math.min(maxQty, q + 1))}
              disabled={qty >= maxQty}
            >
              +
            </button>
          </div>
        </div>

        <div className={styles.actions}>
          <button className={styles.moveAllBtn} onClick={onMoveAll}>
            Move All
          </button>
          <button className={styles.moveBtn} onClick={handleConfirm}>
            Move
          </button>
        </div>

        <button className={styles.cancelBtn} onClick={onCancel}>
          Cancel
        </button>
      </div>
    </div>
  );
}
