import { Grn, Invoice, PurchaseOrder, SkuMaster } from '../models/index.js';
import { computeMatch } from '../matching/matchEngine.js';
import { AppError } from '../utils/errors.js';

async function enrichDocuments(documents) {
  const ids = [];

  for (const doc of documents) {
    for (const item of doc?.items || []) {
      if (item.skuMaster) {
        ids.push(String(item.skuMaster));
      }
    }
  }

  const masters = await SkuMaster.find({
    _id: { $in: ids }
  }).lean();

  const byId = new Map(
    masters.map((m) => [String(m._id), m])
  );

  return documents.map((doc) => ({
    ...(doc.toObject?.() || doc),
    items: (doc.items || []).map((item) => ({
      ...(item.toObject?.() || item),
      skuMasterDetails: item.skuMaster
        ? byId.get(String(item.skuMaster)) || null
        : null
    }))
  }));
}


function latestByNumber(docs, field) {
  const map = new Map();

  for (const doc of docs) {
    const key = String(doc[field] ?? '').trim();

    if (!key) continue;

    const existing = map.get(key);

    if (
      !existing ||
      new Date(doc.createdAt || 0) > new Date(existing.createdAt || 0)
    ) {
      map.set(key, doc);
    }
  }

  return [...map.values()];
}

export async function getMatch(req, res) {
  const poNumber = String(req.params.poNumber).trim();

  const [pos, grns, invoices] = await Promise.all([
    PurchaseOrder.find({ poNumber }).sort({ createdAt: 1 }),
    Grn.find({ poNumber }).sort({ createdAt: 1 }),
    Invoice.find({ poNumber }).sort({ createdAt: 1 })
  ]);

  if (!pos.length && !grns.length && !invoices.length) {
    throw new AppError(
      'No documents found for this PO number',
      404,
      'po_not_found'
    );
  }


  const duplicatePo = pos.length > 1;

  const duplicateDocuments = [
    ...duplicateNumbers(grns, 'grnNumber'),
    ...duplicateNumbers(invoices, 'invoiceNumber')
  ];

 
  const matchPos = latestByNumber(pos, 'poNumber');
  const matchGrns = latestByNumber(grns, 'grnNumber');
  const matchInvoices = latestByNumber(invoices, 'invoiceNumber');

  const po = matchPos[matchPos.length - 1] || null;

  const enrichedPo = po
    ? (await enrichDocuments([po]))[0]
    : null;

  const enrichedGrns = await enrichDocuments(matchGrns);
  const enrichedInvoices = await enrichDocuments(matchInvoices);
  
  const match = computeMatch({
    po: enrichedPo,
    grns: enrichedGrns,
    invoices: enrichedInvoices,
    duplicatePo,
    duplicateDocuments
  });

  res.json({
    success: true,
    data: {
      poNumber,
      status: match.status,
      reasons: match.reasons,

  
      documents: {
        purchaseOrders: pos,
        grns,
        invoices
      },

  
      matchingDocuments: {
        purchaseOrder: po,
        grns: matchGrns,
        invoices: matchInvoices
      },

      items: match.items,
      totals: match.totals
    }
  });
}

function duplicateNumbers(docs, field) {
  const seen = new Set();
  const duplicates = [];

  for (const doc of docs) {
    const value = String(doc[field] ?? '').trim();

    if (!value) continue;

    if (seen.has(value)) {
      duplicates.push({
        documentType:
          field === 'grnNumber'
            ? 'grn'
            : 'invoice',
        number: value
      });
    }

    seen.add(value);
  }

  return duplicates;
}

