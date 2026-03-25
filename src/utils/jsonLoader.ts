import type {
  RawInputJson,
  RawOrder,
  RawParcel,
  SimplifiedParcelInput,
  OriginalLine,
  ParcelMetadata,
  LoaderResult,
} from './types';
import apiConfig from '../config/api.yaml';

const API_URL = String(apiConfig.apiUrl);
const WAREHOUSE_CODE = String(apiConfig.warehouseCode);
const PARCEL_STATUS = String(apiConfig.parcelStatus);

function isNestedFormat(json: unknown): json is RawInputJson {
  return (
    typeof json === 'object' &&
    json !== null &&
    'orders' in json &&
    Array.isArray((json as RawInputJson).orders)
  );
}

function isSimplifiedFormat(json: unknown): json is SimplifiedParcelInput {
  return (
    typeof json === 'object' &&
    json !== null &&
    'parcelLines' in json &&
    Array.isArray((json as SimplifiedParcelInput).parcelLines)
  );
}

function parseNestedFormat(
  json: RawInputJson,
  societyCode: string,
  parcelYear: number,
  parcelNumber: number,
  commercialEntity: string
): LoaderResult {
  const matchedOrder = json.orders.find(
    (order) =>
      order.societyCode === societyCode &&
      order.parcels.some(
        (p) => p.parcelYear === parcelYear && p.parcelNumber === parcelNumber
      )
  );

  if (!matchedOrder) {
    throw new Error("Parcel doesn't exists or not available to split");
  }

  const matchedParcel = matchedOrder.parcels.find(
    (p) => p.parcelYear === parcelYear && p.parcelNumber === parcelNumber
  );

  if (!matchedParcel) {
    throw new Error("Parcel doesn't exists or not available to split");
  }

  const lines = extractLinesFromParcel(matchedParcel);
  const metadata = buildMetadata(matchedOrder, matchedParcel, commercialEntity);

  return { lines, metadata };
}

function extractLinesFromParcel(parcel: RawParcel): OriginalLine[] {
  const articles = parcel.packets.flatMap((pkt) =>
    pkt.articles.map((article) => ({
      ...article,
      _packageNbr: pkt.packageNbr,
    }))
  );

  return articles
    .map((article) => ({
      id: article.parcelLine,
      ean: article.eanLiv,
      description: article.description,
      qtyTotal: article.quantity,
      qtyRemaining: article.quantity,
      orderLineIdentifier: String(article.originalOrderLineNumber),
      orderPreparationLineIdentifier: String(article.multiQuantityLineNumber),
      storageAreaType: article.storageModeCode || 'PA',
      originCountryIso2Code: article.originCountryIso2Code || '',
      packageID: String(article._packageNbr),
      articleReference: article.articleReference || '',
    }))
    .sort((a, b) => a.id - b.id);
}

function buildMetadata(
  order: RawOrder,
  parcel: RawParcel,
  commercialEntity: string
): ParcelMetadata {
  return {
    carrier: parcel.carrierId,
    clientNumber: String(order.customerNumber).padStart(13, '0'),
    logisticsProcessType: 'CUSTOMER',
    orderNumber: String(order.orderId),
    parcelNumber: String(parcel.parcelYear) + String(parcel.parcelNumber),
    preparationRequestId: parcel.preparationRequestId,
    sequenceNumber: parcel.sequenceNumber,
    previousSequenceNumber: parcel.previousSequenceNumber,
    societyCode: order.societyCode,
    commercialCode: String(order.commercialCode),
    siteCode: order.siteCode,
    channelCode: order.channelCode || '1',
    senderWarehouseCode: parcel.senderWarehouseCode,
    commercialEntity,
    destination: parcel.destinationId,
    destinationType: String(parcel.expeditionType),
  };
}

