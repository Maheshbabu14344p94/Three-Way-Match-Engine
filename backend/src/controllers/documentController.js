import fs from 'node:fs';
import { Grn, Invoice, PurchaseOrder } from '../models/index.js';
import { processUpload } from '../services/documentService.js';
import { AppError } from '../utils/errors.js';

const modelFor = { po: PurchaseOrder, grn: Grn, invoice: Invoice };

export async function upload(req, res) {
  const { documentType } = req.body;
  const result = await processUpload({ file: req.file, documentType });
  res.status(201).json({ success: true, data: result });
}

export async function getDocument(req, res) {
  const id = req.params.id;
  const docs = await Promise.all([
    PurchaseOrder.findById(id).populate('items.skuMaster').lean(),
    Grn.findById(id).populate('items.skuMaster').lean(),
    Invoice.findById(id).populate('items.skuMaster').lean()
  ]);
  const document = docs.find(Boolean);
  if (!document) throw new AppError('Document not found', 404, 'document_not_found');
  res.json({ success: true, data: document });
}

export async function getDocumentFile(req, res) {
  const id = req.params.id;
  const docs = await Promise.all([PurchaseOrder.findById(id).lean(), Grn.findById(id).lean(), Invoice.findById(id).lean()]);
  const document = docs.find(Boolean);
  if (!document?.file?.path || !fs.existsSync(document.file.path)) throw new AppError('Original file not found', 404, 'file_not_found');
  res.type(document.file.mimeType || 'application/octet-stream');
  fs.createReadStream(document.file.path).pipe(res);
}

export async function listDocuments(req, res) {
  const { type, poNumber } = req.query;
  const models = type ? [modelFor[type]] : [PurchaseOrder, Grn, Invoice];
  if (type && !models[0]) throw new AppError('Invalid document type', 400, 'invalid_document_type');
  const filter = poNumber ? { poNumber } : {};
  const results = [];
  for (const Model of models) {
    const docs = await Model.find(filter).populate('items.skuMaster').sort({ createdAt: -1 }).lean();
    results.push(...docs.map((doc) => ({ ...doc, documentType: Model.modelName === 'PurchaseOrder' ? 'po' : Model.modelName === 'Grn' ? 'grn' : 'invoice' })));
  }
  results.sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));
  res.json({ success: true, data: results });
}
