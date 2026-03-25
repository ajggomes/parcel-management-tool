// ===== RAW INPUT JSON TYPES (real nested format) =====

export interface RawInputJson {
  orders: RawOrder[];
}

export interface RawOrder {
  societyCode: string;
  orderId: string;
  orderCreationDate: string;
  customerNumber: number;
  commercialCode: number;
  orderDeliveryType: number;
  siteCode: string;
  externalPartnerType: string;
  externalPartnerId: string;
  externalOrderNumber: string;
  parcels: RawParcel[];
  currency?: string;
  currencyRate?: number;
  channelCode?: string;
}

export interface RawParcel {
  parcelYear: number;
  parcelNumber: number;
  parcelCreationDate: string;
  warehouseCode: string;
  senderWarehouseCode: string;
  preparationRequestId: string;
  sequenceNumber: number;
  previousSequenceNumber: number;
  expeditionType: number;
  expectedPreparationDate: string;
  expectedDeliveryDateMin: string;
  expectedDeliveryDateMax: string;
  delDocType: string;
  deliveryCountryCode: string;
  carrierId: string;
  billingChain: string;
  meetingPointCode: string;
  destinationId: string;
  logisticServiceName: string;
  orderDeliveryType: number;
  packets: RawPacket[];
  articleTotal?: number;
  serviceCost?: number;
  deliveryCost?: number;
  reimbursementCost?: number;
  discountTotal?: number;
  prepaymentTotal?: number;
  taxTotal?: number;
  paymentModeCode?: string;
  parcelStatus?: string;
  invoiceTotal?: number;
}

export interface RawPacket {
  packageNbr: number;
  shipmentId: string;
  trackingNumber: string;
  returnTrackingNumber: string;
  articles: RawArticle[];
  documents?: RawDocument[];
}

export interface RawDocument {
  documentType: string;
  fileLink: string;
  fileName: string;
}

export interface RawArticle {
  originalOrderLineNumber: number;
  preparationRequestLineNumber: number;
  orderLine: number;
  parcelLine: number;
  eanLiv: string;
  description: string;
  originCountryIso2Code: string;
  quantity: number;
  embroideryCustomization?: string;
  articleType: number;
  articleSize?: string;
  storageModeCode?: string;
  articleReference: string;
  unitaryPrice: number;
  lineFixedDiscountAmount?: number;
  linePercentDiscountAmount?: number;
  lineTotal?: number;
  multiQuantityLineNumber: number;
}

// ===== SIMPLIFIED INPUT FORMAT (spec's flat format) =====

export interface SimplifiedParcelInput {
  parcelLines: SimplifiedParcelLine[];
  sequenceNumber?: string;
  parcelNumber?: string;
  packets?: unknown[];
  orders?: unknown[];
  articles?: unknown[];
}

export interface SimplifiedParcelLine {
  parcelLine: number;
  eanLiv: string;
  description: string;
  quantity: number;
  orderLineNumber: number;
  multiQuantityLineNumber: number;
  storageAreaType: string;
}

// ===== INTERNAL APPLICATION TYPES =====

export interface MissingLine {
  id: number;
  ean: string;
  description: string;
  quantity: number;
  storageAreaType: string;
  orderLineIdentifier: string;
  orderPreparationLineIdentifier: string;
  originCountryIso2Code: string;
  packageID: string;
  missingQty: number;
  checked: boolean;
}

export interface OriginalLine {
  id: number;
  ean: string;
  description: string;
  qtyTotal: number;
  qtyRemaining: number;
  orderLineIdentifier: string;
  orderPreparationLineIdentifier: string;
  storageAreaType: string;
  originCountryIso2Code: string;
  packageID: string;
  articleReference: string;
}

export interface DestinationLine {
  id: number;
  ean: string;
  description: string;
  quantity: number;
  orderLineIdentifier: string;
  orderPreparationLineIdentifier: string;
  storageAreaType: string;
  originCountryIso2Code: string;
  packageID: string;
}

export interface DestinationParcel {
  id: number;
  lines: DestinationLine[];
}

// ===== METADATA for output generation =====

export interface ParcelMetadata {
  carrier: string;
  clientNumber: string;
  logisticsProcessType: string;
  orderNumber: string;
  parcelNumber: string;
  preparationRequestId: string;
  sequenceNumber: number;
  previousSequenceNumber: number;
  societyCode: string;
  commercialCode: string;
  siteCode: string;
  channelCode: string;
  senderWarehouseCode: string;
  commercialEntity: string;
  destination: string;
  destinationType: string;
}

// ===== CONSTANTS =====

export const COMMERCIAL_ENTITIES = [
  'LRBE', 'LRES', 'LRFR', 'LRIT', 'LRPT', 'LRCOM', 'LRCH', 'LRNL', 'LRDE',
] as const;

export type CommercialEntity = (typeof COMMERCIAL_ENTITIES)[number];

export const SOCIETY_CODES = ['1', '6'] as const;
export type SocietyCode = (typeof SOCIETY_CODES)[number];

// ===== LOADER RESULT =====

export interface LoaderResult {
  lines: OriginalLine[];
  metadata: ParcelMetadata;
}