export async function getSummary(req, res) {
  const poNumber = String(req.params.poNumber).trim();

  const [pos, grns, invoices] = await Promise.all([
    PurchaseOrder.find({ poNumber }).sort({ createdAt: 1 }).lean(),
    Grn.find({ poNumber }).sort({ createdAt: 1 }).lean(),
    Invoice.find({ poNumber }).sort({ createdAt: 1 }).lean()
  ]);

  if (!pos.length && !grns.length && !invoices.length) {
    throw new AppError(
      'No documents found for this PO number',
      404,
      'po_not_found'
    );
  }


  const matchPos = latestByNumber(pos, 'poNumber');
  const matchGrns = latestByNumber(grns, 'grnNumber');
  const matchInvoices = latestByNumber(invoices, 'invoiceNumber');

  const po = matchPos[matchPos.length - 1] || null;

  const poAmount = sum(
    (po?.items || []).map(
      (i) => i.quantity * findRate(i)
    )
  );

  const totalInvoiced = sum(
    matchInvoices
      .flatMap((i) => i.items || [])
      .map((i) => i.quantity * (i.unitRate || 0))
  );

  const totalReceived = sum(
    matchGrns
      .flatMap((g) => g.items || [])
      .map((i) => i.receivedQuantity * (i.unitPrice || 0))
  );

  const poQty = sum(
    (po?.items || []).map((i) => i.quantity)
  );

  const invoicedQty = sum(
    matchInvoices
      .flatMap((i) => i.items || [])
      .map((i) => i.quantity)
  );

  const receivedQty = sum(
    matchGrns
      .flatMap((g) => g.items || [])
      .map((i) => i.receivedQuantity)
  );

  const match = await getMatchData(poNumber);

  const rows = [
    ...matchInvoices.map((doc) => ({
      document: doc.invoiceNumber,
      type: 'Invoice',
      date: doc.invoiceDate,
      cumulativeInvoicedQuantity: invoicedQtyFor(doc),
      cumulativeReceivedQuantity: receivedQty,
      pendingDelivery: Math.max(
        poQty - receivedQty,
        0
      ),
      status: match.status
    })),

    ...matchGrns.map((doc) => ({
      document: doc.grnNumber,
      type: 'GRN',
      date: doc.grnDate,
      cumulativeInvoicedQuantity: invoicedQty,
      cumulativeReceivedQuantity: receivedQtyFor(doc),
      pendingDelivery: Math.max(
        poQty - receivedQty,
        0
      ),
      status: match.status
    })),

    {
      document: 'Current Status',
      type: 'Status',
      date: null,
      cumulativeInvoicedQuantity: invoicedQty,
      cumulativeReceivedQuantity: receivedQty,
      pendingDelivery: Math.max(
        poQty - receivedQty,
        0
      ),
      status: match.status
    }
  ];

  res.json({
    success: true,
    data: {
      poNumber,
      poAmount,
      totalInvoiced,
      totalReceived,
      cumulativeInvoicedQuantity: invoicedQty,
      cumulativeReceivedQuantity: receivedQty,
      pendingDelivery: Math.max(
        poQty - receivedQty,
        0
      ),
      currentStatus: match.status,
      rows
    }
  });
}

async function getMatchData(poNumber) {
  const [pos, grns, invoices] = await Promise.all([
    PurchaseOrder.find({ poNumber }).sort({ createdAt: 1 }),
    Grn.find({ poNumber }).sort({ createdAt: 1 }),
    Invoice.find({ poNumber }).sort({ createdAt: 1 })
  ]);

  const duplicateDocuments = [
    ...duplicateNumbers(grns, 'grnNumber'),
    ...duplicateNumbers(invoices, 'invoiceNumber')
  ];

  const duplicatePo = pos.length > 1;

  const matchPos = latestByNumber(pos, 'poNumber');
  const matchGrns = latestByNumber(grns, 'grnNumber');
  const matchInvoices = latestByNumber(invoices, 'invoiceNumber');

  const po = matchPos[matchPos.length - 1] || null;

  const enrichedPo = po
    ? (await enrichDocuments([po]))[0]
    : null;

  const enrichedGrns = await enrichDocuments(matchGrns);
  const enrichedInvoices = await enrichDocuments(matchInvoices);

  return computeMatch({
    po: enrichedPo,
    grns: enrichedGrns,
    invoices: enrichedInvoices,
    duplicatePo,
    duplicateDocuments
  });
}

function findRate(item) {
  return (
    item.baseCost ||
    item.unitRate ||
    item.agreedRate ||
    0
  );
}

function invoicedQtyFor(doc) {
  return sum(
    (doc.items || []).map((i) => i.quantity)
  );
}

function receivedQtyFor(doc) {
  return sum(
    (doc.items || []).map((i) => i.receivedQuantity)
  );
}

function sum(values) {
  return Math.round(
    values.reduce(
      (a, b) => a + Number(b || 0),
      0
    ) * 100
  ) / 100;
}