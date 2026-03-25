import type { DestinationParcel, MissingLine, ParcelMetadata } from './types';
import apiConfig from '../config/api.yaml';

export function buildOutputJson(
  destParcels: DestinationParcel[],
  metadata: ParcelMetadata
): object {
  const senderCode = String(apiConfig.senderCode);

  return {
    splitParcelRequest: {
      requestHeader: {
        commercialCode: metadata.commercialCode,
        siteCode: metadata.siteCode.padStart(3, '0'),
        environment: String(apiConfig.environment),
        tokenSession: String(apiConfig.tokenSession),
        societyCode: metadata.societyCode,
        channelCode: metadata.channelCode,
        languageCode: ' ',
      },
      requestBody: {
        requestBodyHeader: {
          sender: senderCode,
          receiver: metadata.commercialEntity,
          businessObject: 'PARCEL',
          businessObjectStatus: 'TOPREPAR',
          company: `${metadata.commercialEntity}VND`,
        },
        step: {
          esbId: '',
          eventType: 'DECLACOL',
          status: 'I',
          eventTime: new Date().toISOString().replace(/\.\d{3}/, ''),
        },
        parcels: destParcels.map((dp, index) => ({
          orderNumber: metadata.orderNumber,
          preparationRequestId: metadata.preparationRequestId,
          sequenceNumber: String(metadata.sequenceNumber + 1 + index),
          preSequenceNumber: String(metadata.previousSequenceNumber || 1),
          parcelNumber: metadata.parcelNumber,
          clientNumber: metadata.clientNumber,
          logisticsProcessType: metadata.logisticsProcessType,
          destinationType: metadata.destinationType,
          destination: metadata.destination,
          carrier: metadata.carrier,
          parcelLines: dp.lines.map((line) => ({
            orderPreparationLineIdentifier: line.orderPreparationLineIdentifier,
            parcelLineIdentifier: String(line.id),
            orderLineIdentifier: line.orderLineIdentifier,
            ean: line.ean,
            productOriginCountryCode: line.originCountryIso2Code || '',
            quantity: String(line.quantity),
            packageID: line.packageID,
            storageAreaType: line.storageAreaType,
          })),
        })),
      },
    },
  };
}

function buildParcelEnvelope(
  metadata: ParcelMetadata,
  sequenceNumber: number,
  parcelLines: object[]
): object {
  const senderCode = String(apiConfig.senderCode);
  return {
    splitParcelRequest: {
      requestHeader: {
        commercialCode: metadata.commercialCode,
        siteCode: metadata.siteCode.padStart(3, '0'),
        environment: String(apiConfig.environment),
        tokenSession: String(apiConfig.tokenSession),
        societyCode: metadata.societyCode,
        channelCode: metadata.channelCode,
        languageCode: ' ',
      },
      requestBody: {
        requestBodyHeader: {
          sender: senderCode,
          receiver: metadata.commercialEntity,
          businessObject: 'PARCEL',
          businessObjectStatus: 'TOPREPAR',
          company: `${metadata.commercialEntity}VND`,
        },
        step: {
          esbId: '',
          eventType: 'DECLACOL',
          status: 'I',
          eventTime: new Date().toISOString().replace(/\.\d{3}/, ''),
        },
        parcels: [
          {
            orderNumber: metadata.orderNumber,
            preparationRequestId: metadata.preparationRequestId,
            sequenceNumber: String(sequenceNumber),
            preSequenceNumber: String(metadata.previousSequenceNumber || 1),
            parcelNumber: metadata.parcelNumber,
            clientNumber: metadata.clientNumber,
            logisticsProcessType: metadata.logisticsProcessType,
            logisticsSiteName: '',
            destinationType: '1',
            destination: '',
            carrier: metadata.carrier,
            priority: '',
            parcelLines,
          },
        ],
      },
    },
  };
}

function missingLineToParcelLine(line: MissingLine, qty: number): object {
  return {
    orderPreparationLineIdentifier: line.orderPreparationLineIdentifier,
    parcelLineIdentifier: String(line.id),
    orderLineIdentifier: line.orderLineIdentifier,
    ean: line.ean,
    productOriginCountryCode: line.originCountryIso2Code || '',
    quantity: String(qty),
    packageID: line.packageID,
    storageAreaType: line.storageAreaType,
  };
}