function parseSimplifiedFormat(
  json: SimplifiedParcelInput,
  commercialEntity: string,
  societyCode: string,
  parcelYear: number,
  parcelNumber: number
): LoaderResult {
  if (!json.parcelLines || json.parcelLines.length === 0) {
    throw new Error("Parcel doesn't exists or not available to split");
  }

  const lines: OriginalLine[] = json.parcelLines
    .map((line) => ({
      id: line.parcelLine,
      ean: line.eanLiv,
      description: line.description,
      qtyTotal: line.quantity,
      qtyRemaining: line.quantity,
      orderLineIdentifier: String(line.orderLineNumber),
      orderPreparationLineIdentifier: String(line.multiQuantityLineNumber),
      storageAreaType: line.storageAreaType || 'PA',
      originCountryIso2Code: '',
      packageID: '1',
      articleReference: '',
    }))
    .sort((a, b) => a.id - b.id);

  const metadata: ParcelMetadata = {
    carrier: '',
    clientNumber: '',
    logisticsProcessType: 'CUSTOMER',
    orderNumber: String(parcelYear) + String(parcelNumber),
    parcelNumber: String(parcelYear) + String(parcelNumber),
    preparationRequestId: '',
    sequenceNumber: 1,
    previousSequenceNumber: 0,
    societyCode,
    commercialCode: '',
    siteCode: '1',
    channelCode: '1',
    senderWarehouseCode: '',
    commercialEntity,
    destination: '',
    destinationType: '',
  };

  return { lines, metadata };
}

export async function loadParcel(
  commercialEntity: string,
  societyCode: string,
  year: number,
  parcelNumber: number
): Promise<LoaderResult> {
  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort(), 10000);

  let response: Response;
  try {
    response = await fetch(API_URL, {
      method: 'POST',
      redirect: 'manual',
      signal: controller.signal,
      headers: {
        'x-trace-id': 'TESTE_AG',
        'x-commercial-entity': commercialEntity,
        'x-environment': 'UAT',
        'Accept': 'application/vnd.redoute.api.v1+json;charset=UTF-8',
        'Content-Type': 'application/vnd.redoute.api.v1+json;charset=UTF-8',
      },
      body: JSON.stringify({
        warehouseCode: WAREHOUSE_CODE,
        parcelStatus: PARCEL_STATUS,
        parcelYear: year,
        parcels: [parcelNumber],
      }),
    });
  } catch (err) {
    if (err instanceof DOMException && err.name === 'AbortError') {
      throw new Error('Request timed out — please try again');
    }
    throw new Error('Service temporarily unavailable');
  } finally {
    clearTimeout(timeoutId);
  }

  if (response.type === 'opaqueredirect') {
    throw new Error('Service temporarily unavailable');
  }

  console.log('[API] untreatedparcels status:', response.status);

  if (!response.ok) {
    let errorMessage = `HTTP ${response.status}`;
    try {
      const errorBody = await response.text();
      if (errorBody) {
        try {
          const errorJson = JSON.parse(errorBody) as Record<string, unknown>;
          const msg =
            (typeof errorJson['message'] === 'string' && errorJson['message']) ||
            (typeof errorJson['error'] === 'string' && errorJson['error']) ||
            (typeof errorJson['detail'] === 'string' && errorJson['detail']);
          errorMessage = msg || errorBody;
        } catch {
          const titleMatch = /<title[^>]*>([^<]+)<\/title>/i.exec(errorBody);
          errorMessage = titleMatch
            ? titleMatch[1].trim()
            : errorBody.trimStart().startsWith('<')
            ? `HTTP ${response.status}`
            : errorBody;
        }
      }
    } catch {
      // keep fallback HTTP status
    }
    throw new Error(errorMessage);
  }

  let json: unknown;
  try {
    json = await response.json();
  } catch {
    throw new Error("Parcel doesn't exists or not available to split");
  }

  console.log('[API] untreatedparcels response:', json);

  if (isNestedFormat(json)) {
    return parseNestedFormat(json, societyCode, year, parcelNumber, commercialEntity);
  }

  throw new Error("Parcel doesn't exists or not available to split");
}

export async function loadParcelFromFile(
  file: File,
  commercialEntity: string,
  societyCode: string,
  year: number,
  parcelNumber: number
): Promise<LoaderResult> {
  const text = await file.text();

  let json: unknown;
  try {
    json = JSON.parse(text);
  } catch {
    throw new Error("Parcel doesn't exists or not available to split");
  }

  if (isNestedFormat(json)) {
    return parseNestedFormat(json, societyCode, year, parcelNumber, commercialEntity);
  }

  if (isSimplifiedFormat(json)) {
    return parseSimplifiedFormat(json, commercialEntity, societyCode, year, parcelNumber);
  }

  throw new Error("Parcel doesn't exists or not available to split");
}
