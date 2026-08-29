import { normalizeCode, roundMoney } from '../utils/normalize.js';

const HARD_REASONS = new Set([
  'grn_qty_exceeds_po_qty',
  'invoice_qty_exceeds_grn_qty',
  'invoice_qty_exceeds_po_qty',
  'invoice_date_after_po_date',
  'duplicate_po',
  'duplicate_document',
  'item_missing_in_po'
]);

function keyFor(item) {
  if (item.skuMaster) return `sku:${String(item.skuMaster)}`;
  return `raw:${normalizeCode(item.itemCode)}`;
}

function aggregate(items, quantityField) {
  const map = new Map();
  for (const item of items || []) {
    const key = keyFor(item);
    const existing = map.get(key) || { quantity: 0, item, items: [] };
    existing.quantity += Number(item[quantityField] || 0);
    existing.items.push(item);
    map.set(key, existing);
  }
  return map;
}

function addReason(reasons, reason, details = {}) {
  reasons.push({ code: reason, ...details });
}

function nearlyEqual(a, b, tolerance = 0.01) {
  return Math.abs(Number(a) - Number(b)) <= tolerance;
}

export function computeMatch({ po, grns = [], invoices = [], duplicatePo = false, duplicateDocuments = [] }) {
  const reasons = [];
  const itemMap = new Map();
  const poAgg = aggregate(po?.items || [], 'quantity');
  const grnAgg = aggregate(grns.flatMap((g) => g.items || []), 'receivedQuantity');
  const invoiceAgg = aggregate(invoices.flatMap((i) => i.items || []), 'quantity');

  for (const [key, value] of poAgg) itemMap.set(key, { key, po: value, grn: grnAgg.get(key), invoice: invoiceAgg.get(key) });
  for (const [key, value] of grnAgg) if (!itemMap.has(key)) itemMap.set(key, { key, grn: value });
  for (const [key, value] of invoiceAgg) if (!itemMap.has(key)) itemMap.set(key, { key, invoice: value });

  if (duplicatePo) addReason(reasons, 'duplicate_po');
  for (const duplicate of duplicateDocuments) addReason(reasons, 'duplicate_document', duplicate);

  const hasAllTypes = Boolean(po && grns.length && invoices.length);

  for (const source of [po, ...grns, ...invoices]) {
    for (const item of source?.items || []) {
      if (!item.skuMaster) addReason(reasons, 'unmapped_master_sku', { itemCode: item.itemCode });
    }
  }

  if (po) {
    for (const [key, entry] of itemMap) {
      const poQty = entry.po?.quantity;
      const grnQty = entry.grn?.quantity ?? null;
      const invoiceQty = entry.invoice?.quantity ?? null;

      if (!entry.po && (entry.grn || entry.invoice)) {
        addReason(reasons, 'item_missing_in_po', { itemKey: key });
      }
      if (entry.po && grnQty !== null && grnQty > poQty) {
        addReason(reasons, 'grn_qty_exceeds_po_qty', { itemKey: key, poQty, grnQty });
      }
      if (entry.grn && entry.invoice && invoiceQty > grnQty) {
        addReason(reasons, 'invoice_qty_exceeds_grn_qty', { itemKey: key, grnQty, invoiceQty });
      }
      if (entry.po && entry.invoice && invoiceQty > poQty) {
        addReason(reasons, 'invoice_qty_exceeds_po_qty', { itemKey: key, poQty, invoiceQty });
      }

      for (const invItem of entry.invoice?.items || []) {
        const sku = invItem.skuMasterDetails;
        if (sku?.agreedRate != null && sku.agreedRate > 0 && invItem.unitRate != null) {
          const tolerance = Number(sku.priceTolerance ?? 0.05);
          const diff = Math.abs(invItem.unitRate - sku.agreedRate) / sku.agreedRate;
          if (diff > tolerance) addReason(reasons, 'price_mismatch', { itemKey: key, actual: invItem.unitRate, expected: sku.agreedRate, tolerance });
        }
      }

      for (const sourceItem of [...(entry.grn?.items || []), ...(entry.invoice?.items || [])]) {
        const sku = sourceItem.skuMasterDetails;
        if (sku?.mrp != null && sku.mrp > 0 && sourceItem.mrp != null) {
          const diff = Math.abs(sourceItem.mrp - sku.mrp) / sku.mrp;
          if (diff > 0.01) addReason(reasons, 'mrp_mismatch', { itemKey: key, actual: sourceItem.mrp, expected: sku.mrp, tolerance: 0.01 });
        }
      }

    }
  }

  for (const invoice of invoices) {
    if (po?.poDate && invoice.invoiceDate && new Date(invoice.invoiceDate) > new Date(po.poDate)) {
      addReason(reasons, 'invoice_date_after_po_date', { invoiceNumber: invoice.invoiceNumber });
    }
  }

  const uniqueReasons = dedupeReasons(reasons);
  const hasHard = uniqueReasons.some((r) => HARD_REASONS.has(r.code));
  const quantitiesIncomplete = hasAllTypes && [...itemMap.values()].some(({ po: p, grn: g, invoice: i }) => {
    if (!p || !g || !i) return true;
    return !nearlyEqual(p.quantity, g.quantity) || !nearlyEqual(g.quantity, i.quantity);
  });

  let status = 'insufficient_documents';
  if (hasAllTypes) {
    if (hasHard) status = 'mismatch';
    else if (uniqueReasons.length || quantitiesIncomplete) status = 'partially_matched';
    else status = 'matched';
  }

  return {
    status,
    reasons: uniqueReasons,
    hasAllTypes,
    items: [...itemMap.values()].map((entry) => ({
      key: entry.key,
      poQuantity: entry.po?.quantity ?? null,
      grnQuantity: entry.grn?.quantity ?? null,
      invoiceQuantity: entry.invoice?.quantity ?? null,
      poItems: entry.po?.items || [],
      grnItems: entry.grn?.items || [],
      invoiceItems: entry.invoice?.items || []
    })),
    totals: {
      poQuantity: sum(poAgg),
      grnQuantity: sum(grnAgg),
      invoiceQuantity: sum(invoiceAgg)
    }
  };
}

function sum(map) {
  return roundMoney([...map.values()].reduce((total, value) => total + value.quantity, 0));
}

function dedupeReasons(reasons) {
  const seen = new Set();

  return reasons.filter((reason) => {
    const key = [
      reason.code || '',
      reason.itemKey || '',
      reason.invoiceNumber || '',
      reason.itemCode || '',
      reason.documentType || '',
      reason.number || ''
    ].join('|');

    if (seen.has(key)) return false;

    seen.add(key);
    return true;
  });
}
