import mongoose from 'mongoose';

const itemSchema = new mongoose.Schema({
  itemCode: { type: String, required: true, trim: true },
  description: { type: String, default: '' },
  quantity: { type: Number, required: true, min: 0 },
  unitRate: { type: Number, min: 0, default: null },
  mrp: { type: Number, min: 0, default: null },
  hsnCode: { type: String, default: '' },
  uom: { type: String, default: '' },
  skuMaster: { type: mongoose.Schema.Types.ObjectId, ref: 'SkuMaster', default: null }
}, { _id: true });

const fileSchema = new mongoose.Schema({
  originalName: String,
  mimeType: String,
  path: String,
  size: Number
}, { _id: false });

const schema = new mongoose.Schema({
  poNumber: { type: String, required: true, trim: true },
  poDate: { type: Date, required: true },
  vendorName: { type: String, default: '' },
  items: { type: [itemSchema], required: true },
  rawParsed: { type: mongoose.Schema.Types.Mixed, required: true },
  file: { type: fileSchema, default: null }
}, { timestamps: true });

schema.index({ poNumber: 1 });

export const PurchaseOrder = mongoose.model('PurchaseOrder', schema);
