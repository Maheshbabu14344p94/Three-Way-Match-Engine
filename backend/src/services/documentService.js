import fs from 'node:fs/promises';
import path from 'node:path';
import { Grn, Invoice, MatchAudit, PurchaseOrder } from '../models/index.js';
import { extractDocument } from './geminiService.js';
import { resolveItems } from './skuService.js';
import { AppError } from '../utils/errors.js';
import { grnSchema, invoiceSchema, poSchema } from '../validators/documentSchemas.js';

const schemas = { po: poSchema, grn: grnSchema, invoice: invoiceSchema };

export async function processUpload({ file, documentType }) {
  const schema = schemas[documentType];
  if (!schema) throw new AppError('documentType must be po, grn, or invoice', 400, 'invalid_document_type');
  if (!file) throw new AppError('A PDF or image file is required', 400, 'missing_file');

  const audit = [];
  let parsed;
  audit.push({ step: 'upload', status: 'success', message: `Stored ${file.originalname}` });

  try {
    audit.push({ step: 'parsing', status: 'running', message: 'Sending document to Gemini' });
    parsed = await extractDocument({ filePath: file.path, mimeType: file.mimetype, documentType });
    parsed = schema.parse(parsed);
    validateDates(documentType, parsed);
    audit.push({ step: 'parsing', status: 'success', message: 'Gemini JSON validated' });
  } catch (error) {
    audit.push({ step: 'parsing', status: 'failed', message: error.message });
    await saveAuditFromParsed(documentType, null, audit);
    throw error instanceof AppError ? error : new AppError(error.message, 422, error.code || 'document_parse_failed');
  }

  const resolvedItems = await resolveItems(parsed.items);
  const document = await persistDocument(documentType, parsed, resolvedItems, file);
  audit.push({ step: 'master_resolution', status: 'success', message: `Resolved ${resolvedItems.filter((i) => i.skuMaster).length}/${resolvedItems.length} items` });

  const duplicateInfo = await detectDuplicate(documentType, parsed, document._id);
  audit.push({ step: 'duplication_check', status: duplicateInfo.duplicate ? 'warning' : 'success', message: duplicateInfo.message });
  audit.push({ step: 'persist', status: 'success', message: 'Document persisted independently of other document types' });
  await saveAudit(parsed.poNumber, audit);

  return { document, duplicateInfo };
}

async function persistDocument(type, parsed, resolvedItems, file) {
  const fileInfo = { originalName: file.originalname, mimeType: file.mimetype, path: file.path, size: file.size };
  if (type === 'po') {
    return PurchaseOrder.create({ poNumber: parsed.poNumber, poDate: new Date(parsed.poDate), vendorName: parsed.vendorName || '', items: resolvedItems, rawParsed: parsed, file: fileInfo });
  }
  if (type === 'grn') {
    return Grn.create({ grnNumber: parsed.grnNumber, poNumber: parsed.poNumber, grnDate: new Date(parsed.grnDate), items: resolvedItems, rawParsed: parsed, file: fileInfo });
  }
  return Invoice.create({ invoiceNumber: parsed.invoiceNumber, poNumber: parsed.poNumber, invoiceDate: new Date(parsed.invoiceDate), items: resolvedItems, rawParsed: parsed, file: fileInfo });
}

async function detectDuplicate(type, parsed, currentId) {
  let duplicate = null;
  if (type === 'po') duplicate = await PurchaseOrder.findOne({ poNumber: parsed.poNumber, _id: { $ne: currentId } }).lean();
  if (type === 'grn') duplicate = await Grn.findOne({ poNumber: parsed.poNumber, grnNumber: parsed.grnNumber, _id: { $ne: currentId } }).lean();
  if (type === 'invoice') duplicate = await Invoice.findOne({ poNumber: parsed.poNumber, invoiceNumber: parsed.invoiceNumber, _id: { $ne: currentId } }).lean();
  if (!duplicate) return { duplicate: false, message: 'No duplicate found' };
  return { duplicate: true, code: type === 'po' ? 'duplicate_po' : 'duplicate_document', message: type === 'po' ? `A second PO exists for ${parsed.poNumber}` : 'A document with the same number already exists for this PO' };
}

async function saveAudit(poNumber, steps) {
  if (!poNumber) return;
  await MatchAudit.create({ poNumber, steps: steps.map((step) => ({ ...step, at: new Date() })) });
}

async function saveAuditFromParsed(_type, parsed, steps) {
  if (parsed?.poNumber) await saveAudit(parsed.poNumber, steps);
}

export async function deleteStoredFile(filePath) {
  if (!filePath) return;
  try { await fs.unlink(path.resolve(filePath)); } catch {}
}

function validateDates(type, parsed) {
  const field = type === 'po' ? 'poDate' : type === 'grn' ? 'grnDate' : 'invoiceDate';
  const value = new Date(parsed[field]);
  if (Number.isNaN(value.getTime())) throw new AppError(`Invalid ${field}`, 422, 'invalid_date');
}