function buildMissingParcelEnvelope(
  metadata: ParcelMetadata,
  sequenceNumber: number,
  parcelLines: object[]
): object {
  return {
    parcelMissRequest: {
      requestHeader: {
        channelCode: metadata.channelCode,
        commercialCode: metadata.commercialCode,
        environment: String(apiConfig.environment),
        languageCode: ' ',
        siteCode: metadata.siteCode.padStart(3, '0'),
        societyCode: metadata.societyCode,
        tokenSession: String(apiConfig.tokenSession),
      },
      requestBody: {
        requestBodyHeader: {
          businessObject: 'PARCEL',
          businessObjectStatus: 'TOPREPAR',
          company: `${metadata.commercialEntity}VND`,
          receiver: metadata.commercialEntity,
          sender: String(apiConfig.senderCode),
        },
        step: {
          eventTime: new Date().toISOString().replace(/\.\d{3}/, ''),
          esbId: '',
        },
        parcels: [
          {
            carrier: metadata.carrier,
            clientNumber: metadata.clientNumber,
            destination: metadata.destination,
            destinationType: metadata.destinationType,
            logisticsProcessType: metadata.logisticsProcessType,
            orderNumber: metadata.orderNumber,
            parcelNumber: metadata.parcelNumber,
            preSequenceNumber: String(metadata.previousSequenceNumber || 1),
            preparationRequestId: metadata.preparationRequestId,
            sequenceNumber: String(sequenceNumber),
            parcelLines,
          },
        ],
      },
    },
  };
}

function missingItemToParcelLine(line: MissingLine): object {
  return {
    ean: line.ean,
    orderLineIdentifier: line.orderLineIdentifier,
    orderPreparationLineIdentifier: line.orderPreparationLineIdentifier,
    packageID: line.packageID,
    parcelLineIdentifier: String(line.id),
    productOriginCountryCode: line.originCountryIso2Code || '',
    quantity: String(line.quantity - line.missingQty),
    quantityMissing: String(line.missingQty),
    storageAreaType: line.storageAreaType,
  };
}

export function buildMissingItemsJson(lines: MissingLine[], metadata: ParcelMetadata): object {
  const parcelLines = lines
    .filter((l) => l.checked && l.missingQty > 0)
    .map((l) => missingItemToParcelLine(l));
  return buildMissingParcelEnvelope(metadata, metadata.sequenceNumber + 1, parcelLines);
}

export function buildRemainingItemsJson(lines: MissingLine[], metadata: ParcelMetadata): object {
  const parcelLines = lines
    .filter((l) => l.quantity - l.missingQty > 0)
    .map((l) => missingLineToParcelLine(l, l.quantity - l.missingQty));
  return buildParcelEnvelope(metadata, metadata.sequenceNumber + 2, parcelLines);
}

export function buildMissingFilename(
  commercialEntity: string,
  societyCode: string,
  year: number,
  parcelNumber: number
): string {
  return `${commercialEntity}_${societyCode}_${year}${parcelNumber}_missing.json`;
}

export function buildRemainingFilename(
  commercialEntity: string,
  societyCode: string,
  year: number,
  parcelNumber: number
): string {
  return `${commercialEntity}_${societyCode}_${year}${parcelNumber}_remaining.json`;
}

export async function saveJson(filename: string, data: object): Promise<void> {
  const jsonString = JSON.stringify(data, null, 2);
  const blob = new Blob([jsonString], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  a.click();
  URL.revokeObjectURL(url);
}

export async function submitMissingRequest(
  outputData: object,
  commercialEntity: string
): Promise<void> {
  const url = String(apiConfig.missingApiUrl);
  const response = await fetch(url, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/vnd.redoute.api.v1+json;charset=UTF-8',
      'Accept': 'application/vnd.redoute.api.v1+json;charset=UTF-8',
      'x-trace-id': 'TESTE_AG_MISSINGS',
      'x-commercial-entity': commercialEntity,
      'x-environment': 'UAT',
    },
    body: JSON.stringify(outputData),
  });

  if (!response.ok) {
    let detail = '';
    try {
      const json = await response.json();
      if (typeof json?.error === 'string') detail = json.error;
    } catch {
      // non-JSON body — ignore
    }
    throw new Error(
      detail
        ? `API request failed with status ${response.status}: ${detail}`
        : `API request failed with status ${response.status}`
    );
  }
}

export async function submitSplitRequest(outputData: object): Promise<void> {
  const url = String(apiConfig.splitApiUrl);
  const response = await fetch(url, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/vnd.redoute.api.v1+json;charset=UTF-8',
      'Accept': 'application/vnd.redoute.api.v1+json;charset=UTF-8',
      'x-trace-id': 'TESTE_AG',
      'x-environment': 'UAT',
    },
    body: JSON.stringify(outputData),
  });

  if (!response.ok) {
    let detail = '';
    try {
      const json = await response.json();
      if (typeof json?.error === 'string') detail = json.error;
    } catch {
      // non-JSON body — ignore
    }
    throw new Error(
      detail
        ? `API request failed with status ${response.status}: ${detail}`
        : `API request failed with status ${response.status}`
    );
  }
}
