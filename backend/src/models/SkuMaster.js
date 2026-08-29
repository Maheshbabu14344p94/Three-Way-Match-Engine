import mongoose from 'mongoose';

const skuMasterSchema = new mongoose.Schema({
  skuErpCode: { type: String, required: true, unique: true, trim: true },
  name: { type: String, required: true, trim: true },
  eanCode: { type: String, trim: true },
  hsnCode: { type: String, trim: true },
  uom: { type: String, trim: true },
  agreedRate: { type: Number, min: 0, default: null },
  mrp: { type: Number, min: 0, default: null },
  priceTolerance: { type: Number, min: 0, default: 0.05 }
}, { timestamps: true });

skuMasterSchema.index({ eanCode: 1 });

export const SkuMaster = mongoose.model('SkuMaster', skuMasterSchema);
