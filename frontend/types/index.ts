export type SkuMaster = {
  _id: string;
  skuErpCode: string;
  name: string;
  eanCode?: string;
  hsnCode?: string;
  uom?: string;
  agreedRate?: number | null;
  mrp?: number | null;
  priceTolerance?: number;
};

export type Item = {
  _id?: string;
  itemCode: string;
  description: string;
  quantity?: number;
  receivedQuantity?: number;
  unitPrice?: number | null;
  unitRate?: number | null;
  mrp?: number | null;
  hsnCode?: string;
  uom?: string;
  skuMaster?: string | SkuMaster | null;
  skuMasterDetails?: SkuMaster | null;
};

export type Document = {
  _id: string;
  poNumber: string;
  poDate?: string;
  grnNumber?: string;
  grnDate?: string;
  invoiceNumber?: string;
  invoiceDate?: string;
  vendorName?: string;
  items: Item[];
  file?: {
    originalName: string;
    mimeType: string;
    path: string;
    size: number;
  } | null;
  createdAt: string;
};

export type MatchReason = {
  code: string;
  itemCode?: string;
  itemKey?: string;
  invoiceNumber?: string;
  documentType?: string;
  number?: string;
  actual?: number;
  expected?: number;
  tolerance?: number;
  poQty?: number;
  grnQty?: number;
  invoiceQty?: number;
};

export type MatchResult = {
  poNumber: string;
  status: string;
  reasons: MatchReason[];
  documents: {
    purchaseOrders: Document[];
    grns: Document[];
    invoices: Document[];
  };
  items: Array<{
    key: string;
    poQuantity: number | null;
    grnQuantity: number | null;
    invoiceQuantity: number | null;
    poItems: Item[];
    grnItems: Item[];
    invoiceItems: Item[];
  }>;
  totals: {
    poQuantity: number;
    grnQuantity: number;
    invoiceQuantity: number;
  };
};

export type Summary = {
  poNumber: string;
  poAmount: number;
  totalInvoiced: number;
  totalReceived: number;
  cumulativeInvoicedQuantity: number;
  cumulativeReceivedQuantity: number;
  pendingDelivery: number;
  currentStatus: string;
  rows: Array<{
    document: string;
    type: string;
    date: string | null;
    cumulativeInvoicedQuantity: number;
    cumulativeReceivedQuantity: number;
    pendingDelivery: number;
    status: string;
  }>;
};