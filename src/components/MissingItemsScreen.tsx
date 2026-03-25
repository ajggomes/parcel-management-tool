import { useState, useEffect } from 'react';
import { loadParcel } from '../utils/jsonLoader';
import type { MissingLine, OriginalLine, ParcelMetadata } from '../utils/types';
import MissingItemsViewer from './MissingItemsViewer';
import styles from './MissingItemsScreen.module.css';

interface LoadedParcelData {
  lines: MissingLine[];
  metadata: ParcelMetadata;
  year: number;
  parcelNumber: number;
}

interface Props {
  commercialEntity: string;
  societyCode: string;
}

function toMissingLines(originals: OriginalLine[]): MissingLine[] {
  return originals.map((l) => ({
    id: l.id,
    ean: l.ean,
    description: l.description,
    quantity: l.qtyTotal,
    storageAreaType: l.storageAreaType,
    orderLineIdentifier: l.orderLineIdentifier,
    orderPreparationLineIdentifier: l.orderPreparationLineIdentifier,
    originCountryIso2Code: l.originCountryIso2Code,
    packageID: l.packageID,
    missingQty: 0,
    checked: false,
  }));
}

export default function MissingItemsScreen({ commercialEntity, societyCode }: Props) {
  const currentYear = new Date().getFullYear();
  const yearOptions = [currentYear, currentYear - 1, currentYear - 2];

  const [year, setYear] = useState(String(currentYear));
  const [parcelNumber, setParcelNumber] = useState('');
  const [loadError, setLoadError] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [loadedData, setLoadedData] = useState<LoadedParcelData | null>(null);

  useEffect(() => {
    const handleBeforeUnload = (e: BeforeUnloadEvent) => {
      if (loadedData !== null) {
        e.preventDefault();
      }
    };
    window.addEventListener('beforeunload', handleBeforeUnload);
    return () => window.removeEventListener('beforeunload', handleBeforeUnload);
  }, [loadedData]);

  const handleLoad = async () => {
    setLoadError('');

    if (!commercialEntity) {
      setLoadError('Please select a Commercial Entity in the sidebar.');
      return;
    }
    if (parcelNumber.length < 6) {
      setLoadError('Parcel number must have at least 6 digits.');
      return;
    }
    if (parcelNumber.length > 10) {
      setLoadError('Parcel number must not exceed 10 digits.');
      return;
    }

    const numYear = Number(year);
    const numParcel = Number(parcelNumber);

    setIsLoading(true);
    try {
      const result = await loadParcel(commercialEntity, societyCode, numYear, numParcel);
      setLoadedData({
        lines: toMissingLines(result.lines),
        metadata: result.metadata,
        year: numYear,
        parcelNumber: numParcel,
      });
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : "Parcel doesn't exist or is not available.";
      setLoadError(message);
    } finally {
      setIsLoading(false);
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter') handleLoad();
  };

  const handleFinished = () => {
    setLoadedData(null);
    setParcelNumber('');
  };

  if (loadedData) {
    return (
      <MissingItemsViewer
        key={`${loadedData.year}${loadedData.parcelNumber}`}
        lines={loadedData.lines}
        metadata={loadedData.metadata}
        commercialEntity={commercialEntity}
        year={loadedData.year}
        parcelNumber={loadedData.parcelNumber}
        onFinished={handleFinished}
      />
    );
  }

  return (
    <div className={styles.container}>
      <div className={styles.header}>
        <h2 className={styles.title}>Missing Items</h2>
        <div className={styles.headerTop}>
          <div className={styles.headerLeft}>
            <div className={styles.loadRow}>
              <div className={styles.inputField}>
                <span className={styles.inputLabel}>Year</span>
                <select
                  className={styles.yearSelect}
                  value={year}
                  onChange={(e) => setYear(e.target.value)}
                  aria-label="Year"
                >
                  {yearOptions.map((y) => (
                    <option key={y} value={String(y)}>
                      {y}
                    </option>
                  ))}
                </select>
              </div>
              <div className={styles.inputField}>
                <span className={styles.inputLabel}>Parcel number</span>
                <input
                  className={styles.parcelInput}
                  type="text"
                  inputMode="numeric"
                  pattern="[0-9]*"
                  value={parcelNumber}
                  onChange={(e) => setParcelNumber(e.target.value.replace(/\D/g, '').slice(0, 10))}
                  onKeyDown={handleKeyDown}
                  placeholder="e.g. 587047845"
                  maxLength={10}
                  autoFocus
                  aria-label="Parcel number"
                />
              </div>
              <button
                className={styles.loadBtn}
                onClick={handleLoad}
                disabled={isLoading}
              >
                {isLoading ? (
                  <>
                    <span className="btn-spinner" aria-hidden="true" />
                    Loading…
                  </>
                ) : 'Load'}
              </button>
            </div>
          </div>
        </div>
        {loadError && <div className={styles.errorBar}>{loadError}</div>}
      </div>
      <div className={styles.emptyState}>
        <p>Enter a parcel number above to flag missing items.</p>
      </div>
    </div>
  );
}
