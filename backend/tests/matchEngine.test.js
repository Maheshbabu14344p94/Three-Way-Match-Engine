import test from 'node:test';
import assert from 'node:assert/strict';
import { computeMatch } from '../src/matching/matchEngine.js';

const master = (id, rate = 100, mrp = 120) => ({ _id: id, skuErpCode: id, agreedRate: rate, mrp, priceTolerance: 0.05 });
const po = (qty = 10, id = 'A') => ({ poNumber: 'PO1', poDate: new Date('2026-03-17'), items: [{ itemCode: id, quantity: qty, description: 'Item', skuMaster: id, skuMasterDetails: master(id) }] });
const grn = (qty = 10, id = 'A', mrp = 120) => ({ grnNumber: `G-${id}`, poNumber: 'PO1', grnDate: new Date('2026-03-24'), items: [{ itemCode: id, receivedQuantity: qty, mrp, skuMaster: id, skuMasterDetails: master(id) }] });
const invoice = (qty = 10, id = 'A', rate = 100, mrp = 120, date = '2026-03-17') => ({ invoiceNumber: `I-${id}`, poNumber: 'PO1', invoiceDate: new Date(date), items: [{ itemCode: id, quantity: qty, unitRate: rate, mrp, skuMaster: id, skuMasterDetails: master(id, 100, 120) }] });

test('matched when all quantities and prices reconcile', () => {
  const result = computeMatch({ po: po(), grns: [grn()], invoices: [invoice()] });
  assert.equal(result.status, 'matched');
  assert.deepEqual(result.reasons, []);
});

test('insufficient_documents when a document type is missing', () => {
  const result = computeMatch({ po: po(), grns: [grn()], invoices: [] });
  assert.equal(result.status, 'insufficient_documents');
});

test('GRN quantity exceeding PO is a hard mismatch', () => {
  const result = computeMatch({ po: po(10), grns: [grn(11)], invoices: [invoice(10)] });
  assert.equal(result.status, 'mismatch');
  assert.ok(result.reasons.some((r) => r.code === 'grn_qty_exceeds_po_qty'));
});

test('invoice quantity exceeding GRN is a hard mismatch', () => {
  const result = computeMatch({ po: po(10), grns: [grn(8)], invoices: [invoice(9)] });
  assert.equal(result.status, 'mismatch');
  assert.ok(result.reasons.some((r) => r.code === 'invoice_qty_exceeds_grn_qty'));
});

test('invoice quantity exceeding PO is a hard mismatch', () => {
  const result = computeMatch({ po: po(10), grns: [grn(10)], invoices: [invoice(11)] });
  assert.equal(result.status, 'mismatch');
  assert.ok(result.reasons.some((r) => r.code === 'invoice_qty_exceeds_po_qty'));
});

test('invoice after PO date is a hard mismatch', () => {
  const result = computeMatch({ po: po(), grns: [grn()], invoices: [invoice(10, 'A', 100, 120, '2026-03-18')] });
  assert.equal(result.status, 'mismatch');
  assert.ok(result.reasons.some((r) => r.code === 'invoice_date_after_po_date'));
});

test('price mismatch is partial, not hard', () => {
  const result = computeMatch({ po: po(), grns: [grn()], invoices: [invoice(10, 'A', 120)] });
  assert.equal(result.status, 'partially_matched');
  assert.ok(result.reasons.some((r) => r.code === 'price_mismatch'));
});

test('MRP mismatch is partial', () => {
  const result = computeMatch({ po: po(), grns: [grn(10, 'A', 130)], invoices: [invoice()] });
  assert.equal(result.status, 'partially_matched');
  assert.ok(result.reasons.some((r) => r.code === 'mrp_mismatch'));
});

test('duplicate PO is a hard mismatch', () => {
  const result = computeMatch({ po: po(), grns: [grn()], invoices: [invoice()], duplicatePo: true });
  assert.equal(result.status, 'mismatch');
  assert.ok(result.reasons.some((r) => r.code === 'duplicate_po'));
});

test('duplicate document is a hard mismatch', () => {
  const result = computeMatch({ po: po(), grns: [grn()], invoices: [invoice()], duplicateDocuments: [{ documentType: 'grn', number: 'G-A' }] });
  assert.equal(result.status, 'mismatch');
  assert.ok(result.reasons.some((r) => r.code === 'duplicate_document'));
});

test('unmapped SKU is a soft warning', () => {
  const unresolvedPo = { ...po(), items: [{ itemCode: 'UNKNOWN', quantity: 10, description: 'Unknown', skuMaster: null }] };
  const unresolvedGrn = { ...grn(), items: [{ itemCode: 'UNKNOWN', receivedQuantity: 10, mrp: null, skuMaster: null }] };
  const unresolvedInvoice = { ...invoice(), items: [{ itemCode: 'UNKNOWN', quantity: 10, unitRate: null, mrp: null, skuMaster: null }] };
  const result = computeMatch({ po: unresolvedPo, grns: [unresolvedGrn], invoices: [unresolvedInvoice] });
  assert.equal(result.status, 'partially_matched');
  assert.ok(result.reasons.some((r) => r.code === 'unmapped_master_sku'));
});

test('missing item in PO is hard mismatch', () => {
  const result = computeMatch({ po: po(), grns: [grn(10, 'B')], invoices: [invoice(10, 'A')] });
  assert.equal(result.status, 'mismatch');
  assert.ok(result.reasons.some((r) => r.code === 'item_missing_in_po'));
});

test('multiple GRNs aggregate quantities', () => {
  const result = computeMatch({ po: po(10), grns: [grn(4), grn(6, 'A')], invoices: [invoice(10)] });
  assert.equal(result.status, 'matched');
});

test('multiple invoices aggregate quantities', () => {
  const i1 = invoice(4);
  const i2 = { ...invoice(6, 'A', 100), invoiceNumber: 'I-2' };
  const result = computeMatch({ po: po(10), grns: [grn(10)], invoices: [i1, i2] });
  assert.equal(result.status, 'matched');
});

test('zero or missing agreed rate does not divide by zero', () => {
  const p = po();
  const g = grn();
  const i = invoice();
  i.items[0].skuMasterDetails = master('A', 0, 120);
  i.items[0].unitRate = 50;
  const result = computeMatch({ po: p, grns: [g], invoices: [i] });
  assert.equal(result.status, 'matched');
});
