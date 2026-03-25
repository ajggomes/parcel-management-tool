import { describe, it, expect, vi, afterEach } from 'vitest';
import { buildOutputJson, submitSplitRequest } from '../utils/jsonSaver';
import type { DestinationParcel, ParcelMetadata } from '../utils/types';

const mockMetadata: ParcelMetadata = {
  carrier: 'TRPPOSTFR',
  clientNumber: '0000761222295',
  logisticsProcessType: 'CUSTOMER',
  orderNumber: '20260563037237',
  parcelNumber: '20260567022102',
  preparationRequestId: '60563501022102',
  sequenceNumber: 2,
  previousSequenceNumber: 1,
  societyCode: '1',
  commercialCode: '350',
  siteCode: '1',
  channelCode: '1',
  senderWarehouseCode: 'DEP-Q30',
  commercialEntity: 'LRFR',
};

describe('buildOutputJson', () => {
  it('produces splitParcelRequest envelope', () => {
    const parcels: DestinationParcel[] = [
      {
        id: 1,
        lines: [
          {
            id: 5, ean: '3613957255606', description: 'DRAP HOUSSE', quantity: 8,
            orderLineIdentifier: '2', orderPreparationLineIdentifier: '5',
            storageAreaType: 'PA', originCountryIso2Code: '', packageID: '1',
          },
        ],
      },
    ];

    const output = buildOutputJson(parcels, mockMetadata) as any;

    expect(output.splitParcelRequest).toBeDefined();
    expect(output.splitParcelRequest.requestBody.parcels).toHaveLength(1);
    expect(output.splitParcelRequest.requestHeader.societyCode).toBe('1');
    expect(output.splitParcelRequest.requestBody.requestBodyHeader.company).toBe('LRFRVND');
    expect(output.splitParcelRequest.requestBody.requestBodyHeader.receiver).toBe('LRFR');
  });

  it('maps parcel lines correctly', () => {
    const parcels: DestinationParcel[] = [
      {
        id: 1,
        lines: [
          {
            id: 5, ean: '3613957255606', description: 'DRAP HOUSSE', quantity: 8,
            orderLineIdentifier: '2', orderPreparationLineIdentifier: '5',
            storageAreaType: 'PA', originCountryIso2Code: 'BD', packageID: '1',
          },
        ],
      },
    ];

    const output = buildOutputJson(parcels, mockMetadata) as any;
    const parcelLine = output.splitParcelRequest.requestBody.parcels[0].parcelLines[0];

    expect(parcelLine.ean).toBe('3613957255606');
    expect(parcelLine.quantity).toBe('8');
    expect(parcelLine.parcelLineIdentifier).toBe('5');
    expect(parcelLine.orderLineIdentifier).toBe('2');
    expect(parcelLine.orderPreparationLineIdentifier).toBe('5');
    expect(parcelLine.productOriginCountryCode).toBe('BD');
    expect(parcelLine.packageID).toBe('1');
    expect(parcelLine.storageAreaType).toBe('PA');
  });

  it('increments sequence numbers across parcels', () => {
    const parcels: DestinationParcel[] = [
      {
        id: 1,
        lines: [
          {
            id: 1, ean: 'A', description: 'A', quantity: 1,
            orderLineIdentifier: '1', orderPreparationLineIdentifier: '1',
            storageAreaType: 'PA', originCountryIso2Code: '', packageID: '1',
          },
        ],
      },
      {
        id: 2,
        lines: [
          {
            id: 2, ean: 'B', description: 'B', quantity: 1,
            orderLineIdentifier: '2', orderPreparationLineIdentifier: '2',
            storageAreaType: 'PA', originCountryIso2Code: '', packageID: '1',
          },
        ],
      },
    ];

    const output = buildOutputJson(parcels, mockMetadata) as any;
    const p1 = output.splitParcelRequest.requestBody.parcels[0];
    const p2 = output.splitParcelRequest.requestBody.parcels[1];

    expect(p1.sequenceNumber).toBe('3');
    expect(p2.sequenceNumber).toBe('4');
  });
});

describe('submitSplitRequest', () => {
  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it('POSTs to the split API URL with correct headers and body', async () => {
    const mockFetch = vi.fn().mockResolvedValue({ ok: true });
    vi.stubGlobal('fetch', mockFetch);

    const payload = { splitParcelRequest: { test: true } };
    await submitSplitRequest(payload);

    expect(mockFetch).toHaveBeenCalledOnce();
    const [url, options] = mockFetch.mock.calls[0];
    expect(url).toBe('/api/request-split-parcel');
    expect(options.method).toBe('POST');
    expect(options.headers['Content-Type']).toBe('application/vnd.redoute.api.v1+json;charset=UTF-8');
    expect(options.headers['Accept']).toBe('application/vnd.redoute.api.v1+json;charset=UTF-8');
    expect(options.headers['x-trace-id']).toBe('TESTE_AG');
    expect(options.headers['x-environment']).toBe('UAT');
    expect(JSON.parse(options.body)).toEqual(payload);
  });

  it('throws on non-ok HTTP response with error field from JSON body', async () => {
    const mockFetch = vi.fn().mockResolvedValue({
      ok: false,
      status: 412,
      json: () => Promise.resolve({ error: 'Precondition Failed' }),
    });
    vi.stubGlobal('fetch', mockFetch);

    await expect(submitSplitRequest({})).rejects.toThrow(
      'API request failed with status 412: Precondition Failed'
    );
  });
});
