import { describe, it, expect } from 'vitest';
import { validateSplit } from '../utils/validation';
import type { OriginalLine, DestinationParcel } from '../utils/types';

function makeLine(overrides: Partial<OriginalLine> = {}): OriginalLine {
  return {
    id: 1,
    ean: '3613957255521',
    description: 'T-Shirt Blue M',
    qtyTotal: 10,
    qtyRemaining: 0,
    orderLineIdentifier: '1',
    orderPreparationLineIdentifier: '1',
    storageAreaType: 'PA',
    originCountryIso2Code: 'FR',
    packageID: '1',
    articleReference: '123',
    ...overrides,
  };
}

describe('validateSplit', () => {
  it('returns valid when all quantities are distributed', () => {
    const lines = [makeLine({ id: 1, qtyTotal: 10, qtyRemaining: 0 })];
    const parcels: DestinationParcel[] = [
      {
        id: 1,
        lines: [
          {
            id: 1, ean: '123', description: 'Test', quantity: 10,
            orderLineIdentifier: '1', orderPreparationLineIdentifier: '1',
            storageAreaType: 'PA', originCountryIso2Code: 'FR', packageID: '1',
          },
        ],
      },
    ];
    const result = validateSplit(lines, parcels);
    expect(result.isValid).toBe(true);
    expect(result.errors).toHaveLength(0);
  });

  it('returns error when no destination parcels', () => {
    const lines = [makeLine({ qtyRemaining: 10 })];
    const result = validateSplit(lines, []);
    expect(result.isValid).toBe(false);
    expect(result.errors.some((e) => e.type === 'no_parcels')).toBe(true);
  });

  it('returns error when destination parcel is empty', () => {
    const lines = [makeLine({ qtyRemaining: 10 })];
    const parcels: DestinationParcel[] = [{ id: 1, lines: [] }];
    const result = validateSplit(lines, parcels);
    expect(result.errors.some((e) => e.type === 'empty_parcel')).toBe(true);
  });

  it('returns error when quantities not fully distributed', () => {
    const lines = [makeLine({ id: 1, qtyTotal: 10, qtyRemaining: 5 })];
    const parcels: DestinationParcel[] = [
      {
        id: 1,
        lines: [
          {
            id: 1, ean: '123', description: 'Test', quantity: 5,
            orderLineIdentifier: '1', orderPreparationLineIdentifier: '1',
            storageAreaType: 'PA', originCountryIso2Code: 'FR', packageID: '1',
          },
        ],
      },
    ];
    const result = validateSplit(lines, parcels);
    expect(result.errors.some((e) => e.type === 'undistributed')).toBe(true);
  });

  it('returns error when quantity exceeds original', () => {
    const lines = [makeLine({ id: 1, qtyTotal: 10, qtyRemaining: 0 })];
    const parcels: DestinationParcel[] = [
      {
        id: 1,
        lines: [
          {
            id: 1, ean: '123', description: 'Test', quantity: 15,
            orderLineIdentifier: '1', orderPreparationLineIdentifier: '1',
            storageAreaType: 'PA', originCountryIso2Code: 'FR', packageID: '1',
          },
        ],
      },
    ];
    const result = validateSplit(lines, parcels);
    expect(result.errors.some((e) => e.type === 'exceeds_original')).toBe(true);
  });

  it('returns error for zero quantity', () => {
    const lines = [makeLine({ qtyRemaining: 0 })];
    const parcels: DestinationParcel[] = [
      {
        id: 1,
        lines: [
          {
            id: 1, ean: '123', description: 'Test', quantity: 0,
            orderLineIdentifier: '1', orderPreparationLineIdentifier: '1',
            storageAreaType: 'PA', originCountryIso2Code: 'FR', packageID: '1',
          },
        ],
      },
    ];
    const result = validateSplit(lines, parcels);
    expect(result.errors.some((e) => e.type === 'zero_qty')).toBe(true);
  });

  it('returns error for duplicate lines in same parcel', () => {
    const lines = [makeLine({ qtyRemaining: 0 })];
    const destLine = {
      id: 1, ean: '123', description: 'Test', quantity: 5,
      orderLineIdentifier: '1', orderPreparationLineIdentifier: '1',
      storageAreaType: 'PA', originCountryIso2Code: 'FR', packageID: '1',
    };
    const parcels: DestinationParcel[] = [
      { id: 1, lines: [destLine, destLine] },
    ];
    const result = validateSplit(lines, parcels);
    expect(result.errors.some((e) => e.type === 'duplicate_line')).toBe(true);
  });
});
