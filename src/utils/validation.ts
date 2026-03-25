import type { OriginalLine, DestinationParcel } from './types';

export interface ValidationError {
  type:
    | 'no_parcels'
    | 'empty_parcel'
    | 'undistributed'
    | 'negative_qty'
    | 'zero_qty'
    | 'exceeds_original'
    | 'duplicate_line';
  message: string;
  parcelId?: number;
  lineId?: number;
}

export interface ValidationResult {
  isValid: boolean;
  errors: ValidationError[];
}

export function validateSplit(
  originalLines: OriginalLine[],
  destParcels: DestinationParcel[]
): ValidationResult {
  const errors: ValidationError[] = [];

  if (destParcels.length === 0) {
    errors.push({
      type: 'no_parcels',
      message: 'At least one destination parcel is required.',
    });
  }

  for (const p of destParcels) {
    if (p.lines.length === 0) {
      errors.push({
        type: 'empty_parcel',
        message: `Parcel #${p.id} is empty.`,
        parcelId: p.id,
      });
    }
  }

  for (const line of originalLines) {
    if (line.qtyRemaining > 0) {
      errors.push({
        type: 'undistributed',
        message: `Line ${line.id} (${line.ean || 'no EAN'}) has ${line.qtyRemaining} units not distributed.`,
        lineId: line.id,
      });
    }
  }

  for (const p of destParcels) {
    const seenIds = new Set<number>();
    for (const line of p.lines) {
      if (line.quantity <= 0) {
        errors.push({
          type: line.quantity === 0 ? 'zero_qty' : 'negative_qty',
          message: `Line ${line.id} in Parcel #${p.id} has invalid quantity ${line.quantity}.`,
          parcelId: p.id,
          lineId: line.id,
        });
      }
      if (seenIds.has(line.id)) {
        errors.push({
          type: 'duplicate_line',
          message: `Line ${line.id} appears more than once in Parcel #${p.id}.`,
          parcelId: p.id,
          lineId: line.id,
        });
      }
      seenIds.add(line.id);
    }
  }

  for (const orig of originalLines) {
    const totalDistributed = destParcels.reduce(
      (sum, p) =>
        sum +
        p.lines
          .filter((l) => l.id === orig.id)
          .reduce((s, l) => s + l.quantity, 0),
      0
    );
    if (totalDistributed > orig.qtyTotal) {
      errors.push({
        type: 'exceeds_original',
        message: `Line ${orig.id} has ${totalDistributed} distributed but only ${orig.qtyTotal} original.`,
        lineId: orig.id,
      });
    }
  }

  return { isValid: errors.length === 0, errors };
}
