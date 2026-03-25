import type { OriginalLine, DestinationParcel } from '../utils/types';
import styles from './SummaryBar.module.css';

interface Props {
  originalLines: OriginalLine[];
  destParcels: DestinationParcel[];
  totalRemaining: number;
  distributionProgress: number;
  canConclude: boolean;
  isSubmitting: boolean;
  onConclude: () => void;
}

export default function SummaryBar({
  originalLines,
  destParcels,
  totalRemaining,
  distributionProgress,
  canConclude,
  isSubmitting,
  onConclude,
}: Props) {
  const totalLines = originalLines.length;
  const distributedLines = originalLines.filter((l) => l.qtyRemaining === 0).length;

  return (
    <div className={styles.bar}>
      <div className={styles.stats}>
        <span className={styles.stat}>
          <strong>{distributedLines}</strong> of {totalLines} lines distributed
        </span>
        <span className={styles.divider}>|</span>
        <span className={styles.stat}>
          <strong>{totalRemaining}</strong> units remaining
        </span>
        <span className={styles.divider}>|</span>
        <span className={styles.stat}>
          <strong>{destParcels.length}</strong> destination{' '}
          {destParcels.length === 1 ? 'parcel' : 'parcels'}
        </span>
      </div>

      <div className={styles.progressContainer}>
        <div className={styles.progressTrack}>
          <div
            className={styles.progressFill}
            style={{ width: `${Math.min(100, distributionProgress)}%` }}
          />
        </div>
        <span className={styles.progressLabel}>
          {Math.round(distributionProgress)}%
        </span>
      </div>

      <button
        className={`${styles.concludeBtn} ${isSubmitting ? styles.submitting : ''}`}
        disabled={!canConclude || isSubmitting}
        onClick={onConclude}
      >
        {isSubmitting ? (
          <>
            <span className="btn-spinner" aria-hidden="true" />
            Submitting…
          </>
        ) : (
          'Conclude Split'
        )}
      </button>
    </div>
  );
}
